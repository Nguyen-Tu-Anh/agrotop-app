'use client';

import Image from 'next/image';
import { useEffect, useId, useRef, useState } from 'react';
import { adminApi, validateImageFiles } from './admin-api';
import { handleModalCancel } from './modal-events.mjs';
import { mediaUrl } from '@/libs/mediaUrl';
import styles from './AdminWorkspace.module.css';

export function Icon({ name, size = 20 }) {
  const paths = {
    box: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="M3 8v9l9 5 9-5V8M12 13v9M7 5.8l9 5" /></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="4" /><circle cx="8" cy="8" r="1.5" /><path d="m3 16 5-5 4 4 4-5 5 7" /></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    edit: <><path d="m15 5 4 4M4 20l5-1L20 8a3 3 0 0 0-4-4L5 15l-1 5Z" /></>,
    upload: <><path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5" /></>,
    logout: <><path d="M10 4H4v16h6M9 12h12m-5-5 5 5-5 5" /></>,
    leaf: <><path d="M20 3C8 1 2 7 5 15c8 5 16-1 15-12Z" /><path d="M3 21 15 9" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    trash: <><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.box}</svg>;
}

export function Thumbnail({ image, large = false }) {
  const [failed, setFailed] = useState(false);
  const src = image?.path ? mediaUrl(image.path) : null;
  return <div className={large ? styles.previewImage : styles.thumbnail}>
    {src && !failed ? <Image unoptimized width={large ? 400 : 80} height={large ? 300 : 80} src={src} alt={image?.name || 'Ảnh sản phẩm'} loading="lazy" onError={() => setFailed(true)} /> : <span><Icon name="image" size={large ? 36 : 22} />{large && <small>{src ? 'Không tải được ảnh' : 'Chưa có ảnh'}</small>}</span>}
  </div>;
}

export function Badge({ active, children }) {
  return <span className={`${styles.badge} ${active ? styles.badgeGreen : styles.badgeGray}`}>{children || (active ? 'Đang hiển thị' : 'Đã ẩn')}</span>;
}

export function Modal({ title, subtitle, children, onClose, wide = false, busy = false }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className={`${styles.modal} ${wide ? styles.modalWide : ''}`} aria-labelledby={id} onCancel={event => handleModalCancel(event, onClose, busy)}>
    <div className={styles.modalHeading}><div><h2 id={id}>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button type="button" className={styles.iconButton} onClick={onClose} disabled={busy} aria-label="Đóng"><Icon name="close" /></button></div>
    {children}
  </dialog>;
}

export function Pagination({ page, totalPages, total, size, onChange, loading }) {
  return <div className={styles.pagination}>
    <span>{total ? `${page * size + 1}–${Math.min((page + 1) * size, total)} trên ${total} bản ghi` : 'Chưa có bản ghi'}</span>
    <div><button type="button" disabled={loading || page === 0} onClick={() => onChange(page - 1)}>Trang trước</button><span>{totalPages ? page + 1 : 0} / {totalPages || 0}</span><button type="button" disabled={loading || page + 1 >= totalPages} onClick={() => onChange(page + 1)}>Trang sau</button></div>
  </div>;
}

export function FilePicker({ files, setFiles, onError, disabled = false }) {
  const id = useId();
  function choose(event) {
    if (!event.target.files?.length) return;
    try { setFiles(validateImageFiles(Array.from(event.target.files))); onError(''); }
    catch (error) { onError(error.message); event.target.value = ''; setFiles([]); }
  }
  return <div className={styles.filePicker}>
    <Icon name="upload" size={28} /><label htmlFor={id}>Chọn ảnh để tải lên</label>
    <p>JPG, PNG, WebP, GIF, AVIF · tối đa 5 MB/ảnh · 20 ảnh/lần</p>
    <input id={id} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple onCancel={event => event.stopPropagation()} onChange={choose} disabled={disabled} />
    {!!files.length && <ul>{files.map((file, index) => <li key={`${file.name}-${index}`}>{file.name} <small>({(file.size / 1024).toFixed(0)} KB)</small></li>)}</ul>}
  </div>;
}

