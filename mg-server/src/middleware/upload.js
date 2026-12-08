"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const fileUpload = require("express-fileupload");
const security = require("../security");

const MB = 1024 * 1024;
const TEMP_DIR = path.join(os.tmpdir(), "mgdrive-uploads");

function limitHandler(req, res) {
  if (!res.headersSent) {
    res.status(413).json({
      status: "fail",
      code: "FILE_TOO_LARGE",
      message: "File is too large.",
    });
  }
}

// Delete any temp files once the response is finished or the socket closed.
function cleanupTempFiles(req, res, next) {
  const cleanup = () => {
    const files = req.files ? Object.values(req.files).flat() : [];
    for (const f of files) {
      if (f && f.tempFilePath) fs.promises.unlink(f.tempFilePath).catch(() => {});
    }
  };
  res.once("finish", cleanup);
  res.once("close", cleanup);
  next();
}

// Multipart parsing must run only AFTER authenticate / requireRole / CSRF.
// Because the global body sanitizers run before multipart fields exist,
// they are re-run here on the parsed fields.
function buildUpload({ maxFileMb, useTempFiles = false }) {
  const parser = fileUpload({
    limits: {
      fileSize: maxFileMb * MB,
      files: 1,
      fields: 30,
      fieldSize: 256 * 1024,
      parts: 40,
    },
    abortOnLimit: true,
    limitHandler,
    parseNested: false,
    safeFileNames: true,
    preserveExtension: false,
    useTempFiles,
    tempFileDir: TEMP_DIR,
    createParentPath: false,
  });
  return [
    cleanupTempFiles,
    parser,
    security.wafGuard,
    security.sanitizeInputs,
    security.xss,
    security.hpp,
    security.preventPrototypePollution,
  ];
}

if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR, { recursive: true, mode: 0o700 });

module.exports = {
  // Self-service avatar upload (any authenticated user).
  avatarUpload: buildUpload({ maxFileMb: 5 }),
  // Admin image uploads (gallery, questions, hero, about, logo, user avatars).
  adminImageUpload: buildUpload({ maxFileMb: 10 }),
  // Admin SQL dump import: stored on disk, never held in the heap by the parser.
  dumpUpload: buildUpload({ maxFileMb: 25, useTempFiles: true }),
};
