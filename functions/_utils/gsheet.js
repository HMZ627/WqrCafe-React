function safeCell(val) {
  const cleaned = String(val ?? '').replace(/[\t\r\n]+/g, ' ').trim();
  return /^[\s]*[=+\-@]/.test(cleaned) ? `'${cleaned}` : cleaned;
}

export async function appendOrderToSheet(env, order) {
  if (!env.GSHEET_SCRIPT_URL || !env.GSHEET_SCRIPT_SECRET) {
    return false;
  }

  try {
    const resp = await fetch(env.GSHEET_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        secret: env.GSHEET_SCRIPT_SECRET,
        action: 'append',
        order: {
          orderId: safeCell(order.orderId),
          name: safeCell(order.name),
          address: safeCell(order.address),
          orderSummary: safeCell(order.orderSummary),
          phone: safeCell(order.phone),
          paymentMethod: safeCell(order.paymentMethod),
          receiptUrl: safeCell(order.receiptUrl || ''),
        },
      }),
    });

    if (!resp.ok) return false;
    const data = await resp.json().catch(() => ({}));
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

export async function listOrdersFromSheet(env) {
  if (!env.GSHEET_SCRIPT_URL || !env.GSHEET_SCRIPT_SECRET) {
    return { configured: false, pending: [], totalDispatched: 0, sheetLink: '' };
  }

  const resp = await fetch(env.GSHEET_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify({
      secret: env.GSHEET_SCRIPT_SECRET,
      action: 'list',
    }),
  });

  if (!resp.ok) throw new Error('Unable to reach Google Apps Script.');
  const data = await resp.json();
  if (!data.ok) throw new Error(data.error || 'Unauthorized script response.');

  const safeSheetLink =
    typeof env.GSHEET_LINK === 'string' &&
    env.GSHEET_LINK.startsWith('https://docs.google.com/spreadsheets/')
      ? env.GSHEET_LINK
      : '';

  return {
    configured: true,
    pending: data.pending || [],
    totalDispatched: data.totalDispatched || 0,
    sheetLink: safeSheetLink,
  };
}

export async function dispatchOrderInSheet(env, orderNo) {
  if (!env.GSHEET_SCRIPT_URL || !env.GSHEET_SCRIPT_SECRET) {
    return false;
  }

  const resp = await fetch(env.GSHEET_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify({
      secret: env.GSHEET_SCRIPT_SECRET,
      action: 'dispatch',
      orderNo: String(orderNo || '').trim(),
    }),
  });

  if (!resp.ok) return false;
  const data = await resp.json().catch(() => ({}));
  return Boolean(data.ok);
}

export async function appendReviewToSheet(env, review) {
  if (!env.GSHEET_SCRIPT_URL || !env.GSHEET_SCRIPT_SECRET) {
    return false;
  }

  try {
    const resp = await fetch(env.GSHEET_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        secret: env.GSHEET_SCRIPT_SECRET,
        action: 'append_review',
        review: {
          name: safeCell(review.name),
          stars: review.stars,
          text: safeCell(review.text),
        },
      }),
    });

    if (!resp.ok) return false;
    const data = await resp.json().catch(() => ({}));
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

export async function listReviewsFromSheet(env) {
  if (!env.GSHEET_SCRIPT_URL || !env.GSHEET_SCRIPT_SECRET) {
    return [];
  }

  try {
    const resp = await fetch(env.GSHEET_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        secret: env.GSHEET_SCRIPT_SECRET,
        action: 'list_reviews',
      }),
    });

    if (!resp.ok) return [];
    const data = await resp.json().catch(() => ({}));
    return data.ok && Array.isArray(data.reviews) ? data.reviews : [];
  } catch {
    return [];
  }
}
