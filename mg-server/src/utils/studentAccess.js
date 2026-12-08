'use strict';

const DEFAULT_ACCESS_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

function defaultPaymentExpiry(now = Date.now()) {
  return new Date(now + DEFAULT_ACCESS_WINDOW_MS);
}

function parseTimestamp(value) {
  if (!value) return null;
  const ms = new Date(value).getTime();
  return Number.isNaN(ms) ? null : ms;
}

/** Server-side PRO access check; keep in sync with web student-access.ts. */
function hasStudentAccess(user, now = Date.now()) {
  if (!user || user.disabledAt || user.deleted) {
    return false;
  }

  if (user.role === 'admin') {
    return true;
  }

  const group = user.studentGroup || null;
  const hasGroup = group !== null;
  const groupFromMs = parseTimestamp(group?.activeFrom);
  const groupUntilMs = parseTimestamp(group?.activeUntil);
  const groupInWindow =
    (groupFromMs === null || now >= groupFromMs) &&
    (groupUntilMs === null || now < groupUntilMs);
  const groupAccessActive = Boolean(group?.grantStudentAccess) && groupInWindow;

  const payUntilMs = parseTimestamp(user.paymentExpiresAt);
  const isPaidFlag = Boolean(user.isPaid);
  const isStudentRole = user.role === 'student';

  const paidAccessActive =
    isPaidFlag && (payUntilMs === null || payUntilMs > now);
  const standaloneStudentActive =
    !hasGroup && isStudentRole && (payUntilMs === null || payUntilMs > now);

  return groupAccessActive || paidAccessActive || standaloneStudentActive;
}

module.exports = {
  DEFAULT_ACCESS_WINDOW_MS,
  defaultPaymentExpiry,
  hasStudentAccess,
};
