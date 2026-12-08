"use strict";
const crypto = require("crypto");

const PREFIX = "enc:v1:";
const KEY_LABEL = "mg-drive:mfa-secret:v1";

function getKey() {
  const base = process.env.MFA_ENCRYPTION_KEY || process.env.JWT_SECRET;
  if (!base || base.length < 32) {
    throw new Error("MFA_ENCRYPTION_KEY or JWT_SECRET (min 32 chars) must be set.");
  }
  return crypto.createHmac("sha256", base).update(KEY_LABEL).digest();
}

function encryptMfaSecret(plaintext) {
  if (!plaintext) return plaintext;
  const key = getKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([cipher.update(String(plaintext), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString("hex")}:${tag.toString("hex")}:${ct.toString("hex")}`;
}

function decryptMfaSecret(stored) {
  if (!stored || typeof stored !== "string") return stored;
  if (!stored.startsWith(PREFIX)) return stored;
  const parts = stored.slice(PREFIX.length).split(":");
  if (parts.length !== 3) {
    throw new Error("Malformed encrypted MFA secret");
  }
  const [ivHex, tagHex, ctHex] = parts;
  const decipher = crypto.createDecipheriv("aes-256-gcm", getKey(), Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const plain = Buffer.concat([decipher.update(Buffer.from(ctHex, "hex")), decipher.final()]);
  return plain.toString("utf8");
}

module.exports = { encryptMfaSecret, decryptMfaSecret };
