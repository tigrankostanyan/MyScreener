import { randomUUID } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import {
  createServerEntry,
  createStartHandler,
  defaultStreamHandler,
} from '@tanstack/react-start/server';

const NONCE_HEADER = 'x-csp-nonce';

function isHttpsRequest(request: Request): boolean {
  const forwardedProto = (request.headers.get('x-forwarded-proto') || '').split(',')[0]?.trim().toLowerCase();
  if (forwardedProto === 'https') return true;
  const cfVisitor = request.headers.get('cf-visitor') || '';
  if (cfVisitor.includes('"https"')) return true;
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}

function buildContentSecurityPolicy(nonce: string, isDev: boolean, isHttps: boolean) {
  const apiDomain = (process.env.API_DOMAIN || '').trim();
  const appDomain = (process.env.APP_DOMAIN || '').trim();
  const apiOrigin = (process.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

  const connectSources = [
    "'self'",
    apiDomain && apiDomain !== 'localhost' ? `https://${apiDomain}` : '',
    apiOrigin,
    'https://accounts.google.com',
    'https://www.googleapis.com',
    appDomain && appDomain !== 'localhost' ? `wss://*.${appDomain}` : '',
    isDev ? 'ws: wss: http://localhost:* http://127.0.0.1:*' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const scriptSrc = isDev
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.google.com https://www.google.com"
    : `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://accounts.google.com https://www.google.com`;

  return [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline' https://accounts.google.com https://fonts.googleapis.com",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    `connect-src ${connectSources}`,
    "frame-src 'self' https://accounts.google.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    !isDev || isHttps ? 'upgrade-insecure-requests' : '',
  ]
    .filter(Boolean)
    .join('; ');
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
    signal: request.signal,
    ...(hasBody ? { body: request.body, duplex: 'half' } : {}),
  };

  let upstream: Response;
  try {
    upstream = await globalThis.fetch(targetUrl, init);
  } catch (err: any) {
    if (request.signal?.aborted || err?.name === 'AbortError') {
      return new Response(null, { status: 499 });
    }
    return new Response(
      JSON.stringify({
        error: 'UPSTREAM_UNAVAILABLE',
        message: 'Backend API is temporarily unavailable.',
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      },
    );
  }

  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.delete('content-encoding');
  responseHeaders.delete('content-length');
  responseHeaders.delete('transfer-encoding');

  const contentType = (responseHeaders.get('content-type') || '').toLowerCase();
  const isEventStream = contentType.includes('text/event-stream');
  const acceptsGzip = (request.headers.get('accept-encoding') || '').toLowerCase().includes('gzip');

  if (!isEventStream && acceptsGzip && contentType.includes('application/json') && upstream.body) {
    try {
      const raw = Buffer.from(await upstream.arrayBuffer());
      if (raw.length > 1024) {
        const compressed = gzipSync(raw, { level: 4 });
        responseHeaders.set('content-encoding', 'gzip');
        responseHeaders.set('content-length', String(compressed.length));
        responseHeaders.set('vary', 'Accept-Encoding');
        return new Response(compressed, {
          status: upstream.status,
          statusText: upstream.statusText,
          headers: responseHeaders,
        });
      }
      responseHeaders.set('content-length', String(raw.length));
      return new Response(raw, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers: responseHeaders,
      });
    } catch {
      return new Response(null, { status: 502 });
    }
  }

  if (isEventStream && upstream.body) {
    const reader = upstream.body.getReader();
    const safeStream = new ReadableStream({
      async pull(controller) {
        try {
          const { done, value } = await reader.read();
          if (done) {
            controller.close();
            return;
          }
          controller.enqueue(value);
        } catch {
          try {
            controller.close();
          } catch {}
        }
      },
      cancel() {
        reader.cancel().catch(() => {});
      },
    });
    return new Response(safeStream, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  }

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
  const isHttps = isHttpsRequest(request);
  const csp = buildContentSecurityPolicy(nonce, isDev, isHttps);

  request.headers.set(NONCE_HEADER, nonce);
  const response = await startHandler(request);

  response.headers.set('Content-Security-Policy', csp);
  if (!isDev || isHttps) {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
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
