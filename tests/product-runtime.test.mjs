import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';
import { mediaUrl, productImageUrl } from '../src/libs/mediaUrl.js';

const require = createRequire(import.meta.url);
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const swc = require('next/dist/build/swc');
await swc.loadBindings();
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost' });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { createRoot } = require('react-dom/client');

let getCompanies;
function component(path, header = false) {
  const source = fs.readFileSync(new URL(path, import.meta.url), 'utf8');
  const output = swc.transformSync(source, {
    jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } } },
    module: { type: 'commonjs' },
  });
  const module = { exports: {} };
  const localRequire = id => {
    if (id === 'next/image') return { __esModule: true, default: props => React.createElement('img', props) };
    if (id === 'next/link') return { __esModule: true, default: ({ children, ...props }) => React.createElement('a', props, children) };
    if (id === '@/services/service') return { get: (...args) => getCompanies(...args) };
    if (id === '@/libs/mediaUrl') return { mediaUrl, productImageUrl };
    if (id === '@/providers/WshlistContext') return { useWishlistContext: () => ({ wishlistStatus: '' }) };
    if (id === '@/providers/HeaderContex') return { useHeaderContex: () => ({}) };
    if (id === '@/libs/controlModal' || id === '../products/ProductDetailsRight' || header && (id.startsWith('./') || id.startsWith('@/components/'))) return { __esModule: true, default: () => null };
    return require(id);
  };
  new Function('require', 'module', 'exports', output.code)(localRequire, module, module.exports);
  return module.exports.default;
}
const Header = component('../src/components/layout/headers/Header.js', true);
const QuickView = component('../src/components/shared/modals/ProductDetailsQuick.js');
const Wishlist = component('../src/components/shared/modals/WishlistStatusModal.js');

test('header ignores queued ResizeObserver notifications after unmount and across remounts', async () => {
  const observers = [];
  globalThis.ResizeObserver = class {
    constructor(callback) { this.callback = callback; observers.push(this); }
    observe(bar) { this.bar = bar; }
    disconnect() { this.disconnected = true; }
  };
  for (let pass = 0; pass < 3; pass++) {
    const container = document.createElement('div'); document.body.append(container);
    const root = createRoot(container);
    await React.act(async () => root.render(React.createElement(React.StrictMode, null, React.createElement(Header))));
    const observer = observers.at(-1);
    observer.bar.getBoundingClientRect = () => ({ height: 113.2 });
    const spacer = container.querySelector('[aria-hidden="true"]');
    observer.callback(); assert.equal(spacer.style.height, '114px');
    await React.act(async () => root.unmount());
    assert.equal(observer.disconnected, true);
    spacer.style.height = '50px';
    for (const queued of observers) assert.doesNotThrow(() => queued.callback());
    assert.equal(spacer.style.height, '50px');
    container.remove();
  }
});

test('quick-view and wishlist modals render usable image sources for missing, blank and API product images', () => {
  const variants = [
    [{}, '/img/products/comingSoon.jpg'],
    [{ image: '' }, '/img/products/comingSoon.jpg'],
    [{ image: '  ' }, '/img/products/comingSoon.jpg'],
    [{ image: '', images: [{ path: 'uploads/product.jpg', active: true }] }, '/uploads/product.jpg'],
    [{ images: [{ path: '/hidden.jpg', active: false }, { path: '/visible.jpg', active: true }] }, '/visible.jpg'],
    [{ image: '/legacy.jpg', images: [{ path: '/api.jpg' }] }, '/legacy.jpg'],
  ];
  for (const Modal of [QuickView, Wishlist]) for (const [fields, expected] of variants) {
    const html = renderToStaticMarkup(React.createElement(Modal, { product: { id: 1, code: 'sample', name: 'Sản phẩm thử', ...fields } }));
    const document = new JSDOM(html).window.document;
    assert.equal(document.querySelector('img').getAttribute('src'), expected);
    assert.equal(document.querySelector('img').getAttribute('alt'), 'Sản phẩm thử');
  }
  assert.equal(productImageUrl(null), '/img/products/comingSoon.jpg');
  assert.equal(productImageUrl({ images: [null, { path: ' ' }, { path: '/valid.jpg' }] }), '/valid.jpg');
});

const ContactModal = component('../src/components/shared/modals/CartStatusModal.js');

test('contact modal preserves original supplemental-contact rule, handles missing records and ignores stale responses', async () => {
  const requests = [];
  const companies = [{ id: 1, name: 'Parent contact', phone: null, images: [] }, { id: 2, name: 'Supplier contact', parentCompanyId: 1, phone: null, images: [] }];
  getCompanies = async path => { requests.push(path); return companies; };
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container);
  const render = async companyId => React.act(async () => root.render(React.createElement(ContactModal, { product: { companyId } })));
  try {
    await render(2);
    assert(container.textContent.includes('Supplier contact'));
    assert(!container.textContent.includes('Parent contact'));
    companies.push({ id: 5, name: 'Supplemental contact', images: [] });
    await render(null);
    await render('2');
    assert(container.textContent.includes('Supplier contact'));
    assert(container.textContent.includes('Supplemental contact'));
    await render(1);
    assert(container.textContent.includes('Parent contact'));
    assert(!container.textContent.includes('Supplemental contact'));
    companies.pop();
    assert(requests.every(path => path === '/companies/list')); 
    await render(5);
    assert(container.textContent.includes('Chưa có thông tin liên hệ'));
    assert(!container.textContent.includes('Supplier contact'));
    await render(null);
    assert(container.textContent.includes('Chưa có thông tin liên hệ'));
    let resolve;
    getCompanies = () => new Promise(done => { resolve = done; });
    await render(2);
    assert(container.textContent.includes('Đang tải'));
    await render(null);
    await React.act(async () => resolve(companies));
    assert(!container.textContent.includes('Supplier contact'));
    getCompanies = async () => { throw new Error('Network unavailable'); };
    await render(2);
    assert(container.textContent.includes('Không tải được thông tin liên hệ'));
    getCompanies = async () => companies;
    await React.act(async () => container.querySelector('button:not(.close)').click());
    assert(container.textContent.includes('Supplier contact'));
  } finally { await React.act(async () => root.unmount()); container.remove(); }
});
