"use strict";
const AppError = require("../utils/appError");
const cache = require("../utils/cache");
const repo = require("../repositories/programCard");

const CACHE_KEY = "program-cards:all";
const CACHE_TTL = 60;
const ALLOWED_ICONS = new Set(["monitor", "zap", "car"]);

function buildPayload(body, { partial = false } = {}) {
  const payload = {};
  const str = (key) => (typeof body?.[key] === "string" ? body[key].trim() : undefined);

  const label = str("label");
  if (label !== undefined) {
    if (!label) throw new AppError("Վերնագիրը պարտադիր է", 400);
    payload.label = label;
  } else if (!partial) {
    throw new AppError("Վերնագիրը պարտադիր է", 400);
  }

  for (const key of ["value", "unit", "schedule", "note"]) {
    const value = str(key);
    if (value !== undefined) payload[key] = value;
  }

  const icon = str("icon");
  if (icon !== undefined) payload.icon = ALLOWED_ICONS.has(icon) ? icon : "car";

  if (body?.sortControl !== undefined && Number.isInteger(Number(body.sortControl))) {
    payload.sortControl = Number(body.sortControl);
  }
  return payload;
}

async function list() {
  const cached = await cache.get(CACHE_KEY);
  if (cached) return { cards: cached, fromCache: true };
  const cards = await repo.findAllOrdered();
  await cache.set(CACHE_KEY, cards, CACHE_TTL);
  return { cards, fromCache: false };
}

async function create(body) {
  const payload = buildPayload(body);
  if (payload.sortControl === undefined) {
    const max = await repo.maxSortControl();
    payload.sortControl = Number.isFinite(max) ? max + 1 : 0;
  }
  const card = await repo.create(payload);
  await cache.del(CACHE_KEY);
  return card;
}

async function update(id, body) {
  const card = await repo.findById(id);
  if (!card) throw new AppError("Քարտը չի գտնվել", 404);
  const payload = buildPayload(body, { partial: true });
  await repo.update(card, payload);
  await cache.del(CACHE_KEY);
  return card;
}

async function remove(id) {
  const card = await repo.findById(id);
  if (!card) throw new AppError("Քարտը չի գտնվել", 404);
  await repo.destroy(card);
  await cache.del(CACHE_KEY);
}

module.exports = { list, create, update, remove };
