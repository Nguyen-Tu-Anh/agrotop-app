import 'server-only';

// Server Components call the same service as the API directly, without an HTTP
// request back to their own server (which also works during next build).
export { listProducts, findProductByCode } from './catalog.mjs';
