const { DailyChallenge, Question, VideoSolution } = require('../models');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { todayKey } = require('../utils/dates');
const { pageMeta, parsePage } = require('../utils/pagination');
const { serializeQuestion } = require('../services/questionSerializer');

async function releasedDays(today) {
  return DailyChallenge.find({ published: true, date: { $lte: today } })
    .sort({ createdAt: 1, _id: 1 }).select('date questions').lean();
}

exports.list = asyncHandler(async (req, res) => {
  const today = todayKey();
  const { page, limit, skip } = parsePage(req.query, { defaultLimit: 20, maxLimit: 50 });
  const filter = req.query.filter || 'all';
  const [days, videos] = await Promise.all([
    releasedDays(today),
    VideoSolution.find({ published: true }).select('questionId').lean(),
  ]);
  const videoIds = videos.map((video) => video.questionId);
  const query = filter === 'videos' ? { _id: { $in: videoIds } } :
    { $or: [{ editorialPublished: true }, { _id: { $in: videoIds } }] };
  const indexedDays = days.map((day, index) => ({ ...day, number: index + 1 }));
  const selected = indexedDays.filter((day) => filter === 'today' ? day.date === today :
    filter === 'past' ? day.date < today : true);
  if (filter === 'today' || filter === 'past') query._id = { $in: selected.flatMap((day) => day.questions) };
  const questions = await Question.find(query).sort({ title: 1, _id: 1 }).populate('videoSolution', 'published').lean();
  const remaining = new Map(questions.map((question) => [String(question._id), serializeQuestion(question)]));
  const items = [];
  for (const day of selected.reverse()) {
    for (const id of day.questions) {
      const question = remaining.get(String(id));
      if (!question) continue;
      items.push({ question, date: day.date, day: day.number });
      remaining.delete(String(id));
    }
  }
  for (const question of remaining.values()) items.push({ question });
  res.json({ success: true, today, items: items.slice(skip, skip + limit), pagination: pageMeta(page, limit, items.length) });
});

exports.get = asyncHandler(async (req, res) => {
  const question = await Question.findOne({ slug: req.params.slug.toLowerCase() })
    .select('+editorial').populate('videoSolution', 'published').lean();
  if (!question || (!question.editorialPublished && !question.videoSolution?.published)) {
    throw new AppError(404, 'Editorial not found', 'NOT_FOUND');
  }
  const days = await releasedDays(todayKey());
  const index = days.findLastIndex((day) => day.questions.some((id) => id.equals(question._id)));
  res.json({
    success: true, question: serializeQuestion(question),
    day: index === -1 ? null : index + 1,
    editorial: question.editorialPublished ? question.editorial : null,
  });
});

exports.adminGet = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id).select('+editorial').lean();
  if (!question) throw new AppError(404, 'Question not found', 'NOT_FOUND');
  res.json({
    success: true, question: serializeQuestion(question),
    editorial: question.editorial || null, published: !!question.editorialPublished,
  });
});

exports.save = asyncHandler(async (req, res) => {
  const { published, ...editorial } = req.body;
  const result = await Question.updateOne({ _id: req.params.id }, {
    $set: { editorial, editorialPublished: published },
  });
  if (!result.matchedCount) throw new AppError(404, 'Question not found', 'NOT_FOUND');
  res.json({ success: true, published });
});
