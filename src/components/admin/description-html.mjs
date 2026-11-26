import DOMPurify from 'dompurify';

export function sanitizeDescription(html) {
  return DOMPurify.sanitize(html || '', { USE_PROFILES: { html: true } });
}

export function descriptionIsEmpty(html) {
  const document = new DOMParser().parseFromString(html, 'text/html');
  return !document.body.textContent.replace(/\u00a0/g, ' ').trim() && !document.body.querySelector('img');
}
