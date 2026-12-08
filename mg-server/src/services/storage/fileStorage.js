"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const sharp = require("sharp");
const AppError = require("../../utils/appError");
const { unlinkContained } = require("./diskCleanup");

const ALLOWED_TABLES = ["questions", "users", "gallery", "about", "hero", "logo"];
const TABLE_NAME_ALIASES = {
  AboutSetting: "about",
  HeroSetting: "hero",
  SiteSetting: "logo",
};
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".pdf", ".zip"];
const MIME_TO_EXT = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
  "application/zip": ".zip",
};

const TABLE_UPLOAD_RULES = {
  questions: {
    question_img: {
      count: 3,
      types: ["jpeg", "png", "gif", "webp"],
      dimensions: { large: [1080, 1080] },
    },
  },
  users: {
    user_img: {
      count: 3,
      types: ["jpeg", "png", "gif", "webp"],
      dimensions: { large: [800, 800] },
    },
  },
  gallery: {
    gallery_img: {
      count: 3,
      types: ["jpeg", "png", "gif", "webp"],
      dimensions: { large: [1080, 1080] },
    },
  },
  about: {
    about_img: {
      count: 1,
      types: ["jpeg", "png", "gif", "webp"],
      dimensions: { large: [1080, 1080] },
    },
  },
  hero: {
    hero_img: {
      count: 1,
      types: ["jpeg", "png", "gif", "webp"],
      dimensions: { large: [1920, 1080] },
    },
  },
  logo: {
    logo_img: {
      count: 1,
      types: ["jpeg", "png", "gif", "webp"],
    },
  },
};

const MEDIA_LIMITS = {
  image: {
    name: "image",
    types: ["jpeg", "png", "gif", "webp"],
    size: 25 * 1024 * 1024,
  },
};

class FileStorage {
  constructor(model, file, options = {}) {
    this.data = { model, file, options };
    this.status = "error";
    this.message = {};
    this._setTableData();
  }

  async add(name_used) {
    this.table.name_used = name_used;
    const allowed = await this._checkAllowed();
    if (allowed.status === "error") {
      this.message = allowed.messages;
      return this._result();
    }
    if (allowed.media.name === "image") {
      this.data.file.watermark = allowed.limits.watermark || false;
      if (allowed.limits.dimensions) {
        const { width, height } = this.data.file.metadata;
        const dimensions = allowed.limits.dimensions;
        for (const size of ["large", "small"]) {
          if (!dimensions[size]) continue;
          const saved = await this._saveImage(width, height, dimensions, size);
          if (!saved) return this._result();
        }
      } else {
        const saved = await this._saveImage(null, null, null, null, true);
        if (!saved) return this._result();
      }
    } else {
      const saved = await this._saveFile();
      if (!saved) return this._result();
    }
    this.status = "success";
    return this._result();
  }

  async replace(name_used) {
    if (!this.data.model.files) {
      this.message.files = `In "${this.table.table_name}" model "files" are not included.`;
      return this._result();
    }
    const oldFile = this.data.model.files.find((f) => f.name_used === name_used);
    if (oldFile) {
      // File.beforeDestroy handles disk cleanup via deleteStoredFile.
      await oldFile.destroy();
      const index = this.data.model.files.indexOf(oldFile);
      if (index !== -1) this.data.model.files.splice(index, 1);
    }
    return this.add(name_used);
  }

  _setTableData() {
    this.table = {};
    const modelName = this.data.model.constructor.name;
    const rawTableName = TABLE_NAME_ALIASES[modelName] || modelName;
    if (!ALLOWED_TABLES.includes(rawTableName)) {
      throw new Error(`Invalid table name: ${rawTableName}`);
    }
    this.table.table_name = rawTableName;
    this.table.row_id = this.data.model.id;
    this.table.name_original = this.data.file.name;
    this.table.name = crypto.randomBytes(32).toString("hex");
    this.table.type = this.data.file.mimetype;
    this.table.col_name = this.data.options.col_name || null;
    this.table.title = this.data.options.title || null;
    const rawExt = this.data.file.name.slice(this.data.file.name.lastIndexOf(".")).toLowerCase();
    this.table.ext = ALLOWED_EXTENSIONS.includes(rawExt)
      ? rawExt
      : MIME_TO_EXT[this.table.type] || ".bin";
    this.table.sizes = [this.data.file.size];
  }

