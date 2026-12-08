"use strict";
const DB = require("../models");

// Universal repository factory for single-row settings models (id = 1).
function createSingletonSettingRepo(modelName) {
  const getModel = () => DB.models[modelName];

  async function findOrCreateSingleton(t, includeFiles = true) {
    const Model = getModel();
    let record = await Model.findOne({
      where: { id: 1 },
      include: includeFiles ? [{ association: "files" }] : undefined,
      transaction: t,
    });
    if (!record) {
      record = await Model.create({ id: 1 }, { transaction: t });
      if (includeFiles) {
        await record.reload({ include: [{ association: "files" }], transaction: t });
      }
    }
    return record;
  }

  return { findOrCreateSingleton };
}

module.exports = { createSingletonSettingRepo };
