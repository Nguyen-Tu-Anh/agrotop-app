'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { adminApi } from './admin-api';
import { Icon, Thumbnail, Badge, Pagination } from './AdminUI';
import { ProductEditor, DeleteConfirmation } from './AdminEditors';
import styles from './AdminWorkspace.module.css';

const currency = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });
const emptyOptions = { categories: [], companies: [], ingredients: [] };
const pageSize = 20;

function useListing(path, revision, onSessionExpired) {
  const key = `${path}:${revision}`;
  const [state, setState] = useState({ data: null, key: '', error: '' });
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    adminApi(path, { signal: controller.signal }).then(data => setState({ data, key, error: '' })).catch(error => {
      if (error.name === 'AbortError') return;
      if (error.status === 401) onSessionExpired();
      setState({ data: null, key, error: error.message });
    });
    return () => controller.abort();
  }, [path, revision, key, onSessionExpired]);
  return { ...state, loading: state.key !== key }; 
}

function Login({ onLogin, notice }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      await adminApi('/users/login', { method: 'POST', body: { userName: form.get('userName'), password: form.get('password') } });
      await adminApi('/admin/session');
      onLogin();
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }
  return <div className={styles.loginPage}><div className={styles.loginBrand}><span className={styles.brandMark}><Icon name="leaf" size={29} /></span><strong>AGROTOP</strong><span>TRANG QUẢN TRỊ</span></div><div className={styles.loginCard}>
    <span className={styles.eyebrow}>DÀNH CHO QUẢN TRỊ VIÊN</span><h1>Quản lý dữ liệu,<br />chăm chút từng sản phẩm.</h1><p>Đăng nhập để quản lý sản phẩm và hình ảnh sản phẩm Agrotop.</p>
    <form onSubmit={submit}><fieldset disabled={busy}><label>Tên đăng nhập<input name="userName" required autoComplete="username" placeholder="Tên đăng nhập của bạn" /></label><label>Mật khẩu<input type="password" name="password" required autoComplete="current-password" placeholder="Nhập mật khẩu" /></label></fieldset>{(error || notice) && <p role="alert" className={styles.error}>{error || notice}</p>}<button type="submit" className={styles.primary} disabled={busy}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập quản trị'}</button></form><p className={styles.help}>Sử dụng tài khoản có quyền ADMIN hiện có của hệ thống.</p><Link href="/">Về website Agrotop</Link>
  </div><p className={styles.loginFoot}>Sản phẩm rõ ràng. Hình ảnh chỉn chu. Dữ liệu trong tầm tay.</p></div>;
}

