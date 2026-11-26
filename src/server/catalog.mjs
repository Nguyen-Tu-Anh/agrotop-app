import { query, insert, update, transaction } from './db.mjs';
import { assert } from './errors.mjs';
import { integer, number, boolean, text, ids, pagination, pageResult } from './validation.mjs';
import { validateFiles, withFiles } from './uploads.mjs';

const imageSelect = 'SELECT id, name, path, is_active AS active, numerical_order AS numericalOrder, product_id AS productId, category_id AS categoryId, company_id AS companyId, article_id AS articleId FROM image';
const variantSelect = `SELECT v.id, v.product_id AS productId, v.shell_type_id AS shellTypeId, v.capacity_id AS capacityId,
  v.price, v.stock, s.name AS shellTypeName, c.volume AS capacityVolume
  FROM product_variant v LEFT JOIN shell_type s ON s.id = v.shell_type_id LEFT JOIN capacity c ON c.id = v.capacity_id`;
const productSelect = `SELECT p.id, p.name, p.code, p.description, p.composition, p.application, p.manual,
  p.preservative, p.note, p.price, p.is_active AS active, p.is_hot AS isHot,
  p.created_at AS createdAt, p.updated_at AS updatedAt, p.category_id AS categoryId,
  c.name AS categoryName, p.company_id AS companyId, co.name AS companyName,
  p.ingredient_id AS ingredientId, i.name AS ingredientName
  FROM product p LEFT JOIN category c ON c.id = p.category_id LEFT JOIN company co ON co.id = p.company_id
  LEFT JOIN ingredient i ON i.id = p.ingredient_id`;
const sortFields = { id: 'p.id', name: 'p.name', code: 'p.code', price: 'p.price', createdAt: 'p.created_at', category: 'p.category_id', ingredient: 'p.ingredient_id' };

export function dto(row) {
  const result = { ...row };
  for (const key of ['active', 'isHot', 'parent', 'comingSoon']) if (key in result) result[key] = Boolean(result[key]);
  for (const key of Object.keys(result)) {
    if ((key === 'id' || key.endsWith('Id')) && result[key] !== null) {
      const value = Number(result[key]);
      assert(Number.isSafeInteger(value), 'Database ID exceeds supported integer range', 500);
      result[key] = value;
    }
  }
  return result;
}

export async function requireRecord(table, id, connection) {
  const [row] = await query(`SELECT * FROM \`${table}\` WHERE id = ?`, [integer(id, 'id')], connection);
  assert(row, `${table} not found`, 404);
  return row;
}

export async function imagesFor(field, ownerIds, connection) {
  if (!ownerIds.length) return [];
  return (await query(`${imageSelect} WHERE ${field} IN (${ownerIds.map(() => '?').join(',')}) ORDER BY numerical_order, id`, ownerIds, connection)).map(dto);
}

async function hydrateProducts(rows, connection, includeInactiveImages = false) {
  if (!rows.length) return [];
  const ownerIds = rows.map(row => row.id);
  const images = await imagesFor('product_id', ownerIds, connection);
  const variants = (await query(`${variantSelect} WHERE v.product_id IN (${ownerIds.map(() => '?').join(',')}) ORDER BY v.id`, ownerIds, connection)).map(dto);
  return rows.map(dto).map(row => ({ ...row, images: images.filter(image => image.productId === row.id && (includeInactiveImages || image.active)), variants: variants.filter(variant => variant.productId === row.id) }));
}

export function productFilters(params, overrides = {}) {
  const clauses = overrides.includeInactive ? ['1 = 1'] : ['p.is_active = TRUE'];
  if (overrides.includeInactive && params.get('active') !== null && params.get('active') !== '') {
    clauses.push('p.is_active = ?');
  }
  const values = [];
  if (overrides.includeInactive && params.get('active') !== null && params.get('active') !== '') values.push(boolean(params.get('active')));
  const get = name => overrides[name] !== undefined ? overrides[name] : params.get(name);
  for (const [name, column] of Object.entries({ categoryId: 'p.category_id', companyId: 'p.company_id', ingredientId: 'p.ingredient_id' })) {
    const value = get(name);
    if (value !== null && value !== undefined && value !== '') { clauses.push(`${column} = ?`); values.push(integer(value, name)); }
  }
  const isHot = get('isHot');
  if (isHot !== null && isHot !== undefined && isHot !== '') { clauses.push('p.is_hot = ?'); values.push(boolean(isHot)); }
  const code = get('code');
  if (code) { clauses.push('p.code = ?'); values.push(text(code, 'code')); }
  const search = get('name');
  if (search?.trim()) {
    const columns = ['p.name', 'p.code', 'p.composition', 'p.application', 'p.description'];
    clauses.push(`(${columns.map(column => `LOWER(${column}) LIKE LOWER(?)`).join(' OR ')})`);
    values.push(...columns.map(() => `%${text(search, 'name')}%`));
  }
  if (get('productId') && boolean(get('excludeCurrentProduct'), false)) {
    clauses.push('p.id <> ?'); values.push(integer(get('productId'), 'productId'));
  }
  return { where: clauses.join(' AND '), values };
}

