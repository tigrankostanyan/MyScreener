import { LoginAttempt } from '../../models/LoginAttempt.js';
import { logSecurityEvent, redactIp } from '../../security/securityLogger.js';

export class LockoutService {
  private static instance: LockoutService;
  private attempts: Map<string, { count: number; lastAttempt: number }> = new Map();
  private readonly MAX_ATTEMPTS = 5;
  private readonly LOCKOUT_DURATION_MS = 15 * 60 * 1000;

  private constructor() {}

  public static getInstance(): LockoutService {
    if (!LockoutService.instance) {
      LockoutService.instance = new LockoutService();
    }
    return LockoutService.instance;
  }

  public async isLocked(email: string): Promise<boolean> {
    const record = this.attempts.get(email);
    if (!record) return false;
    if (record.count >= this.MAX_ATTEMPTS) {
      const elapsed = Date.now() - record.lastAttempt;
      if (elapsed < this.LOCKOUT_DURATION_MS) {
        return true;
      }
      this.attempts.delete(email);
      return false;
    }
    return false;
  }

  public async recordFailedAttempt(email: string, ipAddress = 'unknown'): Promise<void> {
    const now = Date.now();
    const record = this.attempts.get(email);
    if (record) {
      record.count += 1;
      record.lastAttempt = now;
    } else {
      this.attempts.set(email, { count: 1, lastAttempt: now });
    }

    const attempts = this.attempts.get(email)?.count ?? 1;
    void LoginAttempt.create({
      identifier: email.toLowerCase().slice(0, 255),
      ipAddress: redactIp(ipAddress) || 'unknown',
      success: false,
      attemptedAt: now,
    }).catch(() => {});

    if (attempts >= this.MAX_ATTEMPTS) {
      logSecurityEvent({
        event: 'ACCOUNT_LOCKED',
        level: 'warn',
        ip: ipAddress,
        details: { attempts },
      });
    }
  }

  public async resetAttempts(email: string, ipAddress?: string): Promise<void> {
    this.attempts.delete(email);
    if (ipAddress) {
      void LoginAttempt.create({
        identifier: email.toLowerCase().slice(0, 255),
        ipAddress: redactIp(ipAddress) || 'unknown',
        success: true,
        attemptedAt: Date.now(),
      }).catch(() => {});
    }
  }

  public async getRemainingAttempts(email: string): Promise<number> {
    const record = this.attempts.get(email);
    if (!record) return this.MAX_ATTEMPTS;
    return Math.max(0, this.MAX_ATTEMPTS - record.count);
  }
}
