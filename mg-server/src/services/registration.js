"use strict";
const AppError = require("../utils/appError");
const { enqueueJob } = require("../utils/queue");
const { appendRegistrationToSheet } = require("../utils/googleSheets");
const { publicUrl } = require("../utils/publicUrl");
const repo = require("../repositories/registration");

const ALLOWED_FIELDS = [
  "name",
  "phone",
  "packageType",
  "email",
  "course",
  "message",
  "branch",
  "transmission",
];

const PHONE_RE = /^[+\d][\d\s\-()]{5,24}$/;

function pickRegistrationFields(body = {}) {
  const payload = {};
  for (const key of ALLOWED_FIELDS) {
    if (body[key] !== undefined && body[key] !== null) {
      payload[key] = typeof body[key] === "string" ? body[key].trim() : body[key];
    }
  }
  return payload;
}

async function create(body) {
  const payload = pickRegistrationFields(body);
  if (!payload.name || !payload.phone) {
    throw new AppError("Անունը և հեռախոսահամարը պարտադիր են", 400);
  }
  if (String(payload.name).length > 120) {
    throw new AppError("Անունը չափազանց երկար է", 400);
  }
  if (!PHONE_RE.test(String(payload.phone))) {
    throw new AppError("Հեռախոսահամարի ձևաչափը սխալ է", 400);
  }
  const registerCourse = await repo.create(payload);
  const plainRegistration = registerCourse.get
    ? registerCourse.get({ plain: true })
    : registerCourse;
  void appendRegistrationToSheet({ ...payload, ...plainRegistration }).catch((err) =>
    console.error("[registration] sheet append failed:", err?.message || err),
  );
  await enqueueJob(
    "sendEmail",
    {
      user: {},
      url: publicUrl("/admin"),
      data: plainRegistration,
      template: "registerCourse",
      subject: "New Course Registration",
    },
    { attempts: 3, removeOnComplete: true },
  );
  return registerCourse;
}

function list(rawLimit) {
  let limit = Number(rawLimit || 50);
  if (!Number.isFinite(limit) || limit < 1) limit = 50;
  if (limit > 200) limit = 200;
  return repo.findAll(limit);
}

async function update(id, body) {
  const registration = await repo.findById(id);
  if (!registration) throw new AppError("Registration not found!", 404);
  Object.assign(registration, pickRegistrationFields(body));
  await repo.save(registration);
  return registration;
}

async function remove(id) {
  const registration = await repo.findById(id);
  if (!registration) throw new AppError("Registration not found!", 404);
  await repo.destroy(registration);
}

module.exports = { create, list, update, remove };
