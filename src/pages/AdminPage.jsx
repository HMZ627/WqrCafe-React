import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function HighlightText({ text, query }) {
  const str = String(text ?? '');
  const q = query.trim();
  if (!q) return <>{str}</>;

  const regex = new RegExp(`(${escapeRegExp(q)})`, 'gi');
  const parts = str.split(regex);

  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark key={idx} className="wf-search-highlight">
            {part}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

export default function AdminPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthed, setIsAuthed] = useState(false);

  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard state
  const [orders, setOrders] = useState([]);
  const [totalPending, setTotalPending] = useState(0);
  const [totalDispatched, setTotalDispatched] = useState(0);
  const [dbConfigured, setDbConfigured] = useState(true);
  const [b2Configured, setB2Configured] = useState(true);
  const [sheetLink, setSheetLink] = useState('');
  const [viewMode, setViewMode] = useState('pending'); // 'pending' | 'all'
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [dashError, setDashError] = useState('');
  const [dispatchingId, setDispatchingId] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState('');

  const fetchVersionRef = useRef(0);
  const dispatchingRef = useRef(false);
  const recentlyDispatchedRef = useRef(new Set());

  const fetchOrders = useCallback(
    async ({ silent = false, mode = viewMode } = {}) => {
      if (silent && dispatchingRef.current) return;
      if (silent && document.visibilityState === 'hidden') return;

      const myVersion = ++fetchVersionRef.current;
      if (!silent) {
        setLoadingOrders(true);
        setDashError('');
      }

      try {
        const endpoint = mode === 'all' ? '/api/admin/orders?view=all' : '/api/admin/orders';
        const resp = await fetch(endpoint, { cache: 'no-store' });
        if (myVersion !== fetchVersionRef.current) return;

        if (resp.status === 401) {
          setIsAuthed(false);
          setAuthChecked(true);
          return;
        }

        const data = await resp.json();
        if (myVersion !== fetchVersionRef.current) return;

        if (!resp.ok) {
          if (!silent) setDashError(data.error || 'Could not load orders.');
        } else {
          setIsAuthed(true);
          setDbConfigured(Boolean(data.configured));
          setB2Configured(Boolean(data.b2Configured));
          setSheetLink(data.sheetLink || '');

          const incoming = (data.pending || [])
            .map((o) =>
              recentlyDispatchedRef.current.has(o.orderNo) ? { ...o, status: 'Dispatched' } : o
            )
            .filter((o) => (mode === 'pending' ? o.status !== 'Dispatched' : true))
            .sort((a, b) => (parseInt(a.sr, 10) || 0) - (parseInt(b.sr, 10) || 0));

          setOrders(incoming);
          setTotalPending(data.totalPending ?? incoming.filter((o) => o.status === 'Pending').length);
          setTotalDispatched(data.totalDispatched || 0);
          setLastSyncedAt(
            new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })
          );
          if (silent) setDashError('');
        }
      } catch {
        if (!silent && myVersion === fetchVersionRef.current) {
          setDashError('Network error while loading orders.');
        }
      } finally {
        if (myVersion === fetchVersionRef.current) {
          setAuthChecked(true);
          if (!silent) setLoadingOrders(false);
        }
      }
    },
    [viewMode]
  );

  useEffect(() => {
    fetchOrders({ silent: false, mode: viewMode });
  }, [fetchOrders, viewMode]);

  useEffect(() => {
    if (!isAuthed) return undefined;

    const intervalId = setInterval(() => {
      fetchOrders({ silent: true, mode: viewMode });
    }, 4000);

    const handleFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        fetchOrders({ silent: true, mode: viewMode });
      }
    };

    window.addEventListener('focus', handleFocusOrVisible);
    document.addEventListener('visibilitychange', handleFocusOrVisible);

    let channel = null;
    try {
      channel = new BroadcastChannel('wf_orders_sync');
      channel.onmessage = (event) => {
        if (event?.data?.type === 'new_order') {
          fetchOrders({ silent: true, mode: viewMode });
        }
      };
    } catch {
      // Ignore if unsupported
    }

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocusOrVisible);
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
      if (channel) channel.close();
    };
  }, [isAuthed, viewMode, fetchOrders]);

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const resp = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setLoginError(data.error || 'Invalid credentials.');
      } else {
        setPassword('');
        setIsAuthed(true);
        await fetchOrders({ silent: false, mode: viewMode });
      }
    } catch {
      setLoginError('Unable to reach server.');
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {});
    setIsAuthed(false);
    setOrders([]);
    setUsername('');
    setPassword('');
  }

  async function handleDispatch(orderNo) {
    dispatchingRef.current = true;
    fetchVersionRef.current += 1;
    setDispatchingId(orderNo);
    setDashError('');

    try {
      const resp = await fetch('/api/admin/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNo }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setDashError(data.error || 'Failed to dispatch order.');
      } else {
        recentlyDispatchedRef.current.add(orderNo);
        setTimeout(() => recentlyDispatchedRef.current.delete(orderNo), 15000);
        setOrders((prev) =>
          viewMode === 'pending'
            ? prev.filter((o) => o.orderNo !== orderNo)
            : prev.map((o) => (o.orderNo === orderNo ? { ...o, status: 'Dispatched' } : o))
        );
        setTotalPending((prev) => Math.max(0, prev - 1));
        setTotalDispatched((prev) => prev + 1);
      }
    } catch {
      setDashError('Network error while dispatching order.');
    } finally {
      dispatchingRef.current = false;
      setDispatchingId('');
    }
  }

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((o) =>
      [
        o.sr,
        o.orderNo,
        o.name,
        o.order,
        o.address,
        o.phone,
        o.paymentMethod,
        o.orderDate,
        o.orderTime,
        o.status,
      ].some((field) => String(field || '').toLowerCase().includes(q))
    );
  }, [orders, searchQuery]);

  if (!authChecked) {
    return (
      <div className="wf-page-container" style={{ textAlign: 'center', color: 'var(--wf-cream-muted)' }}>
        Checking session...
      </div>
    );
  }

  if (!isAuthed) {
    return (
      <div className="wf-page-container">
        <div style={{ maxWidth: '460px', margin: '1rem auto' }}>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <h2 className="wf-section-title">
              Admin <span>Portal</span>
            </h2>
            <p className="wf-section-sub">Sign in to manage live Waqar Foodies orders.</p>
          </motion.div>

          {loginError && <div className="wf-alert-err">{loginError}</div>}

          <form className="wf-card" onSubmit={handleLogin}>
            <div style={{ marginBottom: '1rem' }}>
              <label className="wf-label">Admin Username</label>
              <input
                type="text"
                className="wf-input"
                required
                autoComplete="username"
                placeholder="Enter ADMIN_NAME"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div style={{ marginBottom: '1.2rem' }}>
              <label className="wf-label">Admin Password</label>
              <input
                type="password"
                className="wf-input"
                required
                autoComplete="current-password"
                placeholder="Enter ADMIN_PASSWORD"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="wf-btn-gold" style={{ width: '100%' }} disabled={loggingIn}>
              {loggingIn ? 'Verifying...' : 'Login'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="wf-page-container" style={{ maxWidth: '1360px' }}>
      <div className="wf-admin-header">
        <div>
          <h2 className="wf-section-title" style={{ textAlign: 'left', marginBottom: '0.2rem' }}>
            {viewMode === 'pending' ? 'Pending' : 'All'} <span>Orders</span>
          </h2>
          <div
            style={{
              color: 'var(--wf-cream-muted)',
              fontSize: '0.92rem',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.8rem',
              alignItems: 'center',
            }}
          >
            <span>
              Pending: <strong style={{ color: 'var(--wf-gold-bright)' }}>{totalPending}</strong>
            </span>
            <span>•</span>
            <span>
              Dispatched: <strong style={{ color: '#8bd89b' }}>{totalDispatched}</strong>
            </span>
            <span>•</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#8bd89b', fontSize: '0.84rem' }}>
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: '#8bd89b',
                  boxShadow: '0 0 8px #8bd89b',
                  display: 'inline-block',
                }}
              />
              D1 Live Sync{lastSyncedAt ? ` (${lastSyncedAt})` : ''}
            </span>
          </div>
        </div>

        <div className="wf-admin-actions">
          {sheetLink && (
            <a
              href={sheetLink}
              target="_blank"
              rel="noreferrer"
              className="wf-btn"
            >
              Open Google Sheet
            </a>
          )}
          <button
            type="button"
            className={viewMode === 'pending' ? 'wf-btn-gold' : 'wf-btn'}
            onClick={() => setViewMode('pending')}
          >
            Pending Only
          </button>
          <button
            type="button"
            className={viewMode === 'all' ? 'wf-btn-gold' : 'wf-btn'}
            onClick={() => setViewMode('all')}
          >
            All Orders (D1)
          </button>
          <button
            type="button"
            className="wf-btn"
            onClick={() => fetchOrders({ silent: false, mode: viewMode })}
            disabled={loadingOrders}
          >
            {loadingOrders ? 'Refreshing...' : 'Refresh'}
          </button>
          <button type="button" className="wf-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      {!dbConfigured && (
        <div className="wf-alert-err">
          Cloudflare D1 binding <strong>DB</strong> is not connected yet. Add <code>d1_databases</code> to{' '}
          <code>wrangler.jsonc</code> and redeploy.
        </div>
      )}

      {!b2Configured && (
        <div className="wf-alert-err">
          Backblaze B2 secrets are not configured yet. Add <strong>B2_KEY_ID</strong>,{' '}
          <strong>B2_APPLICATION_KEY</strong>, and <strong>B2_BUCKET_NAME</strong> in Cloudflare Secrets.
        </div>
      )}

      {dashError && <div className="wf-alert-err">{dashError}</div>}

      <div className="wf-admin-search-wrap">
        <input
          type="text"
          className="wf-input"
          maxLength={120}
          placeholder="Search orders by Order No., Name, Item, Address, Phone, Date, Time, or Payment method..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="wf-table-wrap">
        <table className="wf-admin-table">
          <thead>
            <tr>
              <th>Sr.</th>
              <th>Order number:</th>
              <th>Name:</th>
              <th>Order:</th>
              <th>Address:</th>
              <th>Phone:</th>
              <th>Payment method:</th>
              <th>Status:</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '2.2rem', color: 'var(--wf-cream-muted)' }}>
                  {searchQuery.trim()
                    ? 'No orders match your search.'
                    : 'All caught up — no pending orders right now.'}
                </td>
              </tr>
            ) : (
              filteredOrders.map((row) => (
                <tr key={row.orderNo || row.sr}>
                  <td>
                    <HighlightText text={row.sr} query={searchQuery} />
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <div style={{ fontWeight: 700, color: 'var(--wf-gold-bright)' }}>
                      <HighlightText text={row.orderNo} query={searchQuery} />
                    </div>
                    {(row.orderDate || row.orderTime) && (
                      <div style={{ fontSize: '0.76rem', color: 'var(--wf-cream-muted)', marginTop: '3px' }}>
                        <HighlightText text={`${row.orderDate} • ${row.orderTime}`} query={searchQuery} />
                      </div>
                    )}
                  </td>
                  <td>
                    <HighlightText text={row.name} query={searchQuery} />
                  </td>
                  <td>
                    <HighlightText text={row.order} query={searchQuery} />
                  </td>
                  <td style={{ minWidth: '180px' }}>
                    <HighlightText text={row.address} query={searchQuery} />
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <HighlightText text={row.phone} query={searchQuery} />
                  </td>
                  <td>
                    <div>
                      <HighlightText text={row.paymentMethod} query={searchQuery} />
                    </div>
                    {row.receiptUrl && (
                      <a
                        href={row.receiptUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'inline-block',
                          marginTop: '6px',
                          fontSize: '0.78rem',
                          color: 'var(--wf-gold-bright)',
                          textDecoration: 'underline',
                        }}
                      >
                        View Receipt (B2)
                      </a>
                    )}
                  </td>
                  <td>
                    <div className="wf-status-cell">
                      <span className="wf-status-pill">
                        <HighlightText text={row.status} query={searchQuery} />
                      </span>
                      {row.status !== 'Dispatched' && (
                        <button
                          type="button"
                          className="wf-btn-gold wf-dispatch-btn"
                          disabled={dispatchingId === row.orderNo}
                          onClick={() => handleDispatch(row.orderNo)}
                        >
                          {dispatchingId === row.orderNo ? 'Dispatching...' : 'Dispatch'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
