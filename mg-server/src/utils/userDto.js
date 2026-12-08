"use strict";
const SENSITIVE_FIELDS = [
  "password",
  "passwordResetToken",
  "passwordResetExpires",
  "login_token",
  "sessionVersion",
  "googleId",
  "disabledAt",
  "deleted",
  "mfaSecret",
  "mfaRecoveryCodeHashes",
];

// Strips internal auth/security fields before sending user data to clients.
function safeUserDTO(user) {
  if (!user) return null;
  const dto =
    typeof user.toJSON === "function"
      ? user.toJSON()
      : typeof user.get === "function"
        ? { ...user.get() }
        : { ...user };
  for (const field of SENSITIVE_FIELDS) {
    delete dto[field];
  }
  return dto;
}

module.exports = { safeUserDTO, SENSITIVE_FIELDS };
