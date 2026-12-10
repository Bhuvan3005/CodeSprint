const { createApp } = require('../server/src/app');
const { connectDB } = require('../server/src/config/db');
const { bootstrap } = require('../server/src/utils/bootstrap');
const importDecemberChallenges = require('../server/src/utils/runDecemberImport');

const app = createApp();
let startup;
let decemberImport;

module.exports = async (req, res) => {
  startup ??= connectDB().then(bootstrap).catch((error) => {
    startup = undefined;
    throw error;
  });

  try {
    await startup;
  } catch (error) {
    console.error('API startup failed', error.name);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, message: 'API temporarily unavailable' }));
    return;
  }

  if (process.env.VERCEL_ENV === 'production' && req.headers.host === 'codesprint-alpha.vercel.app') {
    decemberImport ??= importDecemberChallenges({ once: true }).catch((error) => {
      console.error('December challenge import failed', error.name, error.code || '');
      decemberImport = undefined;
      return null;
    });
    req.decemberImport = await decemberImport;
  }

  return app(req, res);
};
