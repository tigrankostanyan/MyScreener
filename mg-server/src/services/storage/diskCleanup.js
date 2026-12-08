"use strict";
const fs = require("fs");
const path = require("path");

const PUBLIC_DIR = path.resolve("./public");

async function unlinkContained(targetPath) {
  const full = path.resolve(targetPath);
  if (!full.startsWith(`${PUBLIC_DIR}${path.sep}`)) {
    return;
  }
  await fs.promises.unlink(full).catch((err) => {
    if (err && err.code !== "ENOENT") throw err;
  });
}

function sanitizeSegment(value, pattern) {
  return String(value || "").replace(pattern, "");
}

async function deleteStoredFile(fileData) {
  if (!fileData || !fileData.name || !fileData.ext) {
    return false;
  }
  const safeName = sanitizeSegment(fileData.name, /[^a-zA-Z0-9_-]/g);
  const rawExt = sanitizeSegment(fileData.ext, /[^a-zA-Z0-9.]/g);
  if (!safeName || !rawExt) return false;
  const safeExt = rawExt.startsWith(".") ? rawExt : `.${rawExt}`;
  const fileName = `${safeName}${safeExt}`;
  const safeTable = sanitizeSegment(fileData.table_name, /[^a-zA-Z0-9_-]/g);

  if (fileData.type && String(fileData.type).startsWith("image")) {
    if (fileData.name_used === "summernote") {
      await unlinkContained(path.join(PUBLIC_DIR, "files", "summernote", fileName));
      return true;
    }
    if (!safeTable) return false;
    const baseDir = path.join(PUBLIC_DIR, "images", safeTable);
    const targets = [
      path.join(baseDir, "large", fileName),
      path.join(baseDir, "small", fileName),
      path.join(baseDir, fileName),
    ];
    if (fileData.name_used === "gallery") {
      const legacyGalleryDir = path.join(baseDir, "gallery");
      targets.push(
        path.join(legacyGalleryDir, "large", fileName),
        path.join(legacyGalleryDir, "small", fileName),
        path.join(legacyGalleryDir, fileName),
      );
    }
    await Promise.all(targets.map(unlinkContained));
    return true;
  }

  const fileDir =
    fileData.name_used === "summernote"
      ? path.join(PUBLIC_DIR, "files", "summernote")
      : path.join(PUBLIC_DIR, "files");
  await unlinkContained(path.join(fileDir, fileName));
  return true;
}

module.exports = { deleteStoredFile, unlinkContained, PUBLIC_DIR };
