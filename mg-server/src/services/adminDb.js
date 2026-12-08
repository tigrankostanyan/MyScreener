"use strict";
const AppError = require("../utils/appError");
const { logSecurityEvent, EVENT } = require("../utils/securityLogger");
const repo = require("../repositories/adminDb");
const fs = require("fs");
const { inspectSqlDump } = require("../utils/sqlDumpGuard");

const TABLE_NAME_RE = /^[A-Za-z0-9_]+$/;

function validateTableName(raw) {
  if (raw === undefined || raw === null || raw === "") return null;
  const table = String(raw).trim();
  if (!TABLE_NAME_RE.test(table)) {
    throw new AppError("Invalid table name.", 400, "INVALID_TABLE_NAME");
  }
  return table;
}

function requireConfig() {
  const conn = repo.getConnectionConfig();
  if (!conn) {
    throw new AppError("Database connection is not configured on the server.", 500, "DB_NOT_CONFIGURED");
  }
  return conn;
}

async function listTables() {
  const conn = requireConfig();
  const tables = await repo.queryTables(conn.database);
  return { database: conn.database, tables };
}

function prepareExport(rawTable, req) {
  const conn = requireConfig();
  const table = validateTableName(rawTable);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+$/, "");
  const filename = table ? `${conn.database}_${table}_${stamp}.sql` : `${conn.database}_${stamp}.sql`;

  logSecurityEvent(EVENT.SUSPICIOUS_ACTIVITY, {
    userId: req.user?.id,
    ip: req.ip,
    details: { action: "admin_db_export", table: table || "ALL" },
    req,
  });

  const { child, cleanup } = repo.spawnMysqlDump(conn, table);
  return { filename, child, cleanup };
}

async function importDatabase(rawFile, rawTable, req) {
  const conn = requireConfig();
  const file = Array.isArray(rawFile) ? rawFile[0] : rawFile;
  if (!file || file.size === 0 || (!file.tempFilePath && !file.data)) {
    throw new AppError("No SQL dump file was uploaded.", 400, "NO_FILE_UPLOADED");
  }
  const fileName = String(file.name || "").toLowerCase();
  if (fileName && !fileName.endsWith(".sql")) {
    throw new AppError("Only .sql dump files are allowed.", 400, "INVALID_FILE_TYPE");
  }

  const table = validateTableName(rawTable);
  const raw = file.tempFilePath ? await fs.promises.readFile(file.tempFilePath) : file.data;
  const rejection = inspectSqlDump(raw.toString("utf8"), { expectedTable: table });
  if (rejection) {
    logSecurityEvent(EVENT.SUSPICIOUS_ACTIVITY, {
      userId: req.user?.id,
      ip: req.ip,
      details: { action: "admin_db_import_rejected", reason: rejection, bytes: file.size },
      req,
    }, "error");
    throw new AppError(`SQL dump rejected: ${rejection}.`, 400, "SQL_DUMP_REJECTED");
  }
  const normalizedSql = raw
    .toString("utf8")
    .replace(/utf8mb4_0900_ai_ci/g, "utf8mb4_unicode_ci")
    .replace(/utf8mb4_0900_as_cs/g, "utf8mb4_bin")
    .replace(/utf8mb4_0900_as_ci/g, "utf8mb4_unicode_ci");

  let payload = Buffer.from(normalizedSql, "utf8");
  if (table) {
    payload = Buffer.concat([
      Buffer.from("SET autocommit=0;\nSTART TRANSACTION;\n"),
      payload,
      Buffer.from("\nCOMMIT;\n"),
    ]);
  }

  logSecurityEvent(EVENT.SUSPICIOUS_ACTIVITY, {
    userId: req.user?.id,
    ip: req.ip,
    details: { action: "admin_db_import", table: table || "ALL", bytes: file.size },
    req,
  });

  await repo.runMysqlImport(conn, payload);
  return { bytes: file.size, database: conn.database, table: table || null };
}

module.exports = { listTables, prepareExport, importDatabase };
