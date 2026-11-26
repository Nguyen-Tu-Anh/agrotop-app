export function mediaUrl(value, fallback = '/img/products/comingSoon.jpg') {
  if (typeof value !== 'string' || !value.trim()) return fallback;
  value = value.trim();
  if (/^https?:\/\//i.test(value)) return value;
  const normalized = value.replace(/\\/g, '/').replace(/^\/+/, '');
  return normalized ? `/${normalized}` : fallback;
}

// Support both the legacy `image` field and images from the product API.
export function productImageUrl(product) {
  const legacy = typeof product?.image === 'string' ? product.image.trim() : '';
  const images = Array.isArray(product?.images) ? product.images : [];
  const image = images.find(item => item?.active !== false && typeof item?.path === 'string' && item.path.trim());
  return mediaUrl(legacy || image?.path);
}
