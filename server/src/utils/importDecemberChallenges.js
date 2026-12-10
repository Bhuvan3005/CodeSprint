// Read the target from an explicit argument in the environment, never server/.env.
const target = process.env.CODESPRINT_IMPORT_MONGODB_URI;
if (!target) {
  console.error('Set CODESPRINT_IMPORT_MONGODB_URI to the intended MongoDB database.');
  process.exit(1);
}
process.env.MONGODB_URI = target;
process.env.AUTO_INDEX = 'false';

const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { Completion, DailyChallenge, Question } = require('../models');
const { editorialBody } = require('../validators/schemas');
const schedule = require('./december/schedule');

async function run() {
  for (const { questions } of schedule) {
    for (const { editorial } of questions) editorialBody.parse({ ...editorial, published: true });
  }
  await connectDB();
  try {
    const imported = await mongoose.connection.transaction(async () => {
      const result = { questions: 0, editorials: 0, challenges: 0 };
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
            throw new Error(`An unpublished editorial already exists for ${metadata.slug}. Publish or review it before importing.`);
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
            throw new Error(`Daily challenge ${date} has submissions and cannot be replaced.`);
          }
          challenge.questions = ids;
        }
        challenge.published = true;
        if (challenge.isModified()) {
          await challenge.save();
          result.challenges++;
        }
      }
      return result;
    });
    console.log(JSON.stringify(imported));
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((error) => {
  console.error(error.name === 'MongoServerError' ? `MongoDB import failed (code ${error.code}).` : error.message);
  process.exitCode = 1;
});
