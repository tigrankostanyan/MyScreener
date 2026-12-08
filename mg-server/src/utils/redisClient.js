const { createClient } = require("redis");
const isProduction = process.env.NODE_ENV === "production";
// Fail fast if production lacks Redis config.
if (isProduction && !process.env.REDIS_SOCKET && !process.env.REDIS_URL) {
  console.error(
    "🔴 Production requires REDIS_SOCKET or REDIS_URL (rate limiting, cache). Set NODE_ENV=development to run without Redis.",
  );
  process.exit(1);
}

function redactRedisTarget(target) {
  if (!target) return "";
  try {
    const parsed = new URL(target);
    if (parsed.username) parsed.username = "***";
    if (parsed.password) parsed.password = "***";
    return parsed.toString();
  } catch {
    return String(target).replace(/:\/\/[^@]+@/, "://***@");
  }
}

const mockClient = {
  store: new Map(),
  timers: new Map(),
  isOpen: true,
  _clearTimer(key) {
    const timer = this.timers.get(key);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(key);
    }
  },
  _scheduleExpiry(key, seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    this._clearTimer(key);
    const timer = setTimeout(() => {
      this.store.delete(key);
      this.timers.delete(key);
    }, seconds * 1000);
    if (timer.unref) timer.unref();
    this.timers.set(key, timer);
  },
  async connect() {
    console.log("⚠️ Using In-Memory Cache (Redis fallback)");
  },
  async get(key) {
    return this.store.has(key) ? this.store.get(key) : null;
  },
  async set(key, value, options = {}) {
    if (options?.NX && this.store.has(key)) {
      return null;
    }
    this._clearTimer(key);
    this.store.set(key, value);
    if (options?.EX) {
      this._scheduleExpiry(key, options.EX);
    }
    return "OK";
  },
  async del(key) {
    const keys = Array.isArray(key) ? key : [key];
    let removed = 0;
    for (const k of keys) {
      this._clearTimer(k);
      if (this.store.delete(k)) removed += 1;
    }
    return removed;
  },
  async flushAll() {
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
    this.store.clear();
    return "OK";
  },
  async sAdd(key, value) {
    let set = this.store.get(key);
    if (!(set instanceof Set)) {
      set = new Set();
      this.store.set(key, set);
    }
    set.add(value);
  },
  async incr(key) {
    let value = this.store.get(key);
    value = Number(value) || 0;
    value++;
    this.store.set(key, value);
    return value;
  },
  async expire(key, seconds) {
    if (!this.store.has(key)) return 0;
    this._scheduleExpiry(key, seconds);
    return 1;
  },
  on() {},
};
const redisSocket = isProduction && process.env.REDIS_SOCKET ? process.env.REDIS_SOCKET.trim() : null;
const redisUrl = isProduction && process.env.REDIS_URL ? process.env.REDIS_URL.trim() : null;
let realClient = null;
let activeClient = mockClient;
let rejectingLogged = false;
let initialSettled = false;
let resolveInitial = null;
const initialReady = new Promise((resolve) => {
  resolveInitial = resolve;
});
const settleInitial = () => {
  if (initialSettled) return;
  initialSettled = true;
  if (resolveInitial) resolveInitial();
};
const waitUntilReady = (timeoutMs = 5000) => {
  if (!realClient || initialSettled) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      resolve();
    }, timeoutMs);
    if (timer.unref) timer.unref();
    initialReady.then(() => {
      clearTimeout(timer);
      resolve();
    });
  });
};
// Fail closed in production by returning rejected promises while down.
const rejectWhileDown = (err) => {
  if (!rejectingLogged) {
    rejectingLogged = true;
    console.error(
      "🔴 Redis down; cache operations fail until reconnected:",
      (err && err.message) || "not connected",
    );
  }
  return Promise.reject(new Error("Redis unavailable"));
};
const rejectingFallback = new Proxy(
  {},
  {
    get(_, prop) {
      if (prop === "on") return () => {};
      return (...args) =>
        rejectWhileDown(args.find((a) => a instanceof Error) || null);
    },
  },
);
let fallbackLogged = false;
const logFallback = (err) => {
  if (fallbackLogged) return;
  fallbackLogged = true;
  console.warn("🟡 Redis unavailable, using fallback:", err && err.message);
};
if (redisSocket || redisUrl) {
  const isTls = Boolean(redisUrl && redisUrl.startsWith("rediss://"));
  realClient = createClient({
    ...(redisUrl ? { url: redisUrl } : {}),
    socket: {
      ...(redisSocket ? { path: redisSocket } : {}),
      ...(isTls ? { tls: true } : {}),
      keepAlive: 10000,
      // Sync require() on Windows stalls the event loop; keep this timeout high.
      connectTimeout: 30000,
      // Keep retrying after the first failure instead of giving up.
      reconnectStrategy: (retries) => Math.min(retries * 250, 3000),
    },
  });
  // Fail closed in production until "ready" fires.
  if (isProduction) {
    activeClient = rejectingFallback;
  }
  realClient.on("ready", () => {
    activeClient = realClient;
    rejectingLogged = false;
    fallbackLogged = false;
    console.log(
      "🟢 Redis connected ✔————",
      redisUrl ? redactRedisTarget(redisUrl) : redisSocket || "",
    );
    settleInitial();
  });
  realClient.on("end", () => {
    if (isProduction && activeClient === realClient) {
      activeClient = rejectingFallback;
      console.error("🔴 Redis connection ended; failing closed until reconnected.");
    }
  });
  realClient.on("error", (err) => {
    if (activeClient === realClient) {
      console.error("🔴 Redis error:", err.message);
      return;
    }
    // Log once while down; never throw inside event handlers.
    if (!rejectingLogged) {
      rejectingLogged = true;
      console.error("🔴 Redis down:", err && err.message);
    }
    settleInitial();
  });
}
const redis = new Proxy(
  {},
  {
    get(_, prop) {
      if (prop === "waitUntilReady") return waitUntilReady;
      const client = activeClient || mockClient;
      if (typeof client[prop] === "function") {
        return client[prop].bind(client);
      }
      return client[prop];
    },
  },
);
(async () => {
  if (!realClient) {
    await mockClient.connect();
    settleInitial();
    return;
  }
  realClient.connect().catch((err) => {
    if (isProduction) {
      activeClient = rejectingFallback;
    }
    logFallback(err);
    settleInitial();
  });
})();
module.exports = redis;
