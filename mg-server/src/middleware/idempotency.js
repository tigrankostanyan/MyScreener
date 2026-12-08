"use strict";
const redis = require("../utils/redisClient");
const AppError = require("../utils/appError");
const { sha256 } = require("../lib/crypto");

const KEY_RE = /^[a-zA-Z0-9._:-]{8,128}$/;

function stableStringify(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(",")}}`;
}

function idempotencyGuard({ ttlSeconds = 300, dedupeWindowSeconds = 15 } = {}) {
  return async (req, res, next) => {
    const rawKey = req.get?.("idempotency-key");
    const explicitKey = typeof rawKey === "string" ? rawKey.trim() : "";
    if (rawKey !== undefined && !KEY_RE.test(explicitKey)) {
      return next(new AppError("Invalid Idempotency-Key header", 400, "INVALID_IDEMPOTENCY_KEY"));
    }

    const actor = req.user?.id ? `u:${req.user.id}` : `ip:${req.ip || "unknown"}`;
    const route = `${req.method}:${req.baseUrl || ""}${req.path || ""}`;
    const serializedBody = stableStringify(req.body ?? {});
    const payloadHash = sha256(serializedBody);
    const scopeKey = explicitKey
      ? `idem:${sha256(`${route}:${actor}:${explicitKey}`)}`
      : `idem:auto:${sha256(`${route}:${actor}:${payloadHash}`)}`;
    const ttl = explicitKey ? ttlSeconds : dedupeWindowSeconds;
    const lockKey = `${scopeKey}:lock`;

    try {
      const cachedRaw = await redis.get(scopeKey);
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (explicitKey && cached.payloadHash !== payloadHash) {
          return next(
            new AppError(
              "Idempotency-Key cannot be reused with a different request payload.",
              409,
              "IDEMPOTENCY_KEY_CONFLICT",
            ),
          );
        }
        return res.status(cached.statusCode).json(cached.body);
      }

      const acquired = await redis.set(lockKey, "1", { NX: true, EX: 30 });
      if (!acquired) {
        const afterLock = await redis.get(scopeKey);
        if (afterLock) {
          const cached = typeof afterLock === "string" ? JSON.parse(afterLock) : afterLock;
          return res.status(cached.statusCode).json(cached.body);
        }
        return next(
          new AppError("Request is already being processed.", 409, "DUPLICATE_REQUEST"),
        );
      }
    } catch {
      return next();
    }

    let settled = false;
    const releaseLock = () => {
      if (settled) return;
      settled = true;
      redis.del(lockKey).catch(() => {});
    };

    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        settled = true;
        const entry = JSON.stringify({ statusCode: res.statusCode, payloadHash, body });
        Promise.resolve(redis.set(scopeKey, entry, { EX: ttl }))
          .catch(() => {})
          .finally(() => redis.del(lockKey).catch(() => {}))
          .finally(() => originalJson(body));
        return res;
      }
      releaseLock();
      return originalJson(body);
    };

    res.on("close", releaseLock);
    res.on("finish", releaseLock);
    return next();
  };
}

module.exports = { idempotencyGuard, stableStringify };