export function ProductPicker({ value, onChange, initialLabel = '', disabled = false }) {
  const [search, setSearch] = useState('');
  const [selectedSnapshot, setSelectedSnapshot] = useState({ id: String(value), label: initialLabel });
  const [state, setState] = useState({ items: [], loading: true, error: '' });
  const id = useId();
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setState(previous => ({ ...previous, loading: true, error: '' }));
      adminApi(`/admin/products?size=20&name=${encodeURIComponent(search)}&direction=desc`, { signal: controller.signal })
        .then(data => setState({ items: data.products, loading: false, error: '' }))
        .catch(error => { if (error.name !== 'AbortError') setState({ items: [], loading: false, error: error.message }); });
    }, 250);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [search]);
  const selected = state.items.find(item => String(item.id) === String(value));
  return <div className={styles.productPicker}>
    <label htmlFor={id}>Tìm sản phẩm theo tên hoặc mã</label>
    <input id={id} value={search} onChange={event => setSearch(event.target.value)} placeholder="Ví dụ: TOPFOS…" disabled={disabled} maxLength={255} />
    {value && <div className={styles.selectedProduct}><Icon name="check" size={16} />Đã chọn: {selected ? `${selected.name} · ${selected.code}` : (selectedSnapshot.id === String(value) && selectedSnapshot.label) || `Sản phẩm #${value}`}<button type="button" onClick={() => onChange('')} disabled={disabled}>Bỏ chọn</button></div>}
    <div className={styles.pickerResults} aria-live="polite">
      {state.loading ? <p>Đang tìm sản phẩm…</p> : state.error ? <p role="alert">{state.error}</p> : state.items.length ? state.items.map(item => <button type="button" key={item.id} onClick={() => { setSelectedSnapshot({ id: String(item.id), label: `${item.name} · ${item.code}` }); onChange(String(item.id)); }} disabled={disabled} aria-pressed={String(value) === String(item.id)}><span>{item.name}<small>{item.code} · #{item.id}{!item.active ? ' · Đã ẩn' : ''}</small></span>{String(value) === String(item.id) && <Icon name="check" size={16} />}</button>) : <p>Không tìm thấy sản phẩm.</p>}
    </div>
    <small>Hiển thị tối đa 20 kết quả. Nhập tên hoặc mã để tìm thêm.</small>
  </div>;
}

export function OwnerFields({ owner, setOwner, options, disabled, initialLabel }) {
  const id = useId();
  const labels = { product: 'Sản phẩm', category: 'Danh mục', company: 'Công ty', article: 'Bài viết' };
  const rows = owner.type === 'category' ? options.categories : options.companies;
  return <div className={styles.ownerFields}>
    <label htmlFor={id}>Liên kết với</label><select id={id} value={owner.type} onChange={event => setOwner({ type: event.target.value, id: '' })} disabled={disabled}>{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
    {owner.type === 'product' ? <ProductPicker value={owner.id} onChange={id => setOwner({ ...owner, id })} initialLabel={initialLabel} disabled={disabled} /> : owner.type === 'article' ? <label>ID bài viết<input type="number" min="1" step="1" required value={owner.id} onChange={event => setOwner({ ...owner, id: event.target.value })} disabled={disabled} /></label> : <label>{labels[owner.type]}<select required value={owner.id} onChange={event => setOwner({ ...owner, id: event.target.value })} disabled={disabled}><option value="">Chọn {labels[owner.type].toLowerCase()}</option>{rows.map(item => <option key={item.id} value={item.id}>{item.name}{!item.active ? ' (Đã ẩn)' : ''}</option>)}</select></label>}
  </div>;
}

export function imageOwner(image, options) {
  if (image.productId) return { type: 'product', id: String(image.productId), label: image.productName || `Sản phẩm #${image.productId}` };
  if (image.categoryId) return { type: 'category', id: String(image.categoryId), label: options.categories.find(row => row.id === image.categoryId)?.name || `Danh mục #${image.categoryId}` };
  if (image.companyId) return { type: 'company', id: String(image.companyId), label: options.companies.find(row => row.id === image.companyId)?.name || `Công ty #${image.companyId}` };
  if (image.articleId) return { type: 'article', id: String(image.articleId), label: `Bài viết #${image.articleId}` };
  return { type: 'product', id: '', label: 'Chưa liên kết' };
}
