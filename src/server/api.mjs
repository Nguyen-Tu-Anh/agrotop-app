import { query, insert, update, transaction } from './db.mjs';
import { errorResponse, assert, HttpError } from './errors.mjs';
import { integer, text, readBody } from './validation.mjs';
import { requireAdmin, register, login } from './auth.mjs';
import * as catalog from './catalog.mjs';
import * as content from './content.mjs';
import { saveTempImage, cleanupTempImages } from './uploads.mjs';

const json = (data, status = 200) => Response.json(data, { status });
const success = (data, message, status = 200) => json({ data, message, status }, status);
const empty = () => new Response(null, { status: 204 });
const routes = [];
function route(method, pattern, handler, admin = method !== 'GET') { routes.push({ method, pattern, handler, admin }); }

route('GET', /^\/$/, async () => json({ name: 'Agrotop', backend: 'Next.js' }));
route('GET', /^\/health$/, async () => { await query('SELECT 1'); return json({ status: 'ok' }); });

route('POST', /^\/users\/register$/, async ({ body }) => json(await register(body)), false);
route('POST', /^\/users\/register\/admin$/, async ({ body }) => json(await register(body, 'ADMIN')));
route('POST', /^\/users\/login$/, async ({ body }) => {
  const token = await login(body);
  const response = json(token);
  response.headers.set('Set-Cookie', `token=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
  response.headers.set('Cache-Control', 'no-store');
  return response;
}, false);
route('POST', /^\/users\/logout$/, async () => {
  const response = json({ message: 'Logged out' });
  response.headers.set('Set-Cookie', 'token=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
  return response;
}, false);

route('GET', /^\/admin\/session$/, async ({ adminUser }) => json({ user: { id: Number(adminUser.id), userName: adminUser.user_name, role: adminUser.role } }), true);
route('GET', /^\/admin\/summary$/, async () => {
  const [products, images] = await Promise.all([
    query('SELECT COUNT(*) AS total, COALESCE(SUM(is_active = TRUE), 0) AS active FROM product'),
    query('SELECT COUNT(*) AS total, COALESCE(SUM(is_active = TRUE), 0) AS active FROM image'),
  ]);
  return json({ products: { total: Number(products[0].total), active: Number(products[0].active) }, images: { total: Number(images[0].total), active: Number(images[0].active) } });
}, true);
route('GET', /^\/admin\/options$/, async () => json(await catalog.adminOptions()), true);
route('GET', /^\/admin\/products$/, async ({ params }) => json(await catalog.listProducts(params, { includeInactive: true, defaultSort: 'id' })), true);
route('GET', /^\/admin\/products\/([^/]+)$/, async ({ match }) => success(await catalog.getProduct(match[1], undefined, true), 'Product retrieved successfully'), true);
route('GET', /^\/admin\/images$/, async ({ params }) => json(await catalog.listAdminImages(params)), true);

route('GET', /^\/products\/(list|search|hot)$/, async ({ params, match }) => json(await catalog.listProducts(params, {
  ...(match[1] === 'hot' ? { isHot: true } : {}), defaultSort: match[1] === 'search' ? 'ingredient' : 'id',
})));
route('GET', /^\/products\/code\/([^/]+)$/, async ({ match }) => {
  const product = await catalog.findProductByCode(match[1]);
  assert(product, 'Product not found', 404);
  return success(product, 'Product retrieved successfully');
});
route('GET', /^\/products\/category\/([^/]+)$/, async ({ params, match }) => {
  const result = await catalog.listProducts(params, { categoryId: integer(match[1], 'categoryId'), defaultSort: 'id' });
  return json({ content: result.products, currentPage: result.currentPage, totalPages: result.totalPages, totalItems: result.totalElements, pageSize: result.pageSize });
});
route('POST', /^\/products\/create$/, async ({ body, files }) => json(await catalog.saveProduct(null, body, files), 201));
route('GET', /^\/products\/([^/]+)$/, async ({ match }) => success(await catalog.getProduct(match[1]), 'Product retrieved successfully'));
route('PUT', /^\/products\/([^/]+)$/, async ({ match, body, files }) => json(await catalog.saveProduct(integer(match[1], 'id'), body, files)));
route('DELETE', /^\/products\/([^/]+)$/, async ({ match }) => {
  await catalog.deactivate('product', integer(match[1], 'id')); return success(null, 'Product deleted successfully');
});
route('PUT', /^\/products\/([^/]+)\/toggle-hot$/, async ({ match }) => {
  const id = integer(match[1], 'id');
  const product = await transaction(async connection => {
    await catalog.requireRecord('product', id, connection);
    await query('UPDATE product SET is_hot = NOT is_hot WHERE id = ?', [id], connection);
    return catalog.getProduct(id, connection);
  });
  return success(product, 'Product hot status updated successfully');
});
route('PUT', /^\/products\/([^/]+)\/images$/, async ({ match, body, files }) =>
  success((await catalog.changeProductImages(integer(match[1], 'id'), body, files)).images, 'Product images updated successfully'));
route('POST', /^\/products\/([^/]+)\/images$/, async ({ match, body, files }) => {
  assert(files.length > 0, 'At least one file is required');
  const product = await catalog.changeProductImages(integer(match[1], 'id'), {}, files);
  const newImages = product.images.slice(-files.length);
  return success({ newImages, allImages: product.images, totalImages: product.images.length, newImagesCount: newImages.length }, 'Product images added successfully', 201);
});

route('GET', /^\/categories\/list$/, async () => json(await catalog.listCategories()));
route('POST', /^\/categories\/save$/, async ({ body }) => json(await catalog.saveCategory(body.id ? integer(body.id, 'id') : null, body), 201));
route('GET', /^\/categories\/([^/]+)$/, async ({ match }) => json(await catalog.getCategory(integer(match[1], 'id'))));
route('PUT', /^\/categories\/([^/]+)$/, async ({ match, body }) => json(await catalog.saveCategory(integer(match[1], 'id'), body)));
route('DELETE', /^\/categories\/([^/]+)$/, async ({ match }) => {
  await catalog.deactivate('category', integer(match[1], 'id')); return json({ message: 'Category deleted successfully' });
});

route('GET', /^\/companies\/list$/, async () => json(await catalog.listCompanies()));
route('POST', /^\/companies\/save$/, async ({ body }) => json(await catalog.saveCompany(body.id ? integer(body.id, 'id') : null, body)));
route('GET', /^\/companies\/([^/]+)$/, async ({ match }) => json(await catalog.getCompany(match[1])));
route('DELETE', /^\/companies\/([^/]+)$/, async ({ match }) => {
  await catalog.deactivate('company', integer(match[1], 'id')); return json('Company deleted');
});
route('GET', /^\/ingredients\/category\/([^/]+)$/, async ({ match }) => json(await catalog.listIngredients(match[1])));

for (const [resource, table, field] of [['capacities', 'capacity', 'volume'], ['shell-types', 'shell_type', 'name']]) {
  route('GET', new RegExp(`^/${resource}$`), async () => json((await query(`SELECT id, ${field} FROM ${table} ORDER BY id`)).map(catalog.dto)));
  route('GET', new RegExp(`^/${resource}/([^/]+)$`), async ({ match }) => json(catalog.dto(await catalog.requireRecord(table, integer(match[1], 'id')))));
  route('POST', new RegExp(`^/${resource}$`), async ({ body }) => {
    const value = text(body[field], field);
    const id = await insert(table, { [field]: value }); return json({ id, [field]: value }, 201);
  });
  route('PUT', new RegExp(`^/${resource}/([^/]+)$`), async ({ match, body }) => {
    const id = integer(match[1], 'id');
    const data = { [field]: text(body[field], field) };
    await transaction(async connection => { await catalog.requireRecord(table, id, connection); await update(table, id, data, connection); });
    return json({ id, ...data });
  });
  route('DELETE', new RegExp(`^/${resource}/([^/]+)$`), async ({ match }) => {
    const id = integer(match[1], 'id');
    await transaction(async connection => { await catalog.requireRecord(table, id, connection); await query(`DELETE FROM ${table} WHERE id = ?`, [id], connection); });
    return empty();
  });
}

route('GET', /^\/product-variants$/, async () => json(await catalog.listVariants()));
route('GET', /^\/product-variants\/product\/([^/]+)$/, async ({ match }) => json(await catalog.listVariants(match[1])));
route('POST', /^\/product-variants\/single$/, async ({ body }) => json((await catalog.saveVariants([body]))[0], 201));
route('POST', /^\/product-variants\/product\/([^/]+)\/batch$/, async ({ match, body }) => json(await catalog.saveVariants(body, integer(match[1], 'productId')), 201));
route('GET', /^\/product-variants\/([^/]+)$/, async ({ match }) => json(await catalog.getVariant(match[1])));
route('PUT', /^\/product-variants\/([^/]+)$/, async ({ match, body }) => json((await catalog.saveVariants([body], undefined, integer(match[1], 'id')))[0]));
route('DELETE', /^\/product-variants\/([^/]+)$/, async ({ match }) => {
  const id = integer(match[1], 'id');
  await transaction(async connection => { await catalog.requireRecord('product_variant', id, connection); await query('DELETE FROM product_variant WHERE id = ?', [id], connection); });
  return empty();
});

route('GET', /^\/images$/, async () => json(await catalog.listImages()));
route('POST', /^\/images\/upload$/, async ({ body, files }) => json(await catalog.uploadImages(body, files)));
route('GET', /^\/images\/([^/]+)$/, async ({ match }) => json(await catalog.getImage(match[1])));
route('PUT', /^\/images\/([^/]+)$/, async ({ match, body }) => json(await catalog.updateImage(integer(match[1], 'id'), body)));
route('DELETE', /^\/images\/([^/]+)$/, async ({ match }) => { await catalog.deleteImage(integer(match[1], 'id')); return empty(); });

route('GET', /^\/topics$/, async ({ params }) => json(await content.listTopics(params)));
route('POST', /^\/topics$/, async ({ body }) => success(await content.saveTopic(null, body), 'Topic created successfully', 201));
route('GET', /^\/topics\/([^/]+)$/, async ({ match }) => success(await content.getTopic(match[1]), 'Topic retrieved successfully'));
route('PUT', /^\/topics\/([^/]+)$/, async ({ match, body }) => success(await content.saveTopic(integer(match[1], 'id'), body), 'Topic updated successfully'));
route('DELETE', /^\/topics\/([^/]+)$/, async ({ match }) => { await content.deleteTopic(integer(match[1], 'id')); return success(null, 'Topic deleted successfully'); });

route('POST', /^\/articles\/images\/temp$/, async ({ files }) => json({ url: `/${await saveTempImage(files)}`, message: 'Image uploaded successfully', status: 200 }));
route('GET', /^\/articles$/, async ({ params }) => json(await content.listArticles(params)));
route('POST', /^\/articles$/, async ({ body, files }) => success(await content.saveArticle(null, body, files), 'Article created successfully', 201));
route('GET', /^\/articles\/slug\/([^/]+)$/, async ({ match }) => success(await content.getArticle(match[1], true), 'Article retrieved successfully'));
route('GET', /^\/articles\/([^/]+)$/, async ({ match }) => success(await content.getArticle(match[1]), 'Article retrieved successfully'));
route('PUT', /^\/articles\/([^/]+)$/, async ({ match, body, files }) => success(await content.saveArticle(integer(match[1], 'id'), body, files), 'Article updated successfully'));
route('DELETE', /^\/articles\/([^/]+)$/, async ({ match }) => { await content.deleteArticle(integer(match[1], 'id')); return success(null, 'Article deleted successfully'); });
route('POST', /^\/maintenance\/temp-images$/, async () => json({ removed: await cleanupTempImages() }));

export const apiRoutes = routes;

export async function handleApi(request, segments = []) {
  try {
    const pathname = '/' + segments.join('/');
    const candidates = routes.filter(route => route.pattern.test(pathname));
    const selected = candidates.find(route => route.method === request.method);
    if (!selected) {
      if (candidates.length) return Response.json({ error: 'Method not allowed', status: 405 }, { status: 405, headers: { Allow: [...new Set(candidates.map(route => route.method))].join(', ') } });
      throw new HttpError(404, 'API endpoint not found');
    }
    let adminUser;
    if (selected.admin) {
      // Cookie authenticated mutations must originate from this application.
      const origin = request.headers.get('origin');
      if (!request.headers.get('authorization') && origin) assert(origin === new URL(request.url).origin, 'Invalid request origin', 403);
      adminUser = await requireAdmin(request);
    }
    const parsed = !['GET', 'HEAD', 'DELETE'].includes(request.method) && request.headers.get('content-type') ? await readBody(request) : { body: {}, files: [] };
    const response = await selected.handler({ request, adminUser, params: new URL(request.url).searchParams, match: pathname.match(selected.pattern), ...parsed });
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch (error) { return errorResponse(error); }
}
