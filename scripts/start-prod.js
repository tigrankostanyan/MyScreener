import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const isWindows = process.platform === 'win32';

function readPortFromServerEnv() {
  const envFile = path.join(root, 'apps', 'server', '.env');
  if (!existsSync(envFile)) return undefined;
  const match = readFileSync(envFile, 'utf8').match(/^PORT\s*=\s*(\d+)/m);
  return match?.[1];
}

const API_PORT = process.env.PORT || readPortFromServerEnv() || '3002';
const WEB_PORT = process.env.WEB_PORT || '3001';

function fail(message) {
  console.error(`\n[start] ${message}\n`);
  process.exit(1);
}

const apiBundle = path.join(root, 'apps', 'server', 'dist', 'server.cjs');
if (!existsSync(apiBundle)) fail('API bundle not found. Run "npm run build" first.');

const webBuild = path.join(root, 'apps', 'web', 'dist');
if (!existsSync(webBuild)) fail('Web build not found. Run "npm run build" first.');

const viteBin = [
  path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'),
  path.join(root, 'apps', 'web', 'node_modules', 'vite', 'bin', 'vite.js'),
].find((p) => existsSync(p));
if (!viteBin) fail('Vite is not installed. Run "npm install" first.');

const env = { ...process.env, NODE_ENV: 'production', PORT: API_PORT, WEB_PORT };

const processes = [
  {
    name: 'api',
    child: spawn(process.execPath, [apiBundle], {
      cwd: path.join(root, 'apps', 'server'),
      env,
      stdio: 'inherit',
      shell: false,
    }),
  },
  {
    name: 'web',
    child: spawn(process.execPath, [viteBin, 'preview', '--port', WEB_PORT, '--host', '0.0.0.0'], {
      cwd: path.join(root, 'apps', 'web'),
      env: { ...env, API_PROXY_TARGET: process.env.API_PROXY_TARGET || `http://localhost:${API_PORT}` },
      stdio: 'inherit',
      shell: false,
    }),
  },
];

let closing = false;
function shutdown(code = 0) {
  if (closing) return;
  closing = true;
  for (const { child } of processes) {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill(isWindows ? undefined : 'SIGTERM');
    }
  }
  setTimeout(() => process.exit(code), 300);
}

for (const { name, child } of processes) {
  child.on('exit', (code) => {
    console.log(`\n[start] ${name} exited with code ${code}`);
    shutdown(code ?? 0);
  });
  child.on('error', (err) => {
    console.error(`[start] failed to start ${name}: ${err.message}`);
    shutdown(1);
  });
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
