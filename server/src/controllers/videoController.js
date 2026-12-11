const mongoose = require('mongoose');
const { VideoSolution, Question, DailyChallenge } = require('../models');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const env = require('../config/env');
const { parsePage, pageMeta, escapeRegex } = require('../utils/pagination');
const cloud = require('../services/cloudinaryService');
const { todayKey } = require('../utils/dates');

const publicShape = (v, q) => ({
  id: v._id, title: v.title, description: v.description, difficulty: v.difficulty, topics: v.topics,
  secureUrl: v.secureUrl, thumbnailUrl: v.thumbnailUrl, duration: v.duration, chapters: v.chapters,
  createdAt: v.createdAt,
  question: q ? { id: q._id, title: q.title, slug: q.slug, leetcodeUrl: q.leetcodeUrl, difficulty: q.difficulty, topics: q.topics, number: q.number } : undefined,
});

// ---- Students: published videos only ----
exports.list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, { defaultLimit: 12 });
  const { search, difficulty, topic } = req.query;
  const filter = { published: true };
  if (difficulty) filter.difficulty = difficulty;
  if (topic) filter.topics = topic;
  if (search) {
    const qs = await Question.find({ title: new RegExp(escapeRegex(search), 'i') }).select('_id').lean();
    filter.$or = [{ title: new RegExp(escapeRegex(search), 'i') }, { questionId: { $in: qs.map((q) => q._id) } }];
  }
  const [rows, total] = await Promise.all([
    VideoSolution.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('questionId').lean(),
    VideoSolution.countDocuments(filter),
  ]);
  res.json({ success: true, items: rows.map((v) => publicShape(v, v.questionId)), pagination: pageMeta(page, limit, total) });
});

/** :id may be a video id or a LeetCode question slug (e.g. /videos/two-sum). Unpublished => 404. */
exports.get = asyncHandler(async (req, res) => {
  const { id } = req.params;
  let video;
  if (mongoose.isValidObjectId(id)) {
    video = await VideoSolution.findOne({ _id: id, published: true }).populate('questionId').lean();
  } else {
    const q = await Question.findOne({ slug: id.toLowerCase() }).lean();
    if (q) video = await VideoSolution.findOne({ questionId: q._id, published: true }).populate('questionId').lean();
  }
  if (!video) throw new AppError(404, 'Video solution not found', 'NOT_FOUND');
  const q = video.questionId;
  const relatedQs = await Question.find({ _id: { $ne: q._id }, topics: { $in: q.topics }, videoSolution: { $ne: null } })
    .limit(6).select('title slug difficulty topics').lean();
  const published = await VideoSolution.find({ questionId: { $in: relatedQs.map((r) => r._id) }, published: true }).select('questionId').lean();
  const ok = new Set(published.map((p) => String(p.questionId)));
  const releasedIds = await DailyChallenge.distinct('questions', {
    published: true, date: { $lte: todayKey() }, questions: { $in: [q._id, ...relatedQs.map((r) => r._id)] },
  });
  const released = new Set(releasedIds.map(String));
  res.json({
    success: true, video: publicShape(video, q), questionReleased: released.has(String(q._id)),
    related: relatedQs.filter((r) => ok.has(String(r._id)) && released.has(String(r._id)))
      .map((r) => ({ id: r._id, title: r.title, slug: r.slug, difficulty: r.difficulty, topics: r.topics })),
  });
});

// ---- Admin / editor ----
exports.signature = asyncHandler(async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, upload: cloud.createUploadSignature() });
});

exports.config = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    config: { maxBytes: env.videoMaxBytes, maxMB: env.VIDEO_MAX_SIZE_MB, allowedFormats: env.videoAllowedFormats, cloudinaryConfigured: env.cloudinaryConfigured },
  });
});

exports.adminList = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, { defaultLimit: 20 });
  const filter = {};
  if (req.query.questionId) filter.questionId = req.query.questionId;
  if (req.query.difficulty) filter.difficulty = req.query.difficulty;
  if (req.query.topic) filter.topics = req.query.topic;
  if (req.query.search) filter.title = new RegExp(escapeRegex(req.query.search), 'i');
  const [rows, total] = await Promise.all([
    VideoSolution.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
      .populate('questionId', 'title slug difficulty leetcodeUrl').populate('uploadedBy', 'name').lean(),
    VideoSolution.countDocuments(filter),
  ]);
  res.json({ success: true, items: rows.map((v) => ({ ...v, id: v._id, question: v.questionId })), pagination: pageMeta(page, limit, total) });
});

