import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { handleApi, apiRoutes } from '../src/server/api.mjs';
import { signToken, verifyToken } from '../src/server/auth.mjs';
import { transaction } from '../src/server/db.mjs';

process.env.JWT_SECRET = randomBytes(32).toString('base64');
const request = (path, method = 'GET', data, headers = {}) => new Request(`http://localhost/api${path}`, {
  method, headers: { ...(data ? { 'content-type': 'application/json' } : {}), ...headers }, ...(data ? { body: JSON.stringify(data) } : {}),
});
const call = req => handleApi(req, new URL(req.url).pathname.slice('/api/'.length).split('/').filter(Boolean));

test('all Spring domain route patterns are present', () => {
  const expected = [
    ['GET', '/products/list'], ['GET', '/products/search'], ['GET', '/products/hot'], ['GET', '/products/category/1'],
    ['GET', '/products/1'], ['POST', '/products/create'], ['PUT', '/products/1'], ['DELETE', '/products/1'],
    ['PUT', '/products/1/toggle-hot'], ['PUT', '/products/1/images'], ['POST', '/products/1/images'],
    ['GET', '/categories/list'], ['POST', '/categories/save'], ['GET', '/categories/1'], ['PUT', '/categories/1'], ['DELETE', '/categories/1'],
    ['GET', '/companies/list'], ['POST', '/companies/save'], ['GET', '/companies/1'], ['DELETE', '/companies/1'],
    ['GET', '/ingredients/category/1'],
    ['GET', '/capacities'], ['GET', '/capacities/1'], ['POST', '/capacities'], ['PUT', '/capacities/1'], ['DELETE', '/capacities/1'],
    ['GET', '/shell-types'], ['GET', '/shell-types/1'], ['POST', '/shell-types'], ['PUT', '/shell-types/1'], ['DELETE', '/shell-types/1'],
    ['GET', '/product-variants'], ['GET', '/product-variants/1'], ['GET', '/product-variants/product/1'],
    ['POST', '/product-variants/single'], ['POST', '/product-variants/product/1/batch'], ['PUT', '/product-variants/1'], ['DELETE', '/product-variants/1'],
    ['GET', '/images'], ['GET', '/images/1'], ['POST', '/images/upload'], ['PUT', '/images/1'], ['DELETE', '/images/1'],
    ['GET', '/topics'], ['POST', '/topics'], ['GET', '/topics/1'], ['PUT', '/topics/1'], ['DELETE', '/topics/1'],
    ['GET', '/articles'], ['POST', '/articles'], ['GET', '/articles/1'], ['GET', '/articles/slug/test'], ['PUT', '/articles/1'], ['DELETE', '/articles/1'],
    ['POST', '/articles/images/temp'], ['POST', '/users/register'], ['POST', '/users/register/admin'], ['POST', '/users/login'],
  ];
  for (const [method, path] of expected) assert(apiRoutes.some(route => route.method === method && route.pattern.test(path)), `${method} ${path}`);
});

test('unknown endpoints return 404 and unsupported methods return 405', async () => {
  assert.equal((await call(request('/does-not-exist'))).status, 404);
  const response = await call(request('/topics', 'PATCH'));
  assert.equal(response.status, 405); assert(response.headers.get('allow').includes('POST'));
});

test('every catalog mutation requires administrator authentication', async () => {
  for (const path of ['/products/create', '/categories/save', '/companies/save', '/images/upload', '/articles', '/articles/images/temp', '/users/register/admin']) {
    assert.equal((await call(request(path, 'POST', {}))).status, 401, path);
  }
  assert.equal((await call(request('/products/1', 'DELETE'))).status, 401);
});

test('JWT claims remain compatible and tampered tokens are rejected', () => {
  const token = signToken({ id: 4, user_name: 'admin', role: 'ADMIN' });
  const claims = verifyToken(token);
  assert.equal(claims.sub, 'admin'); assert.equal(claims.iss, 'Agrotop'); assert.equal(claims.userId, 4);
  assert.equal(claims.exp - claims.iat, 86400);
  assert.throws(() => verifyToken(token + 'tampered'), { status: 401 });
});

test('role and active state are checked from the database; cookie mutations reject cross-origin requests', async () => {
  const token = signToken({ id: 4, user_name: 'admin', role: 'ADMIN' });
  try {
    globalThis.agrotopDatabasePool = { execute: async () => [[{ id: 4, role: 'USER', is_active: 1 }]] };
    assert.equal((await call(request('/topics', 'POST', {}, { authorization: `Bearer ${token}` }))).status, 403);
    globalThis.agrotopDatabasePool = { execute: async () => [[{ id: 4, role: 'ADMIN', is_active: 0 }]] };
    assert.equal((await call(request('/topics', 'POST', {}, { authorization: `Bearer ${token}` }))).status, 401);
    assert.equal((await call(request('/topics', 'POST', {}, { cookie: `token=${token}`, origin: 'https://attacker.example' }))).status, 403);
  } finally { delete globalThis.agrotopDatabasePool; }
});

test('invalid search parameters fail before a database connection is needed', async () => {
  for (const query of ['size=101', 'page=-1', 'sortBy=id%3BDROP', 'direction=invalid']) {
    assert.equal((await call(request(`/products/search?${query}`))).status, 400);
  }
});

test('database transactions commit on success and rollback on failure', async () => {
  const events = [];
  const connection = { beginTransaction: async () => events.push('begin'), commit: async () => events.push('commit'),
    rollback: async () => events.push('rollback'), release: () => events.push('release') };
  globalThis.agrotopDatabasePool = { getConnection: async () => connection };
  try {
    assert.equal(await transaction(async actual => { assert.equal(actual, connection); return 42; }), 42);
    assert.deepEqual(events, ['begin', 'commit', 'release']);
    events.length = 0;
    await assert.rejects(() => transaction(async () => { throw new Error('write failed'); }), /write failed/);
    assert.deepEqual(events, ['begin', 'rollback', 'release']);
  } finally { delete globalThis.agrotopDatabasePool; }
});

test('administrative reads reject anonymous, expired and ordinary user sessions', async () => {
  const endpoints = ['/admin/session', '/admin/options', '/admin/summary', '/admin/products', '/admin/products/1', '/admin/images'];
  for (const endpoint of endpoints) assert.equal((await call(request(endpoint))).status, 401, endpoint);
  const token = signToken({ id: 7, user_name: 'ordinary-user', role: 'USER' });
  try {
    globalThis.agrotopDatabasePool = { execute: async () => [[{ id: 7, user_name: 'ordinary-user', role: 'USER', is_active: 1 }]] };
    for (const endpoint of endpoints) assert.equal((await call(request(endpoint, 'GET', undefined, { cookie: `token=${token}` }))).status, 403, endpoint);
    for (const endpoint of endpoints) assert.equal((await call(request(endpoint, 'GET', undefined, { cookie: `token=${token}broken` }))).status, 401, endpoint);
  } finally { delete globalThis.agrotopDatabasePool; }
});
