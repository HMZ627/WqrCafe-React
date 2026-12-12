import { jsonResponse } from '../_utils/security.js';
import { listReviewsFromSheet } from '../_utils/gsheet.js';

export async function onRequestGet({ env }) {
  const reviews = await listReviewsFromSheet(env);
  return jsonResponse({ ok: true, reviews });
}
