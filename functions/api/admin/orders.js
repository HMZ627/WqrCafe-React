import { jsonResponse } from '../../_utils/security.js';
import { verifyAdminRequest } from '../../_utils/adminAuth.js';
import { listOrdersD1 } from '../../_utils/d1.js';

export async function onRequestGet({ request, env }) {
  const isAuthed = await verifyAdminRequest(request, env);
  if (!isAuthed) {
    return jsonResponse({ error: 'Unauthorized' }, 401);
  }

  try {
    const url = new URL(request.url);
    const includeAll = url.searchParams.get('view') === 'all';
    const result = await listOrdersD1(env.DB, includeAll);

    const safeSheetLink =
      typeof env.GSHEET_LINK === 'string' &&
      env.GSHEET_LINK.startsWith('https://docs.google.com/spreadsheets/')
        ? env.GSHEET_LINK
        : '';

    return new Response(
      JSON.stringify({
        ok: true,
        configured: result.configured,
        pending: result.orders,
        totalPending: result.totalPending,
        totalDispatched: result.totalDispatched,
        sheetLink: safeSheetLink,
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch {
    return jsonResponse({ error: 'Failed to load orders from D1 database.' }, 502);
  }
}
