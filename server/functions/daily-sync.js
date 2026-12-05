const jwt = require('jsonwebtoken');

exports.handler = async () => {
  const { clientOrigins, JWT_SECRET } = require('../src/config/env');
  const { todayKey, addDays } = require('../src/utils/dates');
  const date = addDays(todayKey(), -1);
  const token = jwt.sign({ date }, `daily-sync:${JWT_SECRET}`, { expiresIn: '5m' });
  const endpoint = new URL('/.netlify/functions/daily-sync-background', clientOrigins[0]);
  const response = await fetch(endpoint, {
    method: 'POST', headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10000),
  });
  if (response.status !== 202) throw new Error(`Daily sync could not start (HTTP ${response.status})`);
  return { statusCode: 200 };
};
