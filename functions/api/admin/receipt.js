import { jsonResponse } from '../../_utils/security.js';
import { verifyAdminRequest } from '../../_utils/adminAuth.js';
import { fetchFromBackblazeB2 } from '../../_utils/b2.js';

export async function onRequestGet({ request, env }) {
  const isAuthed = await verifyAdminRequest(request, env);
  if (!isAuthed) {
    return jsonResponse({ error: 'Unauthorized. Please login to /admin first.' }, 401);
  }

  const url = new URL(request.url);
  const key = url.searchParams.get('key') || '';

  // Prevent directory traversal and verify prefix
  if (!key || !key.startsWith('receipts/') || key.includes('..')) {
    return jsonResponse({ error: 'Invalid receipt key parameter.' }, 400);
  }

  const result = await fetchFromBackblazeB2(env, key);
  if (!result.ok) {
    return jsonResponse({ error: result.error || 'Screenshot not found.' }, result.status || 404);
  }

  const headers = new Headers();
  headers.set('Content-Type', result.contentType || 'image/jpeg');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', 'private, max-age=3600');
  headers.set('X-Robots-Tag', 'noindex, nofollow');

  return new Response(result.body, { status: 200, headers });
}
