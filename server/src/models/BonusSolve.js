const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  challenge: { type: mongoose.Schema.Types.ObjectId, ref: 'DailyChallenge', required: true },
  question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
  completedAt: { type: Date, required: true },
});

schema.index({ user: 1, challenge: 1 }, { unique: true });
module.exports = mongoose.model('BonusSolve', schema);
