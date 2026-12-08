const security = require("../security");
const redis = require("./redisClient");
const { startRetention } = require("./retention");
const PORT = process.env.PORT || 3300;
const DB_RETRY_MAX_DELAY_MS = 30 * 1000;
module.exports = function server(app) {
  const DB = require("../models");
  let httpServer = null;

  redis.waitUntilReady(3000).finally(() => {
    httpServer = app.listen(PORT, () =>
      console.log(`App running on port ${PORT}...`),
    );
    security.configureServerTimeout(httpServer);
  });

  const closeResources = async () => {
    try {
      await DB.con.close();
    } catch { }
    try {
      const { jobQueue } = require("./queue");
      if (jobQueue && typeof jobQueue.close === "function") await jobQueue.close();
    } catch { }
    try {
      if (typeof redis.quit === "function") await redis.quit();
    } catch { }
    process.exit(0);
  };

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down gracefully...`);
    const forceExit = setTimeout(() => process.exit(1), 10000);
    if (forceExit.unref) forceExit.unref();
    if (httpServer) {
      httpServer.close(closeResources);
    } else {
      closeResources();
    }
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  process.on("unhandledRejection", (e) => {
    console.log("UNHANDLED REJECTION! Shutting down...");
    console.log(e.name, e.message);
    if (httpServer) {
      httpServer.close(() => process.exit(1));
    } else {
      process.exit(1);
    }
  });

  const canAlterSchema = process.env.DB_SYNC_ALTER === "true";
  const syncOptions = canAlterSchema ? { alter: true } : {};

  // Retry with capped backoff so the API self-heals after a DB restart.
  const connectWithRetry = (attempt = 1) => {
    DB.con
      .sync(syncOptions)
      .then(() => {
        console.log("DB connection ✔️");
        startRetention();
        if (process.env.RUN_EMAIL_WORKER_IN_PROCESS === "true") {
          const { startInProcessEmailWorker } = require("./queue");
          startInProcessEmailWorker();
        }
      })
      .catch((e) => {
        const delay = Math.min(DB_RETRY_MAX_DELAY_MS, attempt * 3000);
        console.error(
          `DB sync failed (attempt ${attempt}): ${e.message}. Retrying in ${delay}ms`,
        );
        setTimeout(() => connectWithRetry(attempt + 1), delay);
      });
  };
  connectWithRetry();

  return DB;
};
