import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';
import type { UploadedFile } from 'express-fileupload';
import { AppError } from '../../utils/appError.js';
import { PUBLIC_DIR, unlinkContained } from './diskCleanup.js';

export const ALLOWED_TABLES = ['site_settings', 'hero_settings', 'page_sections', 'users', 'media'] as const;
export type AllowedStorageTable = (typeof ALLOWED_TABLES)[number];

const TABLE_NAME_ALIASES: Record<string, AllowedStorageTable> = {
  SiteSetting: 'site_settings',
  HeroSetting: 'hero_settings',
  PageSection: 'page_sections',
  User: 'users',
  Media: 'media',
};

const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.pdf'];

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
  'application/pdf': '.pdf',
};

interface UploadRule {
  count: number;
  types: string[];
  dimensions?: {
    large?: [number, number];
    small?: [number, number];
  };
}

const TABLE_UPLOAD_RULES: Record<AllowedStorageTable, Record<string, UploadRule>> = {
  site_settings: {
    logo_img: {
      count: 1,
      types: ['jpeg', 'png', 'gif', 'webp', 'svg'],
      dimensions: { large: [800, 320] },
    },
    favicon_img: {
      count: 1,
      types: ['png', 'webp', 'jpeg'],
      dimensions: { large: [256, 256] },
    },
  },
  hero_settings: {
    hero_img: {
      count: 1,
      types: ['jpeg', 'png', 'gif', 'webp'],
      dimensions: { large: [1920, 1080] },
    },
  },
  page_sections: {
    section_img: {
      count: 5,
      types: ['jpeg', 'png', 'gif', 'webp'],
      dimensions: { large: [1440, 900] },
    },
  },
  users: {
    avatar_img: {
      count: 1,
      types: ['jpeg', 'png', 'gif', 'webp'],
      dimensions: { large: [512, 512] },
    },
  },
  media: {
    media_img: {
      count: 50,
      types: ['jpeg', 'png', 'gif', 'webp'],
      dimensions: { large: [1920, 1080] },
    },
  },
};

const MEDIA_LIMITS: Record<string, { name: string; types: string[]; size: number }> = {
  image: {
    name: 'image',
    types: ['jpeg', 'png', 'gif', 'webp', 'svg'],
    size: 15 * 1024 * 1024, // 15MB
  },
};

export interface StorageModelContext {
  id: string | number;
  tableName?: string;
  constructor?: { name?: string };
  files?: Array<{ nameUsed?: string; name_used?: string; destroy: (opts?: any) => Promise<any> }>;
}

export interface StorageTableRecord {
  tableName: AllowedStorageTable;
  rowId: string;
  nameOriginal: string;
  nameUsed: string;
  name: string;
  ext: string;
  type: string;
  colName: string | null;
  title: string | null;
  sizes: Record<string, any>;
  url: string;
}

export interface FileStorageResult {
  status: 'success' | 'error';
  table?: StorageTableRecord;
  message?: Record<string, string>;
}

export class FileStorage {
  private model: StorageModelContext;
  private file: UploadedFile & { metadata?: { format?: string; width?: number; height?: number } };
  private options: { col_name?: string; title?: string };
  public status: 'success' | 'error' = 'error';
  public message: Record<string, string> = {};
  public table!: StorageTableRecord;

  constructor(
    model: StorageModelContext,
    file: UploadedFile,
    options: { col_name?: string; title?: string } = {},
  ) {
    this.model = model;
    this.file = file;
    this.options = options;
    this._setTableData();
  }

  public async add(nameUsed: string): Promise<FileStorageResult> {
    this.table.nameUsed = nameUsed;
    const allowed = await this._checkAllowed();
    if (allowed.status === 'error') {
      this.message = allowed.messages || { file: 'Upload validation failed.' };
      return this._result();
    }

    if (allowed.media?.name === 'image') {
      if (this.table.ext === 'svg') {
        const saved = await this._saveSvg();
        if (!saved) return this._result();
        this.table.url = `/api/images/${this.table.tableName}/large/${this.table.name}.svg`;
      } else {
        const dims = allowed.limits?.dimensions;
        if (dims) {
          for (const size of ['large', 'small'] as const) {
            if (!dims[size]) continue;
            const saved = await this._saveImage(dims, size);
            if (!saved) return this._result();
          }
          const primarySize = dims.large ? 'large' : 'small';
          this.table.url = `/api/images/${this.table.tableName}/${primarySize}/${this.table.name}.${this.table.ext}`;
        } else {
          const saved = await this._saveImage(undefined, undefined, true);
          if (!saved) return this._result();
          this.table.url = `/api/images/${this.table.tableName}/${this.table.name}.${this.table.ext}`;
        }
      }
    } else {
      const saved = await this._saveFile();
      if (!saved) return this._result();
      this.table.url = `/files/${this.table.name}${this.table.ext}`;
    }

    this.status = 'success';
    return this._result();
  }

