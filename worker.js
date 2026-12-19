import { onRequestGet as handleConfig } from './functions/api/config.js';
import { onRequestPost as handleOrder } from './functions/api/order.js';
import { onRequestPost as handleReview } from './functions/api/review.js';
import { onRequestGet as handleReviews } from './functions/api/reviews.js';
import { onRequestPost as handleBug } from './functions/api/bug.js';
import { onRequestPost as handleAdminLogin } from './functions/api/admin/login.js';
import { onRequestPost as handleAdminLogout } from './functions/api/admin/logout.js';
import { onRequestGet as handleAdminOrders } from './functions/api/admin/orders.js';
import { onRequestPost as handleAdminDispatch } from './functions/api/admin/dispatch.js';
import { onRequestGet as handleAdminReceipt } from './functions/api/admin/receipt.js';

function createNonce() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function buildCspHeader(nonce) {
  return [
    "default-src 'self'",
    `script-src 'nonce-${nonce}' 'strict-dynamic' 'unsafe-inline' https:`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    "media-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "require-trusted-types-for 'script'",
    'trusted-types default',
  ].join('; ');
}

class NonceInjector {
  constructor(nonce) {
    this.nonce = nonce;
  }
  element(el) {
    el.setAttribute('nonce', this.nonce);
  }
}

function withSecurityHeaders(response, pathname, isHttps, nonce) {
  const headers = new Headers(response.headers);
  headers.delete('Content-Length');
  headers.set('Content-Security-Policy', buildCspHeader(nonce));
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  if (isHttps) {
    headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  }
  if (pathname.startsWith('/admin') || pathname.startsWith('/api/')) {
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function generateSitemapXml(origin) {
  const base = origin.replace(/\/+$/, '');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${base}/</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${base}/menu</loc>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${base}/review</loc>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>${base}/policies</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>${base}/report-a-bug</loc>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
</urlset>`.trim();
}

function generateRobotsTxt(origin) {
  const base = origin.replace(/\/+$/, '');
  return `User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/

Sitemap: ${base}/sitemap.xml`.trim();
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const isHttps = url.protocol === 'https:';

    if (url.pathname === '/sitemap.xml') {
      return new Response(generateSitemapXml(url.origin), {
        status: 200,
        headers: {
          'Content-Type': 'application/xml; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    if (url.pathname === '/robots.txt') {
      return new Response(generateRobotsTxt(url.origin), {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    const reqCt = (request.headers.get('Content-Type') || '').toLowerCase();
    if (reqCt.includes('xml') && request.method === 'POST') {
      return withSecurityHeaders(
        new Response(JSON.stringify({ error: 'Unsupported media type.' }), {
          status: 415,
          headers: { 'Content-Type': 'application/json' },
        }),
        url.pathname,
        isHttps,
        createNonce()
      );
    }

    if (url.pathname === '/api/config' && request.method === 'GET') {
      return handleConfig({ request, env, ctx });
    }
    if (url.pathname === '/api/order' && request.method === 'POST') {
      return handleOrder({ request, env, ctx });
    }
    if (url.pathname === '/api/review' && request.method === 'POST') {
      return handleReview({ request, env, ctx });
    }
    if (url.pathname === '/api/reviews' && request.method === 'GET') {
      return handleReviews({ request, env, ctx });
    }
    if (url.pathname === '/api/bug' && request.method === 'POST') {
      return handleBug({ request, env, ctx });
    }
    if (url.pathname === '/api/admin/login' && request.method === 'POST') {
      return handleAdminLogin({ request, env, ctx });
    }
    if (url.pathname === '/api/admin/logout' && request.method === 'POST') {
      return handleAdminLogout({ request, env, ctx });
    }
    if (url.pathname === '/api/admin/orders' && request.method === 'GET') {
      return handleAdminOrders({ request, env, ctx });
    }
    if (url.pathname === '/api/admin/dispatch' && request.method === 'POST') {
      return handleAdminDispatch({ request, env, ctx });
    }
    if (url.pathname === '/api/admin/receipt' && request.method === 'GET') {
      return handleAdminReceipt({ request, env, ctx });
    }

    const nonce = createNonce();
    let response = await env.ASSETS.fetch(request);
    const resCt = (response.headers.get('Content-Type') || '').toLowerCase();
    if (resCt.includes('text/html')) {
      response = new HTMLRewriter()
        .on('script', new NonceInjector(nonce))
        .transform(response);
    }

    return withSecurityHeaders(response, url.pathname, isHttps, nonce);
  },
};
