import { rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const targets = [
  'apps/server/dist',
  'apps/server/tsconfig.tsbuildinfo',
  'apps/web/dist',
  'apps/web/.tanstack',
  'apps/web/tsconfig.tsbuildinfo',
];

for (const target of targets) {
  try {
    await rm(path.join(root, target), { recursive: true, force: true });
    console.log(`[clean] removed ${target}`);
  } catch (err) {
    console.warn(`[clean] skipped ${target}: ${err instanceof Error ? err.message : err}`);
  }
}
