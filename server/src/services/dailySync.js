const { BonusSolve, Completion, DailyChallenge, User } = require('../models');
const { creditCompletion } = require('./completionService');
const { assignBonus, creditBonus, hasFinishedDaily } = require('./bonusService');
const { leetcodePublic } = require('./verification');
const { todayKey, addDays } = require('../utils/dates');

async function syncDailyChallenges() {
  const today = todayKey();
  const challenges = await DailyChallenge.find({
    date: { $in: [today, addDays(today, -1)] }, published: true,
  }).sort({ date: 1 }).populate('questions').lean();
  const result = { credited: 0, bonusCredited: 0, failed: 0 };
  if (!challenges.length) return result;

  const bonuses = await Promise.all(challenges.map(assignBonus));
  const users = User.find({ role: { $ne: 'ADMIN' }, status: 'active', leetcodeUsername: { $type: 'string', $ne: '' } })
    .select('_id leetcodeUsername').lean().cursor();

  await users.eachAsync(async (user) => {
    try {
      let submissions;
      for (const [index, challenge] of challenges.entries()) {
        const [existing, bonusDone] = await Promise.all([
          Completion.find({ user: user._id, challenge: challenge._id }).select('question voided').lean(),
          BonusSolve.exists({ user: user._id, challenge: challenge._id }),
        ]);
        const recorded = new Set(existing.map((c) => String(c.question)));
        const done = new Set(existing.filter((c) => !c.voided).map((c) => String(c.question)));
        const missing = challenge.questions.filter((q) => !recorded.has(String(q._id)));
        const bonus = bonusDone ? null : bonuses[index];
        if (!missing.length && (!bonus || !hasFinishedDaily(challenge, done))) continue;

        submissions ??= await leetcodePublic.acceptedByDate(user.leetcodeUsername);
        const accepted = submissions.get(challenge.date);
        if (!accepted) continue;
        for (const question of missing) {
          const verification = accepted.get(question.slug);
          if (!verification) continue;
          try {
            await creditCompletion(user, challenge, question, verification);
            done.add(String(question._id));
            result.credited += 1;
          } catch (error) {
            if (error.code !== 'ALREADY_COMPLETED') throw error;
            if (await Completion.exists({ user: user._id, challenge: challenge._id, question: question._id, voided: false })) {
              done.add(String(question._id));
            }
          }
        }
        if (bonus && hasFinishedDaily(challenge, done) && accepted.has(bonus.slug)) {
          try {
            await creditBonus(user, challenge, bonus, accepted.get(bonus.slug));
            result.bonusCredited += 1;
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
