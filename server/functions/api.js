const serverless = require('serverless-http');
const { createApp } = require('../src/app');
const { connectDB } = require('../src/config/db');
const { bootstrap } = require('../src/utils/bootstrap');

const handleRequest = serverless(createApp(), { binary: ['image/*'] });
let startup;

exports.handler = async (event, context) => {
  startup ??= connectDB().then(bootstrap).catch((error) => {
    startup = undefined;
    throw error;
  });

  try {
    await startup;
  } catch (error) {
    console.error('API startup failed', error);
    return {
      statusCode: 503,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ success: false, message: 'API temporarily unavailable' }),
    };
  }

  const path = event.path.replace(/^\/\.netlify\/functions\/api(?=\/|$)/, '/api');
  return handleRequest({ ...event, path }, context);
};
