const mongoose = require('mongoose');
const { Completion, DailyChallenge, Question } = require('../models');
const { editorialBody } = require('../validators/schemas');
const schedule = require('./december/schedule');

async function importDecemberChallenges({ once = false } = {}) {
  for (const { questions } of schedule) {
    for (const { editorial } of questions) editorialBody.parse({ ...editorial, published: true });
  }
  const id = 'december-2026-challenges-v1';
  const imports = mongoose.connection.collection('contentimports');
  if (once) {
    const previous = await imports.findOne({ _id: id });
    if (previous?.result) return previous.result;
  }
  try {
    return await mongoose.connection.transaction(async (session) => {
      if (once) await imports.insertOne({ _id: id }, { session });
      const result = { questions: 0, editorials: 0, challenges: 0, blockedDates: [], draftSlugs: [] };
      for (const { date, questions } of schedule) {
        const ids = [];
        for (const { editorial, ...metadata } of questions) {
          const current = await Question.findOne({ slug: metadata.slug }).select('+editorial');
          const fields = { ...metadata, leetcodeUrl: `https://leetcode.com/problems/${metadata.slug}/` };
          if (!current) {
            const question = await Question.create({
              ...fields, editorial, editorialPublished: true,
              recommendedMinutes: fields.difficulty === 'Easy' ? 20 : 35,
            });
            ids.push(question._id);
            result.questions++;
            result.editorials++;
            continue;
          }
          if (current.editorial?.approaches?.length && !current.editorialPublished) {
            result.draftSlugs.push(metadata.slug);
          }
          if (!current.editorial?.approaches?.length) {
            fields.editorial = editorial;
            fields.editorialPublished = true;
            result.editorials++;
          }
          current.set(fields);
          if (current.isModified()) await current.save();
          ids.push(current._id);
        }

        const challenge = await DailyChallenge.findOne({ date });
        if (!challenge) {
          await DailyChallenge.create({ date, questions: ids, published: true });
          result.challenges++;
          continue;
        }
        const sameOrder = challenge.questions.length === ids.length && challenge.questions.every((id, i) => id.equals(ids[i]));
        if (!sameOrder) {
          if (await Completion.exists({ challenge: challenge._id })) {
            result.blockedDates.push(date);
            continue;
          }
          challenge.questions = ids;
        }
        challenge.published = true;
        if (challenge.isModified()) {
          await challenge.save();
          result.challenges++;
        }
      }
      if (once) await imports.updateOne({ _id: id }, { $set: { result } }, { session });
      return result;
    });
  } catch (error) {
    if (once && error.code === 11000) {
      const previous = await imports.findOne({ _id: id });
      if (previous?.result) return previous.result;
    }
    throw error;
  }
}

module.exports = importDecemberChallenges;
