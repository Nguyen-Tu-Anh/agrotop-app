import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { mediaUrl } from '../src/libs/mediaUrl.js';

const require = createRequire(import.meta.url);
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const swc = require('next/dist/build/swc');
await swc.loadBindings();

// Render the real components without requiring a browser or a running database.
function component(relativePath) {
  const source = fs.readFileSync(new URL(relativePath, import.meta.url), 'utf8');
  const output = swc.transformSync(source, {
    jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } } },
    module: { type: 'commonjs' },
  });
  const module = { exports: {} };
  const localRequire = id => {
    if (id === 'next/image') return { __esModule: true, default: ({ unoptimized, ...props }) => React.createElement('img', props) };
    if (id === '@/libs/mediaUrl') return { mediaUrl };
    return require(id);
  };
  new Function('require', 'module', 'exports', output.code)(localRequire, module, module.exports);
  return module.exports.default;
}
const Pagination = component('../src/components/shared/Pagination.js');
const Gallery = component('../src/components/shared/products/ProductImageGallery.js');

test('mobile pagination keeps the current page within a three-number window at every boundary', () => {
  for (const totalPages of [2, 3, 8, 16, 100]) {
    for (let currentPage = 0; currentPage < totalPages; currentPage++) {
      const html = renderToStaticMarkup(React.createElement(Pagination, { totalPages, currentPage, onPageChange() {} }));
      const mobile = [...html.matchAll(/<li class="pagination-narrow">(.*?)<\/li>/g)].map(match => match[1]);
      assert.equal(mobile.length, Math.min(totalPages, 3));
      assert.equal(mobile.filter(item => item.includes('aria-current="page"')).length, 1);
      assert(mobile.some(item => item.includes(`aria-label="Page ${currentPage + 1}"`)));
      const previous = html.match(/<button[^>]*aria-label="Previous page"[^>]*>/)[0];
      const next = html.match(/<button[^>]*aria-label="Next page"[^>]*>/)[0];
      assert.equal(previous.includes('disabled='), currentPage === 0);
      assert.equal(next.includes('disabled='), currentPage === totalPages - 1);
    }
  }
  assert.equal(renderToStaticMarkup(React.createElement(Pagination, { totalPages: 1, currentPage: 0 })), '');
});

test('product gallery shows one main image and avoids duplicate or single-image thumbnails', () => {
  for (const paths of [[], ['/one.jpg'], ['/one.jpg', '/one.jpg'], ['/one.jpg', '/two.jpg', '/one.jpg']]) {
    const count = new Set(paths).size || 1;
    const html = renderToStaticMarkup(React.createElement(Gallery, { product: { code: 'sample', name: 'Sample', images: paths.map(path => ({ path })) } }));
    const links = html.match(/<a\b[^>]*>/g) || [];
    assert.equal(links.length, count);
    assert.equal(links.filter(link => !link.includes('hidden=')).length, 1);
    assert.equal((html.match(/<button/g) || []).length, count > 1 ? count : 0);
  }
});
