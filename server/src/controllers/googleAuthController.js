const { createHash, randomBytes } = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models');
const { setAuthCookie } = require('../middleware/auth');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { assertLeetcodeUser } = require('./authController');
const { register } = require('../validators/schemas');

const enabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
const frontend = env.clientOrigins[0].replace(/\/$/, '');
const redirectUri = `${frontend}/api/auth/google/callback`;
const prefix = env.isProd ? '__Host-' : '';
const flowCookie = `${prefix}cs_google_flow`;
const profileCookie = `${prefix}cs_google_profile`;
const cookie = { httpOnly: true, secure: env.isProd, sameSite: 'lax', path: '/' };
const lifetime = 10 * 60;
const challenge = (verifier) => createHash('sha256').update(verifier).digest('base64url');
const profileAudience = 'codesprint-google-profile';

exports.status = (_req, res) => res.json({ success: true, enabled });

exports.start = (_req, res) => {
  res.set('Cache-Control', 'no-store');
  if (!enabled) return res.redirect(`${frontend}/login?google=unavailable`);
  const verifier = randomBytes(32).toString('base64url');
  const state = randomBytes(32).toString('base64url');
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID, redirect_uri: redirectUri, response_type: 'code',
    scope: 'openid email', state, code_challenge: challenge(verifier), code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  res.clearCookie(profileCookie, cookie);
  res.cookie(flowCookie, `${state}.${verifier}`, { ...cookie, maxAge: lifetime * 1000 });
  res.redirect(url.toString());
};

exports.callback = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const flow = req.cookies[flowCookie];
  const [state, verifier] = typeof flow === 'string' ? flow.split('.') : [];
  res.clearCookie(flowCookie, cookie);
  const fail = (reason = 'failed') => res.redirect(`${frontend}/login?google=${reason}`);
  if (!enabled || !verifier || req.query.state !== state || typeof req.query.code !== 'string') return fail();

  let identity;
  try {
    const token = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: new URLSearchParams({
        code: req.query.code, code_verifier: verifier, client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: redirectUri, grant_type: 'authorization_code',
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!token.ok) return fail();
    const { access_token: accessToken } = await token.json();
    if (typeof accessToken !== 'string' || !accessToken) return fail();
    const info = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(8000),
    });
    if (!info.ok) return fail();
    identity = await info.json();
  } catch {
    return fail();
  }

  const email = register.shape.email.safeParse(identity?.email);
  if (!email.success || identity.email_verified !== true || typeof identity.sub !== 'string' || !identity.sub) return fail();
  let user = await User.findOne({ googleSubject: identity.sub });
  if (!user && await User.exists({ email: email.data })) {
    const domain = email.data.split('@').at(-1);
    if (domain !== 'gmail.com' && identity.hd !== domain) return fail('existing');
    const passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
    user = await User.findOneAndUpdate(
      { email: email.data, googleSubject: { $exists: false }, status: 'active' },
      {
        $set: { googleSubject: identity.sub, passwordHash },
        $unset: { resetTokenHash: '', resetTokenExpires: '' },
        $inc: { tokenVersion: 1 },
      },
      { returnDocument: 'after' },
    ) || await User.findOne({ googleSubject: identity.sub });
    if (!user) return fail('existing');
  }
  if (user) {
    if (user.status !== 'active') return fail('suspended');
    setAuthCookie(res, user);
    return res.redirect(`${frontend}${user.role === 'STUDENT' ? '/dashboard' : '/admin'}`);
  }

  const pending = jwt.sign({ email: email.data }, env.JWT_SECRET, {
    subject: identity.sub, audience: profileAudience, expiresIn: lifetime,
  });
  res.cookie(profileCookie, pending, { ...cookie, maxAge: lifetime * 1000 });
  res.redirect(`${frontend}/register?google=1`);
});

exports.register = asyncHandler(async (req, res) => {
  let identity;
  try {
    if (!enabled) throw new Error();
    identity = jwt.verify(req.cookies[profileCookie], env.JWT_SECRET, { audience: profileAudience, algorithms: ['HS256'] });
  } catch {
    throw new AppError(401, 'Google sign-in has expired. Sign in with Google again.', 'GOOGLE_SIGN_IN_REQUIRED');
  }

  await assertLeetcodeUser(req.body.leetcodeUsername);
  const passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
  let user;
  try {
    user = await User.create({
      ...req.body, email: identity.email, googleSubject: identity.sub, passwordHash, role: 'STUDENT',
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    throw new AppError(409, 'An account already exists. Return to log in.', 'DUPLICATE');
  }
  res.clearCookie(profileCookie, cookie);
  setAuthCookie(res, user);
  res.status(201).json({ success: true, user: user.toSelf() });
});
