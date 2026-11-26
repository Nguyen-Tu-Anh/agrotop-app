import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, readFile, unlink, realpath, stat, readdir, rm } from 'node:fs/promises';
import sharp from 'sharp';
import { assert, HttpError } from './errors.mjs';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const formats = { jpeg: 'jpg', png: 'png', webp: 'webp', gif: 'gif', avif: 'avif', heif: 'avif' };
const mimeTypes = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif' };

export function uploadRoot() {
  return path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads'));
}

export function uploadPath(relativePath) {
  assert(typeof relativePath === 'string' && !relativePath.includes('\0') && !relativePath.includes('\\'), 'Invalid upload path');
  const relative = relativePath.replace(/^\//, '');
  assert(relative.startsWith('uploads/'), 'Invalid upload path');
  const suffix = relative.slice('uploads/'.length);
  assert(suffix && !suffix.split('/').some(part => !part || part === '.' || part === '..'), 'Invalid upload path');
  const root = uploadRoot();
  const resolved = path.resolve(root, suffix);
  assert(resolved.startsWith(root + path.sep), 'Invalid upload path');
  return resolved;
}

async function existingPath(relativePath) {
  const resolved = await realpath(uploadPath(relativePath));
  const root = await realpath(uploadRoot());
  assert(resolved.startsWith(root + path.sep), 'Invalid upload path');
  return resolved;
}

export async function validateFiles(files) {
  assert(files.length <= 20, 'At most 20 images can be uploaded at once');
  const prepared = [];
  for (const file of files) {
    assert(file.size > 0 && file.size <= MAX_IMAGE_BYTES, 'Image size must be between 1 byte and 5MB');
    assert(file.type?.startsWith('image/'), 'Only image files are allowed');
    const buffer = Buffer.from(await file.arrayBuffer());
    let metadata;
    try { metadata = await sharp(buffer, { limitInputPixels: 40000000 }).metadata(); }
    catch { throw new HttpError(400, 'Invalid or unsupported image'); }
    assert(Object.hasOwn(formats, metadata.format), 'Supported images: JPEG, PNG, WebP, GIF, AVIF');
    prepared.push({ buffer, extension: formats[metadata.format], name: path.basename(file.name).slice(0, 255) });
  }
  return prepared;
}

async function deleteFile(relativePath) {
  try { await unlink(await existingPath(relativePath)); }
  catch (error) { if (error.code !== 'ENOENT') console.error('[uploads] Could not remove file', error.code || error.name); }
}

// Database writes use a transaction; file writes have matching rollback cleanup.
// Existing files are removed only after the database transaction has committed.
export async function withFiles(work) {
  const created = [];
  const removed = new Set();
  const context = {
    async save(image, directory) {
      assert(/^(?:temp\/[a-f0-9-]+|images\/(?:product|category|company|articles)\/[1-9]\d*)$/.test(directory), 'Invalid image directory');
      const relative = `uploads/${directory}/${randomUUID()}.${image.extension}`;
      const destination = uploadPath(relative);
      await mkdir(path.dirname(destination), { recursive: true });
      await writeFile(destination, image.buffer, { flag: 'wx' });
      created.push(relative);
      return relative;
    },
    remove(relative) { removed.add(relative); },
    async promote(content, articleId) {
      const paths = [...new Set(content.match(/\/uploads\/temp\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+/g) || [])];
      for (const source of paths) {
        const buffer = await readFile(await existingPath(source));
        const extension = path.extname(source).slice(1).toLowerCase();
        assert(Object.hasOwn(mimeTypes, `.${extension}`), 'Invalid temporary image');
        const destination = await context.save({ buffer, extension }, `images/articles/${articleId}`);
        content = content.replaceAll(source, `/${destination}`);
        removed.add(source);
      }
      return content;
    },
  };
  let result;
  try { result = await work(context); }
  catch (error) {
    await Promise.all(created.map(deleteFile));
    throw error;
  }
  await Promise.all([...removed].map(deleteFile));
  return result;
}

export async function saveTempImage(files) {
  const prepared = await validateFiles(files);
  assert(prepared.length === 1, 'Provide exactly one image');
  return withFiles(async storage => storage.save(prepared[0], `temp/${randomUUID()}`));
}

export async function serveUpload(segments) {
  const relative = `uploads/${segments.join('/')}`;
  const mime = mimeTypes[path.extname(relative).toLowerCase()];
  assert(mime, 'Image not found', 404);
  try {
    const file = await existingPath(relative);
    const details = await stat(file);
    assert(details.isFile(), 'Image not found', 404);
    return new Response(await readFile(file), { headers: {
      'Content-Type': mime, 'Content-Length': String(details.size), 'X-Content-Type-Options': 'nosniff',
      'Cache-Control': relative.startsWith('uploads/temp/') ? 'private, no-store' : 'public, max-age=3600',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    } });
  } catch (error) {
    if (['ENOENT', 'ENOTDIR'].includes(error.code)) throw new HttpError(404, 'Image not found');
    throw error;
  }
}

export async function cleanupTempImages(now = Date.now()) {
  const directory = path.join(uploadRoot(), 'temp');
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); }
  catch (error) { if (error.code === 'ENOENT') return 0; throw error; }
  let count = 0;
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.isSymbolicLink()) continue;
    const target = path.join(directory, entry.name);
    if (now - (await stat(target)).mtimeMs > 24 * 60 * 60 * 1000) {
      await rm(target, { recursive: true });
      count++;
    }
  }
  return count;
}