export async function listProducts(params = new URLSearchParams(), overrides = {}, connection) {
  const paging = pagination(params, sortFields, overrides.defaultSort || 'ingredient');
  if (params.get('productId')) {
    const reference = await requireRecord('product', integer(params.get('productId'), 'productId'), connection);
    overrides = { ...overrides, companyId: reference.company_id };
  }
  const { where, values } = productFilters(params, overrides);
  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM product p WHERE ${where}`, values, connection);
  const nullsLast = paging.sortBy === 'ingredient' ? 'p.ingredient_id IS NULL, ' : '';
  const rows = await query(`${productSelect} WHERE ${where} ORDER BY ${nullsLast}${paging.sort} ${paging.direction}, p.id ASC LIMIT ${paging.size} OFFSET ${paging.offset}`, values, connection);
  return pageResult('products', await hydrateProducts(rows, connection, overrides.includeInactive), total, paging);
}

export async function getProduct(id, connection, includeInactive = false) {
  const rows = await query(`${productSelect} WHERE p.id = ?${includeInactive ? '' : ' AND p.is_active = TRUE'}`, [integer(id, 'id')], connection);
  assert(rows.length, 'Product not found', 404);
  return (await hydrateProducts(rows, connection, includeInactive))[0];
}

export async function findProductByCode(code) {
  const rows = await query(`${productSelect} WHERE p.code = ? AND p.is_active = TRUE`, [code]);
  return (await hydrateProducts(rows))[0] || null;
}

export async function addImages(connection, storage, prepared, ownerField, ownerId) {
  const directory = { product_id: 'product', category_id: 'category', company_id: 'company', article_id: 'articles' }[ownerField];
  const [{ maxOrder }] = await query(`SELECT COALESCE(MAX(numerical_order), 0) AS maxOrder FROM image WHERE ${ownerField} = ?`, [ownerId], connection);
  let order = Number(maxOrder);
  for (const file of prepared) {
    const imagePath = await storage.save(file, `images/${directory}/${ownerId}`);
    await insert('image', { name: file.name, path: imagePath, is_active: true, numerical_order: ++order, [ownerField]: ownerId }, connection);
  }
}

export async function removeImages(connection, storage, imageIds, ownerField, ownerId) {
  for (const imageId of imageIds) {
    const image = await requireRecord('image', imageId, connection);
    assert(Number(image[ownerField]) === Number(ownerId), 'Image does not belong to this record');
    await query('DELETE FROM image WHERE id = ?', [imageId], connection);
    storage.remove(image.path);
  }
}

export async function saveProduct(id, body, files) {
  const prepared = await validateFiles(files);
  const removedIds = ids(body.removeImageIds, 'removeImageIds');
  const replacementIds = ids(body.replacementImageIds, 'replacementImageIds');
  assert(replacementIds.length <= prepared.length, 'Each replacement image requires a file');
  assert(!replacementIds.some(id => removedIds.includes(id)), 'Cannot replace and remove the same image');
  let imageUpdates = body.imageUpdates ?? [];
  if (typeof imageUpdates === 'string') {
    try { imageUpdates = JSON.parse(imageUpdates); } catch { assert(false, 'Invalid imageUpdates JSON'); }
  }
  assert(Array.isArray(imageUpdates) && imageUpdates.length <= 500, 'Provide at most 500 image updates');
  imageUpdates = imageUpdates.map(image => {
    assert(image && typeof image === 'object', 'Invalid image update');
    return { id: integer(image.id, 'imageId'), name: text(image.name, 'image name'),
      numerical_order: integer(image.numericalOrder, 'numericalOrder'), is_active: boolean(image.active) };
  });
  assert(!imageUpdates.some(image => removedIds.includes(image.id)), 'Cannot update and remove the same image');
  const data = {
    name: text(body.name, 'name'), code: text(body.code, 'code'), description: text(body.description, 'description', { max: 65535 }),
    price: number(body.price, 'price'), category_id: integer(body.categoryId, 'categoryId'), company_id: integer(body.companyId, 'companyId'),
    is_active: boolean(body.isActive ?? body.active), is_hot: boolean(body.isHot, false),
  };
  for (const name of ['composition', 'application', 'manual', 'preservative', 'note']) data[name] = text(body[name], name, { min: 0, max: 65535, optional: true });
  if (Object.hasOwn(body, 'ingredientId')) data.ingredient_id = body.ingredientId === null || body.ingredientId === '' ? null : integer(body.ingredientId, 'ingredientId');
  return withFiles(storage => transaction(async connection => {
    if (id) await requireRecord('product', id, connection);
    const duplicates = await query('SELECT id FROM product WHERE code = ? AND id <> ? LIMIT 1', [data.code, id || 0], connection);
    assert(duplicates.length === 0, 'Product code already exists', 409);
    await requireRecord('category', data.category_id, connection);
    await requireRecord('company', data.company_id, connection);
    if (data.ingredient_id) await requireRecord('ingredient', data.ingredient_id, connection);
    if (id) await update('product', id, { ...data, updated_at: new Date() }, connection);
    else id = await insert('product', { ...data, created_at: new Date(), updated_at: new Date() }, connection);
    // Validate ownership before modifying metadata or replacing files.
    for (const imageId of new Set([...replacementIds, ...imageUpdates.map(image => image.id)])) {
      const image = await requireRecord('image', imageId, connection);
      assert(Number(image.product_id) === Number(id), 'Image does not belong to this record');
    }
    await removeImages(connection, storage, removedIds, 'product_id', id);
    for (const [index, imageId] of replacementIds.entries()) {
      const existing = await requireRecord('image', imageId, connection);
      const imagePath = await storage.save(prepared[index], `images/product/${id}`);
      await update('image', imageId, { path: imagePath, name: prepared[index].name }, connection);
      storage.remove(existing.path);
    }
    for (const { id: imageId, ...changes } of imageUpdates) await update('image', imageId, changes, connection);
    await addImages(connection, storage, prepared.slice(replacementIds.length), 'product_id', id);
    // Return inactive records too, so a successful deactivation can be reviewed.
    return (await hydrateProducts(await query(`${productSelect} WHERE p.id = ?`, [id], connection), connection, true))[0];
  }));
}

export async function changeProductImages(id, body, files) {
  const prepared = await validateFiles(files);
  return withFiles(storage => transaction(async connection => {
    await requireRecord('product', id, connection);
    await removeImages(connection, storage, ids(body.removeImageIds, 'removeImageIds'), 'product_id', id);
    await addImages(connection, storage, prepared, 'product_id', id);
    return getProduct(id, connection);
  }));
}

export async function listCategories(connection) {
  const rows = (await query('SELECT id, name, description, is_active AS active FROM category WHERE is_active = TRUE ORDER BY id', [], connection)).map(dto);
  const images = await imagesFor('category_id', rows.map(row => row.id), connection);
  return { total: rows.length, categories: rows.map(row => ({ ...row, images: images.filter(image => image.categoryId === row.id) })) };
}

export async function getCategory(id, connection) {
  const row = await requireRecord('category', id, connection);
  return { id: Number(row.id), name: row.name, description: row.description, active: Boolean(row.is_active), images: await imagesFor('category_id', [id], connection) };
}

export async function saveCategory(id, body) {
  const data = { name: text(body.name, 'name'), description: text(body.description, 'description'), is_active: boolean(body.active ?? body.isActive) };
  return transaction(async connection => {
    if (id) { await requireRecord('category', id, connection); await update('category', id, data, connection); }
    else id = await insert('category', data, connection);
    return getCategory(id, connection);
  });
}

const companySelect = 'SELECT id, name, address, phone, email, is_parent AS parent, parent_id AS parentCompanyId, is_active AS active FROM company';

export async function listCompanies(connection) {
  const rows = (await query(`${companySelect} WHERE is_active = TRUE ORDER BY id`, [], connection)).map(dto);
  const images = await imagesFor('company_id', rows.map(row => row.id), connection);
  return rows.map(row => ({ ...row, images: images.filter(image => image.companyId === row.id && image.active) }));
}

export async function getCompany(id, connection) {
  const [row] = await query(`${companySelect} WHERE id = ? AND is_active = TRUE`, [integer(id, 'id')], connection);
  assert(row, 'Company not found', 404);
  return { ...dto(row), images: (await imagesFor('company_id', [id], connection)).filter(image => image.active) };
}

export async function saveCompany(id, body) {
  const parentId = body.parentCompanyId ?? body.parentCompany?.id;
  const data = { name: text(body.name, 'name'), is_parent: boolean(body.parent ?? body.isParent, false),
    parent_id: parentId ? integer(parentId, 'parentCompanyId') : null, is_active: boolean(body.active ?? body.isActive) };
  for (const key of ['address', 'phone', 'email']) data[key] = text(body[key], key, { min: 0, optional: true });
  return transaction(async connection => {
    if (id) await requireRecord('company', id, connection);
    let parent = data.parent_id;
    const seen = new Set(id ? [Number(id)] : []);
    while (parent) {
      assert(!seen.has(Number(parent)), 'Company hierarchy cannot contain cycles');
      seen.add(Number(parent));
      parent = (await requireRecord('company', parent, connection)).parent_id;
    }
    if (id) await update('company', id, data, connection);
    else id = await insert('company', data, connection);
    const [row] = await query(`${companySelect} WHERE id = ?`, [id], connection);
    return { ...dto(row), images: await imagesFor('company_id', [id], connection) };
  });
}

export async function deactivate(table, id) {
  return transaction(async connection => {
    await requireRecord(table, id, connection);
    if (table === 'company') {
      const [{ total }] = await query('SELECT COUNT(*) AS total FROM company WHERE parent_id = ?', [id], connection);
      assert(Number(total) === 0, 'Cannot delete company with sub-companies', 409);
    }
    await update(table, id, { is_active: false }, connection);
  });
}

export async function listIngredients(categoryId) {
  return (await query(`SELECT i.id, i.name, i.description, i.is_active AS active, i.coming_soon AS comingSoon,
    i.created_at AS createdAt, i.updated_at AS updatedAt, i.category_id AS categoryId, c.name AS categoryName
    FROM ingredient i LEFT JOIN category c ON c.id = i.category_id WHERE i.category_id = ? AND i.is_active = TRUE ORDER BY i.id`, [integer(categoryId, 'categoryId')])).map(dto);
}

export async function listVariants(productId, connection) {
  return (await query(`${variantSelect}${productId ? ' WHERE v.product_id = ?' : ''} ORDER BY v.id`, productId ? [integer(productId, 'productId')] : [], connection)).map(dto);
}

export async function getVariant(id, connection) {
  const [row] = await query(`${variantSelect} WHERE v.id = ?`, [integer(id, 'id')], connection);
  assert(row, 'Product variant not found', 404);
  return dto(row);
}

export async function saveVariants(items, productId, id) {
  assert(Array.isArray(items) && items.length <= 100, 'Provide at most 100 variants');
  const data = items.map(body => ({ product_id: integer(productId ?? body.productId, 'productId'),
    shell_type_id: body.shellTypeId ? integer(body.shellTypeId, 'shellTypeId') : null,
    capacity_id: body.capacityId ? integer(body.capacityId, 'capacityId') : null,
    price: number(body.price, 'price', 0), stock: integer(body.stock, 'stock', { min: 0, fallback: 0 }) }));
  return transaction(async connection => {
    const result = [];
    for (const item of data) {
      await requireRecord('product', item.product_id, connection);
      if (item.shell_type_id) await requireRecord('shell_type', item.shell_type_id, connection);
      if (item.capacity_id) await requireRecord('capacity', item.capacity_id, connection);
      let savedId = id;
      if (id) { await requireRecord('product_variant', id, connection); await update('product_variant', id, item, connection); }
      else savedId = await insert('product_variant', item, connection);
      result.push(await getVariant(savedId, connection));
    }
    return result;
  });
}

export async function listImages() { return (await query(`${imageSelect} ORDER BY numerical_order, id`)).map(dto); }

export async function getImage(id, connection) {
  const [row] = await query(`${imageSelect} WHERE id = ?`, [integer(id, 'id')], connection);
  assert(row, 'Image not found', 404);
  return dto(row);
}

export async function uploadImages(body, files) {
  const owners = Object.entries({ productId: 'product_id', companyId: 'company_id', categoryId: 'category_id', articleId: 'article_id' }).filter(([key]) => body[key]);
  assert(owners.length === 1, 'Provide exactly one image owner');
  const [key, field] = owners[0];
  const ownerId = integer(body[key], key);
  const prepared = await validateFiles(files);
  assert(prepared.length > 0, 'No files were uploaded');
  return withFiles(storage => transaction(async connection => {
    await requireRecord(field.replace('_id', ''), ownerId, connection);
    await addImages(connection, storage, prepared, field, ownerId);
    return (await imagesFor(field, [ownerId], connection)).slice(-prepared.length).map(image => image.path);
  }));
}

export async function updateImage(id, body) {
  const data = {};
  if (body.name !== undefined) data.name = text(body.name, 'name');
  if (body.numericalOrder !== undefined) data.numerical_order = integer(body.numericalOrder, 'numericalOrder');
  if (body.active !== undefined || body.isActive !== undefined) data.is_active = boolean(body.active ?? body.isActive);
  return transaction(async connection => {
    const existing = await requireRecord('image', id, connection);
    const owners = { productId: 'product_id', categoryId: 'category_id', companyId: 'company_id', articleId: 'article_id' };
    const provided = Object.entries(owners).filter(([key]) => body[key] !== undefined && body[key] !== null);
    assert(provided.length <= 1, 'Provide at most one image owner');
    if (provided.length) {
      const [key, column] = provided[0];
      const ownerId = integer(body[key], key);
      await requireRecord(column.replace('_id', ''), ownerId, connection);
      // Moving metadata does not relocate the physical file.
      for (const field of Object.values(owners)) data[field] = field === column ? ownerId : null;
    }
    assert(existing, 'Image not found', 404);
    await update('image', id, data, connection);
    return getImage(id, connection);
  });
}

export async function deleteImage(id) {
  return withFiles(storage => transaction(async connection => {
    const image = await requireRecord('image', id, connection);
    await query('DELETE FROM image WHERE id = ?', [id], connection);
    storage.remove(image.path);
  }));
}

// Administrative reads include disabled records and are exposed only by protected routes.
export async function adminOptions() {
  const [categories, companies, ingredients] = await Promise.all([
    query('SELECT id, name, is_active AS active FROM category ORDER BY name, id'),
    query('SELECT id, name, is_active AS active FROM company ORDER BY name, id'),
    query('SELECT id, name, category_id AS categoryId, is_active AS active FROM ingredient ORDER BY name, id'),
  ]);
  return { categories: categories.map(dto), companies: companies.map(dto), ingredients: ingredients.map(dto) };
}

export async function listAdminImages(params) {
  const paging = pagination(params, { id: 'im.id', name: 'im.name', numericalOrder: 'im.numerical_order' }, 'id', 'desc');
  const clauses = ['1 = 1'];
  const values = [];
  if (params.get('name')?.trim()) {
    clauses.push('(im.name LIKE ? OR im.path LIKE ? OR p.name LIKE ? OR p.code LIKE ?)');
    const value = `%${text(params.get('name'), 'name')}%`;
    values.push(value, value, value, value);
  }
  if (params.get('active') !== null && params.get('active') !== '') { clauses.push('im.is_active = ?'); values.push(boolean(params.get('active'))); }
  const owners = { product: 'im.product_id', category: 'im.category_id', company: 'im.company_id', article: 'im.article_id' };
  if (params.get('owner')) {
    assert(Object.hasOwn(owners, params.get('owner')), 'Invalid image owner');
    clauses.push(`${owners[params.get('owner')]} IS NOT NULL`);
  }
  if (params.get('productId')) { clauses.push('im.product_id = ?'); values.push(integer(params.get('productId'), 'productId')); }
  const from = 'FROM image im LEFT JOIN product p ON p.id = im.product_id';
  const where = clauses.join(' AND ');
  const [{ total }] = await query(`SELECT COUNT(*) AS total ${from} WHERE ${where}`, values);
  const rows = await query(`SELECT im.id, im.name, im.path, im.is_active AS active, im.numerical_order AS numericalOrder,
    im.product_id AS productId, im.category_id AS categoryId, im.company_id AS companyId, im.article_id AS articleId,
    p.name AS productName, p.code AS productCode ${from} WHERE ${where}
    ORDER BY ${paging.sort} ${paging.direction}, im.id DESC LIMIT ${paging.size} OFFSET ${paging.offset}`, values);
  return pageResult('images', rows.map(dto), total, paging);
}
