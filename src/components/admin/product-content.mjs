export function setProductContent(form, product, description) {
  form.set('description', description);
  for (const key of ['manual', 'preservative', 'note']) {
    if (product?.[key] != null) form.set(key, product[key]);
  }
}