function Workspace({ user, onSessionExpired, onLogout }) {
  const [revision, setRevision] = useState(0);
  const [options, setOptions] = useState(emptyOptions);
  const [summary, setSummary] = useState(null);
  const [optionsError, setOptionsError] = useState('');
  const [optionsReady, setOptionsReady] = useState(false);
  const [search, setSearch] = useState('');
  const [draftSearch, setDraftSearch] = useState('');
  const [active, setActive] = useState('');
  const [category, setCategory] = useState('');
  const [hot, setHot] = useState('');
  const [sort, setSort] = useState('id:desc');
  const [page, setPage] = useState(0);
  const [editor, setEditor] = useState(null);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([adminApi('/admin/options', { signal: controller.signal }), adminApi('/admin/summary', { signal: controller.signal })])
      .then(([data, stats]) => { setOptions(data); setSummary(stats); setOptionsReady(true); setOptionsError(''); })
      .catch(error => { if (error.name !== 'AbortError') { setOptionsError(error.message); if (error.status === 401) onSessionExpired(); } });
    return () => controller.abort();
  }, [revision, onSessionExpired]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 7000);
    return () => clearTimeout(timer);
  }, [notice]);

  const [sortBy, direction] = sort.split(':');
  const query = new URLSearchParams({ page: String(page), size: String(pageSize), name: search, active, sortBy, direction });
  if (category) query.set('categoryId', category);
  if (hot) query.set('isHot', hot);
  const listing = useListing(`/admin/products?${query}`, revision, onSessionExpired);
  const data = listing.data;
  const records = data?.products || [];

  function resetFilters() { setSearch(''); setDraftSearch(''); setActive(''); setCategory(''); setHot(''); setSort('id:desc'); setPage(0); }
  function saved(message) { setEditor(null); setPage(0); setNotice({ message, error: false }); setRevision(value => value + 1); }
  async function editProduct(product, focusImages = false) {
    setWorking(true);
    try { const data = await adminApi(`/admin/products/${product.id}`); setEditor({ type: 'product', record: data.data, focusImages }); }
    catch (error) { if (error.status === 401) onSessionExpired(); else setNotice({ message: error.message, error: true }); }
    finally { setWorking(false); }
  }
  async function logout() {
    setWorking(true);
    try { await adminApi('/users/logout', { method: 'POST' }); onLogout(); }
    catch (error) { setNotice({ message: error.message, error: true }); }
    finally { setWorking(false); }
  }
  const commonEditor = { options, onClose: () => setEditor(null), onSaved: saved, onSessionExpired };
  return <div className={styles.workspace}>
    <aside className={styles.sidebar}>
      <Link href="/admin" className={styles.brand}><span className={styles.brandMark}><Icon name="leaf" size={27} /></span><span><strong>AGROTOP</strong><small>Quản trị nội dung</small></span></Link>
      <p className={styles.navCaption}>KHÔNG GIAN LÀM VIỆC</p>
      <nav aria-label="Quản trị"><button className={styles.navActive} onClick={resetFilters} aria-current="page"><Icon name="box" /><span>Sản phẩm</span>{summary && <small>{summary.products.total}</small>}</button></nav>
      <div className={styles.sidebarNote}><span className={styles.noteIcon}><Icon name="leaf" size={24} /></span><h3>Dữ liệu luôn đồng bộ</h3><p>Thay đổi đã lưu được áp dụng trực tiếp lên dữ liệu của website.</p><Link href="/" target="_blank" rel="noreferrer">Xem website Agrotop</Link></div>
      <div className={styles.account}><span className={styles.avatar}>{(user.userName || 'A').slice(0, 1).toUpperCase()}</span><div><strong>{user.userName || 'Quản trị viên'}</strong><small>Quản trị viên</small></div><button onClick={logout} disabled={working} title="Đăng xuất" aria-label="Đăng xuất"><Icon name="logout" size={18} /></button></div>
    </aside>
    <main className={styles.main}>
      <header className={styles.topbar}><span>Quản trị <span className={styles.slash}>/</span> <strong>Sản phẩm</strong></span><span className={styles.topbarTag}>AGROTOP ADMIN</span></header>
      <div className={styles.content}>
        <div className={styles.pageHeading}><div><span className={styles.eyebrow}>DANH MỤC DỮ LIỆU</span><h1>Quản lý sản phẩm</h1><p>Cập nhật thông tin và quản lý hình ảnh ngay trong từng sản phẩm.</p></div><button className={styles.primary} disabled={!optionsReady || working} onClick={() => setEditor({ type: 'product', record: null })}><Icon name="plus" size={19} />Thêm sản phẩm</button></div>
        <div className={styles.stats}><div><span className={`${styles.statIcon} ${styles.green}`}><Icon name="box" size={24} /></span><div><span>Tổng sản phẩm</span><strong>{summary?.products.total ?? '—'}</strong><small>{summary ? `${summary.products.active} đang hiển thị trên website` : 'Đang tải dữ liệu'}</small></div></div><div><span className={`${styles.statIcon} ${styles.orange}`}><Icon name="image" size={24} /></span><div><span>Hình ảnh đã lưu</span><strong>{summary?.images.total ?? '—'}</strong><small>{summary ? `${summary.images.active} ảnh đang hoạt động` : 'Đang tải dữ liệu'}</small></div></div><div><span className={`${styles.statIcon} ${styles.purple}`}><Icon name="box" size={24} /></span><div><span>Sản phẩm đã ẩn</span><strong>{summary ? summary.products.total - summary.products.active : '—'}</strong><small>Có thể chỉnh sửa để hiển thị lại</small></div></div></div>
        {notice && <div className={`${styles.notice} ${notice.error ? styles.error : ''}`} role={notice.error ? 'alert' : 'status'}><Icon name={notice.error ? 'close' : 'check'} size={19} /><span>{notice.message}</span><button onClick={() => setNotice(null)} aria-label="Đóng thông báo"><Icon name="close" size={16} /></button></div>}
        {optionsError && <div role="alert" className={styles.error}>{optionsError}<button onClick={() => setRevision(value => value + 1)}>Thử tải lại</button></div>}
        <section className={styles.dataPanel} aria-label="Danh sách sản phẩm">
          <div className={styles.panelHeading}><h2>Danh sách sản phẩm<span>{data?.totalElements ?? '—'}</span></h2><button type="button" onClick={() => setRevision(value => value + 1)} disabled={listing.loading}>Làm mới</button></div>
          <div className={styles.toolbar}><form className={styles.search} onSubmit={event => { event.preventDefault(); setSearch(draftSearch.trim()); setPage(0); }}><Icon name="search" size={19} /><input aria-label="Tìm tên hoặc mã sản phẩm" value={draftSearch} onChange={event => setDraftSearch(event.target.value)} placeholder="Tìm theo tên, mã sản phẩm…" maxLength={255} /><button type="submit">Tìm</button></form>
            <select aria-label="Lọc danh mục" value={category} onChange={event => { setCategory(event.target.value); setPage(0); }}><option value="">Tất cả danh mục</option>{options.categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
            <select aria-label="Trạng thái" value={active} onChange={event => { setActive(event.target.value); setPage(0); }}><option value="">Tất cả trạng thái</option><option value="true">Đang hiển thị</option><option value="false">Đã ẩn</option></select>
            <select aria-label="Sản phẩm nổi bật" value={hot} onChange={event => { setHot(event.target.value); setPage(0); }}><option value="">Tất cả sản phẩm</option><option value="true">Nổi bật</option><option value="false">Không nổi bật</option></select>
            <select aria-label="Sắp xếp" value={sort} onChange={event => { setSort(event.target.value); setPage(0); }}><option value="id:desc">Mới nhất</option><option value="id:asc">Cũ nhất</option><option value="name:asc">Tên A–Z</option><option value="price:asc">Giá tăng dần</option><option value="price:desc">Giá giảm dần</option></select>
          </div>
          {(search || active || category || hot) && <div className={styles.filterInfo}><span>{search ? `Kết quả cho “${search}”` : 'Đang áp dụng bộ lọc'}</span><button onClick={resetFilters}>Xóa bộ lọc</button></div>}
          {listing.error ? <div className={styles.empty} role="alert"><Icon name="close" size={30} /><h3>Không tải được dữ liệu</h3><p>{listing.error}</p><button onClick={() => setRevision(value => value + 1)}>Thử lại</button></div> : listing.loading ? <div className={styles.loading} role="status"><span className={styles.spinner} />Đang tải dữ liệu…</div> : !records.length ? <div className={styles.empty}><Icon name="box" size={38} /><h3>Chưa có sản phẩm phù hợp</h3><p>Thử thay đổi bộ lọc hoặc thêm dữ liệu mới.</p><button onClick={resetFilters}>Xóa bộ lọc</button></div> : <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Sản phẩm</th><th>Phân loại</th><th>Giá cơ bản</th><th>Trạng thái</th><th>Hình ảnh</th><th>Thao tác</th></tr></thead><tbody>{records.map(product => <tr key={product.id}><td><div className={styles.productCell}><Thumbnail image={product.images.find(image => image.active) || product.images[0]} /><div><strong>{product.name}</strong><small>{product.code} <span>· #{product.id}</span></small>{product.isHot && <span className={styles.hot}>Nổi bật</span>}</div></div></td><td><div className={styles.categoryCell}>{product.categoryName || 'Chưa phân loại'}<small>{product.companyName || 'Chưa có công ty'}</small></div></td><td className={styles.price}>{currency.format(Number(product.price || 0))}</td><td><Badge active={product.active} /></td><td><button className={styles.imageCount} onClick={() => editProduct(product, true)} disabled={working || !optionsReady}><Icon name="image" size={16} />{product.images.length} ảnh</button></td><td><div className={styles.rowActions}><button onClick={() => editProduct(product)} disabled={working || !optionsReady} title="Chỉnh sửa sản phẩm" aria-label={`Chỉnh sửa ${product.name}`}><Icon name="edit" size={17} /></button><button onClick={() => editProduct(product, true)} disabled={working || !optionsReady} title="Quản lý ảnh" aria-label={`Quản lý ảnh ${product.name}`}><Icon name="image" size={17} /></button>{product.active && <button className={styles.deleteButton} onClick={() => setEditor({ type: 'delete', target: { type: 'product', record: product } })} title="Ẩn sản phẩm" aria-label={`Ẩn ${product.name}`}><Icon name="trash" size={17} /></button>}</div></td></tr>)}</tbody></table></div>}
          <Pagination page={page} totalPages={data?.totalPages || 0} total={data?.totalElements || 0} size={pageSize} onChange={setPage} loading={listing.loading} />
        </section>
        <p className={styles.pageFoot}>Agrotop · Quản trị sản phẩm & hình ảnh<span>Dữ liệu được lưu khi bạn xác nhận thao tác.</span></p>
      </div>
    </main>
    {editor?.type === 'product' && <ProductEditor {...commonEditor} product={editor.record} focusImages={editor.focusImages} />}
    {editor?.type === 'delete' && <DeleteConfirmation target={editor.target} onClose={() => setEditor(null)} onSaved={saved} onSessionExpired={onSessionExpired} />}
  </div>;
}

export default function AdminWorkspace() {
  const [session, setSession] = useState({ loading: true, user: null, error: '', retry: false });
  const [attempt, setAttempt] = useState(0);
  const expired = useCallback(() => setSession({ loading: false, user: null, error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', retry: false }), []);
  useEffect(() => {
    const controller = new AbortController();
    adminApi('/admin/session', { signal: controller.signal }).then(data => setSession({ loading: false, user: data.user, error: '', retry: false })).catch(error => {
      if (error.name !== 'AbortError') setSession({ loading: false, user: null, error: error.status === 401 ? '' : error.message, retry: ![401, 403].includes(error.status) });
    });
    return () => controller.abort();
  }, [attempt]);
  return <div className={styles.adminRoot}>{session.loading ? <div className={styles.boot}><span className={styles.spinner} /><p>Đang mở không gian quản trị…</p></div> : session.user ? <Workspace user={session.user} onSessionExpired={expired} onLogout={() => setSession({ loading: false, user: null, error: '', retry: false })} /> : <><Login notice={session.error} onLogin={() => { setSession({ loading: true, user: null, error: '', retry: false }); setAttempt(value => value + 1); }} />{session.retry && <div className={styles.retry}><button onClick={() => setAttempt(value => value + 1)}>Thử kết nối lại</button></div>}</>}</div>;
}
