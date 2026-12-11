import path from 'node:path';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import react from '@vitejs/plugin-react';
import { nitro } from 'nitro/vite';
import { defineConfig, loadEnv, type Plugin } from 'vite';

function createSecurityHeadersPlugin(isDev: boolean): Plugin {
  const buildFallbackCsp = (isHttps: boolean) =>
    [
      "default-src 'self'",
      isDev
        ? "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.google.com https://www.google.com"
        : "script-src 'self' 'unsafe-inline' https://accounts.google.com https://www.google.com",
      "style-src 'self' 'unsafe-inline' https://accounts.google.com https://fonts.googleapis.com",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data: https://fonts.gstatic.com",
      `connect-src 'self' https://accounts.google.com https://www.googleapis.com${isDev ? ' ws: wss: http://localhost:* http://127.0.0.1:*' : ''}`,
      "frame-src 'self' https://accounts.google.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      !isDev || isHttps ? 'upgrade-insecure-requests' : '',
    ]
      .filter(Boolean)
      .join('; ');

  const attachHeaders = (req: any, res: any, next: () => void) => {
    const urlPath = (req.url || '/').split('?')[0];
    if (urlPath === '/api' || urlPath.startsWith('/api/') || urlPath === '/images' || urlPath.startsWith('/images/')) {
      return next();
    }
    const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0]?.trim().toLowerCase();
    const cfVisitor = String(req.headers['cf-visitor'] || '');
    const isHttps = forwardedProto === 'https' || cfVisitor.includes('"https"');

    const origWriteHead = res.writeHead.bind(res);
    res.writeHead = (statusCode: number, ...args: any[]) => {
      if (!res.getHeader('Content-Security-Policy')) {
        res.setHeader('Content-Security-Policy', buildFallbackCsp(isHttps));
      }
      if ((!isDev || isHttps) && !res.getHeader('Strict-Transport-Security')) {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      }
      if (!res.getHeader('X-Content-Type-Options')) {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      }
      if (!res.getHeader('X-Frame-Options')) {
        res.setHeader('X-Frame-Options', 'DENY');
      }
      if (!res.getHeader('Referrer-Policy')) {
        res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
      }
      return origWriteHead(statusCode, ...args);
    };
    next();
  };

  return {
    name: 'myscreener-security-headers',
    configureServer(server) {
      server.middlewares.use(attachHeaders);
    },
    configurePreviewServer(server) {
      server.middlewares.use(attachHeaders);
    },
  };
}

export default defineConfig(({ mode }) => {
  const repoRoot = path.resolve(import.meta.dirname, '..', '..');
  const rootEnv = loadEnv(mode, repoRoot, '');
  const serverEnv = loadEnv(mode, path.join(repoRoot, 'apps', 'server'), '');
  const apiPort = process.env.PORT ?? serverEnv.PORT ?? rootEnv.PORT ?? '3002';
  const apiTarget = process.env.API_PROXY_TARGET ?? rootEnv.API_PROXY_TARGET ?? `http://localhost:${apiPort}`;
  process.env.API_PROXY_TARGET = apiTarget;
  const webPort = Number(process.env.WEB_PORT ?? rootEnv.WEB_PORT ?? 3001);

  // The browser always talks to `/api/*` on the web origin; the dev and preview
  // servers forward those calls to the standalone backend (apps/server).
  const proxy = {
    '/api': {
      target: apiTarget,
      changeOrigin: false,
      ws: true,
      timeout: 0,
      proxyTimeout: 0,
      configure: (proxyServer: any) => {
        proxyServer.on('error', (_err: any, _req: any, res: any) => {
          if (res && !res.headersSent && typeof res.writeHead === 'function') {
            res.writeHead(502, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'UPSTREAM_UNAVAILABLE' }));
          }
        });
      },
    },
    '/images': { target: apiTarget, changeOrigin: false },
  };

  return {
    root: import.meta.dirname,
    server: {
      host: '0.0.0.0',
      port: webPort,
      allowedHosts: ['.trycloudflare.com'],
      proxy,
    },
    preview: {
      host: '0.0.0.0',
      port: webPort,
      allowedHosts: ['.trycloudflare.com'],
      proxy,
    },
    plugins: [
      createSecurityHeadersPlugin(mode !== 'production'),
      tanstackStart({
        srcDirectory: 'src',
        router: {
          routesDirectory: 'routes',
          generatedRouteTree: 'routeTree.gen.ts',
        },
        prerender: {
          enabled: true,
          autoStaticPathsDiscovery: true,
          autoSubfolderIndex: true,
          crawlLinks: false,
        },
      }),
      nitro(),
      react(),
    ],
    resolve: {
      tsconfigPaths: true,
    },
  };
});
