const messages = {
  'Authentication required': 'Vui lòng đăng nhập để tiếp tục.',
  'Invalid or expired token': 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  'Administrator access required': 'Tài khoản này không có quyền ADMIN.',
  'Account is inactive or missing': 'Tài khoản đã bị vô hiệu hóa hoặc không còn tồn tại.',
  'Invalid credentials': 'Tên đăng nhập hoặc mật khẩu không đúng.',
  'Image does not belong to this record': 'Ảnh không thuộc sản phẩm này. Vui lòng tải lại sản phẩm.',
  'Each replacement image requires a file': 'Vui lòng chọn tệp cho từng ảnh cần thay thế.',
  'Cannot replace and remove the same image': 'Không thể vừa thay vừa xóa cùng một ảnh.',
  'Product code already exists': 'Mã sản phẩm đã tồn tại. Hãy chọn mã khác.',
  'Internal server error': 'Có lỗi trên máy chủ. Vui lòng thử lại.',
};

export async function adminApi(path, options = {}) {
  const form = options.body instanceof FormData;
  const response = await fetch(`/api${path}`, {
    ...options,
    credentials: 'same-origin', cache: 'no-store',
    headers: { ...(!form && options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
    body: options.body && !form ? JSON.stringify(options.body) : options.body,
  });
  const data = response.status === 204 ? null : response.headers.get('content-type')?.includes('application/json') ? await response.json() : null;
  if (!response.ok) {
    const error = new Error(messages[data?.error] || data?.error || (response.status >= 500 ? 'Máy chủ đang gặp lỗi. Vui lòng thử lại.' : 'Không thể thực hiện thao tác.'));
    error.status = response.status;
    throw error;
  }
  return data;
}

export function validateImageFiles(files) {
  if (files.length > 20) throw new Error('Mỗi lần được tải tối đa 20 ảnh.');
  for (const file of files) {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'].includes(file.type)) throw new Error('Chỉ hỗ trợ ảnh JPG, PNG, WebP, GIF hoặc AVIF.');
    if (!file.size || file.size > 5 * 1024 * 1024) throw new Error(`Ảnh “${file.name}” phải nhỏ hơn hoặc bằng 5 MB.`);
  }
  return files;
}
