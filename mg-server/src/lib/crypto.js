'use strict';
const crypto = require('crypto');

// Store only this hash, never the raw session token.
function sha256(input) {
  if (typeof input !== 'string' || input.length === 0) {
    throw new TypeError('sha256: input must be a non-empty string');
  }
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

// Primary session id: 512 bits, kept in an httpOnly cookie.
function generateSessionToken() {
  return crypto.randomBytes(64).toString('hex');
}

// Secondary session secret stored in a separate cookie for fingerprint binding.
function generateSessionSig() {
  return crypto.randomBytes(32).toString('hex');
}

// Legacy IP-based fingerprint for existing sessions.
function buildLegacyFingerprint(ip, userAgent, sessionSig) {
  const normalizedIp  = (ip  || '').trim();
  const normalizedUA  = (userAgent  || '').trim().substring(0, 512);
  const normalizedSig = (sessionSig || '').trim();
  return crypto
    .createHash('sha256')
    .update(normalizedIp + '|' + normalizedUA + '|' + normalizedSig, 'utf8')
    .digest('hex');
}

// UA + sig fingerprint (IP excluded to avoid proxy/network logouts).
function buildFingerprint(_ip, userAgent, sessionSig) {
  const normalizedUA  = (userAgent  || '').trim().substring(0, 512);
  const normalizedSig = (sessionSig || '').trim();
  return crypto
    .createHash('sha256')
    .update(normalizedUA + '|' + normalizedSig, 'utf8')
    .digest('hex');
}

// Constant-time compare; use it for every secret comparison.
function timingSafeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length === 0 || a.length !== b.length || a.length % 2 !== 0) return false;
  if (!/^[0-9a-f]+$/i.test(a) || !/^[0-9a-f]+$/i.test(b)) return false;
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

module.exports = {
  sha256,
  generateSessionToken,
  generateSessionSig,
  buildFingerprint,
  buildLegacyFingerprint,
  timingSafeCompare,
};
