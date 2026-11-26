import sanitizeHtml from 'sanitize-html';
import { query, insert, update, transaction } from './db.mjs';
import { assert } from './errors.mjs';
import { text, integer, boolean, ids, pagination, pageResult, slugify } from './validation.mjs';
import { dto, imagesFor, requireRecord, addImages, removeImages } from './catalog.mjs';
import { validateFiles, withFiles } from './uploads.mjs';

export function cleanContent(content) {
  return sanitizeHtml(content, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img', 'h1', 'h2', 'figure', 'figcaption']),
    allowedAttributes: { ...sanitizeHtml.defaults.allowedAttributes, '*': ['class'],
      a: ['href', 'name', 'target', 'rel'], img: ['src', 'alt', 'title', 'width', 'height'] },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'], allowProtocolRelative: false,
    transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }) },
  });
}

const topicSelect = 'SELECT id, name, description, active, created_at AS createdAt, updated_at AS updatedAt FROM topic';
const topicSort = { id: 'id', name: 'name', createdAt: 'created_at', updatedAt: 'updated_at' };

export async function listTopics(params) {
  const paging = pagination(params, topicSort, 'createdAt', 'desc');
  const [{ total }] = await query('SELECT COUNT(*) AS total FROM topic');
  const rows = await query(`${topicSelect} ORDER BY ${paging.sort} ${paging.direction}, id ASC LIMIT ${paging.size} OFFSET ${paging.offset}`);
  return { ...pageResult('data', rows.map(dto), total, paging), status: 200 };
}

export async function getTopic(id, connection) {
  const [row] = await query(`${topicSelect} WHERE id = ?`, [integer(id, 'id')], connection);
  assert(row, 'Topic not found', 404);
  return dto(row);
}

export async function saveTopic(id, body) {
  const data = { name: text(body.name, 'name', { min: 2, max: 100 }),
    description: text(body.description, 'description', { min: 10, max: 500 }), active: boolean(body.active), updated_at: new Date() };
  return transaction(async connection => {
    if (id) { await requireRecord('topic', id, connection); await update('topic', id, data, connection); }
    else id = await insert('topic', { ...data, created_at: new Date(), version: 0 }, connection);
    return getTopic(id, connection);
  });
}

export async function deleteTopic(id) {
  return transaction(async connection => {
    await requireRecord('topic', id, connection);
    await query('DELETE FROM topic WHERE id = ?', [id], connection);
  });
}

const articleSelect = `SELECT a.id, a.title, a.slug, a.summary, a.content, a.author, a.thumbnail_url AS thumbnailUrl,
  a.views, a.topic_id AS topicId, t.name AS topicName, a.active, a.created_at AS createdAt,
  a.updated_at AS updatedAt, a.version FROM article a LEFT JOIN topic t ON t.id = a.topic_id`;
const articleSort = { id: 'a.id', title: 'a.title', slug: 'a.slug', views: 'a.views', createdAt: 'a.created_at', updatedAt: 'a.updated_at' };

function articleContentImages(html, id) {
  return new Set((html || '').match(new RegExp(`/uploads/images/articles/${id}/[a-zA-Z0-9_.-]+`, 'g')) || []);
}

async function hydrateArticles(rows, connection) {
  if (!rows.length) return [];
  const ownerIds = rows.map(row => row.id);
  const images = await imagesFor('article_id', ownerIds, connection);
  const tags = await query(`SELECT article_id, tag_id FROM article_tags WHERE article_id IN (${ownerIds.map(() => '?').join(',')})`, ownerIds, connection);
  return rows.map(dto).map(row => ({ ...row, images: images.filter(image => image.articleId === row.id),
    tagIds: tags.filter(tag => Number(tag.article_id) === row.id).map(tag => Number(tag.tag_id)) }));
}

export async function listArticles(params) {
  const paging = pagination(params, articleSort, 'createdAt', 'desc');
  const [{ total }] = await query('SELECT COUNT(*) AS total FROM article');
  const rows = await query(`${articleSelect} ORDER BY ${paging.sort} ${paging.direction}, a.id ASC LIMIT ${paging.size} OFFSET ${paging.offset}`);
  return { ...pageResult('data', await hydrateArticles(rows), total, paging), status: 200 };
}

