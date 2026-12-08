import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const VERSION = 'v1';
const DEV_FALLBACK_SECRET = 'myscreener-development-fallback-encryption-key';
const KEY_SALT = 'myscreener-secrets-v1';

function deriveKey(secret: string): Buffer {
  const hex = secret.replace(/^0x/, '');
  if (/^[0-9a-fA-F]{64}$/.test(hex)) return Buffer.from(hex, 'hex');
  return crypto.scryptSync(secret, KEY_SALT, 32);
}

export class CryptoService {
  private static instance: CryptoService;
  private readonly keys: Buffer[];

  private constructor() {
    const current = (process.env.ENCRYPTION_KEY || '').trim();
    const previous = (process.env.ENCRYPTION_KEY_PREVIOUS || '').trim();
    const isProduction = process.env.NODE_ENV === 'production';

    if (!current) {
      if (isProduction) {
        throw new Error('[Crypto] ENCRYPTION_KEY is required in production. Generate one with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"');
      }
      console.warn('[Crypto] ENCRYPTION_KEY is not set — using an insecure development fallback key.');
      this.keys = [crypto.scryptSync(DEV_FALLBACK_SECRET, KEY_SALT, 32)];
      return;
    }

    this.keys = [deriveKey(current)];
    if (previous) {
      this.keys.push(deriveKey(previous));
      console.warn('[Crypto] ENCRYPTION_KEY_PREVIOUS is set — legacy secrets decrypt with the old key. Call rotate() to re-encrypt them.');
    }
  }

  public static getInstance(): CryptoService {
    if (!CryptoService.instance) {
      CryptoService.instance = new CryptoService();
    }
    return CryptoService.instance;
  }

  public encrypt(plaintext: string): string {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(ALGORITHM, this.keys[0], iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return [
      VERSION,
      iv.toString('base64'),
      authTag.toString('base64'),
      encrypted.toString('base64')
    ].join(':');
  }

  private decryptWith(payload: string): { plaintext: string; keyIndex: number } {
    const parts = payload.split(':');
    if (parts.length !== 4 || parts[0] !== VERSION) {
      throw new Error('[Crypto] Unsupported ciphertext format');
    }
    const [, ivB64, authTagB64, dataB64] = parts;
    const iv = Buffer.from(ivB64, 'base64');
    const authTag = Buffer.from(authTagB64, 'base64');
    const data = Buffer.from(dataB64, 'base64');

    let lastError: unknown = null;
    for (let i = 0; i < this.keys.length; i++) {
      try {
        const decipher = crypto.createDecipheriv(ALGORITHM, this.keys[i], iv);
        decipher.setAuthTag(authTag);
        const plaintext = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
        return { plaintext, keyIndex: i };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError instanceof Error ? lastError : new Error('[Crypto] Decryption failed');
  }

  public decrypt(payload: string): string {
    return this.decryptWith(payload).plaintext;
  }

  public needsReencryption(payload: string): boolean {
    try {
      return this.decryptWith(payload).keyIndex !== 0;
    } catch {
      return true;
    }
  }

  public rotate(payload: string): string {
    return this.encrypt(this.decrypt(payload));
  }

  public mask(secret: string): string {
    if (!secret) return '';
    if (secret.length <= 8) return '••••';
    return `${secret.slice(0, 4)}••••${secret.slice(-4)}`;
  }
}
