const { BonusSolve, DailyChallenge, Question } = require('../models');
const AppError = require('../utils/AppError');
const { diffDays } = require('../utils/dates');

function hasFinishedDaily(challenge, done) {
  return challenge.questions.length > 0 && challenge.questions.every((q) => done.has(String(q._id || q)));
}

async function assignBonus(challenge) {
  if (challenge.bonusQuestion) return Question.findById(challenge.bonusQuestion).lean();

  const filter = { _id: { $nin: challenge.questions.map((q) => q._id || q) } };
  const count = await Question.countDocuments(filter);
  if (!count) return null;

  const offset = Math.abs(diffDays(challenge.date, '1970-01-01')) % count;
  const candidate = await Question.findOne(filter).sort({ _id: 1 }).skip(offset).select('_id').lean();
  if (!candidate) return null;

  // Freeze the choice for all students and use the winner if another request assigned it first.
  const saved = await DailyChallenge.findOneAndUpdate(
    { _id: challenge._id, bonusQuestion: null, questions: { $ne: candidate._id } },
    { $set: { bonusQuestion: candidate._id } },
    { new: true },
  ).select('bonusQuestion').lean();
  const assigned = saved || await DailyChallenge.findById(challenge._id).select('bonusQuestion').lean();
  return assigned?.bonusQuestion ? Question.findById(assigned.bonusQuestion).lean() : null;
}

async function creditBonus(user, challenge, question, verification) {
  if (verification.status !== 'verified' || !verification.evidence) {
    throw new AppError(422, 'The bonus solve could not be verified', 'VERIFICATION_FAILED');
  }
  try {
    await BonusSolve.create({
      user: user._id, challenge: challenge._id, question: question._id,
      completedAt: new Date(verification.evidence.timestamp * 1000),
    });
  } catch (error) {
    if (error.code === 11000) throw new AppError(409, 'You have already recorded this question', 'ALREADY_COMPLETED');
    throw error;
  }
  return { bonusSolved: true, newBadges: [] };
}

module.exports = { assignBonus, hasFinishedDaily, creditBonus };
