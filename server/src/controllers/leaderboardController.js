const asyncHandler = require('../utils/asyncHandler');
const { parsePage, pageMeta } = require('../utils/pagination');
const lb = require('../services/leaderboardService');

const respond = (res, page, limit, out) => res.json({
  success: true, items: out.rows, me: out.me, window: out.window, pagination: pageMeta(page, limit, out.total),
});

exports.global = asyncHandler(async (req, res) => {
  const p = parsePage(req.query, { defaultLimit: 20 });
  respond(res, p.page, p.limit, await lb.globalBoard({ ...p, search: req.query.search, meId: req.user && req.user._id }));
});

const period = (type) => asyncHandler(async (req, res) => {
  const p = parsePage(req.query, { defaultLimit: 20 });
  respond(res, p.page, p.limit, await lb.periodBoard(type, { ...p, search: req.query.search, meId: req.user && req.user._id }));
});
exports.weekly = period('weekly');
exports.monthly = period('monthly');

exports.challenge = asyncHandler(async (req, res) => {
  const p = parsePage(req.query, { defaultLimit: 20 });
  respond(res, p.page, p.limit, await lb.challengeBoard({ ...p, search: req.query.search, meId: req.user?._id }));
});
