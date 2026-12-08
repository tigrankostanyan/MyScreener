const path = require("path");
const dotenv = require("dotenv");
const express = require("express");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const compression = require("compression");

process.env.UV_THREADPOOL_SIZE = process.env.UV_THREADPOOL_SIZE || "8";
dotenv.config({
  path: path.join(__dirname, ".env"),
});

const security = require("./src/security");
const Server = require("./src/utils/server");
const Api = require("./src/utils/api");
const limiters = require("./src/utils/limiter");
const ipBlacklist = require("./src/middleware/ipBlacklist");
const { botDetector } = require("./src/middleware/rateLimiter");
const globalErrorHandler = require("./src/controllers/error");
const metrics = require("./src/utils/metrics");
const AppError = require("./src/utils/appError");

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", security.trustProxy());
app.set("etag", "strong");

// Reject auto-blocked abusive IPs first.
app.use(ipBlacklist.ipBlockGuard);
app.use(security.helmet);
app.use(security.cors);
app.use(security.corsErrorHandler);

// Restrict browser features on API responses.
app.use((req, res, next) => {
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  );
  next();
});

app.use(
  compression({
    level: 6,
    threshold: 1024,
    filter: (req, res) =>
      req.headers["x-no-compression"] ? false : compression.filter(req, res),
  }),
);

// Serve uploaded media assets only.
app.use(
  "/images",
  express.static(path.join(__dirname, "public", "images"), {
    etag: true,
    maxAge: "1y",
    immutable: true,
    setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff"),
  }),
);

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", uptime: Math.round(process.uptime()) });
});

app.use(metrics.middleware);
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));
// Multipart parsing is per-route (src/middleware/upload.js), after auth + CSRF.
app.use(security.wafGuard);
app.use(security.sanitizeInputs);
app.use(security.xss);
app.use(security.hpp);
app.use(security.preventPrototypePollution);
app.use(cookieParser());
app.use(security.generateCsrfToken);

if (process.env.NODE_ENV === "development") app.use(morgan("dev"));

app.use("/api", limiters.apiLimiter);
app.use("/api", botDetector);

const PUBLIC_CACHEABLE_RE =
  /^\/api\/v1\/(?:tests|groups|faq|gallery|hero|hero-settings|about|about-settings|site-settings|program-cards)(?:\/)?(?:\?.*)?$/;

app.use((req, res, next) => {
  req.time = Date.now();
  if (req.originalUrl.startsWith("/api")) {
    if (req.method === "GET" && PUBLIC_CACHEABLE_RE.test(req.originalUrl)) {
      res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    } else {
      res.set("Cache-Control", "no-store");
    }
  }
  next();
});

app.use(security.timeoutHandler);

Api(app);

app.use(security.timeoutErrorHandler);
app.use(security.csrfErrorHandler);

// Pure JSON 404 fallback.
app.all("*", (req, res, next) => {
  next(new AppError(`Cannot find ${req.originalUrl} on this server`, 404, "NOT_FOUND"));
});

app.use(globalErrorHandler);

module.exports = app;

if (require.main === module) Server(app);
