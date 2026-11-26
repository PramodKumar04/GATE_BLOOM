import 'dotenv/config';
import express from 'express';
import compression from 'compression';
import { MongoClient, ObjectId } from 'mongodb';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const scrypt = promisify(crypto.scrypt);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB = process.env.MONGODB_DB || 'bloom';
const SIGNUP_CODE = process.env.SIGNUP_CODE || '';
const TOKEN_TTL_MS = 30 * 24 * 3600 * 1000;
const STARTED = Date.now();

let JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  JWT_SECRET = crypto.randomBytes(32).toString('hex');
  console.warn('[bloom] JWT_SECRET not set — using a temporary secret. Everyone will be signed out when the server restarts.');
}

// Every piece of app state is stored as one document per user + key.
const ALLOWED_KEYS = new Set([
  'profile', 'dream', 'concepts', 'tasks', 'sessions', 'pyq', 'mistakes',
  'mocks', 'favorites', 'milestones', 'customQuotes',
]);

let db = null;
let users = null;
let state = null;

async function connectDb() {
  if (!MONGODB_URI) {
    console.warn('[bloom] MONGODB_URI not set — accounts and sync are unavailable until it is configured.');
    return;
  }
  try {
    const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
    await client.connect();
    db = client.db(MONGODB_DB);
    users = db.collection('users');
    state = db.collection('state');
    await users.createIndex({ email: 1 }, { unique: true });
    await state.createIndex({ userId: 1 });
    console.log(`[bloom] Connected to MongoDB database "${MONGODB_DB}"`);
  } catch (err) {
    console.error('[bloom] MongoDB connection failed:', err.message);
    db = users = state = null;
    setTimeout(connectDb, 15000);
  }
}

// ---------- auth helpers ----------
const b64url = (buf) => Buffer.from(buf).toString('base64url');

function signToken(payload) {
  const body = b64url(JSON.stringify({ ...payload, exp: Date.now() + TOKEN_TTL_MS }));
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig) return null;
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    return p.exp > Date.now() ? p : null;
  } catch {
    return null;
  }
}

async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(pw, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

async function checkPassword(pw, stored) {
  const [, saltHex, hashHex] = String(stored).split('$');
  if (!saltHex || !hashHex) return false;
  const hash = await scrypt(pw, Buffer.from(saltHex, 'hex'), 64);
  const expected = Buffer.from(hashHex, 'hex');
  return expected.length === hash.length && crypto.timingSafeEqual(hash, expected);
}

const publicUser = (u) => ({ id: String(u._id), name: u.name, email: u.email, createdAt: u.createdAt });

// Simple in-memory rate limit for auth endpoints: 10 attempts / 15 min per IP.
const attempts = new Map();
function rateLimit(req, res, next) {
  const now = Date.now();
  const rec = attempts.get(req.ip);
  if (!rec || rec.reset < now) {
    attempts.set(req.ip, { count: 1, reset: now + 15 * 60 * 1000 });
    return next();
  }
  if (++rec.count > 10) return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes and try again.' });
  next();
}

function requireDb(_req, res, next) {
  if (!db) return res.status(503).json({ error: 'The database is not connected yet. Please try again in a moment.' });
  next();
}

async function requireAuth(req, res, next) {
  const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const p = verifyToken(token);
  if (!p?.sub || !ObjectId.isValid(p.sub)) return res.status(401).json({ error: 'Please sign in again.' });
  req.userId = p.sub;
  next();
}

const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

// ---------- app ----------
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(compression());
app.use(express.json({ limit: '8mb' }));

app.get('/api/health', async (_req, res) => {
  let dbOk = false;
  let dbLatencyMs = null;
  if (db) {
    const t = Date.now();
    try {
      await db.command({ ping: 1 });
      dbOk = true;
      dbLatencyMs = Date.now() - t;
    } catch { /* reported as down */ }
  }
  res.json({ ok: true, db: dbOk, dbLatencyMs, dbConfigured: !!MONGODB_URI, uptimeSec: Math.round((Date.now() - STARTED) / 1000), time: new Date().toISOString() });
});

app.get('/api/config', (_req, res) => res.json({ db: !!db, signupCode: !!SIGNUP_CODE }));

app.post('/api/auth/register', rateLimit, requireDb, async (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 60);
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!name) return res.status(400).json({ error: 'Please tell Bloom your name.' });
  if (!validEmail(email)) return res.status(400).json({ error: 'That email doesn’t look right.' });
  if (password.length < 8) return res.status(400).json({ error: 'Use at least 8 characters for your password.' });
  if (SIGNUP_CODE && String(req.body?.code || '') !== SIGNUP_CODE) return res.status(403).json({ error: 'That invite code isn’t correct.' });
  try {
    const doc = { name, email, passwordHash: await hashPassword(password), createdAt: new Date() };
    const r = await users.insertOne(doc);
    const user = { ...doc, _id: r.insertedId };
    res.status(201).json({ token: signToken({ sub: String(r.insertedId) }), user: publicUser(user) });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'An account with this email already exists. Try signing in.' });
    res.status(500).json({ error: 'Could not create your account. Please try again.' });
  }
});

