import test from 'node:test';
import assert from 'node:assert/strict';
import { integer, boolean, number, ids, pagination, readBody, slugify } from '../src/server/validation.mjs';
import { productFilters } from '../src/server/catalog.mjs';
import { cleanContent } from '../src/server/content.mjs';
import { databaseConfig, mysqlTypeCast } from '../src/server/db.mjs';
import { mediaUrl } from '../src/libs/mediaUrl.js';
import { errorResponse } from '../src/server/errors.mjs';

test('invalid pagination and SQL sort expressions are rejected', () => {
  const fields = { id: 'p.id', price: 'p.price' };
  for (const query of ['page=-1', 'size=0', 'size=101', 'page=1.5', 'sortBy=id%3BDELETE', 'direction=sideways', 'sortBy=toString']) {
    assert.throws(() => pagination(new URLSearchParams(query), fields), { status: 400 });
  }
  assert.deepEqual(pagination(new URLSearchParams('page=2&size=12&sortBy=price&direction=DESC'), fields),
    { page: 2, size: 12, offset: 24, sort: 'p.price', direction: 'desc', sortBy: 'price' });
});

test('numbers, booleans and repeated/comma-separated IDs are validated', () => {
  assert.equal(integer('12', 'id'), 12);
  for (const input of ['1x', '0', null, '9007199254740992']) assert.throws(() => integer(input, 'id'));
  assert.equal(number('12.50', 'price'), 12.5);
  for (const input of ['', -1, 'Infinity', true]) assert.throws(() => number(input, 'price'));
  assert.equal(boolean('false'), false);
  assert.throws(() => boolean('yes'));
  assert.deepEqual(ids(['1,2', '2', '3'], 'tagIds'), [1, 2, 3]);
});

test('search strings remain bound parameters and false hot filter is preserved', () => {
  const search = "' OR 1=1 --";
  const filter = productFilters(new URLSearchParams({ name: search, isHot: 'false', categoryId: '2', ingredientId: '3' }));
  assert(!filter.where.includes(search));
  assert(filter.where.includes('p.is_active = TRUE'));
  assert.deepEqual(filter.values, [2, 3, false, ...Array(5).fill(`%${search}%`)]);
});

test('Vietnamese slugs retain word boundaries and normalize đ', () => {
  assert.equal(slugify('Phân bón Đạm – cho cây trồng'), 'phan-bon-dam-cho-cay-trong');
});

test('article HTML keeps content and images while removing executable markup', () => {
  const result = cleanContent('<h2>Tiêu đề</h2><script>alert(1)</script><img src="/uploads/a.png" onerror="alert(2)"><a href="javascript:alert(3)">link</a>');
  assert(result.includes('<h2>Tiêu đề</h2>'));
  assert(result.includes('src="/uploads/a.png"'));
  assert(!/script|onerror|javascript:|alert/.test(result));
});

test('JSON and multipart parsing accept original Spring field names', async () => {
  const form = new FormData();
  form.append('tagIds', '1,2'); form.append('tagIds', '3');
  form.append('name', 'Test'); form.append('file', new File(['image'], 'a.png', { type: 'image/png' }));
  const parsed = await readBody(new Request('http://localhost/api/products/create', { method: 'POST', body: form }));
  assert.deepEqual(parsed.body.tagIds, ['1,2', '3']);
  assert.equal(parsed.files.length, 1);
  await assert.rejects(() => readBody(new Request('http://localhost/api/users/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' })), { status: 400 });
});

test('database config accepts encoded credentials and never enables multiple statements', () => {
  const config = databaseConfig({ DATABASE_URL: 'mysql://user:p%40ss@localhost:3307/agrotop', DB_SSL: 'true' });
  assert.equal(config.password, 'p@ss'); assert.equal(config.port, 3307);
  assert.equal(config.multipleStatements, false); assert.equal(config.ssl.rejectUnauthorized, true);
  assert.throws(() => databaseConfig({}), { code: 'DB_NOT_CONFIGURED' });
});

test('Hibernate BIT(1) fields preserve false, true and null', () => {
  assert.equal(mysqlTypeCast({ type: 'BIT', length: 1, buffer: () => Buffer.from([0]) }), false);
  assert.equal(mysqlTypeCast({ type: 'BIT', length: 1, buffer: () => Buffer.from([1]) }), true);
  assert.equal(mysqlTypeCast({ type: 'BIT', length: 1, buffer: () => null }), null);
  assert.equal(mysqlTypeCast({ type: 'LONG', length: 1 }, () => 'unchanged'), 'unchanged');
});

test('database input limit errors return 400 without exposing SQL values', async () => {
  const response = errorResponse({ code: 'ER_DATA_TOO_LONG', sql: 'private SQL values' });
  assert.equal(response.status, 400);
  assert(!(await response.text()).includes('private SQL'));
});

test('media URLs work with local uploads, legacy Windows separators and remote images', () => {
  assert.equal(mediaUrl('uploads/images/a.jpg'), '/uploads/images/a.jpg');
  assert.equal(mediaUrl('/uploads/images/a.jpg'), '/uploads/images/a.jpg');
  assert.equal(mediaUrl('uploads\\images\\a.jpg'), '/uploads/images/a.jpg');
  assert.equal(mediaUrl('https://example.com/a.jpg'), 'https://example.com/a.jpg');
  assert.equal(mediaUrl(undefined), '/img/products/comingSoon.jpg');
});

test('public product queries cannot reveal disabled products with admin query parameters', () => {
  const params = new URLSearchParams('includeInactive=true&active=false');
  const publicFilters = productFilters(params);
  assert.equal(publicFilters.where, 'p.is_active = TRUE');
  assert.deepEqual(publicFilters.values, []);
  const adminFilters = productFilters(params, { includeInactive: true });
  assert.equal(adminFilters.where, '1 = 1 AND p.is_active = ?');
  assert.deepEqual(adminFilters.values, [false]);
  assert.throws(() => productFilters(new URLSearchParams('active=invalid'), { includeInactive: true }), { status: 400 });
});
