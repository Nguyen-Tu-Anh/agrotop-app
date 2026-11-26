import { handleApi } from '@/server/api.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function handle(request, { params }) {
  const { path } = await params;
  return handleApi(request, path || []);
}

export { handle as GET, handle as POST, handle as PUT, handle as DELETE, handle as PATCH };
