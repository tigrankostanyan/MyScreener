import path from 'node:path';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import react from '@vitejs/plugin-react';
import { nitro } from 'nitro/vite';
import { defineConfig, loadEnv } from 'vite';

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
    '/api': { target: apiTarget, changeOrigin: false, ws: true },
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