  public async replace(nameUsed: string): Promise<FileStorageResult> {
    if (Array.isArray(this.model.files)) {
      const existing = this.model.files.find(
        (f) => (f.nameUsed || f.name_used) === nameUsed,
      );
      if (existing) {
        await existing.destroy();
        const idx = this.model.files.indexOf(existing);
        if (idx !== -1) this.model.files.splice(idx, 1);
      }
    }
    return this.add(nameUsed);
  }

  private _setTableData(): void {
    const modelName = this.model.tableName || this.model.constructor?.name || '';
    const resolvedTable = (TABLE_NAME_ALIASES[modelName] || modelName) as AllowedStorageTable;
    if (!ALLOWED_TABLES.includes(resolvedTable)) {
      throw new AppError(`Invalid storage table name: ${modelName}`, 400, 'INVALID_STORAGE_TABLE');
    }

    const lastDot = this.file.name.lastIndexOf('.');
    const rawExt = lastDot >= 0 ? this.file.name.slice(lastDot).toLowerCase() : '';
    const ext = ALLOWED_EXTENSIONS.includes(rawExt)
      ? rawExt
      : MIME_TO_EXT[this.file.mimetype] || '.bin';

    this.table = {
      tableName: resolvedTable,
      rowId: String(this.model.id),
      nameOriginal: this.file.name,
      nameUsed: '',
      name: crypto.randomBytes(24).toString('hex'),
      ext,
      type: this.file.mimetype,
      colName: this.options.col_name || null,
      title: this.options.title || null,
      sizes: { original: this.file.size },
      url: '',
    };
  }

  private async _checkAllowed(): Promise<{
    status: 'success' | 'error';
    messages?: Record<string, string>;
    limits?: UploadRule & { name: string };
    media?: { name: string; types: string[]; size: number };
  }> {
    const messages: Record<string, string> = {};
    const [mediaName, subType] = String(this.file.mimetype || '').split('/');
    const size = this.file.size;
    const existingFiles = this.model.files || [];
    const count = existingFiles.filter(
      (f) => (f.nameUsed || f.name_used) === this.table.nameUsed,
    ).length;

    const tableRules = TABLE_UPLOAD_RULES[this.table.tableName];
    const rule = tableRules?.[this.table.nameUsed];
    const media = MEDIA_LIMITS[mediaName];

    if (!media) {
      messages.media = `Media type "${this.file.mimetype}" is not allowed.`;
    } else if (media.size < size) {
      messages.size = `File size (${size} bytes) exceeds maximum limit (${media.size} bytes).`;
    }

    if (!tableRules) {
      messages.table = `Storage table "${this.table.tableName}" is not configured.`;
    } else if (!rule) {
      messages.name = `Field "${this.table.nameUsed}" is not configured for "${this.table.tableName}".`;
    } else {
      if (rule.count <= count) {
        messages.count = `File count limit for "${this.table.nameUsed}" is ${rule.count}.`;
      }

      if (mediaName !== 'image') {
        if (!rule.types.includes(subType)) {
          messages.type = `File type "${subType}" is not allowed. Allowed: ${rule.types.join(', ')}.`;
        }
      } else if (this.file.mimetype === 'image/svg+xml' || this.table.ext === '.svg') {
        this.table.ext = 'svg';
        this.table.sizes = {};
        if (!rule.types.includes('svg')) {
          messages.format = `SVG format is not allowed for "${this.table.nameUsed}".`;
        }
      } else {
        await this._setMetadata();
        const fmt = this.file.metadata?.format || '';
        this.table.ext = fmt;
        this.table.sizes = {};
        if (!rule.types.includes(fmt)) {
          messages.format = `Image format "${fmt}" is not allowed. Allowed: ${rule.types.join(', ')}.`;
        }
      }
    }

    if (Object.keys(messages).length > 0) {
      return { status: 'error', messages };
    }

    return {
      status: 'success',
      limits: { ...rule!, name: this.table.nameUsed },
      media,
    };
  }

