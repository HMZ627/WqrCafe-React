import { jsonResponse } from '../../_utils/security.js';
import { verifyAdminRequest } from '../../_utils/adminAuth.js';
import { fetchFromBackblazeB2 } from '../../_utils/b2.js';

export async function onRequestGet({ request, env }) {
  const isAuthed = await verifyAdminRequest(request, env);
  if (!isAuthed) {
    return jsonResponse({ error: 'Unauthorized' }, 401);
  }

  const url = new URL(request.url);
  const key = url.searchParams.get('key') || '';

  if (!/^receipts\/\d{4}-\d{2}-\d{2}\/WF\d{5}-[a-f0-9]+\.(png|jpg|webp)$/.test(key)) {
    return jsonResponse({ error: 'Invalid receipt key.' }, 400);
  }

  const b2Resp = await fetchFromBackblazeB2(env, key).catch(() => null);
  if (!b2Resp) {
    return jsonResponse(
      { error: 'Screenshot not found or expired (auto-deleted after 30 days).' },
      404
    );
  }

  const headers = new Headers();
  headers.set('Content-Type', b2Resp.headers.get('Content-Type') || 'image/jpeg');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', 'private, max-age=3600');
  headers.set('X-Robots-Tag', 'noindex, nofollow');

  return new Response(b2Resp.body, { status: 200, headers });
}
