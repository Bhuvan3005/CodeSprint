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
const importDecemberChallenges = require('./runDecemberImport');

async function run() {
  await connectDB();
  try {
    console.log(JSON.stringify(await importDecemberChallenges()));
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((error) => {
  console.error(error.name === 'MongoServerError' ? `MongoDB import failed (code ${error.code}).` : error.message);
  process.exitCode = 1;
});
