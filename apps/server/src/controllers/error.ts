import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { ErrorTracker } from '../services/observability/ErrorTracker.js';

export function globalErrorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    return next(err);
  }

  const requestId = req.requestId || 'req_unknown';
  const safeError: any =
    err instanceof Error ? err : new Error(String(err ?? 'An unexpected internal error occurred'));
  let statusCode = Number(safeError.statusCode || safeError.status || 500);
  if (!Number.isInteger(statusCode) || statusCode < 400 || statusCode > 599) {
    statusCode = 500;
  }

  let errorCode = safeError.code || 'INTERNAL_SERVER_ERROR';
  let message = safeError.message || 'An unexpected internal error occurred';
  let details = safeError.details || undefined;

  if (err instanceof ZodError) {
    statusCode = 400;
    errorCode = 'VALIDATION_ERROR';
    details = err.issues.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
    message = 'Validation failed: ' + details.map((d: any) => `${d.field}: ${d.message}`).join(', ');
  } else if (err?.name === 'UnauthorizedError') {
    statusCode = 401;
    errorCode = 'UNAUTHORIZED';
  } else if (err?.name === 'SequelizeUniqueConstraintError') {
    statusCode = 400;
    errorCode = 'UNIQUE_CONSTRAINT';
    const field = err.errors?.[0]?.path || 'field';
    message = `${field} already exists. Please use a different value.`;
  } else if (err?.name === 'SequelizeValidationError') {
    statusCode = 400;
    errorCode = 'VALIDATION_ERROR';
    message = err.errors?.map((e: any) => e.message).join('. ') || err.message;
  }

  if (statusCode >= 500) {
    console.error(`[Error] [${requestId}] [${statusCode}] ${errorCode}: ${safeError.message}`, {
      url: req.originalUrl,
      method: req.method,
      user: req.user?.id,
      stack: process.env.NODE_ENV !== 'production' ? safeError.stack : undefined,
    });
  }

  if (statusCode >= 500 || err instanceof ZodError) {
    ErrorTracker.getInstance().capture(safeError, {
      code: errorCode,
      requestId,
      route: req.originalUrl,
      method: req.method,
      userId: req.user?.id,
    });
  }

  res.status(statusCode).json({
    error: errorCode,
    message,
    statusCode,
    details,
    requestId,
  });
}

export default globalErrorHandler;
