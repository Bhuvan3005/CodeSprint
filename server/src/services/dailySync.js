const { Completion, DailyChallenge, User } = require('../models');
const { creditCompletion } = require('./completionService');
const { leetcodePublic } = require('./verification');

async function syncDailyChallenge(date) {
  const challenge = await DailyChallenge.findOne({ date, published: true }).populate('questions').lean();
  if (!challenge) return { credited: 0, failed: 0 };

  let credited = 0;
  let failed = 0;
  const users = User.find({ role: { $ne: 'ADMIN' }, status: 'active', leetcodeUsername: { $type: 'string', $ne: '' } })
    .select('_id leetcodeUsername').lean().cursor();

  await users.eachAsync(async (user) => {
    try {
      const existing = await Completion.distinct('question', { user: user._id, challenge: challenge._id });
      const recorded = new Set(existing.map(String));
      const missing = challenge.questions.filter((question) => !recorded.has(String(question._id)));
      if (!missing.length) return;

      const accepted = await leetcodePublic.acceptedOnDate(user.leetcodeUsername, date);
      for (const question of missing) {
        const verification = accepted.get(question.slug);
        if (!verification) continue;
        try {
          await creditCompletion(user, challenge, question, verification);
          credited += 1;
        } catch (error) {
          if (error.code !== 'ALREADY_COMPLETED') throw error;
        }
      }
    } catch (error) {
      if (error.code === 'LEETCODE_USER_NOT_FOUND') return;
      failed += 1;
      console.error('Daily solve sync failed for student', String(user._id), error.code || error.name);
    }
  }, { parallel: 5 });

  return { credited, failed };
}

module.exports = { syncDailyChallenge };
