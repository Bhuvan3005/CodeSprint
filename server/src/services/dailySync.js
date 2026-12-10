const { Completion, DailyChallenge, User } = require('../models');
const { creditCompletion } = require('./completionService');
const { leetcodePublic } = require('./verification');
const { todayKey, addDays } = require('../utils/dates');

async function syncDailyChallenges() {
  const today = todayKey();
  const challenges = await DailyChallenge.find({
    date: { $in: [today, addDays(today, -1)] }, published: true,
  }).sort({ date: 1 }).populate('questions').lean();
  const result = { credited: 0, failed: 0 };
  if (!challenges.length) return result;

  const users = User.find({ role: { $ne: 'ADMIN' }, status: 'active', leetcodeUsername: { $type: 'string', $ne: '' } })
    .select('_id leetcodeUsername').lean().cursor();

  await users.eachAsync(async (user) => {
    try {
      let submissions;
      for (const challenge of challenges) {
        const existing = await Completion.find({ user: user._id, challenge: challenge._id }).select('question').lean();
        const recorded = new Set(existing.map((c) => String(c.question)));
        const missing = challenge.questions.filter((q) => !recorded.has(String(q._id)));
        if (!missing.length) continue;

        submissions ??= await leetcodePublic.acceptedByDate(user.leetcodeUsername);
        const accepted = submissions.get(challenge.date);
        if (!accepted) continue;
        for (const question of missing) {
          const verification = accepted.get(question.slug);
          if (!verification) continue;
          try {
            await creditCompletion(user, challenge, question, verification);
            result.credited += 1;
          } catch (error) {
            if (error.code !== 'ALREADY_COMPLETED') throw error;
          }
        }
      }
    } catch (error) {
      if (error.code === 'LEETCODE_USER_NOT_FOUND') return;
      result.failed += 1;
      console.error('Daily solve sync failed for student', String(user._id), error.code || error.name);
    }
  }, { parallel: 5 });
  return result;
}

module.exports = { syncDailyChallenges };
