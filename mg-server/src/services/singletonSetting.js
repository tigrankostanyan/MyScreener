"use strict";
const cache = require("../utils/cache");
const AppError = require("../utils/appError");
const Files = require("./storage/fileStorage");
const { runInTransaction } = require("../utils/transaction");
const { throwIfUploadFailed } = require("../utils/upload");
const { isSafeMediaUrl } = require("../utils/urlValidator");
const { createSingletonSettingRepo } = require("../repositories/singletonSetting");

// Universal service factory for aboutSetting, heroSetting, and siteSetting.
function createSingletonSettingService({
  modelName,
  cacheKey,
  cacheTtl = 60,
  textFields = [],
  fileField,
  urlField,
  uploadErrorMsg = "Նկար վերբեռնելու սխալ",
  notFoundMsg = "Նկարը չի գտնվել",
}) {
  const repo = createSingletonSettingRepo(modelName);

  async function getSettings() {
    const cached = await cache.get(cacheKey);
    if (cached) return { data: cached, fromCache: true };
    const record = await repo.findOrCreateSingleton(null);
    const plain = record.get({ plain: true });
    await cache.set(cacheKey, plain, cacheTtl);
    return { data: plain, fromCache: false };
  }

  async function updateSettings(body = {}, files = {}) {
    const result = await runInTransaction(async (t) => {
      const record = await repo.findOrCreateSingleton(t);
      const payload = {};
      for (const key of textFields) {
        if (typeof body?.[key] === "string") payload[key] = body[key].trim();
      }

      if (fileField && files?.[fileField]) {
        const image = await new Files(record, files[fileField]).replace(fileField);
        throwIfUploadFailed(image, uploadErrorMsg);
        await record.createFile({ ...image.table, row_id: record.id }, { transaction: t });
        if (urlField) payload[urlField] = null;
      } else if (urlField && typeof body?.[urlField] === "string") {
        const rawUrl = body[urlField].trim() || null;
        if (rawUrl && !isSafeMediaUrl(rawUrl)) {
          throw new AppError("Invalid image URL.", 400, "INVALID_URL");
        }
        payload[urlField] = rawUrl;
        if (rawUrl && fileField) {
          const existing = (record.files || []).find((f) => f.name_used === fileField);
          if (existing) await existing.destroy({ transaction: t });
        }
      }

      await record.update(payload, { transaction: t });
      await t.commit();
      await record.reload({ include: [{ association: "files" }] });
      return record.get({ plain: true });
    });

    await cache.del(cacheKey);
    return result;
  }

  async function deleteImage() {
    await runInTransaction(async (t) => {
      const record = await repo.findOrCreateSingleton(t);
      const image = (record.files || []).find((f) => f.name_used === fileField);
      if (!image) throw new AppError(notFoundMsg, 404);
      await image.destroy({ transaction: t });
      await t.commit();
    });
    await cache.del(cacheKey);
  }

  return { getSettings, updateSettings, deleteImage };
}

module.exports = { createSingletonSettingService };
