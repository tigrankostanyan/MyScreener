"use strict";
const AppError = require("../utils/appError");
const cache = require("../utils/cache");
const { enqueueJob } = require("../utils/queue");
const Validator = require("../utils/validation");
const redis = require("../utils/redisClient");
const { sha256 } = require("../lib/crypto");
const { isSafeMapEmbedUrl } = require("../utils/urlValidator");
const repo = require("../repositories/contact");

const SUBSCRIBE_COOLDOWN_SECONDS = 24 * 60 * 60;
const SUBSCRIBE_GLOBAL_MAX_PER_HOUR = 500;

// Per-recipient cooldown plus a global hourly cap; duplicates are silently ignored.
async function reserveSubscription(email) {
  try {
    const globalKey = "subscribe:global";
    const count = await redis.incr(globalKey);
    if (count === 1) await redis.expire(globalKey, 3600);
    if (count > SUBSCRIBE_GLOBAL_MAX_PER_HOUR) {
      throw new AppError("Խնդրում ենք կրկին փորձել ավելի ուշ։", 429);
    }
    const key = `subscribe:email:${sha256(email.toLowerCase())}`;
    if (await redis.get(key)) return false;
    const res = await redis.set(key, "1", { EX: SUBSCRIBE_COOLDOWN_SECONDS, NX: true });
    return res !== null;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError("Ծառայությունը ժամանակավորապես անհասանելի է։", 503);
  }
}

const CACHE_KEY = "contacts:data";
const ALLOWED_CONTACT_FIELDS = [
  "email",
  "address",
  "phone",
  "companyName",
  "map_iframe",
  "facebook",
  "instagram",
  "whatsapp",
  "telegram",
  "workingHours",
  "subscriptionPrice",
  "subscriptionDays",
  "priceTheory",
  "pricePractical",
  "pricePackage",
  "statTheoryValue",
  "statTheoryCaption",
  "statPracticalValue",
  "statPracticalCaption",
  "statTotalValue",
  "statTotalCaption",
];

function pickContactFields(body = {}) {
  const payload = {};
  for (const key of ALLOWED_CONTACT_FIELDS) {
    if (body[key] !== undefined) payload[key] = body[key];
  }
  return payload;
}

async function getContacts() {
  const cached = await cache.get(CACHE_KEY);
  if (cached) return { contact: cached, fromCache: true };
  const contact = await repo.findFirst();
  if (!contact) throw new AppError("Կոնտակտային տվյալները չեն գտնվել։", 404);
  const plain = contact.get({ plain: true });
  await cache.set(CACHE_KEY, plain, 60);
  return { contact: plain, fromCache: false };
}

async function updateContacts(body) {
  const payload = pickContactFields(body);
  if (payload.map_iframe !== undefined && !isSafeMapEmbedUrl(payload.map_iframe)) {
    throw new AppError("Invalid Google Maps embed URL.", 400, "INVALID_MAP_URL");
  }
  let contact = await repo.findFirst();
  let status = 200;
  let message = "Կոնտակտային տվյալները հաջողությամբ թարմացվեցին։";
  if (!contact) {
    contact = await repo.createContact(payload);
    status = 201;
    message = "Կոնտակտային տվյալները հաջողությամբ ստեղծվեցին։";
  } else {
    await repo.updateContact(contact, payload);
  }
  await cache.del(CACHE_KEY);
  return { contact, status, message };
}

const PHONE_RE = /^[+\d][\d\s\-()]{5,24}$/;

async function createMessage(body) {
  const { name, lastname, email, phone, subject, message } = body || {};
  const trimmedName = typeof name === "string" ? name.trim() : "";
  const trimmedEmail = typeof email === "string" ? email.trim() : "";
  const trimmedPhone = typeof phone === "string" ? phone.trim() : "";
  const trimmedMessage = typeof message === "string" ? message.trim() : "";

  if (!trimmedName || !trimmedEmail || !trimmedPhone || !trimmedMessage) {
    throw new AppError("Պարտադիր դաշտեր բացակայում են", 400);
  }
  if (trimmedName.length > 120 || trimmedMessage.length > 3000) {
    throw new AppError("Տեքստի երկարությունը գերազանցում է թույլատրելի սահմանը", 400);
  }
  if (!PHONE_RE.test(trimmedPhone)) {
    throw new AppError("Հեռախոսահամարի ձևաչափը սխալ է", 400);
  }
  new Validator({ email: trimmedEmail }).email("email").validate();

  return repo.createMessage({
    name: trimmedName,
    lastname: typeof lastname === "string" && lastname.trim() ? lastname.trim().slice(0, 120) : null,
    email: trimmedEmail,
    phone: trimmedPhone,
    subject: typeof subject === "string" && subject.trim() ? subject.trim().slice(0, 200) : null,
    message: trimmedMessage,
  });
}

function getMessages(rawLimit) {
  let limit = Number(rawLimit || 50);
  if (!Number.isFinite(limit) || limit < 1) limit = 50;
  if (limit > 200) limit = 200;
  return repo.findMessages(limit);
}

async function deleteMessage(id) {
  const item = await repo.findMessageById(id);
  if (!item) throw new AppError("Message not found!", 404);
  await repo.destroyMessage(item);
}

async function subscribe(email) {
  new Validator({ email }).required("email", "Email").email("email").validate();
  const normalized = String(email).trim();
  if (normalized.length > 254) throw new AppError("Էլ․ հասցեն չափազանց երկար է։", 400);
  if (!(await reserveSubscription(normalized))) return;
  await enqueueJob(
    "sendEmail",
    {
      user: { email: normalized, name: "Բաժանորդ" },
      url: process.env.FRONTEND_URL || "https://mgdrive.am",
      data: {},
      template: "subscribe",
      subject: "Բարի գալուստ MG Drive ընտանիք",
    },
    { attempts: 3, backoff: { type: "exponential", delay: 2000 }, removeOnComplete: true },
  );
}

module.exports = {
  getContacts,
  updateContacts,
  createMessage,
  getMessages,
  deleteMessage,
  subscribe,
};
