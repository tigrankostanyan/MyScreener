import fs from 'fs';
import os from 'os';
import path from 'path';
import type { Request, Response, NextFunction, RequestHandler } from 'express';
import fileUpload from 'express-fileupload';

const MB = 1024 * 1024;
const TEMP_DIR = path.join(os.tmpdir(), 'myscreener-uploads');

if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true, mode: 0o700 });
}

function limitHandler(_req: Request, res: Response): void {
  if (!res.headersSent) {
    res.status(413).json({
      error: 'FILE_TOO_LARGE',
      message: 'Uploaded file exceeds the maximum allowed size.',
    });
  }
}

function cleanupTempFiles(req: Request, res: Response, next: NextFunction): void {
  const cleanup = () => {
    const filesObj = (req as any).files;
    const files = filesObj ? Object.values(filesObj).flat() : [];
    for (const f of files as any[]) {
      if (f && f.tempFilePath) {
        fs.promises.unlink(f.tempFilePath).catch(() => {});
      }
    }
  };
  res.once('finish', cleanup);
  res.once('close', cleanup);
  next();
}

export function buildUpload({ maxFileMb = 10, maxFiles = 3 }: { maxFileMb?: number; maxFiles?: number } = {}): RequestHandler[] {
  const parser = fileUpload({
    limits: {
      fileSize: maxFileMb * MB,
      files: maxFiles,
      fields: 40,
      fieldSize: 256 * 1024,
      parts: 50,
    },
    abortOnLimit: true,
    limitHandler,
    parseNested: false,
    safeFileNames: true,
    preserveExtension: true,
    useTempFiles: false,
    tempFileDir: TEMP_DIR,
    createParentPath: false,
  });

  return [cleanupTempFiles, parser];
}

export const adminImageUpload = buildUpload({ maxFileMb: 10, maxFiles: 3 });
