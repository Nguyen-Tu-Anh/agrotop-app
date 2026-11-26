import './env.mjs';
import { stat, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { query, closeDatabase } from '../src/server/db.mjs';
import { uploadPath, MAX_IMAGE_BYTES } from '../src/server/uploads.mjs';

const origin = new URL(process.argv[2] || 'https://api.agrotop.com.vn/');
if (origin.protocol !== 'https:') throw new Error('Use an HTTPS origin for the old image server.');
let recovered = 0;
let failed = 0;
try {
  const images = await query('SELECT id, path FROM image WHERE path IS NOT NULL ORDER BY id');
  for (const image of images) {
    const destination = uploadPath(image.path);
    try { await stat(destination); continue; }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    try {
      const response = await fetch(new URL(image.path.replace(/^\//, ''), origin), { signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      if (Number(response.headers.get('content-length')) > MAX_IMAGE_BYTES) throw new Error('Image exceeds 5MB');
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length > MAX_IMAGE_BYTES) throw new Error('Image exceeds 5MB');
      const metadata = await sharp(bytes, { limitInputPixels: 40000000 }).metadata();
      if (!['jpeg', 'png', 'gif', 'webp', 'avif', 'heif'].includes(metadata.format)) throw new Error('Unsupported image');
      await mkdir(path.dirname(destination), { recursive: true });
      await writeFile(destination, bytes, { flag: 'wx' });
      recovered++;
    } catch (error) {
      failed++;
      console.error(`Image ${image.id}: ${error.message}`);
    }
  }
  console.log(`Recovered ${recovered} images; ${failed} unavailable. Existing files were preserved.`);
  if (failed) process.exitCode = 1;
} finally { await closeDatabase(); }
