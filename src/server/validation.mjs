import { assert, HttpError } from './errors.mjs';

export function integer(value, name, { min = 1, max = Number.MAX_SAFE_INTEGER, fallback } = {}) {
  if (value === undefined || value === null || value === '') {
    if (fallback !== undefined) return fallback;
    throw new HttpError(400, `${name} is required`);
  }
  assert(/^-?\d+$/.test(String(value)), `${name} must be an integer`);
  const result = Number(value);
  assert(Number.isSafeInteger(result) && result >= min && result <= max, `${name} must be between ${min} and ${max}`);
  return result;
}

export function number(value, name, fallback) {
  if ((value === undefined || value === null || value === '') && fallback !== undefined) return fallback;
  assert(value !== undefined && value !== null && String(value).trim() !== '', `${name} is required`);
  assert(['string', 'number'].includes(typeof value), `${name} must be a number`);
  const result = Number(value);
  assert(Number.isFinite(result) && result >= 0, `${name} must be a non-negative number`);
  return result;
}

export function boolean(value, fallback = true) {
  if (value === undefined || value === null || value === '') return fallback;
  if ([true, 'true', 1, '1'].includes(value)) return true;
  if ([false, 'false', 0, '0'].includes(value)) return false;
  throw new HttpError(400, 'Boolean values must be true or false');
}

export function text(value, name, { min = 1, max = 255, optional = false } = {}) {
  if (optional && (value === undefined || value === null)) return null;
  assert(typeof value === 'string', `${name} must be a string`);
  const result = value.trim();
  assert(result.length >= min && result.length <= max, `${name} must contain ${min}–${max} characters`);
  return result;
}

export function ids(value, name) {
  if (value === undefined || value === null || value === '') return [];
  const values = Array.isArray(value) ? value : String(value).split(',');
  return [...new Set(values.flatMap(item => String(item).split(',')).map(item => integer(item.trim(), name)))];
}

export function pagination(params, fields, defaultSort = 'id', defaultDirection = 'asc') {
  const page = integer(params.get('page'), 'page', { min: 0, max: 1000000, fallback: 0 });
  const size = integer(params.get('size'), 'size', { min: 1, max: 100, fallback: 10 });
  const sortBy = params.get('sortBy') || defaultSort;
  assert(Object.hasOwn(fields, sortBy), `Invalid sort field. Allowed: ${Object.keys(fields).join(', ')}`);
  const direction = (params.get('direction') || params.get('sortDirection') || defaultDirection).toLowerCase();
  assert(['asc', 'desc'].includes(direction), 'direction must be asc or desc');
  return { page, size, offset: page * size, sort: fields[sortBy], direction, sortBy };
}

export function pageResult(key, data, total, paging) {
  return { [key]: data, totalElements: Number(total), totalPages: Math.ceil(Number(total) / paging.size), currentPage: paging.page, pageSize: paging.size };
}

export async function readBody(request) {
  const contentType = request.headers.get('content-type') || '';
  try {
    if (contentType.includes('multipart/form-data') || contentType.includes('application/x-www-form-urlencoded')) {
      const form = await request.formData();
      const body = {};
      const files = [];
      for (const [key, value] of form.entries()) {
        if (typeof value !== 'string') {
          assert(['file', 'files'].includes(key), `Unexpected file field: ${key}`);
          if (value.size > 0) files.push(value);
        } else if (['tagIds', 'removeImageIds'].includes(key)) {
          body[key] = [...(body[key] || []), value];
        } else {
          body[key] = value;
        }
      }
      assert(files.length <= 20, 'At most 20 images can be uploaded at once');
      return { body, files };
    }
    assert(contentType.includes('application/json'), 'Use application/json or multipart/form-data', 415);
    const body = await request.json();
    assert(body && typeof body === 'object', 'Request body must be an object or array');
    return { body, files: [] };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'Malformed request body');
  }
}

export function slugify(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'article';
}
