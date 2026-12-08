const Queue = require("bull");

const redisSocket = process.env.REDIS_SOCKET ? process.env.REDIS_SOCKET.trim() : "";
const redisUrl = (process.env.REDIS_URL || "redis://127.0.0.1:6379").trim();
const isTls = !redisSocket && redisUrl.startsWith("rediss://");

const defaultJobOptions = {
  removeOnComplete: 100,
  removeOnFail: 200,
  attempts: 3,
  backoff: { type: "exponential", delay: 2000 },
};

// Required by Bull v4 for cloud Redis (rediss://).
const commonRedisOpts = {
  enableOfflineQueue: false,
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  ...(isTls ? { tls: {} } : {}),
};

const jobQueue = redisSocket
  ? new Queue("background-jobs", {
      redis: { path: redisSocket, ...commonRedisOpts },
      defaultJobOptions,
    })
  : new Queue("background-jobs", redisUrl, {
      redis: commonRedisOpts,
      defaultJobOptions,
    });

jobQueue.on("error", (err) => {
  console.error("[queue] Redis/Bull error:", err.message);
});

let workerStarted = false;

function startInProcessEmailWorker() {
  if (workerStarted) return;
  workerStarted = true;
  const Email = require("./Email");
  jobQueue.process(3, async (job) => {
    if (job.name === "sendEmail" || job.data?.type === "sendEmail") {
      const { user, url, data, template, subject } = job.data;
      const emailService = new Email(user, url, data);
      await emailService.send(template, subject);
      const target = (user && user.email) || process.env.EMAIL_FROM_EMAIL || "admin";
      console.log(`[worker] Email sent to ${target} (Template: ${template})`);
    }
  });
  console.log("🟢 In-process email worker started");
}

async function enqueueJob(name, data, opts = {}, timeoutMs = 2000) {
  let timer;
  try {
    await Promise.race([
      jobQueue.add(name, data, opts),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Queue enqueue timed out")), timeoutMs);
        if (timer.unref) timer.unref();
      }),
    ]);
    return true;
  } catch (err) {
    console.error(`[queue] Failed to enqueue "${name}":`, err.message);
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

module.exports = { jobQueue, enqueueJob, startInProcessEmailWorker };
