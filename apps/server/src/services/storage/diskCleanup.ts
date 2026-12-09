import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const currentDir =
  typeof __dirname !== 'undefined'
    ? __dirname
    : path.dirname(fileURLToPath(import.meta.url));

// Resolve to apps/server/public regardless of current working directory or bundle output.
export const PUBLIC_DIR =
  path.basename(currentDir) === 'storage'
    ? path.resolve(currentDir, '..', '..', '..', 'public')
    : path.resolve(currentDir, 'public');

export async function unlinkContained(targetPath: string): Promise<void> {
  const full = path.resolve(targetPath);
  if (!full.startsWith(`${PUBLIC_DIR}${path.sep}`)) {
    return;
  }
  await fs.promises.unlink(full).catch((err: NodeJS.ErrnoException) => {
    if (err && err.code !== 'ENOENT') throw err;
  });
}

function sanitizeSegment(value: unknown, pattern: RegExp): string {
  return String(value || '').replace(pattern, '');
}

export interface StoredFileCleanupInput {
  tableName?: string;
  table_name?: string;
  name?: string;
  ext?: string;
  type?: string;
  nameUsed?: string;
  name_used?: string;
}

export async function deleteStoredFile(fileData: StoredFileCleanupInput | null | undefined): Promise<boolean> {
  if (!fileData || !fileData.name || !fileData.ext) {
    return false;
  }
  const safeName = sanitizeSegment(fileData.name, /[^a-zA-Z0-9_-]/g);
  const rawExt = sanitizeSegment(fileData.ext, /[^a-zA-Z0-9.]/g);
  if (!safeName || !rawExt) return false;
  const safeExt = rawExt.startsWith('.') ? rawExt : `.${rawExt}`;
  const fileName = `${safeName}${safeExt}`;
  const safeTable = sanitizeSegment(fileData.tableName || fileData.table_name, /[^a-zA-Z0-9_-]/g);

  if (fileData.type && String(fileData.type).startsWith('image')) {
    if (!safeTable) return false;
    const baseDir = path.join(PUBLIC_DIR, 'images', safeTable);
    const targets = [
      path.join(baseDir, 'large', fileName),
      path.join(baseDir, 'small', fileName),
      path.join(baseDir, fileName),
    ];
    await Promise.all(targets.map(unlinkContained));
    return true;
  }

  const fileDir = path.join(PUBLIC_DIR, 'files');
  await unlinkContained(path.join(fileDir, fileName));
  return true;
}