export async function getArticle(value, bySlug = false, connection) {
  const rows = await query(`${articleSelect} WHERE ${bySlug ? 'a.slug' : 'a.id'} = ?`, [bySlug ? value : integer(value, 'id')], connection);
  assert(rows.length, 'Article not found', 404);
  return (await hydrateArticles(rows, connection))[0];
}

export async function saveArticle(id, body, files) {
  const prepared = await validateFiles(files);
  const data = { title: text(body.title, 'title', { min: 3, max: 200 }),
    summary: text(body.summary, 'summary', { min: 0, max: 500, optional: true }),
    content: cleanContent(text(body.content, 'content', { max: 2000000 })), author: text(body.author, 'author'),
    thumbnail_url: text(body.thumbnailUrl, 'thumbnailUrl', { min: 0, optional: true }), updated_at: new Date() };
  assert(data.content.trim(), 'Content must contain safe HTML or text');
  if (!id || body.topicId !== undefined) data.topic_id = integer(body.topicId, 'topicId');
  if (body.active !== undefined) data.active = boolean(body.active);
  if (body.slug !== undefined && body.slug !== '') data.slug = text(body.slug, 'slug');
  return withFiles(storage => transaction(async connection => {
    const existing = id ? await requireRecord('article', id, connection) : null;
    if (data.topic_id) await requireRecord('topic', data.topic_id, connection);
    if (!existing && !data.slug) {
      const base = slugify(data.title).slice(0, 220);
      let slug = base;
      let suffix = 1;
      while ((await query('SELECT id FROM article WHERE slug = ?', [slug], connection)).length) slug = `${base}-${suffix++}`;
      data.slug = slug;
    }
    if (id) {
      if (body.version !== undefined) assert(integer(body.version, 'version', { min: 0 }) === Number(existing.version), 'Article has been updated by another request', 409);
      // Optimistic lock also protects writes from a concurrent Spring instance.
      const columns = Object.keys(data);
      const result = await query(`UPDATE article SET ${columns.map(column => `\`${column}\` = ?`).join(', ')}, version = COALESCE(version, 0) + 1 WHERE id = ? AND version <=> ?`, [...Object.values(data), id, existing.version], connection);
      assert(result.affectedRows === 1, 'Article has been updated by another request', 409);
    } else {
      id = await insert('article', { ...data, views: 0, active: data.active ?? true, created_at: new Date(), version: 0 }, connection);
    }
    const content = await storage.promote(data.content, id);
    if (content !== data.content) await update('article', id, { content }, connection);
    if (body.tagIds !== undefined) {
      const tagIds = ids(body.tagIds, 'tagIds');
      for (const tagId of tagIds) await requireRecord('tag', tagId, connection);
      await query('DELETE FROM article_tags WHERE article_id = ?', [id], connection);
      for (const tagId of tagIds) await insert('article_tags', { article_id: id, tag_id: tagId }, connection);
    }
    await removeImages(connection, storage, ids(body.removeImageIds, 'removeImageIds'), 'article_id', id);
    await addImages(connection, storage, prepared, 'article_id', id);
    const retained = articleContentImages(content, id);
    for (const image of await imagesFor('article_id', [id], connection)) retained.add('/' + image.path.replace(/^\//, ''));
    for (const image of articleContentImages(existing?.content, id)) {
      if (!retained.has(image)) storage.remove(image);
    }
    return getArticle(id, false, connection);
  }));
}

export async function deleteArticle(id) {
  return withFiles(storage => transaction(async connection => {
    const article = await requireRecord('article', id, connection);
    const images = await imagesFor('article_id', [id], connection);
    await query('DELETE FROM article_tags WHERE article_id = ?', [id], connection);
    await query('DELETE FROM image WHERE article_id = ?', [id], connection);
    await query('DELETE FROM article WHERE id = ?', [id], connection);
    for (const image of images) storage.remove(image.path);
    for (const image of articleContentImages(article.content, id)) storage.remove(image);
  }));
}
