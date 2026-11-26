'use client';

import { useEffect, useRef, useState } from 'react';
import { setProductContent } from './product-content.mjs';
import { adminApi, validateImageFiles } from './admin-api';
import HtmlDescriptionEditor, { sanitizeDescription, descriptionIsEmpty } from './HtmlDescriptionEditor';
import { Modal, FilePicker, Thumbnail, Icon } from './AdminUI';
import styles from './AdminWorkspace.module.css';

export function ProductEditor({ product, options, onClose, onSaved, onSessionExpired, focusImages = false }) {
  const [files, setFiles] = useState([]);
  const [description, setDescription] = useState(product?.description || '');
  const [images, setImages] = useState(() => (product?.images || []).map(image => ({ ...image, numericalOrder: image.numericalOrder > 0 ? image.numericalOrder : 1, changed: false, removed: false, replacement: null })));
  const imageSection = useRef(null);
  useEffect(() => {
    if (focusImages) imageSection.current?.scrollIntoView({ block: 'start' });
  }, [focusImages]);
  function changeImage(id, changes) {
    setImages(current => current.map(image => image.id === id ? { ...image, ...changes, changed: true } : image));
    setDirty(true);
  }
  function replaceImage(image, event) {
    try {
      const [file] = validateImageFiles(Array.from(event.target.files));
      if (file) changeImage(image.id, { replacement: file, name: file.name });
      setError('');
    } catch (error) { setError(error.message); }
    event.target.value = '';
  }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [categoryId, setCategoryId] = useState(String(product?.categoryId || ''));
  const [ingredientId, setIngredientId] = useState(String(product?.ingredientId || ''));
  const [dirty, setDirty] = useState(false);
  function close() { if (!dirty || window.confirm('Bạn có thay đổi chưa lưu. Đóng biểu mẫu và bỏ các thay đổi này?')) onClose(); }
  async function submit(event) {
    event.preventDefault(); setError('');
    const cleanDescription = sanitizeDescription(description);
    if (descriptionIsEmpty(cleanDescription)) { setError('Vui lòng nhập mô tả sản phẩm.'); return; }
    if (cleanDescription.length > 65535) { setError('Mô tả không được vượt quá 65.535 ký tự HTML.'); return; }
    const removed = images.filter(image => image.removed);
    const replacements = images.filter(image => !image.removed && image.replacement);
    try { validateImageFiles([...replacements.map(image => image.replacement), ...files]); }
    catch (error) { setError(error.message); return; }
    if ((removed.length || replacements.length) && !window.confirm(`Lưu sản phẩm sẽ xóa vĩnh viễn ${removed.length} ảnh và thay tệp của ${replacements.length} ảnh. Bạn có muốn tiếp tục?`)) return;
    setBusy(true);
    const form = new FormData(event.currentTarget);
    form.set('active', String(form.get('active') === 'on'));
    form.set('isHot', String(form.get('isHot') === 'on'));
    form.set('ingredientId', ingredientId);
    setProductContent(form, product, cleanDescription);
    form.set('removeImageIds', removed.map(image => image.id).join(','));
    form.set('replacementImageIds', replacements.map(image => image.id).join(','));
    form.set('imageUpdates', JSON.stringify(images.filter(image => image.changed && !image.removed).map(({ id, name, numericalOrder, active }) => ({ id, name, numericalOrder, active }))));
    replacements.forEach(image => form.append('files', image.replacement));
    files.forEach(file => form.append('files', file));
    try {
      await adminApi(product ? `/products/${product.id}` : '/products/create', { method: product ? 'PUT' : 'POST', body: form });
      onSaved(product ? 'Đã cập nhật sản phẩm.' : 'Đã tạo sản phẩm mới.');
    } catch (error) { if (error.status === 401) onSessionExpired(); else setError(error.message); }
    finally { setBusy(false); }
  }
  const ingredients = options.ingredients.filter(item => String(item.categoryId) === categoryId || String(item.id) === ingredientId);
  return <Modal title={product ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm'} subtitle={product ? `${product.code} · ID #${product.id}` : 'Điền thông tin và thêm ảnh cho sản phẩm mới.'} onClose={close} wide busy={busy}>
    <form onSubmit={submit} onChange={() => setDirty(true)}>
      <fieldset disabled={busy} className={styles.formBody}>
        <div className={styles.formColumns}>
          <div className={styles.formSection}>
            <h3>Thông tin cơ bản</h3>
            <label>Tên sản phẩm <b>*</b><input name="name" defaultValue={product?.name || ''} required maxLength={255} placeholder="Nhập tên sản phẩm" /></label>
            <div className={styles.twoColumns}>
              <label>Mã sản phẩm <b>*</b><input name="code" defaultValue={product?.code || ''} required maxLength={255} placeholder="Mã duy nhất, ví dụ: topfos-agt" /></label>
              <label>Giá cơ bản (VNĐ) <b>*</b><input name="price" type="number" min="0" step="0.01" defaultValue={product?.price ?? 0} required /></label>
            </div>
            <small>Giá cơ bản của sản phẩm. Giá theo dung tích/quy cách nằm trong bảng biến thể.</small>
            <label>Danh mục <b>*</b><select name="categoryId" value={categoryId} onChange={event => { setCategoryId(event.target.value); setIngredientId(''); }} required><option value="">Chọn danh mục</option>{options.categories.map(item => <option key={item.id} value={item.id}>{item.name}{!item.active ? ' (Đã ẩn)' : ''}</option>)}</select></label>
            <label>Công ty <b>*</b><select name="companyId" defaultValue={product?.companyId || ''} required><option value="">Chọn công ty</option>{options.companies.map(item => <option key={item.id} value={item.id}>{item.name}{!item.active ? ' (Đã ẩn)' : ''}</option>)}</select></label>
            <label>Hoạt chất<select value={ingredientId} onChange={event => setIngredientId(event.target.value)}><option value="">Không chọn hoạt chất</option>{ingredients.map(item => <option key={item.id} value={item.id}>{item.name}{!item.active ? ' (Đã ẩn)' : ''}</option>)}</select></label>
            <div className={styles.checkRow}><label><input type="checkbox" name="active" defaultChecked={product?.active ?? true} />Hiển thị sản phẩm</label><label><input type="checkbox" name="isHot" defaultChecked={product?.isHot ?? false} />Sản phẩm nổi bật</label></div>
          </div>
          <div className={styles.formSection}>
            <h3>Nội dung sản phẩm</h3>
            <HtmlDescriptionEditor value={description} onChange={html => { setDescription(html); setDirty(true); }} disabled={busy} />
            {[['composition', 'Thành phần'], ['application', 'Công dụng']].map(([key, title]) => <label key={key}>{title}<textarea name={key} defaultValue={product?.[key] || ''} rows={2} maxLength={65535} /></label>)}
          </div>
        </div>
        <section ref={imageSection} className={styles.formSection}>
          <h3>Hình ảnh sản phẩm</h3>
          <p className={styles.help}>Thêm, sửa hoặc đánh dấu xóa ảnh tại đây. Mọi thay đổi chỉ áp dụng khi nhấn “Lưu sản phẩm”.</p>
          {images.length ? <div className={styles.productImageList}>{images.map(image => <article key={image.id} className={`${styles.productImageRow} ${image.removed ? styles.imagePendingRemoval : ''}`}>
            <Thumbnail image={image} />
            {image.removed ? <div className={styles.imageRemovedMessage}><strong>Ảnh #{image.id} sẽ bị xóa khi lưu</strong><span>{image.name}</span><button type="button" onClick={() => changeImage(image.id, { removed: false })}>Hoàn tác xóa</button></div> : <div className={styles.imageFields}>
              <label>Tên ảnh<input aria-label={`Tên ảnh #${image.id}`} value={image.name || ''} onChange={event => changeImage(image.id, { name: event.target.value })} required maxLength={255} /></label>
              <div className={styles.twoColumns}><label>Thứ tự<input aria-label={`Thứ tự ảnh #${image.id}`} type="number" min="1" step="1" required value={image.numericalOrder ?? 1} onChange={event => changeImage(image.id, { numericalOrder: event.target.value })} /></label><label className={styles.inlineCheck}><input type="checkbox" checked={image.active} onChange={event => changeImage(image.id, { active: event.target.checked })} />Hiển thị ảnh</label></div>
              <div className={styles.imageInlineActions}><label className={styles.replaceImage}>Thay ảnh<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" aria-label={`Thay tệp ảnh #${image.id}`} onCancel={event => event.stopPropagation()} onChange={event => replaceImage(image, event)} /></label><button type="button" className={styles.deleteButton} onClick={() => changeImage(image.id, { removed: true })}><Icon name="trash" size={16} />Xóa ảnh</button></div>
              {image.replacement && <div className={styles.pendingReplacement}><span>Sẽ thay bằng: {image.replacement.name}</span><button type="button" onClick={() => changeImage(image.id, { replacement: null, name: product.images.find(original => original.id === image.id).name })}>Hủy thay ảnh</button></div>}
              <small>Ảnh #{image.id} · Thứ tự nhỏ hơn được hiển thị trước.</small>
            </div>}
          </article>)}</div> : <p className={styles.help}>Sản phẩm chưa có ảnh. Chọn ảnh bên dưới để thêm.</p>}
          <FilePicker files={files} setFiles={value => { setFiles(value); setDirty(true); }} onError={setError} disabled={busy} />
        </section>
      </fieldset>
      <div className={styles.modalFooter}>{error && <p className={styles.error} role="alert">{error}</p>}<span className={styles.help}>* Thông tin bắt buộc</span><div><button type="button" onClick={close} disabled={busy}>Hủy</button><button className={styles.primary} disabled={busy} type="submit">{busy ? 'Đang lưu…' : 'Lưu sản phẩm'}</button></div></div>
    </form>
  </Modal>;
}

export function DeleteConfirmation({ target, onClose, onSaved, onSessionExpired }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isImage = target.type === 'image';
  async function remove() {
    setBusy(true); setError('');
    try {
      await adminApi(`/${isImage ? 'images' : 'products'}/${target.record.id}`, { method: 'DELETE' });
      onSaved(isImage ? 'Đã xóa hình ảnh.' : 'Đã ẩn sản phẩm. Bạn có thể bật lại bằng cách chỉnh sửa sản phẩm.');
    } catch (error) { if (error.status === 401) onSessionExpired(); else setError(error.message); }
    finally { setBusy(false); }
  }
  return <Modal title={isImage ? 'Xóa hình ảnh?' : 'Ẩn sản phẩm?'} onClose={onClose} busy={busy}>
    <div className={styles.formBody}><p><strong>{target.record.name}</strong></p><p>{isImage ? 'Bản ghi ảnh và tệp ảnh sẽ bị xóa vĩnh viễn. Các trang đang sử dụng ảnh này sẽ không thể hiển thị ảnh. Thao tác này không thể hoàn tác.' : 'Sản phẩm sẽ ngừng hiển thị trên website. Dữ liệu và ảnh được giữ lại; bạn có thể chỉnh sửa để hiển thị lại.'}</p>{error && <p role="alert" className={styles.error}>{error}</p>}</div>
    <div className={styles.modalFooter}><div><button type="button" onClick={onClose} disabled={busy}>Hủy</button><button type="button" className={isImage ? styles.danger : styles.primary} onClick={remove} disabled={busy}>{busy ? 'Đang xử lý…' : isImage ? 'Xóa vĩnh viễn' : 'Ẩn sản phẩm'}</button></div></div>
  </Modal>;
}
