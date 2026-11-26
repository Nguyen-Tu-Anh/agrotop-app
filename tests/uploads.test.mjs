import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile, stat, symlink, mkdir, writeFile, utimes } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import sharp from 'sharp';
import { validateFiles, withFiles, saveTempImage, uploadPath, serveUpload, cleanupTempImages } from '../src/server/uploads.mjs';

test('image storage validates bytes, blocks traversal, and cleans up after failed writes', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'agrotop-uploads-'));
  const previous = process.env.UPLOAD_DIR;
  process.env.UPLOAD_DIR = path.join(directory, 'uploads');
  try {
    const png = await sharp({ create: { width: 2, height: 2, channels: 3, background: '#80b500' } }).png().toBuffer();
    const image = new File([png], '../../outside.png', { type: 'image/png' });
    const prepared = await validateFiles([image]);
    await assert.rejects(() => validateFiles([new File(['<script>bad</script>'], 'bad.png', { type: 'image/png' })]), { status: 400 });
    await assert.rejects(() => validateFiles([new File(['<svg></svg>'], 'bad.svg', { type: 'image/svg+xml' })]), { status: 400 });
    await assert.rejects(() => validateFiles([new File([Buffer.alloc(5 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' })]), { status: 400 });
    for (const value of ['uploads/../secret', '/etc/passwd', 'uploads/a/../../secret', 'uploads/a\\secret']) assert.throws(() => uploadPath(value));

    let rolledBack;
    await assert.rejects(() => withFiles(async storage => {
      rolledBack = await storage.save(prepared[0], 'images/product/1');
      throw new Error('transaction failed');
    }));
    await assert.rejects(() => stat(uploadPath(rolledBack)), { code: 'ENOENT' });

    const temporary = await saveTempImage([image]);
    const promoted = await withFiles(storage => storage.promote(`<p><img src="/${temporary}"></p>`, 2));
    assert(promoted.includes('/uploads/images/articles/2/'));
    await assert.rejects(() => stat(uploadPath(temporary)), { code: 'ENOENT' });
    const finalPath = promoted.match(/src="([^"]+)"/)[1];
    assert.deepEqual(await readFile(uploadPath(finalPath)), png);
    const response = await serveUpload(finalPath.replace('/uploads/', '').split('/'));
    assert.equal(response.headers.get('content-type'), 'image/png');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');

    const outside = path.join(directory, 'secret.png');
    await writeFile(outside, png);
    await symlink(outside, path.join(process.env.UPLOAD_DIR, 'escape.png'));
    await assert.rejects(() => serveUpload(['escape.png']), { status: 400 });

    const old = path.join(process.env.UPLOAD_DIR, 'temp', 'old');
    const fresh = path.join(process.env.UPLOAD_DIR, 'temp', 'fresh');
    await mkdir(old, { recursive: true }); await mkdir(fresh, { recursive: true });
    const timestamp = new Date(Date.now() - 25 * 60 * 60 * 1000);
    await utimes(old, timestamp, timestamp);
    assert.equal(await cleanupTempImages(), 1);
    assert((await stat(fresh)).isDirectory());
  } finally {
    if (previous === undefined) delete process.env.UPLOAD_DIR; else process.env.UPLOAD_DIR = previous;
    await rm(directory, { recursive: true, force: true });
  }
});
