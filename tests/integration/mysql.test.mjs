import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import mysql from 'mysql2/promise';
import { query, closeDatabase, insert, databaseConfig } from '../../src/server/db.mjs';
import { handleApi } from '../../src/server/api.mjs';
import { register } from '../../src/server/auth.mjs';
import { uploadPath } from '../../src/server/uploads.mjs';
import { findProductByCode } from '../../src/server/catalog.mjs';
import { migrateIdentities } from '../../src/server/migrate.mjs';

// This suite creates and drops tables ONLY in an explicitly named local test DB.
// Never reads application .env files or connects to the Spring database.
test('Spring API behavior against a real isolated MySQL database', async t => {
  assert(process.env.TEST_DATABASE_URL, 'Set TEST_DATABASE_URL to an empty local database named agrotop_test_...');
  const url = new URL(process.env.TEST_DATABASE_URL);
  assert(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname), 'Integration tests only accept localhost');
  assert(/^\/agrotop_test_[a-zA-Z0-9_]+$/.test(url.pathname), 'Test database name must start with agrotop_test_');
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  process.env.JWT_SECRET = randomBytes(32).toString('base64');
  process.env.UPLOAD_DIR = process.env.TEST_UPLOAD_DIR || await mkdtemp(path.join(os.tmpdir(), 'agrotop-integration-'));
  const tables = [];
  let adminToken;
  let category;
  let company;
  let product;
  let otherCompany;
  let capacity;
  let shell;
  let variant;
  const extraVariantIds = [];
  let topic;
  let article;
  let baseline;
  let apiRequests = 0;
  if (process.env.TEST_API_URL) assert(['localhost', '127.0.0.1'].includes(new URL(process.env.TEST_API_URL).hostname), 'HTTP tests only accept localhost');

  async function api(endpoint, method = 'GET', data, token = adminToken) {
    apiRequests++;
    const headers = {};
    if (token) headers.authorization = `Bearer ${token}`;
    const form = data instanceof FormData;
    if (data && !form) headers['content-type'] = 'application/json';
    const request = new Request(`${process.env.TEST_API_URL || 'http://localhost'}/api${endpoint}`, { method, headers,
      ...(data ? { body: form ? data : JSON.stringify(data) } : {}) });
    const response = process.env.TEST_API_URL ? await fetch(request) : await handleApi(request, new URL(request.url).pathname.slice(5).split('/').filter(Boolean));
    const body = response.status === 204 ? null : await response.json();
    return { response, data: body, status: response.status };
  }
  function expect(result, status = 200) {
    assert.equal(result.status, status, JSON.stringify(result.data)); return result.data;
  }
  function form(fields, files = [], fileKey = 'file') {
    const data = new FormData();
    for (const [key, value] of Object.entries(fields)) data.append(key, String(value));
    for (const file of files) data.append(fileKey, file);
    return data;
  }

  try {
    const [{ total }] = await query('SELECT COUNT(*) AS total FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()');
    assert.equal(Number(total), 0, 'Refusing to touch a non-empty test database');
    if (process.env.TEST_DUMP_FILE) {
      const dump = await readFile(process.env.TEST_DUMP_FILE, 'utf8');
      assert(!/^\s*(?:USE\s|CREATE\s+DATABASE|DROP\s+DATABASE|SOURCE\s|\\)/im.test(dump), 'Dump must not switch databases or contain client commands');
      const importer = await mysql.createConnection({ ...databaseConfig(), multipleStatements: true });
      try { await importer.query(dump); } finally { await importer.end(); }
      const names = [...dump.matchAll(/CREATE TABLE `(\w+)`/g)].map(match => match[1]);
      // Reverse cleanup order follows FK dependencies rather than dump order.
      for (const name of ['category','company','ingredient','product','capacity','shell_type','product_variant','topic','article','tag','article_tags','image','user']) {
        if (names.includes(name)) tables.push(name);
      }
      await migrateIdentities();
      assert.deepEqual(await migrateIdentities(), [], 'Database migration must be idempotent');
    } else {
      const schema = (await readFile(new URL('../../database/schema.sql', import.meta.url), 'utf8')).replace(/^--.*$/gm, '');
      for (const sql of schema.split(';').map(value => value.trim()).filter(Boolean)) {
        await query(sql);
        tables.push(sql.match(/^CREATE TABLE `?(\w+)/i)[1]);
      }
    }
    assert.equal((await query('SHOW TABLES')).length, 13, 'The complete Spring schema must be initialized');
    await query('SELECT COUNT(*) FROM `user`');
    const count = async (table, active) => Number((await query(`SELECT COUNT(*) AS total FROM \`${table}\`${active ? ` WHERE ${active} = TRUE` : ''}`))[0].total);
    baseline = { products: await count('product', 'is_active'), categories: await count('category', 'is_active'), companies: await count('company', 'is_active'), articles: await count('article') };

    await t.test('existing dump records match paginated HTTP responses and boolean flags', async () => {
      const products = await query('SELECT id, code, name, is_active, is_hot, ingredient_id, category_id, company_id FROM product ORDER BY ingredient_id IS NULL, ingredient_id, id');
      const active = products.filter(row => row.is_active);
      const found = [];
      const pages = Math.max(1, Math.ceil(active.length / 17));
      for (let page = 0; page < pages; page++) {
        const result = expect(await api(`/products/search?page=${page}&size=17`));
        assert.equal(result.totalElements, active.length);
        for (const product of result.products) {
          assert.equal(typeof product.active, 'boolean'); assert.equal(product.active, true);
          assert.equal(typeof product.isHot, 'boolean');
          found.push(product.id);
        }
      }
      assert.deepEqual(found, active.map(row => Number(row.id)));
      for (const row of products) {
        const result = await api(`/products/${row.id}`);
        if (!row.is_active) { expect(result, 404); continue; }
        const value = expect(result).data;
        assert.equal(value.name, row.name); assert.equal(value.code, row.code);
        assert.equal(value.isHot, row.is_hot);
        assert.equal(expect(await api(`/products/code/${encodeURIComponent(row.code)}`)).data.id, Number(row.id));
      }
      const hotCount = products.filter(row => row.is_active && row.is_hot).length;
      assert.equal(expect(await api('/products/hot')).totalElements, hotCount);
      assert.equal(expect(await api('/products/search?isHot=false')).totalElements, active.length - hotCount);
      for (const sortBy of ['id', 'name', 'code', 'price', 'createdAt', 'category', 'ingredient']) {
        for (const direction of ['asc', 'desc']) expect(await api(`/products/list?sortBy=${sortBy}&direction=${direction}&size=3`));
      }
      for (const companyId of [...new Set(active.map(row => row.company_id).filter(Boolean))]) {
        assert.equal(expect(await api(`/products/search?companyId=${companyId}`)).totalElements, active.filter(row => row.company_id === companyId).length);
      }
      for (const categoryId of [...new Set(active.map(row => row.category_id).filter(Boolean))]) {
        assert.equal(expect(await api(`/products/search?categoryId=${categoryId}`)).totalElements, active.filter(row => row.category_id === categoryId).length);
      }
      for (const ingredientId of [...new Set(active.map(row => row.ingredient_id).filter(Boolean))]) {
        assert.equal(expect(await api(`/products/search?ingredientId=${ingredientId}`)).totalElements, active.filter(row => row.ingredient_id === ingredientId).length);
      }
      if (active.length) {
        const reference = active[0];
        const related = expect(await api(`/products/search?productId=${reference.id}&excludeCurrentProduct=true`));
        assert.equal(related.totalElements, active.filter(row => row.company_id === reference.company_id && row.id !== reference.id).length);
      }
      const companies = await query('SELECT id, is_active, is_parent FROM company ORDER BY id');
      assert.equal(expect(await api('/companies/list')).length, baseline.companies);
      for (const row of companies) {
        const result = await api(`/companies/${row.id}`);
        if (!row.is_active) expect(result, 404);
        else assert.equal(expect(result).parent, row.is_parent);
      }
      const categories = expect(await api('/categories/list'));
      assert.equal(categories.total, baseline.categories);
      for (const row of categories.categories) {
        assert.equal(expect(await api(`/categories/${row.id}`)).id, row.id);
        const ingredients = expect(await api(`/ingredients/category/${row.id}`));
        const expected = await query('SELECT id, coming_soon FROM ingredient WHERE category_id = ? AND is_active = TRUE ORDER BY id', [row.id]);
        assert.deepEqual(ingredients.map(item => item.id), expected.map(item => Number(item.id)));
        assert.deepEqual(ingredients.map(item => item.comingSoon), expected.map(item => item.coming_soon));
      }
      const imageRows = await query('SELECT id FROM image ORDER BY numerical_order, id');
      const images = expect(await api('/images'));
      assert.deepEqual(images.map(row => row.id), imageRows.map(row => Number(row.id)));
      for (const row of images) assert.equal(expect(await api(`/images/${row.id}`)).path, row.path);
      assert.equal(expect(await api('/articles')).totalElements, baseline.articles);
      expect(await api('/topics')); expect(await api('/capacities')); expect(await api('/shell-types')); expect(await api('/product-variants'));
      for (const badQuery of ['size=101', 'page=-1', 'sortBy=toString', 'direction=wrong']) expect(await api(`/products/search?${badQuery}`), 400);
      expect(await api('/not-a-real-endpoint'), 404);
      expect(await api('/topics', 'PATCH'), 405);
      expect(await api('/categories/save', 'POST', { name: 'Denied' }, null), 401);
    });

    if (process.env.TEST_API_URL) t.test('every image referenced by the dump is served over HTTP', async () => {
      const images = await query('SELECT id, path FROM image ORDER BY id');
      for (const image of images) {
        const response = await fetch(new URL('/' + image.path.replace(/^\//, ''), process.env.TEST_API_URL));
        assert.equal(response.status, 200, `Image ${image.id} is unavailable`);
        assert(response.headers.get('content-type').startsWith('image/'));
        await sharp(Buffer.from(await response.arrayBuffer())).metadata();
      }
      console.log(`Verified ${images.length} original image URLs.`);
    });

    await t.test('registration, BCrypt login, role restrictions and inactive accounts', async () => {
      await register({ userName: 'test-admin', password: 'admin-password-123' }, 'ADMIN');
      await query("UPDATE `user` SET password = REPLACE(password, '$2b$', '$2a$') WHERE user_name = ?", ['test-admin']);
      const login = await api('/users/login', 'POST', { userName: 'test-admin', password: 'admin-password-123' }, null);
      adminToken = expect(login);
      assert(login.response.headers.get('set-cookie').includes('HttpOnly'));
      const user = expect(await api('/users/register', 'POST', { userName: 'test-user', password: 'user-password-123', role: 'ADMIN' }, null));
      assert.equal(user.role, 'USER');
      const userToken = expect(await api('/users/login', 'POST', { userName: 'test-user', password: 'user-password-123' }, null));
      expect(await api('/categories/save', 'POST', { name: 'Denied', description: 'Denied' }, userToken), 403);
      await query('UPDATE `user` SET is_active = FALSE WHERE user_name = ?', ['test-user']);
      expect(await api('/users/login', 'POST', { userName: 'test-user', password: 'user-password-123' }, null), 401);
      expect(await api('/users/login', 'POST', { userName: 'test-admin', password: 'incorrect' }, null), 401);
      expect(await api('/users/register', 'POST', { userName: 'test-admin', password: 'duplicate-password' }, null), 409);
      assert.equal(expect(await api('/users/register/admin', 'POST', { userName: 'test-created-admin', password: 'admin-password-456' })).role, 'ADMIN');
      const logout = await api('/users/logout', 'POST');
      expect(logout); assert(logout.response.headers.get('set-cookie').includes('Max-Age=0'));
      expect(await api('/categories/save', 'POST', { name: 'Denied' }, adminToken + 'tampered'), 401);
    });

    await t.test('categories, companies, capacities, shell types and ingredients', async () => {
      category = expect(await api('/categories/save', 'POST', { name: 'Danh mục thử', description: 'Mô tả thử' }), 201);
      company = expect(await api('/companies/save', 'POST', { name: 'Công ty thử', parent: true, email: 'test@example.com' }));
      otherCompany = expect(await api('/companies/save', 'POST', { name: 'Công ty khác' }));
      const child = expect(await api('/companies/save', 'POST', { name: 'Công ty con', parentCompany: { id: company.id } }));
      expect(await api(`/companies/${company.id}`, 'DELETE'), 409);
      expect(await api('/companies/save', 'POST', { id: company.id, name: company.name, parentCompanyId: child.id }), 400);
      assert.equal(expect(await api('/categories/list')).total, baseline.categories + 1);
      assert.equal(expect(await api('/companies/list')).length, baseline.companies + 3);
      capacity = expect(await api('/capacities', 'POST', { volume: '500 ml' }), 201);
      shell = expect(await api('/shell-types', 'POST', { name: 'Chai' }), 201);
      assert.equal(expect(await api(`/capacities/${capacity.id}`)).volume, '500 ml');
      assert.equal(expect(await api(`/shell-types/${shell.id}`)).name, 'Chai');
      const updatedCategory = expect(await api(`/categories/${category.id}`, 'PUT', { name: category.name, description: 'Mô tả đã cập nhật', active: true }));
      assert.equal(updatedCategory.description, 'Mô tả đã cập nhật');
      const ingredientId = await insert('ingredient', { name: 'Hoạt chất thử', description: 'Mô tả', category_id: category.id, created_at: new Date(), is_active: true, coming_soon: true });
      const ingredients = expect(await api(`/ingredients/category/${category.id}`));
      assert.equal(ingredients[0].id, Number(ingredientId)); assert.equal(ingredients[0].comingSoon, true);
    });

    const png = await sharp({ create: { width: 2, height: 2, channels: 3, background: '#80b500' } }).png().toBuffer();
    const image = () => new File([png], 'ảnh thử.png', { type: 'image/png' });
    const productFields = { name: 'ZZ_Codex_Test_Product', code: 'AGT-TEST', description: 'Mô tả sản phẩm', price: 12345, categoryId: 0, companyId: 0, isHot: true };

    await t.test('product multipart uploads, search filters, pagination, variants and code lookup', async () => {
      Object.assign(productFields, { categoryId: category.id, companyId: company.id });
      product = expect(await api('/products/create', 'POST', form(productFields, [image(), image()])), 201);
      assert.equal(product.images.length, 2); assert.equal(product.isHot, true); assert.equal(product.active, true);
      assert.equal(expect(await api('/products/search?name=ZZ_Codex_Test_Product&isHot=true')).products.length, 1);
      assert.equal(expect(await api('/products/search?name=ZZ_Codex_Test_Product&isHot=false')).products.length, 0);
      assert.equal(expect(await api(`/products/search?companyId=${otherCompany.id}`)).totalElements, 0);
      assert.equal(expect(await api(`/products/category/${category.id}`)).content.length, 1);
      assert.equal(expect(await api('/products/search?name=ZZ_Codex_Test_Product&page=1&size=1')).products.length, 0);
      assert.equal((await findProductByCode(product.code)).id, product.id);
      assert.equal(await findProductByCode('MISSING'), null);
      expect(await api('/products/create', 'POST', productFields), 409);
      variant = expect(await api('/product-variants/single', 'POST', { productId: product.id, shellTypeId: shell.id, capacityId: capacity.id, price: 30000, stock: 12 }), 201);
      assert.equal(variant.shellTypeName, 'Chai'); assert.equal(variant.capacityVolume, '500 ml');
      assert.equal(expect(await api(`/products/${product.id}`)).data.variants.length, 1);
      expect(await api(`/product-variants/product/${product.id}/batch`, 'POST', [{ shellTypeId: 999999, price: 0, stock: 0 }]), 404);
      assert.equal(expect(await api(`/product-variants/product/${product.id}`)).length, 1);
      expect(await api(`/capacities/${capacity.id}`, 'DELETE'), 409);
      expect(await api(`/capacities/${capacity.id}`, 'PUT', { volume: '1 L' }));
      expect(await api(`/shell-types/${shell.id}`, 'PUT', { name: 'Can' }));
      const reloaded = expect(await api(`/product-variants/${variant.id}`));
      assert.equal(reloaded.capacityVolume, '1 L'); assert.equal(reloaded.shellTypeName, 'Can');
      const changed = expect(await api(`/product-variants/${variant.id}`, 'PUT', { productId: product.id, shellTypeId: shell.id, capacityId: capacity.id, stock: 99, price: 45000 }));
      assert.equal(changed.stock, 99); assert.equal(changed.price, 45000);
      const batch = expect(await api(`/product-variants/product/${product.id}/batch`, 'POST', [
        { shellTypeId: shell.id, capacityId: capacity.id, price: 1, stock: 2 },
        { shellTypeId: shell.id, capacityId: capacity.id, price: 3, stock: 4 },
      ]), 201);
      extraVariantIds.push(...batch.map(row => row.id));
      assert.equal(expect(await api(`/product-variants/product/${product.id}`)).length, 3);
    });

    await t.test('image updates, ownership checks and rollback preserve existing files', async () => {
      const initial = product.images[0];
      const extra = expect(await api('/images/upload', 'POST', form({ categoryId: category.id }, [image()])));
      const foreignImage = expect(await api('/images')).find(item => item.path === extra[0]);
      expect(await api(`/products/${product.id}/images`, 'PUT', form({ removeImageIds: foreignImage.id })), 400);
      assert((await stat(uploadPath(foreignImage.path))).isFile());
      const updated = expect(await api(`/products/${product.id}`, 'PUT', form({ ...productFields, removeImageIds: initial.id }, [image()])));
      assert.equal(updated.images.length, 2);
      await assert.rejects(() => stat(uploadPath(initial.path)), { code: 'ENOENT' });
      const result = expect(await api(`/products/${product.id}/images`, 'POST', form({}, [image()])), 201);
      assert.equal(result.data.newImagesCount, 1); assert.equal(result.data.totalImages, 3);
      expect(await api(`/images/${foreignImage.id}`, 'PUT', { numericalOrder: 5, name: 'Renamed' }));
      assert.equal(expect(await api(`/images/${foreignImage.id}`)).name, 'Renamed');
      expect(await api(`/images/${foreignImage.id}`, 'DELETE'), 204);
      await assert.rejects(() => stat(uploadPath(foreignImage.path)), { code: 'ENOENT' });
      const invalid = new File(['not an image'], 'bad.png', { type: 'image/png' });
      expect(await api(`/products/${product.id}/images`, 'POST', form({}, [invalid])), 400);
      assert.equal(expect(await api(`/products/${product.id}`)).data.images.length, 3);
    });

    await t.test('topics, article tags, safe HTML, temp image promotion and optimistic locking', async () => {
      topic = expect(await api('/topics', 'POST', { name: 'Tin tức', description: 'Chủ đề dành cho kiểm thử' }), 201).data;
      expect(await api(`/topics/${topic.id}`, 'PUT', { name: 'Tin cập nhật', description: 'Chủ đề kiểm thử đã cập nhật', active: false }));
      assert.equal(expect(await api(`/topics/${topic.id}`)).data.active, false);
      const tagId = await insert('tag', { name: 'ZZ_Codex_Test_Tag' });
      const temp = expect(await api('/articles/images/temp', 'POST', form({}, [image()])));
      const fields = { title: 'Phân bón Đạm cho cây', author: 'Agrotop', topicId: topic.id, tagIds: tagId,
        content: `<h2>Nội dung</h2><img src="${temp.url}" onerror="bad()"><script>alert(1)</script>` };
      article = expect(await api('/articles', 'POST', form(fields, [image()], 'files')), 201).data;
      assert.equal(article.slug, 'phan-bon-dam-cho-cay');
      assert(article.content.includes('/uploads/images/articles/'));
      const promotedPath = article.content.match(/src="([^"]+)"/)[1];
      assert(!/onerror|script/.test(article.content)); assert.equal(article.images.length, 1);
      assert.deepEqual(article.tagIds, [Number(tagId)]);
      await assert.rejects(() => stat(uploadPath(temp.url)), { code: 'ENOENT' });
      assert.equal(expect(await api(`/articles/slug/${article.slug}`)).data.id, article.id);
      assert.equal(expect(await api('/articles')).totalElements, baseline.articles + 1);
      const updated = expect(await api(`/articles/${article.id}`, 'PUT', { title: fields.title, author: fields.author,
        content: '<p>Updated</p>', version: article.version })).data;
      assert.equal(updated.slug, article.slug); assert.equal(updated.views, 0);
      await assert.rejects(() => stat(uploadPath(promotedPath)), { code: 'ENOENT' });
      const attachment = article.images[0].path;
      const embedded = expect(await api(`/articles/${article.id}`, 'PUT', { title: fields.title, author: fields.author,
        content: `<p><img src="/${attachment}"></p>`, version: updated.version })).data;
      expect(await api(`/articles/${article.id}`, 'PUT', { title: fields.title, author: fields.author,
        content: '<p>Attachment retained in image metadata</p>', version: embedded.version }));
      assert((await stat(uploadPath(attachment))).isFile());
      expect(await api(`/articles/${article.id}`, 'PUT', { title: fields.title, author: fields.author, content: 'Stale', version: article.version }), 409);
      expect(await api(`/topics/${topic.id}`, 'DELETE'), 409);
      expect(await api('/articles', 'POST', { ...fields, title: 'Rollback this article', content: 'test', tagIds: '999999' }), 404);
      assert.equal(expect(await api('/articles')).totalElements, baseline.articles + 1);
      expect(await api(`/articles/${article.id}`, 'DELETE'));
      await assert.rejects(() => stat(uploadPath(attachment)), { code: 'ENOENT' });
      expect(await api(`/articles/${article.id}`), 404);
      expect(await api(`/topics/${topic.id}`, 'DELETE'));
    });

    await t.test('admin workspace manages disabled products, image visibility, ownership and pagination', async () => {
      for (const endpoint of ['/admin/session', '/admin/options', '/admin/summary', '/admin/products', '/admin/images']) {
        expect(await api(endpoint, 'GET', undefined, null), 401);
      }
      assert.equal(expect(await api('/admin/session')).user.userName, 'test-admin');
      const options = expect(await api('/admin/options'));
      assert(options.categories.some(item => item.id === category.id));
      assert(options.companies.some(item => item.id === company.id));
      assert(options.ingredients.some(item => item.categoryId === category.id));
      const detail = expect(await api(`/admin/products/${product.id}`)).data;
      const picture = detail.images[0];
      expect(await api(`/images/${picture.id}`, 'PUT', { active: false, numericalOrder: 7, name: 'Admin image test' }));
      assert(!expect(await api(`/products/${product.id}`)).data.images.some(item => item.id === picture.id));
      assert(expect(await api(`/admin/products/${product.id}`)).data.images.some(item => item.id === picture.id && !item.active));
      const filtered = expect(await api(`/admin/images?productId=${product.id}&active=false&name=Admin&size=1`));
      assert.equal(filtered.images.length, 1); assert.equal(filtered.images[0].id, picture.id);
      assert.equal(filtered.images[0].productCode, detail.code);
      assert.equal(filtered.images[0].numericalOrder, 7);
      const moved = expect(await api(`/images/${picture.id}`, 'PUT', { categoryId: category.id, active: true }));
      assert.equal(moved.productId, null); assert.equal(moved.categoryId, category.id); assert.equal(moved.path, picture.path);
      assert((await stat(uploadPath(moved.path))).isFile());
      assert(expect(await api(`/admin/images?owner=category&name=Admin`)).images.some(item => item.id === picture.id));
      expect(await api(`/images/${picture.id}`, 'PUT', { productId: product.id, numericalOrder: 1 }));
      const page0 = expect(await api('/admin/images?size=1&page=0'));
      const page1 = expect(await api('/admin/images?size=1&page=1'));
      assert.notEqual(page0.images[0].id, page1.images[0].id);
      for (const bad of ['owner=toString', 'sortBy=id%3BDROP', 'active=invalid', 'size=101', 'page=-1', 'productId=bad']) expect(await api(`/admin/images?${bad}`), 400);
      for (const bad of ['active=invalid', 'sortBy=id%3BDROP', 'size=101']) expect(await api(`/admin/products?${bad}`), 400);
      expect(await api(`/products/${product.id}`, 'PUT', { ...productFields, active: false }));
      expect(await api(`/products/${product.id}`), 404);
      assert.equal(expect(await api(`/admin/products/${product.id}`)).data.active, false);
      assert.equal(expect(await api('/admin/products?code=AGT-TEST&active=false')).totalElements, 1);
      assert.equal(expect(await api('/products/search?code=AGT-TEST&active=false&includeInactive=true')).totalElements, 0);
      const stats = expect(await api('/admin/summary'));
      const [{ total }] = await query('SELECT COUNT(*) AS total FROM product');
      assert.equal(stats.products.total, Number(total));
      assert(stats.products.total > stats.products.active);
      expect(await api(`/products/${product.id}`, 'PUT', { ...productFields, active: true }));
      assert.equal(expect(await api(`/products/${product.id}`)).data.active, true);
    });

    await t.test('product editor saves image edits, replacement and removal atomically', async () => {
      const before = expect(await api(`/admin/products/${product.id}`)).data;
      const [replace, remove] = before.images;
      const result = expect(await api(`/products/${product.id}`, 'PUT', form({
        ...productFields, name: 'Inline updated product', removeImageIds: String(remove.id),
        replacementImageIds: String(replace.id),
        imageUpdates: JSON.stringify([{ id: replace.id, name: 'Renamed replacement', numericalOrder: 2, active: false }]),
      }, [image(), image()])));
      assert.equal(result.name, 'Inline updated product');
      assert.equal(result.images.length, before.images.length);
      const replaced = result.images.find(item => item.id === replace.id);
      assert(replaced); assert.notEqual(replaced.path, replace.path);
      assert.equal(replaced.name, 'Renamed replacement'); assert.equal(replaced.numericalOrder, 2); assert.equal(replaced.active, false);
      assert(!result.images.some(item => item.id === remove.id));
      assert((await stat(uploadPath(replaced.path))).isFile());
      await assert.rejects(() => stat(uploadPath(replace.path)), { code: 'ENOENT' });
      await assert.rejects(() => stat(uploadPath(remove.path)), { code: 'ENOENT' });
      assert(!expect(await api(`/products/${product.id}`)).data.images.some(item => item.id === replace.id));
      const foreignPath = expect(await api('/images/upload', 'POST', form({ categoryId: category.id }, [image()])))[0];
      const foreign = expect(await api('/images')).find(item => item.path === foreignPath);
      for (const fields of [
        { imageUpdates: 'not-json' }, { imageUpdates: '{}' },
        { replacementImageIds: String(replace.id) },
        { imageUpdates: JSON.stringify([{ id: foreign.id, name: 'Denied', numericalOrder: 1, active: true }]) },
        { replacementImageIds: String(foreign.id) },
        { replacementImageIds: String(replace.id), removeImageIds: String(replace.id) },
        { removeImageIds: `${result.images[1].id},${foreign.id}` },
      ]) {
        const files = Object.keys(fields).length === 1 && fields.replacementImageIds === String(replace.id) ? [] : [image()];
        expect(await api(`/products/${product.id}`, 'PUT', form({ ...productFields, name: 'Must roll back', ...fields }, files)), 400);
        const unchanged = expect(await api(`/admin/products/${product.id}`)).data;
        assert.equal(unchanged.name, result.name);
        assert.deepEqual(unchanged.images, result.images);
        for (const item of result.images) assert((await stat(uploadPath(item.path))).isFile());
      }
      expect(await api(`/images/${foreign.id}`, 'DELETE'), 204);
      expect(await api(`/products/${product.id}`, 'PUT', { ...productFields }));
    });

    await t.test('soft deletes hide products and categories while retaining database records', async () => {
      expect(await api(`/products/${product.id}/toggle-hot`, 'PUT'));
      assert.equal(expect(await api('/products/hot?name=ZZ_Codex_Test_Product')).totalElements, 0);
      expect(await api(`/product-variants/${variant.id}`, 'DELETE'), 204);
      for (const id of extraVariantIds) expect(await api(`/product-variants/${id}`, 'DELETE'), 204);
      expect(await api(`/capacities/${capacity.id}`, 'DELETE'), 204);
      expect(await api(`/shell-types/${shell.id}`, 'DELETE'), 204);
      expect(await api(`/products/${product.id}`, 'DELETE'));
      expect(await api(`/products/${product.id}`), 404);
      assert.equal(expect(await api('/products/list')).totalElements, baseline.products);
      const [row] = await query('SELECT is_active FROM product WHERE id = ?', [product.id]);
      assert.equal(row.is_active, false);
      expect(await api(`/categories/${category.id}`, 'DELETE'));
      assert.equal(expect(await api('/categories/list')).total, baseline.categories);
      assert.equal(expect(await api('/health')).status, 'ok');
      expect(await api('/maintenance/temp-images', 'POST'));
      assert.equal(expect(await api('/')).backend, 'Next.js');
    });
  } finally {
    // Node's test runner may schedule subtests after their registration returns.
    // The after hook waits for all of them before removing their database tables.
    t.after(async () => {
      for (const table of tables.reverse()) await query(`DROP TABLE \`${table}\``);
      await closeDatabase();
      if (!process.env.TEST_UPLOAD_DIR) await rm(process.env.UPLOAD_DIR, { recursive: true, force: true });
      console.log(`Verified ${apiRequests} API requests${process.env.TEST_API_URL ? ' over HTTP' : ' through route handlers'}.`);
    });
  }
});
