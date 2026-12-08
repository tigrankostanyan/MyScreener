import { corsMiddleware, createCorsMiddleware } from './cors.js';
import { helmetMiddleware } from './helmet.js';
import { trustProxy } from './trustProxy.js';
import { wafGuard } from './waf.js';
import { sanitizeInputs, hppMiddleware } from './sanitize.js';
import { computeDeviceHash, computeFingerprintHash } from './fingerprint.js';
import { validateWebhookDestination } from './ssrfValidator.js';
import { logSecurityEvent } from './securityLogger.js';

export {
  corsMiddleware as cors,
  createCorsMiddleware,
  helmetMiddleware as helmet,
  trustProxy,
  wafGuard,
  sanitizeInputs,
  hppMiddleware as hpp,
  computeDeviceHash,
  computeFingerprintHash,
  validateWebhookDestination,
  logSecurityEvent,
};

export default {
  cors: corsMiddleware,
  createCorsMiddleware,
  helmet: helmetMiddleware,
  trustProxy,
  wafGuard,
  sanitizeInputs,
  hpp: hppMiddleware,
  computeDeviceHash,
  computeFingerprintHash,
  validateWebhookDestination,
  logSecurityEvent,
};
