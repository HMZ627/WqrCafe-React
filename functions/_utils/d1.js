const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS orders (
    sr INTEGER PRIMARY KEY AUTOINCREMENT,
    order_no TEXT NOT NULL UNIQUE,
    client_name TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    address TEXT NOT NULL,
    order_items TEXT NOT NULL,
    grand_total INTEGER NOT NULL,
    payment_method TEXT NOT NULL,
    receipt_url TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Pending',
    order_date TEXT NOT NULL,
    order_time TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, sr ASC)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_order_no ON orders(order_no)`,
];

let schemaReady = false;

export async function ensureOrdersSchema(db) {
  if (!db || schemaReady) return;
  await db.batch(SCHEMA_STATEMENTS.map((sql) => db.prepare(sql)));
  schemaReady = true;
}

export function getPakistanDateTime() {
  const now = new Date();
  const orderDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

  const orderTime = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Karachi',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(now);

  return { orderDate, orderTime, createdAt: now.getTime() };
}

export async function insertOrderD1(db, order) {
  if (!db) return false;
  await ensureOrdersSchema(db);

  const res = await db
    .prepare(
      `INSERT INTO orders (
        order_no, client_name, phone_number, address, order_items,
        grand_total, payment_method, receipt_url, status,
        order_date, order_time, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?, ?)`
    )
    .bind(
      order.orderNo,
      order.clientName,
      order.phoneNumber,
      order.address,
      order.orderItems,
      order.grandTotal,
      order.paymentMethod,
      order.receiptUrl || '',
      order.orderDate,
      order.orderTime,
      order.createdAt
    )
    .run();

  return Boolean(res.success);
}

export async function listOrdersD1(db, includeAll = false) {
  if (!db) {
    return { configured: false, orders: [], totalPending: 0, totalDispatched: 0 };
  }
  await ensureOrdersSchema(db);

  const countsRow = await db
    .prepare(
      `SELECT
        SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending_count,
        SUM(CASE WHEN status = 'Dispatched' THEN 1 ELSE 0 END) AS dispatched_count
       FROM orders`
    )
    .first();

  const query = includeAll
    ? `SELECT sr, order_no, client_name, phone_number, address, order_items,
              grand_total, payment_method, receipt_url, status, order_date, order_time
       FROM orders
       ORDER BY sr ASC
       LIMIT 300`
    : `SELECT sr, order_no, client_name, phone_number, address, order_items,
              grand_total, payment_method, receipt_url, status, order_date, order_time
       FROM orders
       WHERE status = 'Pending'
       ORDER BY sr ASC`;

  const { results } = await db.prepare(query).all();

  const mapped = (results || []).map((r) => ({
    sr: String(r.sr),
    orderNo: r.order_no,
    name: r.client_name,
    phone: r.phone_number,
    address: r.address,
    order: r.order_items,
    grandTotal: r.grand_total,
    paymentMethod: r.payment_method,
    receiptUrl: r.receipt_url || '',
    status: r.status,
    orderDate: r.order_date,
    orderTime: r.order_time,
  }));

  return {
    configured: true,
    orders: mapped,
    totalPending: Number(countsRow?.pending_count || 0),
    totalDispatched: Number(countsRow?.dispatched_count || 0),
  };
}

export async function dispatchOrderD1(db, orderNo) {
  if (!db) return false;
  await ensureOrdersSchema(db);

  const res = await db
    .prepare(`UPDATE orders SET status = 'Dispatched' WHERE order_no = ?`)
    .bind(orderNo)
    .run();

  return Boolean(res.success && res.meta && res.meta.changes > 0);
}
