import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const currentDir =
  typeof __dirname !== 'undefined'
    ? __dirname
    : path.dirname(fileURLToPath(import.meta.url));

let loaded = false;

export function loadEnv(): void {
  if (loaded) return;
  loaded = true;

  const cwd = process.cwd();
  const baseDirs = [cwd];
  if (!baseDirs.includes(currentDir)) {
    baseDirs.push(currentDir);
  }
  const candidates = Array.from(
    new Set(
      baseDirs.flatMap((dir) => [
        path.join(dir, '.env'),
        path.join(dir, 'apps', 'server', '.env'),
        path.resolve(dir, '..', '.env'),
      ]),
    ),
  );

  const loadedFrom: string[] = [];
  for (const candidate of candidates) {
    if (loadedFrom.includes(candidate) || !fs.existsSync(candidate)) {
      continue;
    }
    const result = dotenv.config({ path: candidate });
    if (!result.error) {
      loadedFrom.push(candidate);
    }
  }

  if (loadedFrom.length > 0) {
    if (!process.env.GOOGLE_CLIENT_ID) {
      console.warn('[ENV] GOOGLE_CLIENT_ID is NOT set — Google login will be disabled.');
    }
  } else if (!process.env.DB_NAME) {
    console.warn('[ENV] No .env file found in:', candidates.join(' or '));
  }
}

loadEnv();
