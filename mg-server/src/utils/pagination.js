"use strict";
// Normalizes page and limit query parameters with safe bounds.
const MAX_PAGE = 1000;

function parsePagination(query = {}, { defaultLimit = 20, maxLimit = 50 } = {}) {
  let page = parseInt(query.page, 10);
  if (!Number.isFinite(page) || page < 1) page = 1;
  if (page > MAX_PAGE) page = MAX_PAGE;
  let limit = parseInt(query.limit, 10);
  if (!Number.isFinite(limit) || limit < 1) limit = defaultLimit;
  if (limit > maxLimit) limit = maxLimit;
  return { page, limit, offset: (page - 1) * limit };
}

module.exports = { parsePagination };
