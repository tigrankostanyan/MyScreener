const AppError = require("./appError");

// Shared ordering rule: every existing row must appear exactly once.
async function normalizeReorderIds(rawIds, findAllIds, messages) {
  if (!Array.isArray(rawIds) || rawIds.length === 0) {
    throw new AppError(messages.empty, 400);
  }
  const ids = rawIds.map((id) => Number(id));
  if (ids.some((id) => !Number.isInteger(id) || id < 1)) {
    throw new AppError(messages.invalid, 400);
  }
  if (new Set(ids).size !== ids.length) {
    throw new AppError(messages.duplicate, 400);
  }
  const existing = await findAllIds();
  const existingIds = new Set(existing.map((row) => row.id));
  if (
    ids.length !== existingIds.size ||
    ids.some((id) => !existingIds.has(id))
  ) {
    throw new AppError(messages.coverage, 400);
  }
  return ids;
}

async function bulkUpdateOrder(model, column, rawIds, transaction) {
  if (!Array.isArray(rawIds) || rawIds.length === 0) return;
  const ids = rawIds.map((id) => Number(id));
  if (ids.some((id) => !Number.isInteger(id) || id < 1)) {
    throw new AppError("Invalid reorder IDs", 400);
  }
  if (!model?.rawAttributes?.[column]) {
    throw new Error(`Invalid reorder column "${column}" on ${model?.name || "model"}`);
  }
  const qg = model.sequelize.getQueryInterface().queryGenerator;
  const quotedTable = qg.quoteTable(model.getTableName());
  const idAttr = model.rawAttributes.id?.field || "id";
  const orderAttr = model.rawAttributes[column].field || column;
  const quotedId = qg.quoteIdentifier(idAttr);
  const quotedOrder = qg.quoteIdentifier(orderAttr);

  const cases = [];
  const replacements = [];
  for (let i = 0; i < ids.length; i += 1) {
    cases.push("WHEN ? THEN ?");
    replacements.push(ids[i], i + 1);
  }
  const placeholders = ids.map(() => "?").join(", ");
  replacements.push(...ids);

  const sql = `UPDATE ${quotedTable} SET ${quotedOrder} = CASE ${quotedId} ${cases.join(" ")} END WHERE ${quotedId} IN (${placeholders})`;
  await model.sequelize.query(sql, { replacements, transaction });
}

module.exports = { normalizeReorderIds, bulkUpdateOrder };
