const cors = require("cors");
function normalizeOrigin(value) {
  return String(value || "").trim().replace(/\/+$/, "").toLowerCase();
}
const extraOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map(normalizeOrigin)
  .filter(Boolean);
const allowedOrigins = Array.from(
  new Set(
    [
      process.env.CLIENT_URL,
      process.env.ADMIN_URL,
      process.env.FRONTEND_URL,
      ...extraOrigins,
    ]
      .filter(Boolean)
      .map(normalizeOrigin),
  ),
);
const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(normalizeOrigin(origin))) {
      return callback(null, true);
    }
    // In development, allow additional localhost ports
    if (
      process.env.NODE_ENV !== "production" &&
      /^http:\/\/localhost(:\d+)?$/.test(origin)
    ) {
      return callback(null, true);
    }
    // In production, STRICTLY reject non-whitelisted origins
    callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-CSRF-Token",
    "X-Requested-With",
    "Idempotency-Key",
    "Accept",
  ],
  exposedHeaders: ["X-CSRF-Token"],
  maxAge: 86400,
};
const corsErrorHandler = (err, req, res, next) => {
  if (err.message === "Not allowed by CORS") {
    return res.status(403).json({
      status: "error",
      code: "CORS_ERROR",
      message: "Origin not allowed",
    });
  }
  next(err);
};
module.exports = {
  cors: cors(corsOptions),
  corsErrorHandler,
  corsOptions,
};
