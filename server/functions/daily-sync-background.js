const jwt = require('jsonwebtoken');

exports.handler = async (event) => {
  const { JWT_SECRET } = require('../src/config/env');
  const { isValidDateKey } = require('../src/utils/dates');
  let date;
  try {
    const authorization = event.headers?.authorization || '';
    if (event.httpMethod !== 'POST' || !authorization.startsWith('Bearer ')) return { statusCode: 401 };
    ({ date } = jwt.verify(authorization.slice(7), `daily-sync:${JWT_SECRET}`, { algorithms: ['HS256'] }));
    if (!isValidDateKey(date)) return { statusCode: 401 };
  } catch {
    return { statusCode: 401 };
  }

  const { connectDB } = require('../src/config/db');
  const { syncDailyChallenge } = require('../src/services/dailySync');
  await connectDB();
  const result = await syncDailyChallenge(date);
  console.log('Daily solve sync', { date, ...result });
  if (result.failed) throw new Error(`Daily solve sync failed for ${result.failed} students`);
  return { statusCode: 200 };
};
