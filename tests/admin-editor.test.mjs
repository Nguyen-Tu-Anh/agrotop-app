import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { handleModalCancel } from '../src/components/admin/modal-events.mjs';
import { setProductContent } from '../src/components/admin/product-content.mjs';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost', pretendToBeVisual: true });
for (const key of ['window', 'document', 'DOMParser', 'HTMLElement', 'Node', 'MutationObserver', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame']) {
  globalThis[key] = dom.window[key];
}
const { sanitizeDescription, descriptionIsEmpty } = await import('../src/components/admin/description-html.mjs');
const { descriptionExtensions } = await import('../src/components/admin/description-extensions.mjs');
const { Editor } = await import('@tiptap/core');

test('canceling a file picker leaves its parent modal open; dialog cancel and busy state remain correct', () => {
  const dialog = document.createElement('dialog');
  dialog.setAttribute('open', '');
  const file = document.createElement('input'); file.type = 'file'; dialog.append(file); document.body.append(dialog);
  let busy = false; let dismissals = 0;
  dialog.addEventListener('cancel', event => handleModalCancel(event, () => { dismissals++; dialog.removeAttribute('open'); }, busy));
  file.dispatchEvent(new dom.window.Event('cancel', { bubbles: true, cancelable: false }));
  assert.equal(dismissals, 0); assert(dialog.hasAttribute('open'));
  busy = true;
  const savingCancel = new dom.window.Event('cancel', { cancelable: true }); dialog.dispatchEvent(savingCancel);
  assert.equal(savingCancel.defaultPrevented, true); assert.equal(dismissals, 0);
  busy = false;
  const escapeCancel = new dom.window.Event('cancel', { cancelable: true }); dialog.dispatchEvent(escapeCancel);
  assert.equal(escapeCancel.defaultPrevented, true); assert.equal(dismissals, 1);
  dialog.remove();
});

test('description editor renders and edits HTML formatting and sanitizes executable content', () => {
  const html = sanitizeDescription('<p>Mô tả <strong>sản phẩm</strong><br>chi tiết</p><script>alert(1)</script><img src="/uploads/test.png" onerror="alert(1)">');
  assert(!/script|onerror/.test(html)); assert(html.includes('<strong>'));
  assert(descriptionIsEmpty('<p><br></p>')); assert(descriptionIsEmpty('<p>&nbsp;</p>'));
  assert(!descriptionIsEmpty(html));
  const element = document.createElement('div'); document.body.append(element);
  const editor = new Editor({ element, extensions: descriptionExtensions, content: html });
  try {
    assert(element.querySelector('strong')); assert.equal(element.querySelector('img[src]').getAttribute('src'), '/uploads/test.png');
    editor.commands.setContent('<p>Nội dung mới</p>', { emitUpdate: false });
    editor.commands.selectAll(); editor.commands.toggleBold();
    assert(editor.getHTML().includes('<strong>Nội dung mới</strong>'));
    let updates = 0; editor.on('update', () => { updates++; });
    editor.setEditable(false, false); editor.setEditable(true, false);
    assert.equal(updates, 0, 'Disabling while saving must not rewrite the description');
  } finally { editor.destroy(); element.remove(); }
});

test('saving visible product content retains hidden instructions, storage and notes', () => {
  const form = new FormData();
  const original = { manual: '<p>Hướng dẫn cũ</p>', preservative: 'Bảo quản cũ', note: 'Ghi chú cũ' };
  setProductContent(form, original, '<p>Mô tả <strong>mới</strong></p>');
  for (const key of ['manual', 'preservative', 'note']) assert.equal(form.get(key), original[key]);
  assert.equal(form.get('description'), '<p>Mô tả <strong>mới</strong></p>');
  const emptyForm = new FormData(); setProductContent(emptyForm, { manual: null, note: '' }, '<p>Mới</p>');
  assert.equal(emptyForm.has('manual'), false); assert.equal(emptyForm.has('preservative'), false); assert.equal(emptyForm.get('note'), '');
});
