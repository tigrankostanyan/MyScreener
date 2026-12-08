import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

let loaded = false;

export function loadEnv(): void {
  if (loaded) return;
  loaded = true;

  const cwd = process.cwd();
  const candidates = [
    path.join(cwd, '.env'),
    path.join(cwd, 'apps', 'server', '.env'),
    path.resolve(cwd, '..', '.env'),
  ];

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
  } else {
    console.warn('[ENV] No .env file found in:', candidates.join(' or '));
  }
}

loadEnv();
