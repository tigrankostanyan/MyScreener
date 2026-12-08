import crypto from 'crypto';
import { MetricsService } from './MetricsService.js';

export interface TrackedError {
  id: string;
  timestamp: number;
  code: string;
  message: string;
  stack?: string;
  requestId?: string;
  route?: string;
  method?: string;
  userId?: string;
}

export interface CaptureContext {
  code?: string;
  requestId?: string;
  route?: string;
  method?: string;
  userId?: string;
}

export const MAX_RECENT_ERRORS = 100;

export class ErrorTracker {
  private static instance: ErrorTracker;

  private recent: TrackedError[] = [];
  private metrics: MetricsService = MetricsService.getInstance();

  private constructor() {}

  public static getInstance(): ErrorTracker {
    if (!ErrorTracker.instance) {
      ErrorTracker.instance = new ErrorTracker();
    }
    return ErrorTracker.instance;
  }

  public capture(err: unknown, context: CaptureContext = {}): TrackedError {
    const e = err instanceof Error ? err : new Error(String(err ?? 'Unknown error'));
    const code = context.code ?? (e as any).code ?? e.name ?? 'UNKNOWN';

    this.metrics.inc('errors_total', { code });

    const entry: TrackedError = {
      id: `err_${crypto.randomBytes(6).toString('hex')}`,
      timestamp: Date.now(),
      code,
      message: e.message,
      stack: e.stack,
      requestId: context.requestId,
      route: context.route,
      method: context.method,
      userId: context.userId,
    };

    this.recent.unshift(entry);
    if (this.recent.length > MAX_RECENT_ERRORS) {
      this.recent.length = MAX_RECENT_ERRORS;
    }

    return entry;
  }

  public getRecent(limit = 50): TrackedError[] {
    return this.recent.slice(0, limit);
  }

  public clear(): void {
    this.recent = [];
  }
}