app.post('/api/auth/login', rateLimit, requireDb, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const user = await users.findOne({ email });
  if (!user || !(await checkPassword(password, user.passwordHash))) {
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }
  attempts.delete(req.ip);
  await users.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
  res.json({ token: signToken({ sub: String(user._id) }), user: publicUser(user) });
});

app.get('/api/auth/me', requireDb, requireAuth, async (req, res) => {
  const user = await users.findOne({ _id: new ObjectId(req.userId) });
  if (!user) return res.status(401).json({ error: 'Please sign in again.' });
  res.json({ user: publicUser(user) });
});

app.post('/api/auth/password', rateLimit, requireDb, requireAuth, async (req, res) => {
  const { current = '', next = '' } = req.body || {};
  if (String(next).length < 8) return res.status(400).json({ error: 'Use at least 8 characters for your new password.' });
  const user = await users.findOne({ _id: new ObjectId(req.userId) });
  if (!user || !(await checkPassword(String(current), user.passwordHash))) return res.status(401).json({ error: 'Your current password is incorrect.' });
  await users.updateOne({ _id: user._id }, { $set: { passwordHash: await hashPassword(String(next)) } });
  res.json({ ok: true });
});

app.patch('/api/auth/me', requireDb, requireAuth, async (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 60);
  if (!name) return res.status(400).json({ error: 'Name can’t be empty.' });
  await users.updateOne({ _id: new ObjectId(req.userId) }, { $set: { name } });
  const user = await users.findOne({ _id: new ObjectId(req.userId) });
  res.json({ user: publicUser(user) });
});

app.get('/api/state', requireDb, requireAuth, async (req, res) => {
  try {
    const docs = await state.find({ userId: req.userId }).toArray();
    const out = {};
    for (const d of docs) out[d.key] = { value: d.value, updatedAt: d.updatedAt };
    res.json(out);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/state/:key', requireDb, requireAuth, async (req, res) => {
  const { key } = req.params;
  if (!ALLOWED_KEYS.has(key)) return res.status(400).json({ error: 'Unknown key' });
  const { value, updatedAt } = req.body || {};
  const ts = Number(updatedAt) || Date.now();
  try {
    // Only write when this update is newer than what is stored (protects against stale tabs/devices).
    await state.updateOne(
      { _id: `${req.userId}:${key}`, $or: [{ updatedAt: { $lte: ts } }, { updatedAt: { $exists: false } }] },
      { $set: { userId: req.userId, key, value, updatedAt: ts } },
      { upsert: true },
    );
    res.json({ ok: true, updatedAt: ts });
  } catch (err) {
    if (err.code === 11000) return res.json({ ok: true, stale: true });
    res.status(500).json({ error: err.message });
  }
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

// Serve the built React app.
const dist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { maxAge: '7d', index: false }));
  app.get('*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(dist, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => res.send('Bloom API is running. Build the client with "npm run build".'));
}

app.listen(PORT, () => console.log(`[bloom] Listening on http://localhost:${PORT}`));
connectDb();
