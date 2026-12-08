"use strict";
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const DB = require("../models");
const AppError = require("../utils/appError");

function getConnectionConfig() {
  const { DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_NAME } = process.env;
  if (!DB_HOST || !DB_USERNAME || !DB_NAME) return null;
  return {
    host: DB_HOST === "localhost" ? "127.0.0.1" : DB_HOST,
    port: String(DB_PORT || 3306),
    user: DB_USERNAME,
    password: DB_PASSWORD || "",
    database: DB_NAME,
  };
}

// Restricts child process env; credentials are passed via --defaults-extra-file.
function minimalChildEnv() {
  return {
    PATH: process.env.PATH || "",
    SYSTEMROOT: process.env.SYSTEMROOT || "",
  };
}

function resolveMysqlBinary(name) {
  const exe = process.platform === "win32" ? `${name}.exe` : name;
  if (process.env.MYSQL_BIN_DIR) {
    const candidate = path.join(process.env.MYSQL_BIN_DIR, exe);
    if (fs.existsSync(candidate)) return candidate;
  }
  if (process.platform === "win32") {
    const dirs = [
      "C:\\MAMP\\bin\\mysql\\bin",
      "C:\\xampp\\mysql\\bin",
      "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin",
      "C:\\Program Files\\MySQL\\MySQL Server 8.4\\bin",
    ];
    for (const dir of dirs) {
      const candidate = path.join(dir, exe);
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return name;
}

function writeDefaultsFile(conn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mgdrive-db-"));
  const file = path.join(dir, "client.cnf");
  const content = [
    "[client]",
    `host=${conn.host}`,
    `port=${conn.port}`,
    `user=${conn.user}`,
    `password=${conn.password}`,
    "",
  ].join("\n");
  fs.writeFileSync(file, content, { mode: 0o600 });
  return { file, dir };
}

function cleanupDefaultsFile({ file, dir }) {
  try { fs.unlinkSync(file); } catch {}
  try { fs.rmdirSync(dir); } catch {}
}

// Parameterized Sequelize query avoids spawning a shell client for listing tables.
async function queryTables(database) {
  const [rows] = await DB.con.query(
    "SELECT table_name AS name, table_rows AS `rows`, ROUND((data_length + index_length) / 1024) AS sizeKb " +
      "FROM information_schema.tables WHERE table_schema = ? ORDER BY table_name",
    { replacements: [database] },
  );
  return rows.map((r) => ({
    name: r.name,
    rows: Number(r.rows) || 0,
    sizeKb: Number(r.sizeKb) || 0,
  }));
}

function runMysqlImport(conn, payload) {
  const defaults = writeDefaultsFile(conn);
  const args = [
    `--defaults-extra-file=${defaults.file}`,
    "--binary-mode",
    "--default-character-set=utf8mb4",
    "--max_allowed_packet=64M",
    conn.database,
  ];
  return new Promise((resolve, reject) => {
    const child = spawn(resolveMysqlBinary("mysql"), args, { env: minimalChildEnv(conn) });
    let stderr = "";
    child.stderr.on("data", (c) => { stderr += c.toString(); });
    child.on("error", (err) => {
      cleanupDefaultsFile(defaults);
      reject(new AppError(`mysql client failed: ${err.message}`, 500, "MYSQL_FAILED"));
    });
    child.on("close", (code) => {
      cleanupDefaultsFile(defaults);
      if (code !== 0) {
        console.error("[adminDb] mysql import stderr:", stderr.trim());
        return reject(new AppError("Database import failed.", 500, "MYSQL_IMPORT_FAILED"));
      }
      resolve();
    });
    child.stdin.on("error", () => {});
    child.stdin.end(payload);
  });
}

function spawnMysqlDump(conn, table) {
  const defaults = writeDefaultsFile(conn);
  const args = [
    `--defaults-extra-file=${defaults.file}`,
    "--single-transaction",
    "--quick",
    "--skip-lock-tables",
    "--routines",
    "--triggers",
    conn.database,
  ];
  if (table) args.push(table);
  const child = spawn(resolveMysqlBinary("mysqldump"), args, { env: minimalChildEnv(conn) });
  return { child, cleanup: () => cleanupDefaultsFile(defaults) };
}

module.exports = {
  getConnectionConfig,
  queryTables,
  runMysqlImport,
  spawnMysqlDump,
};
