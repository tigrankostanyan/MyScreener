import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const envDir = typeof __dirname !== 'undefined'
  ? __dirname
  : path.dirname(fileURLToPath(import.meta.url));

const candidates = [
  path.join(envDir, '../.env'),
  path.join(process.cwd(), '.env'),
  path.join(envDir, '../../../.env'),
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
  console.log('[ENV] Loaded .env from:', loadedFrom.join(', '));
  if (!process.env.GOOGLE_CLIENT_ID) {
    console.warn('[ENV] GOOGLE_CLIENT_ID is NOT set — Google login will be disabled.');
  }
} else {
  console.warn('[ENV] No .env file found in:', candidates.join(' or '));
}
