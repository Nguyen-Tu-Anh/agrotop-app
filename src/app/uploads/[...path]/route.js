import { serveUpload } from '@/server/uploads.mjs';
import { errorResponse } from '@/server/errors.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  try { return await serveUpload((await params).path); }
  catch (error) { return errorResponse(error); }
}
