const path = require("path");
const Queue = require("bull");
const Email = require("../utils/Email");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, "../../.env") });

const redisSocket = process.env.REDIS_SOCKET;
const redisUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379";
const jobQueue = redisSocket
  ? new Queue("background-jobs", { redis: { path: redisSocket } })
  : new Queue("background-jobs", redisUrl);

jobQueue.process(5, async (job) => {
  console.log(`[Job] Processing ${job.name || "default"} (ID: ${job.id})`);
  try {
    if (job.name === "sendEmail" || job.data.type === "sendEmail") {
      const { user, url, data, template, subject } = job.data;
      const emailService = new Email(user, url, data);
      await emailService.send(template, subject);
      const target = (user && user.email) || process.env.EMAIL_FROM_EMAIL || "admin";
      console.log(`[Job] Email sent to ${target} (Template: ${template})`);
    }
  } catch (err) {
    console.error(`[Job] Failed ${job.id}: ${err.message}`);
    throw err;
  }
});

jobQueue.on("error", (err) => {
  console.error("[Worker] Redis/Bull error:", err.message);
});

jobQueue.on("completed", (job) => {
  console.log(`[Job] Completed ${job.id}`);
});

jobQueue.on("failed", (job, err) => {
  console.error(`[Job] Failed ${job.id} has failed with ${err.message}`);
});

async function shutdown(signal) {
  console.log(`[Worker] Received ${signal}, shutting down gracefully...`);
  try {
    await jobQueue.close();
  } catch (err) {
    console.error("[Worker] Error closing queue:", err.message);
  }
  process.exit(0);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

console.log("Worker started...");
