import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query, insert, transaction } from './db.mjs';
import { assert, HttpError } from './errors.mjs';
import { text } from './validation.mjs';

function signingKey() {
  const value = process.env.JWT_SECRET;
  assert(value && Buffer.from(value, 'base64').length >= 32, 'Set JWT_SECRET to a base64 encoded key of at least 32 bytes', 503);
  return Buffer.from(value, 'base64');
}

export function signToken(user) {
  return jwt.sign({ role: user.role, userId: Number(user.id) }, signingKey(), {
    algorithm: 'HS256', subject: user.user_name, issuer: 'Agrotop', expiresIn: '24h',
  });
}

export function verifyToken(token) {
  const key = signingKey();
  try {
    return jwt.verify(token, key, { algorithms: ['HS256'], issuer: 'Agrotop' });
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }
}

export function requestToken(request) {
  const header = request.headers.get('authorization');
  if (header?.startsWith('Bearer ')) return header.slice(7);
  const cookie = request.headers.get('cookie')?.split(';').map(item => item.trim()).find(item => item.startsWith('token='));
  if (!cookie) return null;
  try { return decodeURIComponent(cookie.slice(6)); } catch { return null; }
}

export async function requireAdmin(request) {
  const token = requestToken(request);
  assert(token, 'Authentication required', 401);
  const claims = verifyToken(token);
  // Check the database so disabling an account takes effect immediately.
  const [user] = await query('SELECT id, user_name, role, is_active FROM `user` WHERE user_name = ?', [claims.sub]);
  assert(user && user.is_active, 'Account is inactive or missing', 401);
  assert(user.role === 'ADMIN', 'Administrator access required', 403);
  return user;
}

export function credentials(body) {
  const userName = text(body.userName, 'userName', { min: 3, max: 255 });
  assert(typeof body.password === 'string' && body.password.length >= 8, 'password must contain at least 8 characters');
  assert(Buffer.byteLength(body.password, 'utf8') <= 72, 'password must not exceed 72 UTF-8 bytes');
  return { userName, password: body.password };
}

export async function register(body, role = 'USER') {
  const { userName, password } = credentials(body);
  const passwordHash = await bcrypt.hash(password, 14);
  await transaction(async connection => {
    const existing = await query('SELECT id FROM `user` WHERE user_name = ? LIMIT 1', [userName], connection);
    assert(existing.length === 0, 'Username already exists', 409);
    await insert('user', { user_name: userName, password: passwordHash, role, is_active: true }, connection);
  });
  return { userName, role, active: true };
}

export async function login(body) {
  const userName = text(body.userName, 'userName');
  assert(typeof body.password === 'string' && Buffer.byteLength(body.password, 'utf8') <= 72, 'Invalid credentials', 401);
  const [user] = await query('SELECT id, user_name, password, role, is_active FROM `user` WHERE user_name = ?', [userName]);
  // bcryptjs accepts the $2a$/$2b$ hashes created by Spring BCryptPasswordEncoder.
  const matches = await bcrypt.compare(body.password, user?.password || '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy');
  assert(matches && user && user.is_active, 'Invalid credentials', 401);
  return signToken(user);
}
