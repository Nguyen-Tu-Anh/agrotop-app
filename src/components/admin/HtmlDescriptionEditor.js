'use client';

import { useEffect, useId, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import { descriptionExtensions } from './description-extensions.mjs';
import { sanitizeDescription } from './description-html.mjs';
import styles from './AdminWorkspace.module.css';

export { sanitizeDescription, descriptionIsEmpty } from './description-html.mjs';

export default function HtmlDescriptionEditor({ value, onChange, disabled = false }) {
  const id = useId();
  const [source, setSource] = useState(false);
  const editor = useEditor({
    extensions: descriptionExtensions,
    content: typeof window === 'undefined' ? '' : sanitizeDescription(value),
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editable: !disabled,
    editorProps: { attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-labelledby': id, 'data-placeholder': 'Nhập mô tả sản phẩm…' } },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });
  useEffect(() => { editor?.setEditable(!disabled && !source, false); }, [editor, disabled, source]);

  function visual() {
    editor?.commands.setContent(sanitizeDescription(value), { emitUpdate: false });
    setSource(false);
  }
  function command(action) { if (editor && !disabled) action(editor.chain().focus()).run(); }
  const buttons = [
    ['Đậm', 'bold', chain => chain.toggleBold()],
    ['Nghiêng', 'italic', chain => chain.toggleItalic()],
    ['Gạch chân', 'underline', chain => chain.toggleUnderline()],
    ['Danh sách', 'bulletList', chain => chain.toggleBulletList()],
    ['Đánh số', 'orderedList', chain => chain.toggleOrderedList()],
    ['Căn trái', null, chain => chain.setTextAlign('left')],
    ['Căn giữa', null, chain => chain.setTextAlign('center')],
  ];
  return <div className={styles.descriptionField}>
    <div className={styles.descriptionHeading}><span id={id}>Mô tả <b>*</b></span><div role="group" aria-label="Chế độ chỉnh sửa mô tả"><button type="button" aria-pressed={!source} onClick={visual} disabled={disabled || !source}>Trực quan</button><button type="button" aria-pressed={source} onClick={() => setSource(true)} disabled={disabled || source}>Mã HTML</button></div></div>
    {source ? <textarea aria-labelledby={id} className={styles.htmlSource} value={value} onChange={event => onChange(event.target.value)} disabled={disabled} rows={14} maxLength={65535} spellCheck={false} /> : <div className={styles.richEditor}>
      <div className={styles.editorToolbar} role="toolbar" aria-label="Định dạng mô tả">
        <select aria-label="Kiểu đoạn văn" value={editor?.isActive('heading', { level: 2 }) ? 'h2' : editor?.isActive('heading', { level: 3 }) ? 'h3' : 'p'} disabled={!editor || disabled} onChange={event => command(chain => event.target.value === 'p' ? chain.setParagraph() : chain.setHeading({ level: event.target.value === 'h2' ? 2 : 3 }))}><option value="p">Đoạn văn</option><option value="h2">Tiêu đề lớn</option><option value="h3">Tiêu đề nhỏ</option></select>
        {buttons.map(([label, mark, action]) => <button key={label} type="button" aria-label={label} aria-pressed={mark ? !!editor?.isActive(mark) : undefined} onMouseDown={event => event.preventDefault()} onClick={() => command(action)} disabled={!editor || disabled}>{label}</button>)}
        <button type="button" aria-label="Hoàn tác mô tả" onClick={() => command(chain => chain.undo())} disabled={disabled || !editor?.can().undo()}>Hoàn tác</button>
        <button type="button" aria-label="Làm lại mô tả" onClick={() => command(chain => chain.redo())} disabled={disabled || !editor?.can().redo()}>Làm lại</button>
      </div>
      <EditorContent editor={editor} className={styles.descriptionContent} />
      {!editor && <p role="status">Đang mở trình soạn thảo…</p>}
    </div>}
    <small>Chỉnh sửa nội dung đã định dạng trực tiếp hoặc chuyển sang Mã HTML. Nội dung được lưu khi nhấn “Lưu sản phẩm”.</small>
  </div>;
}