  async _checkAllowed() {
    const allowed = { status: "error", messages: {} };
    const [mediaName, type] = String(this.data.file.mimetype || "").split("/");
    const size = this.data.file.size;
    const count = this.data.model.files.filter((f) => f.name_used === this.table.name_used).length;

    allowed.limits = this._getAllowedLimits(this.table.table_name, this.table.name_used);
    allowed.media = MEDIA_LIMITS[mediaName];

    if (!allowed.media) {
      allowed.messages.media = `The "${this.data.file.mimetype}" media type is not allowed.`;
    } else if (allowed.media.size < size) {
      allowed.messages.size = `The size (${size} bytes) is too large, limit is ${allowed.media.size} bytes.`;
    }

    if (allowed.limits.status !== "success") {
      if (allowed.limits.reason === "table") {
        allowed.messages.table = `Table "${this.table.table_name}" not found.`;
      }
      if (allowed.limits.reason === "name") {
        allowed.messages.name = `Name "${this.table.name_used}" for table "${this.table.table_name}" not found.`;
      }
    } else {
      if (allowed.limits.count <= count) {
        allowed.messages.count = `Count limit for "${this.table.name_used}" in "${this.table.table_name}" table is "${allowed.limits.count}" ${allowed.limits.count > 1 ? "files" : "file"}.`;
      }
      if (mediaName !== "image") {
        if (!allowed.limits.types.includes(type)) {
          allowed.messages.type = `The type "${type}" is not allowed. Allowed types are "${allowed.limits.types.toString()}".`;
        }
      } else {
        await this._setMetadata();
        this.table.ext = this.data.file.metadata.format;
        this.table.sizes = {};
        if (!allowed.limits.types.includes(this.table.ext)) {
          allowed.messages.format = `For "${this.table.name_used}" is not allowed "${this.table.ext}" format. Allowed only "${allowed.limits.types.join(", ")}" ${allowed.limits.types.length > 1 ? "formats" : "format"}.`;
        }
      }
    }

    if (!Object.keys(allowed.messages).length) {
      allowed.status = "success";
      delete allowed.messages;
    }
    return allowed;
  }

  _getAllowedLimits(table, name) {
    const tableRules = TABLE_UPLOAD_RULES[table];
    if (!tableRules) return { status: "error", reason: "table" };
    const rule = tableRules[name];
    if (!rule) return { status: "error", reason: "name" };
    return { ...rule, name, status: "success" };
  }

  async _setMetadata() {
    try {
      const { format, width, height } = await sharp(this.data.file.data).metadata();
      this.data.file.metadata = { format, width, height };
    } catch {
      throw new AppError("Անվավեր կամ վնասված նկարի ֆայլ", 400);
    }
  }

  async _saveImage(width, height, dimensions, size, keepOriginal = false) {
    let image = sharp(this.data.file.data);
    const targetFormat = ["jpeg", "png", "webp"].includes(this.table.ext) ? this.table.ext : "webp";
    const quality = targetFormat === "png" ? 90 : 82;
    const pathSize = size ? `/${size}` : "";
    const pathStart = `./public/images/${this.table.table_name}${pathSize}`;
    this.table.ext = targetFormat;
    const pathFile = `${this.table.name}.${this.table.ext}`;
    const fullPath = `${pathStart}/${pathFile}`;
    await fs.promises.mkdir(pathStart, { recursive: true });

    if (width && height && dimensions) {
      if (width < dimensions[size][0]) {
        this.message.width = `Image width is ${width}, but must be >= ${dimensions[size][0]} (${size}: ${dimensions[size].join("x")})`;
      }
      if (height < dimensions[size][1]) {
        this.message.height = `Image height is ${height}, but must be >= ${dimensions[size][1]} (${size}: ${dimensions[size].join("x")})`;
      }
      if (this.message.width || this.message.height) return false;
      image = image.resize(dimensions[size][0], dimensions[size][1], { fit: "inside" });
    } else if (!keepOriginal) {
      image = image.resize(800, 800, { fit: "inside" });
    }

    if (this.data.file.watermark) this._addWatermark(image);

    try {
      const imageNew = await image.toFormat(targetFormat, { quality }).toFile(fullPath);
      const stats = { size: imageNew.size, width: imageNew.width, height: imageNew.height };
      if (width && height && dimensions) {
        this.table.sizes[size] = stats;
      } else {
        this.table.sizes = stats;
      }
      return { status: "success" };
    } catch (err) {
      await unlinkContained(fullPath).catch(() => {});
      console.error("[FileStorage] image save failed:", err?.message || err);
      this.message.file = "Image not saved.";
      return false;
    }
  }

  async _saveFile() {
    const pathStart =
      this.table.name_used === "summernote" ? "./public/files/summernote" : "./public/files";
    const pathFile = `${this.table.name}${this.table.ext}`;
    await fs.promises.mkdir(pathStart, { recursive: true });
    try {
      await this.data.file.mv(path.join(pathStart, pathFile));
      return { status: "success" };
    } catch (err) {
      console.error("[FileStorage] file save failed:", err?.message || err);
      this.message.file = "File not saved";
      return { status: "error" };
    }
  }

  _addWatermark(image) {
    if (image.options.width >= 600 && image.options.height >= 600) {
      const pathWatermrk = "./public/images/watermark_xl.png";
      const offsetX = image.options.width - 161 - 15;
      const offsetY = image.options.height - 161 - 15;
      image.composite([{ input: pathWatermrk, left: offsetX, top: offsetY }]);
    }
  }

  _result() {
    delete this.data;
    if (this.status === "error") delete this.table;
    else delete this.message;
    return this;
  }
}

module.exports = FileStorage;