async function resolveAsset(publicId) {
  if (await VideoSolution.exists({ cloudinaryPublicId: publicId })) {
    throw new AppError(409, 'This Cloudinary asset is already attached to a question', 'DUPLICATE');
  }
  return cloud.inspectUploadedVideo(publicId);
}

exports.create = asyncHandler(async (req, res) => {
  const b = req.body;
  const question = await Question.findById(b.questionId);
  if (!question) throw new AppError(400, 'The selected question does not exist', 'VALIDATION');
  if (await VideoSolution.exists({ questionId: question._id })) {
    throw new AppError(409, 'This question already has a video. Edit or replace it instead.', 'DUPLICATE');
  }
  const asset = await resolveAsset(b.cloudinaryPublicId);
  const video = await mongoose.connection.transaction(async () => {
    const created = await VideoSolution.create({
      ...b, ...asset, difficulty: b.difficulty || question.difficulty,
      topics: b.topics && b.topics.length ? b.topics : question.topics, uploadedBy: req.user._id, published: !!b.published,
    });
    const linked = await Question.updateOne({ _id: question._id }, { videoSolution: created._id });
    if (!linked.matchedCount) throw new AppError(409, 'The selected question was deleted', 'CONFLICT');
    return created;
  });
  res.status(201).json({ success: true, video });
});

exports.update = asyncHandler(async (req, res) => {
  const video = await VideoSolution.findById(req.params.id);
  if (!video) throw new AppError(404, 'Video not found', 'NOT_FOUND');
  const b = req.body;
  const previousQuestion = video.questionId;

  if (b.questionId && String(b.questionId) !== String(video.questionId)) {
    const target = await Question.findById(b.questionId);
    if (!target) throw new AppError(400, 'The selected question does not exist', 'VALIDATION');
    if (await VideoSolution.exists({ questionId: target._id })) throw new AppError(409, 'That question already has a video', 'DUPLICATE');
    video.questionId = target._id;
  }

  // Replacing the video file: verify the new asset first, then remove the old one.
  let oldPublicId = null;
  if (b.cloudinaryPublicId && b.cloudinaryPublicId !== video.cloudinaryPublicId) {
    if (req.user.role !== 'ADMIN') throw new AppError(403, 'Only admins can replace video files', 'FORBIDDEN');
    const asset = await resolveAsset(b.cloudinaryPublicId);
    oldPublicId = video.cloudinaryPublicId;
    video.set({ cloudinaryPublicId: b.cloudinaryPublicId, ...asset });
  }
  for (const k of ['title', 'description', 'difficulty', 'topics', 'chapters', 'published']) {
    if (b[k] !== undefined) video[k] = b[k];
  }
  try {
    await mongoose.connection.transaction(async (session) => {
      await video.save({ session });
      if (!previousQuestion.equals(video.questionId)) {
        await Question.updateOne({ _id: previousQuestion, videoSolution: video._id }, { $unset: { videoSolution: 1 } });
        const linked = await Question.updateOne({ _id: video.questionId }, { videoSolution: video._id });
        if (!linked.matchedCount) throw new AppError(409, 'The selected question was deleted', 'CONFLICT');
      }
    });
  } catch (error) {
    if (error.name === 'VersionError' || error.name === 'DocumentNotFoundError') {
      throw new AppError(409, 'This video changed. Reload and try again.', 'CONFLICT');
    }
    throw error;
  }
  const cloudinaryCleanupFailed = oldPublicId ? !(await cloud.destroyVideo(oldPublicId)) : false;
  res.json({ success: true, video, cloudinaryCleanupFailed });
});

exports.setPublished = asyncHandler(async (req, res) => {
  const video = await VideoSolution.findByIdAndUpdate(req.params.id, {
    $set: { published: req.body.published }, $inc: { __v: 1 },
  }, { new: true });
  if (!video) throw new AppError(404, 'Video not found', 'NOT_FOUND');
  res.json({ success: true, video });
});

exports.remove = asyncHandler(async (req, res) => {
  const video = await VideoSolution.findById(req.params.id);
  if (!video) throw new AppError(404, 'Video not found', 'NOT_FOUND');
  await mongoose.connection.transaction(async () => {
    const removed = await VideoSolution.deleteOne({ _id: video._id, __v: video.__v });
    if (!removed.deletedCount) throw new AppError(409, 'This video changed. Reload and try again.', 'CONFLICT');
    await Question.updateOne({ _id: video.questionId, videoSolution: video._id }, { $unset: { videoSolution: 1 } });
  });
  const cloudinaryCleanupFailed = !(await cloud.destroyVideo(video.cloudinaryPublicId));
  res.json({ success: true, cloudinaryCleanupFailed });
});
