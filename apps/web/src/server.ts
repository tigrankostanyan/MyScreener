import { randomUUID } from 'node:crypto';
import {
  createServerEntry,
  createStartHandler,
  defaultStreamHandler,
} from '@tanstack/react-start/server';

const NONCE_HEADER = 'x-csp-nonce';

function buildContentSecurityPolicy(nonce: string, isDev: boolean) {
  const apiDomain = process.env.API_DOMAIN || 'api.quantscreen.com';
  const appDomain = process.env.APP_DOMAIN || 'quantscreen.com';
  const apiOrigin = (process.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  const extraConnect = apiOrigin ? ` ${apiOrigin}` : '';

  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://accounts.google.com https://www.google.com${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline' https://accounts.google.com https://fonts.googleapis.com",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    `connect-src 'self' https://${apiDomain}${extraConnect} https://accounts.google.com https://www.googleapis.com wss://*.${appDomain}${isDev ? ' ws://localhost:* http://localhost:*' : ''}`,
    "frame-src 'self' https://accounts.google.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    !isDev ? 'upgrade-insecure-requests' : '',
  ].filter(Boolean).join('; ');
}

const startHandler = createStartHandler(defaultStreamHandler);

async function proxyApiRequest(request: Request): Promise<Response> {
  const apiTarget = (
    process.env.API_PROXY_TARGET ||
    `http://127.0.0.1:${process.env.PORT || '3300'}`
  ).replace(/\/+$/, '');
  const incomingUrl = new URL(request.url);
  const targetUrl = `${apiTarget}${incomingUrl.pathname}${incomingUrl.search}`;

  const headers = new Headers(request.headers);
  headers.delete('host');

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const init: RequestInit & { duplex?: 'half' } = {
    method: request.method,
    headers,
    redirect: 'manual',
    ...(hasBody ? { body: request.body, duplex: 'half' } : {}),
  };

  const upstream = await globalThis.fetch(targetUrl, init);
  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.delete('content-encoding');
  responseHeaders.delete('content-length');

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

async function fetch(request: Request) {
  const pathname = new URL(request.url).pathname;
  if (
    pathname === '/api' ||
    pathname.startsWith('/api/') ||
    pathname === '/images' ||
    pathname.startsWith('/images/')
  ) {
    return proxyApiRequest(request);
  }

  const nonce = Buffer.from(randomUUID()).toString('base64');
  const isDev = process.env.NODE_ENV !== 'production';
  const csp = buildContentSecurityPolicy(nonce, isDev);

  request.headers.set(NONCE_HEADER, nonce);
  const response = await startHandler(request);

  if (isDev) {
    response.headers.set('Content-Security-Policy-Report-Only', csp);
  } else {
    response.headers.set('Content-Security-Policy', csp);
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }
  const isPublicPage =
    pathname === '/' ||
    pathname === '/login' ||
    pathname === '/terms' ||
    pathname === '/privacy' ||
    pathname === '/cookies' ||
    pathname === '/aup';

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set(
    'Cache-Control',
    isPublicPage ? 'public, max-age=0, must-revalidate' : 'no-store'
  );

  return response;
}

export default createServerEntry({ fetch });