  private async _setMetadata(): Promise<void> {
    try {
      const { format, width, height } = await sharp(this.file.data).metadata();
      this.file.metadata = { format, width, height };
    } catch {
      throw new AppError('Invalid or corrupted image file.', 400, 'INVALID_IMAGE');
    }
  }

  private async _saveSvg(): Promise<boolean> {
    const raw = this.file.data.toString('utf8');
    if (!/<svg[\s>]/i.test(raw)) {
      this.message.file = 'Invalid SVG file.';
      return false;
    }
    const sanitized = raw
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript:/gi, '');

    const dirPath = path.join(PUBLIC_DIR, 'images', this.table.tableName, 'large');
    const fullPath = path.join(dirPath, `${this.table.name}.svg`);
    await fs.promises.mkdir(dirPath, { recursive: true });
    try {
      const buf = Buffer.from(sanitized, 'utf8');
      await fs.promises.writeFile(fullPath, buf);
      this.table.sizes = { large: { size: buf.length } };
      return true;
    } catch (err: any) {
      await unlinkContained(fullPath).catch(() => {});
      console.error('[FileStorage] SVG save failed:', err?.message || err);
      this.message.file = 'Failed to save SVG to disk.';
      return false;
    }
  }

  private async _saveImage(
    dimensions?: { large?: [number, number]; small?: [number, number] },
    size?: 'large' | 'small',
    keepOriginal = false,
  ): Promise<boolean> {
    let image = sharp(this.file.data);
    const targetFormat = (['jpeg', 'png', 'webp'].includes(this.table.ext)
      ? this.table.ext
      : 'webp') as 'jpeg' | 'png' | 'webp';
    const quality = targetFormat === 'png' ? 90 : 84;
    const pathSize = size ? path.join(size) : '';
    const dirPath = path.join(PUBLIC_DIR, 'images', this.table.tableName, pathSize);

    this.table.ext = targetFormat;
    const fileName = `${this.table.name}.${this.table.ext}`;
    const fullPath = path.join(dirPath, fileName);

    await fs.promises.mkdir(dirPath, { recursive: true });

    if (dimensions && size && dimensions[size]) {
      const [maxW, maxH] = dimensions[size]!;
      image = image.resize(maxW, maxH, { fit: 'inside', withoutEnlargement: true });
    } else if (!keepOriginal) {
      image = image.resize(1200, 1200, { fit: 'inside', withoutEnlargement: true });
    }

    try {
      const output = await image.toFormat(targetFormat, { quality }).toFile(fullPath);
      const stats = { size: output.size, width: output.width, height: output.height };
      if (dimensions && size) {
        this.table.sizes[size] = stats;
      } else {
        this.table.sizes = stats;
      }
      return true;
    } catch (err: any) {
      await unlinkContained(fullPath).catch(() => {});
      console.error('[FileStorage] Image save failed:', err?.message || err);
      this.message.file = 'Failed to save image to disk.';
      return false;
    }
  }

  private async _saveFile(): Promise<boolean> {
    const dirPath = path.join(PUBLIC_DIR, 'files');
    const fileName = `${this.table.name}${this.table.ext}`;
    await fs.promises.mkdir(dirPath, { recursive: true });
    try {
      await this.file.mv(path.join(dirPath, fileName));
      return true;
    } catch (err: any) {
      console.error('[FileStorage] File save failed:', err?.message || err);
      this.message.file = 'Failed to save file to disk.';
      return false;
    }
  }

  private _result(): FileStorageResult {
    if (this.status === 'error') {
      return { status: 'error', message: this.message };
    }
    return { status: 'success', table: this.table };
  }
}

export function throwIfUploadFailed(result: FileStorageResult, fallback = 'Image upload failed'): void {
  if (!result || result.status === 'success') return;
  const msg = result.message ? Object.values(result.message).join(' ') : fallback;
  throw new AppError(msg || fallback, 400, 'UPLOAD_FAILED');
}

export default FileStorage;
