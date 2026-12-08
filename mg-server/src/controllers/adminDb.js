"use strict";
const catchAsync = require("../utils/catchAsync");
const adminDbService = require("../services/adminDb");

const LONG_OP_TIMEOUT_MS = 5 * 60 * 1000;

exports.listTables = catchAsync(async (req, res) => {
  const data = await adminDbService.listTables();
  res.status(200).json({ status: "success", data });
});

exports.exportDatabase = catchAsync(async (req, res) => {
  if (typeof req.clearTimeout === "function") req.clearTimeout();
  req.setTimeout(LONG_OP_TIMEOUT_MS);
  res.setTimeout(LONG_OP_TIMEOUT_MS);

  const rawTable = req.query.table ?? req.body?.table;
  const { filename, child, cleanup } = adminDbService.prepareExport(rawTable, req);

  res.setHeader("Content-Type", "application/sql");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

  let stderr = "";
  child.stderr.on("data", (c) => { stderr += c.toString(); });
  child.stdout.pipe(res);

  res.on("close", () => {
    if (!res.writableEnded && !child.killed) {
      child.kill("SIGTERM");
      cleanup();
    }
  });

  child.on("error", (err) => {
    cleanup();
    if (res.headersSent) return res.destroy(err);
    res.status(500).json({ status: "error", code: "MYSQLDUMP_FAILED", message: "Database export failed." });
  });

  child.on("close", (code) => {
    cleanup();
    if (code !== 0) {
      console.error("[adminDb] mysqldump failed:", stderr.trim());
      if (!res.headersSent) {
        res.status(500).json({ status: "error", code: "MYSQLDUMP_FAILED", message: "Database export failed." });
      } else {
        res.destroy();
      }
    }
  });
});

exports.importDatabase = catchAsync(async (req, res) => {
  if (typeof req.clearTimeout === "function") req.clearTimeout();
  req.setTimeout(LONG_OP_TIMEOUT_MS);
  res.setTimeout(LONG_OP_TIMEOUT_MS);

  const rawTable = req.query.table ?? req.body?.table;
  const data = await adminDbService.importDatabase(req.files?.dump, rawTable, req);

  res.status(200).json({
    status: "success",
    message: data.table
      ? `Table "${data.table}" imported successfully.`
      : "Database imported successfully.",
    data,
  });
});
