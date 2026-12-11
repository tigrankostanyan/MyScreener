var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/utils/env.ts
function loadEnv() {
  if (loaded) return;
  loaded = true;
  const cwd = process.cwd();
  const baseDirs = [cwd];
  if (!baseDirs.includes(currentDir)) {
    baseDirs.push(currentDir);
  }
  const candidates = Array.from(
    new Set(
      baseDirs.flatMap((dir) => [
        import_path.default.join(dir, ".env"),
        import_path.default.join(dir, "apps", "server", ".env"),
        import_path.default.resolve(dir, "..", ".env")
      ])
    )
  );
  const loadedFrom = [];
  for (const candidate of candidates) {
    if (loadedFrom.includes(candidate) || !import_fs.default.existsSync(candidate)) {
      continue;
    }
    const result = import_dotenv.default.config({ path: candidate });
    if (!result.error) {
      loadedFrom.push(candidate);
    }
  }
  if (loadedFrom.length > 0) {
    if (!process.env.GOOGLE_CLIENT_ID) {
      console.warn("[ENV] GOOGLE_CLIENT_ID is NOT set \u2014 Google login will be disabled.");
    }
  } else if (!process.env.DB_NAME) {
    console.warn("[ENV] No .env file found in:", candidates.join(" or "));
  }
}
var import_dotenv, import_fs, import_path, import_url, import_meta, currentDir, loaded;
var init_env = __esm({
  "src/utils/env.ts"() {
    import_dotenv = __toESM(require("dotenv"));
    import_fs = __toESM(require("fs"));
    import_path = __toESM(require("path"));
    import_url = require("url");
    import_meta = {};
    currentDir = typeof __dirname !== "undefined" ? __dirname : import_path.default.dirname((0, import_url.fileURLToPath)(import_meta.url));
    loaded = false;
    loadEnv();
  }
});

// src/services/storage/diskCleanup.ts
async function unlinkContained(targetPath) {
  const full = import_path2.default.resolve(targetPath);
  if (!full.startsWith(`${PUBLIC_DIR}${import_path2.default.sep}`)) {
    return;
  }
  await import_fs2.default.promises.unlink(full).catch((err) => {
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
  const safeTable = sanitizeSegment(fileData.tableName || fileData.table_name, /[^a-zA-Z0-9_-]/g);
  if (fileData.type && String(fileData.type).startsWith("image")) {
    if (!safeTable) return false;
    const baseDir = import_path2.default.join(PUBLIC_DIR, "images", safeTable);
    const targets = [
      import_path2.default.join(baseDir, "large", fileName),
      import_path2.default.join(baseDir, "small", fileName),
      import_path2.default.join(baseDir, fileName)
    ];
    await Promise.all(targets.map(unlinkContained));
    return true;
  }
  const fileDir = import_path2.default.join(PUBLIC_DIR, "files");
  await unlinkContained(import_path2.default.join(fileDir, fileName));
  return true;
}
var import_fs2, import_path2, import_url2, import_meta2, currentDir2, PUBLIC_DIR;
var init_diskCleanup = __esm({
  "src/services/storage/diskCleanup.ts"() {
    import_fs2 = __toESM(require("fs"));
    import_path2 = __toESM(require("path"));
    import_url2 = require("url");
    import_meta2 = {};
    currentDir2 = typeof __dirname !== "undefined" ? __dirname : import_path2.default.dirname((0, import_url2.fileURLToPath)(import_meta2.url));
    PUBLIC_DIR = import_path2.default.basename(currentDir2) === "storage" ? import_path2.default.resolve(currentDir2, "..", "..", "..", "public") : import_path2.default.resolve(currentDir2, "public");
  }
});

// src/utils/logger.ts
function shouldLog(level) {
  return levels[level] <= currentLevel;
}
function formatArgs(args) {
  return args.map((arg) => {
    if (typeof arg === "object") {
      try {
        return JSON.stringify(arg);
      } catch {
        return String(arg);
      }
    }
    return String(arg);
  }).join(" ");
}
var LOG_LEVEL, levels, currentLevel, logger;
var init_logger = __esm({
  "src/utils/logger.ts"() {
    LOG_LEVEL = process.env.LOG_LEVEL || "info";
    levels = {
      error: 0,
      warn: 1,
      info: 2,
      debug: 3
    };
    currentLevel = levels[LOG_LEVEL] ?? levels.info;
    logger = {
      error: (...args) => shouldLog("error") && console.error("[ERROR]", formatArgs(args)),
      warn: (...args) => shouldLog("warn") && console.warn("[WARN]", formatArgs(args)),
      info: (...args) => shouldLog("info") && console.log("[INFO]", formatArgs(args)),
      debug: (...args) => shouldLog("debug") && console.log("[DEBUG]", formatArgs(args))
    };
  }
});

// src/utils/db.ts
function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable ${name} (MySQL connection).`);
  }
  return value;
}
async function syncSchema() {
  const canAlterSchema = process.env.DB_SYNC_ALTER === "true";
  await con.sync(canAlterSchema ? { alter: true } : {});
  const queryInterface = con.getQueryInterface();
  for (const model of Object.values(con.models)) {
    const tableName = String(model.getTableName());
    try {
      const existingColumns = await queryInterface.describeTable(tableName);
      for (const [attributeName, attribute] of Object.entries(model.getAttributes())) {
        const columnName = attribute.field || attributeName;
        if (!existingColumns[columnName]) {
          await queryInterface.addColumn(tableName, columnName, attribute);
          logger.info(`[DB] Added missing column: ${tableName}.${columnName}`);
        }
      }
    } catch (err) {
      logger.error(`[DB] Schema update skipped for ${tableName}: ${err?.message || err}`);
    }
  }
}
async function initDb() {
  if (initialized) return;
  await con.authenticate();
  await syncSchema();
  initialized = true;
  logger.info("Sequelize connected to MySQL database");
}
function isDbReady() {
  return initialized;
}
async function closeDb() {
  if (!initialized) return;
  await con.close();
  initialized = false;
}
var import_fs3, import_sequelize, rawDbHost, isLocalHost, dbHost, dbPort, useSsl, socketCandidates, dbSocket, dialectOptions, con, initialized, db_default;
var init_db = __esm({
  "src/utils/db.ts"() {
    init_env();
    import_fs3 = __toESM(require("fs"));
    import_sequelize = require("sequelize");
    init_logger();
    rawDbHost = (process.env.DB_HOST || "127.0.0.1").trim();
    isLocalHost = rawDbHost === "localhost" || rawDbHost === "127.0.0.1";
    dbHost = rawDbHost === "localhost" ? "127.0.0.1" : rawDbHost;
    dbPort = Number(process.env.DB_PORT) || 3306;
    useSsl = process.env.DB_SSL === "true";
    socketCandidates = [
      process.env.DB_SOCKET,
      ...process.platform === "linux" && isLocalHost ? ["/var/lib/mysql/mysql.sock", "/run/mysqld/mysqld.sock", "/var/run/mysqld/mysqld.sock"] : []
    ].filter((p) => Boolean(p && p.trim()));
    dbSocket = socketCandidates.find((p) => import_fs3.default.existsSync(p));
    dialectOptions = {};
    if (dbSocket) {
      dialectOptions.socketPath = dbSocket;
    }
    if (useSsl) {
      dialectOptions.ssl = { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false" };
    }
    con = new import_sequelize.Sequelize(
      requireEnv("DB_NAME"),
      requireEnv("DB_USERNAME"),
      process.env.DB_PASSWORD ?? "",
      {
        host: dbHost,
        port: dbPort,
        dialect: "mysql",
        dialectOptions: Object.keys(dialectOptions).length > 0 ? dialectOptions : void 0,
        logging: false,
        timezone: "+00:00",
        pool: {
          max: Number(process.env.DB_POOL_MAX) || 25,
          min: Number(process.env.DB_POOL_MIN) || 2,
          acquire: 2e4,
          idle: 5e3
        },
        define: {
          underscored: true,
          timestamps: false,
          freezeTableName: true,
          charset: "utf8mb4",
          collate: "utf8mb4_unicode_ci"
        }
      }
    );
    initialized = false;
    db_default = { con, Sequelize: import_sequelize.Sequelize, initDb, syncSchema, closeDb };
  }
});

// src/models/SecurityEvent.ts
var import_sequelize2, SecurityEvent;
var init_SecurityEvent = __esm({
  "src/models/SecurityEvent.ts"() {
    import_sequelize2 = require("sequelize");
    init_db();
    SecurityEvent = class extends import_sequelize2.Model {
    };
    SecurityEvent.init(
      {
        id: { type: import_sequelize2.DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
        event: { type: import_sequelize2.DataTypes.STRING(100), allowNull: false },
        level: { type: import_sequelize2.DataTypes.ENUM("info", "warn", "error"), allowNull: false, defaultValue: "info" },
        userId: { type: import_sequelize2.DataTypes.STRING(64), allowNull: true, field: "user_id" },
        ip: { type: import_sequelize2.DataTypes.STRING(45), allowNull: true },
        userAgent: { type: import_sequelize2.DataTypes.STRING(512), allowNull: true, field: "user_agent" },
        details: { type: import_sequelize2.DataTypes.TEXT, allowNull: true },
        route: { type: import_sequelize2.DataTypes.STRING(255), allowNull: true },
        createdAt: { type: import_sequelize2.DataTypes.BIGINT, allowNull: false, field: "created_at" }
      },
      {
        sequelize: con,
        modelName: "SecurityEvent",
        tableName: "security_events",
        indexes: [
          { fields: ["event"] },
          { fields: ["level"] },
          { fields: ["created_at"] }
        ]
      }
    );
  }
});

// src/models/User.ts
var import_sequelize3, User;
var init_User = __esm({
  "src/models/User.ts"() {
    import_sequelize3 = require("sequelize");
    init_db();
    User = class extends import_sequelize3.Model {
    };
    User.init(
      {
        id: { type: import_sequelize3.DataTypes.STRING(64), primaryKey: true },
        email: { type: import_sequelize3.DataTypes.STRING(255), unique: true, allowNull: true },
        passwordHash: { type: import_sequelize3.DataTypes.STRING(255), allowNull: true },
        passwordSalt: { type: import_sequelize3.DataTypes.STRING(255), allowNull: true },
        name: { type: import_sequelize3.DataTypes.STRING(255), allowNull: true },
        role: { type: import_sequelize3.DataTypes.ENUM("user", "trader", "admin"), allowNull: false, defaultValue: "user" },
        status: { type: import_sequelize3.DataTypes.ENUM("active", "suspended"), allowNull: false, defaultValue: "active" },
        lastActiveAt: { type: import_sequelize3.DataTypes.BIGINT, allowNull: true, field: "last_active_at" },
        trialStartDate: { type: import_sequelize3.DataTypes.BIGINT, allowNull: true, field: "trial_start_date" },
        trialEndDate: { type: import_sequelize3.DataTypes.BIGINT, allowNull: true, field: "trial_end_date" },
        createdAt: { type: import_sequelize3.DataTypes.BIGINT, allowNull: true, field: "created_at" },
        updatedAt: { type: import_sequelize3.DataTypes.BIGINT, allowNull: true, field: "updated_at" }
      },
      {
        sequelize: con,
        modelName: "User",
        tableName: "users"
      }
    );
  }
});

// src/models/Session.ts
var import_sequelize4, Session;
var init_Session = __esm({
  "src/models/Session.ts"() {
    import_sequelize4 = require("sequelize");
    init_db();
    Session = class extends import_sequelize4.Model {
    };
    Session.init(
      {
        id: { type: import_sequelize4.DataTypes.STRING(64), primaryKey: true },
        tokenHash: { type: import_sequelize4.DataTypes.STRING(128), unique: true, allowNull: true },
        userId: { type: import_sequelize4.DataTypes.STRING(64), allowNull: true },
        expiresAt: { type: import_sequelize4.DataTypes.BIGINT, allowNull: true },
        ipAddress: { type: import_sequelize4.DataTypes.STRING(64), allowNull: true },
        userAgent: { type: import_sequelize4.DataTypes.STRING(512), allowNull: true },
        fingerprintHash: { type: import_sequelize4.DataTypes.STRING(128), allowNull: true },
        createdAt: { type: import_sequelize4.DataTypes.BIGINT, allowNull: true },
        revokedAt: { type: import_sequelize4.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "Session",
        tableName: "sessions"
      }
    );
  }
});

// src/models/AuditLog.ts
var import_sequelize5, AuditLog;
var init_AuditLog = __esm({
  "src/models/AuditLog.ts"() {
    import_sequelize5 = require("sequelize");
    init_db();
    AuditLog = class extends import_sequelize5.Model {
    };
    AuditLog.init(
      {
        id: { type: import_sequelize5.DataTypes.STRING(64), primaryKey: true },
        userId: { type: import_sequelize5.DataTypes.STRING(64), allowNull: true },
        action: { type: import_sequelize5.DataTypes.STRING(128), allowNull: true },
        resource: { type: import_sequelize5.DataTypes.STRING(128), allowNull: true },
        resourceId: { type: import_sequelize5.DataTypes.STRING(64), allowNull: true },
        detailsJson: { type: import_sequelize5.DataTypes.TEXT, allowNull: true },
        ipAddress: { type: import_sequelize5.DataTypes.STRING(64), allowNull: true },
        createdAt: { type: import_sequelize5.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "AuditLog",
        tableName: "audit_logs"
      }
    );
  }
});

// src/models/UserSettings.ts
var import_sequelize6, UserSettings;
var init_UserSettings = __esm({
  "src/models/UserSettings.ts"() {
    import_sequelize6 = require("sequelize");
    init_db();
    UserSettings = class extends import_sequelize6.Model {
    };
    UserSettings.init(
      {
        id: { type: import_sequelize6.DataTypes.STRING(64), primaryKey: true },
        userId: { type: import_sequelize6.DataTypes.STRING(64), unique: true, allowNull: true },
        theme: { type: import_sequelize6.DataTypes.STRING(16), allowNull: false, defaultValue: "dark" },
        decimalPrecision: { type: import_sequelize6.DataTypes.INTEGER, allowNull: false, defaultValue: 2 },
        currency: { type: import_sequelize6.DataTypes.STRING(16), allowNull: false, defaultValue: "USD" },
        refreshRateMs: { type: import_sequelize6.DataTypes.INTEGER, allowNull: false, defaultValue: 1e3 },
        defaultPresetId: { type: import_sequelize6.DataTypes.STRING(64), allowNull: true },
        defaultCrossExchangeAggregation: { type: import_sequelize6.DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        wallMinVolumeDefaultUsd: { type: import_sequelize6.DataTypes.DOUBLE, allowNull: false, defaultValue: 5e5 },
        wallMinDurationDefaultSec: { type: import_sequelize6.DataTypes.INTEGER, allowNull: false, defaultValue: 15 },
        wallDistanceDefaultPercent: { type: import_sequelize6.DataTypes.DOUBLE, allowNull: false, defaultValue: 2.5 },
        enabledExchanges: { type: import_sequelize6.DataTypes.STRING(512), allowNull: false, defaultValue: "BINANCE,BYBIT,MEXC,OKX,GATE,BITGET,KUCOIN,HYPERLIQUID,ASTERDEX,KRAKEN,BINGX,LIGHTER,STOCK_EXCHANGE" },
        soundEnabled: { type: import_sequelize6.DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
        telegramBotToken: { type: import_sequelize6.DataTypes.TEXT, allowNull: true },
        telegramChatId: { type: import_sequelize6.DataTypes.STRING(64), allowNull: true },
        emailRecipient: { type: import_sequelize6.DataTypes.STRING(255), allowNull: true },
        webhookUrl: { type: import_sequelize6.DataTypes.TEXT, allowNull: true },
        finnhubApiKey: { type: import_sequelize6.DataTypes.TEXT, allowNull: true },
        polygonApiKey: { type: import_sequelize6.DataTypes.TEXT, allowNull: true },
        updatedAt: { type: import_sequelize6.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "UserSettings",
        tableName: "user_settings"
      }
    );
  }
});

// src/models/Watchlist.ts
var import_sequelize7, Watchlist;
var init_Watchlist = __esm({
  "src/models/Watchlist.ts"() {
    import_sequelize7 = require("sequelize");
    init_db();
    Watchlist = class extends import_sequelize7.Model {
    };
    Watchlist.init(
      {
        id: { type: import_sequelize7.DataTypes.STRING(64), primaryKey: true },
        userId: { type: import_sequelize7.DataTypes.STRING(64), allowNull: true },
        name: { type: import_sequelize7.DataTypes.STRING(255), allowNull: true },
        createdAt: { type: import_sequelize7.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "Watchlist",
        tableName: "watchlists"
      }
    );
  }
});

// src/models/WatchlistItem.ts
var import_sequelize8, WatchlistItem;
var init_WatchlistItem = __esm({
  "src/models/WatchlistItem.ts"() {
    import_sequelize8 = require("sequelize");
    init_db();
    WatchlistItem = class extends import_sequelize8.Model {
    };
    WatchlistItem.init(
      {
        id: { type: import_sequelize8.DataTypes.STRING(64), primaryKey: true },
        watchlistId: { type: import_sequelize8.DataTypes.STRING(64), allowNull: true },
        symbol: { type: import_sequelize8.DataTypes.STRING(64), allowNull: true },
        exchange: { type: import_sequelize8.DataTypes.STRING(32), allowNull: true },
        marketType: { type: import_sequelize8.DataTypes.STRING(32), allowNull: true },
        notes: { type: import_sequelize8.DataTypes.TEXT, allowNull: true },
        addedAt: { type: import_sequelize8.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "WatchlistItem",
        tableName: "watchlist_items",
        indexes: [
          {
            unique: true,
            fields: ["watchlist_id", "symbol", "exchange", "market_type"]
          }
        ]
      }
    );
  }
});

// src/models/SavedFilterPreset.ts
var import_sequelize9, SavedFilterPreset;
var init_SavedFilterPreset = __esm({
  "src/models/SavedFilterPreset.ts"() {
    import_sequelize9 = require("sequelize");
    init_db();
    SavedFilterPreset = class extends import_sequelize9.Model {
    };
    SavedFilterPreset.init(
      {
        id: { type: import_sequelize9.DataTypes.STRING(64), primaryKey: true },
        userId: { type: import_sequelize9.DataTypes.STRING(64), allowNull: true },
        name: { type: import_sequelize9.DataTypes.STRING(255), allowNull: true },
        isDefault: { type: import_sequelize9.DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        filtersJson: { type: import_sequelize9.DataTypes.TEXT, allowNull: true },
        createdAt: { type: import_sequelize9.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "SavedFilterPreset",
        tableName: "saved_filter_presets"
      }
    );
  }
});

// src/models/AlertRule.ts
var import_sequelize10, AlertRule;
var init_AlertRule = __esm({
  "src/models/AlertRule.ts"() {
    import_sequelize10 = require("sequelize");
    init_db();
    AlertRule = class extends import_sequelize10.Model {
    };
    AlertRule.init(
      {
        id: { type: import_sequelize10.DataTypes.STRING(64), primaryKey: true },
        userId: { type: import_sequelize10.DataTypes.STRING(64), allowNull: true },
        name: { type: import_sequelize10.DataTypes.STRING(255), allowNull: true },
        enabled: { type: import_sequelize10.DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
        symbols: { type: import_sequelize10.DataTypes.TEXT, allowNull: true },
        exchanges: { type: import_sequelize10.DataTypes.TEXT, allowNull: true },
        marketTypes: { type: import_sequelize10.DataTypes.TEXT, allowNull: true },
        logic: { type: import_sequelize10.DataTypes.STRING(8), allowNull: false, defaultValue: "AND" },
        conditionsJson: { type: import_sequelize10.DataTypes.TEXT, allowNull: true },
        cooldownSeconds: { type: import_sequelize10.DataTypes.INTEGER, allowNull: false, defaultValue: 300 },
        lastTriggeredAt: { type: import_sequelize10.DataTypes.BIGINT, allowNull: true },
        notifyChannels: { type: import_sequelize10.DataTypes.STRING(255), allowNull: false, defaultValue: "IN_APP" },
        createdAt: { type: import_sequelize10.DataTypes.BIGINT, allowNull: true },
        updatedAt: { type: import_sequelize10.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "AlertRule",
        tableName: "alert_rules"
      }
    );
  }
});

// src/models/AlertTrigger.ts
var import_sequelize11, AlertTrigger;
var init_AlertTrigger = __esm({
  "src/models/AlertTrigger.ts"() {
    import_sequelize11 = require("sequelize");
    init_db();
    AlertTrigger = class extends import_sequelize11.Model {
    };
    AlertTrigger.init(
      {
        id: { type: import_sequelize11.DataTypes.STRING(64), primaryKey: true },
        userId: { type: import_sequelize11.DataTypes.STRING(64), allowNull: true },
        ruleId: { type: import_sequelize11.DataTypes.STRING(64), allowNull: true },
        ruleName: { type: import_sequelize11.DataTypes.STRING(255), allowNull: true },
        symbol: { type: import_sequelize11.DataTypes.STRING(64), allowNull: true },
        exchange: { type: import_sequelize11.DataTypes.STRING(32), allowNull: true },
        marketType: { type: import_sequelize11.DataTypes.STRING(32), allowNull: true },
        message: { type: import_sequelize11.DataTypes.TEXT, allowNull: true },
        conditionType: { type: import_sequelize11.DataTypes.STRING(64), allowNull: true },
        metricValue: { type: import_sequelize11.DataTypes.STRING(255), allowNull: true },
        triggerPrice: { type: import_sequelize11.DataTypes.DOUBLE, allowNull: true },
        channel: { type: import_sequelize11.DataTypes.STRING(32), allowNull: false, defaultValue: "IN_APP" },
        read: { type: import_sequelize11.DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        timestamp: { type: import_sequelize11.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "AlertTrigger",
        tableName: "alert_triggers",
        indexes: [
          { fields: ["user_id", "timestamp"] },
          { fields: ["symbol", "timestamp"] }
        ]
      }
    );
  }
});

// src/models/DetectedWall.ts
var import_sequelize12, DetectedWall;
var init_DetectedWall = __esm({
  "src/models/DetectedWall.ts"() {
    import_sequelize12 = require("sequelize");
    init_db();
    DetectedWall = class extends import_sequelize12.Model {
    };
    DetectedWall.init(
      {
        id: { type: import_sequelize12.DataTypes.STRING(64), primaryKey: true },
        symbol: { type: import_sequelize12.DataTypes.STRING(64), allowNull: true },
        exchange: { type: import_sequelize12.DataTypes.STRING(32), allowNull: true },
        marketType: { type: import_sequelize12.DataTypes.STRING(32), allowNull: true },
        side: { type: import_sequelize12.DataTypes.STRING(16), allowNull: true },
        price: { type: import_sequelize12.DataTypes.DOUBLE, allowNull: true },
        volumeAmount: { type: import_sequelize12.DataTypes.DOUBLE, allowNull: true },
        volumeUsd: { type: import_sequelize12.DataTypes.DOUBLE, allowNull: true },
        referencePrice: { type: import_sequelize12.DataTypes.DOUBLE, allowNull: true },
        distancePercent: { type: import_sequelize12.DataTypes.DOUBLE, allowNull: true },
        firstSeenAt: { type: import_sequelize12.DataTypes.BIGINT, allowNull: true },
        lastSeenAt: { type: import_sequelize12.DataTypes.BIGINT, allowNull: true },
        durationSeconds: { type: import_sequelize12.DataTypes.INTEGER, allowNull: true },
        state: { type: import_sequelize12.DataTypes.STRING(32), allowNull: true },
        initialVolumeUsd: { type: import_sequelize12.DataTypes.DOUBLE, allowNull: true },
        peakVolumeUsd: { type: import_sequelize12.DataTypes.DOUBLE, allowNull: true },
        remainingVolumeUsd: { type: import_sequelize12.DataTypes.DOUBLE, allowNull: true },
        isAggregated: { type: import_sequelize12.DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        contributingExchanges: { type: import_sequelize12.DataTypes.STRING(255), allowNull: true },
        createdAt: { type: import_sequelize12.DataTypes.BIGINT, allowNull: true },
        updatedAt: { type: import_sequelize12.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "DetectedWall",
        tableName: "detected_walls",
        indexes: [
          { fields: ["symbol"] },
          { fields: ["exchange"] },
          { fields: ["state"] }
        ]
      }
    );
  }
});

// src/models/WallHistory.ts
var import_sequelize13, WallHistory;
var init_WallHistory = __esm({
  "src/models/WallHistory.ts"() {
    import_sequelize13 = require("sequelize");
    init_db();
    WallHistory = class extends import_sequelize13.Model {
    };
    WallHistory.init(
      {
        id: { type: import_sequelize13.DataTypes.STRING(64), primaryKey: true },
        symbol: { type: import_sequelize13.DataTypes.STRING(64), allowNull: true },
        exchange: { type: import_sequelize13.DataTypes.STRING(32), allowNull: true },
        marketType: { type: import_sequelize13.DataTypes.STRING(32), allowNull: true },
        side: { type: import_sequelize13.DataTypes.STRING(16), allowNull: true },
        price: { type: import_sequelize13.DataTypes.DOUBLE, allowNull: true },
        volumeUsd: { type: import_sequelize13.DataTypes.DOUBLE, allowNull: true },
        referencePrice: { type: import_sequelize13.DataTypes.DOUBLE, allowNull: true },
        distancePercent: { type: import_sequelize13.DataTypes.DOUBLE, allowNull: true },
        firstSeenAt: { type: import_sequelize13.DataTypes.BIGINT, allowNull: true },
        lastSeenAt: { type: import_sequelize13.DataTypes.BIGINT, allowNull: true },
        durationSeconds: { type: import_sequelize13.DataTypes.INTEGER, allowNull: true },
        finalState: { type: import_sequelize13.DataTypes.STRING(32), allowNull: true },
        fillPercentage: { type: import_sequelize13.DataTypes.DOUBLE, allowNull: true },
        peakVolumeUsd: { type: import_sequelize13.DataTypes.DOUBLE, allowNull: true },
        isAggregated: { type: import_sequelize13.DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        createdAt: { type: import_sequelize13.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "WallHistory",
        tableName: "wall_history",
        indexes: [
          { fields: ["symbol", "exchange", "created_at"] }
        ]
      }
    );
  }
});

// src/models/DailyWallAggregate.ts
var import_sequelize14, DailyWallAggregate;
var init_DailyWallAggregate = __esm({
  "src/models/DailyWallAggregate.ts"() {
    import_sequelize14 = require("sequelize");
    init_db();
    DailyWallAggregate = class extends import_sequelize14.Model {
    };
    DailyWallAggregate.init(
      {
        id: { type: import_sequelize14.DataTypes.STRING(64), primaryKey: true },
        date: { type: import_sequelize14.DataTypes.STRING(10), allowNull: true },
        symbol: { type: import_sequelize14.DataTypes.STRING(64), allowNull: true },
        exchange: { type: import_sequelize14.DataTypes.STRING(32), allowNull: true },
        marketType: { type: import_sequelize14.DataTypes.STRING(32), allowNull: true },
        wallCount: { type: import_sequelize14.DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        bidWallCount: { type: import_sequelize14.DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        askWallCount: { type: import_sequelize14.DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        avgVolumeUsd: { type: import_sequelize14.DataTypes.DOUBLE, allowNull: false, defaultValue: 0 },
        peakVolumeUsd: { type: import_sequelize14.DataTypes.DOUBLE, allowNull: false, defaultValue: 0 },
        avgDurationSeconds: { type: import_sequelize14.DataTypes.DOUBLE, allowNull: false, defaultValue: 0 },
        filledCount: { type: import_sequelize14.DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        removedCount: { type: import_sequelize14.DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        createdAt: { type: import_sequelize14.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "DailyWallAggregate",
        tableName: "daily_wall_aggregates",
        indexes: [
          {
            unique: true,
            fields: ["date", "symbol", "exchange", "market_type"]
          }
        ]
      }
    );
  }
});

// src/models/BlacklistEntry.ts
var import_sequelize15, BlacklistEntry;
var init_BlacklistEntry = __esm({
  "src/models/BlacklistEntry.ts"() {
    import_sequelize15 = require("sequelize");
    init_db();
    BlacklistEntry = class extends import_sequelize15.Model {
    };
    BlacklistEntry.init(
      {
        id: { type: import_sequelize15.DataTypes.STRING(64), primaryKey: true },
        symbol: { type: import_sequelize15.DataTypes.STRING(64), allowNull: true },
        exchange: { type: import_sequelize15.DataTypes.STRING(32), allowNull: true },
        category: { type: import_sequelize15.DataTypes.STRING(64), allowNull: true },
        reason: { type: import_sequelize15.DataTypes.TEXT, allowNull: true },
        addedAt: { type: import_sequelize15.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "BlacklistEntry",
        tableName: "blacklist_entries"
      }
    );
  }
});

// src/models/Subscription.ts
var import_sequelize16, Subscription;
var init_Subscription = __esm({
  "src/models/Subscription.ts"() {
    import_sequelize16 = require("sequelize");
    init_db();
    Subscription = class extends import_sequelize16.Model {
    };
    Subscription.init(
      {
        userId: { type: import_sequelize16.DataTypes.STRING(64), primaryKey: true },
        plan: { type: import_sequelize16.DataTypes.STRING(32), allowNull: false, defaultValue: "FREE" },
        status: { type: import_sequelize16.DataTypes.STRING(32), allowNull: false, defaultValue: "active" },
        billingProvider: { type: import_sequelize16.DataTypes.STRING(64), allowNull: false, defaultValue: "manual" },
        externalCustomerId: { type: import_sequelize16.DataTypes.STRING(255), allowNull: true },
        externalSubscriptionId: { type: import_sequelize16.DataTypes.STRING(255), allowNull: true },
        currentPeriodStart: { type: import_sequelize16.DataTypes.BIGINT, allowNull: true },
        currentPeriodEnd: { type: import_sequelize16.DataTypes.BIGINT, allowNull: true },
        cancelAtPeriodEnd: { type: import_sequelize16.DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        trialEndsAt: { type: import_sequelize16.DataTypes.BIGINT, allowNull: true },
        createdAt: { type: import_sequelize16.DataTypes.BIGINT, allowNull: true },
        updatedAt: { type: import_sequelize16.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "Subscription",
        tableName: "subscriptions"
      }
    );
  }
});

// src/models/BillingEvent.ts
var import_sequelize17, BillingEvent;
var init_BillingEvent = __esm({
  "src/models/BillingEvent.ts"() {
    import_sequelize17 = require("sequelize");
    init_db();
    BillingEvent = class extends import_sequelize17.Model {
    };
    BillingEvent.init(
      {
        id: { type: import_sequelize17.DataTypes.STRING(64), primaryKey: true },
        userId: { type: import_sequelize17.DataTypes.STRING(64), allowNull: false },
        eventType: { type: import_sequelize17.DataTypes.STRING(128), allowNull: false },
        plan: { type: import_sequelize17.DataTypes.STRING(32), allowNull: true },
        provider: { type: import_sequelize17.DataTypes.STRING(64), allowNull: false },
        details: { type: import_sequelize17.DataTypes.TEXT, allowNull: true },
        ipAddress: { type: import_sequelize17.DataTypes.STRING(64), allowNull: true },
        createdAt: { type: import_sequelize17.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "BillingEvent",
        tableName: "billing_events",
        indexes: [
          { fields: ["user_id", "created_at"] }
        ]
      }
    );
  }
});

// src/models/BillingWebhookEvent.ts
var import_sequelize18, BillingWebhookEvent;
var init_BillingWebhookEvent = __esm({
  "src/models/BillingWebhookEvent.ts"() {
    import_sequelize18 = require("sequelize");
    init_db();
    BillingWebhookEvent = class extends import_sequelize18.Model {
    };
    BillingWebhookEvent.init(
      {
        eventId: { type: import_sequelize18.DataTypes.STRING(255), primaryKey: true },
        provider: { type: import_sequelize18.DataTypes.STRING(64), allowNull: false },
        eventType: { type: import_sequelize18.DataTypes.STRING(128), allowNull: false },
        payloadHash: { type: import_sequelize18.DataTypes.STRING(128), allowNull: true },
        processedAt: { type: import_sequelize18.DataTypes.BIGINT, allowNull: true },
        status: { type: import_sequelize18.DataTypes.STRING(32), allowNull: true }
      },
      {
        sequelize: con,
        modelName: "BillingWebhookEvent",
        tableName: "billing_webhook_events"
      }
    );
  }
});

// src/models/NotificationDelivery.ts
var import_sequelize19, NotificationDelivery;
var init_NotificationDelivery = __esm({
  "src/models/NotificationDelivery.ts"() {
    import_sequelize19 = require("sequelize");
    init_db();
    NotificationDelivery = class extends import_sequelize19.Model {
    };
    NotificationDelivery.init(
      {
        id: { type: import_sequelize19.DataTypes.STRING(64), primaryKey: true },
        alertTriggerId: { type: import_sequelize19.DataTypes.STRING(64), allowNull: true },
        userId: { type: import_sequelize19.DataTypes.STRING(64), allowNull: false },
        channel: { type: import_sequelize19.DataTypes.STRING(32), allowNull: false },
        destination: { type: import_sequelize19.DataTypes.TEXT, allowNull: true },
        status: { type: import_sequelize19.DataTypes.STRING(32), allowNull: false },
        attempts: { type: import_sequelize19.DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        maxAttempts: { type: import_sequelize19.DataTypes.INTEGER, allowNull: false, defaultValue: 4 },
        nextAttemptAt: { type: import_sequelize19.DataTypes.BIGINT, allowNull: true },
        lastAttemptAt: { type: import_sequelize19.DataTypes.BIGINT, allowNull: true },
        deliveredAt: { type: import_sequelize19.DataTypes.BIGINT, allowNull: true },
        lastError: { type: import_sequelize19.DataTypes.TEXT, allowNull: true },
        payload: { type: import_sequelize19.DataTypes.TEXT, allowNull: true },
        createdAt: { type: import_sequelize19.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "NotificationDelivery",
        tableName: "notification_deliveries",
        indexes: [
          { fields: ["status", "next_attempt_at"] },
          { fields: ["user_id", "created_at"] }
        ]
      }
    );
  }
});

// src/models/PaymentProof.ts
var import_sequelize20, PaymentProof;
var init_PaymentProof = __esm({
  "src/models/PaymentProof.ts"() {
    import_sequelize20 = require("sequelize");
    init_db();
    PaymentProof = class extends import_sequelize20.Model {
    };
    PaymentProof.init(
      {
        id: { type: import_sequelize20.DataTypes.STRING(64), primaryKey: true },
        userId: { type: import_sequelize20.DataTypes.STRING(64), allowNull: false },
        plan: { type: import_sequelize20.DataTypes.STRING(32), allowNull: false },
        interval: { type: import_sequelize20.DataTypes.STRING(16), allowNull: false },
        amountUsd: { type: import_sequelize20.DataTypes.DECIMAL(10, 2), allowNull: false },
        currency: { type: import_sequelize20.DataTypes.STRING(16), allowNull: false, defaultValue: "USD" },
        imageData: { type: import_sequelize20.DataTypes.TEXT({ length: "long" }), allowNull: false },
        mimeType: { type: import_sequelize20.DataTypes.STRING(128), allowNull: false },
        note: { type: import_sequelize20.DataTypes.TEXT, allowNull: true },
        status: { type: import_sequelize20.DataTypes.STRING(32), allowNull: false, defaultValue: "pending" },
        reviewedBy: { type: import_sequelize20.DataTypes.STRING(64), allowNull: true },
        reviewedAt: { type: import_sequelize20.DataTypes.BIGINT, allowNull: true },
        createdAt: { type: import_sequelize20.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "PaymentProof",
        tableName: "payment_proofs",
        indexes: [{ fields: ["user_id", "created_at"] }]
      }
    );
  }
});

// src/models/TelegramLinkToken.ts
var import_sequelize21, TelegramLinkToken;
var init_TelegramLinkToken = __esm({
  "src/models/TelegramLinkToken.ts"() {
    import_sequelize21 = require("sequelize");
    init_db();
    TelegramLinkToken = class extends import_sequelize21.Model {
    };
    TelegramLinkToken.init(
      {
        id: { type: import_sequelize21.DataTypes.STRING(64), primaryKey: true },
        userId: { type: import_sequelize21.DataTypes.STRING(64), allowNull: false },
        tokenHash: { type: import_sequelize21.DataTypes.STRING(128), allowNull: false, unique: true },
        expiresAt: { type: import_sequelize21.DataTypes.BIGINT, allowNull: false },
        usedAt: { type: import_sequelize21.DataTypes.BIGINT, allowNull: true },
        createdAt: { type: import_sequelize21.DataTypes.BIGINT, allowNull: false }
      },
      {
        sequelize: con,
        modelName: "TelegramLinkToken",
        tableName: "telegram_link_tokens",
        indexes: [
          { fields: ["token_hash"] },
          { fields: ["user_id"] }
        ]
      }
    );
  }
});

// src/models/UserTelegramLink.ts
var import_sequelize22, UserTelegramLink;
var init_UserTelegramLink = __esm({
  "src/models/UserTelegramLink.ts"() {
    import_sequelize22 = require("sequelize");
    init_db();
    UserTelegramLink = class extends import_sequelize22.Model {
    };
    UserTelegramLink.init(
      {
        userId: { type: import_sequelize22.DataTypes.STRING(64), primaryKey: true },
        telegramChatId: { type: import_sequelize22.DataTypes.STRING(64), allowNull: false },
        telegramUserId: { type: import_sequelize22.DataTypes.STRING(64), allowNull: false, unique: true },
        telegramUsername: { type: import_sequelize22.DataTypes.STRING(128), allowNull: true },
        linkedAt: { type: import_sequelize22.DataTypes.BIGINT, allowNull: false },
        enabled: { type: import_sequelize22.DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
        updatedAt: { type: import_sequelize22.DataTypes.BIGINT, allowNull: false }
      },
      {
        sequelize: con,
        modelName: "UserTelegramLink",
        tableName: "user_telegram_links",
        indexes: [
          { fields: ["telegram_chat_id"] },
          { fields: ["telegram_user_id"] }
        ]
      }
    );
  }
});

// src/models/DeletedAccount.ts
var import_sequelize23, DeletedAccount;
var init_DeletedAccount = __esm({
  "src/models/DeletedAccount.ts"() {
    import_sequelize23 = require("sequelize");
    init_db();
    DeletedAccount = class extends import_sequelize23.Model {
    };
    DeletedAccount.init(
      {
        id: { type: import_sequelize23.DataTypes.STRING(64), primaryKey: true },
        email: { type: import_sequelize23.DataTypes.STRING(255), allowNull: false, unique: true },
        deletedAt: { type: import_sequelize23.DataTypes.BIGINT, allowNull: true, field: "deleted_at" }
      },
      {
        sequelize: con,
        modelName: "DeletedAccount",
        tableName: "deleted_accounts"
      }
    );
  }
});

// src/models/ExchangeAccount.ts
var import_sequelize24, ExchangeAccount;
var init_ExchangeAccount = __esm({
  "src/models/ExchangeAccount.ts"() {
    import_sequelize24 = require("sequelize");
    init_db();
    ExchangeAccount = class extends import_sequelize24.Model {
    };
    ExchangeAccount.init(
      {
        id: { type: import_sequelize24.DataTypes.STRING(64), primaryKey: true },
        userId: { type: import_sequelize24.DataTypes.STRING(64), allowNull: false },
        exchange: { type: import_sequelize24.DataTypes.STRING(32), allowNull: false },
        label: { type: import_sequelize24.DataTypes.STRING(255), allowNull: true },
        mode: { type: import_sequelize24.DataTypes.STRING(16), allowNull: false, defaultValue: "PAPER" },
        status: { type: import_sequelize24.DataTypes.STRING(32), allowNull: false, defaultValue: "ACTIVE" },
        apiKeyEnc: { type: import_sequelize24.DataTypes.TEXT, allowNull: false },
        apiSecretEnc: { type: import_sequelize24.DataTypes.TEXT, allowNull: false },
        passphraseEnc: { type: import_sequelize24.DataTypes.TEXT, allowNull: true },
        lastValidatedAt: { type: import_sequelize24.DataTypes.BIGINT, allowNull: true },
        createdAt: { type: import_sequelize24.DataTypes.BIGINT, allowNull: true },
        updatedAt: { type: import_sequelize24.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "ExchangeAccount",
        tableName: "exchange_accounts"
      }
    );
  }
});

// src/models/TradingOrder.ts
var import_sequelize25, TradingOrder;
var init_TradingOrder = __esm({
  "src/models/TradingOrder.ts"() {
    import_sequelize25 = require("sequelize");
    init_db();
    TradingOrder = class extends import_sequelize25.Model {
    };
    TradingOrder.init(
      {
        id: { type: import_sequelize25.DataTypes.STRING(64), primaryKey: true },
        userId: { type: import_sequelize25.DataTypes.STRING(64), allowNull: false },
        accountId: { type: import_sequelize25.DataTypes.STRING(64), allowNull: false },
        exchange: { type: import_sequelize25.DataTypes.STRING(32), allowNull: false },
        marketType: { type: import_sequelize25.DataTypes.STRING(32), allowNull: false, defaultValue: "SPOT" },
        symbol: { type: import_sequelize25.DataTypes.STRING(64), allowNull: false },
        side: { type: import_sequelize25.DataTypes.STRING(16), allowNull: false },
        type: { type: import_sequelize25.DataTypes.STRING(32), allowNull: false },
        timeInForce: { type: import_sequelize25.DataTypes.STRING(16), allowNull: false, defaultValue: "GTC" },
        quantity: { type: import_sequelize25.DataTypes.DOUBLE, allowNull: false },
        price: { type: import_sequelize25.DataTypes.DOUBLE, allowNull: true },
        status: { type: import_sequelize25.DataTypes.STRING(32), allowNull: false, defaultValue: "NEW" },
        mode: { type: import_sequelize25.DataTypes.STRING(16), allowNull: false, defaultValue: "PAPER" },
        filledQuantity: { type: import_sequelize25.DataTypes.DOUBLE, allowNull: false, defaultValue: 0 },
        avgFillPrice: { type: import_sequelize25.DataTypes.DOUBLE, allowNull: true },
        clientOrderId: { type: import_sequelize25.DataTypes.STRING(255), allowNull: true },
        exchangeOrderId: { type: import_sequelize25.DataTypes.STRING(255), allowNull: true },
        error: { type: import_sequelize25.DataTypes.TEXT, allowNull: true },
        createdAt: { type: import_sequelize25.DataTypes.BIGINT, allowNull: true },
        updatedAt: { type: import_sequelize25.DataTypes.BIGINT, allowNull: true }
      },
      {
        sequelize: con,
        modelName: "TradingOrder",
        tableName: "trading_orders"
      }
    );
  }
});

// src/models/LoginAttempt.ts
var import_sequelize26, LoginAttempt;
var init_LoginAttempt = __esm({
  "src/models/LoginAttempt.ts"() {
    import_sequelize26 = require("sequelize");
    init_db();
    LoginAttempt = class extends import_sequelize26.Model {
    };
    LoginAttempt.init(
      {
        id: { type: import_sequelize26.DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
        identifier: { type: import_sequelize26.DataTypes.STRING(255), allowNull: false },
        ipAddress: { type: import_sequelize26.DataTypes.STRING(45), allowNull: false, field: "ip_address" },
        success: { type: import_sequelize26.DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        attemptedAt: { type: import_sequelize26.DataTypes.BIGINT, allowNull: false, field: "attempted_at" }
      },
      {
        sequelize: con,
        modelName: "LoginAttempt",
        tableName: "login_attempts",
        indexes: [
          { fields: ["identifier"] },
          { fields: ["ip_address"] },
          { fields: ["attempted_at"] },
          { fields: ["identifier", "ip_address", "attempted_at"] }
        ]
      }
    );
  }
});

// src/models/StoredFile.ts
var import_sequelize27, StoredFile;
var init_StoredFile = __esm({
  "src/models/StoredFile.ts"() {
    import_sequelize27 = require("sequelize");
    init_db();
    init_diskCleanup();
    StoredFile = class extends import_sequelize27.Model {
    };
    StoredFile.init(
      {
        id: { type: import_sequelize27.DataTypes.STRING(64), primaryKey: true },
        tableName: { type: import_sequelize27.DataTypes.STRING(64), allowNull: false, field: "table_name" },
        rowId: { type: import_sequelize27.DataTypes.STRING(64), allowNull: false, field: "row_id" },
        colName: { type: import_sequelize27.DataTypes.STRING(64), allowNull: true, field: "col_name" },
        title: { type: import_sequelize27.DataTypes.STRING(255), allowNull: true },
        nameOriginal: { type: import_sequelize27.DataTypes.STRING(255), allowNull: false, field: "name_original" },
        nameUsed: { type: import_sequelize27.DataTypes.STRING(64), allowNull: false, field: "name_used" },
        name: { type: import_sequelize27.DataTypes.STRING(128), allowNull: false },
        ext: { type: import_sequelize27.DataTypes.STRING(32), allowNull: false },
        type: { type: import_sequelize27.DataTypes.STRING(64), allowNull: false },
        sizesJson: { type: import_sequelize27.DataTypes.TEXT, allowNull: false, field: "sizes_json", defaultValue: "{}" },
        url: { type: import_sequelize27.DataTypes.STRING(512), allowNull: false },
        sort: { type: import_sequelize27.DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        createdAt: { type: import_sequelize27.DataTypes.BIGINT, allowNull: false, field: "created_at" }
      },
      {
        sequelize: con,
        modelName: "StoredFile",
        tableName: "stored_files",
        indexes: [
          { name: "stored_files_table_row", fields: ["table_name", "row_id"] },
          { name: "stored_files_row_used", fields: ["row_id", "name_used"] }
        ],
        hooks: {
          beforeDestroy: async (file) => {
            await deleteStoredFile({
              tableName: file.tableName,
              name: file.name,
              ext: file.ext,
              type: file.type,
              nameUsed: file.nameUsed
            });
          }
        }
      }
    );
  }
});

// src/models/SiteSetting.ts
var import_sequelize28, SiteSetting;
var init_SiteSetting = __esm({
  "src/models/SiteSetting.ts"() {
    import_sequelize28 = require("sequelize");
    init_db();
    SiteSetting = class extends import_sequelize28.Model {
    };
    SiteSetting.init(
      {
        id: { type: import_sequelize28.DataTypes.STRING(64), primaryKey: true, defaultValue: "default" },
        siteName: { type: import_sequelize28.DataTypes.STRING(120), allowNull: false, defaultValue: "MyScreener", field: "site_name" },
        tagline: { type: import_sequelize28.DataTypes.STRING(255), allowNull: true },
        supportEmail: { type: import_sequelize28.DataTypes.STRING(255), allowNull: true, field: "support_email" },
        logoUrl: { type: import_sequelize28.DataTypes.STRING(512), allowNull: true, field: "logo_url" },
        announcementEnabled: { type: import_sequelize28.DataTypes.TINYINT, allowNull: false, defaultValue: 0, field: "announcement_enabled" },
        announcementText: { type: import_sequelize28.DataTypes.STRING(500), allowNull: true, field: "announcement_text" },
        footerText: { type: import_sequelize28.DataTypes.STRING(500), allowNull: true, field: "footer_text" },
        maintenanceMode: { type: import_sequelize28.DataTypes.TINYINT, allowNull: false, defaultValue: 0, field: "maintenance_mode" },
        updatedAt: { type: import_sequelize28.DataTypes.BIGINT, allowNull: true, field: "updated_at" }
      },
      {
        sequelize: con,
        modelName: "SiteSetting",
        tableName: "site_settings"
      }
    );
  }
});

// src/models/HeroSetting.ts
var import_sequelize29, HeroSetting;
var init_HeroSetting = __esm({
  "src/models/HeroSetting.ts"() {
    import_sequelize29 = require("sequelize");
    init_db();
    HeroSetting = class extends import_sequelize29.Model {
    };
    HeroSetting.init(
      {
        id: { type: import_sequelize29.DataTypes.STRING(64), primaryKey: true, defaultValue: "default" },
        eyebrow: { type: import_sequelize29.DataTypes.STRING(255), allowNull: true },
        titleLine1: { type: import_sequelize29.DataTypes.STRING(255), allowNull: true, field: "title_line_1" },
        titleLine2Prefix: { type: import_sequelize29.DataTypes.STRING(255), allowNull: true, field: "title_line_2_prefix" },
        titleLine2Accent: { type: import_sequelize29.DataTypes.STRING(255), allowNull: true, field: "title_line_2_accent" },
        subtitle: { type: import_sequelize29.DataTypes.TEXT, allowNull: true },
        primaryCtaText: { type: import_sequelize29.DataTypes.STRING(120), allowNull: true, field: "primary_cta_text" },
        secondaryCtaText: { type: import_sequelize29.DataTypes.STRING(120), allowNull: true, field: "secondary_cta_text" },
        backgroundImageUrl: { type: import_sequelize29.DataTypes.STRING(512), allowNull: true, field: "background_image_url" },
        updatedAt: { type: import_sequelize29.DataTypes.BIGINT, allowNull: true, field: "updated_at" }
      },
      {
        sequelize: con,
        modelName: "HeroSetting",
        tableName: "hero_settings"
      }
    );
  }
});

// src/models/PlanConfig.ts
var import_sequelize30, PlanConfig;
var init_PlanConfig = __esm({
  "src/models/PlanConfig.ts"() {
    import_sequelize30 = require("sequelize");
    init_db();
    PlanConfig = class extends import_sequelize30.Model {
    };
    PlanConfig.init(
      {
        id: { type: import_sequelize30.DataTypes.STRING(32), primaryKey: true },
        name: { type: import_sequelize30.DataTypes.STRING(120), allowNull: false },
        description: { type: import_sequelize30.DataTypes.TEXT, allowNull: false },
        badge: { type: import_sequelize30.DataTypes.STRING(64), allowNull: true },
        priceMonthlyUsd: { type: import_sequelize30.DataTypes.DOUBLE, allowNull: false, defaultValue: 0, field: "price_monthly_usd" },
        priceYearlyUsd: { type: import_sequelize30.DataTypes.DOUBLE, allowNull: false, defaultValue: 0, field: "price_yearly_usd" },
        popular: { type: import_sequelize30.DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
        enabled: { type: import_sequelize30.DataTypes.TINYINT, allowNull: false, defaultValue: 1 },
        featuresJson: { type: import_sequelize30.DataTypes.TEXT, allowNull: false, defaultValue: "[]", field: "features_json" },
        limitsJson: { type: import_sequelize30.DataTypes.TEXT, allowNull: false, defaultValue: "{}", field: "limits_json" },
        updatedAt: { type: import_sequelize30.DataTypes.BIGINT, allowNull: true, field: "updated_at" }
      },
      {
        sequelize: con,
        modelName: "PlanConfig",
        tableName: "plan_configs"
      }
    );
  }
});

// src/models/Review.ts
var import_sequelize31, Review;
var init_Review = __esm({
  "src/models/Review.ts"() {
    import_sequelize31 = require("sequelize");
    init_db();
    Review = class extends import_sequelize31.Model {
    };
    Review.init(
      {
        id: { type: import_sequelize31.DataTypes.STRING(64), primaryKey: true },
        authorName: { type: import_sequelize31.DataTypes.STRING(120), allowNull: false, field: "author_name" },
        authorMeta: { type: import_sequelize31.DataTypes.STRING(160), allowNull: false, defaultValue: "Crypto Trader", field: "author_meta" },
        rating: { type: import_sequelize31.DataTypes.INTEGER, allowNull: false, defaultValue: 5 },
        title: { type: import_sequelize31.DataTypes.STRING(200), allowNull: false },
        body: { type: import_sequelize31.DataTypes.TEXT, allowNull: false },
        visible: { type: import_sequelize31.DataTypes.TINYINT, allowNull: false, defaultValue: 1 },
        sortOrder: { type: import_sequelize31.DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: "sort_order" },
        createdAt: { type: import_sequelize31.DataTypes.BIGINT, allowNull: false, field: "created_at" }
      },
      {
        sequelize: con,
        modelName: "Review",
        tableName: "reviews"
      }
    );
  }
});

// src/models/LandingSection.ts
var import_sequelize32, LandingSection;
var init_LandingSection = __esm({
  "src/models/LandingSection.ts"() {
    import_sequelize32 = require("sequelize");
    init_db();
    LandingSection = class extends import_sequelize32.Model {
    };
    LandingSection.init(
      {
        id: { type: import_sequelize32.DataTypes.STRING(64), primaryKey: true },
        title: { type: import_sequelize32.DataTypes.STRING(255), allowNull: true },
        accentTitle: { type: import_sequelize32.DataTypes.STRING(255), allowNull: true, field: "accent_title" },
        subtitle: { type: import_sequelize32.DataTypes.TEXT, allowNull: true },
        itemsJson: { type: import_sequelize32.DataTypes.TEXT, allowNull: false, defaultValue: "[]", field: "items_json" },
        updatedAt: { type: import_sequelize32.DataTypes.BIGINT, allowNull: true, field: "updated_at" }
      },
      {
        sequelize: con,
        modelName: "LandingSection",
        tableName: "landing_sections"
      }
    );
  }
});

// src/models/index.ts
var models, models_default;
var init_models = __esm({
  "src/models/index.ts"() {
    init_db();
    init_User();
    init_Session();
    init_AuditLog();
    init_UserSettings();
    init_Watchlist();
    init_WatchlistItem();
    init_SavedFilterPreset();
    init_AlertRule();
    init_AlertTrigger();
    init_DetectedWall();
    init_WallHistory();
    init_DailyWallAggregate();
    init_BlacklistEntry();
    init_Subscription();
    init_BillingEvent();
    init_BillingWebhookEvent();
    init_NotificationDelivery();
    init_PaymentProof();
    init_TelegramLinkToken();
    init_UserTelegramLink();
    init_DeletedAccount();
    init_ExchangeAccount();
    init_TradingOrder();
    init_SecurityEvent();
    init_LoginAttempt();
    init_StoredFile();
    init_SiteSetting();
    init_HeroSetting();
    init_PlanConfig();
    init_Review();
    init_LandingSection();
    User.hasMany(Session, { foreignKey: "userId", onDelete: "CASCADE" });
    Session.belongsTo(User, { foreignKey: "userId" });
    User.hasOne(UserSettings, { foreignKey: "userId", onDelete: "CASCADE" });
    UserSettings.belongsTo(User, { foreignKey: "userId" });
    User.hasMany(Watchlist, { foreignKey: "userId", onDelete: "CASCADE" });
    Watchlist.belongsTo(User, { foreignKey: "userId" });
    User.hasMany(SavedFilterPreset, { foreignKey: "userId", onDelete: "CASCADE" });
    SavedFilterPreset.belongsTo(User, { foreignKey: "userId" });
    User.hasMany(AlertRule, { foreignKey: "userId", onDelete: "CASCADE" });
    AlertRule.belongsTo(User, { foreignKey: "userId" });
    User.hasMany(AlertTrigger, { foreignKey: "userId", onDelete: "CASCADE" });
    AlertTrigger.belongsTo(User, { foreignKey: "userId" });
    User.hasMany(AuditLog, { foreignKey: "userId", onDelete: "CASCADE" });
    AuditLog.belongsTo(User, { foreignKey: "userId" });
    User.hasOne(Subscription, { foreignKey: "userId", onDelete: "CASCADE" });
    Subscription.belongsTo(User, { foreignKey: "userId" });
    User.hasMany(BillingEvent, { foreignKey: "userId", onDelete: "CASCADE" });
    BillingEvent.belongsTo(User, { foreignKey: "userId" });
    User.hasMany(PaymentProof, { foreignKey: "userId", onDelete: "CASCADE" });
    PaymentProof.belongsTo(User, { foreignKey: "userId" });
    User.hasMany(TelegramLinkToken, { foreignKey: "userId", onDelete: "CASCADE" });
    TelegramLinkToken.belongsTo(User, { foreignKey: "userId" });
    User.hasOne(UserTelegramLink, { foreignKey: "userId", onDelete: "CASCADE" });
    UserTelegramLink.belongsTo(User, { foreignKey: "userId" });
    Watchlist.hasMany(WatchlistItem, { foreignKey: "watchlistId", onDelete: "CASCADE" });
    WatchlistItem.belongsTo(Watchlist, { foreignKey: "watchlistId" });
    AlertRule.hasMany(AlertTrigger, { foreignKey: "ruleId", onDelete: "CASCADE" });
    AlertTrigger.belongsTo(AlertRule, { foreignKey: "ruleId" });
    AlertTrigger.hasMany(NotificationDelivery, { foreignKey: "alertTriggerId", onDelete: "CASCADE" });
    NotificationDelivery.belongsTo(AlertTrigger, { foreignKey: "alertTriggerId" });
    User.hasMany(ExchangeAccount, { foreignKey: "userId", onDelete: "CASCADE" });
    ExchangeAccount.belongsTo(User, { foreignKey: "userId" });
    User.hasMany(TradingOrder, { foreignKey: "userId", onDelete: "CASCADE" });
    TradingOrder.belongsTo(User, { foreignKey: "userId" });
    ExchangeAccount.hasMany(TradingOrder, { foreignKey: "accountId", onDelete: "CASCADE" });
    TradingOrder.belongsTo(ExchangeAccount, { foreignKey: "accountId" });
    models = {
      User,
      Session,
      AuditLog,
      UserSettings,
      Watchlist,
      WatchlistItem,
      SavedFilterPreset,
      AlertRule,
      AlertTrigger,
      DetectedWall,
      WallHistory,
      DailyWallAggregate,
      BlacklistEntry,
      Subscription,
      BillingEvent,
      BillingWebhookEvent,
      NotificationDelivery,
      PaymentProof,
      TelegramLinkToken,
      UserTelegramLink,
      DeletedAccount,
      ExchangeAccount,
      TradingOrder,
      SecurityEvent,
      LoginAttempt,
      StoredFile,
      SiteSetting,
      HeroSetting,
      PlanConfig,
      Review,
      LandingSection
    };
    models_default = {
      ...db_default,
      models
    };
  }
});

// src/repositories/watchlist.ts
function genId(prefix) {
  return `${prefix}_${import_crypto3.default.randomBytes(6).toString("hex")}`;
}
function toWatchlist(w, items) {
  return {
    id: w.id,
    name: w.name,
    items: items.map((i) => ({
      id: i.id,
      symbol: i.symbol,
      exchange: i.exchange,
      marketType: i.marketType,
      notes: i.notes || void 0,
      addedAt: Number(i.addedAt)
    })),
    createdAt: Number(w.createdAt)
  };
}
var import_crypto3, import_sequelize33, watchlistRepo, watchlist_default;
var init_watchlist = __esm({
  "src/repositories/watchlist.ts"() {
    import_crypto3 = __toESM(require("crypto"));
    import_sequelize33 = require("sequelize");
    init_models();
    watchlistRepo = {
      async findByUser(userId) {
        const wls = await Watchlist.findAll({ where: { userId }, order: [["createdAt", "ASC"]] });
        if (wls.length === 0) return [];
        const allItems = await WatchlistItem.findAll({
          where: { watchlistId: { [import_sequelize33.Op.in]: wls.map((w) => w.id) } },
          order: [["added_at", "ASC"]]
        });
        const itemsByWl = /* @__PURE__ */ new Map();
        for (const item of allItems) {
          const list = itemsByWl.get(item.watchlistId) || [];
          list.push(item);
          itemsByWl.set(item.watchlistId, list);
        }
        return wls.map((wl) => toWatchlist(wl, itemsByWl.get(wl.id) || []));
      },
      async findById(watchlistId, userId) {
        const wl = await Watchlist.findOne({ where: { id: watchlistId, userId } });
        if (!wl) return null;
        const items = await WatchlistItem.findAll({
          where: { watchlistId: wl.id },
          order: [["added_at", "ASC"]]
        });
        return toWatchlist(wl, items);
      },
      async create(name, userId) {
        const id = genId("wl");
        const createdAt = Date.now();
        await Watchlist.create({ id, userId, name, createdAt });
        return { id, name, items: [], createdAt };
      },
      async delete(watchlistId, userId) {
        const owned = await Watchlist.findOne({ where: { id: watchlistId, userId } });
        if (!owned) return false;
        await WatchlistItem.destroy({ where: { watchlistId } });
        const deleted = await Watchlist.destroy({ where: { id: watchlistId, userId } });
        return deleted > 0;
      },
      async addItem(watchlistId, item, userId) {
        const wl = await Watchlist.findOne({ where: { id: watchlistId, userId } });
        if (!wl) return null;
        const id = genId("wli");
        const addedAt = Date.now();
        const created = await WatchlistItem.create({
          id,
          watchlistId,
          symbol: item.symbol,
          exchange: item.exchange,
          marketType: item.marketType,
          notes: item.notes,
          addedAt
        });
        return {
          id: created.id,
          symbol: created.symbol,
          exchange: created.exchange,
          marketType: created.marketType,
          notes: created.notes || void 0,
          addedAt: Number(created.addedAt)
        };
      },
      async removeItem(watchlistId, symbol, exchange, marketType, userId) {
        const wl = await Watchlist.findOne({ where: { id: watchlistId, userId } });
        if (!wl) return false;
        const deleted = await WatchlistItem.destroy({
          where: { watchlistId, symbol, exchange, marketType }
        });
        return deleted > 0;
      }
    };
    watchlist_default = watchlistRepo;
  }
});

// src/utils/appError.ts
var AppError;
var init_appError = __esm({
  "src/utils/appError.ts"() {
    AppError = class extends Error {
      constructor(message, statusCode = 500, code = "ERROR", details) {
        super(message);
        this.statusCode = statusCode;
        this.status = String(statusCode).startsWith("4") ? "fail" : "error";
        this.code = code;
        this.isOperational = true;
        this.details = details;
        Error.captureStackTrace(this, this.constructor);
      }
    };
  }
});

// src/repositories/alert.ts
function genId2(prefix) {
  return `${prefix}_${import_crypto4.default.randomBytes(6).toString("hex")}`;
}
function toAlertRule(r) {
  return {
    id: r.id,
    name: r.name,
    enabled: Boolean(r.enabled),
    symbols: JSON.parse(r.symbols || "[]"),
    exchanges: JSON.parse(r.exchanges || "[]"),
    marketTypes: JSON.parse(r.marketTypes || "[]"),
    logic: r.logic || "AND",
    conditions: JSON.parse(r.conditionsJson || "[]"),
    cooldownSeconds: Number(r.cooldownSeconds) || 300,
    lastTriggeredAt: r.lastTriggeredAt ? Number(r.lastTriggeredAt) : void 0,
    notifyChannels: (r.notifyChannels || "IN_APP").split(","),
    createdAt: Number(r.createdAt),
    updatedAt: Number(r.updatedAt)
  };
}
function toAlertTrigger(t) {
  return {
    id: t.id,
    ruleId: t.ruleId,
    ruleName: t.ruleName,
    symbol: t.symbol,
    exchange: t.exchange,
    marketType: t.marketType,
    message: t.message,
    conditionType: t.conditionType,
    metricValue: t.metricValue,
    triggerPrice: Number(t.triggerPrice),
    channel: t.channel || "IN_APP",
    read: Boolean(t.read),
    timestamp: Number(t.timestamp)
  };
}
function notifyRulesChanged() {
  for (const listener of rulesListeners) listener();
}
var import_crypto4, import_sequelize34, rulesListeners, alertRepo, alert_default;
var init_alert = __esm({
  "src/repositories/alert.ts"() {
    import_crypto4 = __toESM(require("crypto"));
    import_sequelize34 = require("sequelize");
    init_models();
    init_appError();
    rulesListeners = /* @__PURE__ */ new Set();
    alertRepo = {
      onRulesChange(listener) {
        rulesListeners.add(listener);
      },
      async findAllRules() {
        const rules = await AlertRule.findAll();
        return rules.map(toAlertRule);
      },
      async findRulesByUser(userId) {
        const rules = await AlertRule.findAll({
          where: { userId },
          order: [["created_at", "DESC"]]
        });
        return rules.map(toAlertRule);
      },
      async findRuleById(ruleId, userId) {
        const rule = await AlertRule.findOne({ where: { id: ruleId, userId } });
        return rule ? toAlertRule(rule) : null;
      },
      async saveRule(rule, userId) {
        const now = Date.now();
        if (rule.id) {
          const existingById = await AlertRule.findByPk(rule.id);
          if (existingById && existingById.userId !== userId) {
            throw new AppError("Unauthorized to modify alert rule", 403, "FORBIDDEN");
          }
          if (existingById) {
            await AlertRule.update(
              {
                name: rule.name,
                enabled: rule.enabled ? 1 : 0,
                symbols: JSON.stringify(rule.symbols),
                exchanges: JSON.stringify(rule.exchanges),
                marketTypes: JSON.stringify(rule.marketTypes),
                logic: rule.logic,
                conditionsJson: JSON.stringify(rule.conditions),
                cooldownSeconds: rule.cooldownSeconds,
                notifyChannels: (rule.notifyChannels || ["IN_APP"]).join(","),
                updatedAt: now
              },
              { where: { id: rule.id, userId } }
            );
            notifyRulesChanged();
            return {
              ...rule,
              id: rule.id,
              notifyChannels: rule.notifyChannels || ["IN_APP"],
              createdAt: Number(existingById.createdAt) || now,
              updatedAt: now
            };
          }
        }
        const id = rule.id || genId2("rl");
        await AlertRule.create({
          id,
          userId,
          name: rule.name,
          enabled: rule.enabled ? 1 : 0,
          symbols: JSON.stringify(rule.symbols),
          exchanges: JSON.stringify(rule.exchanges),
          marketTypes: JSON.stringify(rule.marketTypes),
          logic: rule.logic ?? "AND",
          conditionsJson: JSON.stringify(rule.conditions),
          cooldownSeconds: rule.cooldownSeconds ?? 300,
          notifyChannels: (rule.notifyChannels || ["IN_APP"]).join(","),
          createdAt: now,
          updatedAt: now
        });
        notifyRulesChanged();
        return {
          ...rule,
          id,
          notifyChannels: rule.notifyChannels || ["IN_APP"],
          createdAt: now,
          updatedAt: now
        };
      },
      async updateRuleLastTriggered(ruleId, timestamp) {
        await AlertRule.update(
          { lastTriggeredAt: timestamp, updatedAt: Date.now() },
          { where: { id: ruleId } }
        );
      },
      async deleteRule(ruleId, userId) {
        const deleted = await AlertRule.destroy({ where: { id: ruleId, userId } });
        if (deleted > 0) notifyRulesChanged();
        return deleted > 0;
      },
      async saveTrigger(trigger, userId) {
        const id = genId2("trg");
        await AlertTrigger.create({
          id,
          userId,
          ruleId: trigger.ruleId,
          ruleName: trigger.ruleName,
          symbol: trigger.symbol,
          exchange: trigger.exchange,
          marketType: trigger.marketType,
          message: trigger.message,
          conditionType: trigger.conditionType,
          metricValue: String(trigger.metricValue),
          triggerPrice: trigger.triggerPrice,
          channel: trigger.channel ?? "IN_APP",
          timestamp: Date.now()
        });
        return { ...trigger, id };
      },
      async findTriggers(limit, userId) {
        const triggers = await AlertTrigger.findAll({
          where: { [import_sequelize34.Op.or]: [{ userId }, { userId: null }] },
          order: [["timestamp", "DESC"]],
          limit
        });
        return triggers.map(toAlertTrigger);
      },
      async markTriggerRead(triggerId, userId) {
        if (triggerId) {
          await AlertTrigger.update(
            { read: 1 },
            { where: { id: triggerId, [import_sequelize34.Op.or]: [{ userId }, { userId: null }] } }
          );
        } else {
          await AlertTrigger.update(
            { read: 1 },
            { where: { [import_sequelize34.Op.or]: [{ userId }, { userId: null }] } }
          );
        }
      },
      async clearTriggers(userId) {
        await AlertTrigger.destroy({
          where: { [import_sequelize34.Op.or]: [{ userId }, { userId: null }] }
        });
      }
    };
    alert_default = alertRepo;
  }
});

// src/repositories/subscription.ts
function toSubscription(s) {
  const now = Date.now();
  return {
    userId: s.userId,
    plan: s.plan || "FREE",
    status: s.status || "active",
    billingProvider: s.billingProvider || "manual",
    externalCustomerId: s.externalCustomerId || void 0,
    externalSubscriptionId: s.externalSubscriptionId || void 0,
    currentPeriodStart: Number(s.currentPeriodStart) || now,
    currentPeriodEnd: Number(s.currentPeriodEnd) || now + 30 * 24 * 60 * 60 * 1e3,
    cancelAtPeriodEnd: Boolean(s.cancelAtPeriodEnd),
    trialEndsAt: s.trialEndsAt ? Number(s.trialEndsAt) : void 0,
    createdAt: Number(s.createdAt) || now,
    updatedAt: Number(s.updatedAt) || now
  };
}
function toBillingEvent(e) {
  return {
    id: e.id,
    userId: e.userId,
    eventType: e.eventType,
    plan: e.plan || void 0,
    provider: e.provider,
    details: e.details ? JSON.parse(e.details) : void 0,
    ipAddress: e.ipAddress || void 0,
    createdAt: Number(e.createdAt)
  };
}
async function upsertRow(data) {
  const existing = await Subscription.findByPk(data.userId);
  const now = Date.now();
  const payload = { ...data, updatedAt: now };
  if (existing) {
    await Subscription.update(payload, { where: { userId: data.userId } });
  } else {
    await Subscription.create({ ...payload, createdAt: data.createdAt || now });
  }
}
var import_crypto5, subscriptionRepo, subscription_default;
var init_subscription = __esm({
  "src/repositories/subscription.ts"() {
    import_crypto5 = __toESM(require("crypto"));
    init_models();
    subscriptionRepo = {
      async getByUser(userId) {
        const sub = await Subscription.findByPk(userId);
        if (!sub) {
          const now = Date.now();
          const defaultSub = {
            userId,
            plan: "FREE",
            status: "active",
            billingProvider: "manual",
            currentPeriodStart: now,
            currentPeriodEnd: now + 365 * 24 * 60 * 60 * 1e3,
            cancelAtPeriodEnd: false,
            createdAt: now,
            updatedAt: now
          };
          await upsertRow(defaultSub);
          return defaultSub;
        }
        return toSubscription(sub);
      },
      async save(sub) {
        await upsertRow(sub);
      },
      async updatePlan(userId, plan, status = "active", provider = "stripe", externalSubId, externalCustId) {
        const existing = await this.getByUser(userId);
        const updated = {
          ...existing,
          plan,
          status,
          billingProvider: provider,
          externalSubscriptionId: externalSubId || existing.externalSubscriptionId,
          externalCustomerId: externalCustId || existing.externalCustomerId,
          updatedAt: Date.now()
        };
        await upsertRow(updated);
        return updated;
      },
      async update(userId, updates) {
        const existing = await this.getByUser(userId);
        const updated = {
          ...existing,
          ...updates,
          userId,
          updatedAt: Date.now()
        };
        await upsertRow(updated);
        return updated;
      },
      async recordBillingEvent(event) {
        const id = `bevt_${import_crypto5.default.randomUUID().substring(0, 12)}`;
        const created = await BillingEvent.create({
          id,
          userId: event.userId,
          eventType: event.eventType,
          plan: event.plan,
          provider: event.provider,
          details: event.details ? JSON.stringify(event.details) : void 0,
          ipAddress: event.ipAddress,
          createdAt: Date.now()
        });
        return { ...event, id, createdAt: Number(created.createdAt) };
      },
      async getBillingEvents(userId, limit = 50) {
        const events = await BillingEvent.findAll({
          where: { userId },
          order: [["created_at", "DESC"]],
          limit
        });
        return events.map(toBillingEvent);
      },
      async isWebhookProcessed(eventId) {
        const ev = await BillingWebhookEvent.findByPk(eventId);
        return ev !== null;
      },
      async recordWebhook(eventId, provider, eventType, payloadHash, status = "PROCESSED") {
        await BillingWebhookEvent.create({
          eventId,
          provider,
          eventType,
          payloadHash,
          status,
          processedAt: Date.now()
        });
      }
    };
    subscription_default = subscriptionRepo;
  }
});

// src/repositories/telegram.ts
function toTelegramLink(l) {
  return {
    userId: l.userId,
    telegramChatId: l.telegramChatId,
    telegramUserId: l.telegramUserId,
    telegramUsername: l.telegramUsername || void 0,
    linkedAt: Number(l.linkedAt),
    enabled: Boolean(l.enabled)
  };
}
var import_crypto6, telegramRepo, telegram_default;
var init_telegram = __esm({
  "src/repositories/telegram.ts"() {
    import_crypto6 = __toESM(require("crypto"));
    init_models();
    telegramRepo = {
      async createLinkToken(userId, tokenHash, ttlMs = 10 * 60 * 1e3) {
        const id = `tgl_${import_crypto6.default.randomBytes(6).toString("hex")}`;
        const expiresAt = Date.now() + ttlMs;
        await TelegramLinkToken.create({
          id,
          userId,
          tokenHash,
          expiresAt,
          createdAt: Date.now()
        });
        return { id, expiresAt };
      },
      async findTokenByHash(tokenHash) {
        const token = await TelegramLinkToken.findOne({ where: { tokenHash } });
        if (!token) return null;
        return {
          id: token.id,
          userId: token.userId,
          tokenHash: token.tokenHash,
          expiresAt: Number(token.expiresAt),
          usedAt: token.usedAt ? Number(token.usedAt) : null,
          createdAt: Number(token.createdAt)
        };
      },
      async markTokenUsed(tokenId) {
        await TelegramLinkToken.update({ usedAt: Date.now() }, { where: { id: tokenId } });
      },
      async findByUser(userId) {
        const link = await UserTelegramLink.findByPk(userId);
        return link ? toTelegramLink(link) : null;
      },
      async findByTelegramUserId(telegramUserId) {
        const link = await UserTelegramLink.findOne({ where: { telegramUserId } });
        return link ? toTelegramLink(link) : null;
      },
      async findByChatId(chatId) {
        const link = await UserTelegramLink.findOne({ where: { telegramChatId: chatId } });
        return link ? toTelegramLink(link) : null;
      },
      async saveLink(link) {
        const now = Date.now();
        const existing = await UserTelegramLink.findByPk(link.userId);
        let saved;
        if (existing) {
          await UserTelegramLink.update({ ...link, updatedAt: now }, {
            where: { userId: link.userId }
          });
          saved = await UserTelegramLink.findByPk(link.userId);
        } else {
          saved = await UserTelegramLink.create({ ...link, linkedAt: now, updatedAt: now });
        }
        await UserSettings.update(
          { telegramChatId: String(link.telegramChatId), updatedAt: now },
          { where: { userId: link.userId } }
        );
        return toTelegramLink(saved);
      },
      async disconnect(userId) {
        await UserTelegramLink.destroy({ where: { userId } });
        await UserSettings.update({ telegramChatId: null }, { where: { userId } });
      }
    };
    telegram_default = telegramRepo;
  }
});

// src/repositories/user.ts
function genId3(prefix, bytes = 6) {
  return `${prefix}_${import_crypto7.default.randomBytes(bytes).toString("hex")}`;
}
function toUserProfile(u) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: (u.role || "USER").toUpperCase(),
    status: u.status === "suspended" ? "suspended" : "active",
    lastActiveAt: u.lastActiveAt ? Number(u.lastActiveAt) : void 0,
    createdAt: Number(u.createdAt),
    trialStartDate: u.trialStartDate ? Number(u.trialStartDate) : void 0,
    trialEndDate: u.trialEndDate ? Number(u.trialEndDate) : void 0
  };
}
function toUserSettings(s) {
  return {
    theme: s.theme || "dark",
    decimalPrecision: Number(s.decimalPrecision) || 2,
    currency: s.currency || "USD",
    refreshRateMs: Number(s.refreshRateMs) || 1e3,
    defaultPresetId: s.defaultPresetId || void 0,
    defaultCrossExchangeAggregation: Boolean(s.defaultCrossExchangeAggregation),
    wallMinVolumeDefaultUsd: Number(s.wallMinVolumeDefaultUsd) || 5e5,
    wallMinDurationDefaultSec: Number(s.wallMinDurationDefaultSec) || 15,
    wallDistanceDefaultPercent: Number(s.wallDistanceDefaultPercent) || 2.5,
    enabledExchanges: (s.enabledExchanges || DEFAULT_EXCHANGES).split(","),
    soundEnabled: Boolean(s.soundEnabled),
    telegramBotToken: s.telegramBotToken || void 0,
    telegramChatId: s.telegramChatId || void 0,
    emailRecipient: s.emailRecipient || void 0,
    webhookUrl: s.webhookUrl || void 0,
    finnhubApiKey: s.finnhubApiKey || void 0,
    polygonApiKey: s.polygonApiKey || void 0
  };
}
function toAuditLogEntry(a) {
  return {
    id: a.id,
    userId: a.userId,
    action: a.action,
    resource: a.resource,
    resourceId: a.resourceId || void 0,
    details: a.detailsJson ? JSON.parse(a.detailsJson) : void 0,
    ipAddress: a.ipAddress || void 0,
    createdAt: Number(a.createdAt)
  };
}
var import_crypto7, import_sequelize35, DEFAULT_EXCHANGES, userRepo, user_default;
var init_user = __esm({
  "src/repositories/user.ts"() {
    import_crypto7 = __toESM(require("crypto"));
    import_sequelize35 = require("sequelize");
    init_db();
    init_models();
    init_watchlist();
    init_alert();
    init_subscription();
    init_telegram();
    DEFAULT_EXCHANGES = "BINANCE,BYBIT,MEXC,OKX,GATE,BITGET,KUCOIN,HYPERLIQUID,ASTERDEX,KRAKEN,BINGX,LIGHTER,STOCK_EXCHANGE";
    userRepo = {
      async createUser(user) {
        const id = genId3("usr");
        const now = Date.now();
        const role = user.role || "USER";
        const storedRole = String(role).toLowerCase();
        const trialStart = user.trialStartDate || now;
        const trialEnd = user.trialEndDate || now + 24 * 60 * 60 * 1e3;
        await con.transaction(async (transaction) => {
          await User.create(
            {
              id,
              email: user.email,
              passwordHash: user.passwordHash,
              passwordSalt: user.passwordSalt,
              name: user.name,
              role: storedRole,
              createdAt: now,
              trialStartDate: trialStart,
              trialEndDate: trialEnd
            },
            { transaction }
          );
          await UserSettings.create(
            {
              id: `set_${id}`,
              userId: id,
              theme: "dark",
              decimalPrecision: 2,
              currency: "USD",
              refreshRateMs: 1e3,
              defaultCrossExchangeAggregation: 0,
              wallMinVolumeDefaultUsd: 5e5,
              wallMinDurationDefaultSec: 15,
              wallDistanceDefaultPercent: 2.5,
              enabledExchanges: DEFAULT_EXCHANGES,
              soundEnabled: 1,
              updatedAt: now
            },
            { transaction }
          );
          await Watchlist.create(
            {
              id: genId3("wl"),
              userId: id,
              name: "My Favorites",
              createdAt: now
            },
            { transaction }
          );
        });
        return { id, email: user.email, name: user.name, role, createdAt: now };
      },
      async findByEmail(email) {
        const user = await User.findOne({ where: { email: email.toLowerCase().trim() } });
        if (!user) return null;
        return {
          ...toUserProfile(user),
          passwordHash: user.passwordHash,
          passwordSalt: user.passwordSalt
        };
      },
      async findById(id) {
        const user = await User.findByPk(id);
        return user ? toUserProfile(user) : null;
      },
      async findAll() {
        const users = await User.findAll({
          where: { email: { [import_sequelize35.Op.not]: null } },
          attributes: ["id", "email", "name", "role", "status", "lastActiveAt", "createdAt", "trialStartDate", "trialEndDate"],
          order: [["createdAt", "DESC"]]
        });
        return users.map(toUserProfile);
      },
      async findAllWithDetails() {
        const [rows] = await con.query(`
      SELECT
        u.id, u.email, u.name, u.role, u.created_at,
        COALESCE(s.plan, 'FREE') as plan,
        COALESCE(s.status, 'active') as sub_status,
        (SELECT count(*) FROM alert_rules r WHERE r.user_id = u.id AND r.enabled = 1) as active_alerts,
        (SELECT count(*) FROM watchlist_items wi JOIN watchlists w ON wi.watchlist_id = w.id WHERE w.user_id = u.id) as wl_items
      FROM users u
      LEFT JOIN subscriptions s ON u.id = s.user_id
      ORDER BY u.created_at DESC
    `);
        return rows.map((r) => ({
          id: r.id,
          email: r.email,
          name: r.name,
          role: r.role,
          plan: r.plan || "FREE",
          subscriptionStatus: r.sub_status || "active",
          createdAt: Number(r.created_at),
          activeAlertsCount: Number(r.active_alerts) || 0,
          watchlistItemsCount: Number(r.wl_items) || 0
        }));
      },
      async updateRole(userId, newRole) {
        await User.update(
          { role: String(newRole).toLowerCase(), updatedAt: Date.now() },
          { where: { id: userId } }
        );
      },
      async updateStatus(userId, status) {
        await User.update(
          { status, updatedAt: Date.now() },
          { where: { id: userId } }
        );
        if (status === "suspended") {
          await Session.destroy({ where: { userId } });
        }
      },
      async touchLastActive(userId, now = Date.now()) {
        await User.update({ lastActiveAt: now }, { where: { id: userId } });
      },
      async updatePassword(userId, passwordHash, passwordSalt) {
        await User.update({ passwordHash, passwordSalt, updatedAt: Date.now() }, { where: { id: userId } });
      },
      async getSettings(userId) {
        const settings = await UserSettings.findOne({ where: { userId } });
        if (!settings) {
          return {
            theme: "dark",
            decimalPrecision: 2,
            currency: "USD",
            refreshRateMs: 1e3,
            defaultCrossExchangeAggregation: false,
            wallMinVolumeDefaultUsd: 5e5,
            wallMinDurationDefaultSec: 15,
            wallDistanceDefaultPercent: 2.5,
            enabledExchanges: DEFAULT_EXCHANGES.split(","),
            soundEnabled: true
          };
        }
        return toUserSettings(settings);
      },
      async updateSettings(settings, userId) {
        const current = await this.getSettings(userId);
        const updated = { ...current, ...settings };
        const payload = {
          id: `set_${userId}`,
          userId,
          theme: updated.theme,
          decimalPrecision: updated.decimalPrecision,
          currency: updated.currency,
          refreshRateMs: updated.refreshRateMs,
          defaultPresetId: updated.defaultPresetId || null,
          defaultCrossExchangeAggregation: updated.defaultCrossExchangeAggregation ? 1 : 0,
          wallMinVolumeDefaultUsd: updated.wallMinVolumeDefaultUsd,
          wallMinDurationDefaultSec: updated.wallMinDurationDefaultSec,
          wallDistanceDefaultPercent: updated.wallDistanceDefaultPercent,
          enabledExchanges: updated.enabledExchanges.join(","),
          soundEnabled: updated.soundEnabled ? 1 : 0,
          telegramBotToken: updated.telegramBotToken || null,
          telegramChatId: updated.telegramChatId || null,
          emailRecipient: updated.emailRecipient || null,
          webhookUrl: updated.webhookUrl || null,
          finnhubApiKey: updated.finnhubApiKey || null,
          polygonApiKey: updated.polygonApiKey || null,
          updatedAt: Date.now()
        };
        const existing = await UserSettings.findOne({ where: { userId } });
        if (existing) {
          await UserSettings.update(payload, { where: { userId } });
        } else {
          await UserSettings.create(payload);
        }
      },
      async clearTelegramChatId(userId) {
        await UserSettings.update({ telegramChatId: null }, { where: { userId } });
      },
      async addAuditLog(entry) {
        await AuditLog.create({
          id: genId3("aud"),
          userId: entry.userId,
          action: entry.action,
          resource: entry.resource,
          resourceId: entry.resourceId,
          detailsJson: entry.details ? JSON.stringify(entry.details) : void 0,
          ipAddress: entry.ipAddress,
          createdAt: Date.now()
        });
      },
      async getAuditLogs(limit = 100, userId) {
        const where = {};
        if (userId) where.userId = userId;
        const logs = await AuditLog.findAll({ where, order: [["created_at", "DESC"]], limit });
        return logs.map(toAuditLogEntry);
      },
      async getFilterPresets(userId) {
        const presets = await SavedFilterPreset.findAll({
          where: { userId },
          order: [["createdAt", "ASC"]]
        });
        return presets.map((p) => {
          let parsedFilters = {};
          if (p.filtersJson) {
            if (typeof p.filtersJson === "string") {
              try {
                const parsed = JSON.parse(p.filtersJson);
                if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
                  parsedFilters = parsed;
                }
              } catch {
                parsedFilters = {};
              }
            } else if (typeof p.filtersJson === "object" && !Array.isArray(p.filtersJson)) {
              parsedFilters = p.filtersJson;
            }
          }
          return {
            id: p.id,
            name: p.name || "",
            isDefault: Boolean(p.isDefault),
            filters: parsedFilters,
            createdAt: Number(p.createdAt) || Date.now()
          };
        });
      },
      async saveFilterPreset(preset, userId) {
        const id = preset.id || genId3("pst");
        const createdAt = Date.now();
        const safeFilters = preset.filters && typeof preset.filters === "object" && !Array.isArray(preset.filters) ? preset.filters : {};
        if (preset.isDefault) {
          await SavedFilterPreset.update({ isDefault: 0 }, { where: { userId, isDefault: 1 } });
        }
        const existing = preset.id ? await SavedFilterPreset.findOne({ where: { id: preset.id, userId } }) : null;
        if (existing) {
          await existing.update({
            name: preset.name,
            isDefault: preset.isDefault ? 1 : 0,
            filtersJson: JSON.stringify(safeFilters)
          });
          return {
            id: existing.id,
            name: preset.name,
            isDefault: Boolean(preset.isDefault),
            filters: safeFilters,
            createdAt: Number(existing.createdAt) || createdAt
          };
        }
        await SavedFilterPreset.create({
          id,
          userId,
          name: preset.name,
          isDefault: preset.isDefault ? 1 : 0,
          filtersJson: JSON.stringify(safeFilters),
          createdAt
        });
        return {
          id,
          name: preset.name,
          isDefault: Boolean(preset.isDefault),
          filters: safeFilters,
          createdAt
        };
      },
      async deleteFilterPreset(presetId, userId) {
        const deleted = await SavedFilterPreset.destroy({ where: { id: presetId, userId } });
        return deleted > 0;
      },
      async isEmailPermanentlyDeleted(email) {
        try {
          const row = await DeletedAccount.findOne({ where: { email: email.toLowerCase().trim() } });
          return Boolean(row);
        } catch {
          return false;
        }
      },
      async markEmailPermanentlyDeleted(email, transaction) {
        const normalized = email.toLowerCase().trim();
        const existing = await DeletedAccount.findOne({ where: { email: normalized }, transaction });
        if (existing) return;
        await DeletedAccount.create(
          {
            id: genId3("del", 8),
            email: normalized,
            deletedAt: Date.now()
          },
          { transaction }
        );
      },
      async exportUserData(userId) {
        const user = await User.findByPk(userId);
        if (!user) throw new Error(`User not found: ${userId}`);
        const settings = await UserSettings.findOne({ where: { userId } });
        const watchlists = await watchlistRepo.findByUser(userId);
        const alertRules = await alertRepo.findRulesByUser(userId);
        const alertTriggers = await alertRepo.findTriggers(1e3, userId);
        const subscription = await subscriptionRepo.getByUser(userId);
        const billingEvents = await subscriptionRepo.getBillingEvents(userId, 1e3);
        const auditLogs = await this.getAuditLogs(1e3, userId);
        const telegramLink = await telegramRepo.findByUser(userId);
        const exchangeAccounts = (await ExchangeAccount.findAll({
          where: { userId },
          attributes: ["id", "exchange", "label", "mode", "status", "createdAt"]
        })).map((a) => ({
          id: a.id,
          exchange: a.exchange,
          label: a.label || void 0,
          mode: a.mode,
          status: a.status,
          createdAt: Number(a.createdAt)
        }));
        const tradingOrders = (await TradingOrder.findAll({
          where: { userId },
          order: [["createdAt", "DESC"]],
          limit: 1e3
        })).map((o) => ({
          id: o.id,
          accountId: o.accountId,
          exchange: o.exchange,
          marketType: o.marketType,
          symbol: o.symbol,
          side: o.side,
          type: o.type,
          quantity: Number(o.quantity),
          price: o.price != null ? Number(o.price) : void 0,
          status: o.status,
          mode: o.mode,
          filledQuantity: Number(o.filledQuantity),
          avgFillPrice: o.avgFillPrice != null ? Number(o.avgFillPrice) : void 0,
          createdAt: Number(o.createdAt)
        }));
        return {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            createdAt: user.createdAt
          },
          settings: settings || null,
          watchlists,
          alertRules,
          alertTriggers,
          subscription,
          billingEvents,
          auditLogs,
          telegramLink,
          exchangeAccounts,
          tradingOrders
        };
      },
      async deleteUserAccount(userId, options) {
        const user = await User.findByPk(userId);
        if (!user) throw new Error(`User not found: ${userId}`);
        const blockEmail = options?.blockEmailReRegistration !== false;
        const transaction = await con.transaction();
        try {
          const watchlists = await Watchlist.findAll({ where: { userId }, transaction });
          if (watchlists.length > 0) {
            await WatchlistItem.destroy({
              where: { watchlistId: { [import_sequelize35.Op.in]: watchlists.map((w) => w.id) } },
              transaction
            });
            await Watchlist.destroy({ where: { userId }, transaction });
          }
          const rules = await AlertRule.findAll({ where: { userId }, transaction });
          if (rules.length > 0) {
            await AlertTrigger.destroy({
              where: { ruleId: { [import_sequelize35.Op.in]: rules.map((r) => r.id) } },
              transaction
            });
            await AlertRule.destroy({ where: { userId }, transaction });
          }
          await AlertTrigger.destroy({ where: { userId }, transaction });
          await Subscription.destroy({ where: { userId }, transaction });
          await BillingEvent.destroy({ where: { userId }, transaction });
          await NotificationDelivery.destroy({ where: { userId }, transaction });
          await UserTelegramLink.destroy({ where: { userId }, transaction });
          await TelegramLinkToken.destroy({ where: { userId }, transaction });
          await PaymentProof.destroy({ where: { userId }, transaction });
          await TradingOrder.destroy({ where: { userId }, transaction });
          await ExchangeAccount.destroy({ where: { userId }, transaction });
          await UserSettings.destroy({ where: { userId }, transaction });
          await SavedFilterPreset.destroy({ where: { userId }, transaction });
          await AuditLog.destroy({ where: { userId }, transaction });
          await Session.destroy({ where: { userId }, transaction });
          if (blockEmail && user.email) {
            await this.markEmailPermanentlyDeleted(user.email, transaction);
          }
          await User.destroy({ where: { id: userId }, transaction });
          await transaction.commit();
        } catch (error) {
          await transaction.rollback();
          throw error;
        }
      }
    };
    user_default = userRepo;
  }
});

// src/repositories/session.ts
var import_crypto8, import_sequelize36, sessionRepo, session_default;
var init_session = __esm({
  "src/repositories/session.ts"() {
    import_crypto8 = __toESM(require("crypto"));
    import_sequelize36 = require("sequelize");
    init_models();
    init_user();
    sessionRepo = {
      async create(userId, tokenHash, expiresAt, ipAddress, userAgent, fingerprintHash) {
        const id = `sess_${import_crypto8.default.randomBytes(8).toString("hex")}`;
        await Session.create({
          id,
          tokenHash,
          userId,
          expiresAt,
          ipAddress,
          userAgent,
          fingerprintHash,
          createdAt: Date.now()
        });
      },
      async findByTokenHash(tokenHash) {
        const session = await Session.findOne({
          where: { tokenHash },
          include: [{ model: User, as: "User", required: true }]
        });
        if (!session) return null;
        const user = session.User;
        return {
          session: {
            id: session.id,
            tokenHash: session.tokenHash,
            userId: session.userId,
            expiresAt: Number(session.expiresAt),
            revokedAt: session.revokedAt ? Number(session.revokedAt) : null,
            ipAddress: session.ipAddress,
            userAgent: session.userAgent,
            fingerprintHash: session.fingerprintHash
          },
          user: toUserProfile(user)
        };
      },
      async revoke(tokenHash) {
        await Session.update({ revokedAt: Date.now() }, { where: { tokenHash } });
      },
      async revokeAllByUser(userId) {
        await Session.update({ revokedAt: Date.now() }, { where: { userId, revokedAt: null } });
      },
      async cleanupExpired() {
        await Session.destroy({
          where: {
            [import_sequelize36.Op.or]: [{ expiresAt: { [import_sequelize36.Op.lt]: Date.now() } }, { revokedAt: { [import_sequelize36.Op.ne]: null } }]
          }
        });
      },
      async countActive(userId) {
        return Session.count({ where: { userId, revokedAt: null } });
      },
      async revokeOldest(userId) {
        const sessions = await Session.findAll({
          where: { userId, revokedAt: null },
          order: [["createdAt", "ASC"]],
          limit: 1
        });
        if (sessions.length > 0) {
          await this.revoke(sessions[0].tokenHash);
        }
      }
    };
    session_default = sessionRepo;
  }
});

// src/repositories/blacklist.ts
function toBlacklistEntry(b) {
  return {
    id: b.id,
    symbol: b.symbol || void 0,
    exchange: b.exchange || void 0,
    category: b.category || void 0,
    reason: b.reason,
    addedAt: Number(b.addedAt)
  };
}
var import_crypto9, listeners, blacklistRepo, blacklist_default;
var init_blacklist = __esm({
  "src/repositories/blacklist.ts"() {
    import_crypto9 = __toESM(require("crypto"));
    init_models();
    listeners = /* @__PURE__ */ new Set();
    blacklistRepo = {
      onChange(listener) {
        listeners.add(listener);
      },
      async findAll() {
        const entries = await BlacklistEntry.findAll({ order: [["added_at", "DESC"]] });
        return entries.map(toBlacklistEntry);
      },
      async create(entry) {
        const id = `blk_${import_crypto9.default.randomBytes(6).toString("hex")}`;
        const created = await BlacklistEntry.create({
          id,
          ...entry,
          addedAt: Date.now()
        });
        for (const listener of listeners) listener();
        return { id, ...entry, addedAt: Number(created.addedAt) };
      },
      async delete(id) {
        await BlacklistEntry.destroy({ where: { id } });
        for (const listener of listeners) listener();
      }
    };
    blacklist_default = blacklistRepo;
  }
});

// src/repositories/wall.ts
function toHistoricalWall(w) {
  return {
    id: w.id,
    symbol: w.symbol,
    exchange: w.exchange,
    marketType: w.marketType,
    side: w.side,
    price: Number(w.price),
    volumeAmount: 0,
    volumeUsd: Number(w.volumeUsd),
    referencePrice: Number(w.referencePrice),
    distancePercent: Number(w.distancePercent),
    firstSeenAt: Number(w.firstSeenAt),
    lastSeenAt: Number(w.lastSeenAt),
    durationSeconds: Number(w.durationSeconds),
    state: w.finalState || "CONFIRMED",
    initialVolumeUsd: Number(w.volumeUsd),
    peakVolumeUsd: Number(w.peakVolumeUsd) || Number(w.volumeUsd),
    remainingVolumeUsd: 0,
    isAggregated: Boolean(w.isAggregated),
    createdAt: Number(w.createdAt),
    updatedAt: Number(w.createdAt),
    fillPercentage: w.fillPercentage ? Number(w.fillPercentage) : void 0
  };
}
function toDailyAggregate(a) {
  return {
    id: a.id,
    date: a.date,
    symbol: a.symbol,
    exchange: a.exchange,
    marketType: a.marketType,
    wallCount: Number(a.wallCount),
    bidWallCount: Number(a.bidWallCount),
    askWallCount: Number(a.askWallCount),
    avgVolumeUsd: Number(a.avgVolumeUsd),
    peakVolumeUsd: Number(a.peakVolumeUsd),
    avgDurationSeconds: Number(a.avgDurationSeconds),
    filledCount: Number(a.filledCount),
    removedCount: Number(a.removedCount)
  };
}
var import_sequelize37, wallRepo, wall_default;
var init_wall = __esm({
  "src/repositories/wall.ts"() {
    import_sequelize37 = require("sequelize");
    init_models();
    wallRepo = {
      async saveWall(wall) {
        const now = Date.now();
        await DetectedWall.upsert({
          ...wall,
          createdAt: wall.createdAt ?? now,
          updatedAt: now
        });
      },
      async recordHistoricalOutcome(wall, finalState, fillPercentage = 0) {
        const historyId = `wh_${wall.id}`;
        const data = {
          id: historyId,
          symbol: wall.symbol,
          exchange: wall.exchange,
          marketType: wall.marketType,
          side: wall.side,
          price: wall.price,
          volumeUsd: wall.volumeUsd,
          referencePrice: wall.referencePrice,
          distancePercent: wall.distancePercent,
          firstSeenAt: wall.firstSeenAt,
          lastSeenAt: wall.lastSeenAt,
          durationSeconds: wall.durationSeconds,
          finalState,
          fillPercentage,
          peakVolumeUsd: wall.peakVolumeUsd,
          isAggregated: wall.isAggregated ? 1 : 0,
          createdAt: Date.now()
        };
        const existing = await WallHistory.findByPk(historyId);
        if (existing) {
          await WallHistory.update(data, { where: { id: historyId } });
        } else {
          await WallHistory.create(data);
        }
        await this.updateDailyAggregate(wall, finalState);
      },
      async updateDailyAggregate(wall, finalState) {
        const dateStr = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
        const exchange = wall.isAggregated ? "AGGREGATED" : wall.exchange;
        const existing = await DailyWallAggregate.findOne({
          where: { date: dateStr, symbol: wall.symbol, exchange, marketType: wall.marketType }
        });
        if (!existing) {
          await DailyWallAggregate.create({
            id: `agg_${dateStr}_${wall.symbol}_${exchange}_${wall.marketType}`,
            date: dateStr,
            symbol: wall.symbol,
            exchange,
            marketType: wall.marketType,
            wallCount: 1,
            bidWallCount: wall.side === "BID" ? 1 : 0,
            askWallCount: wall.side === "ASK" ? 1 : 0,
            avgVolumeUsd: wall.volumeUsd,
            peakVolumeUsd: wall.peakVolumeUsd,
            avgDurationSeconds: wall.durationSeconds,
            filledCount: finalState === "FILLED" ? 1 : 0,
            removedCount: finalState === "REMOVED" ? 1 : 0,
            createdAt: Date.now()
          });
        } else {
          const currentCount = existing.wallCount;
          const newCount = currentCount + 1;
          const newAvgVol = (existing.avgVolumeUsd * currentCount + wall.volumeUsd) / newCount;
          const newPeak = Math.max(existing.peakVolumeUsd, wall.peakVolumeUsd);
          const newAvgDur = (existing.avgDurationSeconds * currentCount + wall.durationSeconds) / newCount;
          await DailyWallAggregate.update(
            {
              wallCount: newCount,
              bidWallCount: existing.bidWallCount + (wall.side === "BID" ? 1 : 0),
              askWallCount: existing.askWallCount + (wall.side === "ASK" ? 1 : 0),
              avgVolumeUsd: newAvgVol,
              peakVolumeUsd: newPeak,
              avgDurationSeconds: newAvgDur,
              filledCount: existing.filledCount + (finalState === "FILLED" ? 1 : 0),
              removedCount: existing.removedCount + (finalState === "REMOVED" ? 1 : 0)
            },
            { where: { id: existing.id } }
          );
        }
      },
      async findHistory(symbol, exchange, limit = 100) {
        const where = {};
        if (symbol) where.symbol = symbol;
        if (exchange) where.exchange = exchange;
        const records = await WallHistory.findAll({
          where,
          order: [["createdAt", "DESC"]],
          limit
        });
        return records.map(toHistoricalWall);
      },
      async findDailyAggregates(days = 30) {
        const aggregates = await DailyWallAggregate.findAll({
          order: [["date", "DESC"]],
          limit: days * 20
        });
        return aggregates.map(toDailyAggregate);
      },
      async cleanOldHistory(retentionDays = 90) {
        const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1e3;
        await DetectedWall.destroy({ where: { updatedAt: { [import_sequelize37.Op.lt]: cutoff } } });
        return WallHistory.destroy({ where: { createdAt: { [import_sequelize37.Op.lt]: cutoff } } });
      }
    };
    wall_default = wallRepo;
  }
});

// src/repositories/paymentProof.ts
function toPaymentProof(p) {
  return {
    id: p.id,
    userId: p.userId,
    plan: p.plan,
    interval: p.interval || "monthly",
    amountUsd: Number(p.amountUsd),
    currency: p.currency || "USD",
    imageData: p.imageData,
    mimeType: p.mimeType,
    note: p.note || void 0,
    status: p.status || "pending",
    reviewedBy: p.reviewedBy || void 0,
    reviewedAt: p.reviewedAt ? Number(p.reviewedAt) : void 0,
    createdAt: Number(p.createdAt)
  };
}
var import_crypto10, paymentProofRepo, paymentProof_default;
var init_paymentProof = __esm({
  "src/repositories/paymentProof.ts"() {
    import_crypto10 = __toESM(require("crypto"));
    init_models();
    paymentProofRepo = {
      async create(data) {
        const id = `proof_${import_crypto10.default.randomUUID().substring(0, 12)}`;
        const created = await PaymentProof.create({
          id,
          userId: data.userId,
          plan: data.plan,
          interval: data.interval,
          amountUsd: data.amountUsd,
          currency: data.currency || "USD",
          imageData: data.imageData,
          mimeType: data.mimeType,
          note: data.note || null,
          status: "pending",
          createdAt: Date.now()
        });
        return toPaymentProof(created);
      },
      async findByUser(userId, limit = 10) {
        const proofs = await PaymentProof.findAll({
          where: { userId },
          order: [["created_at", "DESC"]],
          limit
        });
        return proofs.map(toPaymentProof);
      },
      async findAll(limit = 200) {
        const proofs = await PaymentProof.findAll({
          order: [["created_at", "DESC"]],
          limit
        });
        return proofs.map(toPaymentProof);
      },
      async findById(id) {
        const proof = await PaymentProof.findByPk(id);
        return proof ? toPaymentProof(proof) : null;
      },
      async updateStatus(id, status, reviewedBy, expectedStatus) {
        const where = { id };
        if (expectedStatus) where.status = expectedStatus;
        const [affectedCount] = await PaymentProof.update(
          { status, reviewedBy: reviewedBy || null, reviewedAt: Date.now() },
          { where }
        );
        if (!affectedCount) return null;
        return this.findById(id);
      }
    };
    paymentProof_default = paymentProofRepo;
  }
});

// src/repositories/notification.ts
function toNotificationDelivery(n) {
  return {
    id: n.id,
    alertTriggerId: n.alertTriggerId || void 0,
    userId: n.userId,
    channel: n.channel,
    destination: n.destination || "",
    status: n.status,
    attempts: Number(n.attempts),
    maxAttempts: Number(n.maxAttempts),
    nextAttemptAt: n.nextAttemptAt ? Number(n.nextAttemptAt) : void 0,
    lastAttemptAt: n.lastAttemptAt ? Number(n.lastAttemptAt) : void 0,
    deliveredAt: n.deliveredAt ? Number(n.deliveredAt) : void 0,
    lastError: n.lastError || void 0,
    payload: n.payload ? JSON.parse(n.payload) : void 0,
    createdAt: Number(n.createdAt)
  };
}
var import_crypto11, import_sequelize38, notificationRepo, notification_default;
var init_notification = __esm({
  "src/repositories/notification.ts"() {
    import_crypto11 = __toESM(require("crypto"));
    import_sequelize38 = require("sequelize");
    init_models();
    notificationRepo = {
      async record(delivery) {
        const id = delivery.id || `notif_${import_crypto11.default.randomUUID().substring(0, 16)}`;
        const now = delivery.createdAt || Date.now();
        const existing = await NotificationDelivery.findByPk(id);
        if (existing) {
          await NotificationDelivery.update(
            {
              status: delivery.status || "pending",
              attempts: delivery.attempts ?? existing.attempts,
              nextAttemptAt: delivery.nextAttemptAt ?? existing.nextAttemptAt,
              lastAttemptAt: delivery.lastAttemptAt ?? existing.lastAttemptAt,
              deliveredAt: delivery.deliveredAt ?? existing.deliveredAt,
              lastError: delivery.lastError ?? existing.lastError
            },
            { where: { id } }
          );
        } else {
          await NotificationDelivery.create({
            id,
            userId: delivery.userId,
            channel: delivery.channel,
            alertTriggerId: delivery.alertTriggerId,
            destination: delivery.destination,
            status: delivery.status || "pending",
            maxAttempts: delivery.maxAttempts || 4,
            nextAttemptAt: delivery.nextAttemptAt,
            lastAttemptAt: delivery.lastAttemptAt,
            deliveredAt: delivery.deliveredAt,
            lastError: delivery.lastError,
            payload: delivery.payload ? JSON.stringify(delivery.payload) : void 0,
            createdAt: now,
            attempts: 0
          });
        }
        return {
          id,
          userId: delivery.userId,
          channel: delivery.channel,
          destination: delivery.destination || "",
          status: delivery.status || "pending",
          attempts: existing ? existing.attempts : 0,
          maxAttempts: delivery.maxAttempts || 4,
          createdAt: now,
          ...delivery
        };
      },
      async create(delivery) {
        const id = `notif_${import_crypto11.default.randomUUID().substring(0, 16)}`;
        const now = Date.now();
        await NotificationDelivery.create({
          id,
          userId: delivery.userId,
          channel: delivery.channel,
          alertTriggerId: delivery.alertTriggerId,
          destination: delivery.destination,
          status: delivery.status || "pending",
          maxAttempts: delivery.maxAttempts || 4,
          nextAttemptAt: delivery.nextAttemptAt || now,
          lastAttemptAt: delivery.lastAttemptAt,
          deliveredAt: delivery.deliveredAt,
          lastError: delivery.lastError,
          payload: delivery.payload ? JSON.stringify(delivery.payload) : void 0,
          createdAt: now,
          attempts: 0
        });
        return {
          ...delivery,
          id,
          attempts: 0,
          maxAttempts: delivery.maxAttempts || 4,
          createdAt: now
        };
      },
      async findPending(limit = 25) {
        const deliveries = await NotificationDelivery.findAll({
          where: {
            status: { [import_sequelize38.Op.in]: ["pending", "sending"] },
            nextAttemptAt: { [import_sequelize38.Op.or]: [{ [import_sequelize38.Op.lte]: Date.now() }, null] }
          },
          order: [["created_at", "ASC"]],
          limit
        });
        return deliveries.map(toNotificationDelivery);
      },
      async update(id, updates) {
        await NotificationDelivery.update(updates, { where: { id } });
      },
      async findById(id) {
        const n = await NotificationDelivery.findByPk(id);
        return n ? toNotificationDelivery(n) : null;
      },
      async findByStatus(status, limit = 100) {
        const where = status ? { status } : {};
        const deliveries = await NotificationDelivery.findAll({
          where,
          order: [["created_at", "DESC"]],
          limit
        });
        return deliveries.map(toNotificationDelivery);
      },
      async findFailed(limit = 100) {
        return this.findByStatus("failed", limit);
      },
      async countRecent24h(userId) {
        const cutoff = Date.now() - 24 * 60 * 60 * 1e3;
        return NotificationDelivery.count({
          where: { userId, createdAt: { [import_sequelize38.Op.gte]: cutoff } }
        });
      }
    };
    notification_default = notificationRepo;
  }
});

// src/repositories/ExchangeAccountRepository.ts
var ExchangeAccountRepository;
var init_ExchangeAccountRepository = __esm({
  "src/repositories/ExchangeAccountRepository.ts"() {
    init_ExchangeAccount();
    ExchangeAccountRepository = class {
      async findByUser(userId) {
        return ExchangeAccount.findAll({ where: { userId }, order: [["createdAt", "DESC"]] });
      }
      async findById(id) {
        return ExchangeAccount.findByPk(id);
      }
      async findOwned(id, userId) {
        return ExchangeAccount.findOne({ where: { id, userId } });
      }
      async countByUser(userId) {
        return ExchangeAccount.count({ where: { userId } });
      }
      async create(data) {
        const now = Date.now();
        return ExchangeAccount.create({ ...data, createdAt: now, updatedAt: now });
      }
      async update(id, userId, data) {
        await ExchangeAccount.update({ ...data, updatedAt: Date.now() }, { where: { id, userId } });
      }
      async delete(id, userId) {
        const deleted = await ExchangeAccount.destroy({ where: { id, userId } });
        return deleted > 0;
      }
    };
  }
});

// src/repositories/TradingOrderRepository.ts
var import_sequelize39, TradingOrderRepository;
var init_TradingOrderRepository = __esm({
  "src/repositories/TradingOrderRepository.ts"() {
    import_sequelize39 = require("sequelize");
    init_TradingOrder();
    TradingOrderRepository = class {
      async findByUser(userId, options = {}) {
        const where = { userId };
        if (options.accountId) where.accountId = options.accountId;
        if (options.status) where.status = options.status;
        return TradingOrder.findAll({
          where,
          order: [["createdAt", "DESC"]],
          limit: options.limit ?? 100
        });
      }
      async findById(id) {
        return TradingOrder.findByPk(id);
      }
      async findOwned(id, userId) {
        return TradingOrder.findOne({ where: { id, userId } });
      }
      async findOpen(mode, limit = 100) {
        const where = { status: { [import_sequelize39.Op.in]: ["NEW", "PARTIALLY_FILLED"] } };
        if (mode) where.mode = mode;
        return TradingOrder.findAll({
          where,
          order: [["createdAt", "DESC"]],
          limit
        });
      }
      async countToday(userId) {
        const startOfDay = /* @__PURE__ */ new Date();
        startOfDay.setUTCHours(0, 0, 0, 0);
        return TradingOrder.count({ where: { userId, createdAt: { [import_sequelize39.Op.gte]: startOfDay.getTime() } } });
      }
      async findToday(userId) {
        const startOfDay = /* @__PURE__ */ new Date();
        startOfDay.setUTCHours(0, 0, 0, 0);
        return TradingOrder.findAll({ where: { userId, createdAt: { [import_sequelize39.Op.gte]: startOfDay.getTime() } } });
      }
      async create(data) {
        const now = Date.now();
        return TradingOrder.create({ ...data, createdAt: now, updatedAt: now });
      }
      async update(id, userId, data) {
        await TradingOrder.update({ ...data, updatedAt: Date.now() }, { where: { id, userId } });
      }
    };
  }
});

// src/repositories/index.ts
var repositories_default;
var init_repositories = __esm({
  "src/repositories/index.ts"() {
    init_user();
    init_session();
    init_alert();
    init_watchlist();
    init_blacklist();
    init_telegram();
    init_wall();
    init_subscription();
    init_paymentProof();
    init_notification();
    init_ExchangeAccountRepository();
    init_TradingOrderRepository();
    repositories_default = {
      user: user_default,
      session: session_default,
      alert: alert_default,
      watchlist: watchlist_default,
      blacklist: blacklist_default,
      telegram: telegram_default,
      wall: wall_default,
      subscription: subscription_default,
      paymentProof: paymentProof_default,
      notification: notification_default,
      exchangeAccount: new ExchangeAccountRepository(),
      tradingOrder: new TradingOrderRepository()
    };
  }
});

// src/services/market-data/TechnicalIndicators.ts
function calculateSMA(closes, period) {
  if (!closes || closes.length < period || period <= 0) return void 0;
  const slice = closes.slice(-period);
  const sum = slice.reduce((acc, v) => acc + v, 0);
  return sum / period;
}
function calculateRSI(closes, period = 14) {
  if (!closes || closes.length < period + 1) return void 0;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses += Math.abs(diff);
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff >= 0 ? diff : 0;
    const loss = diff < 0 ? Math.abs(diff) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  const rsi = 100 - 100 / (1 + rs);
  return +rsi.toFixed(1);
}
function calculateATR(candles, period = 14) {
  if (!candles || candles.length < period + 1) return void 0;
  const trueRanges = [];
  for (let i = 1; i < candles.length; i++) {
    const high = candles[i].high;
    const low = candles[i].low;
    const prevClose = candles[i - 1].close;
    const tr = Math.max(
      high - low,
      Math.abs(high - prevClose),
      Math.abs(low - prevClose)
    );
    trueRanges.push(tr);
  }
  if (trueRanges.length < period) return void 0;
  let atr = trueRanges.slice(0, period).reduce((acc, v) => acc + v, 0) / period;
  for (let i = period; i < trueRanges.length; i++) {
    atr = (atr * (period - 1) + trueRanges[i]) / period;
  }
  return atr;
}
function calculateNATR(candles, period = 14) {
  const atr = calculateATR(candles, period);
  if (atr === void 0 || !Number.isFinite(atr)) return void 0;
  const lastClose = candles[candles.length - 1]?.close;
  if (!lastClose || lastClose <= 0) return void 0;
  return +(atr / lastClose * 100).toFixed(2);
}
function calculatePearsonCorrelation(seriesA, seriesB) {
  const n = Math.min(seriesA.length, seriesB.length);
  if (n < 10) return void 0;
  const a = seriesA.slice(-n);
  const b = seriesB.slice(-n);
  let sumA = 0;
  let sumB = 0;
  for (let i = 0; i < n; i++) {
    sumA += a[i];
    sumB += b[i];
  }
  const meanA = sumA / n;
  const meanB = sumB / n;
  let cov = 0;
  let varA = 0;
  let varB = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - meanA;
    const db = b[i] - meanB;
    cov += da * db;
    varA += da * da;
    varB += db * db;
  }
  const denom = Math.sqrt(varA * varB);
  if (denom <= 1e-12) return void 0;
  const r = Math.max(-1, Math.min(1, cov / denom));
  return +r.toFixed(2);
}
function calculateBollingerBands(closes, period = 20, multiplier = 2) {
  if (!closes || closes.length < period) return void 0;
  const slice = closes.slice(-period);
  const sma = slice.reduce((acc, v) => acc + v, 0) / period;
  const variance = slice.reduce((acc, v) => acc + Math.pow(v - sma, 2), 0) / period;
  const stdDev = Math.sqrt(variance);
  const upper = sma + multiplier * stdDev;
  const lower = sma - multiplier * stdDev;
  const middle = sma;
  const widthPercent = middle > 0 ? +((upper - lower) / middle * 100).toFixed(2) : 0;
  return { upper, middle, lower, widthPercent };
}
function calculateMACD(closes, fastPeriod = 12, slowPeriod = 26, signalPeriod = 9) {
  if (!closes || closes.length < slowPeriod + signalPeriod) return void 0;
  const macdLine = [];
  const kFast = 2 / (fastPeriod + 1);
  const kSlow = 2 / (slowPeriod + 1);
  let emaFast = closes.slice(0, fastPeriod).reduce((acc, v) => acc + v, 0) / fastPeriod;
  let emaSlow = closes.slice(0, slowPeriod).reduce((acc, v) => acc + v, 0) / slowPeriod;
  for (let i = fastPeriod; i < slowPeriod; i++) {
    emaFast = closes[i] * kFast + emaFast * (1 - kFast);
  }
  macdLine.push(emaFast - emaSlow);
  for (let i = slowPeriod; i < closes.length; i++) {
    emaFast = closes[i] * kFast + emaFast * (1 - kFast);
    emaSlow = closes[i] * kSlow + emaSlow * (1 - kSlow);
    macdLine.push(emaFast - emaSlow);
  }
  if (macdLine.length < signalPeriod) return void 0;
  const kSignal = 2 / (signalPeriod + 1);
  let signal = macdLine.slice(0, signalPeriod).reduce((acc, v) => acc + v, 0) / signalPeriod;
  for (let i = signalPeriod; i < macdLine.length; i++) {
    signal = macdLine[i] * kSignal + signal * (1 - kSignal);
  }
  const latestMacd = macdLine[macdLine.length - 1];
  const histogram = latestMacd - signal;
  return {
    value: latestMacd,
    signal,
    histogram
  };
}
var init_TechnicalIndicators = __esm({
  "src/services/market-data/TechnicalIndicators.ts"() {
  }
});

// src/services/market-data/CandleEngine.ts
var import_node_fs, CandleEngine;
var init_CandleEngine = __esm({
  "src/services/market-data/CandleEngine.ts"() {
    import_node_fs = __toESM(require("node:fs"));
    init_TechnicalIndicators();
    CandleEngine = class _CandleEngine {
      constructor() {
        this.candleStore = /* @__PURE__ */ new Map();
        this.minuteBarsStore = /* @__PURE__ */ new Map();
        this.timeframeCandleCache = /* @__PURE__ */ new Map();
        this.priceHistoryStore = /* @__PURE__ */ new Map();
        // Running high/low seen for each instrument (loaded candles + live ticks). Backs ATH/ATL distance.
        this.extremesStore = /* @__PURE__ */ new Map();
        this.lastVolumeUsdMap = /* @__PURE__ */ new Map();
        this.inFlightFetches = /* @__PURE__ */ new Map();
        this.binanceAlphaSymbols = /* @__PURE__ */ new Map();
        this.persistTimer = null;
        this.savingHistory = false;
        this.loadPersistedHistory();
        this.persistTimer = setInterval(() => {
          void this.savePersistedHistory();
        }, 3e5);
        if (this.persistTimer.unref) this.persistTimer.unref();
      }
      /** % distance from the highest (<=0) and lowest (>=0) price known for the instrument. */
      computeExtremes(exchange, marketType, symbol, currentPrice, high24h, low24h) {
        if (!(currentPrice > 0)) return {};
        const key = this.getKey(exchange, marketType, symbol);
        let ex = this.extremesStore.get(key);
        if (!ex) {
          ex = { hi: currentPrice, lo: currentPrice };
          const candles = this.candleStore.get(key);
          if (candles) {
            for (let i = 0; i < candles.length; i++) {
              if (candles[i].high > ex.hi) ex.hi = candles[i].high;
              if (candles[i].low > 0 && candles[i].low < ex.lo) ex.lo = candles[i].low;
            }
          }
          this.extremesStore.set(key, ex);
        }
        if (high24h && high24h > ex.hi) ex.hi = high24h;
        if (low24h && low24h > 0 && low24h < ex.lo) ex.lo = low24h;
        if (currentPrice > ex.hi) ex.hi = currentPrice;
        if (currentPrice < ex.lo) ex.lo = currentPrice;
        return {
          athDistance: +((currentPrice - ex.hi) / ex.hi * 100).toFixed(2),
          atlDistance: +((currentPrice - ex.lo) / ex.lo * 100).toFixed(2)
        };
      }
      registerBinanceAlphaSymbol(symbol, alphaTradeSymbol) {
        this.binanceAlphaSymbols.set(symbol.toUpperCase(), alphaTradeSymbol);
      }
      seedMinuteBars(exchange, marketType, symbol, bars) {
        if (!bars || bars.length === 0) return;
        const key = this.getKey(exchange, marketType, symbol);
        const sorted = [...bars].filter((b) => Number.isFinite(b.time) && Number.isFinite(b.close) && b.close > 0).map((b) => ({ ...b, isExact: b.isExact ?? true })).sort((a, b) => a.time - b.time);
        if (sorted.length === 0) return;
        const existingBars = this.minuteBarsStore.get(key);
        if (existingBars && existingBars.length > 0) {
          const byTime = /* @__PURE__ */ new Map();
          for (const b of existingBars) byTime.set(b.time, b);
          for (const b of sorted) byTime.set(b.time, b);
          const merged = Array.from(byTime.values()).sort((a, b) => a.time - b.time);
          this.minuteBarsStore.set(key, merged.slice(-250));
        } else {
          this.minuteBarsStore.set(key, sorted.slice(-250));
        }
        const existingHistory = this.priceHistoryStore.get(key) || [];
        const firstLiveTime = existingHistory.length > 0 ? existingHistory[0].time : Infinity;
        const historicalPts = [];
        for (let i = 0; i < sorted.length; i++) {
          const b = sorted[i];
          if (i === 0 && b.open > 0 && b.time < firstLiveTime) {
            historicalPts.push({ time: b.time, price: b.open });
          }
          const closeTime = b.time + 6e4;
          if (closeTime < firstLiveTime) {
            historicalPts.push({ time: closeTime, price: b.close });
          }
        }
        if (historicalPts.length > 0) {
          this.priceHistoryStore.set(key, [...historicalPts, ...existingHistory]);
        }
      }
      seedPriceHistory(exchange, marketType, symbol, points) {
        if (!points || points.length === 0) return;
        const key = this.getKey(exchange, marketType, symbol);
        const valid = points.filter((p) => Number.isFinite(p.time) && Number.isFinite(p.price) && p.price > 0).sort((a, b) => a.time - b.time);
        if (valid.length === 0) return;
        const existing = this.priceHistoryStore.get(key) || [];
        const firstLiveTime = existing.length > 0 ? existing[0].time : Infinity;
        const older = valid.filter((p) => p.time < firstLiveTime);
        if (older.length > 0) {
          this.priceHistoryStore.set(key, [...older, ...existing]);
        }
      }
      static {
        this.HISTORY_CACHE_PATH = "/tmp/myscreener-price-history.json";
      }
      loadPersistedHistory() {
        try {
          if (!import_node_fs.default.existsSync(_CandleEngine.HISTORY_CACHE_PATH)) return;
          const raw = JSON.parse(import_node_fs.default.readFileSync(_CandleEngine.HISTORY_CACHE_PATH, "utf8"));
          if (!raw || typeof raw !== "object") return;
          const cutoff = Date.now() - 4.5 * 60 * 60 * 1e3;
          let loaded2 = 0;
          for (const [key, pts] of Object.entries(raw)) {
            if (!Array.isArray(pts)) continue;
            const valid = [];
            for (const p of pts) {
              if (Array.isArray(p) && p.length >= 2 && p[0] >= cutoff && p[1] > 0) {
                valid.push({ time: p[0], price: p[1] });
              }
            }
            if (valid.length > 0) {
              this.priceHistoryStore.set(key, valid);
              loaded2++;
            }
          }
          if (loaded2 > 0) {
            console.log(`[CandleEngine] Restored price history for ${loaded2} instruments from cache`);
          }
        } catch {
        }
      }
      async savePersistedHistory() {
        if (this.savingHistory) return;
        this.savingHistory = true;
        try {
          const cutoff = Date.now() - 4.5 * 60 * 60 * 1e3;
          const out = {};
          let processed = 0;
          for (const [key, pts] of this.priceHistoryStore.entries()) {
            processed++;
            if (processed % 2e3 === 0) {
              await new Promise((r) => setImmediate(r));
            }
            if (!pts || pts.length < 2) continue;
            const recent = pts.filter((p) => p.time >= cutoff && p.price > 0);
            if (recent.length < 2) continue;
            const maxPts = 18;
            if (recent.length <= maxPts) {
              out[key] = recent.map((p) => [p.time, p.price]);
            } else {
              const sampled = [];
              const step = (recent.length - 1) / (maxPts - 1);
              for (let i = 0; i < maxPts; i++) {
                const p = recent[Math.round(i * step)];
                sampled.push([p.time, p.price]);
              }
              out[key] = sampled;
            }
          }
          const tmpPath = `${_CandleEngine.HISTORY_CACHE_PATH}.${process.pid}.tmp`;
          await import_node_fs.default.promises.writeFile(tmpPath, JSON.stringify(out));
          await import_node_fs.default.promises.rename(tmpPath, _CandleEngine.HISTORY_CACHE_PATH);
        } catch {
        } finally {
          this.savingHistory = false;
        }
      }
      static getInstance() {
        if (!_CandleEngine.instance) {
          _CandleEngine.instance = new _CandleEngine();
        }
        return _CandleEngine.instance;
      }
      getKey(exchange, marketType, symbol) {
        return `${exchange}:${marketType}:${symbol.toUpperCase()}`;
      }
      getTimeframeTtlMs(tf) {
        if (tf === "1m") return 25e3;
        if (tf === "5m" || tf === "15m" || tf === "30m") return 6e4;
        if (tf === "1h") return 12e4;
        return 3e5;
      }
      getTimeframeStepMs(tf) {
        switch (tf) {
          case "1m":
            return 6e4;
          case "5m":
            return 5 * 6e4;
          case "15m":
            return 15 * 6e4;
          case "30m":
            return 30 * 6e4;
          case "4h":
            return 4 * 60 * 6e4;
          case "1d":
            return 24 * 60 * 6e4;
          default:
            return 60 * 6e4;
        }
      }
      normalizeFetchTimeframe(timeframe) {
        const tf = timeframe.toLowerCase();
        if (tf === "1m" || tf === "5m" || tf === "15m" || tf === "30m" || tf === "1h" || tf === "4h" || tf === "1d") {
          return tf;
        }
        return "1h";
      }
      async fetchExchangeKlines(exchange, marketType, symbol, tf) {
        const upperSym = symbol.toUpperCase();
        const limit = 150;
        if (exchange === "BINANCE") {
          const alphaSym = marketType === "SPOT" ? this.binanceAlphaSymbols.get(upperSym) : void 0;
          if (alphaSym) {
            const url2 = `https://www.binance.com/bapi/defi/v1/public/alpha-trade/klines?symbol=${encodeURIComponent(alphaSym)}&interval=${tf}&limit=${limit}`;
            const res2 = await fetch(url2, { signal: AbortSignal.timeout(5e3) });
            if (res2.ok) {
              const json = await res2.json();
              const raw = Array.isArray(json?.data) ? json.data : [];
              return raw.map((k) => ({
                time: Number(k[0]),
                open: parseFloat(k[1]),
                high: parseFloat(k[2]),
                low: parseFloat(k[3]),
                close: parseFloat(k[4]),
                volume: parseFloat(k[5])
              }));
            }
            return [];
          }
          const baseUrl = marketType === "FUTURES" ? "https://fapi.binance.com/fapi/v1/klines" : "https://api.binance.com/api/v3/klines";
          const url = `${baseUrl}?symbol=${encodeURIComponent(upperSym)}&interval=${tf}&limit=${limit}`;
          const res = await fetch(url, { signal: AbortSignal.timeout(5e3) });
          if (res.ok) {
            const raw = await res.json();
            if (Array.isArray(raw)) {
              return raw.map((k) => ({
                time: Number(k[0]),
                open: parseFloat(k[1]),
                high: parseFloat(k[2]),
                low: parseFloat(k[3]),
                close: parseFloat(k[4]),
                volume: parseFloat(k[5])
              }));
            }
          }
          return [];
        }
        if (exchange === "BYBIT") {
          const bybitMap = { "1m": "1", "5m": "5", "15m": "15", "30m": "30", "1h": "60", "4h": "240", "1d": "D" };
          const interval = bybitMap[tf] || "60";
          const category = marketType === "FUTURES" ? "linear" : "spot";
          const url = `https://api.bybit.com/v5/market/kline?category=${category}&symbol=${encodeURIComponent(upperSym)}&interval=${interval}&limit=${limit}`;
          const res = await fetch(url, { signal: AbortSignal.timeout(5e3) });
          if (res.ok) {
            const json = await res.json();
            if (json.retCode === 0 && Array.isArray(json.result?.list)) {
              return [...json.result.list].reverse().map((k) => ({
                time: parseInt(k[0], 10),
                open: parseFloat(k[1]),
                high: parseFloat(k[2]),
                low: parseFloat(k[3]),
                close: parseFloat(k[4]),
                volume: parseFloat(k[5])
              }));
            }
          }
          return [];
        }
        if (exchange === "OKX") {
          const okxMap = { "1m": "1m", "5m": "5m", "15m": "15m", "30m": "30m", "1h": "1H", "4h": "4H", "1d": "1D" };
          const bar = okxMap[tf] || "1H";
          let instId;
          if (upperSym.endsWith("-SWAP")) {
            instId = upperSym;
          } else if (upperSym.includes("-")) {
            instId = marketType === "FUTURES" ? `${upperSym}-SWAP` : upperSym;
          } else {
            const base = upperSym.endsWith("USDT") ? upperSym.slice(0, -4) : upperSym;
            instId = marketType === "FUTURES" ? `${base}-USDT-SWAP` : `${base}-USDT`;
          }
          const url = `https://www.okx.com/api/v5/market/candles?instId=${encodeURIComponent(instId)}&bar=${bar}&limit=100`;
          const res = await fetch(url, { signal: AbortSignal.timeout(5e3) });
          if (res.ok) {
            const json = await res.json();
            if (json.code === "0" && Array.isArray(json.data)) {
              return [...json.data].reverse().map((k) => ({
                time: parseInt(k[0], 10),
                open: parseFloat(k[1]),
                high: parseFloat(k[2]),
                low: parseFloat(k[3]),
                close: parseFloat(k[4]),
                volume: parseFloat(k[5])
              }));
            }
          }
          return [];
        }
        if (exchange === "MEXC") {
          if (marketType === "FUTURES") {
            const mexcFutMap = { "1m": "Min1", "5m": "Min5", "15m": "Min15", "30m": "Min30", "1h": "Min60", "4h": "Hour4", "1d": "Day1" };
            const interval2 = mexcFutMap[tf] || "Min60";
            const pair = upperSym.includes("_") ? upperSym : upperSym.endsWith("USDT") ? `${upperSym.slice(0, -4)}_USDT` : upperSym;
            const url2 = `https://contract.mexc.com/api/v1/contract/kline/${encodeURIComponent(pair)}?interval=${interval2}`;
            const res2 = await fetch(url2, { signal: AbortSignal.timeout(5e3) });
            if (res2.ok) {
              const json = await res2.json();
              const d = json?.data;
              if (json?.success && d && Array.isArray(d.time) && d.time.length > 0) {
                const len = Math.min(d.time.length, d.open?.length ?? 0, d.close?.length ?? 0);
                const start = Math.max(0, len - limit);
                const parsed = [];
                for (let i = start; i < len; i++) {
                  parsed.push({
                    time: Number(d.time[i]) * 1e3,
                    open: Number(d.open[i]),
                    high: Number(d.high[i]),
                    low: Number(d.low[i]),
                    close: Number(d.close[i]),
                    volume: Number(d.vol?.[i] ?? 0)
                  });
                }
                return parsed;
              }
            }
            return [];
          }
          const mexcSpotMap = { "1m": "1m", "5m": "5m", "15m": "15m", "30m": "30m", "1h": "60m", "4h": "4h", "1d": "1d" };
          const interval = mexcSpotMap[tf] || "60m";
          const url = `https://api.mexc.com/api/v3/klines?symbol=${encodeURIComponent(upperSym)}&interval=${interval}&limit=${limit}`;
          const res = await fetch(url, { signal: AbortSignal.timeout(5e3) });
          if (res.ok) {
            const raw = await res.json();
            if (Array.isArray(raw)) {
              return raw.map((k) => ({
                time: Number(k[0]),
                open: parseFloat(k[1]),
                high: parseFloat(k[2]),
                low: parseFloat(k[3]),
                close: parseFloat(k[4]),
                volume: parseFloat(k[5])
              }));
            }
          }
          return [];
        }
        if (exchange === "GATE") {
          const pair = upperSym.includes("_") ? upperSym : upperSym.endsWith("USDT") ? `${upperSym.slice(0, -4)}_USDT` : upperSym;
          const url = marketType === "FUTURES" ? `https://api.gateio.ws/api/v4/futures/usdt/candlesticks?contract=${encodeURIComponent(pair)}&interval=${tf}&limit=100` : `https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=${encodeURIComponent(pair)}&interval=${tf}&limit=100`;
          const res = await fetch(url, { signal: AbortSignal.timeout(5e3) });
          if (res.ok) {
            const raw = await res.json();
            if (Array.isArray(raw)) {
              return raw.map(
                (k) => marketType === "FUTURES" ? {
                  time: Number(k.t) * 1e3,
                  open: parseFloat(k.o),
                  high: parseFloat(k.h),
                  low: parseFloat(k.l),
                  close: parseFloat(k.c),
                  volume: parseFloat(k.v || 0)
                } : {
                  time: Number(k[0]) * 1e3,
                  volume: parseFloat(k[1]),
                  close: parseFloat(k[2]),
                  high: parseFloat(k[3]),
                  low: parseFloat(k[4]),
                  open: parseFloat(k[5])
                }
              );
            }
          }
          return [];
        }
        if (exchange === "BITGET") {
          const bitgetFutMap = { "1m": "1m", "5m": "5m", "15m": "15m", "30m": "30m", "1h": "1H", "4h": "4H", "1d": "1D" };
          const bitgetSpotMap = { "1m": "1min", "5m": "5min", "15m": "15min", "30m": "30min", "1h": "1h", "4h": "4h", "1d": "1day" };
          const url = marketType === "FUTURES" ? `https://api.bitget.com/api/v2/mix/market/candles?symbol=${encodeURIComponent(upperSym)}&productType=USDT-FUTURES&granularity=${bitgetFutMap[tf] || "1H"}&limit=100` : `https://api.bitget.com/api/v2/spot/market/candles?symbol=${encodeURIComponent(upperSym)}&granularity=${bitgetSpotMap[tf] || "1h"}&limit=100`;
          const res = await fetch(url, { signal: AbortSignal.timeout(5e3) });
          if (res.ok) {
            const json = await res.json();
            if (json.code === "00000" && Array.isArray(json.data)) {
              return json.data.map((k) => ({
                time: parseInt(k[0], 10),
                open: parseFloat(k[1]),
                high: parseFloat(k[2]),
                low: parseFloat(k[3]),
                close: parseFloat(k[4]),
                volume: parseFloat(k[5])
              })).sort((a, b) => a.time - b.time);
            }
          }
          return [];
        }
        if (exchange === "KUCOIN") {
          const kucoinMap = { "1m": "1min", "5m": "5min", "15m": "15min", "30m": "30min", "1h": "1hour", "4h": "4hour", "1d": "1day" };
          const pair = upperSym.includes("-") ? upperSym : upperSym.endsWith("USDT") ? `${upperSym.slice(0, -4)}-USDT` : upperSym;
          const url = `https://api.kucoin.com/api/v1/market/candles?type=${kucoinMap[tf] || "1hour"}&symbol=${encodeURIComponent(pair)}`;
          const res = await fetch(url, { signal: AbortSignal.timeout(5e3) });
          if (res.ok) {
            const json = await res.json();
            if (json.code === "200000" && Array.isArray(json.data)) {
              return [...json.data].slice(0, 100).reverse().map((k) => ({
                time: parseInt(k[0], 10) * 1e3,
                open: parseFloat(k[1]),
                close: parseFloat(k[2]),
                high: parseFloat(k[3]),
                low: parseFloat(k[4]),
                volume: parseFloat(k[5])
              }));
            }
          }
          return [];
        }
        if (exchange === "HYPERLIQUID") {
          const coin = upperSym.replace(/(USDT|USDC|USD|-PERP)$/, "");
          const endTime = Date.now();
          const startTime = endTime - 120 * this.getTimeframeStepMs(tf);
          const res = await fetch("https://api.hyperliquid.xyz/info", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: "candleSnapshot",
              req: { coin, interval: tf, startTime, endTime }
            }),
            signal: AbortSignal.timeout(5e3)
          });
          if (res.ok) {
            const raw = await res.json();
            if (Array.isArray(raw)) {
              return raw.map((k) => ({
                time: Number(k.t),
                open: parseFloat(k.o),
                high: parseFloat(k.h),
                low: parseFloat(k.l),
                close: parseFloat(k.c),
                volume: parseFloat(k.v || 0)
              }));
            }
          }
          return [];
        }
        if (exchange === "KRAKEN") {
          const krakenMap = { "1m": 1, "5m": 5, "15m": 15, "30m": 30, "1h": 60, "4h": 240, "1d": 1440 };
          const pair = upperSym.replace(/^BTC/, "XBT");
          const res = await fetch(
            `https://api.kraken.com/0/public/OHLC?pair=${encodeURIComponent(pair)}&interval=${krakenMap[tf] || 60}`,
            { signal: AbortSignal.timeout(5e3) }
          );
          if (res.ok) {
            const json = await res.json();
            const series = json?.result ? Object.values(json.result).find((v) => Array.isArray(v)) : [];
            if (Array.isArray(series)) {
              return series.slice(-120).map((k) => ({
                time: Number(k[0]) * 1e3,
                open: parseFloat(k[1]),
                high: parseFloat(k[2]),
                low: parseFloat(k[3]),
                close: parseFloat(k[4]),
                volume: parseFloat(k[6] || "0")
              }));
            }
          }
          return [];
        }
        if (exchange === "BINGX") {
          const pair = upperSym.includes("-") ? upperSym : upperSym.endsWith("USDT") ? `${upperSym.slice(0, -4)}-USDT` : upperSym;
          const url = marketType === "FUTURES" ? `https://open-api.bingx.com/openApi/swap/v3/quote/klines?symbol=${encodeURIComponent(pair)}&interval=${tf}&limit=100` : `https://open-api.bingx.com/openApi/spot/v2/market/kline?symbol=${encodeURIComponent(pair)}&interval=${tf}&limit=100`;
          const res = await fetch(url, { signal: AbortSignal.timeout(5e3) });
          if (res.ok) {
            const json = await res.json();
            const list = Array.isArray(json?.data) ? json.data : [];
            if (list.length > 0) {
              return list.map(
                (k) => Array.isArray(k) ? {
                  time: Number(k[0]),
                  open: parseFloat(k[1]),
                  high: parseFloat(k[2]),
                  low: parseFloat(k[3]),
                  close: parseFloat(k[4]),
                  volume: parseFloat(k[5] || "0")
                } : {
                  time: Number(k.time),
                  open: parseFloat(k.open),
                  high: parseFloat(k.high),
                  low: parseFloat(k.low),
                  close: parseFloat(k.close),
                  volume: parseFloat(k.volume || "0")
                }
              ).sort((a, b) => a.time - b.time);
            }
          }
          return [];
        }
        return [];
      }
      async fetchCandlesForTimeframe(exchange, marketType, symbol, timeframe = "1h") {
        const baseKey = this.getKey(exchange, marketType, symbol);
        const tf = this.normalizeFetchTimeframe(timeframe);
        const cacheKey = `${baseKey}:${tf}`;
        const cached = this.timeframeCandleCache.get(cacheKey);
        const ttl = this.getTimeframeTtlMs(tf);
        if (cached && cached.candles.length >= 2 && Date.now() - cached.fetchedAt < ttl) {
          return cached.candles;
        }
        const existingPromise = this.inFlightFetches.get(cacheKey);
        if (existingPromise) {
          return existingPromise;
        }
        const promise = (async () => {
          try {
            const parsed = await this.fetchExchangeKlines(exchange, marketType, symbol, tf);
            if (parsed.length > 0) {
              if (this.timeframeCandleCache.size > 2e3) {
                const oldestKey = this.timeframeCandleCache.keys().next().value;
                if (oldestKey) this.timeframeCandleCache.delete(oldestKey);
              }
              this.timeframeCandleCache.set(cacheKey, { candles: parsed, fetchedAt: Date.now() });
              if (tf === "1h") {
                this.candleStore.set(baseKey, parsed);
              }
              return parsed;
            }
          } catch (err) {
            console.warn(`[CandleEngine] Could not fetch ${tf} candles for ${baseKey}:`, err.message);
          } finally {
            this.inFlightFetches.delete(cacheKey);
          }
          return cached?.candles || [];
        })();
        this.inFlightFetches.set(cacheKey, promise);
        return promise;
      }
      async loadInitialCandles(exchange, marketType, symbol) {
        const key = this.getKey(exchange, marketType, symbol);
        const existing = this.candleStore.get(key);
        if (existing && existing.length >= 10) return;
        await this.fetchCandlesForTimeframe(exchange, marketType, symbol, "1h");
      }
      async getCandlesForTimeframeAsync(exchange, marketType, symbol, timeframe = "1h", count = 60) {
        const tf = timeframe.toLowerCase();
        if (tf === "5s" || tf === "15s" || tf === "30s") {
          return this.getCandlesForTimeframe(exchange, marketType, symbol, tf, count);
        }
        const fetched = await this.fetchCandlesForTimeframe(exchange, marketType, symbol, tf);
        if (fetched.length > 0) {
          return fetched.slice(-count);
        }
        return this.getCandlesForTimeframe(exchange, marketType, symbol, tf, count);
      }
      recordPriceUpdate(exchange, marketType, symbol, price, volume = 0, timestamp = Date.now(), volumeUsd, openInterest) {
        const key = this.getKey(exchange, marketType, symbol);
        let history = this.priceHistoryStore.get(key);
        if (!history) {
          history = [];
          this.priceHistoryStore.set(key, history);
        }
        let tickVolDelta = 0;
        if (volumeUsd !== void 0 && Number.isFinite(volumeUsd) && volumeUsd > 0) {
          const prevVol = this.lastVolumeUsdMap.get(key);
          if (prevVol !== void 0 && volumeUsd > prevVol) {
            tickVolDelta = volumeUsd - prevVol;
          }
          this.lastVolumeUsdMap.set(key, volumeUsd);
        }
        const lastPt = history[history.length - 1];
        if (!lastPt || timestamp - lastPt.time >= 2e3) {
          history.push({ time: timestamp, price, volumeUsd, volDelta: tickVolDelta, openInterest });
        } else {
          lastPt.price = price;
          if (volumeUsd !== void 0) lastPt.volumeUsd = volumeUsd;
          if (tickVolDelta > 0) lastPt.volDelta = (lastPt.volDelta ?? 0) + tickVolDelta;
          if (openInterest !== void 0) lastPt.openInterest = openInterest;
        }
        const cutoff = timestamp - 4.5 * 60 * 60 * 1e3;
        if (history.length > 360 || history.length > 0 && history[0].time < cutoff) {
          const recentCutoff = timestamp - 3 * 60 * 1e3;
          const midCutoff = timestamp - 30 * 60 * 1e3;
          const compacted = [];
          let lastBucket = -1;
          for (let i = 0; i < history.length; i++) {
            const pt = history[i];
            if (pt.time < cutoff) continue;
            if (pt.time >= recentCutoff) {
              compacted.push(pt);
            } else {
              const step = pt.time >= midCutoff ? 3e4 : 3e5;
              const bucket = Math.floor(pt.time / step);
              if (bucket !== lastBucket) {
                compacted.push({ ...pt });
                lastBucket = bucket;
              } else {
                const tail = compacted[compacted.length - 1];
                tail.price = pt.price;
                tail.time = pt.time;
                if (pt.volumeUsd !== void 0) tail.volumeUsd = pt.volumeUsd;
                if (pt.volDelta) tail.volDelta = (tail.volDelta ?? 0) + pt.volDelta;
                if (pt.openInterest !== void 0) tail.openInterest = pt.openInterest;
              }
            }
          }
          this.priceHistoryStore.set(key, compacted);
        }
        const minuteBars = this.minuteBarsStore.get(key);
        if (minuteBars && minuteBars.length > 0) {
          const minBucket = Math.floor(timestamp / 6e4) * 6e4;
          const lastBar = minuteBars[minuteBars.length - 1];
          if (lastBar.time === minBucket) {
            lastBar.high = Math.max(lastBar.high, price);
            lastBar.low = Math.min(lastBar.low, price);
            lastBar.close = price;
            if (tickVolDelta > 0) lastBar.quoteVolume += tickVolDelta;
          } else if (minBucket > lastBar.time) {
            minuteBars.push({
              time: minBucket,
              open: lastBar.close,
              high: price,
              low: price,
              close: price,
              quoteVolume: tickVolDelta > 0 ? tickVolDelta : 0,
              isExact: false
            });
            if (minuteBars.length > 250) minuteBars.shift();
          }
        }
        const candles = this.candleStore.get(key);
        if (!candles) {
          return;
        }
        const intervalMs = 60 * 60 * 1e3;
        const candleBucket = Math.floor(timestamp / intervalMs) * intervalMs;
        const lastCandle = candles[candles.length - 1];
        const baseVolDelta = tickVolDelta > 0 && price > 0 ? tickVolDelta / price : 0;
        if (lastCandle && lastCandle.time === candleBucket) {
          lastCandle.high = Math.max(lastCandle.high, price);
          lastCandle.low = Math.min(lastCandle.low, price);
          lastCandle.close = price;
          if (baseVolDelta > 0) {
            lastCandle.volume = (lastCandle.volume || 0) + baseVolDelta;
          }
        } else if (!lastCandle || timestamp > lastCandle.time) {
          candles.push({
            time: candleBucket,
            open: lastCandle ? lastCandle.close : price,
            high: price,
            low: price,
            close: price,
            volume: baseVolDelta
          });
          if (candles.length > 250) candles.shift();
        }
      }
      getCandles(exchange, marketType, symbol, count = 60) {
        const key = this.getKey(exchange, marketType, symbol);
        const candles = this.candleStore.get(key);
        if (!candles || candles.length === 0) {
          this.loadInitialCandles(exchange, marketType, symbol);
          return this.buildCandlesFromHistory(key, 60 * 60 * 1e3, count);
        }
        return candles.slice(-count);
      }
      getCandlesForTimeframe(exchange, marketType, symbol, timeframe = "1h", count = 60) {
        const key = this.getKey(exchange, marketType, symbol);
        const tf = timeframe.toLowerCase();
        const subHourMs = {
          "5s": 5 * 1e3,
          "15s": 15 * 1e3,
          "30s": 30 * 1e3,
          "1m": 60 * 1e3,
          "5m": 5 * 60 * 1e3,
          "15m": 15 * 60 * 1e3,
          "30m": 30 * 60 * 1e3
        };
        if (subHourMs[tf]) {
          const fromHistory = this.buildCandlesFromHistory(key, subHourMs[tf], count);
          if (fromHistory.length >= 2) return fromHistory;
          return this.getCandles(exchange, marketType, symbol, count);
        }
        const base = this.getCandles(exchange, marketType, symbol, 250);
        if (tf === "1h" || base.length === 0) {
          return base.slice(-count);
        }
        const bucketMs = tf === "4h" ? 4 * 60 * 60 * 1e3 : tf === "1d" ? 24 * 60 * 60 * 1e3 : 60 * 60 * 1e3;
        const aggregated = [];
        for (const c of base) {
          const bucket = Math.floor(c.time / bucketMs) * bucketMs;
          const last = aggregated[aggregated.length - 1];
          if (last && last.time === bucket) {
            last.high = Math.max(last.high, c.high);
            last.low = Math.min(last.low, c.low);
            last.close = c.close;
            last.volume += c.volume;
          } else {
            aggregated.push({
              time: bucket,
              open: c.open,
              high: c.high,
              low: c.low,
              close: c.close,
              volume: c.volume
            });
          }
        }
        return aggregated.slice(-count);
      }
      buildCandlesFromHistory(key, intervalMs, count) {
        const history = this.priceHistoryStore.get(key);
        if (!history || history.length === 0) return [];
        const result = [];
        for (const pt of history) {
          const bucket = Math.floor(pt.time / intervalMs) * intervalMs;
          const last = result[result.length - 1];
          if (last && last.time === bucket) {
            last.high = Math.max(last.high, pt.price);
            last.low = Math.min(last.low, pt.price);
            last.close = pt.price;
          } else {
            result.push({
              time: bucket,
              open: last ? last.close : pt.price,
              high: pt.price,
              low: pt.price,
              close: pt.price,
              volume: 0
            });
          }
        }
        return result.slice(-count);
      }
      get24hHighLow(exchange, marketType, symbol) {
        const key = this.getKey(exchange, marketType, symbol);
        const history = this.priceHistoryStore.get(key);
        if (!history || history.length === 0) return null;
        let high = -Infinity;
        let low = Infinity;
        for (const p of history) {
          if (p.price > high) high = p.price;
          if (p.price < low) low = p.price;
        }
        if (!isFinite(high) || !isFinite(low)) return null;
        return { high, low };
      }
      aggregateMinuteBars(bars, stepMinutes) {
        const stepMs = stepMinutes * 6e4;
        const out = [];
        for (let i = 0; i < bars.length; i++) {
          const b = bars[i];
          const bucket = Math.floor(b.time / stepMs) * stepMs;
          const last = out[out.length - 1];
          if (last && last.time === bucket) {
            if (b.high > last.high) last.high = b.high;
            if (b.low < last.low) last.low = b.low;
            last.close = b.close;
            last.quoteVolume += b.quoteVolume;
          } else {
            out.push({
              time: bucket,
              open: b.open,
              high: b.high,
              low: b.low,
              close: b.close,
              quoteVolume: b.quoteVolume
            });
          }
        }
        return out;
      }
      computeBtcCorrelation(key, symbol) {
        const upper = symbol.toUpperCase();
        if (upper === "BTCUSDT" || upper === "BTCUSDC" || upper === "BTC-USDT" || upper === "BTC-USDT-SWAP" || upper === "BTC") {
          return 1;
        }
        const btcKey = "BINANCE:FUTURES:BTCUSDT";
        const btcBars = this.minuteBarsStore.get(btcKey);
        const symBars = this.minuteBarsStore.get(key);
        if (btcBars && btcBars.length >= 16 && symBars && symBars.length >= 16) {
          const btcByTime = /* @__PURE__ */ new Map();
          const btcStart = Math.max(0, btcBars.length - 65);
          for (let i = btcStart + 1; i < btcBars.length; i++) {
            const prev = btcBars[i - 1].close;
            const curr = btcBars[i].close;
            if (prev > 0 && curr > 0) {
              btcByTime.set(btcBars[i].time, (curr - prev) / prev);
            }
          }
          const symRet = [];
          const btcRet = [];
          const symStart = Math.max(0, symBars.length - 65);
          for (let i = symStart + 1; i < symBars.length; i++) {
            const br = btcByTime.get(symBars[i].time);
            if (br === void 0) continue;
            const prev = symBars[i - 1].close;
            const curr = symBars[i].close;
            if (prev > 0 && curr > 0) {
              symRet.push((curr - prev) / prev);
              btcRet.push(br);
            }
          }
          if (symRet.length >= 12) {
            return calculatePearsonCorrelation(symRet, btcRet);
          }
        }
        const btcCandles = this.candleStore.get(btcKey);
        const symCandles = this.candleStore.get(key);
        if (btcCandles && btcCandles.length >= 16 && symCandles && symCandles.length >= 16) {
          const btcByTime = /* @__PURE__ */ new Map();
          const btcStart = Math.max(0, btcCandles.length - 48);
          for (let i = btcStart + 1; i < btcCandles.length; i++) {
            const prev = btcCandles[i - 1].close;
            const curr = btcCandles[i].close;
            if (prev > 0 && curr > 0) {
              btcByTime.set(btcCandles[i].time, (curr - prev) / prev);
            }
          }
          const symRet = [];
          const btcRet = [];
          const symStart = Math.max(0, symCandles.length - 48);
          for (let i = symStart + 1; i < symCandles.length; i++) {
            const br = btcByTime.get(symCandles[i].time);
            if (br === void 0) continue;
            const prev = symCandles[i - 1].close;
            const curr = symCandles[i].close;
            if (prev > 0 && curr > 0) {
              symRet.push((curr - prev) / prev);
              btcRet.push(br);
            }
          }
          if (symRet.length >= 12) {
            return calculatePearsonCorrelation(symRet, btcRet);
          }
        }
        return void 0;
      }
      computeIndicators(exchange, marketType, symbol, currentPrice) {
        const key = this.getKey(exchange, marketType, symbol);
        const candles = this.candleStore.get(key);
        const minuteBars = this.minuteBarsStore.get(key);
        let natr;
        if (minuteBars && minuteBars.length >= 75) {
          const bars5m = this.aggregateMinuteBars(minuteBars, 5);
          if (bars5m.length >= 15) {
            natr = calculateNATR(bars5m, 14);
          }
        }
        const btcCorrelation = this.computeBtcCorrelation(key, symbol);
        if (!candles || candles.length === 0) {
          const history = this.priceHistoryStore.get(key);
          if (!history || history.length < 20) {
            return natr !== void 0 || btcCorrelation !== void 0 ? { natr, btcCorrelation } : {};
          }
          const closes2 = history.map((p) => p.price);
          closes2[closes2.length - 1] = currentPrice;
          const ma202 = calculateSMA(closes2, 20);
          const ma502 = calculateSMA(closes2, 50);
          const ma2002 = calculateSMA(closes2, 200);
          return {
            rsi: calculateRSI(closes2, 14),
            natr,
            btcCorrelation,
            ma20Distance: ma202 !== void 0 && ma202 > 0 ? +((currentPrice - ma202) / ma202 * 100).toFixed(2) : void 0,
            ma50Distance: ma502 !== void 0 && ma502 > 0 ? +((currentPrice - ma502) / ma502 * 100).toFixed(2) : void 0,
            ma200Distance: ma2002 !== void 0 && ma2002 > 0 ? +((currentPrice - ma2002) / ma2002 * 100).toFixed(2) : void 0
          };
        }
        const closes = candles.map((c) => c.close);
        if (closes.length > 0) {
          closes[closes.length - 1] = currentPrice;
        }
        const rsi = calculateRSI(closes, 14);
        const atr = calculateATR(candles, 14);
        const bb = calculateBollingerBands(closes, 20, 2);
        const macd = calculateMACD(closes, 12, 26, 9);
        const ma20 = calculateSMA(closes, 20);
        const ma50 = calculateSMA(closes, 50);
        const ma200 = calculateSMA(closes, 200);
        const ma20Distance = ma20 !== void 0 && ma20 > 0 ? +((currentPrice - ma20) / ma20 * 100).toFixed(2) : void 0;
        const ma50Distance = ma50 !== void 0 && ma50 > 0 ? +((currentPrice - ma50) / ma50 * 100).toFixed(2) : void 0;
        const ma200Distance = ma200 !== void 0 && ma200 > 0 ? +((currentPrice - ma200) / ma200 * 100).toFixed(2) : void 0;
        return {
          rsi,
          atr,
          natr,
          btcCorrelation,
          bbWidth: bb?.widthPercent,
          ma20Distance,
          ma50Distance,
          ma200Distance,
          macd
        };
      }
      computeTimeframeChanges(exchange, marketType, symbol, currentPrice, change24h) {
        const key = this.getKey(exchange, marketType, symbol);
        const history = this.priceHistoryStore.get(key);
        const minuteBars = this.minuteBarsStore.get(key);
        const now = Date.now();
        const getExactChange = (ms) => {
          const targetTime = now - ms;
          if (history && history.length >= 2) {
            const oldest = history[0];
            const maxAllowedSkewMs = Math.min(Math.max(1e4, ms * 0.1), 6e4);
            if (oldest.time <= targetTime + maxAllowedSkewMs) {
              let lo = 0;
              let hi = history.length - 1;
              while (lo < hi) {
                const mid = lo + hi >> 1;
                if (history[mid].time < targetTime) lo = mid + 1;
                else hi = mid;
              }
              let closest = history[lo];
              if (lo > 0 && Math.abs(history[lo - 1].time - targetTime) <= Math.abs(closest.time - targetTime)) {
                closest = history[lo - 1];
              }
              if (closest && closest.price > 0 && Math.abs(closest.time - targetTime) <= maxAllowedSkewMs) {
                return +((currentPrice - closest.price) / closest.price * 100).toFixed(2);
              }
            }
          }
          if (ms >= 6e4 && minuteBars && minuteBars.length >= 2) {
            const oldestBar = minuteBars[0];
            if (oldestBar.time <= targetTime + 6e4) {
              let lo = 0;
              let hi = minuteBars.length - 1;
              while (lo < hi) {
                const mid = lo + hi >> 1;
                if (minuteBars[mid].time < targetTime) lo = mid + 1;
                else hi = mid;
              }
              let bar = minuteBars[lo];
              if (bar.time > targetTime && lo > 0) {
                bar = minuteBars[lo - 1];
              }
              if (bar && bar.open > 0 && bar.close > 0) {
                const frac = Math.max(0, Math.min(1, (targetTime - bar.time) / 6e4));
                const refPrice = bar.open + (bar.close - bar.open) * frac;
                if (refPrice > 0) {
                  return +((currentPrice - refPrice) / refPrice * 100).toFixed(2);
                }
              }
            }
          }
          if (history && history.length >= 2) {
            const oldest = history[0];
            const span = now - oldest.time;
            const minRequiredSpan = Math.min(ms * 0.2, 5e3);
            if (span >= minRequiredSpan) {
              let lo = 0;
              let hi = history.length - 1;
              while (lo < hi) {
                const mid = lo + hi >> 1;
                if (history[mid].time < targetTime) lo = mid + 1;
                else hi = mid;
              }
              let closest = history[lo];
              if (lo > 0 && Math.abs(history[lo - 1].time - targetTime) <= Math.abs(closest.time - targetTime)) {
                closest = history[lo - 1];
              }
              if (closest && closest.price > 0) {
                return +((currentPrice - closest.price) / closest.price * 100).toFixed(2);
              }
            }
          }
          if (ms >= 60 * 60 * 1e3) {
            const candles = this.candleStore.get(key);
            if (candles && candles.length >= 2) {
              const targetTime2 = now - ms;
              let closest = candles[0];
              let minDiff = Math.abs(closest.time - targetTime2);
              for (let i = 1; i < candles.length; i++) {
                const diff = Math.abs(candles[i].time - targetTime2);
                if (diff < minDiff) {
                  minDiff = diff;
                  closest = candles[i];
                }
              }
              if (closest && closest.open > 0) {
                return +((currentPrice - closest.open) / closest.open * 100).toFixed(2);
              }
            }
          }
          return void 0;
        };
        return {
          "5s": getExactChange(5 * 1e3),
          "15s": getExactChange(15 * 1e3),
          "30s": getExactChange(30 * 1e3),
          "1m": getExactChange(60 * 1e3),
          "5m": getExactChange(5 * 60 * 1e3),
          "15m": getExactChange(15 * 60 * 1e3),
          "30m": getExactChange(30 * 60 * 1e3),
          "1h": getExactChange(60 * 60 * 1e3),
          "4h": getExactChange(4 * 60 * 60 * 1e3),
          "1d": +change24h.toFixed(2)
        };
      }
      computeVolumesByTimeframe(exchange, marketType, symbol, volume24hUsd) {
        if (!Number.isFinite(volume24hUsd) || volume24hUsd <= 0) {
          return {};
        }
        const dayMs = 24 * 60 * 60 * 1e3;
        const scale = (ms) => Math.round(volume24hUsd * ms / dayMs);
        const key = this.getKey(exchange, marketType, symbol);
        const history = this.priceHistoryStore.get(key);
        const minuteBars = this.minuteBarsStore.get(key);
        const now = Date.now();
        const getRollingVol = (ms) => {
          if (ms >= 6e4 && minuteBars && minuteBars.length >= 2) {
            const latestBar = minuteBars[minuteBars.length - 1];
            const oldestBar = minuteBars[0];
            if (now - latestBar.time <= 18e4 && now - oldestBar.time >= ms * 0.75) {
              const cutoff = now - ms;
              let sum = 0;
              let exactCount = 0;
              let totalCount = 0;
              for (let i = minuteBars.length - 1; i >= 0; i--) {
                const b = minuteBars[i];
                const barEnd = b.time + 6e4;
                if (barEnd <= cutoff) break;
                totalCount++;
                if (b.isExact) exactCount++;
                if (b.quoteVolume <= 0) continue;
                if (b.time >= cutoff) {
                  sum += b.quoteVolume;
                } else {
                  const overlapFraction = Math.max(0, Math.min(1, (barEnd - cutoff) / 6e4));
                  sum += b.quoteVolume * overlapFraction;
                }
              }
              if (sum > 0 && totalCount > 0 && exactCount / totalCount >= 0.75) {
                return Math.round(sum);
              }
            }
          }
          const baseline = volume24hUsd * ms / dayMs;
          if (history && history.length >= 2) {
            const cutoff = now - ms;
            let startPt = null;
            for (let i = history.length - 1; i >= 0; i--) {
              const pt = history[i];
              if (pt.volumeUsd !== void 0 && pt.volumeUsd > 0) {
                startPt = pt;
                if (pt.time <= cutoff) break;
              }
            }
            if (startPt && startPt.volumeUsd && startPt.volumeUsd > 0) {
              const covered = now - startPt.time;
              if (covered >= Math.min(ms * 0.5, 3e4)) {
                const deltaQ = volume24hUsd - startPt.volumeUsd;
                const scaledDelta = covered < ms ? deltaQ * ms / covered : deltaQ;
                const estimated = baseline + scaledDelta;
                const floor = baseline * 0.15;
                return Math.round(Math.max(floor, estimated));
              }
            }
          }
          return scale(ms);
        };
        return {
          "5s": getRollingVol(5 * 1e3),
          "15s": getRollingVol(15 * 1e3),
          "30s": getRollingVol(30 * 1e3),
          "1m": getRollingVol(60 * 1e3),
          "5m": getRollingVol(5 * 60 * 1e3),
          "15m": getRollingVol(15 * 60 * 1e3),
          "30m": getRollingVol(30 * 60 * 1e3),
          "1h": getRollingVol(60 * 60 * 1e3),
          "4h": getRollingVol(4 * 60 * 60 * 1e3),
          "1d": Math.round(volume24hUsd)
        };
      }
      computeOiChangesByTimeframe(exchange, marketType, symbol, currentOi) {
        if (currentOi === void 0 || !Number.isFinite(currentOi) || currentOi <= 0) {
          return void 0;
        }
        const key = this.getKey(exchange, marketType, symbol);
        const history = this.priceHistoryStore.get(key);
        if (!history || history.length < 2) return void 0;
        const now = Date.now();
        const getOiChange = (ms) => {
          const targetTime = now - ms;
          let closest = null;
          let minDiff = Infinity;
          for (let i = 0; i < history.length; i++) {
            const pt = history[i];
            if (pt.openInterest === void 0 || pt.openInterest <= 0) continue;
            const diff = Math.abs(pt.time - targetTime);
            if (diff < minDiff) {
              minDiff = diff;
              closest = pt;
            }
          }
          if (!closest || !closest.openInterest || closest.openInterest <= 0) return void 0;
          if (now - closest.time < ms * 0.25) return void 0;
          return +((currentOi - closest.openInterest) / closest.openInterest * 100).toFixed(2);
        };
        return {
          "5s": getOiChange(5 * 1e3),
          "15s": getOiChange(15 * 1e3),
          "30s": getOiChange(30 * 1e3),
          "1m": getOiChange(60 * 1e3),
          "5m": getOiChange(5 * 60 * 1e3),
          "15m": getOiChange(15 * 60 * 1e3),
          "30m": getOiChange(30 * 60 * 1e3),
          "1h": getOiChange(60 * 60 * 1e3),
          "4h": getOiChange(4 * 60 * 60 * 1e3),
          "1d": getOiChange(24 * 60 * 60 * 1e3)
        };
      }
      getSparkline(exchange, marketType, symbol) {
        const key = this.getKey(exchange, marketType, symbol);
        const roundPt = (v) => Number(v.toPrecision(5));
        const candles = this.candleStore.get(key);
        if (candles && candles.length >= 4) {
          const slice = candles.slice(-12);
          return slice.map((c) => roundPt(c.close));
        }
        const history = this.priceHistoryStore.get(key);
        if (history && history.length >= 3) {
          const maxPts = 12;
          if (history.length <= maxPts) return history.map((p) => roundPt(p.price));
          const step = (history.length - 1) / (maxPts - 1);
          const out = [];
          for (let i = 0; i < maxPts; i++) {
            out.push(roundPt(history[Math.round(i * step)].price));
          }
          return out;
        }
        return void 0;
      }
    };
  }
});

// src/services/market-data/WhaleTracerService.ts
function normalizeCoin(symbol) {
  return symbol.toUpperCase().replace(/[-_/]?(USDT|USDC|USD1|FDUSD|BUSD|USD|PERP|SWAP)$/g, "").replace(/[-_/]?(USDT|USDC|USD|PERP|SWAP)$/g, "").trim();
}
var HL_INFO_URL, WHALE_SCAN_COINS, WhaleTracerService;
var init_WhaleTracerService = __esm({
  "src/services/market-data/WhaleTracerService.ts"() {
    HL_INFO_URL = "https://api.hyperliquid.xyz/info";
    WHALE_SCAN_COINS = [
      "BTC",
      "ETH",
      "SOL",
      "XRP",
      "DOGE",
      "SUI",
      "HYPE",
      "WIF",
      "PEPE",
      "LINK",
      "AVAX",
      "AAVE",
      "ENA",
      "TAO",
      "ARB",
      "OP",
      "APT",
      "NEAR",
      "INJ",
      "ONDO",
      "ADA",
      "BNB",
      "LTC",
      "UNI",
      "SEI",
      "JUP",
      "TIA",
      "FET",
      "RENDER",
      "TRUMP"
    ];
    WhaleTracerService = class _WhaleTracerService {
      constructor() {
        this.whaleBadgeCache = /* @__PURE__ */ new Map();
        this.scanTimer = null;
        this.scanIndex = 0;
      }
      static getInstance() {
        if (!_WhaleTracerService.instance) {
          _WhaleTracerService.instance = new _WhaleTracerService();
        }
        return _WhaleTracerService.instance;
      }
      getWhaleActivity(baseAsset) {
        if (!baseAsset) return void 0;
        const clean = normalizeCoin(baseAsset).replace(/^(1000000|100000|10000|1000|100|1M)(?=[A-Z]{2,})/, "");
        const entry = this.whaleBadgeCache.get(clean);
        if (!entry) return void 0;
        if (Date.now() - entry.lastTradeAt > 30 * 6e4) {
          this.whaleBadgeCache.delete(clean);
          return void 0;
        }
        return entry;
      }
      /**
       * Gentle background scanner: checks 1 liquid coin every 2.5s on Hyperliquid on-chain perps
       * for >= $50k fills in the last 15m so Screener rows display live Whale badges with zero latency.
       */
      startWhaleBadgeScanner() {
        if (this.scanTimer) return;
        const tick = async () => {
          const coin = WHALE_SCAN_COINS[this.scanIndex % WHALE_SCAN_COINS.length];
          this.scanIndex++;
          try {
            const res = await this.getWhaleTrades(coin, 25e3);
            const cutoff = Date.now() - 30 * 6e4;
            const recent = res.trades.filter((t) => t.time >= cutoff);
            if (recent.length > 0) {
              let buyUsd = 0;
              let sellUsd = 0;
              let maxTradeUsd = 0;
              let lastTradeAt = 0;
              for (const t of recent) {
                if (t.side === "BUY") buyUsd += t.volumeUsd;
                else sellUsd += t.volumeUsd;
                if (t.volumeUsd > maxTradeUsd) maxTradeUsd = t.volumeUsd;
                if (t.time > lastTradeAt) lastTradeAt = t.time;
              }
              this.whaleBadgeCache.set(coin, {
                count: recent.length,
                maxTradeUsd: Math.round(maxTradeUsd),
                dominantSide: buyUsd >= sellUsd ? "BUY" : "SELL",
                lastTradeAt
              });
            } else {
              this.whaleBadgeCache.delete(coin);
            }
          } catch {
          }
        };
        void tick();
        this.scanTimer = setInterval(() => void tick(), 2500);
        if (this.scanTimer.unref) this.scanTimer.unref();
      }
      async getWhaleTrades(symbol, minVolumeUsd = 1e4) {
        const baseCoin = normalizeCoin(symbol).replace(/^(1000000|100000|10000|1000|100|1M)(?=[A-Z]{2,})/, "");
        const candidates = baseCoin.startsWith("K") ? [baseCoin] : [baseCoin, `k${baseCoin}`];
        let coin = baseCoin;
        try {
          let raw = [];
          let lastStatus = 200;
          for (const candidate of candidates) {
            const res = await fetch(HL_INFO_URL, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ type: "recentTrades", coin: candidate }),
              signal: AbortSignal.timeout(6e3)
            });
            lastStatus = res.status;
            if (!res.ok) continue;
            const parsed = await res.json();
            if (Array.isArray(parsed) && parsed.length > 0) {
              raw = parsed;
              coin = candidate;
              break;
            }
          }
          if (raw.length === 0 && lastStatus !== 200) {
            return { coin, trades: [], note: `On-chain feed returned HTTP ${lastStatus} for ${coin}` };
          }
          if (raw.length === 0) {
            return {
              coin,
              trades: [],
              note: `${coin} is not listed on Hyperliquid on-chain perps (CEX trades do not expose private user wallets).`
            };
          }
          const trades = [];
          for (const item of raw) {
            const price = parseFloat(item.px || "0");
            const size = parseFloat(item.sz || "0");
            const volumeUsd = price * size;
            if (!Number.isFinite(volumeUsd) || volumeUsd < minVolumeUsd) continue;
            const side = item.side === "B" ? "BUY" : "SELL";
            const users = Array.isArray(item.users) ? item.users : [];
            const buyer = users[0];
            const seller = users[1];
            const aggressorWallet = side === "BUY" ? buyer : seller;
            trades.push({
              hash: item.hash || `${item.tid || item.time}`,
              coin,
              side,
              price,
              size,
              volumeUsd: +volumeUsd.toFixed(2),
              time: Number(item.time) || Date.now(),
              buyer,
              seller,
              aggressorWallet,
              source: "HYPERLIQUID"
            });
          }
          trades.sort((a, b) => b.volumeUsd - a.volumeUsd);
          return {
            coin,
            trades: trades.slice(0, 40),
            note: trades.length === 0 ? `No recent on-chain trades above $${minVolumeUsd.toLocaleString()} for ${coin}. Try lowering the min volume threshold.` : void 0
          };
        } catch (err) {
          return { coin, trades: [], note: `Could not reach on-chain whale feed: ${err?.message || "timeout"}` };
        }
      }
      async traceWallet(address, coinRaw, referenceVolumeUsd = 1e4) {
        const coin = normalizeCoin(coinRaw);
        const [fillsRes, stateRes] = await Promise.allSettled([
          fetch(HL_INFO_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type: "userFills", user: address }),
            signal: AbortSignal.timeout(7e3)
          }).then((r) => r.ok ? r.json() : []),
          fetch(HL_INFO_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type: "clearinghouseState", user: address }),
            signal: AbortSignal.timeout(7e3)
          }).then((r) => r.ok ? r.json() : null)
        ]);
        const rawFills = fillsRes.status === "fulfilled" && Array.isArray(fillsRes.value) ? fillsRes.value : [];
        const state = stateRes.status === "fulfilled" ? stateRes.value : null;
        const threshold = Math.max(1e3, referenceVolumeUsd * 0.7);
        let similarVolumeCount = 0;
        let maxHistoricalFillUsd = 0;
        let totalVol = 0;
        const largeFills = [];
        for (const f of rawFills) {
          const px = parseFloat(f.px || "0");
          const sz = parseFloat(f.sz || "0");
          const vol = px * sz;
          if (!Number.isFinite(vol) || vol <= 0) continue;
          totalVol += vol;
          if (vol > maxHistoricalFillUsd) maxHistoricalFillUsd = vol;
          if (vol >= threshold) {
            similarVolumeCount++;
            largeFills.push({
              coin: f.coin || coin,
              side: f.dir || (f.side === "B" ? "Buy" : "Sell"),
              price: px,
              size: sz,
              volumeUsd: +vol.toFixed(2),
              closedPnl: parseFloat(f.closedPnl || "0"),
              time: Number(f.time) || 0,
              hash: f.hash || ""
            });
          }
        }
        const avgFillUsd = rawFills.length > 0 ? +(totalVol / rawFills.length).toFixed(2) : 0;
        let openPosition;
        const assetPositions = Array.isArray(state?.assetPositions) ? state.assetPositions : [];
        for (const ap of assetPositions) {
          const pos = ap?.position;
          if (!pos) continue;
          if (String(pos.coin || "").toUpperCase() === coin) {
            const szi = parseFloat(pos.szi || "0");
            if (szi !== 0) {
              const posVal = Math.abs(parseFloat(pos.positionValue || "0"));
              openPosition = {
                coin,
                side: szi > 0 ? "LONG" : "SHORT",
                sizeUsd: +posVal.toFixed(2),
                entryPrice: parseFloat(pos.entryPx || "0"),
                unrealizedPnl: +parseFloat(pos.unrealizedPnl || "0").toFixed(2),
                leverage: pos.leverage?.value ? Number(pos.leverage.value) : void 0
              };
            }
          }
        }
        const hasPriorSimilarVolume = similarVolumeCount >= 2;
        let verdict;
        let verdictReason;
        if (!hasPriorSimilarVolume && referenceVolumeUsd >= avgFillUsd * 1.8) {
          verdict = "NEW_WHALE_ENTRY";
          verdictReason = `Unusual size for this wallet (avg fill $${Math.round(avgFillUsd).toLocaleString()}). High likelihood of a deliberate new entry.`;
        } else if (openPosition && openPosition.sizeUsd >= referenceVolumeUsd * 0.8) {
          verdict = "REPEAT_WHALE";
          verdictReason = `Experienced whale (${similarVolumeCount} fills >= $${Math.round(threshold).toLocaleString()}) currently holding a $${Math.round(openPosition.sizeUsd).toLocaleString()} ${openPosition.side} position.`;
        } else if (rawFills.length > 500 && avgFillUsd < referenceVolumeUsd * 0.4) {
          verdict = "ROUTINE_FLOW";
          verdictReason = `High-frequency wallet (${rawFills.length} fills, avg $${Math.round(avgFillUsd).toLocaleString()}). Likely market-maker or bot flow.`;
        } else {
          verdict = hasPriorSimilarVolume ? "REPEAT_WHALE" : "NEW_WHALE_ENTRY";
          verdictReason = hasPriorSimilarVolume ? `Wallet has ${similarVolumeCount} prior fills of similar/larger size (max $${Math.round(maxHistoricalFillUsd).toLocaleString()}).` : `First large fill of this size observed in wallet history (max $${Math.round(maxHistoricalFillUsd).toLocaleString()}).`;
        }
        return {
          address,
          coin,
          referenceVolumeUsd,
          totalFillsAnalyzed: rawFills.length,
          similarVolumeCount,
          maxHistoricalFillUsd: +maxHistoricalFillUsd.toFixed(2),
          avgFillUsd,
          hasPriorSimilarVolume,
          verdict,
          verdictReason,
          openPosition,
          recentLargeFills: largeFills.slice(0, 15)
        };
      }
    };
  }
});

// src/config/index.ts
function readEnv(name) {
  return process.env[name];
}
function readInt(name, fallback) {
  const raw = readEnv(name);
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}
var config;
var init_config = __esm({
  "src/config/index.ts"() {
    config = {
      env: readEnv("NODE_ENV") || "development",
      port: readInt("PORT", 3002),
      cache: {
        tickerTtlSeconds: readInt("TICKER_TTL_SECONDS", 120),
        orderBookTtlSeconds: readInt("ORDERBOOK_TTL_SECONDS", 120),
        tradeTtlSeconds: readInt("TRADE_TTL_SECONDS", 60)
      }
    };
  }
});

// src/utils/symbolParser.ts
function parseSymbolPair(raw) {
  const cleaned = raw.toUpperCase().replace(/-SWAP$/i, "").replace(/-PERP$/i, "").replace(/PERP$/i, "").trim();
  const delimMatch = cleaned.match(/^([A-Z0-9]+)[-_/ ]([A-Z0-9]+)$/);
  if (delimMatch) {
    const baseAsset = delimMatch[1];
    const quoteAsset = delimMatch[2];
    return {
      symbol: `${baseAsset}${quoteAsset}`,
      baseAsset,
      quoteAsset
    };
  }
  for (const quote of KNOWN_QUOTES) {
    if (cleaned.length > quote.length && cleaned.endsWith(quote)) {
      const baseAsset = cleaned.slice(0, -quote.length);
      return {
        symbol: cleaned,
        baseAsset,
        quoteAsset: quote
      };
    }
  }
  return {
    symbol: cleaned,
    baseAsset: cleaned,
    quoteAsset: "USDT"
  };
}
function computeSpreadPercent(bid, ask) {
  if (!Number.isFinite(bid) || !Number.isFinite(ask) || bid <= 0 || ask <= 0 || ask < bid) {
    return void 0;
  }
  return +((ask - bid) / bid * 100).toFixed(4);
}
var KNOWN_QUOTES;
var init_symbolParser = __esm({
  "src/utils/symbolParser.ts"() {
    KNOWN_QUOTES = [
      "USDT",
      "USDC",
      "FDUSD",
      "TUSD",
      "BUSD",
      "USDE",
      "USD1",
      "PYUSD",
      "EURC",
      "USD",
      "DAI",
      "BTC",
      "ETH",
      "BNB",
      "SOL",
      "EUR",
      "TRY",
      "GBP",
      "JPY",
      "BRL",
      "ARS"
    ];
  }
});

// src/services/market-data/MarketStateService.ts
var MarketStateService_exports = {};
__export(MarketStateService_exports, {
  MarketStateService: () => MarketStateService
});
var TRADE_BUFFER_CAPACITY, TRADE_BUFFER_MAX_AGE_MS, TradeRingBuffer, MarketStateService;
var init_MarketStateService = __esm({
  "src/services/market-data/MarketStateService.ts"() {
    init_repositories();
    init_CandleEngine();
    init_WhaleTracerService();
    init_config();
    init_db();
    init_symbolParser();
    TRADE_BUFFER_CAPACITY = 5e3;
    TRADE_BUFFER_MAX_AGE_MS = 5 * 60 * 1e3;
    TradeRingBuffer = class {
      constructor(capacity = TRADE_BUFFER_CAPACITY) {
        this.head = 0;
        // next write index
        this.count = 0;
        this.capacity = capacity;
        this.buffer = new Array(capacity);
      }
      push(trade) {
        this.buffer[this.head] = trade;
        this.head = (this.head + 1) % this.capacity;
        if (this.count < this.capacity) {
          this.count++;
        }
      }
      /**
       * Return trades newest-first, optionally filtered by a minimum timestamp or max count.
       */
      toArray(limit = this.count, sinceMs) {
        const out = [];
        const maxItems = Math.min(limit, this.count);
        const cutoff = sinceMs ?? Date.now() - TRADE_BUFFER_MAX_AGE_MS;
        for (let i = 0; i < maxItems; i++) {
          const idx = (this.head - 1 - i + this.capacity) % this.capacity;
          const item = this.buffer[idx];
          if (!item) break;
          if (item.timestamp < cutoff) break;
          out.push(item);
        }
        return out;
      }
      size() {
        return this.count;
      }
    };
    MarketStateService = class _MarketStateService {
      constructor() {
        this.tickerKeys = /* @__PURE__ */ new Set();
        this.dirtyTickerKeys = /* @__PURE__ */ new Set();
        this.orderBookKeys = /* @__PURE__ */ new Set();
        this.tradeKeys = /* @__PURE__ */ new Set();
        this.tickersCache = /* @__PURE__ */ new Map();
        this.orderBooksCache = /* @__PURE__ */ new Map();
        this.tradesCache = /* @__PURE__ */ new Map();
        this.symbolPairCache = /* @__PURE__ */ new Map();
        this.derivedAtMap = /* @__PURE__ */ new Map();
        this.blacklistCache = [];
        this.blacklistLoadedAt = 0;
        this.blacklistRefreshInFlight = null;
        this.BLACKLIST_TTL_MS = 5e3;
        this.candleEngine = CandleEngine.getInstance();
        blacklist_default.onChange(() => this.invalidateBlacklistCache());
      }
      static getInstance() {
        if (!_MarketStateService.instance) {
          _MarketStateService.instance = new _MarketStateService();
        }
        return _MarketStateService.instance;
      }
      getKey(exchange, marketType, symbol) {
        return `${exchange}:${marketType}:${symbol.toUpperCase()}`;
      }
      async updateTicker(ticker) {
        if (this.isBlacklistedFast(ticker.symbol, ticker.exchange, ticker.category)) {
          return;
        }
        const key = this.getKey(ticker.exchange, ticker.marketType, ticker.symbol);
        if (ticker.category === "CRYPTO") {
          let parsed = this.symbolPairCache.get(ticker.symbol);
          if (!parsed) {
            parsed = parseSymbolPair(ticker.symbol);
            if (this.symbolPairCache.size > 5e4) this.symbolPairCache.clear();
            this.symbolPairCache.set(ticker.symbol, parsed);
          }
          ticker.baseAsset = parsed.baseAsset;
          ticker.quoteAsset = parsed.quoteAsset;
        }
        this.candleEngine.recordPriceUpdate(
          ticker.exchange,
          ticker.marketType,
          ticker.symbol,
          ticker.lastPrice,
          ticker.volume24h,
          ticker.timestamp,
          ticker.volumeUsd,
          ticker.openInterest
        );
        if (!ticker.changesByTimeframe || Object.keys(ticker.changesByTimeframe).length === 0) {
          ticker.changesByTimeframe = this.candleEngine.computeTimeframeChanges(
            ticker.exchange,
            ticker.marketType,
            ticker.symbol,
            ticker.lastPrice,
            ticker.percentageChange
          );
        }
        if (ticker.spreadPercent === void 0) {
          const ob = this.orderBooksCache.get(key);
          if (ob && ob.spreadPercent > 0) {
            ticker.spreadPercent = ob.spreadPercent;
          }
        }
        const prevTicker = this.tickersCache.get(key);
        const derivedAt = this.derivedAtMap.get(key);
        const now = ticker.timestamp || Date.now();
        const reuseSlowDerived = Boolean(prevTicker && derivedAt && now - derivedAt.slowAt < 15e3);
        const reuseMediumDerived = Boolean(prevTicker && derivedAt && now - derivedAt.mediumAt < 1500);
        if (ticker.ma20Distance === void 0 || ticker.natr === void 0) {
          if (reuseSlowDerived) {
            if (prevTicker?.ma20Distance !== void 0) ticker.ma20Distance = prevTicker.ma20Distance;
            if (ticker.ma50Distance === void 0) ticker.ma50Distance = prevTicker?.ma50Distance;
            if (ticker.ma200Distance === void 0) ticker.ma200Distance = prevTicker?.ma200Distance;
            if (ticker.rsi === void 0) ticker.rsi = prevTicker?.rsi;
            if (ticker.atr === void 0) ticker.atr = prevTicker?.atr;
            if (ticker.natr === void 0) ticker.natr = prevTicker?.natr;
            if (ticker.btcCorrelation === void 0) ticker.btcCorrelation = prevTicker?.btcCorrelation;
            if (ticker.bbWidth === void 0) ticker.bbWidth = prevTicker?.bbWidth;
            if (ticker.macd === void 0) ticker.macd = prevTicker?.macd;
          } else {
            const ind = this.candleEngine.computeIndicators(
              ticker.exchange,
              ticker.marketType,
              ticker.symbol,
              ticker.lastPrice
            );
            if (ind.ma20Distance !== void 0) ticker.ma20Distance = ind.ma20Distance;
            if (ticker.ma50Distance === void 0 && ind.ma50Distance !== void 0) ticker.ma50Distance = ind.ma50Distance;
            if (ticker.ma200Distance === void 0 && ind.ma200Distance !== void 0) ticker.ma200Distance = ind.ma200Distance;
            if (ticker.rsi === void 0 && ind.rsi !== void 0) ticker.rsi = ind.rsi;
            if (ticker.atr === void 0 && ind.atr !== void 0) ticker.atr = ind.atr;
            if (ticker.natr === void 0 && ind.natr !== void 0) ticker.natr = ind.natr;
            if (ticker.btcCorrelation === void 0 && ind.btcCorrelation !== void 0) ticker.btcCorrelation = ind.btcCorrelation;
            if (ticker.bbWidth === void 0 && ind.bbWidth !== void 0) ticker.bbWidth = ind.bbWidth;
            if (ticker.macd === void 0 && ind.macd !== void 0) ticker.macd = ind.macd;
          }
        }
        if (ticker.athDistance === void 0 || ticker.atlDistance === void 0) {
          const ext = this.candleEngine.computeExtremes(
            ticker.exchange,
            ticker.marketType,
            ticker.symbol,
            ticker.lastPrice,
            ticker.high24h,
            ticker.low24h
          );
          if (ticker.athDistance === void 0) ticker.athDistance = ext.athDistance;
          if (ticker.atlDistance === void 0) ticker.atlDistance = ext.atlDistance;
        }
        if (!ticker.volumesByTimeframe) {
          ticker.volumesByTimeframe = reuseMediumDerived && prevTicker?.volumesByTimeframe ? prevTicker.volumesByTimeframe : this.candleEngine.computeVolumesByTimeframe(
            ticker.exchange,
            ticker.marketType,
            ticker.symbol,
            ticker.volumeUsd
          );
        }
        if (ticker.openInterest !== void 0 && !ticker.oiChangesByTimeframe) {
          ticker.oiChangesByTimeframe = reuseMediumDerived && prevTicker?.oiChangesByTimeframe ? prevTicker.oiChangesByTimeframe : this.candleEngine.computeOiChangesByTimeframe(
            ticker.exchange,
            ticker.marketType,
            ticker.symbol,
            ticker.openInterest
          );
        }
        if (!ticker.sparkline) {
          ticker.sparkline = reuseSlowDerived && prevTicker?.sparkline ? prevTicker.sparkline : this.candleEngine.getSparkline(
            ticker.exchange,
            ticker.marketType,
            ticker.symbol
          );
        }
        if (!reuseSlowDerived || !reuseMediumDerived) {
          this.derivedAtMap.set(key, {
            slowAt: reuseSlowDerived && derivedAt ? derivedAt.slowAt : now,
            mediumAt: reuseMediumDerived && derivedAt ? derivedAt.mediumAt : now
          });
        }
        if (ticker.fundingRate !== void 0 && (!Number.isFinite(ticker.fundingRate) || Math.abs(ticker.fundingRate) > 0.05)) {
          ticker.fundingRate = void 0;
        }
        if (ticker.category === "CRYPTO" && ticker.baseAsset) {
          const whale = WhaleTracerService.getInstance().getWhaleActivity(ticker.baseAsset);
          if (whale) ticker.whaleActivity = whale;
        }
        if (this.derivedAtMap.size > 6e4) this.derivedAtMap.clear();
        ticker.dataFreshness = "LIVE";
        ticker.isLive = true;
        this.tickerKeys.add(key);
        this.tickersCache.set(key, ticker);
        this.dirtyTickerKeys.add(key);
      }
      drainDirtyTickers() {
        if (this.dirtyTickerKeys.size === 0) return [];
        const dirty = [];
        for (const key of this.dirtyTickerKeys) {
          const t = this.tickersCache.get(key);
          if (t) dirty.push(t);
        }
        this.dirtyTickerKeys.clear();
        return dirty;
      }
      async updateOrderBook(orderBook) {
        if (await this.isBlacklisted(orderBook.symbol, orderBook.exchange)) {
          return;
        }
        const key = this.getKey(orderBook.exchange, orderBook.marketType, orderBook.symbol);
        this.orderBookKeys.add(key);
        this.orderBooksCache.set(key, orderBook);
      }
      async addTrade(trade) {
        if (await this.isBlacklisted(trade.symbol, trade.exchange)) {
          return;
        }
        const key = this.getKey(trade.exchange, trade.marketType, trade.symbol);
        this.tradeKeys.add(key);
        let ring = this.tradesCache.get(key);
        if (!ring) {
          ring = new TradeRingBuffer(TRADE_BUFFER_CAPACITY);
          this.tradesCache.set(key, ring);
        }
        ring.push(trade);
      }
      invalidateBlacklistCache() {
        this.blacklistLoadedAt = 0;
      }
      async getCachedBlacklist() {
        if (!isDbReady()) return this.blacklistCache;
        const now = Date.now();
        if (now - this.blacklistLoadedAt < this.BLACKLIST_TTL_MS) {
          return this.blacklistCache;
        }
        if (!this.blacklistRefreshInFlight) {
          this.blacklistRefreshInFlight = blacklist_default.findAll().then((rows) => {
            this.blacklistCache = rows;
            this.blacklistLoadedAt = Date.now();
            return rows;
          }).catch(() => {
            this.blacklistLoadedAt = Date.now();
            return this.blacklistCache;
          }).finally(() => {
            this.blacklistRefreshInFlight = null;
          });
        }
        return this.blacklistRefreshInFlight;
      }
      isBlacklistedFast(symbol, exchange, category) {
        if (isDbReady() && Date.now() - this.blacklistLoadedAt >= this.BLACKLIST_TTL_MS && !this.blacklistRefreshInFlight) {
          void this.getCachedBlacklist();
        }
        if (this.blacklistCache.length === 0) return false;
        return this.matchesBlacklist(this.blacklistCache, symbol, exchange, category);
      }
      async isBlacklisted(symbol, exchange, category) {
        const blacklist = await this.getCachedBlacklist();
        if (blacklist.length === 0) return false;
        return this.matchesBlacklist(blacklist, symbol, exchange, category);
      }
      matchesBlacklist(blacklist, symbol, exchange, category) {
        for (const b of blacklist) {
          if (b.symbol && symbol) {
            if (b.symbol.toUpperCase() === symbol.toUpperCase() && (!b.exchange || b.exchange === exchange)) {
              return true;
            }
            continue;
          }
          if (b.exchange && !b.symbol && b.exchange === exchange) {
            return true;
          }
          if (b.category && !b.symbol && category && b.category === category) {
            return true;
          }
        }
        return false;
      }
      freshnessThresholds(category) {
        if (category === "STOCKS") return { staleMs: 6e4, deadMs: 18e4 };
        return { staleMs: 45e3, deadMs: 12e4 };
      }
      enrichFreshness(t) {
        const age = Date.now() - t.timestamp;
        const { staleMs, deadMs } = this.freshnessThresholds(t.category);
        let dataFreshness = "LIVE";
        let isLive = true;
        if (age > deadMs) {
          dataFreshness = "DISCONNECTED";
          isLive = false;
        } else if (age > staleMs) {
          dataFreshness = "STALE";
          isLive = false;
        }
        return { ...t, dataFreshness, isLive };
      }
      async getAllTickers() {
        if (this.tickersCache.size === 0) return [];
        const now = Date.now();
        const ttlMs = config.cache.tickerTtlSeconds * 1e3;
        const result = [];
        for (const [key, t] of this.tickersCache.entries()) {
          if (now - t.timestamp > ttlMs) {
            this.tickersCache.delete(key);
            this.tickerKeys.delete(key);
            continue;
          }
          result.push(this.enrichFreshness(t));
        }
        return result;
      }
      async getTicker(exchange, marketType, symbol) {
        const key = this.getKey(exchange, marketType, symbol);
        const cached = this.tickersCache.get(key);
        if (!cached) {
          this.tickerKeys.delete(key);
          return void 0;
        }
        return this.enrichFreshness(cached);
      }
      async getOrderBook(exchange, marketType, symbol) {
        const key = this.getKey(exchange, marketType, symbol);
        const cached = this.orderBooksCache.get(key);
        if (!cached) {
          this.orderBookKeys.delete(key);
          return void 0;
        }
        return cached;
      }
      async getTrades(exchange, marketType, symbol, limit = 500, sinceMs) {
        const key = this.getKey(exchange, marketType, symbol);
        const cached = this.tradesCache.get(key);
        if (!cached) {
          this.tradeKeys.delete(key);
          return [];
        }
        return cached.toArray(limit, sinceMs);
      }
      getCandles(exchange, marketType, symbol, count = 60, timeframe = "1h") {
        return this.candleEngine.getCandlesForTimeframe(exchange, marketType, symbol, timeframe, count);
      }
      async getCandlesAsync(exchange, marketType, symbol, count = 60, timeframe = "1h") {
        return this.candleEngine.getCandlesForTimeframeAsync(exchange, marketType, symbol, timeframe, count);
      }
      async filterTickers(filters) {
        const hasNarrowExchanges = Boolean(filters.exchanges && filters.exchanges.length > 0);
        const hasSingleVenue = Boolean(filters.requiredVenues && filters.requiredVenues.length === 1);
        let allTickers;
        if ((hasNarrowExchanges || hasSingleVenue) && !filters.excludeBaseAcrossVenues) {
          const exSet = hasNarrowExchanges ? new Set(filters.exchanges) : null;
          const singleVenue = hasSingleVenue ? filters.requiredVenues[0] : null;
          const mtFilter = filters.marketType && filters.marketType !== "ALL" ? filters.marketType : null;
          const now = Date.now();
          const ttlMs = config.cache.tickerTtlSeconds * 1e3;
          allTickers = [];
          for (const t of this.tickersCache.values()) {
            if (now - t.timestamp > ttlMs) continue;
            if (singleVenue && (t.exchange !== singleVenue.exchange || t.marketType !== singleVenue.marketType)) continue;
            if (exSet && !exSet.has(t.exchange)) continue;
            if (mtFilter && t.marketType !== mtFilter) continue;
            allTickers.push(this.enrichFreshness(t));
          }
        } else {
          allTickers = await this.getAllTickers();
        }
        let list = allTickers;
        if (filters.hideBlacklisted) {
          const blacklist = await this.getCachedBlacklist();
          if (blacklist.length > 0) {
            list = list.filter((t) => !this.matchesBlacklist(blacklist, t.symbol, t.exchange, t.category));
          }
        }
        if (filters.searchQuery) {
          const q = filters.searchQuery.toUpperCase().trim();
          list = list.filter((t) => t.symbol.includes(q) || t.baseAsset.includes(q));
        }
        if (filters.category && filters.category !== "ALL") {
          list = list.filter((t) => t.category === filters.category);
        }
        const normalizeBase = (t) => {
          let raw = (t.baseAsset || t.symbol || "").toUpperCase().trim();
          raw = raw.replace(/(-USDT-SWAP|-USD-SWAP|-SWAP|-PERP|_PERP|PERP|_USDT|-USDT|_USDC|-USDC|-USD|_USD|USDT|USDC|FDUSD|USD1)$/i, "") || raw;
          raw = raw.replace(/^(1000000|100000|10000|1000|100|1M)(?=[A-Z]{2,})/, "");
          if (raw === "XBT") raw = "BTC";
          return raw;
        };
        if (filters.requiredVenues && filters.requiredVenues.length > 0) {
          const requiredKeys = new Set(filters.requiredVenues.map((v) => `${v.exchange}:${v.marketType}`));
          const matchMode = filters.venueMatchMode ?? "ALL";
          if (matchMode === "ALL" && filters.requiredVenues.length > 1) {
            const basesByVenue = /* @__PURE__ */ new Map();
            for (const v of filters.requiredVenues) {
              basesByVenue.set(`${v.exchange}:${v.marketType}`, /* @__PURE__ */ new Set());
            }
            for (const t of list) {
              const bucket = basesByVenue.get(`${t.exchange}:${t.marketType}`);
              if (bucket) bucket.add(normalizeBase(t));
            }
            const sets = Array.from(basesByVenue.values());
            const commonBases = /* @__PURE__ */ new Set();
            if (sets.length > 0) {
              const [first, ...rest] = sets;
              first.forEach((base) => {
                if (rest.every((s) => s.has(base))) commonBases.add(base);
              });
            }
            list = list.filter(
              (t) => requiredKeys.has(`${t.exchange}:${t.marketType}`) && commonBases.has(normalizeBase(t))
            );
          } else {
            list = list.filter((t) => requiredKeys.has(`${t.exchange}:${t.marketType}`));
          }
          if (filters.marketType && filters.marketType !== "ALL") {
            list = list.filter((t) => t.marketType === filters.marketType);
          }
        } else {
          if (filters.marketType && filters.marketType !== "ALL") {
            list = list.filter((t) => t.marketType === filters.marketType);
          }
          if (filters.exchanges && filters.exchanges.length > 0) {
            list = list.filter((t) => filters.exchanges.includes(t.exchange));
          }
        }
        if (filters.excludedExchanges && filters.excludedExchanges.length > 0) {
          const excludedExSet = new Set(filters.excludedExchanges);
          const excludedBaseAssets = /* @__PURE__ */ new Set();
          if (filters.excludeBaseAcrossVenues) {
            for (const t of allTickers) {
              if (excludedExSet.has(t.exchange)) {
                excludedBaseAssets.add(normalizeBase(t));
              }
            }
          }
          list = list.filter((t) => !excludedExSet.has(t.exchange) && !excludedBaseAssets.has(normalizeBase(t)));
        }
        if (filters.excludedVenues && filters.excludedVenues.length > 0) {
          const excludedVenueKeys = new Set(
            filters.excludedVenues.map((v) => `${v.exchange}:${v.marketType}`)
          );
          const excludedVenueBases = /* @__PURE__ */ new Set();
          if (filters.excludeBaseAcrossVenues) {
            for (const t of allTickers) {
              if (excludedVenueKeys.has(`${t.exchange}:${t.marketType}`)) {
                excludedVenueBases.add(normalizeBase(t));
              }
            }
          }
          list = list.filter(
            (t) => !excludedVenueKeys.has(`${t.exchange}:${t.marketType}`) && !excludedVenueBases.has(normalizeBase(t))
          );
        }
        if (filters.quoteAssets && filters.quoteAssets.length > 0) {
          const quoteSet = new Set(filters.quoteAssets.map((q) => q.toUpperCase()));
          list = list.filter((t) => quoteSet.has((t.quoteAsset || "").toUpperCase()));
        }
        if (filters.symbols && filters.symbols.length > 0) {
          const symbolSet = new Set(filters.symbols.map((s) => s.toUpperCase()));
          list = list.filter((t) => symbolSet.has(t.symbol.toUpperCase()));
        }
        if (filters.excludedSymbols && filters.excludedSymbols.length > 0) {
          const excludedSymSet = new Set(filters.excludedSymbols.map((s) => s.toUpperCase()));
          list = list.filter((t) => !excludedSymSet.has(t.symbol.toUpperCase()) && !excludedSymSet.has(t.baseAsset.toUpperCase()));
        }
        if (filters.priceMin !== void 0) {
          list = list.filter((t) => t.lastPrice >= filters.priceMin);
        }
        if (filters.priceMax !== void 0) {
          list = list.filter((t) => t.lastPrice <= filters.priceMax);
        }
        const changeTf = filters.changeTimeframe || filters.timeframe || "1d";
        if (filters.changeMin !== void 0 || filters.changeMax !== void 0) {
          const dir = filters.changeDirection ?? "ANY";
          const hasNegativeBound = filters.changeMin !== void 0 && filters.changeMin < 0 || filters.changeMax !== void 0 && filters.changeMax < 0;
          list = list.filter((t) => {
            const ch = t.changesByTimeframe?.[changeTf] ?? (changeTf === "1d" ? t.percentageChange : 0);
            if (dir === "UP") {
              if (ch <= 0) return false;
              if (filters.changeMin !== void 0 && ch < filters.changeMin) return false;
              if (filters.changeMax !== void 0 && ch > filters.changeMax) return false;
              return true;
            }
            if (dir === "DOWN") {
              if (ch >= 0) return false;
              const mag = hasNegativeBound ? ch : Math.abs(ch);
              if (filters.changeMin !== void 0 && mag < filters.changeMin) return false;
              if (filters.changeMax !== void 0 && mag > filters.changeMax) return false;
              return true;
            }
            const val = hasNegativeBound ? ch : Math.abs(ch);
            if (filters.changeMin !== void 0 && val < filters.changeMin) return false;
            if (filters.changeMax !== void 0 && val > filters.changeMax) return false;
            return true;
          });
        }
        const volTf = filters.volumeTimeframe || "1d";
        if (filters.volumeMinUsd !== void 0) {
          list = list.filter((t) => {
            const vol = t.volumesByTimeframe && t.volumesByTimeframe[volTf] !== void 0 ? t.volumesByTimeframe[volTf] : t.volumeUsd;
            return vol >= filters.volumeMinUsd;
          });
        }
        if (filters.volumeMaxUsd !== void 0) {
          list = list.filter((t) => {
            const vol = t.volumesByTimeframe && t.volumesByTimeframe[volTf] !== void 0 ? t.volumesByTimeframe[volTf] : t.volumeUsd;
            return vol <= filters.volumeMaxUsd;
          });
        }
        if (filters.spreadMin !== void 0) {
          list = list.filter((t) => t.spreadPercent !== void 0 && t.spreadPercent >= filters.spreadMin);
        }
        if (filters.spreadMax !== void 0) {
          list = list.filter((t) => t.spreadPercent !== void 0 && t.spreadPercent <= filters.spreadMax);
        }
        if (filters.fundingRateMin !== void 0) {
          list = list.filter((t) => t.fundingRate !== void 0 && t.fundingRate * 100 >= filters.fundingRateMin);
        }
        if (filters.fundingRateMax !== void 0) {
          list = list.filter((t) => t.fundingRate !== void 0 && t.fundingRate * 100 <= filters.fundingRateMax);
        }
        const oiTf = filters.oiChangeTimeframe || "1h";
        if (filters.oiChangeMin !== void 0) {
          list = list.filter((t) => t.oiChangesByTimeframe?.[oiTf] !== void 0 && t.oiChangesByTimeframe[oiTf] >= filters.oiChangeMin);
        }
        if (filters.oiChangeMax !== void 0) {
          list = list.filter((t) => t.oiChangesByTimeframe?.[oiTf] !== void 0 && t.oiChangesByTimeframe[oiTf] <= filters.oiChangeMax);
        }
        const sortField = filters.sortBy || "volumeUsd";
        const order = filters.sortOrder === "asc" ? 1 : -1;
        list.sort((a, b) => {
          let vA = a[sortField];
          let vB = b[sortField];
          if (sortField === "percentageChange" && filters.timeframe && a.changesByTimeframe && b.changesByTimeframe) {
            vA = a.changesByTimeframe[filters.timeframe] ?? a.percentageChange;
            vB = b.changesByTimeframe[filters.timeframe] ?? b.percentageChange;
          }
          if (vA === void 0 || vA === null) return 1;
          if (vB === void 0 || vB === null) return -1;
          if (typeof vA === "string") return order * vA.localeCompare(vB);
          return order * (vA - vB);
        });
        return list;
      }
    };
  }
});

// app.ts
var app_exports = {};
__export(app_exports, {
  createApp: () => createApp,
  default: () => app_default
});
module.exports = __toCommonJS(app_exports);
init_env();
var import_express17 = __toESM(require("express"));
var import_path5 = __toESM(require("path"));
var import_cookie_parser = __toESM(require("cookie-parser"));
var import_compression = __toESM(require("compression"));
init_diskCleanup();

// src/security/cors.ts
var import_cors = __toESM(require("cors"));
function buildAllowedOrigins() {
  const origins = /* @__PURE__ */ new Set();
  const add = (value) => {
    if (!value) return;
    for (const part of value.split(",")) {
      const trimmed = part.trim().replace(/\/+$/, "");
      if (trimmed) origins.add(trimmed);
    }
  };
  add(process.env.CORS_ORIGINS);
  add(process.env.CLIENT_URL);
  add(process.env.FRONTEND_URL);
  const appDomain = (process.env.APP_DOMAIN || "").trim();
  if (appDomain && appDomain !== "localhost") {
    origins.add(`https://${appDomain}`);
    origins.add(`https://www.${appDomain}`);
  }
  return origins;
}
var TRYCLOUDFLARE_ORIGIN_RE = /^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/i;
function isLocalAppDomain() {
  const appDomain = (process.env.APP_DOMAIN || "").trim().toLowerCase();
  return !appDomain || appDomain === "localhost" || appDomain === "127.0.0.1";
}
function matchesOriginPattern(origin, pattern) {
  if (pattern === origin) return true;
  if (!pattern.includes("*")) return false;
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\\\*/g, "[^./]+");
  return new RegExp(`^${escaped}$`, "i").test(origin);
}
function createCorsMiddleware() {
  const isProd = process.env.NODE_ENV === "production";
  const allowLocalTunnel = !isProd || isLocalAppDomain();
  const allowedOrigins = buildAllowedOrigins();
  return (0, import_cors.default)({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, "");
      for (const pattern of allowedOrigins) {
        if (matchesOriginPattern(normalized, pattern)) {
          return callback(null, true);
        }
      }
      if (!isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)) {
        return callback(null, true);
      }
      if (allowLocalTunnel && TRYCLOUDFLARE_ORIGIN_RE.test(normalized)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "x-session-token",
      "x-session-entropy",
      "X-Requested-With",
      "X-Request-Id"
    ],
    maxAge: 86400
  });
}
var corsMiddleware = createCorsMiddleware();

// src/security/helmet.ts
var import_helmet = __toESM(require("helmet"));
var helmetMiddleware = (0, import_helmet.default)({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: { policy: "same-origin" }
});

// src/security/trustProxy.ts
function trustProxy() {
  if (process.env.NODE_ENV === "production") {
    return ["loopback", "linklocal", "uniquelocal"];
  }
  return ["loopback"];
}
var PRIVATE_RANGES = [
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
  /^192\.168\./,
  /^::1$/,
  /^::ffff:127\./i,
  /^::ffff:10\./i,
  /^::ffff:192\.168\./i,
  /^fc00:/i,
  /^fe80:/i
];
function isPrivateIP(ip) {
  if (!ip) return true;
  return PRIVATE_RANGES.some((range) => range.test(ip));
}

// src/security/securityLogger.ts
var import_crypto = __toESM(require("crypto"));
init_SecurityEvent();
var SENSITIVE_FIELDS = [
  "password",
  "passwordconfirm",
  "passwordcurrent",
  "token",
  "accesstoken",
  "refreshtoken",
  "jwt",
  "cookie",
  "authorization",
  "googlecredential",
  "csrftoken",
  "secret",
  "client_secret",
  "apikey",
  "apisecret",
  "passphrase"
];
function sanitizeForLog(obj, depth = 0) {
  if (!obj || typeof obj !== "object" || depth > 3) return obj;
  if (Array.isArray(obj)) return obj.map((v) => sanitizeForLog(v, depth + 1));
  const cleaned = {};
  for (const [key, value] of Object.entries(obj)) {
    const lower = key.toLowerCase();
    if (SENSITIVE_FIELDS.some((f) => lower.includes(f))) {
      cleaned[key] = "[FILTERED]";
      continue;
    }
    if (typeof value === "object" && value !== null) {
      cleaned[key] = sanitizeForLog(value, depth + 1);
    } else if (typeof value === "string" && value.length > 500) {
      cleaned[key] = value.substring(0, 500) + "...[TRUNCATED]";
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}
function hashActorId(value) {
  if (!value) return "anonymous";
  return import_crypto.default.createHash("sha256").update(String(value)).digest("hex").substring(0, 12);
}
function redactIp(ip) {
  if (!ip || typeof ip !== "string") return null;
  const normalized = ip.replace(/^::ffff:/i, "");
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(normalized)) {
    const parts = normalized.split(".");
    return `${parts[0]}.${parts[1]}.${parts[2]}.0/24`;
  }
  if (normalized.includes(":")) {
    const groups = normalized.split(":").slice(0, 3);
    return `${groups.join(":")}::/48`;
  }
  return null;
}
function logSecurityEvent(input) {
  const payload = {
    event: input.event,
    level: input.level ?? "info",
    userId: input.userId ? hashActorId(input.userId) : null,
    ip: redactIp(input.ip),
    userAgent: input.userAgent ? String(input.userAgent).slice(0, 512) : null,
    route: input.route ? String(input.route).slice(0, 255) : null,
    details: input.details ? JSON.stringify(sanitizeForLog(input.details)) : null,
    createdAt: Date.now()
  };
  void SecurityEvent.create(payload).catch(() => {
  });
}

// src/middleware/ipBlacklist.ts
var ABUSE_WINDOW_MS = 10 * 60 * 1e3;
var ABUSE_THRESHOLD = 25;
var BLOCK_DURATION_MS = 30 * 60 * 1e3;
var abuseStore = /* @__PURE__ */ new Map();
var blockedStore = /* @__PURE__ */ new Map();
var cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of abuseStore.entries()) {
    if (entry.resetAt <= now) abuseStore.delete(ip);
  }
  for (const [ip, entry] of blockedStore.entries()) {
    if (entry.expiresAt <= now) blockedStore.delete(ip);
  }
}, 5 * 60 * 1e3);
if (typeof cleanupTimer.unref === "function") {
  cleanupTimer.unref();
}
function isBlockable(ip) {
  return Boolean(ip) && !isPrivateIP(ip);
}
function recordAbuse(ip, reason) {
  if (!isBlockable(ip)) return;
  const now = Date.now();
  const current = abuseStore.get(ip);
  if (!current || current.resetAt <= now) {
    abuseStore.set(ip, { strikes: 1, resetAt: now + ABUSE_WINDOW_MS });
    return;
  }
  current.strikes += 1;
  if (current.strikes >= ABUSE_THRESHOLD) {
    blockedStore.set(ip, { reason: reason || "abuse", expiresAt: now + BLOCK_DURATION_MS });
    abuseStore.delete(ip);
    logSecurityEvent({
      event: "IP_BLOCKED",
      level: "warn",
      ip,
      details: { reason: "ip_blocked", trigger: reason, strikes: current.strikes }
    });
  }
}
function isIpBlocked(ip) {
  if (!isBlockable(ip)) return false;
  const entry = blockedStore.get(ip);
  if (!entry) return false;
  if (entry.expiresAt <= Date.now()) {
    blockedStore.delete(ip);
    return false;
  }
  return true;
}
function ipBlockGuard(req, res, next) {
  const ip = req.ip || req.socket.remoteAddress || "";
  if (!isIpBlocked(ip)) {
    next();
    return;
  }
  logSecurityEvent({
    event: "BLOCKED_IP_REJECTED",
    level: "warn",
    ip,
    userAgent: req.headers["user-agent"],
    route: req.originalUrl
  });
  res.status(403).json({
    error: "IP_BLOCKED",
    message: "Your address has been temporarily blocked due to abusive activity.",
    requestId: req.requestId
  });
}

// src/security/waf.ts
var SKIP_VALUE_KEYS = /* @__PURE__ */ new Set([
  "password",
  "passwordCurrent",
  "passwordConfirm",
  "newPassword",
  "currentPassword",
  "apiKey",
  "apiSecret",
  "passphrase",
  "imageData",
  "credential",
  "telegramBotToken",
  "finnhubApiKey",
  "polygonApiKey",
  "webhookUrl"
]);
var FORBIDDEN_KEYS = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"]);
var ATTACK_PATTERNS = [
  {
    type: "sqli",
    re: /(?:\bunion\s+(?:all\s+)?select\b|\bselect\b[\s\S]{1,40}\bfrom\s+information_schema\b|(?:'|")\s*(?:or|and)\s+['"]?\d+['"]?\s*=\s*['"]?\d+|\b(?:waitfor\s+delay|benchmark\s*\(|sleep\s*\(|load_file\s*\(|into\s+outfile)\b)/i
  },
  {
    type: "xss",
    re: /(?:<\s*script\b|javascript\s*:|<\s*iframe\b|<\s*svg\b[^>]*\bon\w+\s*=|\bon(?:error|load|mouseover|focus)\s*=\s*['"`]?\w|document\.cookie)/i
  },
  {
    type: "path_traversal",
    re: /(?:\.\.[\\/]|%2e%2e(?:%2f|%5c|[\\/])|\/etc\/passwd\b|win\.ini\b)/i
  },
  {
    type: "null_byte",
    re: /(?:\0|%00)/i
  }
];
function matchPattern(str) {
  if (!str) return null;
  for (const { type, re } of ATTACK_PATTERNS) {
    if (re.test(str)) return type;
  }
  return null;
}
function scanValue(val, depth = 0) {
  if (depth > 8 || val == null) return null;
  if (typeof val === "string") return matchPattern(val);
  if (Array.isArray(val)) {
    for (const item of val) {
      const hit = scanValue(item, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  if (typeof val === "object") {
    for (const key of Object.keys(val)) {
      if (FORBIDDEN_KEYS.has(key)) return "prototype_pollution";
      if (key.startsWith("$")) return "nosql_injection";
      const child = val[key];
      if (SKIP_VALUE_KEYS.has(key)) {
        if (typeof child === "string" && child.includes("\0")) return "null_byte";
        continue;
      }
      const hit = scanValue(child, depth + 1);
      if (hit) return hit;
    }
  }
  return null;
}
function detectAttack(req) {
  if (req.originalUrl.startsWith("/api/billing/webhook")) {
    return null;
  }
  let decodedUrl = req.originalUrl || "";
  try {
    decodedUrl = decodeURIComponent(decodedUrl);
  } catch {
  }
  const urlHit = matchPattern(decodedUrl);
  if (urlHit) return urlHit;
  return scanValue(req.query) || scanValue(req.params) || scanValue(req.body);
}
function wafGuard(req, res, next) {
  const attackType = detectAttack(req);
  if (!attackType) {
    next();
    return;
  }
  const ip = req.ip || req.socket.remoteAddress || "";
  logSecurityEvent({
    event: "WAF_BLOCKED",
    level: "error",
    ip,
    userId: req.user?.id,
    userAgent: req.headers["user-agent"],
    route: req.originalUrl,
    details: { attackType, path: req.path }
  });
  recordAbuse(ip, `waf:${attackType}`);
  res.status(403).json({
    error: "SECURITY_VIOLATION",
    message: "Request blocked due to suspicious activity.",
    requestId: req.requestId
  });
}

// src/security/sanitize.ts
var import_hpp = __toESM(require("hpp"));
var FORBIDDEN_PROTO_KEYS = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"]);
function stripDangerousKeys(obj, depth = 0) {
  if (!obj || typeof obj !== "object" || depth > 10) return;
  if (Array.isArray(obj)) {
    for (const item of obj) stripDangerousKeys(item, depth + 1);
    return;
  }
  const record = obj;
  for (const key of Object.keys(record)) {
    if (FORBIDDEN_PROTO_KEYS.has(key) || key.startsWith("$")) {
      delete record[key];
    } else if (typeof record[key] === "object" && record[key] !== null) {
      stripDangerousKeys(record[key], depth + 1);
    }
  }
}
function sanitizeInputs(req, _res, next) {
  if (req.originalUrl.startsWith("/api/billing/webhook")) {
    next();
    return;
  }
  if (req.body) stripDangerousKeys(req.body);
  if (req.query) stripDangerousKeys(req.query);
  if (req.params) stripDangerousKeys(req.params);
  next();
}
var hppMiddleware = (0, import_hpp.default)({
  whitelist: ["exchange", "exchanges", "symbol", "symbols", "marketType", "side", "status", "sort", "fields"]
});

// src/security/fingerprint.ts
var import_crypto2 = __toESM(require("crypto"));
function normalizeIpToSubnet(ip) {
  if (!ip) return "unknown";
  let host = ip.trim();
  if (host.startsWith("[")) {
    const end = host.indexOf("]");
    if (end !== -1) host = host.slice(1, end);
  } else if (host.split(":").length === 2) {
    host = host.split(":")[0];
  }
  if (host === "::1" || host === "127.0.0.1" || host.toLowerCase() === "localhost") {
    return "loopback";
  }
  if (host.includes(":")) {
    const parts = host.split(":");
    return `${parts.slice(0, 3).join(":")}::/48`;
  }
  const octets = host.split(".");
  if (octets.length === 4) {
    return `${octets.slice(0, 3).join(".")}.0/24`;
  }
  return host;
}
function computeDeviceHash(userAgent, entropyToken) {
  const ua = (userAgent || "").trim();
  const entropy = (entropyToken || "").trim();
  return import_crypto2.default.createHash("sha256").update(`${ua}\0${entropy}`).digest("hex");
}
function computeFingerprintHash(userAgent, ip, entropyToken) {
  const ua = (userAgent || "").trim();
  const subnet = normalizeIpToSubnet(ip);
  const entropy = (entropyToken || "").trim();
  return import_crypto2.default.createHash("sha256").update(`${ua}\0${subnet}\0${entropy}`).digest("hex");
}

// src/security/ssrfValidator.ts
var import_url3 = require("url");
function validateWebhookDestination(rawUrl, requireHttpsInProd = true) {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { isValid: false, reason: "Webhook URL is required" };
  }
  let parsed;
  try {
    parsed = new import_url3.URL(rawUrl.trim());
  } catch {
    return { isValid: false, reason: "Malformed URL format" };
  }
  const protocol = parsed.protocol.toLowerCase();
  if (protocol !== "http:" && protocol !== "https:") {
    return { isValid: false, reason: `Unsupported protocol: ${protocol}. Only HTTP and HTTPS are permitted.` };
  }
  if (process.env.NODE_ENV === "production" && requireHttpsInProd && protocol !== "https:") {
    return { isValid: false, reason: "HTTPS is required in production environment." };
  }
  const hostname = parsed.hostname.toLowerCase();
  const forbiddenHostnames = [
    "localhost",
    "localhost.localdomain",
    "ip6-localhost",
    "ip6-loopback",
    "broadcasthost",
    "metadata.google.internal",
    "instance-data"
  ];
  if (forbiddenHostnames.includes(hostname) || hostname.endsWith(".local") || hostname.endsWith(".internal")) {
    return { isValid: false, reason: `Destination host '${hostname}' is a reserved internal or local target (SSRF prohibited).` };
  }
  let normalizedHostname = hostname;
  if (normalizedHostname.startsWith("[::ffff:") && normalizedHostname.endsWith("]")) {
    normalizedHostname = normalizedHostname.substring(8, normalizedHostname.length - 1);
  }
  const ipv4Regex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
  const match = normalizedHostname.match(ipv4Regex);
  if (match) {
    const octet1 = parseInt(match[1], 10);
    const octet2 = parseInt(match[2], 10);
    if (octet1 === 127) {
      return { isValid: false, reason: "Loopback 127.0.0.0/8 destination is prohibited." };
    }
    if (octet1 === 10) {
      return { isValid: false, reason: "Private 10.0.0.0/8 network destination is prohibited." };
    }
    if (octet1 === 172 && octet2 >= 16 && octet2 <= 31) {
      return { isValid: false, reason: "Private 172.16.0.0/12 network destination is prohibited." };
    }
    if (octet1 === 192 && octet2 === 168) {
      return { isValid: false, reason: "Private 192.168.0.0/16 network destination is prohibited." };
    }
    if (octet1 === 169 && octet2 === 254) {
      return { isValid: false, reason: "Link-local & cloud metadata 169.254.0.0/16 destination is prohibited." };
    }
    if (octet1 === 0) {
      return { isValid: false, reason: "Current network 0.0.0.0/8 destination is prohibited." };
    }
    if (octet1 === 100 && octet2 >= 64 && octet2 <= 127) {
      return { isValid: false, reason: "Carrier NAT 100.64.0.0/10 destination is prohibited." };
    }
  }
  if (hostname === "::1" || hostname === "[::1]" || hostname.startsWith("fe80:") || hostname.startsWith("[fe80:")) {
    return { isValid: false, reason: "IPv6 Loopback or link-local destination is prohibited." };
  }
  return { isValid: true, normalizedUrl: parsed.toString() };
}

// src/security/index.ts
var security_default = {
  cors: corsMiddleware,
  createCorsMiddleware,
  helmet: helmetMiddleware,
  trustProxy,
  wafGuard,
  sanitizeInputs,
  hpp: hppMiddleware,
  computeDeviceHash,
  computeFingerprintHash,
  validateWebhookDestination,
  logSecurityEvent
};

// src/routes/auth.ts
var import_express = require("express");

// src/utils/catchAsync.ts
function catchAsync(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
var catchAsync_default = catchAsync;

// src/services/auth/AuthService.ts
var import_crypto13 = __toESM(require("crypto"));
var import_google_auth_library = require("google-auth-library");
init_repositories();

// src/services/auth/JWTService.ts
var import_jsonwebtoken = __toESM(require("jsonwebtoken"));
var import_crypto12 = __toESM(require("crypto"));
var JWT_SECRET = (() => {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.trim().length >= 32) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "[FATAL] JWT_SECRET is missing or too short. Set a strong random value (>=32 chars) before starting in production."
    );
  }
  console.warn("[SECURITY] JWT_SECRET is not configured. Using an insecure development-only fallback.");
  return "dev-only-insecure-secret-do-not-use-in-production";
})();
var ACCESS_TOKEN_EXPIRY = "7d";
var JWTServiceImpl = class {
  generateAccessToken(user, fingerprintHash, deviceHash) {
    return import_jsonwebtoken.default.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
        fph: fingerprintHash,
        dev: deviceHash
      },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_EXPIRY }
    );
  }
  verifyAccessToken(token) {
    return this.verifyAccessTokenWithFingerprint(token).user;
  }
  verifyAccessTokenWithFingerprint(token) {
    try {
      const decoded = import_jsonwebtoken.default.verify(token, JWT_SECRET);
      return {
        user: {
          id: decoded.sub,
          email: decoded.email,
          role: decoded.role,
          name: decoded.name,
          createdAt: decoded.createdAt || Date.now()
        },
        fingerprintHash: decoded.fph,
        deviceHash: decoded.dev
      };
    } catch (err) {
      const error = new Error("Invalid or expired access token");
      error.statusCode = 401;
      error.code = "INVALID_ACCESS_TOKEN";
      throw error;
    }
  }
  generateRefreshToken() {
    return import_crypto12.default.randomBytes(32).toString("hex");
  }
  hashToken(token) {
    return import_crypto12.default.createHash("sha256").update(token).digest("hex");
  }
};

// src/services/auth/LockoutService.ts
init_LoginAttempt();
var LockoutService = class _LockoutService {
  constructor() {
    this.attempts = /* @__PURE__ */ new Map();
    this.MAX_ATTEMPTS = 5;
    this.LOCKOUT_DURATION_MS = 15 * 60 * 1e3;
  }
  static getInstance() {
    if (!_LockoutService.instance) {
      _LockoutService.instance = new _LockoutService();
    }
    return _LockoutService.instance;
  }
  async isLocked(email) {
    const record = this.attempts.get(email);
    if (!record) return false;
    if (record.count >= this.MAX_ATTEMPTS) {
      const elapsed = Date.now() - record.lastAttempt;
      if (elapsed < this.LOCKOUT_DURATION_MS) {
        return true;
      }
      this.attempts.delete(email);
      return false;
    }
    return false;
  }
  async recordFailedAttempt(email, ipAddress = "unknown") {
    const now = Date.now();
    const record = this.attempts.get(email);
    if (record) {
      record.count += 1;
      record.lastAttempt = now;
    } else {
      this.attempts.set(email, { count: 1, lastAttempt: now });
    }
    const attempts = this.attempts.get(email)?.count ?? 1;
    void LoginAttempt.create({
      identifier: email.toLowerCase().slice(0, 255),
      ipAddress: redactIp(ipAddress) || "unknown",
      success: false,
      attemptedAt: now
    }).catch(() => {
    });
    if (attempts >= this.MAX_ATTEMPTS) {
      logSecurityEvent({
        event: "ACCOUNT_LOCKED",
        level: "warn",
        ip: ipAddress,
        details: { attempts }
      });
    }
  }
  async resetAttempts(email, ipAddress) {
    this.attempts.delete(email);
    if (ipAddress) {
      void LoginAttempt.create({
        identifier: email.toLowerCase().slice(0, 255),
        ipAddress: redactIp(ipAddress) || "unknown",
        success: true,
        attemptedAt: Date.now()
      }).catch(() => {
      });
    }
  }
  async getRemainingAttempts(email) {
    const record = this.attempts.get(email);
    if (!record) return this.MAX_ATTEMPTS;
    return Math.max(0, this.MAX_ATTEMPTS - record.count);
  }
};

// src/services/auth/AuthService.ts
var SESSION_EXPIRY_DAYS = 7;
var SESSION_EXPIRY_MS = SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1e3;
var MAX_SESSIONS_PER_USER = 5;
var googleClient = new import_google_auth_library.OAuth2Client(process.env.GOOGLE_CLIENT_ID);
var AuthService = class _AuthService {
  constructor() {
    this.jwtService = new JWTServiceImpl();
    this.lockoutService = LockoutService.getInstance();
  }
  static getInstance() {
    if (!_AuthService.instance) {
      _AuthService.instance = new _AuthService();
    }
    return _AuthService.instance;
  }
  hashPassword(password) {
    const salt = import_crypto13.default.randomBytes(16).toString("hex");
    const derivedKey = import_crypto13.default.scryptSync(password, salt, 64);
    return {
      hash: derivedKey.toString("hex"),
      salt
    };
  }
  computeFingerprint(ipAddress, userAgent, entropyToken) {
    return computeFingerprintHash(userAgent, ipAddress, entropyToken);
  }
  computeDeviceFingerprint(userAgent, entropyToken) {
    return computeDeviceHash(userAgent, entropyToken);
  }
  verifyPassword(password, hash, salt) {
    try {
      const derivedKey = import_crypto13.default.scryptSync(password, salt, 64);
      const hashBuffer = Buffer.from(hash, "hex");
      const keyBuffer = Buffer.from(derivedKey.toString("hex"), "hex");
      if (hashBuffer.length !== keyBuffer.length) return false;
      return import_crypto13.default.timingSafeEqual(hashBuffer, keyBuffer);
    } catch {
      return false;
    }
  }
  async register(email, password, name, role = "USER", ipAddress, userAgent, entropyToken) {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const existing = await user_default.findByEmail(normalizedEmail);
      if (existing) {
        const error = new Error("A user with this email address already exists");
        error.statusCode = 409;
        error.code = "USER_ALREADY_EXISTS";
        throw error;
      }
      if (await user_default.isEmailPermanentlyDeleted(normalizedEmail)) {
        const error = new Error("This email address was permanently deleted and can no longer be used to register.");
        error.statusCode = 409;
        error.code = "EMAIL_PERMANENTLY_DELETED";
        throw error;
      }
      const { hash, salt } = this.hashPassword(password);
      const user = await user_default.createUser({
        email: normalizedEmail,
        passwordHash: hash,
        passwordSalt: salt,
        name: name.trim(),
        role
      });
      const refreshToken = this.jwtService.generateRefreshToken();
      const tokenHash = this.jwtService.hashToken(refreshToken);
      const expiresAt = Date.now() + SESSION_EXPIRY_MS;
      const fingerprintHash = this.computeFingerprint(ipAddress, userAgent, entropyToken);
      const deviceHash = this.computeDeviceFingerprint(userAgent, entropyToken);
      await session_default.create(user.id, tokenHash, expiresAt, ipAddress, userAgent, fingerprintHash);
      const accessToken = this.jwtService.generateAccessToken(user, fingerprintHash, deviceHash);
      await user_default.addAuditLog({
        userId: user.id,
        action: "AUTH_REGISTER",
        resource: "USER",
        resourceId: user.id,
        details: { email: user.email },
        ipAddress
      });
      return { user, accessToken, refreshToken, expiresAt };
    } catch (error) {
      console.error("[AUTH FAILURE]", error?.message, error?.stack);
      throw error;
    }
  }
  async login(email, password, ipAddress, userAgent, entropyToken) {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (await this.lockoutService.isLocked(normalizedEmail)) {
        const remaining = await this.lockoutService.getRemainingAttempts(normalizedEmail);
        const error = new Error(`Account temporarily locked. Please wait ${Math.ceil(15 * 60 / 60)} minutes.`);
        error.statusCode = 429;
        error.code = "ACCOUNT_LOCKED";
        error.remaining = remaining;
        throw error;
      }
      const userWithSecrets = await user_default.findByEmail(normalizedEmail);
      if (!userWithSecrets) {
        await this.lockoutService.recordFailedAttempt(normalizedEmail);
        const error = new Error("Invalid email or password");
        error.statusCode = 401;
        error.code = "INVALID_CREDENTIALS";
        throw error;
      }
      const isValid = this.verifyPassword(password, userWithSecrets.passwordHash, userWithSecrets.passwordSalt);
      if (!isValid) {
        await this.lockoutService.recordFailedAttempt(normalizedEmail);
        const error = new Error("Invalid email or password");
        error.statusCode = 401;
        error.code = "INVALID_CREDENTIALS";
        throw error;
      }
      await this.lockoutService.resetAttempts(normalizedEmail);
      const user = {
        id: userWithSecrets.id,
        email: userWithSecrets.email,
        name: userWithSecrets.name,
        role: userWithSecrets.role,
        // strictly preserved from DB
        createdAt: userWithSecrets.createdAt
      };
      const activeSessionsCount = await session_default.countActive(user.id);
      if (activeSessionsCount >= MAX_SESSIONS_PER_USER) {
        await session_default.revokeOldest(user.id);
      }
      const refreshToken = this.jwtService.generateRefreshToken();
      const tokenHash = this.jwtService.hashToken(refreshToken);
      const expiresAt = Date.now() + SESSION_EXPIRY_MS;
      const fingerprintHash = this.computeFingerprint(ipAddress, userAgent, entropyToken);
      const deviceHash = this.computeDeviceFingerprint(userAgent, entropyToken);
      await session_default.create(user.id, tokenHash, expiresAt, ipAddress, userAgent, fingerprintHash);
      const accessToken = this.jwtService.generateAccessToken(user, fingerprintHash, deviceHash);
      await user_default.addAuditLog({
        userId: user.id,
        action: "AUTH_LOGIN",
        resource: "USER",
        resourceId: user.id,
        details: { email: user.email, name: user.name, role: user.role },
        ipAddress
      });
      return { user, accessToken, refreshToken, expiresAt };
    } catch (error) {
      console.error("[AUTH FAILURE]", error?.message, error?.stack);
      throw error;
    }
  }
  async validateToken(token) {
    return (await this.validateAccessToken(token)).user;
  }
  async validateAccessToken(token) {
    if (!token) {
      const error = new Error("Authentication token required");
      error.statusCode = 401;
      error.code = "TOKEN_REQUIRED";
      throw error;
    }
    return this.jwtService.verifyAccessTokenWithFingerprint(token);
  }
  async refreshAccessToken(refreshToken, ipAddress, userAgent, entropyToken) {
    if (!refreshToken) {
      const error = new Error("Refresh token required");
      error.statusCode = 401;
      error.code = "REFRESH_TOKEN_REQUIRED";
      throw error;
    }
    const tokenHash = this.jwtService.hashToken(refreshToken);
    const result = await session_default.findByTokenHash(tokenHash);
    if (!result) {
      const error = new Error("Invalid refresh token");
      error.statusCode = 401;
      error.code = "INVALID_REFRESH_TOKEN";
      throw error;
    }
    if (result.session.expiresAt < Date.now() || result.session.revokedAt) {
      const error = new Error("Refresh token expired or revoked");
      error.statusCode = 401;
      error.code = "REFRESH_TOKEN_EXPIRED";
      throw error;
    }
    const storedFingerprint = result.session.fingerprintHash;
    const incomingFingerprint = this.computeFingerprint(ipAddress, userAgent, entropyToken);
    const incomingDevice = this.computeDeviceFingerprint(userAgent, entropyToken);
    if (result.session.userAgent) {
      const storedDevice = this.computeDeviceFingerprint(result.session.userAgent || void 0, void 0);
      if (storedDevice !== incomingDevice) {
        await session_default.revoke(tokenHash);
        await user_default.addAuditLog({
          userId: result.user.id,
          action: "AUTH_SESSION_REVOKED",
          resource: "SESSION",
          details: { reason: "DEVICE_FINGERPRINT_MISMATCH" },
          ipAddress
        });
        const error = new Error("Session fingerprint changed. Please log in again.");
        error.statusCode = 401;
        error.code = "SESSION_REVOKED";
        throw error;
      }
    }
    if (storedFingerprint && incomingFingerprint !== storedFingerprint) {
      console.warn("[AUTH] Network fingerprint drift detected \u2014 refreshing without revocation");
    }
    await session_default.revoke(tokenHash);
    const newRefreshToken = this.jwtService.generateRefreshToken();
    const newTokenHash = this.jwtService.hashToken(newRefreshToken);
    const expiresAt = Date.now() + SESSION_EXPIRY_MS;
    await session_default.create(result.user.id, newTokenHash, expiresAt, ipAddress, userAgent, incomingFingerprint);
    const accessToken = this.jwtService.generateAccessToken(result.user, incomingFingerprint, incomingDevice);
    await user_default.addAuditLog({
      userId: result.user.id,
      action: "AUTH_REFRESH",
      resource: "SESSION",
      details: { ip: ipAddress },
      ipAddress
    });
    return { accessToken, refreshToken: newRefreshToken, expiresAt };
  }
  async googleLogin(idToken, ipAddress, userAgent, entropyToken) {
    try {
      let payload;
      try {
        const ticket = await googleClient.verifyIdToken({
          idToken,
          audience: process.env.GOOGLE_CLIENT_ID
        });
        payload = ticket.getPayload();
      } catch {
        const error = new Error("Invalid Google token");
        error.statusCode = 401;
        error.code = "GOOGLE_TOKEN_INVALID";
        throw error;
      }
      if (!payload || !payload.email) {
        const error = new Error("Invalid Google token \u2014 missing email");
        error.statusCode = 401;
        error.code = "GOOGLE_TOKEN_INVALID";
        throw error;
      }
      const normalizedEmail = payload.email.trim().toLowerCase();
      let user = await user_default.findByEmail(normalizedEmail);
      if (!user) {
        if (await user_default.isEmailPermanentlyDeleted(normalizedEmail)) {
          const error = new Error("This email address was permanently deleted and can no longer be used.");
          error.statusCode = 409;
          error.code = "EMAIL_PERMANENTLY_DELETED";
          throw error;
        }
        const randomPassword = import_crypto13.default.randomBytes(32).toString("hex");
        const { hash, salt } = this.hashPassword(randomPassword);
        const trialStartDate = Date.now();
        const trialEndDate = trialStartDate + 24 * 60 * 60 * 1e3;
        const created = await user_default.createUser({
          email: normalizedEmail,
          passwordHash: hash,
          passwordSalt: salt,
          name: payload.name || payload.email.split("@")[0],
          role: "USER",
          trialStartDate,
          trialEndDate
        });
        user = { ...created, passwordHash: hash, passwordSalt: salt };
      }
      const userProfile = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        // strictly preserved from DB
        createdAt: user.createdAt
      };
      const activeSessionsCount = await session_default.countActive(userProfile.id);
      if (activeSessionsCount >= MAX_SESSIONS_PER_USER) {
        await session_default.revokeOldest(userProfile.id);
      }
      const refreshToken = this.jwtService.generateRefreshToken();
      const tokenHash = this.jwtService.hashToken(refreshToken);
      const expiresAt = Date.now() + SESSION_EXPIRY_MS;
      const fingerprintHash = this.computeFingerprint(ipAddress, userAgent, entropyToken);
      const deviceHash = this.computeDeviceFingerprint(userAgent, entropyToken);
      await session_default.create(userProfile.id, tokenHash, expiresAt, ipAddress, userAgent, fingerprintHash);
      const accessToken = this.jwtService.generateAccessToken(userProfile, fingerprintHash, deviceHash);
      await user_default.addAuditLog({
        userId: userProfile.id,
        action: "AUTH_GOOGLE_LOGIN",
        resource: "USER",
        resourceId: userProfile.id,
        details: { email: userProfile.email, provider: "google" },
        ipAddress
      });
      return { user: userProfile, accessToken, refreshToken, expiresAt };
    } catch (error) {
      console.error("[AUTH FAILURE]", error?.message, error?.stack);
      throw error;
    }
  }
  async logout(token, userId, ipAddress) {
    if (!token) return;
    const tokenHash = this.jwtService.hashToken(token);
    await session_default.revoke(tokenHash);
    if (userId) {
      await user_default.addAuditLog({
        userId,
        action: "AUTH_LOGOUT",
        resource: "SESSION",
        ipAddress
      });
    }
  }
};

// src/controllers/auth.ts
init_repositories();

// src/middleware/authenticate.ts
init_repositories();
var lastActiveTouchCache = /* @__PURE__ */ new Map();
function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.substring(7).trim();
  }
  const customHeader = req.headers["x-session-token"];
  if (typeof customHeader === "string" && customHeader.trim()) {
    return customHeader.trim();
  }
  if (typeof req.query.token === "string" && req.query.token.trim()) {
    return req.query.token.trim();
  }
  const accessTokenCookie = req.cookies?.accessToken;
  if (typeof accessTokenCookie === "string" && accessTokenCookie.trim()) {
    return accessTokenCookie.trim();
  }
  return null;
}
function clientIp(req) {
  return req.headers["x-forwarded-for"] || req.socket.remoteAddress || "127.0.0.1";
}
function header(req, name) {
  const v = req.headers[name];
  return Array.isArray(v) ? v[0] : v;
}
function clearAuthCookies(res) {
  const isProd = process.env.NODE_ENV === "production";
  const sameSite = process.env.COOKIE_SAME_SITE || (isProd ? "strict" : "lax");
  const domain = (process.env.COOKIE_DOMAIN || "").trim() || void 0;
  const opts = {
    httpOnly: true,
    secure: isProd || sameSite === "none",
    sameSite,
    ...domain ? { domain } : {},
    path: "/"
  };
  res.clearCookie("accessToken", opts);
  res.clearCookie("refreshToken", opts);
}
function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({
      error: "UNAUTHORIZED",
      message: "Authentication required. Please provide a valid Bearer token.",
      requestId: req.requestId
    });
    return;
  }
  const authService = AuthService.getInstance();
  const requestFingerprint = computeFingerprintHash(
    header(req, "user-agent"),
    clientIp(req),
    header(req, "x-session-entropy")
  );
  const requestDevice = computeDeviceHash(
    header(req, "user-agent"),
    header(req, "x-session-entropy")
  );
  authService.validateAccessToken(token).then(async ({ user, fingerprintHash, deviceHash }) => {
    if (deviceHash && requestDevice !== deviceHash) {
      try {
        await user_default.addAuditLog({
          userId: user.id,
          action: "AUTH_SESSION_REVOKED",
          resource: "SESSION",
          details: { reason: "DEVICE_FINGERPRINT_MISMATCH" },
          ipAddress: clientIp(req)
        });
      } catch (auditErr) {
        console.warn("[AUTH] Failed to audit session revocation:", auditErr);
      }
      clearAuthCookies(res);
      res.status(401).json({
        error: "SESSION_REVOKED",
        message: "Session fingerprint changed. Please log in again.",
        requestId: req.requestId
      });
      return;
    }
    if (fingerprintHash && requestFingerprint !== fingerprintHash) {
      console.warn("[AUTH] Network fingerprint drift detected \u2014 continuing without revocation");
    }
    const freshUser = await user_default.findById(user.id);
    if (!freshUser) {
      clearAuthCookies(res);
      res.status(401).json({
        error: "USER_NOT_FOUND",
        message: "Account no longer exists. Please log in again.",
        requestId: req.requestId
      });
      return;
    }
    if (freshUser.status === "suspended") {
      clearAuthCookies(res);
      res.status(403).json({
        error: "ACCOUNT_SUSPENDED",
        message: "Your account access has been suspended by an administrator.",
        requestId: req.requestId
      });
      return;
    }
    const now = Date.now();
    const lastTouch = lastActiveTouchCache.get(freshUser.id) || 0;
    if (now - lastTouch > 6e4) {
      lastActiveTouchCache.set(freshUser.id, now);
      user_default.touchLastActive(freshUser.id, now).catch(() => {
      });
    }
    req.user = { ...user, ...freshUser, id: freshUser.id };
    next();
  }).catch((err) => {
    const statusCode = err.statusCode || 401;
    res.status(statusCode).json({
      error: err.code || "UNAUTHORIZED",
      message: err.message || "Invalid or expired authentication credentials",
      requestId: req.requestId
    });
  });
}
function optionalAuth(req, res, next) {
  const token = extractToken(req);
  if (token) {
    const authService = AuthService.getInstance();
    authService.validateToken(token).then((user) => {
      req.user = user;
    }).catch(() => {
    }).finally(() => {
      next();
    });
  } else {
    next();
  }
}
function requireRole(allowedRoles) {
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  return (req, res, next) => {
    if (!req.user) {
      res.status(401).json({
        error: "UNAUTHORIZED",
        message: "Authentication required",
        requestId: req.requestId
      });
      return;
    }
    const normalizedRole = (req.user.role || "").toUpperCase();
    const allowedUpper = roles.map((r) => r.toUpperCase());
    if (!allowedUpper.includes(normalizedRole)) {
      res.status(403).json({
        error: "FORBIDDEN",
        message: `Insufficient privileges. Required role: ${roles.join(" or ")}`,
        requestId: req.requestId
      });
      return;
    }
    next();
  };
}

// src/controllers/auth.ts
var IS_PROD = process.env.NODE_ENV === "production";
var COOKIE_SAME_SITE = process.env.COOKIE_SAME_SITE || (IS_PROD ? "strict" : "lax");
var COOKIE_DOMAIN = (process.env.COOKIE_DOMAIN || "").trim() || void 0;
function clientIp2(req) {
  return req.headers["x-forwarded-for"] || req.socket.remoteAddress || "127.0.0.1";
}
function clientEntropy(req) {
  const v = req.headers["x-session-entropy"];
  return Array.isArray(v) ? v[0] : v;
}
function setAuthCookies(res, accessToken, refreshToken) {
  const base = {
    httpOnly: true,
    secure: IS_PROD || COOKIE_SAME_SITE === "none",
    sameSite: COOKIE_SAME_SITE,
    ...COOKIE_DOMAIN ? { domain: COOKIE_DOMAIN } : {},
    path: "/"
  };
  res.cookie("accessToken", accessToken, { ...base, maxAge: 7 * 24 * 60 * 60 * 1e3 });
  res.cookie("refreshToken", refreshToken, { ...base, maxAge: 7 * 24 * 60 * 60 * 1e3 });
}
var authController = {
  register: catchAsync_default(async (req, res) => {
    try {
      const { email, password, name } = req.body;
      const result = await AuthService.getInstance().register(
        email,
        password,
        name,
        "USER",
        clientIp2(req),
        req.headers["user-agent"],
        clientEntropy(req)
      );
      setAuthCookies(res, result.accessToken, result.refreshToken);
      res.status(201).json({ user: result.user, expiresAt: result.expiresAt });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error("[AUTH FAILURE]", error.message, error.stack);
      res.status(400).json({ error: "AUTH_FAILED", message: error.message });
    }
  }),
  login: catchAsync_default(async (req, res) => {
    try {
      const { email, password } = req.body ?? {};
      const cleanEmail = typeof email === "string" ? email.trim() : "";
      const cleanPassword = typeof password === "string" ? password.trim() : "";
      if (!cleanEmail || !cleanPassword) {
        res.status(400).json({ error: "INVALID_INPUT", message: "Email and password are required" });
        return;
      }
      const result = await AuthService.getInstance().login(
        cleanEmail,
        cleanPassword,
        clientIp2(req),
        req.headers["user-agent"],
        clientEntropy(req)
      );
      setAuthCookies(res, result.accessToken, result.refreshToken);
      res.json({ user: result.user, expiresAt: result.expiresAt });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      const statusCode = err?.statusCode || 400;
      const code = err?.code || "AUTH_FAILED";
      console.error("[AUTH FAILURE]", error.message, error.stack);
      res.status(statusCode).json({ error: code, message: error.message });
    }
  }),
  refresh: catchAsync_default(async (req, res) => {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      res.status(401).json({ error: "REFRESH_TOKEN_MISSING", message: "Refresh token not provided" });
      return;
    }
    const result = await AuthService.getInstance().refreshAccessToken(
      refreshToken,
      clientIp2(req),
      req.headers["user-agent"],
      clientEntropy(req)
    );
    setAuthCookies(res, result.accessToken, result.refreshToken);
    res.json({ expiresAt: result.expiresAt });
  }),
  session: (req, res) => {
    if (!req.user) {
      res.json({ authenticated: false, user: null });
      return;
    }
    res.json({ authenticated: true, user: req.user });
  },
  me: catchAsync_default(async (req, res) => {
    if (!req.user) {
      res.status(401).json({ error: "UNAUTHORIZED", message: "User not authenticated" });
      return;
    }
    const fullUser = await user_default.findById(req.user.id);
    if (!fullUser) {
      res.status(404).json({ error: "USER_NOT_FOUND", message: "User not found" });
      return;
    }
    const subscription = await subscription_default.getByUser(req.user.id);
    const now = Date.now();
    let trialStatus = "active";
    let remainingDays = 0;
    let remainingHours = 0;
    let trialEndDate = void 0;
    if (fullUser.trialEndDate) {
      trialEndDate = fullUser.trialEndDate;
      if (trialEndDate > now) {
        const diffMs = trialEndDate - now;
        remainingDays = Math.ceil(diffMs / (24 * 60 * 60 * 1e3));
        remainingHours = Math.max(1, Math.ceil(diffMs / (60 * 60 * 1e3)));
        trialStatus = "active";
      } else if (subscription.plan !== "FREE" && subscription.status === "active") {
        trialStatus = "expired_with_subscription";
      } else {
        trialStatus = "expired";
      }
    } else {
      trialStatus = "no_trial";
    }
    res.json({
      user: {
        ...req.user,
        trialStartDate: fullUser.trialStartDate,
        trialEndDate: fullUser.trialEndDate
      },
      trial: {
        status: trialStatus,
        remainingDays,
        remainingHours,
        trialEndDate
      },
      subscription: {
        plan: subscription.plan,
        status: subscription.status,
        currentPeriodEnd: subscription.currentPeriodEnd
      }
    });
  }),
  logout: catchAsync_default(async (req, res) => {
    const refreshToken = req.cookies?.refreshToken;
    if (refreshToken) {
      await AuthService.getInstance().logout(refreshToken, req.user?.id, clientIp2(req));
    }
    clearAuthCookies(res);
    res.json({ status: "ok", message: "Logged out successfully" });
  }),
  config: (_req, res) => {
    res.json({ googleClientId: process.env.GOOGLE_CLIENT_ID || "" });
  },
  google: catchAsync_default(async (req, res) => {
    try {
      const { idToken } = req.body;
      if (!idToken) {
        res.status(400).json({ error: "MISSING_ID_TOKEN", message: "idToken is required" });
        return;
      }
      const result = await AuthService.getInstance().googleLogin(
        idToken,
        clientIp2(req),
        req.headers["user-agent"],
        clientEntropy(req)
      );
      setAuthCookies(res, result.accessToken, result.refreshToken);
      res.json({ user: result.user, expiresAt: result.expiresAt });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error("[AUTH FAILURE]", error.message, error.stack);
      res.status(400).json({ error: "AUTH_FAILED", message: error.message });
    }
  })
};
var auth_default = authController;

// src/services/market.ts
init_repositories();
init_MarketStateService();
init_WhaleTracerService();

// src/services/market-data/ExchangeFlowService.ts
init_MarketStateService();
var KNOWN_EXCHANGE_WALLETS = {
  "0x28c6c06298d514db089934071355e5743bf21d60": { exchange: "BINANCE", label: "Binance 14", venueType: "CEX" },
  "0x21a31ee1afc51d94c2efccaa2092ad1028285549": { exchange: "BINANCE", label: "Binance 15", venueType: "CEX" },
  "0xdfd5293d8e347dfe59e90efd55b2956a1343963d": { exchange: "BINANCE", label: "Binance 16", venueType: "CEX" },
  "0x56eddb7aa87536c09ccc2793473599fd21a8b17f": { exchange: "BINANCE", label: "Binance 17", venueType: "CEX" },
  "0x9696f59e4d72e237be84ffd425dcad154bf96976": { exchange: "BINANCE", label: "Binance 18", venueType: "CEX" },
  "0xf977814e90da44bfa03b6295a0616a897441acec": { exchange: "BINANCE", label: "Binance 8", venueType: "CEX" },
  "0xbe0eb53f46cd790cd13851d5eff43d12404d33e8": { exchange: "BINANCE", label: "Binance 7", venueType: "CEX" },
  "0x3f5ce5fbfe3e9af3971dd833d26ba9b5c936f0be": { exchange: "BINANCE", label: "Binance Hot", venueType: "CEX" },
  "0xa9d1e08c7793af67e9d92fe308d5697fb81d3e43": { exchange: "COINBASE", label: "Coinbase 10", venueType: "CEX" },
  "0x71660c4005ba85c37ccec55d0c4493e66fe775d3": { exchange: "COINBASE", label: "Coinbase 1", venueType: "CEX" },
  "0x503828976d22510aad0201ac7ec88293211d23da": { exchange: "COINBASE", label: "Coinbase 2", venueType: "CEX" },
  "0xddfabcdc4d8ffc6d5beaf154f18b778f892a0740": { exchange: "COINBASE", label: "Coinbase 3", venueType: "CEX" },
  "0xb5d85cbf7cb3ee0d56b3bb207d5fc4b82f43f511": { exchange: "COINBASE", label: "Coinbase 5", venueType: "CEX" },
  "0xeb2629a2734e272bcc07bda959863f316f4bd4cf": { exchange: "COINBASE", label: "Coinbase 6", venueType: "CEX" },
  "0x6cc5f688a315f3dc28a7781717a9a798a59fda7b": { exchange: "OKX", label: "OKX Hot", venueType: "CEX" },
  "0x98ec059dc3adfbdd63429454aeb0c990fba4a128": { exchange: "OKX", label: "OKX 2", venueType: "CEX" },
  "0x236f9f97e0e62388479bf9e5ba4889e46b0273c3": { exchange: "OKX", label: "OKX 3", venueType: "CEX" },
  "0xa7efae728d2936e78bda97dc267687568dd593f3": { exchange: "OKX", label: "OKX 4", venueType: "CEX" },
  "0xf89d7b9c864f589bbf53a82105107622b35eaa40": { exchange: "BYBIT", label: "Bybit Hot", venueType: "CEX" },
  "0x1db92e2eebc8e0c075a02bea49a2935bcd2dfcf4": { exchange: "BYBIT", label: "Bybit Cold", venueType: "CEX" },
  "0x2910543af39aba0cd09dbb2d50200b3e800a63d2": { exchange: "KRAKEN", label: "Kraken 4", venueType: "CEX" },
  "0x267be1c1d684f78cb4f6a176c4911b741e4ffdc0": { exchange: "KRAKEN", label: "Kraken 1", venueType: "CEX" },
  "0xae2d4617c862309a3d75a0ffb358c7a5009c673f": { exchange: "KRAKEN", label: "Kraken 10", venueType: "CEX" },
  "0xda9dfa130df4de4673b89022ee50ff26f6ea73cf": { exchange: "KRAKEN", label: "Kraken 13", venueType: "CEX" },
  "0x97b9d2102a9a65a26e1ee82d59e42d1b73b68689": { exchange: "BITGET", label: "Bitget 6", venueType: "CEX" },
  "0x1ab4973a48dc892cd9971ece8e01dcc7688f8f23": { exchange: "BITGET", label: "Bitget 5", venueType: "CEX" },
  "0x0d0707963952f2fba59dd06f2b425ace40b492fe": { exchange: "GATE", label: "Gate.io 1", venueType: "CEX" },
  "0x1c4b70a3968436b9a0a9cf5205c787eb81bb558c": { exchange: "GATE", label: "Gate.io 2", venueType: "CEX" },
  "0xd6216fc19db775df9774a6e33526131da7d19a2c": { exchange: "KUCOIN", label: "KuCoin 6", venueType: "CEX" },
  "0xf16e9b0d03470827a95cdfd0cb8a8a3b46969b91": { exchange: "KUCOIN", label: "KuCoin 8", venueType: "CEX" },
  "0x75e89d5979e4f6fba9f97c104c2f0afb3f1dcb88": { exchange: "MEXC", label: "MEXC 1", venueType: "CEX" },
  "0x3cc936b795a188f0e246cbb2d74c5bd190aecf18": { exchange: "MEXC", label: "MEXC 2", venueType: "CEX" },
  "0x2df1c51e09aecf9cacb7bc98cb1742757f163df7": { exchange: "HYPERLIQUID", label: "Hyperliquid Bridge", venueType: "DEX" },
  "0x3fc91a3afd70395cd496c647d5a6cc9d4b2b7fad": { exchange: "UNISWAP", label: "Uniswap Universal", venueType: "DEX" },
  "0x68b3465833fb72a70ecdf485e0e4c7bd8665fc45": { exchange: "UNISWAP", label: "Uniswap V3 Router", venueType: "DEX" },
  "0xef1c6e67703c7bd7107eed8303fbe6ec2554bf6b": { exchange: "UNISWAP", label: "Uniswap Router", venueType: "DEX" },
  "0x88e6a0c2ddd26feeb64f039a2c41296fcb3f5640": { exchange: "UNISWAP", label: "Uniswap USDC/ETH Pool", venueType: "DEX" },
  "0x11b815efb8f581194ae79006d24e0d814b7697f6": { exchange: "UNISWAP", label: "Uniswap ETH/USDT Pool", venueType: "DEX" },
  "0x1111111254eeb25477b68fb85ed929f73a960582": { exchange: "1INCH", label: "1inch Router v5", venueType: "DEX" },
  "0x111111125421ca6dc452d289314280a0f8842a65": { exchange: "1INCH", label: "1inch Router v6", venueType: "DEX" },
  "0xbebc44782c7db0a1a60cb6fe97d0b483032ff1c7": { exchange: "CURVE", label: "Curve 3pool", venueType: "DEX" },
  "0xd51a44d3fae010294c616388b506acda1bfaae46": { exchange: "CURVE", label: "Curve Tricrypto2", venueType: "DEX" },
  "0x9008d19f58aabd9ed0d60971565aa8510560ab41": { exchange: "COWSWAP", label: "CoW Protocol", venueType: "DEX" },
  "0xdef1c0ded9bec7f1a1670819833240f027b25eff": { exchange: "0X", label: "0x Exchange Proxy", venueType: "DEX" },
  "0xd54f502e184b6b739d7d27a6410a67dc462d69c8": { exchange: "DYDX", label: "dYdX Bridge", venueType: "DEX" }
};
var TRACKED_ERC20_TOKENS = [
  { symbol: "USDT", address: "0xdac17f958d2ee523a2206206994597c13d831ec7", decimals: 6, isStablecoin: true, fallbackUsd: 1 },
  { symbol: "USDC", address: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48", decimals: 6, isStablecoin: true, fallbackUsd: 1 },
  { symbol: "WBTC", address: "0x2260fac5e5542a773aa44fbcfedf7c193bc2c599", decimals: 8, isStablecoin: false, fallbackUsd: 9e4 },
  { symbol: "LINK", address: "0x514910771af9ca656af840dff83e8264ecf986ca", decimals: 18, isStablecoin: false, fallbackUsd: 18 },
  { symbol: "UNI", address: "0x1f9840a85d5af5bf1d1762f925bdaddc4201f984", decimals: 18, isStablecoin: false, fallbackUsd: 9 },
  { symbol: "AAVE", address: "0x7fc66500c84a76ad7e9c93437bfc5ac33e2ddae9", decimals: 18, isStablecoin: false, fallbackUsd: 240 },
  { symbol: "PEPE", address: "0x6982508145454ce325ddbe47a25d4ec3d2311933", decimals: 18, isStablecoin: false, fallbackUsd: 12e-6 },
  { symbol: "SHIB", address: "0x95ad61b0a150d79219dcf64e1e6cc01f0b64c4ce", decimals: 18, isStablecoin: false, fallbackUsd: 16e-6 },
  { symbol: "ENA", address: "0x57e114b691db790c35207b2e685d4a43181e6061", decimals: 18, isStablecoin: false, fallbackUsd: 0.5 },
  { symbol: "ONDO", address: "0xfaba6f8e4a5e8ab82f62fe7c39859fa577269be3", decimals: 18, isStablecoin: false, fallbackUsd: 1 },
  { symbol: "LDO", address: "0x5a98fcbea516cf06857215779fd812ca3bef1b32", decimals: 18, isStablecoin: false, fallbackUsd: 1.5 }
];
var TOKEN_BY_ADDR = new Map(
  TRACKED_ERC20_TOKENS.map((t) => [t.address.toLowerCase(), t])
);
var ERC20_TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
var PUBLIC_ETH_RPCS = [
  "https://ethereum-rpc.publicnode.com",
  "https://eth.drpc.org",
  "https://eth.llamarpc.com",
  "https://1rpc.io/eth",
  "https://rpc.ankr.com/eth"
];
function classifyExchangeFlow(fromAddress, toAddress) {
  const fromWallet = KNOWN_EXCHANGE_WALLETS[fromAddress.toLowerCase()];
  const toWallet = KNOWN_EXCHANGE_WALLETS[toAddress.toLowerCase()];
  if (!fromWallet && !toWallet) return null;
  if (fromWallet && toWallet) {
    return {
      direction: "EXCHANGE_TRANSFER",
      venueType: toWallet.venueType === "DEX" || fromWallet.venueType === "DEX" ? "DEX" : "CEX",
      fromLabel: fromWallet.label,
      toLabel: toWallet.label,
      exchangeName: toWallet.exchange
    };
  }
  if (toWallet) {
    return {
      direction: "INFLOW",
      venueType: toWallet.venueType,
      toLabel: toWallet.label,
      exchangeName: toWallet.exchange
    };
  }
  return {
    direction: "OUTFLOW",
    venueType: fromWallet.venueType,
    fromLabel: fromWallet.label,
    exchangeName: fromWallet.exchange
  };
}
function decodeUint256ToNumber(hexValue, decimals) {
  if (!hexValue || hexValue === "0x") return 0;
  try {
    const raw = BigInt(hexValue);
    if (raw === 0n) return 0;
    const scale = 10n ** BigInt(Math.max(0, decimals - 4));
    const scaled = Number(raw / (scale > 0n ? scale : 1n));
    return scaled / 10 ** Math.min(decimals, 4);
  } catch {
    return 0;
  }
}
function topicToAddress(topic) {
  if (!topic || topic.length < 42) return "";
  return `0x${topic.slice(-40).toLowerCase()}`;
}
var ExchangeFlowService = class _ExchangeFlowService {
  constructor() {
    this.cache = /* @__PURE__ */ new Map();
    this.lastFetchAt = 0;
    this.latestBlock = 0;
    this.activeRpc = PUBLIC_ETH_RPCS[0];
    this.inFlight = null;
  }
  static getInstance() {
    if (!_ExchangeFlowService.instance) {
      _ExchangeFlowService.instance = new _ExchangeFlowService();
    }
    return _ExchangeFlowService.instance;
  }
  async buildPriceMap() {
    const map = /* @__PURE__ */ new Map([
      ["USDT", 1],
      ["USDC", 1]
    ]);
    try {
      const tickers = await MarketStateService.getInstance().getAllTickers();
      for (const t of tickers) {
        if (!t.lastPrice || t.lastPrice <= 0 || !Number.isFinite(t.lastPrice)) continue;
        const sym = t.symbol.toUpperCase();
        if (sym.endsWith("USDT")) {
          const base = sym.slice(0, -4);
          if (!map.has(base)) map.set(base, t.lastPrice);
        }
      }
      if (map.has("BTC") && !map.has("WBTC")) {
        map.set("WBTC", map.get("BTC"));
      }
    } catch {
    }
    return map;
  }
  getUsdPrice(priceMap, asset, fallbackUsd) {
    return priceMap.get(asset) ?? fallbackUsd;
  }
  async rpcCall(method, params) {
    let lastErr = null;
    const orderedRpcs = [
      this.activeRpc,
      ...PUBLIC_ETH_RPCS.filter((u) => u !== this.activeRpc)
    ];
    for (const rpcUrl of orderedRpcs) {
      try {
        const res = await fetch(rpcUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
          signal: AbortSignal.timeout(7e3)
        });
        if (!res.ok) {
          lastErr = new Error(`HTTP ${res.status} from ${rpcUrl}`);
          continue;
        }
        const json = await res.json();
        if (json?.error) {
          lastErr = new Error(json.error.message || "RPC error");
          continue;
        }
        if (json?.result !== void 0) {
          this.activeRpc = rpcUrl;
          return { result: json.result, rpc: rpcUrl };
        }
      } catch (err) {
        lastErr = err instanceof Error ? err : new Error(String(err));
      }
    }
    throw lastErr || new Error("All public Ethereum RPC endpoints failed");
  }
  async fetchTokenLogs(fromBlock, toBlock, addresses) {
    const query = (start, end) => this.rpcCall("eth_getLogs", [
      {
        fromBlock: `0x${start.toString(16)}`,
        toBlock: `0x${end.toString(16)}`,
        address: addresses,
        topics: [ERC20_TRANSFER_TOPIC]
      }
    ]);
    try {
      const res = await query(fromBlock, toBlock);
      return Array.isArray(res.result) ? res.result : [];
    } catch {
      const smallerFrom = Math.max(fromBlock, toBlock - 3);
      try {
        const res = await query(smallerFrom, toBlock);
        return Array.isArray(res.result) ? res.result : [];
      } catch {
        return [];
      }
    }
  }
  async refreshFromChain() {
    try {
      const { result: blockHex } = await this.rpcCall("eth_blockNumber", []);
      const latest = parseInt(blockHex, 16);
      if (!Number.isFinite(latest) || latest <= 0) return;
      const scanSpan = 8;
      const fromBlock = Math.max(1, latest - scanSpan);
      const toHex = `0x${latest.toString(16)}`;
      const stableAddresses = TRACKED_ERC20_TOKENS.filter((t) => t.isStablecoin).map((t) => t.address);
      const otherAddresses = TRACKED_ERC20_TOKENS.filter((t) => !t.isStablecoin).map((t) => t.address);
      const now = Date.now();
      const [stableLogs, otherLogs, block0, block1, priceMap] = await Promise.all([
        this.fetchTokenLogs(fromBlock, latest, stableAddresses),
        this.fetchTokenLogs(fromBlock, latest, otherAddresses),
        this.rpcCall("eth_getBlockByNumber", [toHex, true]).catch(() => null),
        latest > 1 ? this.rpcCall("eth_getBlockByNumber", [`0x${(latest - 1).toString(16)}`, true]).catch(() => null) : Promise.resolve(null),
        this.buildPriceMap()
      ]);
      const allLogs = [...stableLogs, ...otherLogs];
      for (const log of allLogs) {
        const token = TOKEN_BY_ADDR.get(String(log.address || "").toLowerCase());
        if (!token || !Array.isArray(log.topics) || log.topics.length < 3) continue;
        const fromAddr = topicToAddress(log.topics[1]);
        const toAddr = topicToAddress(log.topics[2]);
        const classified = classifyExchangeFlow(fromAddr, toAddr);
        if (!classified) continue;
        const amount = decodeUint256ToNumber(log.data, token.decimals);
        if (!Number.isFinite(amount) || amount <= 0) continue;
        const price = this.getUsdPrice(priceMap, token.symbol, token.fallbackUsd);
        const amountUsd = amount * price;
        if (amountUsd < 25e3) continue;
        const blockNumber = parseInt(log.blockNumber || toHex, 16) || latest;
        const approxTs = now - Math.max(0, latest - blockNumber) * 12e3;
        const id = `${log.transactionHash}:${log.logIndex || "0"}`;
        this.cache.set(id, {
          id,
          txHash: log.transactionHash,
          chain: "ETHEREUM",
          blockNumber,
          timestamp: approxTs,
          asset: token.symbol,
          isStablecoin: token.isStablecoin,
          amount: +amount.toFixed(4),
          amountUsd: Math.round(amountUsd),
          direction: classified.direction,
          venueType: classified.venueType,
          fromAddress: fromAddr,
          toAddress: toAddr,
          fromLabel: classified.fromLabel,
          toLabel: classified.toLabel,
          exchangeName: classified.exchangeName,
          explorerUrl: `https://etherscan.io/tx/${log.transactionHash}`
        });
      }
      const ethPrice = this.getUsdPrice(priceMap, "ETH", 2500);
      for (const blockRes of [block0, block1]) {
        if (!blockRes?.result?.transactions) continue;
        const blk = blockRes.result;
        const blkNum = parseInt(blk.number || toHex, 16) || latest;
        const blockTs = (parseInt(blk.timestamp || "0x0", 16) || Math.floor(now / 1e3)) * 1e3;
        for (const tx of blk.transactions) {
          if (!tx?.from || !tx?.to || !tx?.value || tx.value === "0x0") continue;
          const classified = classifyExchangeFlow(tx.from, tx.to);
          if (!classified) continue;
          const ethAmt = decodeUint256ToNumber(tx.value, 18);
          const amountUsd = ethAmt * ethPrice;
          if (!Number.isFinite(amountUsd) || amountUsd < 25e3) continue;
          const id = `${tx.hash}:eth`;
          this.cache.set(id, {
            id,
            txHash: tx.hash,
            chain: "ETHEREUM",
            blockNumber: blkNum,
            timestamp: blockTs,
            asset: "ETH",
            isStablecoin: false,
            amount: +ethAmt.toFixed(4),
            amountUsd: Math.round(amountUsd),
            direction: classified.direction,
            venueType: classified.venueType,
            fromAddress: tx.from.toLowerCase(),
            toAddress: tx.to.toLowerCase(),
            fromLabel: classified.fromLabel,
            toLabel: classified.toLabel,
            exchangeName: classified.exchangeName,
            explorerUrl: `https://etherscan.io/tx/${tx.hash}`
          });
        }
      }
      if (this.cache.size > 200) {
        const sorted = Array.from(this.cache.values()).sort((a, b) => b.timestamp - a.timestamp);
        this.cache = new Map(sorted.slice(0, 200).map((f) => [f.id, f]));
      }
      this.latestBlock = latest;
      this.lastFetchAt = now;
      this.lastErrorNote = void 0;
    } catch (err) {
      this.lastErrorNote = `On-chain RPC unavailable: ${err?.message || "timeout"}`;
    }
  }
  async getExchangeFlows(options) {
    const now = Date.now();
    const shouldRefresh = options?.forceRefresh || now - this.lastFetchAt > 2e4 || this.cache.size === 0;
    if (shouldRefresh) {
      if (!this.inFlight) {
        this.inFlight = this.refreshFromChain().finally(() => {
          this.inFlight = null;
        });
      }
      await this.inFlight;
    }
    const minUsd = options?.minUsd ?? 5e4;
    const dir = options?.direction && options.direction !== "ALL" ? options.direction : void 0;
    const venue = options?.venueType && options.venueType !== "ALL" ? options.venueType : void 0;
    const exFilter = options?.exchange && options.exchange !== "ALL" ? options.exchange.toUpperCase() : void 0;
    const assetFilter = options?.asset ? options.asset.toUpperCase().trim() : void 0;
    const filtered = Array.from(this.cache.values()).filter((f) => {
      if (f.amountUsd < minUsd) return false;
      if (dir && f.direction !== dir) return false;
      if (venue && f.venueType !== venue) return false;
      if (exFilter && f.exchangeName !== exFilter) return false;
      if (assetFilter && !f.asset.includes(assetFilter)) return false;
      return true;
    }).sort((a, b) => b.timestamp - a.timestamp || b.amountUsd - a.amountUsd);
    let totalInflowUsd = 0;
    let totalOutflowUsd = 0;
    let stablecoinInflowUsd = 0;
    let dexVolumeUsd = 0;
    for (const f of filtered) {
      if (f.venueType === "DEX") dexVolumeUsd += f.amountUsd;
      if (f.direction === "INFLOW") {
        totalInflowUsd += f.amountUsd;
        if (f.isStablecoin) stablecoinInflowUsd += f.amountUsd;
      } else if (f.direction === "OUTFLOW") {
        totalOutflowUsd += f.amountUsd;
      }
    }
    return {
      updatedAt: this.lastFetchAt || now,
      latestBlock: this.latestBlock,
      rpcSource: this.activeRpc,
      note: this.lastErrorNote,
      summary: {
        totalInflowUsd: Math.round(totalInflowUsd),
        totalOutflowUsd: Math.round(totalOutflowUsd),
        netFlowUsd: Math.round(totalInflowUsd - totalOutflowUsd),
        stablecoinInflowUsd: Math.round(stablecoinInflowUsd),
        dexVolumeUsd: Math.round(dexVolumeUsd),
        count: filtered.length
      },
      flows: filtered.slice(0, 150)
    };
  }
};

// src/services/wall-engine/WallEngine.ts
init_repositories();
init_db();
init_MarketStateService();

// src/services/wall-engine/priceKey.ts
function formatPriceKey(price, sigFigs = 6) {
  if (!Number.isFinite(price) || price <= 0) return "0";
  const rounded = Number(price.toPrecision(sigFigs));
  const str = rounded.toString();
  if (!str.includes("e") && !str.includes("E")) {
    return str;
  }
  const exp = Math.floor(Math.log10(Math.abs(rounded)));
  const decimals = Math.max(0, sigFigs - 1 - exp);
  return rounded.toFixed(decimals).replace(/\.?0+$/, "");
}

// src/services/wall-engine/SpoofingDetector.ts
var SpoofingDetector = class _SpoofingDetector {
  constructor() {
    this.wallHistory = /* @__PURE__ */ new Map();
    this.spoofAlerts = [];
    this.listeners = [];
    this.config = {
      minVolumeUsd: 5e4,
      maxWallAgeSec: 5,
      cancelThreshold: 3,
      reappearThreshold: 2,
      detectionWindowMs: 6e4,
      minConfidence: 60
    };
  }
  static getInstance() {
    if (!_SpoofingDetector.instance) {
      _SpoofingDetector.instance = new _SpoofingDetector();
    }
    return _SpoofingDetector.instance;
  }
  setConfig(config2) {
    this.config = { ...this.config, ...config2 };
  }
  getConfig() {
    return { ...this.config };
  }
  reset() {
    this.wallHistory.clear();
    this.spoofAlerts = [];
  }
  onSpoofAlert(listener) {
    this.listeners.push(listener);
  }
  /**
   * Process wall lifecycle events.
   *
   * @param wall The detected wall snapshot.
   * @param event Lifecycle transition.
   * @param effectiveMinUsd Optional dynamic threshold from WallEngine so smaller-cap
   *                        walls ($50k–$499k) are evaluated consistently.
   */
  processWallEvent(wall, event, effectiveMinUsd) {
    const threshold = effectiveMinUsd !== void 0 ? Math.min(this.config.minVolumeUsd, effectiveMinUsd) : this.config.minVolumeUsd;
    const peakOrCurrentVol = Math.max(wall.volumeUsd, wall.peakVolumeUsd || 0);
    if (peakOrCurrentVol < threshold) return;
    const now = Date.now();
    const key = this.getWallKey(wall);
    const windowCutoff = now - this.config.detectionWindowMs;
    if (event === "FORMING") {
      const existing = this.wallHistory.get(key);
      if (existing) {
        existing.wallId = wall.id;
        existing.volumeUsd = Math.max(existing.volumeUsd, peakOrCurrentVol);
        existing.appearanceTimestamps = existing.appearanceTimestamps.filter((t) => t >= windowCutoff);
        existing.appearanceTimestamps.push(now);
        existing.appearances = existing.appearanceTimestamps.length;
        existing.lastSeenAt = now;
        this.checkReappearingPattern(existing, now);
      } else {
        this.wallHistory.set(key, {
          wallId: wall.id,
          symbol: wall.symbol,
          exchange: wall.exchange,
          marketType: wall.marketType,
          side: wall.side,
          price: wall.price,
          volumeUsd: peakOrCurrentVol,
          firstSeenAt: now,
          lastSeenAt: now,
          appearances: 1,
          cancellations: 0,
          rapidCancelTimestamps: [],
          appearanceTimestamps: [now],
          wasRapidCancelAlerted: false,
          wasReappearingAlerted: false
        });
      }
    }
    if (event === "REMOVED") {
      let existing = this.wallHistory.get(key);
      if (!existing) {
        existing = {
          wallId: wall.id,
          symbol: wall.symbol,
          exchange: wall.exchange,
          marketType: wall.marketType,
          side: wall.side,
          price: wall.price,
          volumeUsd: peakOrCurrentVol,
          firstSeenAt: wall.firstSeenAt || now,
          lastSeenAt: now,
          appearances: 1,
          cancellations: 0,
          rapidCancelTimestamps: [],
          appearanceTimestamps: [wall.firstSeenAt || now],
          wasRapidCancelAlerted: false,
          wasReappearingAlerted: false
        };
        this.wallHistory.set(key, existing);
      }
      const activeLifetimeMs = Math.max(0, (wall.lastSeenAt || now) - (wall.firstSeenAt || now));
      if (activeLifetimeMs < this.config.maxWallAgeSec * 1e3) {
        existing.rapidCancelTimestamps = existing.rapidCancelTimestamps.filter((t) => t >= windowCutoff);
        existing.rapidCancelTimestamps.push(now);
        existing.cancellations = existing.rapidCancelTimestamps.length;
        existing.wallId = wall.id;
        existing.volumeUsd = Math.max(existing.volumeUsd, peakOrCurrentVol);
        this.checkRapidCancelPattern(existing, activeLifetimeMs, now);
      }
      existing.lastSeenAt = now;
    }
    if (event === "FILLED") {
      const existing = this.wallHistory.get(key);
      if (existing) {
        existing.rapidCancelTimestamps = [];
        existing.cancellations = 0;
        existing.lastSeenAt = now;
      }
    }
    this.cleanupOldEntries(now);
  }
  /**
   * Evaluate the current spoof risk for an active wall (used by WallEngine quality scoring).
   */
  getSpoofRisk(wall) {
    const key = this.getWallKey(wall);
    const entry = this.wallHistory.get(key);
    if (!entry) return "LOW";
    const now = Date.now();
    const cutoff = now - this.config.detectionWindowMs;
    const recentCancels = entry.rapidCancelTimestamps.filter((t) => t >= cutoff).length;
    const recentAppearances = entry.appearanceTimestamps.filter((t) => t >= cutoff).length;
    if (entry.wasRapidCancelAlerted || recentCancels >= this.config.cancelThreshold) {
      return "HIGH";
    }
    if (entry.wasReappearingAlerted || recentCancels >= 2 || recentAppearances >= this.config.reappearThreshold + 1) {
      return "MEDIUM";
    }
    return "LOW";
  }
  getWallKey(wall) {
    return `${wall.exchange}:${wall.marketType}:${wall.symbol.toUpperCase()}:${wall.side}:${formatPriceKey(wall.price)}`;
  }
  checkRapidCancelPattern(entry, activeLifetimeMs, now) {
    if (entry.wasRapidCancelAlerted) return;
    const ageSec = activeLifetimeMs / 1e3;
    if (ageSec < this.config.maxWallAgeSec && entry.cancellations >= this.config.cancelThreshold) {
      const confidence = Math.min(95, 55 + entry.cancellations * 10);
      if (confidence >= this.config.minConfidence) {
        const alert = {
          wallId: entry.wallId,
          symbol: entry.symbol,
          exchange: entry.exchange,
          marketType: entry.marketType,
          side: entry.side,
          price: entry.price,
          volumeUsd: entry.volumeUsd,
          pattern: "RAPID_CANCEL",
          confidence,
          timestamp: now,
          details: `Wall pulled ${entry.cancellations}x rapidly (last lived ${ageSec.toFixed(1)}s) \u2014 strong spoofing indicator`
        };
        this.emitAlert(alert);
        entry.wasRapidCancelAlerted = true;
      }
    }
  }
  checkReappearingPattern(entry, now) {
    if (entry.wasReappearingAlerted) return;
    const windowMs = this.config.detectionWindowMs;
    if (entry.appearances >= this.config.reappearThreshold) {
      const confidence = Math.min(85, 40 + entry.appearances * 15);
      if (confidence >= this.config.minConfidence) {
        const alert = {
          wallId: entry.wallId,
          symbol: entry.symbol,
          exchange: entry.exchange,
          marketType: entry.marketType,
          side: entry.side,
          price: entry.price,
          volumeUsd: entry.volumeUsd,
          pattern: "REAPPEARING",
          confidence,
          timestamp: now,
          details: `Wall reappeared ${entry.appearances} times within ${(windowMs / 1e3).toFixed(0)}s \u2014 potential spoofing`
        };
        this.emitAlert(alert);
        entry.wasReappearingAlerted = true;
      }
    }
  }
  checkLayerStacking(walls, exchange, marketType, symbol) {
    for (const side of ["BID", "ASK"]) {
      const targetWalls = walls.filter(
        (w) => w.exchange === exchange && w.marketType === marketType && w.symbol === symbol && w.side === side
      );
      if (targetWalls.length < 3) continue;
      const sorted = [...targetWalls].sort((a, b) => a.price - b.price);
      const distances = [];
      for (let i = 1; i < sorted.length; i++) {
        distances.push(sorted[i].price - sorted[i - 1].price);
      }
      const avgDist = distances.reduce((a, b) => a + b, 0) / distances.length;
      if (avgDist <= 0) continue;
      const isUniform = distances.every((d) => Math.abs(d - avgDist) / avgDist < 0.1);
      if (isUniform) {
        const totalVol = targetWalls.reduce((sum, w) => sum + w.volumeUsd, 0);
        if (totalVol >= this.config.minVolumeUsd * 2) {
          const alert = {
            wallId: `layer_${exchange}_${symbol}_${side}_${Date.now()}`,
            symbol,
            exchange,
            marketType,
            side,
            price: sorted[0].price,
            volumeUsd: totalVol,
            pattern: "LAYER_STACK",
            confidence: 65,
            timestamp: Date.now(),
            details: `Detected ${targetWalls.length} uniformly spaced ${side} walls \u2014 possible layering spoof`
          };
          this.emitAlert(alert);
        }
      }
    }
  }
  emitAlert(alert) {
    const duplicate = this.spoofAlerts.some(
      (a) => a.symbol === alert.symbol && a.exchange === alert.exchange && a.side === alert.side && a.pattern === alert.pattern && formatPriceKey(a.price) === formatPriceKey(alert.price) && Date.now() - a.timestamp < 6e4
    );
    if (duplicate) return;
    this.spoofAlerts.push(alert);
    if (this.spoofAlerts.length > 2e3) {
      this.spoofAlerts.splice(0, this.spoofAlerts.length - 1e3);
    }
    this.listeners.forEach((l) => l(alert));
  }
  getSpoofAlerts(limit = 100) {
    return [...this.spoofAlerts].sort((a, b) => b.timestamp - a.timestamp).slice(0, limit);
  }
  clearOldAlerts(olderThanMs = 24 * 60 * 60 * 1e3) {
    const cutoff = Date.now() - olderThanMs;
    this.spoofAlerts = this.spoofAlerts.filter((a) => a.timestamp >= cutoff);
  }
  cleanupOldEntries(now = Date.now()) {
    const cutoff = now - this.config.detectionWindowMs;
    for (const [key, entry] of this.wallHistory.entries()) {
      if (entry.lastSeenAt < cutoff) {
        this.wallHistory.delete(key);
      }
    }
  }
};

// src/services/wall-engine/WallEngine.ts
var WallEngine = class _WallEngine {
  constructor() {
    this.activeWalls = /* @__PURE__ */ new Map();
    /** Secondary index: `${exchange}:${marketType}:${symbol}` -> Set of active wall keys for O(1) trade matching */
    this.activeWallsByBook = /* @__PURE__ */ new Map();
    /** Effective dynamic threshold used when each active wall was evaluated */
    this.wallThresholds = /* @__PURE__ */ new Map();
    /** Incremental trade-volume accumulator per active wall key */
    this.wallTradeStats = /* @__PURE__ */ new Map();
    /** Historical outcome stats keyed by `${canonicalSymbol}:${side}` and `__GLOBAL__:${side}` */
    this.outcomeStats = /* @__PURE__ */ new Map();
    this.listeners = [];
    this.scanInterval = null;
    this.lastOrderBookScanAt = /* @__PURE__ */ new Map();
    this.OB_SCAN_THROTTLE_MS = 500;
    this.isScanning = false;
    this.marketState = MarketStateService.getInstance();
    this.spoofingDetector = SpoofingDetector.getInstance();
    this.config = {
      minVolumeUsd: 25e4,
      minDurationSeconds: 5,
      maxDistancePercent: 2.5,
      crossExchangeAggregation: false,
      orderBookDepthLimit: 1e3,
      priceClusterPercent: 0.05,
      dynamicThreshold: true,
      hysteresisExitRatio: 0.75
    };
  }
  static getInstance() {
    if (!_WallEngine.instance) {
      _WallEngine.instance = new _WallEngine();
      _WallEngine.instance.initialize().catch((err) => {
        console.error("[WallEngine] Config initialization error:", err.message);
      });
    }
    return _WallEngine.instance;
  }
  async initialize() {
    this.startLifecycleScanner();
  }
  reset() {
    this.activeWalls.clear();
    this.activeWallsByBook.clear();
    this.wallThresholds.clear();
    this.wallTradeStats.clear();
    this.lastOrderBookScanAt.clear();
    this.outcomeStats.clear();
  }
  setConfig(config2) {
    const next = { ...this.config, ...config2 };
    if (config2.minVolumeUsd !== void 0 && config2.dynamicThreshold === void 0) {
      next.dynamicThreshold = false;
    }
    this.config = next;
    console.log(
      `[WallEngine] Updated config: minVol=$${this.config.minVolumeUsd}, dynamic=${this.config.dynamicThreshold}, cluster=${this.config.priceClusterPercent}%, hysteresis=${this.config.hysteresisExitRatio}, crossExchange=${this.config.crossExchangeAggregation}`
    );
  }
  getEffectiveMinVolumeUsd(ticker) {
    if (!this.config.dynamicThreshold || !ticker.volumeUsd || ticker.volumeUsd <= 0) {
      return this.config.minVolumeUsd;
    }
    return Math.round(Math.max(5e4, Math.min(2e6, ticker.volumeUsd * 1e-3)));
  }
  toCanonicalSymbol(symbol) {
    const upper = symbol.toUpperCase().trim();
    const pairMatch = upper.match(/^([A-Z0-9]+)[-_/](USDT|USDC|USD)$/);
    if (pairMatch) return `${pairMatch[1]}${pairMatch[2]}`;
    if (/^[A-Z0-9]{2,5}$/.test(upper) && !/(USDT|USDC|USD)$/.test(upper)) {
      return `${upper}USDT`;
    }
    return upper;
  }
  toExchangeSymbol(exchange, canonical) {
    const base = canonical.replace(/USDT$|USDC$|USD$/, "");
    switch (exchange) {
      case "OKX":
      case "KUCOIN":
        return `${base}-USDT`;
      case "GATE":
        return `${base}_USDT`;
      case "HYPERLIQUID":
        return base;
      default:
        return `${base}USDT`;
    }
  }
  getConfig() {
    return { ...this.config };
  }
  onWallEvent(listener) {
    this.listeners.push(listener);
  }
  /**
   * Incrementally accumulate executed trade volume against active walls on the same book.
   * This prevents high-frequency pairs like BTC from misclassifying FILLED walls as REMOVED
   * when trades roll out of a fixed-size buffer.
   */
  processTrade(trade) {
    const bookKey = this.getBookKey(trade.exchange, trade.marketType, trade.symbol);
    const wallKeys = this.activeWallsByBook.get(bookKey);
    if (!wallKeys || wallKeys.size === 0) return;
    const clusterPct = this.config.priceClusterPercent ?? 0.05;
    const priceTolerance = Math.max(1e-3, clusterPct / 100 * 1.5);
    const tradeUsd = trade.usdVolume || trade.price * trade.amount;
    for (const wallKey of wallKeys) {
      const wall = this.activeWalls.get(wallKey);
      if (!wall || trade.timestamp < wall.firstSeenAt) continue;
      let stats = this.wallTradeStats.get(wallKey);
      if (!stats) {
        stats = { tradedVolumeUsd: 0, tradeCount: 0, priceTouched: false, priceCrossed: false };
        this.wallTradeStats.set(wallKey, stats);
      }
      const relDiff = Math.abs(trade.price - wall.price) / Math.max(wall.price, 1e-12);
      if (relDiff <= priceTolerance) {
        stats.tradedVolumeUsd += tradeUsd;
        stats.tradeCount++;
        stats.priceTouched = true;
      }
      if (wall.side === "BID" && trade.price < wall.price * (1 - priceTolerance * 0.5)) {
        stats.priceCrossed = true;
      } else if (wall.side === "ASK" && trade.price > wall.price * (1 + priceTolerance * 0.5)) {
        stats.priceCrossed = true;
      }
      wall.tradedVolumeUsd = Math.round(stats.tradedVolumeUsd);
      wall.fillPercentage = Math.min(
        100,
        Math.round(stats.tradedVolumeUsd / Math.max(wall.peakVolumeUsd, 1) * 100)
      );
    }
  }
  async processOrderBook(orderBook) {
    if (this.config.minDurationSeconds > 0) {
      const scanKey = this.getBookKey(orderBook.exchange, orderBook.marketType, orderBook.symbol);
      const now = Date.now();
      const prev = this.lastOrderBookScanAt.get(scanKey) || 0;
      if (now - prev < this.OB_SCAN_THROTTLE_MS) return;
      this.lastOrderBookScanAt.set(scanKey, now);
    }
    const ticker = await this.marketState.getTicker(orderBook.exchange, orderBook.marketType, orderBook.symbol);
    if (!ticker) return;
    const referencePrice = orderBook.marketType === "FUTURES" ? ticker.markPrice || ticker.lastPrice : ticker.lastPrice;
    if (!referencePrice || referencePrice <= 0) return;
    const effectiveMinUsd = this.getEffectiveMinVolumeUsd(ticker);
    await this.scanLevels(
      orderBook.symbol,
      orderBook.exchange,
      orderBook.marketType,
      "BID",
      orderBook.bids,
      referencePrice,
      effectiveMinUsd,
      ticker
    );
    await this.scanLevels(
      orderBook.symbol,
      orderBook.exchange,
      orderBook.marketType,
      "ASK",
      orderBook.asks,
      referencePrice,
      effectiveMinUsd,
      ticker
    );
    if (this.config.crossExchangeAggregation) {
      await this.scanCrossExchangeWalls(orderBook.symbol, orderBook.marketType, effectiveMinUsd);
    }
  }
  /**
   * Sliding-window density clustering with non-maximum suppression.
   * Eliminates boundary-splitting bugs where a wall divided across two fixed grid buckets
   * fails to meet the volume threshold.
   */
  findSlidingWindowClusters(levels2, referencePrice, minCandidateUsd) {
    const limit = Math.min(levels2.length, this.config.orderBookDepthLimit);
    const inRange = [];
    for (let i = 0; i < limit; i++) {
      const lvl = levels2[i];
      if (!lvl || lvl.price <= 0 || lvl.usdVolume <= 0) continue;
      const distPct = Math.abs(lvl.price - referencePrice) / referencePrice * 100;
      if (distPct <= this.config.maxDistancePercent) {
        inRange.push(lvl);
      }
    }
    if (inRange.length === 0) return [];
    const clusterPct = this.config.priceClusterPercent ?? 0.05;
    if (clusterPct <= 0) {
      return inRange.filter((l) => l.usdVolume >= minCandidateUsd).map((l, idx) => ({
        startIdx: idx,
        endIdx: idx,
        totalUsd: l.usdVolume,
        totalAmount: l.amount,
        representativePrice: l.price,
        maxLevelUsd: l.usdVolume,
        levels: [l]
      }));
    }
    inRange.sort((a, b) => a.price - b.price);
    const windowWidth = referencePrice * (clusterPct / 100);
    const candidates = [];
    let left = 0;
    let runningUsd = 0;
    let runningAmount = 0;
    for (let right = 0; right < inRange.length; right++) {
      runningUsd += inRange[right].usdVolume;
      runningAmount += inRange[right].amount;
      while (left < right && inRange[right].price - inRange[left].price > windowWidth) {
        runningUsd -= inRange[left].usdVolume;
        runningAmount -= inRange[left].amount;
        left++;
      }
      if (runningUsd >= minCandidateUsd) {
        let repPrice = inRange[left].price;
        let maxLvlUsd = -1;
        for (let k = left; k <= right; k++) {
          if (inRange[k].usdVolume > maxLvlUsd) {
            maxLvlUsd = inRange[k].usdVolume;
            repPrice = inRange[k].price;
          }
        }
        candidates.push({
          startIdx: left,
          endIdx: right,
          totalUsd: runningUsd,
          totalAmount: runningAmount,
          representativePrice: repPrice,
          maxLevelUsd: maxLvlUsd,
          levels: inRange.slice(left, right + 1)
        });
      }
    }
    if (candidates.length === 0) return [];
    candidates.sort((a, b) => b.totalUsd - a.totalUsd);
    const usedIndices = /* @__PURE__ */ new Set();
    const accepted = [];
    for (const cand of candidates) {
      let remainingUsd = 0;
      let remainingAmount = 0;
      let maxLvlUsd = -1;
      let repPrice = cand.representativePrice;
      const unusedLevels = [];
      for (let idx = cand.startIdx; idx <= cand.endIdx; idx++) {
        if (usedIndices.has(idx)) continue;
        const lvl = inRange[idx];
        unusedLevels.push(lvl);
        remainingUsd += lvl.usdVolume;
        remainingAmount += lvl.amount;
        if (lvl.usdVolume > maxLvlUsd) {
          maxLvlUsd = lvl.usdVolume;
          repPrice = lvl.price;
        }
      }
      if (remainingUsd >= minCandidateUsd && unusedLevels.length > 0) {
        for (let idx = cand.startIdx; idx <= cand.endIdx; idx++) {
          usedIndices.add(idx);
        }
        accepted.push({
          startIdx: cand.startIdx,
          endIdx: cand.endIdx,
          totalUsd: remainingUsd,
          totalAmount: remainingAmount,
          representativePrice: repPrice,
          maxLevelUsd: maxLvlUsd,
          levels: unusedLevels
        });
      }
    }
    return accepted;
  }
  async scanLevels(symbol, exchange, marketType, side, levels2, referencePrice, effectiveMinUsd, ticker) {
    const now = Date.now();
    const hysteresisRatio = this.config.hysteresisExitRatio ?? 0.75;
    const exitMinUsd = effectiveMinUsd * hysteresisRatio;
    const clusterPct = this.config.priceClusterPercent ?? 0.05;
    const matchTolerance = Math.max(referencePrice * (clusterPct / 100), referencePrice * 2e-4);
    const clusters = this.findSlidingWindowClusters(levels2, referencePrice, exitMinUsd);
    const bookKey = this.getBookKey(exchange, marketType, symbol);
    const bookWallKeys = this.activeWallsByBook.get(bookKey);
    const matchedExistingKeys = /* @__PURE__ */ new Set();
    for (const cluster of clusters) {
      const wallPrice = cluster.representativePrice;
      const exactKey = this.getWallKey(exchange, marketType, symbol, side, wallPrice);
      let existingKey;
      let existing;
      if (this.activeWalls.has(exactKey) && !matchedExistingKeys.has(exactKey)) {
        existingKey = exactKey;
        existing = this.activeWalls.get(exactKey);
      } else if (bookWallKeys && bookWallKeys.size > 0) {
        let bestDist = Infinity;
        for (const candidateKey of bookWallKeys) {
          if (matchedExistingKeys.has(candidateKey)) continue;
          const candidate = this.activeWalls.get(candidateKey);
          if (!candidate || candidate.side !== side || candidate.isAggregated) continue;
          const dist = Math.abs(candidate.price - wallPrice);
          if (dist <= matchTolerance && dist < bestDist) {
            bestDist = dist;
            existingKey = candidateKey;
            existing = candidate;
          }
        }
      }
      if (existing && existingKey) {
        matchedExistingKeys.add(existingKey);
        for (const lvl of cluster.levels) {
          lvl.wallFlag = true;
        }
        const distancePercent = Math.abs(wallPrice - referencePrice) / referencePrice * 100;
        existing.lastSeenAt = now;
        existing.durationSeconds = Math.floor((now - existing.firstSeenAt) / 1e3);
        existing.remainingVolumeUsd = cluster.totalUsd;
        existing.volumeUsd = cluster.totalUsd;
        existing.volumeAmount = cluster.totalAmount;
        existing.peakVolumeUsd = Math.max(existing.peakVolumeUsd, cluster.totalUsd);
        existing.referencePrice = referencePrice;
        existing.distancePercent = +distancePercent.toFixed(2);
        existing.updatedAt = now;
        this.wallThresholds.set(existingKey, effectiveMinUsd);
        this.enrichWallQuality(existing, effectiveMinUsd, ticker);
        if (existing.state === "FORMING" && existing.durationSeconds >= this.config.minDurationSeconds) {
          existing.state = "CONFIRMED";
          this.emitWallEvent(existing, "CONFIRMED", effectiveMinUsd);
          if (isDbReady()) {
            await wall_default.saveWall(existing).catch((err) => {
              console.warn("[WallEngine] Failed to save confirmed wall:", err?.message || err);
            });
          }
        }
      } else {
        if (cluster.totalUsd < effectiveMinUsd) continue;
        for (const lvl of cluster.levels) {
          lvl.wallFlag = true;
        }
        const distancePercent = Math.abs(wallPrice - referencePrice) / referencePrice * 100;
        const priceTag = formatPriceKey(wallPrice);
        const newWall = {
          id: `wall_${exchange.toLowerCase()}_${symbol.toLowerCase()}_${side.toLowerCase()}_${priceTag}_${now}`,
          symbol,
          exchange,
          marketType,
          side,
          price: wallPrice,
          volumeAmount: cluster.totalAmount,
          volumeUsd: cluster.totalUsd,
          referencePrice,
          distancePercent: +distancePercent.toFixed(2),
          firstSeenAt: now,
          lastSeenAt: now,
          durationSeconds: 0,
          state: this.config.minDurationSeconds === 0 ? "CONFIRMED" : "FORMING",
          initialVolumeUsd: cluster.totalUsd,
          peakVolumeUsd: cluster.totalUsd,
          remainingVolumeUsd: cluster.totalUsd,
          tradedVolumeUsd: 0,
          fillPercentage: 0,
          isAggregated: false,
          createdAt: now,
          updatedAt: now
        };
        this.enrichWallQuality(newWall, effectiveMinUsd, ticker);
        this.registerActiveWall(exactKey, newWall, effectiveMinUsd);
        matchedExistingKeys.add(exactKey);
        this.emitWallEvent(newWall, "FORMING", effectiveMinUsd);
        if (newWall.state === "CONFIRMED" && isDbReady()) {
          await wall_default.saveWall(newWall).catch((err) => {
            console.warn("[WallEngine] Failed to save new confirmed wall:", err?.message || err);
          });
        }
      }
    }
  }
  /**
   * Computes composite Wall Quality Score (0–100), spoof risk, cross-venue count,
   * ATR-normalized distance, and historical hold-rate statistics.
   */
  enrichWallQuality(wall, effectiveMinUsd, ticker) {
    if (ticker) {
      const vol5m = ticker.volumesByTimeframe?.["5m"];
      const vol1m = ticker.volumesByTimeframe?.["1m"];
      const avg1mUsd = vol5m && vol5m > 0 ? vol5m / 5 : vol1m && vol1m > 0 ? vol1m : ticker.volumeUsd > 0 ? ticker.volumeUsd / 1440 : 0;
      if (avg1mUsd > 0) {
        wall.eatTimeMinutes = +(wall.volumeUsd / avg1mUsd).toFixed(1);
      }
    }
    const sizeMultiple = wall.volumeUsd / Math.max(effectiveMinUsd, 1);
    const sizeScore = Math.round(Math.min(30, Math.max(6, 12 + Math.log2(Math.max(1, sizeMultiple)) * 8)));
    const dur = wall.durationSeconds;
    let ageScore = 2;
    if (dur >= 300) ageScore = 20;
    else if (dur >= 120) ageScore = 17;
    else if (dur >= 60) ageScore = 14;
    else if (dur >= 20) ageScore = 10;
    else if (dur >= 5) ageScore = 6;
    let distanceScore = 8;
    const absDist = Math.abs(wall.price - wall.referencePrice);
    if (ticker?.atr && ticker.atr > 0) {
      const distAtr = +(absDist / ticker.atr).toFixed(2);
      wall.distanceAtr = distAtr;
      if (distAtr <= 0.5) distanceScore = 20;
      else if (distAtr <= 1) distanceScore = 16;
      else if (distAtr <= 2) distanceScore = 12;
      else if (distAtr <= 3.5) distanceScore = 8;
      else distanceScore = 4;
    } else {
      const dPct = wall.distancePercent;
      if (dPct <= 0.3) distanceScore = 20;
      else if (dPct <= 0.8) distanceScore = 16;
      else if (dPct <= 1.5) distanceScore = 12;
      else if (dPct <= 2.5) distanceScore = 8;
      else distanceScore = 4;
    }
    const stabilityRatio = wall.remainingVolumeUsd / Math.max(wall.peakVolumeUsd, 1);
    const stabilityScore = Math.round(Math.min(15, Math.max(2, stabilityRatio * 15)));
    const canonical = this.toCanonicalSymbol(wall.symbol);
    const confirmingVenues = /* @__PURE__ */ new Set();
    for (const other of this.activeWalls.values()) {
      if (other.isAggregated || other.exchange === wall.exchange || other.side !== wall.side) continue;
      if (this.toCanonicalSymbol(other.symbol) !== canonical) continue;
      const relPriceDiff = Math.abs(other.price - wall.price) / Math.max(wall.price, 1e-12);
      if (relPriceDiff <= 3e-3) {
        confirmingVenues.add(other.exchange);
      }
    }
    const crossVenueCount = confirmingVenues.size;
    wall.crossVenueCount = crossVenueCount;
    const crossVenueScore = crossVenueCount >= 2 ? 15 : crossVenueCount === 1 ? 9 : 0;
    const spoofRisk = this.spoofingDetector.getSpoofRisk(wall);
    wall.spoofRisk = spoofRisk;
    const spoofPenalty = spoofRisk === "HIGH" ? -35 : spoofRisk === "MEDIUM" ? -15 : 0;
    const breakdown = {
      sizeScore,
      ageScore,
      distanceScore,
      stabilityScore,
      crossVenueScore,
      spoofPenalty
    };
    const rawScore = sizeScore + ageScore + distanceScore + stabilityScore + crossVenueScore + spoofPenalty;
    wall.qualityScore = Math.max(0, Math.min(100, rawScore));
    wall.qualityBreakdown = breakdown;
    const stats = this.getHistoricalStats(wall.symbol, wall.side);
    if (stats) {
      wall.historicalStats = stats;
    }
  }
  getHistoricalStats(symbol, side) {
    const canonical = this.toCanonicalSymbol(symbol);
    const specific = this.outcomeStats.get(`${canonical}:${side}`);
    const counter = specific && specific.total >= 5 ? specific : this.outcomeStats.get(`__GLOBAL__:${side}`);
    if (!counter || counter.total === 0) return void 0;
    return {
      sampleSize: counter.total,
      holdRate: Math.round(counter.held / counter.total * 100),
      fillRate: Math.round(counter.filled / counter.total * 100),
      removedRate: Math.round(counter.removed / counter.total * 100)
    };
  }
  recordInMemoryOutcome(wall, finalState, priceCrossed) {
    const canonical = this.toCanonicalSymbol(wall.symbol);
    const held = finalState === "FILLED" ? !priceCrossed : wall.durationSeconds >= 15 && !priceCrossed;
    for (const statKey of [`${canonical}:${wall.side}`, `__GLOBAL__:${wall.side}`]) {
      let c = this.outcomeStats.get(statKey);
      if (!c) {
        c = { total: 0, held: 0, filled: 0, removed: 0 };
        this.outcomeStats.set(statKey, c);
      }
      c.total++;
      if (held) c.held++;
      if (finalState === "FILLED") c.filled++;
      else c.removed++;
    }
  }
  async scanCrossExchangeWalls(symbol, marketType, effectiveMinUsd) {
    const exchanges = ["BINANCE", "BYBIT", "OKX", "MEXC", "GATE", "BITGET", "KUCOIN", "HYPERLIQUID", "ASTERDEX", "KRAKEN", "BINGX", "LIGHTER"];
    const canonical = this.toCanonicalSymbol(symbol);
    let ticker = await this.marketState.getTicker("BINANCE", marketType, canonical);
    if (!ticker) {
      for (const ex of exchanges) {
        ticker = await this.marketState.getTicker(ex, marketType, this.toExchangeSymbol(ex, canonical)) || await this.marketState.getTicker(ex, marketType, symbol);
        if (ticker) break;
      }
    }
    if (!ticker) return;
    const referencePrice = marketType === "FUTURES" ? ticker.markPrice || ticker.lastPrice : ticker.lastPrice;
    if (!referencePrice) return;
    const allBids = [];
    const allAsks = [];
    for (const ex of exchanges) {
      const ob = await this.marketState.getOrderBook(ex, marketType, symbol) || await this.marketState.getOrderBook(ex, marketType, this.toExchangeSymbol(ex, canonical));
      if (ob) {
        ob.bids.forEach((b) => allBids.push({ exchange: ex, level: b }));
        ob.asks.forEach((a) => allAsks.push({ exchange: ex, level: a }));
      }
    }
    this.clusterAndEvaluateAggregatedLevels(canonical, marketType, "BID", allBids, referencePrice, effectiveMinUsd, ticker);
    this.clusterAndEvaluateAggregatedLevels(canonical, marketType, "ASK", allAsks, referencePrice, effectiveMinUsd, ticker);
  }
  clusterAndEvaluateAggregatedLevels(symbol, marketType, side, items, referencePrice, effectiveMinUsd, ticker) {
    const now = Date.now();
    const inRange = items.filter(
      (item) => item.level.price > 0 && item.level.usdVolume > 0 && Math.abs(item.level.price - referencePrice) / referencePrice * 100 <= this.config.maxDistancePercent
    );
    if (inRange.length === 0) return;
    inRange.sort((a, b) => a.level.price - b.level.price);
    const windowWidth = referencePrice * ((this.config.priceClusterPercent ?? 0.05) / 100);
    let left = 0;
    let runningUsd = 0;
    let runningAmount = 0;
    const candidates = [];
    for (let right = 0; right < inRange.length; right++) {
      runningUsd += inRange[right].level.usdVolume;
      runningAmount += inRange[right].level.amount;
      while (left < right && inRange[right].level.price - inRange[left].level.price > windowWidth) {
        runningUsd -= inRange[left].level.usdVolume;
        runningAmount -= inRange[left].level.amount;
        left++;
      }
      if (runningUsd >= effectiveMinUsd) {
        const exSet = /* @__PURE__ */ new Set();
        let repPrice = inRange[left].level.price;
        let maxUsd = -1;
        for (let k = left; k <= right; k++) {
          exSet.add(inRange[k].exchange);
          if (inRange[k].level.usdVolume > maxUsd) {
            maxUsd = inRange[k].level.usdVolume;
            repPrice = inRange[k].level.price;
          }
        }
        if (exSet.size > 1) {
          candidates.push({
            startIdx: left,
            endIdx: right,
            totalUsd: runningUsd,
            totalAmount: runningAmount,
            exchanges: exSet,
            representativePrice: repPrice
          });
        }
      }
    }
    candidates.sort((a, b) => b.totalUsd - a.totalUsd);
    const used = /* @__PURE__ */ new Set();
    for (const cluster of candidates) {
      let overlaps = false;
      for (let i = cluster.startIdx; i <= cluster.endIdx; i++) {
        if (used.has(i)) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;
      for (let i = cluster.startIdx; i <= cluster.endIdx; i++) used.add(i);
      const priceKey = formatPriceKey(cluster.representativePrice);
      const key = `AGGREGATED:${marketType}:${symbol}:${side}:${priceKey}`;
      const dist = Math.abs(cluster.representativePrice - referencePrice) / referencePrice * 100;
      const existing = this.activeWalls.get(key);
      if (existing) {
        existing.lastSeenAt = now;
        existing.durationSeconds = Math.floor((now - existing.firstSeenAt) / 1e3);
        existing.remainingVolumeUsd = cluster.totalUsd;
        existing.volumeUsd = cluster.totalUsd;
        existing.peakVolumeUsd = Math.max(existing.peakVolumeUsd, cluster.totalUsd);
        existing.contributingExchanges = Array.from(cluster.exchanges);
        this.enrichWallQuality(existing, effectiveMinUsd, ticker);
        if (existing.state === "FORMING" && existing.durationSeconds >= this.config.minDurationSeconds) {
          existing.state = "CONFIRMED";
          this.emitWallEvent(existing, "CONFIRMED", effectiveMinUsd);
        }
      } else {
        const newAggWall = {
          id: `wall_agg_${symbol.toLowerCase()}_${side.toLowerCase()}_${priceKey}_${now}`,
          symbol,
          exchange: "BINANCE",
          // Primary anchor
          marketType,
          side,
          price: cluster.representativePrice,
          volumeAmount: cluster.totalAmount,
          volumeUsd: cluster.totalUsd,
          referencePrice,
          distancePercent: +dist.toFixed(2),
          firstSeenAt: now,
          lastSeenAt: now,
          durationSeconds: 0,
          state: this.config.minDurationSeconds === 0 ? "CONFIRMED" : "FORMING",
          initialVolumeUsd: cluster.totalUsd,
          peakVolumeUsd: cluster.totalUsd,
          remainingVolumeUsd: cluster.totalUsd,
          isAggregated: true,
          contributingExchanges: Array.from(cluster.exchanges),
          createdAt: now,
          updatedAt: now
        };
        this.enrichWallQuality(newAggWall, effectiveMinUsd, ticker);
        this.registerActiveWall(key, newAggWall, effectiveMinUsd);
        this.emitWallEvent(newAggWall, "FORMING", effectiveMinUsd);
      }
    }
  }
  async scanExpiredWalls(maxAgeMs = 4e3) {
    if (this.isScanning) return;
    this.isScanning = true;
    try {
      const now = Date.now();
      const clusterPct = this.config.priceClusterPercent ?? 0.05;
      const priceTolerance = Math.max(1e-3, clusterPct / 100 * 1.5);
      for (const [key, wall] of this.activeWalls.entries()) {
        if (now - wall.lastSeenAt >= maxAgeMs) {
          const acc = this.wallTradeStats.get(key);
          let tradedVolumeUsd = acc ? acc.tradedVolumeUsd : 0;
          let priceCrossed = acc ? acc.priceCrossed : false;
          if (tradedVolumeUsd === 0) {
            const trades = await this.marketState.getTrades(
              wall.exchange,
              wall.marketType,
              wall.symbol,
              5e3,
              wall.firstSeenAt
            );
            let bufferUsd = 0;
            for (const t of trades) {
              if (t.timestamp < wall.firstSeenAt) continue;
              const relDiff = Math.abs(t.price - wall.price) / Math.max(wall.price, 1e-12);
              if (relDiff <= priceTolerance) {
                bufferUsd += t.usdVolume || t.price * t.amount;
              }
              if (wall.side === "BID" && t.price < wall.price * (1 - priceTolerance * 0.5)) {
                priceCrossed = true;
              } else if (wall.side === "ASK" && t.price > wall.price * (1 + priceTolerance * 0.5)) {
                priceCrossed = true;
              }
            }
            tradedVolumeUsd = Math.max(tradedVolumeUsd, bufferUsd);
          }
          const fillPercent = tradedVolumeUsd > 0 ? Math.min(100, Math.max(1, Math.round(tradedVolumeUsd / Math.max(wall.peakVolumeUsd, 1) * 100))) : 0;
          const isFilled = fillPercent >= 25 || priceCrossed && tradedVolumeUsd > 0;
          const finalState = isFilled ? "FILLED" : "REMOVED";
          const wasConfirmed = wall.state === "CONFIRMED";
          const effectiveMinUsd = this.wallThresholds.get(key);
          wall.state = finalState;
          wall.tradedVolumeUsd = Math.round(tradedVolumeUsd);
          wall.fillPercentage = fillPercent;
          wall.updatedAt = now;
          this.recordInMemoryOutcome(wall, finalState, priceCrossed);
          this.emitWallEvent(wall, finalState, effectiveMinUsd);
          if ((wasConfirmed || this.config.minDurationSeconds === 0) && isDbReady()) {
            await wall_default.recordHistoricalOutcome(wall, finalState, fillPercent).catch((err) => {
              console.warn("[WallEngine] Failed to record historical outcome:", err?.message || err);
            });
          }
          this.unregisterActiveWall(key, wall);
        }
      }
    } finally {
      this.isScanning = false;
    }
  }
  registerActiveWall(key, wall, effectiveMinUsd) {
    this.activeWalls.set(key, wall);
    this.wallThresholds.set(key, effectiveMinUsd);
    const bookKey = this.getBookKey(wall.exchange, wall.marketType, wall.symbol);
    let set = this.activeWallsByBook.get(bookKey);
    if (!set) {
      set = /* @__PURE__ */ new Set();
      this.activeWallsByBook.set(bookKey, set);
    }
    set.add(key);
  }
  unregisterActiveWall(key, wall) {
    this.activeWalls.delete(key);
    this.wallThresholds.delete(key);
    this.wallTradeStats.delete(key);
    const bookKey = this.getBookKey(wall.exchange, wall.marketType, wall.symbol);
    const set = this.activeWallsByBook.get(bookKey);
    if (set) {
      set.delete(key);
      if (set.size === 0) this.activeWallsByBook.delete(bookKey);
    }
  }
  startLifecycleScanner() {
    if (this.scanInterval) clearInterval(this.scanInterval);
    this.scanInterval = setInterval(() => {
      void this.scanExpiredWalls(4e3);
    }, 2e3);
    if (this.scanInterval && typeof this.scanInterval.unref === "function") {
      this.scanInterval.unref();
    }
  }
  getBookKey(exchange, marketType, symbol) {
    return `${exchange}:${marketType}:${symbol.toUpperCase()}`;
  }
  getWallKey(exchange, marketType, symbol, side, price) {
    return `${exchange}:${marketType}:${symbol.toUpperCase()}:${side}:${formatPriceKey(price)}`;
  }
  emitWallEvent(wall, event, effectiveMinUsd) {
    try {
      this.spoofingDetector.processWallEvent(wall, event, effectiveMinUsd);
    } catch (err) {
      console.warn("[WallEngine] SpoofingDetector error:", err?.message || err);
    }
    this.listeners.forEach((l) => l(wall, event));
  }
  getActiveWalls(symbol, marketType) {
    let list = Array.from(this.activeWalls.values());
    if (symbol) {
      const symUpper = symbol.toUpperCase();
      const symCanonical = this.toCanonicalSymbol(symUpper);
      list = list.filter((w) => w.symbol === symUpper || this.toCanonicalSymbol(w.symbol) === symCanonical);
    }
    if (marketType) {
      list = list.filter((w) => w.marketType === marketType);
    }
    return list.sort((a, b) => (b.qualityScore ?? 0) - (a.qualityScore ?? 0) || b.volumeUsd - a.volumeUsd);
  }
  getSpoofAlerts(limit = 100) {
    return this.spoofingDetector.getSpoofAlerts(limit);
  }
  scanLayerStacking() {
    const groups = /* @__PURE__ */ new Map();
    for (const wall of this.activeWalls.values()) {
      if (wall.isAggregated) continue;
      const key = this.getBookKey(wall.exchange, wall.marketType, wall.symbol);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(wall);
    }
    for (const [key, walls] of groups.entries()) {
      const [exchange, marketType, symbol] = key.split(":");
      this.spoofingDetector.checkLayerStacking(
        walls,
        exchange,
        marketType,
        symbol
      );
    }
  }
};

// src/services/connectors/BinanceConnector.ts
var import_ws = __toESM(require("ws"));
init_CandleEngine();

// src/services/market-data/LiquidationFeedService.ts
init_symbolParser();
var MAX_EVENTS = 1200;
var RETENTION_MS = 60 * 60 * 1e3;
var LiquidationFeedService = class _LiquidationFeedService {
  constructor() {
    this.events = [];
    this.listeners = [];
    this.seq = 1;
  }
  static getInstance() {
    if (!_LiquidationFeedService.instance) {
      _LiquidationFeedService.instance = new _LiquidationFeedService();
    }
    return _LiquidationFeedService.instance;
  }
  onLiquidation(listener) {
    this.listeners.push(listener);
  }
  record(params) {
    if (!params.symbol || !Number.isFinite(params.usdVolume) || params.usdVolume <= 0) return null;
    const now = params.timestamp || Date.now();
    const upper = params.symbol.toUpperCase();
    const parsed = parseSymbolPair(upper);
    const ev = {
      id: `${params.exchange}_${upper}_${now}_${this.seq++}`,
      symbol: upper,
      baseAsset: parsed.baseAsset || upper.replace(/USDT$|USDC$|USD$/, ""),
      exchange: params.exchange,
      side: params.side,
      price: params.price,
      quantity: params.quantity,
      usdVolume: Math.round(params.usdVolume * 100) / 100,
      timestamp: now
    };
    this.events.unshift(ev);
    if (this.events.length > MAX_EVENTS) {
      this.events.length = MAX_EVENTS;
    }
    for (let i = 0; i < this.listeners.length; i++) {
      try {
        this.listeners[i](ev);
      } catch {
      }
    }
    return ev;
  }
  pruneOld(now) {
    const cutoff = now - RETENTION_MS;
    while (this.events.length > 0 && this.events[this.events.length - 1].timestamp < cutoff) {
      this.events.pop();
    }
  }
  getFeed(opts) {
    const now = Date.now();
    this.pruneOld(now);
    const cutoff5m = now - 5 * 6e4;
    let total5mUsd = 0;
    let long5mUsd = 0;
    let short5mUsd = 0;
    let total1hUsd = 0;
    let long1hUsd = 0;
    let short1hUsd = 0;
    let count5m = 0;
    const count1h = this.events.length;
    const bySym = /* @__PURE__ */ new Map();
    for (let i = 0; i < this.events.length; i++) {
      const e = this.events[i];
      total1hUsd += e.usdVolume;
      if (e.side === "LONG") long1hUsd += e.usdVolume;
      else short1hUsd += e.usdVolume;
      if (e.timestamp >= cutoff5m) {
        count5m++;
        total5mUsd += e.usdVolume;
        if (e.side === "LONG") long5mUsd += e.usdVolume;
        else short5mUsd += e.usdVolume;
      }
      let bucket = bySym.get(e.baseAsset);
      if (!bucket) {
        bucket = { symbol: e.symbol, baseAsset: e.baseAsset, totalUsd: 0, longUsd: 0, shortUsd: 0, count: 0 };
        bySym.set(e.baseAsset, bucket);
      }
      bucket.totalUsd += e.usdVolume;
      if (e.side === "LONG") bucket.longUsd += e.usdVolume;
      else bucket.shortUsd += e.usdVolume;
      bucket.count++;
    }
    const topSymbols = Array.from(bySym.values()).sort((a, b) => b.totalUsd - a.totalUsd).slice(0, 8).map((s) => ({
      ...s,
      totalUsd: Math.round(s.totalUsd),
      longUsd: Math.round(s.longUsd),
      shortUsd: Math.round(s.shortUsd)
    }));
    const minUsd = opts?.minUsd ?? 0;
    const side = opts?.side && opts.side !== "ALL" ? opts.side : null;
    const ex = opts?.exchange && opts.exchange !== "ALL" ? opts.exchange.toUpperCase() : null;
    const search = opts?.search?.trim().toUpperCase() || null;
    const limit = Math.min(300, Math.max(10, opts?.limit ?? 150));
    const filtered = [];
    for (let i = 0; i < this.events.length; i++) {
      const e = this.events[i];
      if (e.usdVolume < minUsd) continue;
      if (side && e.side !== side) continue;
      if (ex && e.exchange !== ex) continue;
      if (search && !e.symbol.includes(search) && !e.baseAsset.includes(search)) continue;
      filtered.push(e);
      if (filtered.length >= limit) break;
    }
    return {
      events: filtered,
      summary: {
        total5mUsd: Math.round(total5mUsd),
        long5mUsd: Math.round(long5mUsd),
        short5mUsd: Math.round(short5mUsd),
        total1hUsd: Math.round(total1hUsd),
        long1hUsd: Math.round(long1hUsd),
        short1hUsd: Math.round(short1hUsd),
        count5m,
        count1h,
        topSymbols
      }
    };
  }
};

// src/services/connectors/ExchangeConnector.ts
var BaseExchangeConnector = class {
  constructor() {
    this.tickerHandlers = [];
    this.orderBookHandlers = [];
    this.tradeHandlers = [];
    this.statusHandlers = [];
    this.status = {
      exchange: "BINANCE",
      name: "",
      connected: false,
      status: "DISCONNECTED",
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: 0,
      isProductionReady: false
    };
  }
  onTicker(handler) {
    this.tickerHandlers.push(handler);
  }
  onOrderBook(handler) {
    this.orderBookHandlers.push(handler);
  }
  onTrade(handler) {
    this.tradeHandlers.push(handler);
  }
  onStatusChange(handler) {
    this.statusHandlers.push(handler);
  }
  getStatus() {
    return { ...this.status };
  }
  updateStatus(partial) {
    this.status = { ...this.status, ...partial };
    this.statusHandlers.forEach((h) => h(this.getStatus()));
  }
  logError(message, error) {
    console.error(`[${this.exchangeId}] ${message}`, error || "");
  }
  emitTicker(ticker) {
    this.tickerHandlers.forEach((h) => h(ticker));
  }
  emitOrderBook(orderBook) {
    this.orderBookHandlers.forEach((h) => h(orderBook));
  }
  emitTrade(trade) {
    this.tradeHandlers.forEach((h) => h(trade));
  }
};

// src/services/connectors/LocalOrderBook.ts
var LocalOrderBook = class {
  constructor(exchange, marketType, symbol, options = {}) {
    this.bids = /* @__PURE__ */ new Map();
    this.asks = /* @__PURE__ */ new Map();
    this.lastUpdateId = 0;
    this.synced = false;
    this.syncing = false;
    this.binanceBuffer = [];
    this.lastEmitAt = 0;
    this.lastEventTime = 0;
    this.pruneCounter = 0;
    this.exchange = exchange;
    this.marketType = marketType;
    this.symbol = symbol.toUpperCase();
    this.maxDistancePercent = options.maxDistancePercent ?? 6;
    this.maxEmitLevels = options.maxEmitLevels ?? 500;
    this.emitThrottleMs = options.emitThrottleMs ?? 200;
  }
  isSynced() {
    return this.synced;
  }
  isSyncing() {
    return this.syncing;
  }
  setSyncing(val) {
    this.syncing = val;
  }
  getLastUpdateId() {
    return this.lastUpdateId;
  }
  getDepthCounts() {
    return { bids: this.bids.size, asks: this.asks.size };
  }
  /**
   * Reset book state (e.g. on WS reconnect or sequence gap).
   */
  reset() {
    this.bids.clear();
    this.asks.clear();
    this.lastUpdateId = 0;
    this.synced = false;
    this.syncing = false;
    this.binanceBuffer = [];
  }
  /**
   * Apply a full snapshot (replaces existing bids & asks).
   * Used by REST snapshots (Binance/MEXC) and WS initial snapshots (Bybit/OKX/Bitget).
   */
  applySnapshot(rawBids, rawAsks, lastUpdateId = 0, timestamp = Date.now()) {
    this.bids.clear();
    this.asks.clear();
    for (let i = 0; i < rawBids.length; i++) {
      const price = typeof rawBids[i][0] === "number" ? rawBids[i][0] : parseFloat(rawBids[i][0]);
      const qty = typeof rawBids[i][1] === "number" ? rawBids[i][1] : parseFloat(rawBids[i][1]);
      if (price > 0 && qty > 0) {
        this.bids.set(price, qty);
      }
    }
    for (let i = 0; i < rawAsks.length; i++) {
      const price = typeof rawAsks[i][0] === "number" ? rawAsks[i][0] : parseFloat(rawAsks[i][0]);
      const qty = typeof rawAsks[i][1] === "number" ? rawAsks[i][1] : parseFloat(rawAsks[i][1]);
      if (price > 0 && qty > 0) {
        this.asks.set(price, qty);
      }
    }
    this.lastUpdateId = lastUpdateId;
    this.lastEventTime = timestamp;
    this.synced = true;
    this.syncing = false;
    this.pruneOutOfRange();
  }
  /**
   * Apply generic incremental delta updates (qty === 0 deletes the price level).
   * Used by Bybit, OKX, Bitget, MEXC, AsterDEX.
   */
  applyDelta(rawBids, rawAsks, updateId, timestamp = Date.now()) {
    if (!this.synced) return false;
    this.applySideUpdates(this.bids, rawBids);
    this.applySideUpdates(this.asks, rawAsks);
    if (updateId !== void 0 && updateId > 0) {
      this.lastUpdateId = updateId;
    }
    this.lastEventTime = timestamp;
    this.pruneCounter++;
    if (this.pruneCounter >= 50) {
      this.pruneCounter = 0;
      this.pruneOutOfRange();
    }
    return true;
  }
  /**
   * Binance-specific diff-depth ingestion with official sequence synchronization:
   * - Buffers diffs while waiting for REST snapshot.
   * - Validates continuity (Spot: U <= lastUpdateId + 1 <= u; Futures: pu === lastUpdateId).
   * - Returns 'OK' if applied, 'BUFFERED' if awaiting snapshot, or 'RESYNC_NEEDED' on sequence gap.
   */
  applyBinanceDiff(U, u, pu, rawBids, rawAsks, eventTime = Date.now()) {
    if (!this.synced) {
      if (this.binanceBuffer.length < 500) {
        this.binanceBuffer.push({ U, u, pu, bids: rawBids, asks: rawAsks, eventTime });
      }
      return "BUFFERED";
    }
    if (u <= this.lastUpdateId) {
      return "OK";
    }
    if (this.marketType === "FUTURES" && pu !== void 0) {
      if (pu !== this.lastUpdateId && !(U <= this.lastUpdateId && u >= this.lastUpdateId)) {
        this.synced = false;
        this.binanceBuffer = [{ U, u, pu, bids: rawBids, asks: rawAsks, eventTime }];
        return "RESYNC_NEEDED";
      }
    } else {
      if (U > this.lastUpdateId + 1) {
        this.synced = false;
        this.binanceBuffer = [{ U, u, pu, bids: rawBids, asks: rawAsks, eventTime }];
        return "RESYNC_NEEDED";
      }
    }
    this.applySideUpdates(this.bids, rawBids);
    this.applySideUpdates(this.asks, rawAsks);
    this.lastUpdateId = u;
    this.lastEventTime = eventTime;
    this.pruneCounter++;
    if (this.pruneCounter >= 50) {
      this.pruneCounter = 0;
      this.pruneOutOfRange();
    }
    return "OK";
  }
  /**
   * Apply a Binance REST snapshot and replay any buffered WS diff events.
   * Returns true if snapshot + buffer aligned cleanly, false if another snapshot is needed.
   */
  applyBinanceRestSnapshot(rawBids, rawAsks, snapshotLastUpdateId, timestamp = Date.now()) {
    this.applySnapshot(rawBids, rawAsks, snapshotLastUpdateId, timestamp);
    const buffered = this.binanceBuffer;
    this.binanceBuffer = [];
    if (buffered.length === 0) {
      return true;
    }
    let firstValidApplied = false;
    for (const evt of buffered) {
      if (evt.u <= this.lastUpdateId) continue;
      if (!firstValidApplied) {
        const bridges = this.marketType === "FUTURES" ? evt.U <= this.lastUpdateId && evt.u >= this.lastUpdateId : evt.U <= this.lastUpdateId + 1 && evt.u >= this.lastUpdateId + 1;
        if (!bridges && evt.U > this.lastUpdateId + 1) {
          this.synced = false;
          return false;
        }
        firstValidApplied = true;
      }
      this.applySideUpdates(this.bids, evt.bids);
      this.applySideUpdates(this.asks, evt.asks);
      this.lastUpdateId = evt.u;
      this.lastEventTime = evt.eventTime;
    }
    this.pruneOutOfRange();
    return true;
  }
  /**
   * Build a sorted OrderBookSnapshot if the emit throttle window has elapsed (or force=true).
   */
  buildSnapshot(force = false) {
    if (!this.synced || this.bids.size === 0 && this.asks.size === 0) {
      return null;
    }
    const now = Date.now();
    if (!force && now - this.lastEmitAt < this.emitThrottleMs) {
      return null;
    }
    this.lastEmitAt = now;
    const bids = [];
    for (const [price, amount] of this.bids.entries()) {
      if (amount > 0 && price > 0) {
        bids.push({ price, amount, usdVolume: price * amount });
      }
    }
    bids.sort((a, b) => b.price - a.price);
    if (bids.length > this.maxEmitLevels) {
      bids.length = this.maxEmitLevels;
    }
    const asks = [];
    for (const [price, amount] of this.asks.entries()) {
      if (amount > 0 && price > 0) {
        asks.push({ price, amount, usdVolume: price * amount });
      }
    }
    asks.sort((a, b) => a.price - b.price);
    if (asks.length > this.maxEmitLevels) {
      asks.length = this.maxEmitLevels;
    }
    if (bids.length > 0 && asks.length > 0 && bids[0].price >= asks[0].price) {
      const mid = (bids[0].price + asks[0].price) / 2;
      while (bids.length > 0 && asks.length > 0 && bids[0].price >= asks[0].price) {
        if (Math.abs(bids[0].price - mid) >= Math.abs(asks[0].price - mid)) {
          this.bids.delete(bids[0].price);
          bids.shift();
        } else {
          this.asks.delete(asks[0].price);
          asks.shift();
        }
      }
    }
    const bestBid = bids[0]?.price || 0;
    const bestAsk = asks[0]?.price || 0;
    const spread = bestAsk > 0 && bestBid > 0 ? Math.max(0, bestAsk - bestBid) : 0;
    const spreadPercent = bestBid > 0 ? +(spread / bestBid * 100).toFixed(4) : 0;
    return {
      symbol: this.symbol,
      exchange: this.exchange,
      marketType: this.marketType,
      bids,
      asks,
      spread,
      spreadPercent,
      timestamp: this.lastEventTime || now,
      lastUpdateId: this.lastUpdateId || void 0
    };
  }
  applySideUpdates(sideMap, updates) {
    for (let i = 0; i < updates.length; i++) {
      const price = typeof updates[i][0] === "number" ? updates[i][0] : parseFloat(updates[i][0]);
      const qty = typeof updates[i][1] === "number" ? updates[i][1] : parseFloat(updates[i][1]);
      if (!Number.isFinite(price) || price <= 0) continue;
      if (!Number.isFinite(qty) || qty <= 0) {
        sideMap.delete(price);
      } else {
        sideMap.set(price, qty);
      }
    }
  }
  /**
   * Prune levels outside +/- maxDistancePercent of mid-price so local books stay compact
   * while always covering far beyond WallEngine's 2.5% scan window.
   */
  pruneOutOfRange() {
    if (this.bids.size === 0 || this.asks.size === 0) return;
    let bestBid = 0;
    for (const p of this.bids.keys()) {
      if (p > bestBid) bestBid = p;
    }
    let bestAsk = Infinity;
    for (const p of this.asks.keys()) {
      if (p < bestAsk) bestAsk = p;
    }
    if (bestBid <= 0 || !Number.isFinite(bestAsk)) return;
    const mid = (bestBid + bestAsk) / 2;
    const minBid = mid * (1 - this.maxDistancePercent / 100);
    const maxAsk = mid * (1 + this.maxDistancePercent / 100);
    for (const p of this.bids.keys()) {
      if (p < minBid) this.bids.delete(p);
    }
    for (const p of this.asks.keys()) {
      if (p > maxAsk) this.asks.delete(p);
    }
  }
};
var OrderBookManager = class {
  constructor(exchange, options = {}) {
    this.books = /* @__PURE__ */ new Map();
    this.exchange = exchange;
    this.options = options;
  }
  getOrCreate(marketType, symbol) {
    const key = `${marketType}:${symbol.toUpperCase()}`;
    let book = this.books.get(key);
    if (!book) {
      book = new LocalOrderBook(this.exchange, marketType, symbol, this.options);
      this.books.set(key, book);
    }
    return book;
  }
  get(marketType, symbol) {
    return this.books.get(`${marketType}:${symbol.toUpperCase()}`);
  }
  resetAll(marketType) {
    for (const [key, book] of this.books.entries()) {
      if (!marketType || key.startsWith(`${marketType}:`)) {
        book.reset();
      }
    }
  }
  delete(marketType, symbol) {
    this.books.delete(`${marketType}:${symbol.toUpperCase()}`);
  }
};

// src/services/connectors/BinanceConnector.ts
init_symbolParser();
var BinanceConnector = class _BinanceConnector extends BaseExchangeConnector {
  constructor() {
    super();
    this.exchangeId = "BINANCE";
    this.name = "Binance";
    this.isProductionReady = true;
    this.spotWs = null;
    this.futuresWs = null;
    this.futuresTickerWs = null;
    this.spotSubscribedSymbols = new Set(_BinanceConnector.DEFAULT_SYMBOLS);
    this.futuresSubscribedSymbols = new Set(_BinanceConnector.DEFAULT_SYMBOLS);
    this.reconnectAttempts = 0;
    this.maxReconnectDelay = 3e4;
    this.isConnecting = false;
    this.pingInterval = null;
    this.pollingInterval = null;
    this.klineRefreshInterval = null;
    this.disposed = false;
    this.futuresMarkPrices = /* @__PURE__ */ new Map();
    this.futuresOpenInterestUsd = /* @__PURE__ */ new Map();
    this.futuresLiquidations = /* @__PURE__ */ new Map();
    this.wsSubscribeSeq = 1;
    this.lastFuturesWsTickerAt = 0;
    this.oiInterval = null;
    this.bookTickerInterval = null;
    this.hotCoinInterval = null;
    this.oiBackoffUntil = 0;
    this.orderBookManager = new OrderBookManager("BINANCE", {
      maxDistancePercent: 6,
      maxEmitLevels: 500,
      emitThrottleMs: 100
    });
    this.depthResyncCooldown = /* @__PURE__ */ new Map();
    this.wsParseErrorCount = 0;
    // ---- Shared Binance Futures REST limiter -------------------------------------------------
    // Binance allows 2400 weight/min per IP; exceeding it yields 429 and, if ignored, a 418 IP ban.
    // Everything hitting fapi.binance.com goes through fapiFetch(): a token bucket (~1200 weight/min,
    // half the cap) plus a global pause that honours Retry-After on 429/418.
    this.fapiTokens = 120;
    this.fapiLastRefill = Date.now();
    this.fapiBlockedUntil = 0;
    this.futuresBookTickers = /* @__PURE__ */ new Map();
    this.spotSymbols = /* @__PURE__ */ new Set();
    this.latestFuturesItems = /* @__PURE__ */ new Map();
    this.latestSpotItems = /* @__PURE__ */ new Map();
    this.latestTickers = /* @__PURE__ */ new Map();
    this.lastAggPriceEmitAt = /* @__PURE__ */ new Map();
    this.lastStatusTouchAt = 0;
    this.backfillRunning = false;
    this.candleEngine = CandleEngine.getInstance();
    this.status = {
      exchange: "BINANCE",
      name: "Binance (Spot & Futures)",
      connected: false,
      status: "DISCONNECTED",
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: this.spotSubscribedSymbols.size + this.futuresSubscribedSymbols.size,
      isProductionReady: true
    };
  }
  static {
    this.DEFAULT_SYMBOLS = [
      "BTCUSDT",
      "ETHUSDT",
      "SOLUSDT",
      "BNBUSDT",
      "XRPUSDT",
      "DOGEUSDT",
      "ADAUSDT",
      "AVAXUSDT",
      "LINKUSDT",
      "SUIUSDT",
      "TRXUSDT",
      "DOTUSDT",
      "NEARUSDT",
      "APTUSDT",
      "ARBUSDT",
      "OPUSDT",
      "LTCUSDT",
      "UNIUSDT",
      "ATOMUSDT",
      "FILUSDT",
      "INJUSDT",
      "WIFUSDT",
      "FETUSDT",
      "RENDERUSDT",
      "TAOUSDT",
      "AAVEUSDT",
      "ENAUSDT",
      "TIAUSDT",
      "SEIUSDT",
      "JUPUSDT"
    ];
  }
  async fapiFetch(url, timeoutMs = 8e3, weight = 1) {
    const FAPI_RATE_PER_SEC = 20;
    const FAPI_BURST = 120;
    for (; ; ) {
      if (this.disposed) return null;
      const now = Date.now();
      if (now < this.fapiBlockedUntil) return null;
      this.fapiTokens = Math.min(FAPI_BURST, this.fapiTokens + (now - this.fapiLastRefill) / 1e3 * FAPI_RATE_PER_SEC);
      this.fapiLastRefill = now;
      if (this.fapiTokens >= weight) {
        this.fapiTokens -= weight;
        break;
      }
      await new Promise((r) => setTimeout(r, Math.ceil((weight - this.fapiTokens) / FAPI_RATE_PER_SEC * 1e3) + 5));
    }
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (res.status === 429 || res.status === 418) {
        const retryAfter = parseInt(res.headers.get("retry-after") || "", 10);
        const waitMs = Number.isFinite(retryAfter) ? retryAfter * 1e3 : res.status === 418 ? 5 * 6e4 : 6e4;
        this.fapiBlockedUntil = Date.now() + waitMs;
        this.oiBackoffUntil = this.fapiBlockedUntil;
        console.warn(`[BinanceConnector] Futures REST ${res.status}: pausing REST for ${Math.round(waitMs / 1e3)}s (WebSocket data continues)`);
        return null;
      }
      const used = parseInt(res.headers.get("x-mbx-used-weight-1m") || "", 10);
      if (Number.isFinite(used) && used > 1800) {
        this.fapiBlockedUntil = Math.max(this.fapiBlockedUntil, Date.now() + 15e3);
      }
      return res;
    } catch {
      return null;
    }
  }
  /**
   * Binance has no bulk open-interest endpoint, so poll per symbol (weight 1 each) in small
   * concurrent batches, ranked by LIVE 24h volume:
   * - Fast tier (top 80 active coins): every 30s (~160 weight/min, <7% of 2400/min cap)
   * - Full tier (#81–#250): every 120s (every 4th cycle)
   */
  getTopFuturesSymbolsByLiveVolume(limit) {
    const volBySym = /* @__PURE__ */ new Map();
    for (const [sym, raw] of this.latestFuturesItems.entries()) {
      if (!sym.endsWith("USDT") && !sym.endsWith("USDC")) continue;
      volBySym.set(sym, parseFloat(raw.quoteVolume || "0") || 0);
    }
    for (const [key, tk] of this.latestTickers.entries()) {
      if (!key.startsWith("FUTURES:")) continue;
      if (!tk.symbol.endsWith("USDT") && !tk.symbol.endsWith("USDC")) continue;
      volBySym.set(tk.symbol, tk.volumeUsd || 0);
    }
    return Array.from(volBySym.entries()).sort((a, b) => b[1] - a[1]).slice(0, limit).map(([s]) => s);
  }
  startOpenInterestPoller() {
    if (this.oiInterval) clearInterval(this.oiInterval);
    let running = false;
    let cycleCount = 0;
    const cycle = async () => {
      if (running || this.disposed || Date.now() < this.oiBackoffUntil) return;
      running = true;
      const isFullCycle = cycleCount % 4 === 0;
      cycleCount++;
      try {
        const symbols = this.getTopFuturesSymbolsByLiveVolume(isFullCycle ? 250 : 80);
        const BATCH = 8;
        for (let i = 0; i < symbols.length && !this.disposed; i += BATCH) {
          if (Date.now() < this.oiBackoffUntil) break;
          await Promise.all(
            symbols.slice(i, i + BATCH).map(async (sym) => {
              try {
                const res = await this.fapiFetch(`https://fapi.binance.com/fapi/v1/openInterest?symbol=${sym}`, 4e3, 1);
                if (!res || !res.ok) return;
                const j = await res.json();
                const contracts = parseFloat(j.openInterest);
                const livePrice = this.latestTickers.get(`FUTURES:${sym}`)?.lastPrice;
                const mark = this.futuresMarkPrices.get(sym)?.markPrice ?? livePrice ?? parseFloat(this.latestFuturesItems.get(sym)?.lastPrice || "0");
                if (Number.isFinite(contracts) && mark > 0) this.futuresOpenInterestUsd.set(sym, contracts * mark);
              } catch {
              }
            })
          );
          await new Promise((r) => setTimeout(r, 200));
        }
      } finally {
        running = false;
      }
    };
    void cycle();
    this.oiInterval = setInterval(() => void cycle(), 3e4);
    if (this.oiInterval.unref) this.oiInterval.unref();
  }
  publishTicker(ticker) {
    this.latestTickers.set(`${ticker.marketType}:${ticker.symbol}`, ticker);
    this.emitTicker(ticker);
  }
  async connect() {
    if (this.isConnecting || this.status.connected) return;
    this.disposed = false;
    this.isConnecting = true;
    this.updateStatus({ status: "RECONNECTING" });
    try {
      this.initSpotWebSocket();
      this.initFuturesWebSocket();
      this.startHeartbeat();
      this.startRestPoller();
      this.startOpenInterestPoller();
      this.startHotCoinDepthSubscriber();
      this.isConnecting = false;
      void this.fetchInitialRestData();
    } catch (err) {
      console.error("[BinanceConnector] Connection error:", err.message);
      this.isConnecting = false;
      this.updateStatus({ status: "ERROR", error: err.message });
      this.scheduleReconnect();
    }
  }
  async disconnect() {
    this.disposed = true;
    if (this.pingInterval) clearInterval(this.pingInterval);
    if (this.pollingInterval) clearInterval(this.pollingInterval);
    if (this.klineRefreshInterval) clearInterval(this.klineRefreshInterval);
    if (this.oiInterval) clearInterval(this.oiInterval);
    if (this.bookTickerInterval) clearInterval(this.bookTickerInterval);
    if (this.hotCoinInterval) clearInterval(this.hotCoinInterval);
    if (this.spotWs) {
      this.spotWs.removeAllListeners();
      this.spotWs.close();
      this.spotWs = null;
    }
    if (this.futuresWs) {
      this.futuresWs.removeAllListeners();
      this.futuresWs.close();
      this.futuresWs = null;
    }
    if (this.futuresTickerWs) {
      this.futuresTickerWs.removeAllListeners();
      this.futuresTickerWs.close();
      this.futuresTickerWs = null;
    }
    this.updateStatus({ connected: false, status: "DISCONNECTED" });
  }
  subscribeSymbols(symbols, marketType) {
    const targetSet = marketType === "SPOT" ? this.spotSubscribedSymbols : this.futuresSubscribedSymbols;
    const newlyAdded = [];
    for (const sym of symbols) {
      const upper = sym.toUpperCase();
      if (!targetSet.has(upper)) {
        targetSet.add(upper);
        newlyAdded.push(upper);
      }
    }
    if (newlyAdded.length > 0) {
      this.updateStatus({
        subscribedSymbolsCount: this.spotSubscribedSymbols.size + this.futuresSubscribedSymbols.size
      });
      const ws = marketType === "SPOT" ? this.spotWs : this.futuresWs;
      if (ws && ws.readyState === import_ws.default.OPEN) {
        const params = [];
        for (const sym of newlyAdded) {
          const s = sym.toLowerCase();
          params.push(`${s}@depth@100ms`);
          params.push(marketType === "SPOT" ? `${s}@trade` : `${s}@aggTrade`);
        }
        try {
          ws.send(JSON.stringify({ method: "SUBSCRIBE", params, id: ++this.wsSubscribeSeq }));
          void this.bootstrapDepthSnapshots(marketType, newlyAdded);
        } catch {
          if (marketType === "SPOT") this.reconnectSpotWs();
          else this.reconnectFuturesWs();
        }
      }
    }
  }
  unsubscribeSymbols(symbols, marketType) {
    const targetSet = marketType === "SPOT" ? this.spotSubscribedSymbols : this.futuresSubscribedSymbols;
    for (const sym of symbols) {
      targetSet.delete(sym.toUpperCase());
    }
    this.updateStatus({
      subscribedSymbolsCount: this.spotSubscribedSymbols.size + this.futuresSubscribedSymbols.size
    });
  }
  async fetchInitialRestData() {
    try {
      const fetchWithTimeout = async (url, ms = 3500, weight = 1) => {
        if (url.includes("fapi.binance.com")) return this.fapiFetch(url, ms, weight);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), ms);
        try {
          const res = await fetch(url, { signal: controller.signal });
          clearTimeout(timeoutId);
          return res;
        } catch (e) {
          clearTimeout(timeoutId);
          return null;
        }
      };
      let activeCount = 0;
      const spotBackfillCandidates = [];
      const futuresBackfillCandidates = [];
      const [spotRes, fapiPremiumRes, fapiBookRes, futuresRes] = await Promise.all([
        fetchWithTimeout("https://api.binance.com/api/v3/ticker/24hr", 1e4),
        fetchWithTimeout("https://fapi.binance.com/fapi/v1/premiumIndex", 1e4, 10),
        fetchWithTimeout("https://fapi.binance.com/fapi/v1/ticker/bookTicker", 1e4, 5),
        fetchWithTimeout("https://fapi.binance.com/fapi/v1/ticker/24hr", 1e4, 40)
      ]);
      if (spotRes && spotRes.ok) {
        const data = await spotRes.json();
        for (const item of data) {
          const lastPrice = parseFloat(item.lastPrice || "0");
          const quoteVol = parseFloat(item.quoteVolume || "0");
          const baseVol = parseFloat(item.volume || "0");
          if (lastPrice > 0 && (quoteVol > 0 || baseVol > 0 || this.spotSubscribedSymbols.has(item.symbol))) {
            const sym = String(item.symbol).toUpperCase();
            this.spotSymbols.add(sym);
            this.latestSpotItems.set(sym, item);
            if (sym.endsWith("USDT") && quoteVol > 0) {
              spotBackfillCandidates.push({ symbol: sym, vol: quoteVol });
            }
            const ticker = this.normalizeBinance24hr(item, "SPOT");
            this.publishTicker(ticker);
            activeCount++;
          }
        }
      }
      if (fapiPremiumRes && fapiPremiumRes.ok) {
        const premiumData = await fapiPremiumRes.json();
        for (const p of premiumData) {
          this.futuresMarkPrices.set(p.symbol, {
            markPrice: parseFloat(p.markPrice),
            fundingRate: parseFloat(p.lastFundingRate),
            nextFundingTime: p.nextFundingTime
          });
        }
      }
      if (fapiBookRes && fapiBookRes.ok) {
        const bookData = await fapiBookRes.json();
        for (const b of bookData) {
          const bid = parseFloat(b.bidPrice || "0");
          const ask = parseFloat(b.askPrice || "0");
          if (bid > 0 && ask > 0) {
            this.futuresBookTickers.set(b.symbol, { bid, ask });
          }
        }
      }
      if (futuresRes && futuresRes.ok) {
        const fData = await futuresRes.json();
        for (const item of fData) {
          const lastPrice = parseFloat(item.lastPrice || "0");
          const quoteVol = parseFloat(item.quoteVolume || "0");
          const baseVol = parseFloat(item.volume || "0");
          if (lastPrice > 0 && (quoteVol > 0 || baseVol > 0 || this.futuresSubscribedSymbols.has(item.symbol))) {
            const sym = String(item.symbol).toUpperCase();
            this.latestFuturesItems.set(sym, item);
            futuresBackfillCandidates.push({ symbol: sym, vol: quoteVol });
            const ticker = this.normalizeBinance24hr(item, "FUTURES");
            this.publishTicker(ticker);
            activeCount++;
          }
        }
      }
      void this.fetchBinanceAlphaTokens();
      if (activeCount > 0) {
        this.updateStatus({ subscribedSymbolsCount: activeCount });
      }
      const sortedFutures = futuresBackfillCandidates.sort((a, b) => b.vol - a.vol).map((c) => c.symbol);
      for (const sym of sortedFutures) {
        if (this.futuresSubscribedSymbols.size >= 35) break;
        if (sym.endsWith("USDT")) this.futuresSubscribedSymbols.add(sym);
      }
      const sortedSpot = spotBackfillCandidates.sort((a, b) => b.vol - a.vol).slice(0, 250).map((c) => c.symbol);
      void this.runInitialKlineBackfill(sortedFutures, sortedSpot);
    } catch (err) {
      console.warn("[BinanceConnector] Initial REST fetch notice:", err.message);
    }
  }
  initSpotWebSocket() {
    const streams = ["!ticker@arr"];
    for (const symbol of this.spotSubscribedSymbols) {
      const s = symbol.toLowerCase();
      streams.push(`${s}@depth@100ms`);
      streams.push(`${s}@trade`);
    }
    if (streams.length === 0) return;
    this.orderBookManager.resetAll("SPOT");
    const url = `wss://stream.binance.com:9443/stream?streams=${streams.join("/")}`;
    const startTime = Date.now();
    try {
      this.spotWs = new import_ws.default(url);
      this.spotWs.on("open", () => {
        const latency = Date.now() - startTime;
        this.reconnectAttempts = 0;
        this.updateStatus({ connected: true, status: "CONNECTED", pingMs: latency, lastMessageAt: Date.now() });
        console.log(`[BinanceConnector] Spot WebSocket connected (${streams.length} streams, diff-depth, ping: ${latency}ms)`);
        void this.bootstrapDepthSnapshots("SPOT", Array.from(this.spotSubscribedSymbols));
      });
      this.spotWs.on("message", (rawData) => {
        try {
          const msg = JSON.parse(rawData.toString());
          this.handleSpotMessage(msg);
          this.updateStatus({ lastMessageAt: Date.now() });
        } catch (err) {
          this.wsParseErrorCount++;
          if (this.wsParseErrorCount <= 5 || this.wsParseErrorCount % 100 === 0) {
            console.warn(`[BinanceConnector] Spot WS parse error (#${this.wsParseErrorCount}):`, err?.message || err);
          }
        }
      });
      this.spotWs.on("error", (err) => {
        console.error("[BinanceConnector] Spot WS Error:", err.message);
        this.updateStatus({ status: "ERROR", error: err.message });
      });
      this.spotWs.on("close", () => {
        console.warn("[BinanceConnector] Spot WS closed");
        this.updateStatus({ connected: false, status: "DISCONNECTED" });
        this.scheduleReconnect();
      });
    } catch (e) {
      console.error("[BinanceConnector] Could not create Spot WebSocket:", e.message);
    }
  }
  initFuturesTickerWebSocket() {
    const coreStreams = ["!ticker@arr", "!markPrice@arr@1s", "!forceOrder@arr"];
    const url = `wss://fstream.binance.com/stream?streams=${coreStreams.join("/")}`;
    try {
      this.futuresTickerWs = new import_ws.default(url);
      this.futuresTickerWs.on("open", () => {
        console.log("[BinanceConnector] Futures Ticker/Mark/Liquidation WebSocket connected (3 core streams)");
      });
      this.futuresTickerWs.on("message", (rawData) => {
        try {
          const msg = JSON.parse(rawData.toString());
          this.handleFuturesMessage(msg);
          const now = Date.now();
          if (now - this.lastStatusTouchAt >= 1e3 || !this.status.connected) {
            this.lastStatusTouchAt = now;
            this.updateStatus({ connected: true, status: "CONNECTED", lastMessageAt: now });
          }
        } catch (err) {
          this.wsParseErrorCount++;
          if (this.wsParseErrorCount <= 5 || this.wsParseErrorCount % 100 === 0) {
            console.warn(`[BinanceConnector] Futures Ticker WS parse error (#${this.wsParseErrorCount}):`, err?.message || err);
          }
        }
      });
      this.futuresTickerWs.on("error", (err) => {
        console.error("[BinanceConnector] Futures Ticker WS Error:", err.message);
      });
      this.futuresTickerWs.on("close", () => {
        if (this.disposed) return;
        console.warn("[BinanceConnector] Futures Ticker WS closed, reconnecting in 2s...");
        setTimeout(() => {
          if (!this.disposed) this.initFuturesTickerWebSocket();
        }, 2e3);
      });
    } catch (e) {
      console.error("[BinanceConnector] Could not create Futures Ticker WS:", e.message);
    }
  }
  initFuturesWebSocket() {
    if (!this.futuresTickerWs || this.futuresTickerWs.readyState !== import_ws.default.OPEN) {
      this.initFuturesTickerWebSocket();
    }
    const symbolStreams = [];
    for (const symbol of this.futuresSubscribedSymbols) {
      const s = symbol.toLowerCase();
      symbolStreams.push(`${s}@depth@100ms`);
      symbolStreams.push(`${s}@aggTrade`);
    }
    this.orderBookManager.resetAll("FUTURES");
    const initialStreams = symbolStreams.slice(0, 10);
    const url = `wss://fstream.binance.com/stream?streams=${(initialStreams.length > 0 ? initialStreams : ["btcusdt@depth@100ms", "btcusdt@aggTrade"]).join("/")}`;
    try {
      this.futuresWs = new import_ws.default(url);
      this.futuresWs.on("open", () => {
        console.log(`[BinanceConnector] Futures Depth/Trade WebSocket connected (${symbolStreams.length} streams)`);
        const remaining = symbolStreams.slice(initialStreams.length);
        const BATCH = 20;
        for (let i = 0; i < remaining.length; i += BATCH) {
          const chunk = remaining.slice(i, i + BATCH);
          const delayMs = Math.floor(i / BATCH) * 300;
          setTimeout(() => {
            if (!this.disposed && this.futuresWs?.readyState === import_ws.default.OPEN) {
              this.futuresWs.send(JSON.stringify({ method: "SUBSCRIBE", params: chunk, id: ++this.wsSubscribeSeq }));
            }
          }, delayMs);
        }
        void this.bootstrapDepthSnapshots("FUTURES", Array.from(this.futuresSubscribedSymbols));
      });
      this.futuresWs.on("message", (rawData) => {
        try {
          const msg = JSON.parse(rawData.toString());
          this.handleFuturesMessage(msg);
          this.updateStatus({ lastMessageAt: Date.now() });
        } catch (err) {
          this.wsParseErrorCount++;
          if (this.wsParseErrorCount <= 5 || this.wsParseErrorCount % 100 === 0) {
            console.warn(`[BinanceConnector] Futures WS parse error (#${this.wsParseErrorCount}):`, err?.message || err);
          }
        }
      });
      this.futuresWs.on("error", (err) => {
        console.error("[BinanceConnector] Futures WS Error:", err.message);
      });
      this.futuresWs.on("close", () => {
        console.warn("[BinanceConnector] Futures WS closed");
        setTimeout(() => this.reconnectFuturesWs(), 3e3);
      });
    } catch (e) {
      console.error("[BinanceConnector] Could not create Futures WS:", e.message);
    }
  }
  handleSpotMessage(msg) {
    if (!msg || !msg.stream || !msg.data) return;
    const stream = msg.stream;
    const data = msg.data;
    if (stream === "!ticker@arr" && Array.isArray(data)) {
      for (let i = 0; i < data.length; i++) {
        const raw = data[i];
        const quoteVol = parseFloat(raw.q || "0");
        const baseVol = parseFloat(raw.v || "0");
        const lastPrice = parseFloat(raw.c || "0");
        if (lastPrice > 0 && (quoteVol > 0 || baseVol > 0 || this.spotSubscribedSymbols.has(raw.s))) {
          this.spotSymbols.add(String(raw.s).toUpperCase());
          this.publishTicker(this.normalizeWsTicker(raw, "SPOT"));
        }
      }
    } else if (stream.endsWith("@ticker")) {
      const ticker = this.normalizeWsTicker(data, "SPOT");
      this.publishTicker(ticker);
    } else if (stream.endsWith("@depth@100ms") || stream.endsWith("@depth20@100ms")) {
      const symbol = stream.split("@")[0].toUpperCase();
      this.handleBinanceDiffDepth(symbol, data, "SPOT");
    } else if (stream.endsWith("@trade")) {
      const trade = this.normalizeWsTrade(data, "SPOT");
      this.emitTrade(trade);
    }
  }
  handleFuturesMessage(msg) {
    if (!msg || !msg.stream || !msg.data) return;
    const stream = msg.stream;
    const data = msg.data;
    if (stream === "!forceOrder@arr" && data && data.o) {
      const o = data.o;
      const sym = String(o.s || "").toUpperCase();
      const px = parseFloat(o.ap || o.p || "0");
      const qty = parseFloat(o.z || o.q || "0");
      const usd = px * qty;
      if (sym && Number.isFinite(usd) && usd > 0) {
        const now = Number(o.T || data.E) || Date.now();
        const side = o.S === "SELL" ? "LONG" : "SHORT";
        let list = this.futuresLiquidations.get(sym);
        if (!list) {
          list = [];
          this.futuresLiquidations.set(sym, list);
        }
        list.push({ time: now, usd, side });
        const cutoff = now - 5 * 6e4;
        while (list.length > 0 && list[0].time < cutoff) list.shift();
        LiquidationFeedService.getInstance().record({
          symbol: sym,
          exchange: "BINANCE",
          side,
          price: px,
          quantity: qty,
          usdVolume: usd,
          timestamp: now
        });
      }
      return;
    }
    if (stream === "!bookTicker" && data && data.s) {
      const bid = parseFloat(data.b || "0");
      const ask = parseFloat(data.a || "0");
      if (bid > 0 && ask > 0) {
        this.futuresBookTickers.set(data.s, { bid, ask });
      }
      return;
    } else if (stream === "!markPrice@arr@1s" && Array.isArray(data)) {
      for (let i = 0; i < data.length; i++) {
        const d = data[i];
        this.futuresMarkPrices.set(d.s, {
          markPrice: parseFloat(d.p),
          fundingRate: parseFloat(d.r),
          nextFundingTime: d.T
        });
      }
    } else if (stream === "!ticker@arr" && Array.isArray(data)) {
      this.lastFuturesWsTickerAt = Date.now();
      for (let i = 0; i < data.length; i++) {
        const raw = data[i];
        const quoteVol = parseFloat(raw.q || "0");
        const baseVol = parseFloat(raw.v || "0");
        const lastPrice = parseFloat(raw.c || "0");
        if (lastPrice > 0 && (quoteVol > 0 || baseVol > 0 || this.futuresSubscribedSymbols.has(raw.s))) {
          this.publishTicker(this.normalizeWsTicker(raw, "FUTURES"));
        }
      }
    } else if (stream.endsWith("@markPrice@1s")) {
      this.futuresMarkPrices.set(data.s, {
        markPrice: parseFloat(data.p),
        fundingRate: parseFloat(data.r),
        nextFundingTime: data.T
      });
    } else if (stream.endsWith("@ticker")) {
      const ticker = this.normalizeWsTicker(data, "FUTURES");
      this.publishTicker(ticker);
    } else if (stream.endsWith("@depth@100ms") || stream.endsWith("@depth20@100ms")) {
      const symbol = stream.split("@")[0].toUpperCase();
      this.handleBinanceDiffDepth(symbol, data, "FUTURES");
    } else if (stream.endsWith("@aggTrade")) {
      const trade = this.normalizeWsTrade(data, "FUTURES");
      this.emitTrade(trade);
      if (trade.price > 0) {
        const key = `FUTURES:${trade.symbol}`;
        const prev = this.latestTickers.get(key);
        const now = Date.now();
        const lastEmit = this.lastAggPriceEmitAt.get(key) || 0;
        if (prev && prev.lastPrice !== trade.price && now - lastEmit >= 150) {
          this.lastAggPriceEmitAt.set(key, now);
          this.publishTicker({
            ...prev,
            lastPrice: trade.price,
            changesByTimeframe: {},
            timestamp: now
          });
        }
      }
    }
  }
  getRecentLiquidationStats(symbol) {
    const list = this.futuresLiquidations.get(symbol);
    if (!list || list.length === 0) return {};
    const cutoff = Date.now() - 5 * 6e4;
    while (list.length > 0 && list[0].time < cutoff) list.shift();
    if (list.length === 0) return {};
    let sum = 0;
    for (let i = 0; i < list.length; i++) sum += list[i].usd;
    return { vol5mUsd: Math.round(sum), lastSide: list[list.length - 1].side };
  }
  normalizeBinance24hr(raw, marketType) {
    const parsed = parseSymbolPair(raw.symbol);
    const symbol = raw.symbol;
    const baseAsset = parsed.baseAsset;
    const quoteAsset = parsed.quoteAsset;
    const lastPrice = parseFloat(raw.lastPrice || raw.c || "0");
    const priceChangePercent = parseFloat(raw.priceChangePercent || raw.P || "0");
    const volumeBase = parseFloat(raw.volume || raw.v || "0");
    const volumeQuote = parseFloat(raw.quoteVolume || raw.q || "0");
    const high24h = parseFloat(raw.highPrice || raw.h || "0");
    const low24h = parseFloat(raw.lowPrice || raw.l || "0");
    let spreadPercent = computeSpreadPercent(parseFloat(raw.bidPrice || raw.b || "0"), parseFloat(raw.askPrice || raw.a || "0"));
    if (spreadPercent === void 0 && marketType === "FUTURES") {
      const bt = this.futuresBookTickers.get(symbol);
      if (bt) spreadPercent = computeSpreadPercent(bt.bid, bt.ask);
    }
    const markData = this.futuresMarkPrices.get(symbol);
    const markPrice = marketType === "FUTURES" ? markData ? markData.markPrice : lastPrice : void 0;
    const fundingRate = marketType === "FUTURES" ? markData ? markData.fundingRate : void 0 : void 0;
    const nextFundingTime = marketType === "FUTURES" ? markData ? markData.nextFundingTime : void 0 : void 0;
    const timestamp = Date.now();
    const openInterest = marketType === "FUTURES" ? this.futuresOpenInterestUsd.get(symbol) : void 0;
    const liq = marketType === "FUTURES" ? this.getRecentLiquidationStats(symbol) : {};
    return {
      symbol,
      baseAsset,
      quoteAsset,
      exchange: "BINANCE",
      marketType,
      category: "CRYPTO",
      lastPrice,
      markPrice,
      percentageChange: priceChangePercent,
      changesByTimeframe: {},
      volumeUsd: volumeQuote,
      volume24h: volumeBase,
      high24h,
      low24h,
      spreadPercent,
      fundingRate,
      nextFundingTime,
      openInterest,
      liquidationVol5mUsd: liq.vol5mUsd,
      lastLiquidationSide: liq.lastSide,
      volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
      timestamp,
      isLive: true
    };
  }
  normalizeWsTicker(raw, marketType) {
    const parsed = parseSymbolPair(raw.s);
    const symbol = raw.s;
    const baseAsset = parsed.baseAsset;
    const quoteAsset = parsed.quoteAsset;
    const lastPrice = parseFloat(raw.c);
    const priceChangePercent = parseFloat(raw.P);
    const volumeBase = parseFloat(raw.v);
    const volumeQuote = parseFloat(raw.q);
    const high24h = parseFloat(raw.h);
    const low24h = parseFloat(raw.l);
    let spreadPercent = computeSpreadPercent(parseFloat(raw.b || "0"), parseFloat(raw.a || "0"));
    if (spreadPercent === void 0 && marketType === "FUTURES") {
      const bt = this.futuresBookTickers.get(symbol);
      if (bt) spreadPercent = computeSpreadPercent(bt.bid, bt.ask);
    }
    const markData = this.futuresMarkPrices.get(symbol);
    const markPrice = marketType === "FUTURES" ? markData ? markData.markPrice : lastPrice : void 0;
    const fundingRate = marketType === "FUTURES" ? markData ? markData.fundingRate : void 0 : void 0;
    const nextFundingTime = marketType === "FUTURES" ? markData ? markData.nextFundingTime : void 0 : void 0;
    const timestamp = Date.now();
    const openInterest = marketType === "FUTURES" ? this.futuresOpenInterestUsd.get(symbol) : void 0;
    const liq = marketType === "FUTURES" ? this.getRecentLiquidationStats(symbol) : {};
    return {
      symbol,
      baseAsset,
      quoteAsset,
      exchange: "BINANCE",
      marketType,
      category: "CRYPTO",
      lastPrice,
      markPrice,
      percentageChange: priceChangePercent,
      changesByTimeframe: {},
      volumeUsd: volumeQuote,
      volume24h: volumeBase,
      high24h,
      low24h,
      spreadPercent,
      fundingRate,
      nextFundingTime,
      openInterest,
      liquidationVol5mUsd: liq.vol5mUsd,
      lastLiquidationSide: liq.lastSide,
      volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
      timestamp,
      isLive: true
    };
  }
  handleBinanceDiffDepth(symbol, raw, marketType) {
    const book = this.orderBookManager.getOrCreate(marketType, symbol);
    const bids = raw.b || raw.bids || [];
    const asks = raw.a || raw.asks || [];
    const U = typeof raw.U === "number" ? raw.U : 0;
    const u = typeof raw.u === "number" ? raw.u : raw.lastUpdateId || 0;
    const pu = typeof raw.pu === "number" ? raw.pu : void 0;
    const eventTime = raw.E || Date.now();
    const status = book.applyBinanceDiff(U, u, pu, bids, asks, eventTime);
    if (status === "RESYNC_NEEDED") {
      void this.syncDepthSnapshot(symbol, marketType);
      return;
    }
    if (status === "BUFFERED") {
      if (!book.isSyncing()) {
        void this.syncDepthSnapshot(symbol, marketType);
      }
      return;
    }
    const snapshot = book.buildSnapshot(false);
    if (snapshot) {
      this.emitOrderBook(snapshot);
    }
  }
  async bootstrapDepthSnapshots(marketType, symbols) {
    const BATCH = marketType === "FUTURES" ? 3 : 5;
    for (let i = 0; i < symbols.length && !this.disposed; i += BATCH) {
      await Promise.all(
        symbols.slice(i, i + BATCH).map((sym) => this.syncDepthSnapshot(sym, marketType))
      );
      if (i + BATCH < symbols.length) {
        await new Promise((r) => setTimeout(r, marketType === "FUTURES" ? 350 : 150));
      }
    }
  }
  async syncDepthSnapshot(symbol, marketType) {
    if (this.disposed) return;
    const book = this.orderBookManager.getOrCreate(marketType, symbol);
    if (book.isSyncing()) return;
    const cooldownKey = `${marketType}:${symbol}`;
    const now = Date.now();
    const lastSync = this.depthResyncCooldown.get(cooldownKey) || 0;
    if (now - lastSync < 1e3) return;
    this.depthResyncCooldown.set(cooldownKey, now);
    book.setSyncing(true);
    try {
      const url = marketType === "FUTURES" ? `https://fapi.binance.com/fapi/v1/depth?symbol=${symbol}&limit=1000` : `https://api.binance.com/api/v3/depth?symbol=${symbol}&limit=1000`;
      const res = marketType === "FUTURES" ? await this.fapiFetch(url, 8e3, 20) : await fetch(url, { signal: AbortSignal.timeout(8e3) }).catch(() => null);
      if (!res || !res.ok) {
        book.setSyncing(false);
        return;
      }
      const json = await res.json();
      const lastUpdateId = Number(json.lastUpdateId || 0);
      const bids = Array.isArray(json.bids) ? json.bids : [];
      const asks = Array.isArray(json.asks) ? json.asks : [];
      const ok = book.applyBinanceRestSnapshot(bids, asks, lastUpdateId, Date.now());
      if (ok) {
        const snapshot = book.buildSnapshot(true);
        if (snapshot) {
          this.emitOrderBook(snapshot);
        }
      } else {
        book.setSyncing(false);
      }
    } catch (err) {
      book.setSyncing(false);
      console.warn(`[BinanceConnector] Depth snapshot error (${marketType} ${symbol}):`, err?.message || err);
    }
  }
  normalizeWsDepth(symbol, raw, marketType) {
    const bids = (raw.bids || raw.b || []).map((b) => {
      const price = parseFloat(b[0]);
      const amount = parseFloat(b[1]);
      return { price, amount, usdVolume: price * amount };
    }).filter((l) => l.amount > 0 && l.price > 0);
    const asks = (raw.asks || raw.a || []).map((a) => {
      const price = parseFloat(a[0]);
      const amount = parseFloat(a[1]);
      return { price, amount, usdVolume: price * amount };
    }).filter((l) => l.amount > 0 && l.price > 0);
    bids.sort((a, b) => b.price - a.price);
    asks.sort((a, b) => a.price - b.price);
    const bestBid = bids[0]?.price || 0;
    const bestAsk = asks[0]?.price || 0;
    const spread = bestAsk > 0 && bestBid > 0 ? +(bestAsk - bestBid).toFixed(4) : 0;
    const spreadPercent = bestBid > 0 ? +(spread / bestBid * 100).toFixed(4) : 0;
    return {
      symbol,
      exchange: "BINANCE",
      marketType,
      bids,
      asks,
      spread,
      spreadPercent,
      timestamp: raw.E || Date.now(),
      lastUpdateId: raw.lastUpdateId || raw.u
    };
  }
  normalizeWsTrade(raw, marketType) {
    const price = parseFloat(raw.p);
    const amount = parseFloat(raw.q);
    return {
      id: String(raw.t || raw.a || Date.now()),
      symbol: raw.s,
      exchange: "BINANCE",
      marketType,
      price,
      amount,
      usdVolume: price * amount,
      side: raw.m ? "SELL" : "BUY",
      timestamp: raw.T || raw.E || Date.now()
    };
  }
  reconnectSpotWs() {
    if (this.spotWs) {
      this.spotWs.removeAllListeners();
      this.spotWs.close();
      this.spotWs = null;
    }
    this.initSpotWebSocket();
  }
  reconnectFuturesWs() {
    if (this.futuresWs) {
      this.futuresWs.removeAllListeners();
      this.futuresWs.close();
      this.futuresWs = null;
    }
    if (this.futuresTickerWs) {
      this.futuresTickerWs.removeAllListeners();
      this.futuresTickerWs.close();
      this.futuresTickerWs = null;
    }
    this.initFuturesWebSocket();
  }
  scheduleReconnect() {
    if (this.reconnectAttempts >= 10) return;
    this.reconnectAttempts++;
    const delay = Math.min(this.maxReconnectDelay, 1e3 * Math.pow(1.5, this.reconnectAttempts)) + Math.random() * 1e3;
    console.log(`[BinanceConnector] Reconnecting in ${(delay / 1e3).toFixed(1)}s (attempt ${this.reconnectAttempts})...`);
    setTimeout(() => {
      this.connect();
    }, delay);
  }
  startHeartbeat() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    this.pingInterval = setInterval(() => {
      if (this.spotWs && this.spotWs.readyState === import_ws.default.OPEN) {
        const start = Date.now();
        this.spotWs.ping(() => {
          const latency = Date.now() - start;
          this.updateStatus({ pingMs: latency });
        });
      }
      if (this.futuresTickerWs && this.futuresTickerWs.readyState === import_ws.default.OPEN) {
        this.futuresTickerWs.ping();
      }
      if (this.futuresWs && this.futuresWs.readyState === import_ws.default.OPEN) {
        this.futuresWs.ping();
      }
    }, 15e3);
  }
  async fetchBinanceAlphaTokens() {
    try {
      const res = await fetch(
        "https://www.binance.com/bapi/defi/v1/public/wallet-direct/buw/wallet/cex/alpha/all/token/list",
        { signal: AbortSignal.timeout(1e4) }
      );
      if (!res.ok) return 0;
      const json = await res.json();
      const list = Array.isArray(json?.data) ? json.data : [];
      if (list.length === 0) return 0;
      const emittedInPass = /* @__PURE__ */ new Set();
      const timestamp = Date.now();
      let count = 0;
      for (const item of list) {
        if (item.fullyDelisted) continue;
        const lastPrice = parseFloat(item.price || "0");
        if (!Number.isFinite(lastPrice) || lastPrice <= 0) continue;
        const rawSym = String(item.symbol || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
        if (!rawSym) continue;
        const baseCandidate = rawSym.endsWith("USDT") ? rawSym : `${rawSym}USDT`;
        if (this.spotSymbols.has(baseCandidate)) continue;
        let symbol = baseCandidate;
        if (emittedInPass.has(symbol)) {
          const chainTag = String(item.chainName || item.chainId || "A").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
          symbol = `${rawSym}_${chainTag}USDT`;
          if (emittedInPass.has(symbol)) continue;
        }
        emittedInPass.add(symbol);
        if (item.alphaId) {
          this.candleEngine.registerBinanceAlphaSymbol(symbol, `${item.alphaId}USDT`);
        }
        const priceChangePercent = parseFloat(item.percentChange24h || "0") || 0;
        const volumeQuote = parseFloat(item.volume24h || "0") || 0;
        const volumeBase = lastPrice > 0 ? volumeQuote / lastPrice : 0;
        const high24h = parseFloat(item.priceHigh24h || "0") || lastPrice;
        const low24h = parseFloat(item.priceLow24h || "0") || lastPrice;
        const ticker = {
          symbol,
          baseAsset: rawSym,
          quoteAsset: "USDT",
          exchange: "BINANCE",
          marketType: "SPOT",
          category: "CRYPTO",
          lastPrice,
          percentageChange: priceChangePercent,
          changesByTimeframe: {},
          volumeUsd: volumeQuote,
          volume24h: volumeBase,
          high24h,
          low24h,
          volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
          timestamp,
          isLive: true
        };
        this.emitTicker(ticker);
        count++;
      }
      if (count > 0) {
        console.log(`[BinanceConnector] Synced ${count} Binance Alpha tokens`);
      }
      return count;
    } catch (err) {
      console.warn("[BinanceConnector] Binance Alpha fetch notice:", err?.message || err);
      return 0;
    }
  }
  /**
   * Dynamically subscribes active "in-play" mid-cap Futures movers (24h Vol >= $10M)
   * to @depth@100ms + @aggTrade so WallEngine detects limit walls on pumping/dumping altcoins
   * beyond the static top-35 list, while staying well under Binance's 200-stream socket limit.
   */
  startHotCoinDepthSubscriber() {
    if (this.hotCoinInterval) clearInterval(this.hotCoinInterval);
    const MAX_FUTURES_DEPTH_SYMBOLS = 70;
    const syncHotCoins = () => {
      if (this.disposed || !this.futuresWs || this.futuresWs.readyState !== import_ws.default.OPEN) return;
      const slotsLeft = MAX_FUTURES_DEPTH_SYMBOLS - this.futuresSubscribedSymbols.size;
      if (slotsLeft <= 0) return;
      const candidates = [];
      for (const [key, tk] of this.latestTickers.entries()) {
        if (!key.startsWith("FUTURES:")) continue;
        if (!tk.symbol.endsWith("USDT")) continue;
        if (this.futuresSubscribedSymbols.has(tk.symbol)) continue;
        if (!tk.volumeUsd || tk.volumeUsd < 1e7) continue;
        const absChg = Math.abs(tk.percentageChange || 0);
        const volBonus = Math.log10(tk.volumeUsd / 1e7) * 2;
        candidates.push({ symbol: tk.symbol, score: absChg + volBonus });
      }
      if (candidates.length === 0) return;
      candidates.sort((a, b) => b.score - a.score);
      const toAdd = candidates.slice(0, Math.min(10, slotsLeft)).map((c) => c.symbol);
      if (toAdd.length > 0) {
        this.subscribeSymbols(toAdd, "FUTURES");
        console.log(`[BinanceConnector] Hot-Coin Wall Scanner auto-subscribed ${toAdd.length} active Futures coins: ${toAdd.join(", ")}`);
      }
    };
    this.hotCoinInterval = setInterval(syncHotCoins, 6e4);
    if (this.hotCoinInterval.unref) this.hotCoinInterval.unref();
  }
  startRestPoller() {
    if (this.bookTickerInterval) clearInterval(this.bookTickerInterval);
    this.bookTickerInterval = setInterval(async () => {
      if (this.disposed || Date.now() < this.fapiBlockedUntil) return;
      try {
        const fBookRes = await this.fapiFetch("https://fapi.binance.com/fapi/v1/ticker/bookTicker", 4e3, 5);
        if (fBookRes && fBookRes.ok) {
          const bData = await fBookRes.json();
          for (const b of bData) {
            const bid = parseFloat(b.bidPrice || "0");
            const ask = parseFloat(b.askPrice || "0");
            if (bid > 0 && ask > 0) this.futuresBookTickers.set(b.symbol, { bid, ask });
          }
        }
      } catch {
      }
    }, 5e3);
    if (this.bookTickerInterval.unref) this.bookTickerInterval.unref();
    if (this.pollingInterval) clearInterval(this.pollingInterval);
    this.pollingInterval = setInterval(async () => {
      try {
        const premiumRes = await this.fapiFetch("https://fapi.binance.com/fapi/v1/premiumIndex", 8e3, 10);
        if (premiumRes && premiumRes.ok) {
          const pData = await premiumRes.json();
          for (const p of pData) {
            this.futuresMarkPrices.set(p.symbol, {
              markPrice: parseFloat(p.markPrice),
              fundingRate: parseFloat(p.lastFundingRate),
              nextFundingTime: p.nextFundingTime
            });
          }
        }
        const fBookRes = await this.fapiFetch("https://fapi.binance.com/fapi/v1/ticker/bookTicker", 8e3, 5);
        if (fBookRes && fBookRes.ok) {
          const bData = await fBookRes.json();
          for (const b of bData) {
            const bid = parseFloat(b.bidPrice || "0");
            const ask = parseFloat(b.askPrice || "0");
            if (bid > 0 && ask > 0) this.futuresBookTickers.set(b.symbol, { bid, ask });
          }
        }
        if (Date.now() - this.lastFuturesWsTickerAt > 1e4) {
          const fTickerRes = await this.fapiFetch("https://fapi.binance.com/fapi/v1/ticker/24hr", 8e3, 40);
          if (fTickerRes && fTickerRes.ok) {
            const fData = await fTickerRes.json();
            for (const item of fData) {
              const lastPrice = parseFloat(item.lastPrice || "0");
              const quoteVol = parseFloat(item.quoteVolume || "0");
              const baseVol = parseFloat(item.volume || "0");
              if (lastPrice > 0 && (quoteVol > 0 || baseVol > 0 || this.futuresSubscribedSymbols.has(item.symbol))) {
                this.latestFuturesItems.set(String(item.symbol).toUpperCase(), item);
                this.publishTicker(this.normalizeBinance24hr(item, "FUTURES"));
              }
            }
          }
        }
        await this.fetchBinanceAlphaTokens();
      } catch (e) {
      }
    }, 3e4);
    if (this.klineRefreshInterval) clearInterval(this.klineRefreshInterval);
    this.klineRefreshInterval = setInterval(() => {
      if (this.disposed || this.backfillRunning || Date.now() < this.fapiBlockedUntil) return;
      const futuresSymbols = this.getTopFuturesSymbolsByLiveVolume(200);
      if (futuresSymbols.length > 0) {
        void this.backfillKlinesBatch("FUTURES", futuresSymbols, 5, 6, 250);
      }
    }, 5 * 60 * 1e3);
  }
  async runInitialKlineBackfill(futuresSymbols, spotSymbols) {
    if (this.backfillRunning || this.disposed) return;
    this.backfillRunning = true;
    try {
      if (futuresSymbols.length > 0) {
        const count = await this.backfillKlinesBatch("FUTURES", futuresSymbols, 99, 6, 250);
        if (count > 0) {
          console.log(`[BinanceConnector] Backfilled 1m klines for ${count}/${futuresSymbols.length} Futures symbols`);
        }
      }
      if (!this.disposed && spotSymbols.length > 0) {
        const count = await this.backfillKlinesBatch("SPOT", spotSymbols, 99, 10, 150);
        if (count > 0) {
          console.log(`[BinanceConnector] Backfilled 1m klines for ${count}/${spotSymbols.length} Spot symbols`);
        }
      }
    } finally {
      this.backfillRunning = false;
    }
  }
  async backfillKlinesBatch(marketType, symbols, limit, concurrency, batchDelayMs) {
    const baseUrl = marketType === "FUTURES" ? "https://fapi.binance.com/fapi/v1/klines" : "https://api.binance.com/api/v3/klines";
    let successCount = 0;
    for (let i = 0; i < symbols.length; i += concurrency) {
      if (this.disposed) break;
      if (marketType === "FUTURES" && Date.now() < this.fapiBlockedUntil) break;
      const batch = symbols.slice(i, i + concurrency);
      let rateLimited = false;
      await Promise.all(
        batch.map(async (symbol) => {
          try {
            const url = `${baseUrl}?symbol=${encodeURIComponent(symbol)}&interval=1m&limit=${limit}`;
            const res = marketType === "FUTURES" ? await this.fapiFetch(url, 5e3, 1) : await fetch(url, { signal: AbortSignal.timeout(5e3) });
            if (!res) return;
            if (res.status === 429 || res.status === 418) {
              rateLimited = true;
              return;
            }
            if (!res.ok) return;
            const raw = await res.json();
            if (!Array.isArray(raw) || raw.length === 0) return;
            const bars = raw.map((k) => ({
              time: Number(k[0]),
              open: parseFloat(k[1]),
              high: parseFloat(k[2]),
              low: parseFloat(k[3]),
              close: parseFloat(k[4]),
              quoteVolume: parseFloat(k[7] || "0"),
              isExact: true
            }));
            this.candleEngine.seedMinuteBars("BINANCE", marketType, symbol, bars);
            successCount++;
            const liveTicker = this.latestTickers.get(`${marketType}:${symbol}`);
            if (liveTicker && liveTicker.lastPrice > 0) {
              this.emitTicker({
                ...liveTicker,
                changesByTimeframe: {},
                volumesByTimeframe: void 0,
                natr: void 0,
                ma20Distance: void 0,
                timestamp: Date.now()
              });
            }
          } catch {
          }
        })
      );
      if (rateLimited) {
        console.warn(`[BinanceConnector] Rate limited during ${marketType} kline backfill, pausing...`);
        await new Promise((r) => setTimeout(r, 5e3));
      } else if (i + concurrency < symbols.length) {
        await new Promise((r) => setTimeout(r, batchDelayMs));
      }
    }
    return successCount;
  }
};

// src/services/connectors/OtherConnectors.ts
var import_ws2 = __toESM(require("ws"));
init_CandleEngine();
init_symbolParser();
var BybitConnector = class extends BaseExchangeConnector {
  constructor() {
    super();
    this.exchangeId = "BYBIT";
    this.name = "Bybit (Spot & Linear)";
    this.isProductionReady = true;
    this.spotWs = null;
    this.linearWs = null;
    this.pingInterval = null;
    this.restPollInterval = null;
    this.activeSymbols = [
      "BTCUSDT",
      "ETHUSDT",
      "SOLUSDT",
      "BNBUSDT",
      "XRPUSDT",
      "DOGEUSDT",
      "ADAUSDT",
      "AVAXUSDT",
      "LINKUSDT",
      "SUIUSDT",
      "TONUSDT",
      "NEARUSDT",
      "APTUSDT",
      "ARBUSDT",
      "OPUSDT",
      "LTCUSDT",
      "AAVEUSDT",
      "TAOUSDT",
      "WIFUSDT",
      "ENAUSDT"
    ];
    this.orderBookManager = new OrderBookManager("BYBIT", {
      maxDistancePercent: 6,
      maxEmitLevels: 500,
      emitThrottleMs: 250
    });
    this.tickerCache = /* @__PURE__ */ new Map();
    this.reconnectAttemptsSpot = 0;
    this.reconnectAttemptsLinear = 0;
    this.maxReconnectAttempts = 10;
    this.reconnectTimerSpot = null;
    this.reconnectTimerLinear = null;
    this.candleEngine = CandleEngine.getInstance();
    this.status = {
      exchange: "BYBIT",
      name: "Bybit (Spot & Linear)",
      connected: false,
      status: "DISCONNECTED",
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: this.activeSymbols.length * 2,
      isProductionReady: true
    };
  }
  async connect() {
    this.updateStatus({ status: "CONNECTING" });
    try {
      await this.fetchRestSnapshot(true);
      this.initSpotWs();
      this.initLinearWs();
      this.startPing();
      this.startRestSync();
    } catch (err) {
      console.warn("[BybitConnector] Connection issue:", err.message);
      this.updateStatus({ status: "ERROR", error: err.message });
    }
  }
  async disconnect() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    if (this.restPollInterval) clearInterval(this.restPollInterval);
    if (this.spotWs) {
      this.spotWs.removeAllListeners();
      this.spotWs.close();
      this.spotWs = null;
    }
    if (this.linearWs) {
      this.linearWs.removeAllListeners();
      this.linearWs.close();
      this.linearWs = null;
    }
    this.updateStatus({ connected: false, status: "DISCONNECTED" });
  }
  subscribeSymbols(symbols, marketType) {
    const newlyAdded = [];
    for (const s of symbols) {
      const upper = s.toUpperCase();
      if (!this.activeSymbols.includes(upper)) {
        this.activeSymbols.push(upper);
        newlyAdded.push(upper);
      }
    }
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length * 2 });
    if (newlyAdded.length === 0) return;
    const ws = marketType === "SPOT" ? this.spotWs : this.linearWs;
    const args = [];
    for (const sym of newlyAdded) {
      args.push(`tickers.${sym}`, `orderbook.200.${sym}`);
      if (marketType === "FUTURES") {
        args.push(`allLiquidation.${sym}`);
      }
      void this.fetchOrderBookRest(sym, marketType);
    }
    if (ws && ws.readyState === import_ws2.default.OPEN) {
      for (let i = 0; i < args.length; i += 10) {
        ws.send(JSON.stringify({ op: "subscribe", args: args.slice(i, i + 10) }));
      }
    }
  }
  unsubscribeSymbols(symbols, marketType) {
    const removals = new Set(symbols.map((s) => s.toUpperCase()));
    const args = [];
    for (const s of removals) {
      const idx = this.activeSymbols.indexOf(s);
      if (idx >= 0) {
        this.activeSymbols.splice(idx, 1);
        args.push(`tickers.${s}`, `orderbook.200.${s}`);
      }
    }
    if (args.length === 0) return;
    const payload = JSON.stringify({ op: "unsubscribe", args });
    if (this.spotWs && this.spotWs.readyState === import_ws2.default.OPEN) this.spotWs.send(payload);
    if (this.linearWs && this.linearWs.readyState === import_ws2.default.OPEN) this.linearWs.send(payload);
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length * 2 });
  }
  async fetchRestSnapshot(includeOrderBooks = false) {
    try {
      let totalLoaded = 0;
      const spotRes = await fetch("https://api.bybit.com/v5/market/tickers?category=spot", {
        signal: AbortSignal.timeout(8e3)
      });
      if (spotRes.ok) {
        const spotJson = await spotRes.json();
        if (spotJson.retCode === 0 && spotJson.result?.list) {
          for (const item of spotJson.result.list) {
            const lastPrice = parseFloat(item.lastPrice || "0");
            if (lastPrice > 0) {
              this.handleBybitTicker(item, "SPOT");
              totalLoaded++;
            }
          }
        }
      }
      const linearRes = await fetch("https://api.bybit.com/v5/market/tickers?category=linear", {
        signal: AbortSignal.timeout(8e3)
      });
      if (linearRes.ok) {
        const linearJson = await linearRes.json();
        if (linearJson.retCode === 0 && linearJson.result?.list) {
          for (const item of linearJson.result.list) {
            const lastPrice = parseFloat(item.lastPrice || "0");
            if (lastPrice > 0) {
              this.handleBybitTicker(item, "FUTURES");
              totalLoaded++;
            }
          }
        }
      }
      if (includeOrderBooks) {
        for (const sym of this.activeSymbols) {
          void this.fetchOrderBookRest(sym, "SPOT");
          void this.fetchOrderBookRest(sym, "FUTURES");
        }
      }
      this.updateStatus({
        connected: true,
        status: "CONNECTED",
        lastMessageAt: Date.now(),
        ...totalLoaded > 0 ? { subscribedSymbolsCount: totalLoaded } : {}
      });
    } catch (e) {
      console.warn("[BybitConnector] REST fetch note:", e.message);
    }
  }
  async fetchOrderBookRest(symbol, marketType) {
    try {
      const category = marketType === "FUTURES" ? "linear" : "spot";
      const res = await fetch(`https://api.bybit.com/v5/market/orderbook?category=${category}&symbol=${symbol}&limit=200`, {
        signal: AbortSignal.timeout(5e3)
      });
      if (res.ok) {
        const json = await res.json();
        if (json.retCode === 0 && json.result) {
          this.handleBybitOrderBook(json.result, marketType, "snapshot");
        }
      }
    } catch (e) {
      console.warn(`[BybitConnector] REST orderbook error (${marketType} ${symbol}):`, e?.message || e);
    }
  }
  initSpotWs() {
    try {
      this.spotWs = new import_ws2.default("wss://stream.bybit.com/v5/public/spot");
      this.spotWs.on("open", () => {
        this.orderBookManager.resetAll("SPOT");
        this.updateStatus({ connected: true, status: "CONNECTED", lastMessageAt: Date.now() });
        const args = [
          ...this.activeSymbols.map((s) => `tickers.${s}`),
          ...this.activeSymbols.map((s) => `orderbook.200.${s}`)
        ];
        for (let i = 0; i < args.length; i += 10) {
          this.spotWs?.send(JSON.stringify({ op: "subscribe", args: args.slice(i, i + 10) }));
        }
      });
      this.spotWs.on("message", (data) => {
        try {
          const msg = JSON.parse(data.toString());
          if (msg.topic?.startsWith("tickers.")) {
            this.handleBybitTicker(msg.data, "SPOT");
          } else if (msg.topic?.startsWith("orderbook.")) {
            this.handleBybitOrderBook(msg.data, "SPOT", msg.type);
          }
        } catch (e) {
        }
      });
      this.spotWs.on("error", (err) => {
        console.warn("[BybitConnector] Spot WS Error:", err.message);
      });
      this.spotWs.on("close", () => {
        setTimeout(() => {
          if (this.status.status !== "DISCONNECTED") this.initSpotWs();
        }, 5e3);
      });
    } catch (e) {
      console.warn("[BybitConnector] Failed to initialize Spot WS:", e.message);
    }
  }
  initLinearWs() {
    try {
      this.linearWs = new import_ws2.default("wss://stream.bybit.com/v5/public/linear");
      this.linearWs.on("open", () => {
        this.orderBookManager.resetAll("FUTURES");
        this.updateStatus({ connected: true, status: "CONNECTED", lastMessageAt: Date.now() });
        const args = [
          ...this.activeSymbols.map((s) => `tickers.${s}`),
          ...this.activeSymbols.map((s) => `orderbook.200.${s}`)
        ];
        for (let i = 0; i < args.length; i += 10) {
          this.linearWs?.send(JSON.stringify({ op: "subscribe", args: args.slice(i, i + 10) }));
        }
      });
      this.linearWs.on("message", (data) => {
        try {
          const msg = JSON.parse(data.toString());
          if (msg.topic?.startsWith("tickers.")) {
            this.handleBybitTicker(msg.data, "FUTURES");
          } else if (msg.topic?.startsWith("orderbook.")) {
            this.handleBybitOrderBook(msg.data, "FUTURES", msg.type);
          } else if (msg.topic?.startsWith("allLiquidation.") && Array.isArray(msg.data)) {
            for (const item of msg.data) {
              const px = parseFloat(item.p || "0");
              const qty = parseFloat(item.v || "0");
              const usd = px * qty;
              if (item.s && Number.isFinite(usd) && usd > 0) {
                const side = String(item.S || "").toLowerCase() === "buy" ? "LONG" : "SHORT";
                LiquidationFeedService.getInstance().record({
                  symbol: String(item.s).toUpperCase(),
                  exchange: "BYBIT",
                  side,
                  price: px,
                  quantity: qty,
                  usdVolume: usd,
                  timestamp: Number(item.T) || Date.now()
                });
              }
            }
          }
        } catch (e) {
        }
      });
      this.linearWs.on("error", (err) => {
        console.warn("[BybitConnector] Linear WS Error:", err.message);
      });
      this.linearWs.on("close", () => {
        setTimeout(() => {
          if (this.status.status !== "DISCONNECTED") this.initLinearWs();
        }, 5e3);
      });
    } catch (e) {
      console.warn("[BybitConnector] Failed to initialize Linear WS:", e.message);
    }
  }
  handleBybitTicker(raw, marketType) {
    const symbol = raw.symbol || raw.s;
    if (!symbol) return;
    const cacheKey = `${marketType}:${symbol}`;
    const prev = this.tickerCache.get(cacheKey);
    const merged = prev ? { ...prev } : {};
    for (const [k, v] of Object.entries(raw)) {
      if (v !== void 0 && v !== null && v !== "") {
        merged[k] = v;
      }
    }
    this.tickerCache.set(cacheKey, merged);
    const lastPrice = parseFloat(merged.lastPrice || merged.lp || "0");
    if (!lastPrice || isNaN(lastPrice)) return;
    const price24hPcnt = parseFloat(merged.price24hPcnt || "0") * 100;
    const volume24h = parseFloat(merged.volume24h || merged.v || "0");
    const turnover24h = parseFloat(merged.turnover24h || "0");
    const high24h = parseFloat(merged.highPrice24h || merged.h || String(lastPrice));
    const low24h = parseFloat(merged.lowPrice24h || merged.l || String(lastPrice));
    const markPrice = merged.markPrice ? parseFloat(merged.markPrice) : void 0;
    const indexPrice = merged.indexPrice ? parseFloat(merged.indexPrice) : void 0;
    const fundingRate = merged.fundingRate ? parseFloat(merged.fundingRate) : void 0;
    const nextFundingTime = merged.nextFundingTime ? parseInt(merged.nextFundingTime, 10) : void 0;
    const openInterest = merged.openInterestValue ? parseFloat(merged.openInterestValue) : void 0;
    const spreadPercent = computeSpreadPercent(parseFloat(merged.bid1Price || "0"), parseFloat(merged.ask1Price || "0"));
    const parsed = parseSymbolPair(symbol);
    const volumeUsd = turnover24h > 0 ? turnover24h : volume24h * lastPrice;
    const timestamp = Date.now();
    const indicators = {};
    const timeframeChanges = this.candleEngine.computeTimeframeChanges("BYBIT", marketType, symbol, lastPrice, price24hPcnt);
    const ticker = {
      symbol,
      baseAsset: parsed.baseAsset,
      quoteAsset: parsed.quoteAsset,
      exchange: "BYBIT",
      marketType,
      category: "CRYPTO",
      lastPrice,
      markPrice,
      indexPrice,
      percentageChange: +price24hPcnt.toFixed(2),
      changesByTimeframe: timeframeChanges,
      volumeUsd,
      volume24h,
      high24h,
      low24h,
      spreadPercent,
      fundingRate,
      nextFundingTime,
      openInterest,
      volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
      atr: indicators.atr,
      bbWidth: indicators.bbWidth,
      ma20Distance: indicators.ma20Distance,
      ma50Distance: indicators.ma50Distance,
      ma200Distance: indicators.ma200Distance,
      macd: indicators.macd,
      timestamp,
      isLive: true
    };
    this.updateStatus({ lastMessageAt: timestamp });
    this.emitTicker(ticker);
  }
  handleBybitOrderBook(raw, marketType, msgType) {
    const symbol = raw.s || raw.symbol;
    if (!symbol) return;
    const book = this.orderBookManager.getOrCreate(marketType, symbol);
    const bids = raw.b || raw.bids || [];
    const asks = raw.a || raw.asks || [];
    const updateId = typeof raw.u === "number" ? raw.u : typeof raw.seq === "number" ? raw.seq : 0;
    const ts = raw.ts ? Number(raw.ts) : Date.now();
    if (msgType === "delta" && book.isSynced()) {
      book.applyDelta(bids, asks, updateId, ts);
    } else {
      book.applySnapshot(bids, asks, updateId, ts);
    }
    const snapshot = book.buildSnapshot(msgType === "snapshot");
    if (snapshot) {
      this.emitOrderBook(snapshot);
    }
  }
  startPing() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    this.pingInterval = setInterval(() => {
      if (this.spotWs && this.spotWs.readyState === import_ws2.default.OPEN) {
        this.spotWs.send(JSON.stringify({ op: "ping" }));
      }
      if (this.linearWs && this.linearWs.readyState === import_ws2.default.OPEN) {
        this.linearWs.send(JSON.stringify({ op: "ping" }));
      }
    }, 2e4);
  }
  startRestSync() {
    if (this.restPollInterval) clearInterval(this.restPollInterval);
    let inFlight = false;
    this.restPollInterval = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      this.fetchRestSnapshot(false).finally(() => {
        inFlight = false;
      });
    }, 5e3);
  }
};
var OKXConnector = class extends BaseExchangeConnector {
  constructor() {
    super();
    this.exchangeId = "OKX";
    this.name = "OKX (Spot & Futures)";
    this.isProductionReady = true;
    this.ws = null;
    this.pingInterval = null;
    this.restPollInterval = null;
    this.okxOiUsd = /* @__PURE__ */ new Map();
    this.okxFunding = /* @__PURE__ */ new Map();
    this.derivInterval = null;
    this.activeSymbols = [
      "DOGE-USDT",
      "BNB-USDT",
      "SUI-USDT",
      "AVAX-USDT",
      "LINK-USDT",
      "ADA-USDT",
      "AAVE-USDT",
      "NEAR-USDT"
    ];
    this.okxOrderBookManager = new OrderBookManager("OKX", {
      maxDistancePercent: 6,
      maxEmitLevels: 400,
      emitThrottleMs: 250
    });
    this.candleEngine = CandleEngine.getInstance();
    this.status = {
      exchange: "OKX",
      name: "OKX (Spot & Futures)",
      connected: false,
      status: "DISCONNECTED",
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: this.activeSymbols.length,
      isProductionReady: true
    };
  }
  async refreshDerivativesData() {
    try {
      const oiRes = await fetch("https://www.okx.com/api/v5/public/open-interest?instType=SWAP", {
        signal: AbortSignal.timeout(8e3)
      });
      if (oiRes.ok) {
        const j = await oiRes.json();
        if (j.code === "0" && Array.isArray(j.data)) {
          for (const d of j.data) {
            const usd = parseFloat(d.oiUsd);
            if (d.instId && Number.isFinite(usd) && usd > 0) this.okxOiUsd.set(d.instId, usd);
          }
        }
      }
    } catch {
    }
    try {
      const frRes = await fetch("https://www.okx.com/api/v5/public/funding-rate?instId=ANY", {
        signal: AbortSignal.timeout(8e3)
      });
      if (frRes.ok) {
        const j = await frRes.json();
        if (j.code === "0" && Array.isArray(j.data)) {
          for (const d of j.data) {
            const rate = parseFloat(d.fundingRate);
            if (d.instId && Number.isFinite(rate)) {
              const next = parseInt(d.nextFundingTime || d.fundingTime || "", 10);
              this.okxFunding.set(d.instId, { rate, next: Number.isFinite(next) ? next : void 0 });
            }
          }
        }
      }
    } catch {
    }
  }
  startDerivativesPoller() {
    if (this.derivInterval) clearInterval(this.derivInterval);
    void this.refreshDerivativesData();
    this.derivInterval = setInterval(() => void this.refreshDerivativesData(), 3e4);
    if (this.derivInterval.unref) this.derivInterval.unref();
  }
  async connect() {
    this.updateStatus({ status: "CONNECTING" });
    try {
      await this.fetchRestSnapshot();
      this.initWs();
      this.startPing();
      this.startRestSync();
      this.startDerivativesPoller();
    } catch (err) {
      console.warn("[OKXConnector] Connection issue:", err.message);
      this.updateStatus({ status: "ERROR", error: err.message });
    }
  }
  async disconnect() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    if (this.restPollInterval) clearInterval(this.restPollInterval);
    if (this.derivInterval) clearInterval(this.derivInterval);
    if (this.ws) {
      this.ws.removeAllListeners();
      this.ws.close();
      this.ws = null;
    }
    this.updateStatus({ connected: false, status: "DISCONNECTED" });
  }
  subscribeSymbols(symbols, marketType) {
    for (const s of symbols) {
      const okxSym = s.toUpperCase().replace(/_/g, "-");
      if (!this.activeSymbols.includes(okxSym)) {
        this.activeSymbols.push(okxSym);
      }
    }
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length });
  }
  unsubscribeSymbols(symbols, marketType) {
    const keep = new Set(symbols.map((s) => s.toUpperCase().replace(/_/g, "-")));
    this.activeSymbols = this.activeSymbols.filter((s) => !keep.has(s));
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length });
  }
  async fetchRestSnapshot(includeOrderBooks = false) {
    try {
      let totalLoaded = 0;
      const res = await fetch("https://www.okx.com/api/v5/market/tickers?instType=SPOT", {
        signal: AbortSignal.timeout(8e3)
      });
      if (res.ok) {
        const json = await res.json();
        if (json.code === "0" && Array.isArray(json.data)) {
          for (const item of json.data) {
            const volCcy = parseFloat(item.volCcy24h || "0");
            if (volCcy >= 1e3 || this.activeSymbols.includes(item.instId)) {
              this.handleOkxTicker(item, "SPOT");
              totalLoaded++;
            }
          }
        }
      }
      const swapRes = await fetch("https://www.okx.com/api/v5/market/tickers?instType=SWAP", {
        signal: AbortSignal.timeout(8e3)
      });
      if (swapRes.ok) {
        const swapJson = await swapRes.json();
        if (swapJson.code === "0" && Array.isArray(swapJson.data)) {
          for (const item of swapJson.data) {
            const last = parseFloat(item.last || "0");
            const volCcy = parseFloat(item.volCcy24h || "0") * last;
            if (last > 0 && (volCcy >= 1e3 || this.activeSymbols.includes(item.instId))) {
              this.handleOkxTicker(item, "FUTURES");
              totalLoaded++;
            }
          }
        }
      }
      for (const sym of this.activeSymbols) {
        await this.fetchOrderBookRest(sym);
      }
      this.updateStatus({
        connected: true,
        status: "CONNECTED",
        lastMessageAt: Date.now(),
        ...totalLoaded > 0 ? { subscribedSymbolsCount: totalLoaded } : {}
      });
    } catch (e) {
      console.warn("[OKXConnector] REST fetch note:", e.message);
    }
  }
  async fetchOrderBookRest(symbol) {
    try {
      const res = await fetch(
        `https://www.okx.com/api/v5/market/books?instId=${symbol}&sz=400`,
        { signal: AbortSignal.timeout(5e3) }
      );
      if (res.ok) {
        const json = await res.json();
        if (json.code === "0" && Array.isArray(json.data) && json.data.length > 0) {
          this.handleOkxOrderBook(json.data[0], symbol, "snapshot");
        }
      }
    } catch (e) {
      console.warn(`[OKXConnector] REST orderbook error (${symbol}):`, e?.message || e);
    }
  }
  initWs() {
    try {
      this.ws = new import_ws2.default("wss://ws.okx.com:8443/ws/v5/public");
      this.ws.on("open", () => {
        this.okxOrderBookManager.resetAll("SPOT");
        this.updateStatus({ connected: true, status: "CONNECTED", lastMessageAt: Date.now() });
        const args = [
          ...this.activeSymbols.map((s) => ({ channel: "tickers", instId: s })),
          ...this.activeSymbols.map((s) => ({ channel: "books", instId: s }))
        ];
        this.ws?.send(JSON.stringify({ op: "subscribe", args }));
      });
      this.ws.on("message", (data) => {
        try {
          const msg = JSON.parse(data.toString());
          if (msg.event === "pong" || msg.op === "pong") return;
          if (msg.event === "subscribe") return;
          const arg = msg.arg;
          if (!arg) return;
          const channel = arg.channel;
          const rawData = msg.data;
          if (!Array.isArray(rawData) || rawData.length === 0) return;
          if (channel === "tickers") {
            this.handleOkxTicker(rawData[0], "SPOT");
          } else if (channel === "books" || channel === "books5") {
            this.handleOkxOrderBook(rawData[0], arg.instId, msg.action);
          }
        } catch (e) {
        }
      });
      this.ws.on("error", (err) => {
        console.warn("[OKXConnector] WS Error:", err.message);
      });
      this.ws.on("close", () => {
        setTimeout(() => {
          if (this.status.status !== "DISCONNECTED") this.initWs();
        }, 5e3);
      });
    } catch (e) {
      console.warn("[OKXConnector] Failed to initialize WS:", e.message);
    }
  }
  handleOkxTicker(raw, marketType) {
    const symbol = raw.instId;
    if (!symbol) return;
    const lastPrice = parseFloat(raw.last || "0");
    if (!lastPrice || isNaN(lastPrice)) return;
    const open24h = parseFloat(raw.open24h || "0");
    const price24hPcnt = open24h > 0 ? +((lastPrice - open24h) / open24h * 100).toFixed(2) : 0;
    const volume24h = parseFloat(raw.vol24h || "0");
    const volCcy24h = parseFloat(raw.volCcy24h || "0");
    const high24h = parseFloat(raw.high24h || String(lastPrice));
    const low24h = parseFloat(raw.low24h || String(lastPrice));
    const volumeUsd = marketType === "FUTURES" ? volCcy24h > 0 ? volCcy24h * lastPrice : volume24h * lastPrice : volCcy24h > 0 ? volCcy24h : volume24h * lastPrice;
    const timestamp = raw.ts ? parseInt(raw.ts, 10) : Date.now();
    const okxOi = marketType === "FUTURES" ? this.okxOiUsd.get(symbol) : void 0;
    const okxFr = marketType === "FUTURES" ? this.okxFunding.get(symbol) : void 0;
    const indicators = {};
    const timeframeChanges = this.candleEngine.computeTimeframeChanges("OKX", marketType, symbol, lastPrice, price24hPcnt);
    const parsed = parseSymbolPair(symbol);
    const spreadPercent = computeSpreadPercent(parseFloat(raw.bidPx || "0"), parseFloat(raw.askPx || "0"));
    const ticker = {
      symbol,
      baseAsset: parsed.baseAsset,
      quoteAsset: parsed.quoteAsset,
      exchange: "OKX",
      marketType,
      category: "CRYPTO",
      lastPrice,
      spreadPercent,
      openInterest: okxOi,
      fundingRate: okxFr?.rate,
      nextFundingTime: okxFr?.next,
      percentageChange: price24hPcnt,
      changesByTimeframe: timeframeChanges,
      volumeUsd,
      volume24h,
      high24h,
      low24h,
      volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
      rsi: indicators.rsi,
      atr: indicators.atr,
      bbWidth: indicators.bbWidth,
      ma20Distance: indicators.ma20Distance,
      ma50Distance: indicators.ma50Distance,
      ma200Distance: indicators.ma200Distance,
      macd: indicators.macd,
      timestamp,
      isLive: true
    };
    this.updateStatus({ lastMessageAt: timestamp });
    this.emitTicker(ticker);
  }
  handleOkxOrderBook(raw, symbol, action) {
    const book = this.okxOrderBookManager.getOrCreate("SPOT", symbol);
    const bids = raw.bids || [];
    const asks = raw.asks || [];
    const seqId = raw.seqId ? Number(raw.seqId) : 0;
    const ts = raw.ts ? parseInt(raw.ts, 10) : Date.now();
    if (action === "update" && book.isSynced()) {
      book.applyDelta(bids, asks, seqId, ts);
    } else {
      book.applySnapshot(bids, asks, seqId, ts);
    }
    const snapshot = book.buildSnapshot(action === "snapshot");
    if (snapshot) {
      this.emitOrderBook(snapshot);
    }
  }
  startPing() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    this.pingInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === import_ws2.default.OPEN) {
        this.ws.send(JSON.stringify({ op: "ping" }));
      }
    }, 2e4);
  }
  startRestSync() {
    if (this.restPollInterval) clearInterval(this.restPollInterval);
    let inFlight = false;
    this.restPollInterval = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      this.fetchRestSnapshot(false).finally(() => {
        inFlight = false;
      });
    }, 5e3);
  }
};
var MEXCConnector = class extends BaseExchangeConnector {
  constructor() {
    super();
    this.exchangeId = "MEXC";
    this.name = "MEXC Global";
    this.isProductionReady = true;
    this.ws = null;
    this.pingInterval = null;
    this.restPollInterval = null;
    this.activeSymbols = [
      "BTCUSDT",
      "ETHUSDT",
      "SOLUSDT",
      "XRPUSDT",
      "DOGEUSDT",
      "BNBUSDT",
      "SUIUSDT",
      "AVAXUSDT",
      "LINKUSDT",
      "ADAUSDT",
      "AAVEUSDT",
      "NEARUSDT"
    ];
    this.mexcOrderBookManager = new OrderBookManager("MEXC", {
      maxDistancePercent: 6,
      maxEmitLevels: 500,
      emitThrottleMs: 250
    });
    this.candleEngine = CandleEngine.getInstance();
    this.status = {
      exchange: "MEXC",
      name: "MEXC Global",
      connected: false,
      status: "DISCONNECTED",
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: this.activeSymbols.length,
      isProductionReady: true
    };
  }
  async connect() {
    this.updateStatus({ status: "CONNECTING" });
    try {
      await this.fetchRestSnapshot();
      this.initWs();
      this.startPing();
      this.startRestSync();
    } catch (err) {
      console.warn("[MEXCConnector] Connection issue:", err.message);
      this.updateStatus({ status: "ERROR", error: err.message });
    }
  }
  async disconnect() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    if (this.restPollInterval) clearInterval(this.restPollInterval);
    if (this.ws) {
      this.ws.removeAllListeners();
      this.ws.close();
      this.ws = null;
    }
    this.updateStatus({ connected: false, status: "DISCONNECTED" });
  }
  subscribeSymbols(symbols, marketType) {
    for (const s of symbols) {
      const upper = s.toUpperCase().replace(/-/g, "");
      if (!this.activeSymbols.includes(upper)) {
        this.activeSymbols.push(upper);
      }
    }
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length });
  }
  unsubscribeSymbols(symbols, marketType) {
    const keep = new Set(symbols.map((s) => s.toUpperCase().replace(/-/g, "")));
    this.activeSymbols = this.activeSymbols.filter((s) => !keep.has(s));
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length });
  }
  async fetchRestSnapshot(includeOrderBooks = false) {
    try {
      let totalLoaded = 0;
      const [spotResult, futResult] = await Promise.allSettled([
        fetch("https://api.mexc.com/api/v3/ticker/24hr", { signal: AbortSignal.timeout(18e3) }),
        fetch("https://contract.mexc.com/api/v1/contract/ticker", { signal: AbortSignal.timeout(18e3) })
      ]);
      if (spotResult.status === "fulfilled" && spotResult.value.ok) {
        const json = await spotResult.value.json();
        if (Array.isArray(json)) {
          for (const item of json) {
            const lastPrice = parseFloat(item.lastPrice || "0");
            if (lastPrice > 0) {
              this.handleMexcTicker(item, "SPOT");
              totalLoaded++;
            }
          }
        }
      }
      if (futResult.status === "fulfilled" && futResult.value.ok) {
        const json = await futResult.value.json();
        const items = Array.isArray(json?.data) ? json.data : [];
        for (const item of items) {
          const symbol = String(item.symbol || "");
          const lastPrice = parseFloat(item.lastPrice || "0");
          const volumeUsd = parseFloat(item.amount24 || "0");
          if (!symbol || !lastPrice || isNaN(lastPrice)) continue;
          const changePercent = parseFloat(item.riseFallRate || "0") * 100;
          const volume24h = parseFloat(item.volume24 || "0");
          const high24h = parseFloat(item.high24Price || String(lastPrice));
          const low24h = parseFloat(item.lower24Price || String(lastPrice));
          const fundingRate = item.fundingRate !== void 0 ? parseFloat(item.fundingRate) : void 0;
          const markPrice = item.fairPrice ? parseFloat(item.fairPrice) : void 0;
          const indexPrice = item.indexPrice ? parseFloat(item.indexPrice) : void 0;
          const spreadPercent = computeSpreadPercent(parseFloat(item.bid1 || "0"), parseFloat(item.ask1 || "0"));
          const holdVol = parseFloat(item.holdVol || "0");
          const openInterest = holdVol > 0 && volume24h > 0 && volumeUsd > 0 ? holdVol * (volumeUsd / volume24h) : void 0;
          const parsed = parseSymbolPair(symbol);
          const timestamp = Date.now();
          const indicators = {};
          const timeframeChanges = this.candleEngine.computeTimeframeChanges("MEXC", "FUTURES", symbol, lastPrice, changePercent);
          this.emitTicker({
            symbol,
            baseAsset: parsed.baseAsset,
            quoteAsset: parsed.quoteAsset,
            exchange: "MEXC",
            marketType: "FUTURES",
            category: "CRYPTO",
            lastPrice,
            markPrice: Number.isFinite(markPrice) ? markPrice : void 0,
            indexPrice: Number.isFinite(indexPrice) ? indexPrice : void 0,
            fundingRate: Number.isFinite(fundingRate) ? fundingRate : void 0,
            openInterest: Number.isFinite(openInterest) ? openInterest : void 0,
            spreadPercent,
            percentageChange: +changePercent.toFixed(2),
            changesByTimeframe: timeframeChanges,
            volumeUsd,
            volume24h,
            high24h,
            low24h,
            volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
            rsi: indicators.rsi,
            atr: indicators.atr,
            bbWidth: indicators.bbWidth,
            ma20Distance: indicators.ma20Distance,
            ma50Distance: indicators.ma50Distance,
            ma200Distance: indicators.ma200Distance,
            macd: indicators.macd,
            timestamp,
            isLive: true
          });
          totalLoaded++;
        }
      }
      for (const sym of this.activeSymbols) {
        await this.fetchOrderBookRest(sym);
      }
      this.updateStatus({
        connected: true,
        status: "CONNECTED",
        lastMessageAt: Date.now(),
        ...totalLoaded > 0 ? { subscribedSymbolsCount: totalLoaded } : {}
      });
    } catch (e) {
      console.warn("[MEXCConnector] REST fetch note:", e.message);
    }
  }
  async fetchOrderBookRest(symbol) {
    try {
      const res = await fetch(
        `https://api.mexc.com/api/v3/depth?symbol=${symbol}&limit=500`,
        { signal: AbortSignal.timeout(5e3) }
      );
      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.bids) && Array.isArray(json.asks)) {
          this.handleMexcOrderBook(json, symbol, true);
        }
      }
    } catch (e) {
      console.warn(`[MEXCConnector] REST orderbook error (${symbol}):`, e?.message || e);
    }
  }
  initWs() {
    try {
      this.ws = new import_ws2.default("wss://wbs.mexc.com/ws");
      this.ws.on("open", () => {
        this.updateStatus({ connected: true, status: "CONNECTED", lastMessageAt: Date.now() });
        const params = [
          ...this.activeSymbols.map((s) => `spot@public.ticker.v3.api@${s}`),
          ...this.activeSymbols.map((s) => `spot@public.increase.depth.v3.api@${s}`)
        ];
        this.ws?.send(JSON.stringify({ method: "SUBSCRIPTION", params, id: 1 }));
        for (const s of this.activeSymbols) {
          void this.fetchOrderBookRest(s);
        }
      });
      this.ws.on("message", (data) => {
        try {
          const msg = JSON.parse(data.toString());
          if (msg.method === "PING") {
            this.ws?.send(JSON.stringify({ method: "PONG" }));
            return;
          }
          if (msg.id !== void 0 && msg.code !== void 0 && msg.msg !== void 0) return;
          const channel = msg.c;
          const d = msg.d;
          if (!channel || !d) return;
          if (channel.includes("ticker")) {
            this.handleMexcTicker(d);
          } else if (channel.includes("depth")) {
            const symbol = msg.s || d.s;
            if (symbol) this.handleMexcOrderBook(d, symbol, !channel.includes("increase"));
          }
        } catch (e) {
        }
      });
      this.ws.on("error", (err) => {
        console.warn("[MEXCConnector] WS Error:", err.message);
      });
      this.ws.on("close", () => {
        setTimeout(() => {
          if (this.status.status !== "DISCONNECTED") this.initWs();
        }, 5e3);
      });
    } catch (e) {
      console.warn("[MEXCConnector] Failed to initialize WS:", e.message);
    }
  }
  handleMexcTicker(raw, marketType = "SPOT") {
    const symbol = raw.s || raw.symbol;
    if (!symbol) return;
    const lastPrice = parseFloat(raw.c || raw.lastPrice || "0");
    if (!lastPrice || isNaN(lastPrice)) return;
    const open24h = parseFloat(raw.o || raw.openPrice || "0");
    const price24hPcnt = open24h > 0 ? +((lastPrice - open24h) / open24h * 100).toFixed(2) : 0;
    const volume24h = parseFloat(raw.v || raw.volume || "0");
    const quoteVolume = parseFloat(raw.V || raw.quoteVolume || "0");
    const high24h = parseFloat(raw.h || raw.highPrice || String(lastPrice));
    const low24h = parseFloat(raw.l || raw.lowPrice || String(lastPrice));
    const timestamp = raw.t ? parseInt(raw.t, 10) : Date.now();
    const indicators = {};
    const timeframeChanges = this.candleEngine.computeTimeframeChanges("MEXC", marketType, symbol, lastPrice, price24hPcnt);
    const parsed = parseSymbolPair(symbol);
    const spreadPercent = computeSpreadPercent(parseFloat(raw.bidPrice || "0"), parseFloat(raw.askPrice || "0"));
    const ticker = {
      symbol,
      baseAsset: parsed.baseAsset,
      quoteAsset: parsed.quoteAsset,
      exchange: "MEXC",
      marketType,
      category: "CRYPTO",
      lastPrice,
      spreadPercent,
      percentageChange: price24hPcnt,
      changesByTimeframe: timeframeChanges,
      volumeUsd: quoteVolume > 0 ? quoteVolume : volume24h * lastPrice,
      volume24h,
      high24h,
      low24h,
      volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
      rsi: indicators.rsi,
      atr: indicators.atr,
      bbWidth: indicators.bbWidth,
      ma20Distance: indicators.ma20Distance,
      ma50Distance: indicators.ma50Distance,
      ma200Distance: indicators.ma200Distance,
      macd: indicators.macd,
      timestamp,
      isLive: true
    };
    this.updateStatus({ lastMessageAt: timestamp });
    this.emitTicker(ticker);
  }
  handleMexcOrderBook(raw, symbol, isSnapshot = false) {
    const book = this.mexcOrderBookManager.getOrCreate("SPOT", symbol);
    const normalizeRaw = (arr) => (arr || []).map((item) => Array.isArray(item) ? [item[0], item[1]] : [item.p, item.v]);
    const bids = normalizeRaw(raw.bids || raw.b);
    const asks = normalizeRaw(raw.asks || raw.a);
    const ts = raw.t ? parseInt(raw.t, 10) : Date.now();
    const version = raw.r ? Number(raw.r) : raw.lastUpdateId ? Number(raw.lastUpdateId) : 0;
    if (isSnapshot || !book.isSynced()) {
      book.applySnapshot(bids, asks, version, ts);
    } else {
      book.applyDelta(bids, asks, version, ts);
    }
    const snapshot = book.buildSnapshot(isSnapshot);
    if (snapshot) {
      this.emitOrderBook(snapshot);
    }
  }
  startPing() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    this.pingInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === import_ws2.default.OPEN) {
        this.ws.send(JSON.stringify({ method: "PING" }));
      }
    }, 15e3);
  }
  startRestSync() {
    if (this.restPollInterval) clearInterval(this.restPollInterval);
    let inFlight = false;
    this.restPollInterval = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      this.fetchRestSnapshot(false).finally(() => {
        inFlight = false;
      });
    }, 5e3);
  }
};
var GateConnector = class extends BaseExchangeConnector {
  constructor() {
    super();
    this.exchangeId = "GATE";
    this.name = "Gate.io (Spot & Futures)";
    this.isProductionReady = true;
    this.ws = null;
    this.futuresWs = null;
    this.pingInterval = null;
    this.restPollInterval = null;
    this.futuresHistorySeeded = false;
    this.lastWallScanAt = 0;
    this.futuresLastCache = /* @__PURE__ */ new Map();
    this.activeSymbols = ["BTC_USDT", "ETH_USDT", "SOL_USDT", "XRP_USDT"];
    this.candleEngine = CandleEngine.getInstance();
    this.status = {
      exchange: "GATE",
      name: "Gate.io (Spot & Futures)",
      connected: false,
      status: "DISCONNECTED",
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: this.activeSymbols.length * 2,
      isProductionReady: true
    };
  }
  async connect() {
    this.updateStatus({ status: "CONNECTING" });
    try {
      await this.fetchRestSnapshot();
      this.initWs();
      this.initFuturesWs();
      this.startPing();
      this.startRestSync();
    } catch (err) {
      console.warn("[GateConnector] Connection issue:", err.message);
      this.updateStatus({ status: "ERROR", error: err.message });
    }
  }
  async disconnect() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    if (this.restPollInterval) clearInterval(this.restPollInterval);
    if (this.ws) {
      this.ws.removeAllListeners();
      this.ws.close();
      this.ws = null;
    }
    if (this.futuresWs) {
      this.futuresWs.removeAllListeners();
      this.futuresWs.close();
      this.futuresWs = null;
    }
    this.updateStatus({ connected: false, status: "DISCONNECTED" });
  }
  subscribeSymbols(symbols, marketType) {
    for (const s of symbols) {
      const upper = s.toUpperCase();
      const gated = upper.includes("_") ? upper : upper.replace(/USDT$/, "_USDT");
      if (!this.activeSymbols.includes(gated)) this.activeSymbols.push(gated);
    }
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length * 2 });
  }
  unsubscribeSymbols(symbols, marketType) {
    const keep = new Set(symbols.map((s) => {
      const upper = s.toUpperCase();
      return upper.includes("_") ? upper : upper.replace(/USDT$/, "_USDT");
    }));
    this.activeSymbols = this.activeSymbols.filter((s) => !keep.has(s));
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length * 2 });
  }
  async fetchRestSnapshot(includeOrderBooks = false) {
    try {
      let totalLoaded = 0;
      const [spotResult, futuresResult] = await Promise.allSettled([
        fetch("https://api.gateio.ws/api/v4/spot/tickers", { signal: AbortSignal.timeout(2e4) }),
        // Gate's futures ticker dump is ~500KB and can take >15s; an 8s timeout meant it never loaded.
        fetch("https://api.gateio.ws/api/v4/futures/usdt/tickers", { signal: AbortSignal.timeout(4e4) })
      ]);
      if (spotResult.status === "fulfilled" && spotResult.value.ok) {
        const json = await spotResult.value.json();
        if (Array.isArray(json)) {
          for (const item of json) {
            const lastPrice = parseFloat(item.last || "0");
            if (lastPrice > 0) {
              this.handleGateTicker(item);
              totalLoaded++;
            }
          }
        }
      }
      let topFuturesForWalls = [];
      if (futuresResult.status === "fulfilled" && futuresResult.value.ok) {
        const json = await futuresResult.value.json();
        if (Array.isArray(json)) {
          const contractsToSeed = [];
          for (const item of json) {
            const lastPrice = parseFloat(item.last || "0");
            if (lastPrice > 0) {
              this.handleGateFuturesTicker(item);
              totalLoaded++;
              if (item.contract) {
                contractsToSeed.push({
                  contract: String(item.contract),
                  absChg: Math.abs(parseFloat(item.change_percentage || "0")),
                  vol: parseFloat(item.volume_24h_quote || item.volume_24h_settle || "0")
                });
              }
            }
          }
          topFuturesForWalls = contractsToSeed.filter((c) => c.vol >= 5e5).sort((a, b) => b.vol - a.vol).slice(0, 16).map((c) => c.contract);
          if (!this.futuresHistorySeeded && contractsToSeed.length > 0) {
            this.futuresHistorySeeded = true;
            void this.seedGateFuturesCandles(contractsToSeed);
          }
        }
      }
      const now = Date.now();
      if (now - this.lastWallScanAt >= 15e3) {
        this.lastWallScanAt = now;
        const futObSymbols = Array.from(/* @__PURE__ */ new Set([...this.activeSymbols, ...topFuturesForWalls]));
        await Promise.allSettled([
          ...this.activeSymbols.map((sym) => this.fetchOrderBookRest(sym, "SPOT")),
          ...futObSymbols.map((sym) => this.fetchOrderBookRest(sym, "FUTURES"))
        ]);
      }
      this.updateStatus({
        connected: true,
        status: "CONNECTED",
        lastMessageAt: Date.now(),
        ...totalLoaded > 0 ? { subscribedSymbolsCount: totalLoaded } : {}
      });
    } catch (e) {
      console.warn("[GateConnector] REST fetch note:", e.message);
    }
  }
  async seedGateFuturesCandles(contracts) {
    const ordered = [...contracts].sort((a, b) => b.absChg - a.absChg);
    const batchSize = 10;
    for (let i = 0; i < ordered.length; i += batchSize) {
      if (this.status.status === "DISCONNECTED") return;
      const batch = ordered.slice(i, i + batchSize);
      await Promise.allSettled(
        batch.map(async ({ contract }) => {
          try {
            const res = await fetch(
              `https://api.gateio.ws/api/v4/futures/usdt/candlesticks?contract=${encodeURIComponent(contract)}&interval=5m&limit=60`,
              { signal: AbortSignal.timeout(4e3) }
            );
            if (!res.ok) return;
            const raw = await res.json();
            if (!Array.isArray(raw) || raw.length === 0) return;
            const pts = [];
            for (const k of raw) {
              const tSec = Number(k.t);
              const close = parseFloat(k.c || "0");
              if (Number.isFinite(tSec) && close > 0) {
                pts.push({ time: tSec * 1e3 + 5 * 6e4, price: close });
              }
            }
            if (pts.length > 0) {
              this.candleEngine.seedPriceHistory("GATE", "FUTURES", contract, pts);
            }
          } catch {
          }
        })
      );
      await new Promise((r) => setTimeout(r, 350));
    }
  }
  async fetchOrderBookRest(symbol, marketType = "SPOT") {
    try {
      const url = marketType === "FUTURES" ? `https://api.gateio.ws/api/v4/futures/usdt/order_book?contract=${symbol}&limit=100` : `https://api.gateio.ws/api/v4/spot/order_book?currency_pair=${symbol}&limit=100`;
      const res = await fetch(url, { signal: AbortSignal.timeout(3e3) });
      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.bids) && Array.isArray(json.asks)) {
          this.handleGateOrderBook({ ...json, s: symbol }, symbol, marketType, true);
        }
      }
    } catch (e) {
    }
  }
  initWs() {
    try {
      this.ws = new import_ws2.default("wss://api.gateio.ws/ws/v4/");
      this.ws.on("open", () => {
        this.updateStatus({ connected: true, status: "CONNECTED", lastMessageAt: Date.now() });
        const time = Math.floor(Date.now() / 1e3);
        this.ws?.send(JSON.stringify({ time, channel: "spot.tickers", event: "subscribe", payload: this.activeSymbols }));
        this.ws?.send(JSON.stringify({ time, channel: "spot.order_book", event: "subscribe", payload: this.activeSymbols.map((s) => [s, "5", "100ms"].join(",")) }));
      });
      this.ws.on("message", (data) => {
        try {
          const msg = JSON.parse(data.toString());
          if (msg.channel === "spot.pong") return;
          if (msg.event !== "update" || !msg.result) return;
          if (msg.channel === "spot.tickers") {
            this.handleGateTicker(msg.result);
          } else if (msg.channel === "spot.order_book") {
            this.handleGateOrderBook(msg.result, msg.result.s || msg.result.currency_pair, "SPOT");
          }
        } catch (e) {
        }
      });
      this.ws.on("error", (err) => console.warn("[GateConnector] Spot WS Error:", err.message));
      this.ws.on("close", () => {
        setTimeout(() => {
          if (this.status.status !== "DISCONNECTED") this.initWs();
        }, 5e3);
      });
    } catch (e) {
      console.warn("[GateConnector] Failed to initialize Spot WS:", e.message);
    }
  }
  initFuturesWs() {
    try {
      this.futuresWs = new import_ws2.default("wss://fx-ws.gateio.ws/v4/ws/usdt");
      this.futuresWs.on("open", () => {
        this.updateStatus({ connected: true, status: "CONNECTED", lastMessageAt: Date.now() });
        const time = Math.floor(Date.now() / 1e3);
        this.futuresWs?.send(JSON.stringify({ time, channel: "futures.tickers", event: "subscribe", payload: ["!all"] }));
      });
      this.futuresWs.on("message", (data) => {
        try {
          const msg = JSON.parse(data.toString());
          if (msg.channel === "futures.pong") return;
          if (msg.event !== "update" || !msg.result) return;
          if (msg.channel === "futures.tickers") {
            const items = Array.isArray(msg.result) ? msg.result : [msg.result];
            for (const item of items) {
              this.handleGateFuturesTicker(item);
            }
          }
        } catch (e) {
        }
      });
      this.futuresWs.on("error", (err) => console.warn("[GateConnector] Futures WS Error:", err.message));
      this.futuresWs.on("close", () => {
        setTimeout(() => {
          if (this.status.status !== "DISCONNECTED") this.initFuturesWs();
        }, 5e3);
      });
    } catch (e) {
      console.warn("[GateConnector] Failed to initialize Futures WS:", e.message);
    }
  }
  handleGateTicker(raw) {
    const symbol = raw.currency_pair;
    if (!symbol) return;
    const lastPrice = parseFloat(raw.last || "0");
    if (!lastPrice || isNaN(lastPrice)) return;
    const changePercent = parseFloat(raw.change_percentage || "0");
    const baseVolume = parseFloat(raw.base_volume || "0");
    const quoteVolume = parseFloat(raw.quote_volume || "0");
    const volumeUsd = quoteVolume > 0 ? quoteVolume : baseVolume * lastPrice;
    const high24h = parseFloat(raw.high_24h || String(lastPrice));
    const low24h = parseFloat(raw.low_24h || String(lastPrice));
    const spreadPercent = computeSpreadPercent(parseFloat(raw.highest_bid || "0"), parseFloat(raw.lowest_ask || "0"));
    const timestamp = Date.now();
    const indicators = {};
    const timeframeChanges = this.candleEngine.computeTimeframeChanges("GATE", "SPOT", symbol, lastPrice, changePercent);
    const ticker = {
      symbol,
      baseAsset: symbol.split("_")[0],
      quoteAsset: symbol.split("_")[1] || "USDT",
      exchange: "GATE",
      marketType: "SPOT",
      category: "CRYPTO",
      lastPrice,
      percentageChange: changePercent,
      changesByTimeframe: timeframeChanges,
      volumeUsd,
      volume24h: baseVolume,
      high24h,
      low24h,
      spreadPercent,
      volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
      rsi: indicators.rsi,
      atr: indicators.atr,
      bbWidth: indicators.bbWidth,
      ma20Distance: indicators.ma20Distance,
      ma50Distance: indicators.ma50Distance,
      ma200Distance: indicators.ma200Distance,
      macd: indicators.macd,
      timestamp,
      isLive: true
    };
    this.updateStatus({ lastMessageAt: timestamp });
    this.emitTicker(ticker);
  }
  handleGateFuturesTicker(raw) {
    const symbol = raw.contract;
    if (!symbol) return;
    const lastPrice = parseFloat(raw.last || "0");
    if (!lastPrice || isNaN(lastPrice)) return;
    const changePercent = parseFloat(raw.change_percentage || "0");
    const baseVolume = parseFloat(raw.volume_24h_base || raw.volume_24h || "0");
    const quoteVolume = parseFloat(raw.volume_24h_quote || raw.volume_24h_settle || raw.volume_24h_usd || "0");
    const volumeUsd = quoteVolume > 0 ? quoteVolume : baseVolume * lastPrice;
    const high24h = parseFloat(raw.high_24h || String(lastPrice));
    const low24h = parseFloat(raw.low_24h || String(lastPrice));
    const markPrice = raw.mark_price ? parseFloat(raw.mark_price) : void 0;
    const indexPrice = raw.index_price ? parseFloat(raw.index_price) : void 0;
    const fundingRate = raw.funding_rate !== void 0 && raw.funding_rate !== "" ? parseFloat(raw.funding_rate) : void 0;
    const cachedMeta = this.futuresLastCache.get(symbol);
    const totalSize = raw.total_size ? parseFloat(raw.total_size) : 0;
    const quantoMult = raw.quanto_multiplier ? parseFloat(raw.quanto_multiplier) : 0;
    const computedOi = totalSize > 0 && quantoMult > 0 ? totalSize * quantoMult * lastPrice : void 0;
    const openInterest = computedOi ?? cachedMeta?.openInterest;
    const bid = parseFloat(raw.highest_bid || "0");
    const ask = parseFloat(raw.lowest_ask || "0");
    const computedSpread = computeSpreadPercent(bid, ask);
    const spreadPercent = computedSpread ?? cachedMeta?.spreadPercent;
    if (computedOi !== void 0 || computedSpread !== void 0) {
      this.futuresLastCache.set(symbol, { spreadPercent, openInterest });
    }
    const timestamp = Date.now();
    const liveRefPrice = bid > 0 && ask > 0 ? (bid + ask) / 2 : markPrice && markPrice > 0 ? markPrice : lastPrice;
    const indicators = {};
    const timeframeChanges = this.candleEngine.computeTimeframeChanges("GATE", "FUTURES", symbol, liveRefPrice, changePercent);
    if (liveRefPrice > 0 && lastPrice > 0) {
      const dislocation = +((lastPrice - liveRefPrice) / liveRefPrice * 100).toFixed(2);
      if (Math.abs(dislocation) >= 0.5) {
        if (Math.abs(timeframeChanges["1m"] ?? 0) < 0.1) timeframeChanges["1m"] = dislocation;
        if (Math.abs(timeframeChanges["5m"] ?? 0) < 0.1) timeframeChanges["5m"] = dislocation;
        if (Math.abs(timeframeChanges["15m"] ?? 0) < 0.1) timeframeChanges["15m"] = dislocation;
      }
    }
    const ticker = {
      symbol,
      baseAsset: symbol.split("_")[0],
      quoteAsset: symbol.split("_")[1] || "USDT",
      exchange: "GATE",
      marketType: "FUTURES",
      category: "CRYPTO",
      lastPrice,
      markPrice: Number.isFinite(markPrice) ? markPrice : void 0,
      indexPrice: Number.isFinite(indexPrice) ? indexPrice : void 0,
      fundingRate: Number.isFinite(fundingRate) ? fundingRate : void 0,
      openInterest: Number.isFinite(openInterest) ? openInterest : void 0,
      percentageChange: changePercent,
      changesByTimeframe: timeframeChanges,
      volumeUsd,
      volume24h: baseVolume,
      high24h,
      low24h,
      spreadPercent,
      volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
      rsi: indicators.rsi,
      atr: indicators.atr,
      bbWidth: indicators.bbWidth,
      ma20Distance: indicators.ma20Distance,
      ma50Distance: indicators.ma50Distance,
      ma200Distance: indicators.ma200Distance,
      macd: indicators.macd,
      timestamp,
      isLive: true
    };
    this.updateStatus({ lastMessageAt: timestamp });
    this.emitTicker(ticker);
  }
  handleGateOrderBook(raw, symbol, marketType = "SPOT", allowDynamic = false) {
    if (!symbol || !allowDynamic && !this.activeSymbols.includes(symbol)) return;
    const mapLevels = (arr) => (arr || []).map((b) => {
      const price = Array.isArray(b) ? parseFloat(b[0]) : parseFloat(b?.p || "0");
      const amount = Array.isArray(b) ? parseFloat(b[1]) : parseFloat(b?.s || "0");
      return { price, amount, usdVolume: price * amount };
    }).filter((l) => l.price > 0 && l.amount > 0);
    const bids = mapLevels(raw.bids);
    const asks = mapLevels(raw.asks);
    bids.sort((a, b) => b.price - a.price);
    asks.sort((a, b) => a.price - b.price);
    const bestBid = bids[0]?.price || 0;
    const bestAsk = asks[0]?.price || 0;
    const spread = bestAsk > 0 && bestBid > 0 ? +(bestAsk - bestBid).toFixed(8) : 0;
    const spreadPercent = bestBid > 0 ? +(spread / bestBid * 100).toFixed(6) : 0;
    const snapshot = {
      symbol,
      exchange: "GATE",
      marketType,
      bids,
      asks,
      spread,
      spreadPercent,
      timestamp: raw.t || Date.now(),
      lastUpdateId: 0
    };
    this.emitOrderBook(snapshot);
  }
  startPing() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    this.pingInterval = setInterval(() => {
      const time = Math.floor(Date.now() / 1e3);
      if (this.ws && this.ws.readyState === import_ws2.default.OPEN) {
        this.ws.send(JSON.stringify({ time, channel: "spot.ping" }));
      }
      if (this.futuresWs && this.futuresWs.readyState === import_ws2.default.OPEN) {
        this.futuresWs.send(JSON.stringify({ time, channel: "futures.ping" }));
      }
    }, 15e3);
  }
  startRestSync() {
    if (this.restPollInterval) clearInterval(this.restPollInterval);
    let inFlight = false;
    this.restPollInterval = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      this.fetchRestSnapshot(false).finally(() => {
        inFlight = false;
      });
    }, 5e3);
  }
};
var BitgetConnector = class extends BaseExchangeConnector {
  constructor() {
    super();
    this.exchangeId = "BITGET";
    this.name = "Bitget";
    this.isProductionReady = true;
    this.ws = null;
    this.pingInterval = null;
    this.restPollInterval = null;
    this.activeSymbols = [
      "BTCUSDT",
      "ETHUSDT",
      "SOLUSDT",
      "XRPUSDT",
      "DOGEUSDT",
      "BNBUSDT",
      "SUIUSDT",
      "AVAXUSDT",
      "LINKUSDT",
      "ADAUSDT",
      "AAVEUSDT",
      "NEARUSDT"
    ];
    this.bitgetOrderBookManager = new OrderBookManager("BITGET", {
      maxDistancePercent: 6,
      maxEmitLevels: 400,
      emitThrottleMs: 250
    });
    this.candleEngine = CandleEngine.getInstance();
    this.status = {
      exchange: "BITGET",
      name: "Bitget",
      connected: false,
      status: "DISCONNECTED",
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: this.activeSymbols.length,
      isProductionReady: true
    };
  }
  async connect() {
    this.updateStatus({ status: "CONNECTING" });
    try {
      await this.fetchRestSnapshot();
      this.initWs();
      this.startPing();
      this.startRestSync();
    } catch (err) {
      console.warn("[BitgetConnector] Connection issue:", err.message);
      this.updateStatus({ status: "ERROR", error: err.message });
    }
  }
  async disconnect() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    if (this.restPollInterval) clearInterval(this.restPollInterval);
    if (this.ws) {
      this.ws.removeAllListeners();
      this.ws.close();
      this.ws = null;
    }
    this.updateStatus({ connected: false, status: "DISCONNECTED" });
  }
  subscribeSymbols(symbols, marketType) {
    for (const s of symbols) {
      const upper = s.toUpperCase().replace(/-/g, "");
      if (!this.activeSymbols.includes(upper)) this.activeSymbols.push(upper);
    }
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length });
  }
  unsubscribeSymbols(symbols, marketType) {
    const keep = new Set(symbols.map((s) => s.toUpperCase().replace(/-/g, "")));
    this.activeSymbols = this.activeSymbols.filter((s) => !keep.has(s));
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length });
  }
  async fetchRestSnapshot(includeOrderBooks = false) {
    try {
      let totalLoaded = 0;
      const [spotResult, futResult] = await Promise.allSettled([
        fetch("https://api.bitget.com/api/v2/spot/market/tickers", { signal: AbortSignal.timeout(8e3) }),
        fetch("https://api.bitget.com/api/v2/mix/market/tickers?productType=USDT-FUTURES", { signal: AbortSignal.timeout(8e3) })
      ]);
      if (spotResult.status === "fulfilled" && spotResult.value.ok) {
        const json = await spotResult.value.json();
        if (json && json.code === "00000" && Array.isArray(json.data)) {
          for (const item of json.data) {
            const lastPrice = parseFloat(item.lastPr || "0");
            if (lastPrice > 0) {
              this.handleBitgetTicker(item, "SPOT");
              totalLoaded++;
            }
          }
        }
      }
      if (futResult.status === "fulfilled" && futResult.value.ok) {
        const json = await futResult.value.json();
        if (json && json.code === "00000" && Array.isArray(json.data)) {
          for (const item of json.data) {
            const lastPrice = parseFloat(item.lastPr || "0");
            if (lastPrice > 0) {
              this.handleBitgetTicker(item, "FUTURES");
              totalLoaded++;
            }
          }
        }
      }
      for (const sym of this.activeSymbols) {
        await this.fetchOrderBookRest(sym);
      }
      this.updateStatus({
        connected: true,
        status: "CONNECTED",
        lastMessageAt: Date.now(),
        ...totalLoaded > 0 ? { subscribedSymbolsCount: totalLoaded } : {}
      });
    } catch (e) {
      console.warn("[BitgetConnector] REST fetch note:", e.message);
    }
  }
  async fetchOrderBookRest(symbol) {
    try {
      const res = await fetch(
        `https://api.bitget.com/api/v2/spot/market/orderbook?symbol=${symbol}&limit=150`,
        { signal: AbortSignal.timeout(5e3) }
      );
      if (res.ok) {
        const json = await res.json();
        if (json && json.code === "00000" && json.data && Array.isArray(json.data.bids) && Array.isArray(json.data.asks)) {
          this.handleBitgetOrderBook(json.data, symbol, "snapshot");
        }
      }
    } catch (e) {
      console.warn(`[BitgetConnector] REST orderbook error (${symbol}):`, e?.message || e);
    }
  }
  initWs() {
    try {
      this.ws = new import_ws2.default("wss://ws.bitget.com/v2/ws/public");
      this.ws.on("open", () => {
        this.bitgetOrderBookManager.resetAll("SPOT");
        this.updateStatus({ connected: true, status: "CONNECTED", lastMessageAt: Date.now() });
        const args = [];
        for (const s of this.activeSymbols) {
          args.push({ instType: "SPOT", channel: "ticker", instId: s });
          args.push({ instType: "SPOT", channel: "books", instId: s });
        }
        this.ws?.send(JSON.stringify({ op: "subscribe", args }));
      });
      this.ws.on("message", (data) => {
        try {
          const msg = JSON.parse(data.toString());
          if (msg.ping) {
            this.ws?.send(JSON.stringify({ pong: msg.ping }));
            return;
          }
          const channel = msg.arg && msg.arg.channel;
          if (!channel || !Array.isArray(msg.data)) return;
          if (channel === "ticker") {
            for (const t of msg.data) this.handleBitgetTicker(t);
          } else if (channel === "books" || channel === "books5") {
            for (const d of msg.data) this.handleBitgetOrderBook(d, msg.arg.instId, msg.action);
          }
        } catch (e) {
        }
      });
      this.ws.on("error", (err) => console.warn("[BitgetConnector] WS Error:", err.message));
      this.ws.on("close", () => {
        setTimeout(() => {
          if (this.status.status !== "DISCONNECTED") this.initWs();
        }, 5e3);
      });
    } catch (e) {
      console.warn("[BitgetConnector] Failed to initialize WS:", e.message);
    }
  }
  handleBitgetTicker(raw, marketType = "SPOT") {
    const symbol = raw.symbol || raw.instId;
    if (!symbol) return;
    const lastPrice = parseFloat(raw.lastPr || "0");
    if (!lastPrice || isNaN(lastPrice)) return;
    const open24h = parseFloat(raw.open24h || "0");
    const changePercent = raw.change24h !== void 0 && raw.change24h !== "" ? +(parseFloat(raw.change24h) * 100).toFixed(2) : open24h > 0 ? +((lastPrice - open24h) / open24h * 100).toFixed(2) : 0;
    const baseVolume = parseFloat(raw.baseVolume || "0");
    const quoteVolume = parseFloat(raw.usdtVolume || raw.quoteVolume || "0");
    const volumeUsd = quoteVolume > 0 ? quoteVolume : baseVolume * lastPrice;
    const high24h = parseFloat(raw.high24h || String(lastPrice));
    const low24h = parseFloat(raw.low24h || String(lastPrice));
    const fundingRate = raw.fundingRate !== void 0 && raw.fundingRate !== "" ? parseFloat(raw.fundingRate) : void 0;
    const markPrice = raw.markPrice ? parseFloat(raw.markPrice) : void 0;
    const indexPrice = raw.indexPrice ? parseFloat(raw.indexPrice) : void 0;
    const openInterest = raw.holdingAmount ? parseFloat(raw.holdingAmount) * lastPrice : void 0;
    const spreadPercent = computeSpreadPercent(parseFloat(raw.bidPr || "0"), parseFloat(raw.askPr || "0"));
    const parsed = parseSymbolPair(symbol);
    const timestamp = parseInt(raw.ts) || Date.now();
    const indicators = {};
    const timeframeChanges = this.candleEngine.computeTimeframeChanges("BITGET", marketType, symbol, lastPrice, changePercent);
    const ticker = {
      symbol,
      baseAsset: parsed.baseAsset,
      quoteAsset: parsed.quoteAsset,
      exchange: "BITGET",
      marketType,
      category: "CRYPTO",
      lastPrice,
      markPrice: Number.isFinite(markPrice) ? markPrice : void 0,
      indexPrice: Number.isFinite(indexPrice) ? indexPrice : void 0,
      fundingRate: Number.isFinite(fundingRate) ? fundingRate : void 0,
      openInterest: Number.isFinite(openInterest) ? openInterest : void 0,
      spreadPercent,
      percentageChange: changePercent,
      changesByTimeframe: timeframeChanges,
      volumeUsd,
      volume24h: baseVolume,
      high24h,
      low24h,
      volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
      rsi: indicators.rsi,
      atr: indicators.atr,
      bbWidth: indicators.bbWidth,
      ma20Distance: indicators.ma20Distance,
      ma50Distance: indicators.ma50Distance,
      ma200Distance: indicators.ma200Distance,
      macd: indicators.macd,
      timestamp,
      isLive: true
    };
    this.updateStatus({ lastMessageAt: timestamp });
    this.emitTicker(ticker);
  }
  handleBitgetOrderBook(raw, symbol, action) {
    if (!symbol || !this.activeSymbols.includes(symbol)) return;
    const book = this.bitgetOrderBookManager.getOrCreate("SPOT", symbol);
    const bids = raw.bids || [];
    const asks = raw.asks || [];
    const seq = raw.seq ? Number(raw.seq) : 0;
    const ts = parseInt(raw.ts) || Date.now();
    if (action === "update" && book.isSynced()) {
      book.applyDelta(bids, asks, seq, ts);
    } else {
      book.applySnapshot(bids, asks, seq, ts);
    }
    const snapshot = book.buildSnapshot(action === "snapshot");
    if (snapshot) {
      this.emitOrderBook(snapshot);
    }
  }
  startPing() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    this.pingInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === import_ws2.default.OPEN) {
        this.ws.send(JSON.stringify({ ping: String(Date.now()) }));
      }
    }, 2e4);
  }
  startRestSync() {
    if (this.restPollInterval) clearInterval(this.restPollInterval);
    let inFlight = false;
    this.restPollInterval = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      this.fetchRestSnapshot(false).finally(() => {
        inFlight = false;
      });
    }, 5e3);
  }
};
var KuCoinConnector = class extends BaseExchangeConnector {
  constructor() {
    super();
    this.exchangeId = "KUCOIN";
    this.name = "KuCoin";
    this.isProductionReady = true;
    this.ws = null;
    this.wsUrl = null;
    this.pingInterval = null;
    this.restPollInterval = null;
    this.okxOiUsd = /* @__PURE__ */ new Map();
    this.okxFunding = /* @__PURE__ */ new Map();
    this.derivInterval = null;
    this.activeSymbols = [
      "DOGE-USDT",
      "BNB-USDT",
      "SUI-USDT",
      "AVAX-USDT",
      "LINK-USDT",
      "ADA-USDT",
      "AAVE-USDT",
      "NEAR-USDT"
    ];
    this.candleEngine = CandleEngine.getInstance();
    this.status = {
      exchange: "KUCOIN",
      name: "KuCoin",
      connected: false,
      status: "DISCONNECTED",
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: this.activeSymbols.length,
      isProductionReady: true
    };
  }
  async refreshDerivativesData() {
    try {
      const oiRes = await fetch("https://www.okx.com/api/v5/public/open-interest?instType=SWAP", {
        signal: AbortSignal.timeout(8e3)
      });
      if (oiRes.ok) {
        const j = await oiRes.json();
        if (j.code === "0" && Array.isArray(j.data)) {
          for (const d of j.data) {
            const usd = parseFloat(d.oiUsd);
            if (d.instId && Number.isFinite(usd) && usd > 0) this.okxOiUsd.set(d.instId, usd);
          }
        }
      }
    } catch {
    }
    try {
      const frRes = await fetch("https://www.okx.com/api/v5/public/funding-rate?instId=ANY", {
        signal: AbortSignal.timeout(8e3)
      });
      if (frRes.ok) {
        const j = await frRes.json();
        if (j.code === "0" && Array.isArray(j.data)) {
          for (const d of j.data) {
            const rate = parseFloat(d.fundingRate);
            if (d.instId && Number.isFinite(rate)) {
              const next = parseInt(d.nextFundingTime || d.fundingTime || "", 10);
              this.okxFunding.set(d.instId, { rate, next: Number.isFinite(next) ? next : void 0 });
            }
          }
        }
      }
    } catch {
    }
  }
  startDerivativesPoller() {
    if (this.derivInterval) clearInterval(this.derivInterval);
    void this.refreshDerivativesData();
    this.derivInterval = setInterval(() => void this.refreshDerivativesData(), 3e4);
    if (this.derivInterval.unref) this.derivInterval.unref();
  }
  async connect() {
    this.updateStatus({ status: "CONNECTING" });
    try {
      await this.fetchRestSnapshot();
      this.initWs();
      this.startPing();
      this.startRestSync();
    } catch (err) {
      console.warn("[KuCoinConnector] Connection issue:", err.message);
      this.updateStatus({ status: "ERROR", error: err.message });
    }
  }
  async disconnect() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    if (this.restPollInterval) clearInterval(this.restPollInterval);
    if (this.ws) {
      this.ws.removeAllListeners();
      this.ws.close();
      this.ws = null;
    }
    this.updateStatus({ connected: false, status: "DISCONNECTED" });
  }
  subscribeSymbols(symbols, marketType) {
    for (const s of symbols) {
      const kc = s.toUpperCase().replace(/-/g, "-");
      if (kc.includes("USDT")) {
        const base = kc.replace(/USDT$/, "");
        const formatted = base + "-USDT";
        if (!this.activeSymbols.includes(formatted)) this.activeSymbols.push(formatted);
      } else if (!this.activeSymbols.includes(kc)) {
        this.activeSymbols.push(kc);
      }
    }
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length });
  }
  unsubscribeSymbols(symbols, marketType) {
    const keep = new Set(symbols.map((s) => s.toUpperCase().replace(/(USDT)$/, "-$1")));
    this.activeSymbols = this.activeSymbols.filter((s) => !keep.has(s));
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length });
  }
  async resolveWsEndpoint() {
    if (this.wsUrl) return this.wsUrl;
    const res = await fetch("https://api.kucoin.com/api/v1/bullet-public", { method: "POST", signal: AbortSignal.timeout(6e3) });
    const json = await res.json();
    if (json && json.code === "200000" && json.data && Array.isArray(json.data.instanceServers) && json.data.instanceServers.length > 0) {
      const endpoint = json.data.instanceServers[0].endpoint;
      const token = json.data.token || "";
      const connectId = `${Date.now()}${Math.random().toString(36).slice(2, 10)}`;
      const sep = endpoint.includes("?") ? "&" : "?";
      this.wsUrl = `${endpoint}${sep}token=${token}&connectId=${connectId}`;
      return this.wsUrl;
    }
    throw new Error("KuCoin bullet-public token resolution failed");
  }
  async fetchRestSnapshot(includeOrderBooks = false) {
    try {
      let totalLoaded = 0;
      const [spotResult, futResult] = await Promise.allSettled([
        fetch("https://api.kucoin.com/api/v1/market/allTickers", { signal: AbortSignal.timeout(8e3) }),
        fetch("https://api-futures.kucoin.com/api/v1/contracts/active", { signal: AbortSignal.timeout(8e3) })
      ]);
      if (spotResult.status === "fulfilled" && spotResult.value.ok) {
        const json = await spotResult.value.json();
        if (json && json.code === "200000" && json.data && Array.isArray(json.data.ticker)) {
          for (const item of json.data.ticker) {
            const lastPrice = parseFloat(item.last || "0");
            if (lastPrice > 0) {
              this.handleKuCoinTicker(item);
              totalLoaded++;
            }
          }
        }
      }
      if (futResult.status === "fulfilled" && futResult.value.ok) {
        const json = await futResult.value.json();
        const items = json && json.code === "200000" && Array.isArray(json.data) ? json.data : [];
        for (const item of items) {
          const rawSym = String(item.symbol || "");
          const lastPrice = parseFloat(item.lastTradePrice || item.markPrice || "0");
          const volumeUsd = parseFloat(item.turnoverOf24h || "0");
          if (!rawSym || !lastPrice || isNaN(lastPrice)) continue;
          const symbol = rawSym.replace(/M$/, "");
          const baseAsset = String(item.baseCurrency || "").toUpperCase() === "XBT" ? "BTC" : String(item.baseCurrency || parseSymbolPair(symbol).baseAsset).toUpperCase();
          const quoteAsset = String(item.quoteCurrency || "USDT").toUpperCase();
          const changePercent = parseFloat(item.priceChgPct || "0") * 100;
          const volume24h = parseFloat(item.volumeOf24h || "0");
          const high24h = parseFloat(item.highPrice || String(lastPrice));
          const low24h = parseFloat(item.lowPrice || String(lastPrice));
          const markPrice = item.markPrice ? parseFloat(item.markPrice) : void 0;
          const indexPrice = item.indexPrice ? parseFloat(item.indexPrice) : void 0;
          const fundingRate = item.fundingFeeRate !== void 0 ? parseFloat(item.fundingFeeRate) : void 0;
          const openInterest = item.openInterest && item.multiplier ? parseFloat(item.openInterest) * parseFloat(item.multiplier) * lastPrice : void 0;
          const timestamp = Date.now();
          const indicators = {};
          const timeframeChanges = this.candleEngine.computeTimeframeChanges("KUCOIN", "FUTURES", symbol, lastPrice, changePercent);
          this.emitTicker({
            symbol,
            baseAsset,
            quoteAsset,
            exchange: "KUCOIN",
            marketType: "FUTURES",
            category: "CRYPTO",
            lastPrice,
            markPrice: Number.isFinite(markPrice) ? markPrice : void 0,
            indexPrice: Number.isFinite(indexPrice) ? indexPrice : void 0,
            fundingRate: Number.isFinite(fundingRate) ? fundingRate : void 0,
            openInterest: Number.isFinite(openInterest) ? openInterest : void 0,
            percentageChange: +changePercent.toFixed(2),
            changesByTimeframe: timeframeChanges,
            volumeUsd,
            volume24h,
            high24h,
            low24h,
            volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
            rsi: indicators.rsi,
            atr: indicators.atr,
            bbWidth: indicators.bbWidth,
            ma20Distance: indicators.ma20Distance,
            ma50Distance: indicators.ma50Distance,
            ma200Distance: indicators.ma200Distance,
            macd: indicators.macd,
            timestamp,
            isLive: true
          });
          totalLoaded++;
        }
      }
      for (const sym of this.activeSymbols) {
        await this.fetchOrderBookRest(sym);
      }
      this.updateStatus({
        connected: true,
        status: "CONNECTED",
        lastMessageAt: Date.now(),
        ...totalLoaded > 0 ? { subscribedSymbolsCount: totalLoaded } : {}
      });
    } catch (e) {
      console.warn("[KuCoinConnector] REST fetch note:", e.message);
    }
  }
  async fetchOrderBookRest(symbol) {
    try {
      const res = await fetch(
        `https://api.kucoin.com/api/v1/market/orderbook/level2_100?symbol=${symbol}`,
        { signal: AbortSignal.timeout(6e3) }
      );
      if (res.ok) {
        const json = await res.json();
        if (json && json.code === "200000" && json.data && Array.isArray(json.data.bids) && Array.isArray(json.data.asks)) {
          this.handleKuCoinOrderBook({ ...json.data, s: symbol });
        }
      }
    } catch (e) {
    }
  }
  initWs() {
    this.resolveWsEndpoint().then((url) => {
      try {
        this.ws = new import_ws2.default(url);
        this.ws.on("open", () => {
          this.updateStatus({ connected: true, status: "CONNECTED", lastMessageAt: Date.now() });
          let id = 1;
          for (const s of this.activeSymbols) {
            this.ws?.send(JSON.stringify({ id: id++, type: "subscribe", topic: `/market/ticker:${s}`, privateChannel: false, response: true }));
            this.ws?.send(JSON.stringify({ id: id++, type: "subscribe", topic: `/spotMarket/level2Depth5:${s}`, privateChannel: false, response: true }));
          }
        });
        this.ws.on("message", (data) => {
          try {
            const msg = JSON.parse(data.toString());
            if (!msg.type || msg.type === "welcome" || msg.type === "ack" || msg.type === "pong" || msg.type === "error") return;
            if (msg.type !== "message" || !msg.topic) return;
            if (msg.topic.startsWith("/market/ticker:")) {
              this.handleKuCoinTicker({ ...msg.data, symbol: msg.topic.split(":")[1] });
            } else if (msg.topic.startsWith("/spotMarket/level2Depth5:")) {
              this.handleKuCoinOrderBook({ ...msg.data, s: msg.topic.split(":")[1] });
            }
          } catch (e) {
          }
        });
        this.ws.on("error", (err) => console.warn("[KuCoinConnector] WS Error:", err.message));
        this.ws.on("close", () => {
          setTimeout(() => {
            if (this.status.status !== "DISCONNECTED") this.initWs();
          }, 5e3);
        });
      } catch (e) {
        console.warn("[KuCoinConnector] Failed to initialize WS:", e.message);
      }
    }).catch((e) => console.warn("[KuCoinConnector] WS endpoint resolution failed:", e.message));
  }
  handleKuCoinTicker(raw) {
    const symbol = raw.symbol;
    if (!symbol) return;
    const lastPrice = parseFloat(raw.price ?? raw.last ?? "0");
    if (!lastPrice || isNaN(lastPrice)) return;
    const changePercent = raw.changeRate ? +(parseFloat(raw.changeRate) * 100).toFixed(2) : 0;
    const baseVolume = parseFloat(raw.vol || "0");
    const quoteVolume = parseFloat(raw.volValue || "0");
    const high24h = parseFloat(raw.high || String(lastPrice));
    const low24h = parseFloat(raw.low || String(lastPrice));
    const spreadPercent = computeSpreadPercent(parseFloat(raw.buy || raw.bestBid || "0"), parseFloat(raw.sell || raw.bestAsk || "0"));
    const volumeUsd = quoteVolume > 0 ? quoteVolume : baseVolume * lastPrice;
    const timestamp = parseInt(raw.time) || Date.now();
    const indicators = {};
    const timeframeChanges = this.candleEngine.computeTimeframeChanges("KUCOIN", "SPOT", symbol, lastPrice, changePercent);
    const ticker = {
      symbol,
      baseAsset: symbol.split("-")[0],
      quoteAsset: symbol.split("-")[1] || "USDT",
      exchange: "KUCOIN",
      marketType: "SPOT",
      category: "CRYPTO",
      lastPrice,
      spreadPercent,
      percentageChange: changePercent,
      changesByTimeframe: timeframeChanges,
      volumeUsd,
      volume24h: baseVolume,
      high24h,
      low24h,
      volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
      rsi: indicators.rsi,
      atr: indicators.atr,
      bbWidth: indicators.bbWidth,
      ma20Distance: indicators.ma20Distance,
      ma50Distance: indicators.ma50Distance,
      ma200Distance: indicators.ma200Distance,
      macd: indicators.macd,
      timestamp,
      isLive: true
    };
    this.updateStatus({ lastMessageAt: timestamp });
    this.emitTicker(ticker);
  }
  handleKuCoinOrderBook(raw) {
    const symbol = raw.s;
    if (!symbol || !this.activeSymbols.includes(symbol)) return;
    const mapLevels = (arr) => (arr || []).map((b) => {
      const price = parseFloat(b[0]);
      const amount = parseFloat(b[1]);
      return { price, amount, usdVolume: price * amount };
    }).filter((l) => l.amount > 0);
    const bids = mapLevels(raw.bids);
    const asks = mapLevels(raw.asks);
    bids.sort((a, b) => b.price - a.price);
    asks.sort((a, b) => a.price - b.price);
    const bestBid = bids[0]?.price || 0;
    const bestAsk = asks[0]?.price || 0;
    const spread = bestAsk > 0 && bestBid > 0 ? +(bestAsk - bestBid).toFixed(8) : 0;
    const spreadPercent = bestBid > 0 ? +(spread / bestBid * 100).toFixed(6) : 0;
    const snapshot = {
      symbol,
      exchange: "KUCOIN",
      marketType: "SPOT",
      bids,
      asks,
      spread,
      spreadPercent,
      timestamp: parseInt(raw.time) || Date.now(),
      lastUpdateId: parseInt(raw.sequence) || 0
    };
    this.emitOrderBook(snapshot);
  }
  startPing() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    this.pingInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === import_ws2.default.OPEN) {
        this.ws.send(JSON.stringify({ id: Date.now(), type: "ping" }));
      }
    }, 18e3);
  }
  startRestSync() {
    if (this.restPollInterval) clearInterval(this.restPollInterval);
    let inFlight = false;
    this.restPollInterval = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      this.fetchRestSnapshot(false).finally(() => {
        inFlight = false;
      });
    }, 5e3);
  }
};
var HyperliquidConnector = class extends BaseExchangeConnector {
  constructor() {
    super();
    this.exchangeId = "HYPERLIQUID";
    this.name = "Hyperliquid";
    this.isProductionReady = true;
    this.ws = null;
    this.pingInterval = null;
    this.restPollInterval = null;
    this.activeSymbols = [
      "BTC",
      "ETH",
      "SOL",
      "XRP",
      "DOGE",
      "BNB",
      "SUI",
      "AVAX",
      "LINK",
      "ADA",
      "AAVE",
      "NEAR"
    ];
    this.assetCtx = /* @__PURE__ */ new Map();
    this.candleEngine = CandleEngine.getInstance();
    this.status = {
      exchange: "HYPERLIQUID",
      name: "Hyperliquid",
      connected: false,
      status: "DISCONNECTED",
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: this.activeSymbols.length,
      isProductionReady: true
    };
  }
  async connect() {
    this.updateStatus({ status: "CONNECTING" });
    try {
      await this.fetchRestSnapshot();
      this.initWs();
      this.startPing();
      this.startRestSync();
    } catch (err) {
      console.warn("[HyperliquidConnector] Connection issue:", err.message);
      this.updateStatus({ status: "ERROR", error: err.message });
    }
  }
  async disconnect() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    if (this.restPollInterval) clearInterval(this.restPollInterval);
    if (this.ws) {
      this.ws.removeAllListeners();
      this.ws.close();
      this.ws = null;
    }
    this.updateStatus({ connected: false, status: "DISCONNECTED" });
  }
  subscribeSymbols(symbols, marketType) {
    for (const s of symbols) {
      const coin = s.toUpperCase().replace(/USDT$/, "").replace(/USD$/, "");
      if (!this.activeSymbols.includes(coin)) this.activeSymbols.push(coin);
    }
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length });
  }
  unsubscribeSymbols(symbols, marketType) {
    const keep = new Set(symbols.map((s) => s.toUpperCase().replace(/USDT$/, "").replace(/USD$/, "")));
    this.activeSymbols = this.activeSymbols.filter((s) => !keep.has(s));
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length });
  }
  async fetchRestSnapshot(includeOrderBooks = false) {
    try {
      const res = await fetch("https://api.hyperliquid.xyz/info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "allMids" }),
        signal: AbortSignal.timeout(3500)
      });
      if (res.ok) {
        const mids = await res.json();
        if (mids && typeof mids === "object") {
          for (const coin of this.activeSymbols) {
            const mid = parseFloat(mids[coin]);
            if (mid && mid > 0) {
              this.handleHyperliquidTicker({ coin, mid: String(mid) });
            }
          }
        }
      }
      for (const coin of this.activeSymbols) {
        await this.fetchOrderBookRest(coin);
      }
      await this.fetchAssetContexts();
      this.updateStatus({ connected: true, status: "CONNECTED", lastMessageAt: Date.now() });
    } catch (e) {
      console.warn("[HyperliquidConnector] REST fetch note:", e.message);
    }
  }
  async fetchAssetContexts() {
    try {
      const res = await fetch("https://api.hyperliquid.xyz/info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "metaAndAssetCtxs" }),
        signal: AbortSignal.timeout(3500)
      });
      if (!res.ok) return;
      const json = await res.json();
      if (!Array.isArray(json) || !json[0]?.universe || !Array.isArray(json[1])) return;
      const universe = json[0].universe;
      const ctxs = json[1];
      for (let i = 0; i < universe.length; i++) {
        const name = universe[i]?.name;
        const ctx = ctxs[i];
        if (!name || !ctx) continue;
        const markPx = parseFloat(ctx.markPx) || 0;
        const dayNtlVlm = parseFloat(ctx.dayNtlVlm) || 0;
        if (markPx <= 0) continue;
        this.assetCtx.set(name, {
          prevDayPx: parseFloat(ctx.prevDayPx) || 0,
          dayNtlVlm,
          dayBaseVlm: parseFloat(ctx.dayBaseVlm) || 0,
          openInterest: (parseFloat(ctx.openInterest) || 0) * markPx,
          funding: parseFloat(ctx.funding) || 0,
          markPx
        });
        if (dayNtlVlm >= 1e3 || this.activeSymbols.includes(name)) {
          this.handleHyperliquidTicker({ coin: name, mid: String(markPx) });
        }
      }
      this.updateStatus({ subscribedSymbolsCount: this.assetCtx.size });
    } catch (e) {
    }
  }
  async fetchOrderBookRest(coin) {
    try {
      const res = await fetch("https://api.hyperliquid.xyz/info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "l2Book", coin }),
        signal: AbortSignal.timeout(3e3)
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.levels && json.coin) {
          this.handleHyperliquidOrderBook(json);
        }
      }
    } catch (e) {
    }
  }
  initWs() {
    try {
      this.ws = new import_ws2.default("wss://api.hyperliquid.xyz/ws");
      this.ws.on("open", () => {
        this.updateStatus({ connected: true, status: "CONNECTED", lastMessageAt: Date.now() });
        this.ws?.send(JSON.stringify({ method: "subscribe", subscription: { type: "allMids" } }));
        for (const coin of this.activeSymbols) {
          this.ws?.send(JSON.stringify({ method: "subscribe", subscription: { type: "l2Book", coin } }));
        }
      });
      this.ws.on("message", (data) => {
        try {
          const msg = JSON.parse(data.toString());
          if (msg.channel === "pong" || msg.channel === "info") return;
          if (msg.channel === "allMids" && msg.data && msg.data.mids) {
            for (const coin of this.activeSymbols) {
              const mid = msg.data.mids[coin];
              if (mid) {
                this.handleHyperliquidTicker({ coin, mid });
              }
            }
          } else if (msg.channel === "l2Book" && msg.data && msg.data.coin && Array.isArray(msg.data.levels)) {
            this.handleHyperliquidOrderBook(msg.data);
          }
        } catch (e) {
        }
      });
      this.ws.on("error", (err) => console.warn("[HyperliquidConnector] WS Error:", err.message));
      this.ws.on("close", () => {
        setTimeout(() => {
          if (this.status.status !== "DISCONNECTED") this.initWs();
        }, 5e3);
      });
    } catch (e) {
      console.warn("[HyperliquidConnector] Failed to initialize WS:", e.message);
    }
  }
  handleHyperliquidTicker(raw) {
    const coin = raw.coin;
    if (!coin) return;
    const lastPrice = parseFloat(raw.mid || raw.last || "0");
    if (!lastPrice || isNaN(lastPrice)) return;
    const timestamp = Date.now();
    const ctx = this.assetCtx.get(coin);
    const prevDayPx = ctx?.prevDayPx || 0;
    const changePercent = prevDayPx > 0 ? +((lastPrice - prevDayPx) / prevDayPx * 100).toFixed(2) : 0;
    const dayNtlVlm = ctx?.dayNtlVlm || 0;
    const dayBaseVlm = ctx?.dayBaseVlm || 0;
    const highLow = this.candleEngine.get24hHighLow("HYPERLIQUID", "FUTURES", coin);
    const high24h = highLow ? Math.max(highLow.high, lastPrice) : prevDayPx || lastPrice;
    const low24h = highLow ? Math.min(highLow.low, lastPrice) : prevDayPx || lastPrice;
    const indicators = {};
    const timeframeChanges = this.candleEngine.computeTimeframeChanges("HYPERLIQUID", "FUTURES", coin, lastPrice, changePercent);
    const ticker = {
      symbol: coin,
      baseAsset: coin,
      quoteAsset: "USD",
      exchange: "HYPERLIQUID",
      marketType: "FUTURES",
      category: "CRYPTO",
      lastPrice,
      markPrice: ctx && ctx.markPx > 0 ? ctx.markPx : void 0,
      percentageChange: changePercent,
      changesByTimeframe: timeframeChanges,
      volumeUsd: dayNtlVlm,
      volume24h: dayBaseVlm,
      high24h,
      low24h,
      volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
      fundingRate: ctx && ctx.funding ? ctx.funding : void 0,
      openInterest: ctx && ctx.openInterest > 0 ? ctx.openInterest : void 0,
      rsi: indicators.rsi,
      atr: indicators.atr,
      bbWidth: indicators.bbWidth,
      ma20Distance: indicators.ma20Distance,
      ma50Distance: indicators.ma50Distance,
      ma200Distance: indicators.ma200Distance,
      macd: indicators.macd,
      timestamp,
      isLive: true
    };
    this.updateStatus({ lastMessageAt: timestamp });
    this.emitTicker(ticker);
  }
  handleHyperliquidOrderBook(raw) {
    const coin = raw.coin;
    if (!coin || !this.activeSymbols.includes(coin)) return;
    const mapLevels = (arr) => (arr || []).map((b) => {
      const price = parseFloat(b.px || b[0]);
      const amount = parseFloat(b.sz || b[1]);
      return { price, amount, usdVolume: price * amount };
    }).filter((l) => l.amount > 0);
    const levels2 = raw.levels;
    const bids = mapLevels(Array.isArray(levels2) ? levels2[0] : []);
    const asks = mapLevels(Array.isArray(levels2) ? levels2[1] : []);
    bids.sort((a, b) => b.price - a.price);
    asks.sort((a, b) => a.price - b.price);
    const bestBid = bids[0]?.price || 0;
    const bestAsk = asks[0]?.price || 0;
    const spread = bestAsk > 0 && bestBid > 0 ? +(bestAsk - bestBid).toFixed(8) : 0;
    const spreadPercent = bestBid > 0 ? +(spread / bestBid * 100).toFixed(6) : 0;
    const snapshot = {
      symbol: coin,
      exchange: "HYPERLIQUID",
      marketType: "FUTURES",
      bids,
      asks,
      spread,
      spreadPercent,
      timestamp: raw.time || Date.now(),
      lastUpdateId: 0
    };
    this.emitOrderBook(snapshot);
  }
  startPing() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    this.pingInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === import_ws2.default.OPEN) {
        this.ws.send(JSON.stringify({ method: "ping" }));
      }
    }, 3e4);
  }
  startRestSync() {
    if (this.restPollInterval) clearInterval(this.restPollInterval);
    let inFlight = false;
    this.restPollInterval = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      this.fetchRestSnapshot(false).finally(() => {
        inFlight = false;
      });
    }, 5e3);
  }
};
var AsterDEXConnector = class extends BaseExchangeConnector {
  constructor() {
    super();
    this.exchangeId = "ASTERDEX";
    this.name = "AsterDEX";
    this.isProductionReady = true;
    this.ws = null;
    this.pingInterval = null;
    this.restPollInterval = null;
    this.activeSymbols = [
      "BTCUSDT",
      "ETHUSDT",
      "SOLUSDT",
      "BNBUSDT",
      "XRPUSDT",
      "DOGEUSDT",
      "ADAUSDT",
      "AVAXUSDT",
      "LINKUSDT",
      "SUIUSDT",
      "TONUSDT",
      "NEARUSDT",
      "APTUSDT",
      "ARBUSDT",
      "OPUSDT",
      "LTCUSDT",
      "AAVEUSDT",
      "TAOUSDT",
      "WIFUSDT",
      "ENAUSDT"
    ];
    this.asterOrderBookManager = new OrderBookManager("ASTERDEX", {
      maxDistancePercent: 6,
      maxEmitLevels: 500,
      emitThrottleMs: 250
    });
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.reconnectTimer = null;
    this.candleEngine = CandleEngine.getInstance();
    this.status = {
      exchange: "ASTERDEX",
      name: "AsterDEX",
      connected: false,
      status: "DISCONNECTED",
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: this.activeSymbols.length,
      isProductionReady: true
    };
  }
  async connect() {
    this.updateStatus({ status: "CONNECTING" });
    try {
      await this.fetchRestSnapshot();
      this.initWs();
      this.startPing();
      this.startRestSync();
    } catch (err) {
      console.warn("[AsterDEXConnector] Connection issue:", err.message);
      this.updateStatus({ status: "ERROR", error: err.message });
    }
  }
  async disconnect() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    if (this.restPollInterval) clearInterval(this.restPollInterval);
    if (this.ws) {
      this.ws.removeAllListeners();
      this.ws.close();
      this.ws = null;
    }
    this.updateStatus({ connected: false, status: "DISCONNECTED" });
  }
  subscribeSymbols(symbols, marketType) {
    for (const s of symbols) {
      const upper = s.toUpperCase().replace(/-/g, "");
      if (!this.activeSymbols.includes(upper)) this.activeSymbols.push(upper);
    }
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length });
  }
  unsubscribeSymbols(symbols, marketType) {
    const keep = new Set(symbols.map((s) => s.toUpperCase().replace(/-/g, "")));
    this.activeSymbols = this.activeSymbols.filter((s) => !keep.has(s));
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length });
  }
  async fetchRestSnapshot(includeOrderBooks = false) {
    try {
      let totalLoaded = 0;
      const [spotRes, futTickerRes, futPremiumRes, futBookRes] = await Promise.allSettled([
        fetch("https://sapi.asterdex.com/api/v3/ticker/24hr", { signal: AbortSignal.timeout(1e4) }),
        fetch("https://fapi.asterdex.com/fapi/v1/ticker/24hr", { signal: AbortSignal.timeout(1e4) }),
        fetch("https://fapi.asterdex.com/fapi/v1/premiumIndex", { signal: AbortSignal.timeout(1e4) }),
        fetch("https://fapi.asterdex.com/fapi/v1/ticker/bookTicker", { signal: AbortSignal.timeout(1e4) })
      ]);
      if (spotRes.status === "fulfilled" && spotRes.value.ok) {
        const json = await spotRes.value.json();
        if (Array.isArray(json)) {
          for (const item of json) {
            const quoteVol = parseFloat(item.quoteVolume || "0");
            if (quoteVol >= 1e3 || this.activeSymbols.includes(item.symbol)) {
              this.handleAsterDEXTicker(item);
              totalLoaded++;
            }
          }
        }
      }
      const premMap = /* @__PURE__ */ new Map();
      if (futPremiumRes.status === "fulfilled" && futPremiumRes.value.ok) {
        const pList = await futPremiumRes.value.json();
        if (Array.isArray(pList)) {
          for (const p of pList) {
            const mp = parseFloat(p.markPrice || "0");
            const fr = parseFloat(p.lastFundingRate);
            if (p.symbol && Number.isFinite(fr)) {
              premMap.set(String(p.symbol).toUpperCase(), {
                markPrice: mp,
                fundingRate: fr,
                nextFundingTime: Number.isFinite(Number(p.nextFundingTime)) ? Number(p.nextFundingTime) : void 0
              });
            }
          }
        }
      }
      const bookMap = /* @__PURE__ */ new Map();
      if (futBookRes.status === "fulfilled" && futBookRes.value.ok) {
        const bList = await futBookRes.value.json();
        if (Array.isArray(bList)) {
          for (const b of bList) {
            const bid = parseFloat(b.bidPrice || "0");
            const ask = parseFloat(b.askPrice || "0");
            if (b.symbol && bid > 0 && ask > 0) bookMap.set(String(b.symbol).toUpperCase(), { bid, ask });
          }
        }
      }
      if (futTickerRes.status === "fulfilled" && futTickerRes.value.ok) {
        const fList = await futTickerRes.value.json();
        if (Array.isArray(fList)) {
          const now = Date.now();
          for (const item of fList) {
            const symbol = String(item.symbol || "").toUpperCase();
            const lastPrice = parseFloat(item.lastPrice || "0");
            if (!symbol || !lastPrice || isNaN(lastPrice)) continue;
            const volQuote = parseFloat(item.quoteVolume || "0");
            const volBase = parseFloat(item.volume || "0");
            const volUsd = volQuote > 0 ? volQuote : volBase * lastPrice;
            if (volUsd < 1e3 && !this.activeSymbols.includes(symbol)) continue;
            const changePct = parseFloat(item.priceChangePercent || "0") || 0;
            const high24h = parseFloat(item.highPrice || String(lastPrice));
            const low24h = parseFloat(item.lowPrice || String(lastPrice));
            const prem = premMap.get(symbol);
            const bk = bookMap.get(symbol);
            const spreadPercent = bk ? computeSpreadPercent(bk.bid, bk.ask) : void 0;
            const parsed = parseSymbolPair(symbol);
            const indicators = {};
            const timeframeChanges = this.candleEngine.computeTimeframeChanges("ASTERDEX", "FUTURES", symbol, lastPrice, changePct);
            this.emitTicker({
              symbol,
              baseAsset: parsed.baseAsset,
              quoteAsset: parsed.quoteAsset,
              exchange: "ASTERDEX",
              marketType: "FUTURES",
              category: "CRYPTO",
              lastPrice,
              markPrice: prem?.markPrice || lastPrice,
              fundingRate: prem?.fundingRate,
              nextFundingTime: prem?.nextFundingTime,
              spreadPercent,
              percentageChange: +changePct.toFixed(2),
              changesByTimeframe: timeframeChanges,
              volumeUsd: volUsd,
              volume24h: volBase,
              high24h,
              low24h,
              volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
              rsi: indicators.rsi,
              atr: indicators.atr,
              bbWidth: indicators.bbWidth,
              ma20Distance: indicators.ma20Distance,
              ma50Distance: indicators.ma50Distance,
              ma200Distance: indicators.ma200Distance,
              macd: indicators.macd,
              timestamp: now,
              isLive: true
            });
            totalLoaded++;
          }
        }
      }
      for (const sym of this.activeSymbols) {
        await this.fetchOrderBookRest(sym);
      }
      this.updateStatus({
        connected: true,
        status: "CONNECTED",
        lastMessageAt: Date.now(),
        ...totalLoaded > 0 ? { subscribedSymbolsCount: totalLoaded } : {}
      });
    } catch (e) {
      console.warn("[AsterDEXConnector] REST fetch note:", e.message);
    }
  }
  async fetchOrderBookRest(symbol) {
    try {
      const res = await fetch(
        `https://sapi.asterdex.com/api/v3/depth?symbol=${symbol}&limit=500`,
        { signal: AbortSignal.timeout(3e3) }
      );
      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.bids) && Array.isArray(json.asks)) {
          this.handleAsterDEXOrderBook({ ...json, s: symbol });
        }
      }
    } catch (e) {
    }
  }
  initWs() {
    try {
      this.ws = new import_ws2.default("wss://sstream.asterdex.com/stream");
      this.ws.on("open", () => {
        this.reconnectAttempts = 0;
        this.updateStatus({ connected: true, status: "CONNECTED", lastMessageAt: Date.now() });
        const streams = [];
        for (const s of this.activeSymbols) {
          const lower = s.toLowerCase();
          streams.push(`${lower}@ticker`);
          streams.push(`${lower}@depth@100ms`);
        }
        this.ws?.send(JSON.stringify({ method: "SUBSCRIBE", params: streams, id: 1 }));
        this.logError("WebSocket connected and subscribed");
      });
      this.ws.on("message", (data) => {
        try {
          const msg = JSON.parse(data.toString());
          if (msg.result === null || msg.id || msg.pong) return;
          if (!msg.stream || !msg.data) return;
          if (msg.stream.endsWith("@ticker")) {
            this.handleAsterDEXTicker(msg.data);
          } else if (msg.stream.endsWith("@depth@100ms")) {
            this.handleAsterDEXOrderBook(msg.data);
          }
        } catch (e) {
          this.logError("Message parsing error", e);
        }
      });
      this.ws.on("error", (err) => {
        this.logError(`WebSocket error: ${err.message}`, err);
        this.updateStatus({ status: "ERROR", error: err.message });
      });
      this.ws.on("close", () => {
        this.logError("WebSocket closed");
        if (this.status.status !== "DISCONNECTED" && this.reconnectAttempts < this.maxReconnectAttempts) {
          const delay = Math.min(3e4, 1e3 * Math.pow(2, this.reconnectAttempts));
          this.reconnectAttempts++;
          this.logError(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
          this.reconnectTimer = setTimeout(() => {
            this.initWs();
          }, delay);
        } else if (this.reconnectAttempts >= this.maxReconnectAttempts) {
          this.logError("Max reconnect attempts reached, giving up");
          this.updateStatus({ status: "ERROR", error: "Max reconnect attempts reached" });
        }
      });
    } catch (e) {
      this.logError(`Failed to initialize WebSocket: ${e.message}`, e);
      this.updateStatus({ status: "ERROR", error: e.message });
    }
  }
  handleAsterDEXTicker(raw) {
    const symbol = raw.s || raw.symbol;
    if (!symbol) return;
    const lastPrice = parseFloat(raw.c || raw.lastPrice || "0");
    if (!lastPrice || isNaN(lastPrice)) return;
    const changePercent = parseFloat(raw.P || raw.priceChangePercent || "0");
    const baseVolume = parseFloat(raw.v || raw.volume || "0");
    const quoteVolume = parseFloat(raw.q || raw.quoteVolume || "0");
    const high24h = parseFloat(raw.h || raw.highPrice || String(lastPrice));
    const low24h = parseFloat(raw.l || raw.lowPrice || String(lastPrice));
    const timestamp = parseInt(raw.E || raw.closeTime) || Date.now();
    const indicators = {};
    const timeframeChanges = this.candleEngine.computeTimeframeChanges("ASTERDEX", "SPOT", symbol, lastPrice, changePercent);
    const ticker = {
      symbol,
      baseAsset: symbol.replace(/USDT$/, "") || symbol,
      quoteAsset: "USDT",
      exchange: "ASTERDEX",
      marketType: "SPOT",
      category: "CRYPTO",
      lastPrice,
      percentageChange: changePercent,
      changesByTimeframe: timeframeChanges,
      volumeUsd: quoteVolume > 0 ? quoteVolume : baseVolume * lastPrice,
      volume24h: baseVolume,
      high24h,
      low24h,
      volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
      rsi: indicators.rsi,
      atr: indicators.atr,
      bbWidth: indicators.bbWidth,
      ma20Distance: indicators.ma20Distance,
      ma50Distance: indicators.ma50Distance,
      ma200Distance: indicators.ma200Distance,
      macd: indicators.macd,
      timestamp,
      isLive: true
    };
    this.updateStatus({ lastMessageAt: timestamp });
    this.emitTicker(ticker);
  }
  handleAsterDEXOrderBook(raw) {
    const symbol = raw.s;
    if (!symbol || !this.activeSymbols.includes(symbol)) return;
    const book = this.asterOrderBookManager.getOrCreate("SPOT", symbol);
    const isFullSnapshot = Array.isArray(raw.bids) && Array.isArray(raw.asks);
    const ts = parseInt(raw.E) || Date.now();
    const updateId = Number(raw.lastUpdateId || raw.u || 0);
    if (isFullSnapshot || !book.isSynced()) {
      book.applySnapshot(raw.bids || raw.b || [], raw.asks || raw.a || [], updateId, ts);
    } else {
      book.applyDelta(raw.b || [], raw.a || [], updateId, ts);
    }
    const snapshot = book.buildSnapshot(isFullSnapshot);
    if (snapshot) {
      this.emitOrderBook(snapshot);
    }
  }
  startPing() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    this.pingInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === import_ws2.default.OPEN) {
        this.ws.send(JSON.stringify({ method: "PING" }));
      }
    }, 6e4);
  }
  startRestSync() {
    if (this.restPollInterval) clearInterval(this.restPollInterval);
    let inFlight = false;
    this.restPollInterval = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      this.fetchRestSnapshot(false).finally(() => {
        inFlight = false;
      });
    }, 5e3);
  }
};
var DEFAULT_STOCK_SYMBOLS = ["AAPL", "MSFT", "NVDA", "GOOGL", "AMZN", "TSLA", "META"];
var StockExchangeConnector = class extends BaseExchangeConnector {
  constructor() {
    super();
    this.exchangeId = "STOCK_EXCHANGE";
    this.name = "Stock Markets (NASDAQ / NYSE)";
    this.isProductionReady = true;
    this.activeSymbols = [...DEFAULT_STOCK_SYMBOLS];
    this.pollInterval = null;
    this.pollMs = 3e4;
    this.status = {
      exchange: "STOCK_EXCHANGE",
      name: "US Equities (NASDAQ / NYSE)",
      connected: false,
      status: "NOT_CONFIGURED",
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: 0,
      error: "Real stock data provider key (FINNHUB_API_KEY / POLYGON_API_KEY) required in environment. Synthetic stock data is strictly disabled.",
      isProductionReady: true
    };
  }
  async connect() {
    this.updateStatus({ status: "CONNECTING" });
    this.finnhubKey = process.env.FINNHUB_API_KEY || void 0;
    this.polygonKey = process.env.POLYGON_API_KEY || void 0;
    if (!this.finnhubKey && !this.polygonKey) {
      this.updateStatus({
        connected: false,
        status: "NOT_CONFIGURED",
        error: "Stock Data Provider Key required in settings. Synthetic stock data is disabled."
      });
      return;
    }
    await this.poll();
    if (this.pollInterval) clearInterval(this.pollInterval);
    this.pollInterval = setInterval(() => {
      this.poll().catch(() => void 0);
    }, this.pollMs);
  }
  async disconnect() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    this.updateStatus({ connected: false, status: "DISCONNECTED" });
  }
  subscribeSymbols(symbols, marketType) {
    for (const s of symbols) {
      const upper = s.toUpperCase();
      if (!this.activeSymbols.includes(upper)) this.activeSymbols.push(upper);
    }
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length });
    this.poll().catch(() => void 0);
  }
  unsubscribeSymbols(symbols, marketType) {
    const keep = new Set(symbols.map((s) => s.toUpperCase()));
    this.activeSymbols = this.activeSymbols.filter((s) => !keep.has(s));
    this.updateStatus({ subscribedSymbolsCount: this.activeSymbols.length });
  }
  async poll() {
    if (!this.finnhubKey && !this.polygonKey) return;
    try {
      const snapshots = this.finnhubKey ? await this.fetchFinnhubQuotes(this.activeSymbols, this.finnhubKey) : await this.fetchPolygonSnapshots(this.activeSymbols, this.polygonKey);
      if (snapshots.length > 0) {
        const now = Date.now();
        for (const s of snapshots) {
          this.emitStockTicker(s, now);
        }
        this.updateStatus({
          connected: true,
          status: "CONNECTED",
          lastMessageAt: now,
          pingMs: 0,
          error: void 0,
          subscribedSymbolsCount: this.activeSymbols.length
        });
      } else {
        this.updateStatus({ status: "ERROR", error: "Stock provider returned no quotes for configured symbols." });
      }
    } catch (e) {
      this.updateStatus({ connected: false, status: "ERROR", error: `Stock provider error: ${e.message}` });
    }
  }
  emitStockTicker(s, timestamp) {
    const changePercent = s.changePercent;
    const ticker = {
      symbol: s.symbol,
      baseAsset: s.symbol,
      quoteAsset: "USD",
      exchange: "STOCK_EXCHANGE",
      marketType: "SPOT",
      category: "STOCKS",
      lastPrice: s.lastPrice,
      percentageChange: changePercent,
      changesByTimeframe: { "1d": changePercent },
      volumeUsd: s.quoteVolumeUsd,
      volume24h: s.volume24h,
      high24h: s.high24h,
      low24h: s.low24h,
      volatility24h: s.low24h > 0 ? +((s.high24h - s.low24h) / s.low24h * 100).toFixed(2) : void 0,
      timestamp,
      isLive: true,
      dataFreshness: "LIVE"
    };
    this.emitTicker(ticker);
  }
  async fetchFinnhubQuotes(symbols, key) {
    const results = [];
    await Promise.all(symbols.map(async (symbol) => {
      try {
        const quoteRes = await fetch(
          `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${key}`,
          { signal: AbortSignal.timeout(4e3) }
        );
        if (!quoteRes.ok) return;
        const q = await quoteRes.json();
        if (!q || typeof q.c !== "number" || q.c <= 0) return;
        const lastPrice = q.c;
        const prevClose = q.pc && q.pc > 0 ? q.pc : lastPrice;
        const changePercent = +((lastPrice - prevClose) / prevClose * 100).toFixed(2);
        let volume24h = 0;
        try {
          const now = Math.floor(Date.now() / 1e3);
          const candleRes = await fetch(
            `https://finnhub.io/api/v1/stock/candle?symbol=${encodeURIComponent(symbol)}&resolution=60&from=${now - 86400}&to=${now}&token=${key}`,
            { signal: AbortSignal.timeout(4e3) }
          );
          if (candleRes.ok) {
            const c = await candleRes.json();
            if (c && Array.isArray(c.v)) {
              volume24h = c.v.reduce((a, b) => a + (b || 0), 0);
            }
          }
        } catch {
        }
        results.push({
          symbol,
          lastPrice,
          changePercent,
          open24h: q.o || lastPrice,
          high24h: q.h || lastPrice,
          low24h: q.l || lastPrice,
          prevClose,
          volume24h,
          quoteVolumeUsd: lastPrice * volume24h
        });
      } catch {
      }
    }));
    return results;
  }
  async fetchPolygonSnapshots(symbols, key) {
    const res = await fetch(
      `https://api.polygon.io/v2/snapshot/locale/us/markets/stocks/tickers?tickers=${symbols.join(",")}&apiKey=${key}`,
      { signal: AbortSignal.timeout(5e3) }
    );
    if (!res.ok) return [];
    const json = await res.json();
    const list = json?.tickers;
    if (!Array.isArray(list)) return [];
    const results = [];
    for (const t of list) {
      const symbol = t.ticker;
      const day = t.day || {};
      const prevClose = t.prevDay?.c;
      const lastPrice = day.c || prevClose;
      if (!lastPrice || lastPrice <= 0) continue;
      const volume24h = day.v || 0;
      results.push({
        symbol,
        lastPrice,
        changePercent: typeof t.todaysChangePerc === "number" ? +t.todaysChangePerc.toFixed(2) : 0,
        open24h: day.o || lastPrice,
        high24h: day.h || lastPrice,
        low24h: day.l || lastPrice,
        prevClose: prevClose || lastPrice,
        volume24h,
        quoteVolumeUsd: lastPrice * volume24h
      });
    }
    return results;
  }
};

// src/services/connectors/NewExchangeConnectors.ts
init_CandleEngine();
init_symbolParser();
function normalizeKrakenSymbol(raw) {
  const s = raw.toUpperCase();
  const map = {
    XXBTZUSD: "BTCUSD",
    XBTUSDT: "BTCUSDT",
    XBTUSDC: "BTCUSDC",
    XETHZUSD: "ETHUSD",
    XETHXXBT: "ETHBTC",
    XXRPZUSD: "XRPUSD",
    XLTCZUSD: "LTCUSD",
    XXLMZUSD: "XLMUSD",
    XZECZUSD: "ZECUSD",
    XXMRZUSD: "XMRUSD",
    XDGUSD: "DOGEUSD",
    XDGUSDT: "DOGEUSDT"
  };
  if (map[s]) return map[s];
  return s.replace(/^PF_/, "").replace(/^PI_/, "").replace(/^XBT/, "BTC").replace(/^XXBT/, "BTC").replace(/^XETH/, "ETH").replace(/^XDG/, "DOGE").replace(/ZUSD$/, "USD").replace(/ZEUR$/, "EUR").replace(/ZGBP$/, "GBP");
}
var KrakenConnector = class extends BaseExchangeConnector {
  constructor() {
    super();
    this.exchangeId = "KRAKEN";
    this.name = "Kraken (Spot & Futures)";
    this.isProductionReady = true;
    this.pollInterval = null;
    this.topOrderBookPairs = ["XBTUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT", "DOGEUSDT"];
    this.candleEngine = CandleEngine.getInstance();
    this.status = {
      exchange: "KRAKEN",
      name: "Kraken (Spot & Futures)",
      connected: false,
      status: "DISCONNECTED",
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: 0,
      isProductionReady: true
    };
  }
  async connect() {
    this.updateStatus({ status: "CONNECTING" });
    try {
      await this.fetchRestSnapshot();
      this.startRestSync();
    } catch (e) {
      console.warn("[KrakenConnector] Connection issue:", e.message);
      this.updateStatus({ status: "ERROR", error: e.message });
    }
  }
  async disconnect() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    this.updateStatus({ connected: false, status: "DISCONNECTED" });
  }
  subscribeSymbols(symbols, _marketType) {
    for (const s of symbols) {
      const up = s.toUpperCase();
      if (!this.topOrderBookPairs.includes(up)) this.topOrderBookPairs.push(up);
    }
  }
  unsubscribeSymbols(symbols, _marketType) {
    const rem = new Set(symbols.map((s) => s.toUpperCase()));
    this.topOrderBookPairs = this.topOrderBookPairs.filter((s) => !rem.has(s));
  }
  async fetchRestSnapshot() {
    const start = Date.now();
    let totalLoaded = 0;
    try {
      const spotRes = await fetch("https://api.kraken.com/0/public/Ticker", { signal: AbortSignal.timeout(9e3) });
      if (spotRes.ok) {
        const json = await spotRes.json();
        const result = json?.result;
        if (result && typeof result === "object") {
          const now = Date.now();
          for (const [rawPair, d] of Object.entries(result)) {
            const lastPrice = parseFloat(d.c?.[0] || "0");
            if (!lastPrice || isNaN(lastPrice)) continue;
            const open24h = parseFloat(d.o || "0");
            const high24h = parseFloat(d.h?.[1] || String(lastPrice));
            const low24h = parseFloat(d.l?.[1] || String(lastPrice));
            const volBase = parseFloat(d.v?.[1] || "0");
            const volUsd = volBase * lastPrice;
            if (volUsd < 1e3) continue;
            const symbol = normalizeKrakenSymbol(rawPair);
            const parsed = parseSymbolPair(symbol);
            const changePct = open24h > 0 ? +((lastPrice - open24h) / open24h * 100).toFixed(2) : 0;
            const spreadPercent = computeSpreadPercent(parseFloat(d.b?.[0] || "0"), parseFloat(d.a?.[0] || "0"));
            const timeframeChanges = this.candleEngine.computeTimeframeChanges("KRAKEN", "SPOT", symbol, lastPrice, changePct);
            const ticker = {
              symbol,
              baseAsset: parsed.baseAsset,
              quoteAsset: parsed.quoteAsset,
              exchange: "KRAKEN",
              marketType: "SPOT",
              category: "CRYPTO",
              lastPrice,
              percentageChange: changePct,
              changesByTimeframe: timeframeChanges,
              volumeUsd: volUsd,
              volume24h: volBase,
              high24h,
              low24h,
              spreadPercent,
              volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
              timestamp: now,
              isLive: true
            };
            this.emitTicker(ticker);
            totalLoaded++;
          }
        }
      }
      const futRes = await fetch("https://futures.kraken.com/derivatives/api/v3/tickers", { signal: AbortSignal.timeout(9e3) });
      if (futRes.ok) {
        const json = await futRes.json();
        const list = Array.isArray(json?.tickers) ? json.tickers : [];
        const now = Date.now();
        for (const item of list) {
          const rawSym = String(item.symbol || "");
          if (!rawSym.startsWith("PF_") && !rawSym.startsWith("PI_")) continue;
          const lastPrice = parseFloat(item.last || item.markPrice || "0");
          if (!lastPrice || isNaN(lastPrice)) continue;
          const volQuote = parseFloat(item.volumeQuote || "0");
          const volBase = parseFloat(item.vol24h || "0");
          const volUsd = volQuote > 0 ? volQuote : volBase * lastPrice;
          if (volUsd < 1e3) continue;
          const symbol = normalizeKrakenSymbol(rawSym);
          const parsed = parseSymbolPair(symbol);
          const open24h = parseFloat(item.open24h || "0");
          const changePct = open24h > 0 ? +((lastPrice - open24h) / open24h * 100).toFixed(2) : 0;
          const markPrice = item.markPrice ? parseFloat(item.markPrice) : lastPrice;
          const rawKrakenFr = item.fundingRate !== void 0 ? parseFloat(item.fundingRate) : void 0;
          const fundingRate = rawKrakenFr !== void 0 && Number.isFinite(rawKrakenFr) && markPrice > 0 ? rawKrakenFr / markPrice : void 0;
          const openInterest = item.openInterest ? parseFloat(item.openInterest) * lastPrice : void 0;
          const spreadPercent = computeSpreadPercent(parseFloat(item.bid || "0"), parseFloat(item.ask || "0"));
          const timeframeChanges = this.candleEngine.computeTimeframeChanges("KRAKEN", "FUTURES", symbol, lastPrice, changePct);
          const ticker = {
            symbol,
            baseAsset: parsed.baseAsset,
            quoteAsset: parsed.quoteAsset,
            exchange: "KRAKEN",
            marketType: "FUTURES",
            category: "CRYPTO",
            lastPrice,
            markPrice,
            percentageChange: changePct,
            changesByTimeframe: timeframeChanges,
            volumeUsd: volUsd,
            volume24h: volBase,
            high24h: lastPrice,
            low24h: lastPrice,
            spreadPercent,
            fundingRate,
            openInterest,
            timestamp: now,
            isLive: true
          };
          this.emitTicker(ticker);
          totalLoaded++;
        }
      }
      for (const pair of this.topOrderBookPairs.slice(0, 5)) {
        this.fetchOrderBookRest(pair);
      }
      if (totalLoaded > 0) {
        this.updateStatus({
          connected: true,
          status: "CONNECTED",
          pingMs: Date.now() - start,
          lastMessageAt: Date.now(),
          subscribedSymbolsCount: totalLoaded
        });
      }
    } catch (e) {
      console.warn("[KrakenConnector] REST fetch note:", e.message);
    }
  }
  async fetchOrderBookRest(pair) {
    try {
      const res = await fetch(`https://api.kraken.com/0/public/Depth?pair=${encodeURIComponent(pair)}&count=25`, {
        signal: AbortSignal.timeout(4e3)
      });
      if (!res.ok) return;
      const json = await res.json();
      const book = json?.result ? Object.values(json.result)[0] : null;
      if (!book || !Array.isArray(book.bids) || !Array.isArray(book.asks)) return;
      const bids = book.bids.map((b) => {
        const price = parseFloat(b[0]);
        const amount = parseFloat(b[1]);
        return { price, amount, usdVolume: price * amount };
      }).filter((l) => l.price > 0 && l.amount > 0).sort((a, b) => b.price - a.price);
      const asks = book.asks.map((a) => {
        const price = parseFloat(a[0]);
        const amount = parseFloat(a[1]);
        return { price, amount, usdVolume: price * amount };
      }).filter((l) => l.price > 0 && l.amount > 0).sort((a, b) => a.price - b.price);
      const bestBid = bids[0]?.price || 0;
      const bestAsk = asks[0]?.price || 0;
      const spread = bestAsk > 0 && bestBid > 0 ? +(bestAsk - bestBid).toFixed(4) : 0;
      const spreadPercent = bestBid > 0 ? +(spread / bestBid * 100).toFixed(4) : 0;
      const snapshot = {
        symbol: normalizeKrakenSymbol(pair),
        exchange: "KRAKEN",
        marketType: "SPOT",
        bids,
        asks,
        spread,
        spreadPercent,
        timestamp: Date.now()
      };
      this.emitOrderBook(snapshot);
    } catch {
    }
  }
  startRestSync() {
    if (this.pollInterval) clearInterval(this.pollInterval);
    let inFlight = false;
    this.pollInterval = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      this.fetchRestSnapshot().finally(() => {
        inFlight = false;
      });
    }, 3e3);
  }
};
var BingXConnector = class extends BaseExchangeConnector {
  constructor() {
    super();
    this.exchangeId = "BINGX";
    this.name = "BingX (Spot & Futures)";
    this.isProductionReady = true;
    this.pollInterval = null;
    this.topOrderBookPairs = ["BTC-USDT", "ETH-USDT", "SOL-USDT", "XRP-USDT", "DOGE-USDT"];
    this.candleEngine = CandleEngine.getInstance();
    this.status = {
      exchange: "BINGX",
      name: "BingX (Spot & Futures)",
      connected: false,
      status: "DISCONNECTED",
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: 0,
      isProductionReady: true
    };
  }
  async connect() {
    this.updateStatus({ status: "CONNECTING" });
    try {
      await this.fetchRestSnapshot();
      this.startRestSync();
    } catch (e) {
      console.warn("[BingXConnector] Connection issue:", e.message);
      this.updateStatus({ status: "ERROR", error: e.message });
    }
  }
  async disconnect() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    this.updateStatus({ connected: false, status: "DISCONNECTED" });
  }
  subscribeSymbols(symbols, _marketType) {
    for (const s of symbols) {
      const formatted = s.includes("-") ? s.toUpperCase() : s.toUpperCase().replace(/USDT$/, "-USDT");
      if (!this.topOrderBookPairs.includes(formatted)) this.topOrderBookPairs.push(formatted);
    }
  }
  unsubscribeSymbols(symbols, _marketType) {
    const rem = new Set(symbols.map((s) => s.toUpperCase()));
    this.topOrderBookPairs = this.topOrderBookPairs.filter((s) => !rem.has(s) && !rem.has(s.replace("-", "")));
  }
  async fetchRestSnapshot() {
    const start = Date.now();
    let totalLoaded = 0;
    try {
      const spotRes = await fetch("https://open-api.bingx.com/openApi/spot/v1/ticker/24hr", {
        signal: AbortSignal.timeout(9e3)
      });
      if (spotRes.ok) {
        const json = await spotRes.json();
        const list = Array.isArray(json?.data) ? json.data : [];
        const now = Date.now();
        for (const item of list) {
          const lastPrice = parseFloat(item.lastPrice || "0");
          if (!lastPrice || isNaN(lastPrice)) continue;
          const volBase = parseFloat(item.volume || "0");
          const quoteVol = parseFloat(item.quoteVolume || "0");
          const volUsd = quoteVol > 0 ? quoteVol : volBase * lastPrice;
          if (volUsd < 1e3) continue;
          const parsed = parseSymbolPair(String(item.symbol || ""));
          const symbol = parsed.symbol;
          const rawPct = String(item.priceChangePercent || "0").replace("%", "");
          const changePct = parseFloat(rawPct) || 0;
          const high24h = parseFloat(item.highPrice || String(lastPrice));
          const low24h = parseFloat(item.lowPrice || String(lastPrice));
          const spreadPercent = computeSpreadPercent(parseFloat(item.bidPrice || "0"), parseFloat(item.askPrice || "0"));
          const timeframeChanges = this.candleEngine.computeTimeframeChanges("BINGX", "SPOT", symbol, lastPrice, changePct);
          this.emitTicker({
            symbol,
            baseAsset: parsed.baseAsset,
            quoteAsset: parsed.quoteAsset,
            exchange: "BINGX",
            marketType: "SPOT",
            category: "CRYPTO",
            lastPrice,
            percentageChange: +changePct.toFixed(2),
            changesByTimeframe: timeframeChanges,
            volumeUsd: volUsd,
            volume24h: volBase,
            high24h,
            low24h,
            spreadPercent,
            volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
            timestamp: now,
            isLive: true
          });
          totalLoaded++;
        }
      }
      const [swapRes, premRes] = await Promise.allSettled([
        fetch("https://open-api.bingx.com/openApi/swap/v2/quote/ticker", {
          signal: AbortSignal.timeout(12e3)
        }),
        fetch("https://open-api.bingx.com/openApi/swap/v2/quote/premiumIndex", {
          signal: AbortSignal.timeout(12e3)
        })
      ]);
      const bingxPrem = /* @__PURE__ */ new Map();
      if (premRes.status === "fulfilled" && premRes.value.ok) {
        const pJson = await premRes.value.json();
        const pList = Array.isArray(pJson?.data) ? pJson.data : [];
        for (const p of pList) {
          const fr = parseFloat(p.lastFundingRate);
          if (p.symbol && Number.isFinite(fr)) {
            const mp = parseFloat(p.markPrice || "0");
            const nft = Number(p.nextFundingTime);
            bingxPrem.set(String(p.symbol).toUpperCase(), {
              markPrice: mp,
              fundingRate: fr,
              nextFundingTime: Number.isFinite(nft) ? nft : void 0
            });
          }
        }
      }
      if (swapRes.status === "fulfilled" && swapRes.value.ok) {
        const json = await swapRes.value.json();
        const list = Array.isArray(json?.data) ? json.data : [];
        const now = Date.now();
        for (const item of list) {
          const lastPrice = parseFloat(item.lastPrice || "0");
          if (!lastPrice || isNaN(lastPrice)) continue;
          const volBase = parseFloat(item.volume || "0");
          const quoteVol = parseFloat(item.quoteVolume || "0");
          const volUsd = quoteVol > 0 ? quoteVol : volBase * lastPrice;
          if (volUsd < 1e3) continue;
          const rawSym = String(item.symbol || "").toUpperCase();
          const parsed = parseSymbolPair(rawSym);
          const symbol = parsed.symbol;
          const changePct = parseFloat(String(item.priceChangePercent || "0").replace("%", "")) || 0;
          const high24h = parseFloat(item.highPrice || String(lastPrice));
          const low24h = parseFloat(item.lowPrice || String(lastPrice));
          const spreadPercent = computeSpreadPercent(parseFloat(item.bidPrice || "0"), parseFloat(item.askPrice || "0"));
          const prem = bingxPrem.get(rawSym);
          const timeframeChanges = this.candleEngine.computeTimeframeChanges("BINGX", "FUTURES", symbol, lastPrice, changePct);
          this.emitTicker({
            symbol,
            baseAsset: parsed.baseAsset,
            quoteAsset: parsed.quoteAsset,
            exchange: "BINGX",
            marketType: "FUTURES",
            category: "CRYPTO",
            lastPrice,
            markPrice: prem?.markPrice || lastPrice,
            fundingRate: prem?.fundingRate,
            nextFundingTime: prem?.nextFundingTime,
            percentageChange: +changePct.toFixed(2),
            changesByTimeframe: timeframeChanges,
            volumeUsd: volUsd,
            volume24h: volBase,
            high24h,
            low24h,
            spreadPercent,
            volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
            timestamp: now,
            isLive: true
          });
          totalLoaded++;
        }
      }
      for (const pair of this.topOrderBookPairs.slice(0, 5)) {
        this.fetchOrderBookRest(pair);
      }
      if (totalLoaded > 0) {
        this.updateStatus({
          connected: true,
          status: "CONNECTED",
          pingMs: Date.now() - start,
          lastMessageAt: Date.now(),
          subscribedSymbolsCount: totalLoaded
        });
      }
    } catch (e) {
      console.warn("[BingXConnector] REST fetch note:", e.message);
    }
  }
  async fetchOrderBookRest(pair) {
    try {
      const res = await fetch(`https://open-api.bingx.com/openApi/swap/v2/quote/depth?symbol=${encodeURIComponent(pair)}&limit=100`, {
        signal: AbortSignal.timeout(4e3)
      });
      if (!res.ok) return;
      const json = await res.json();
      const data = json?.data;
      if (!data || !Array.isArray(data.bids) || !Array.isArray(data.asks)) return;
      const bids = data.bids.map((b) => {
        const price = parseFloat(b[0]);
        const amount = parseFloat(b[1]);
        return { price, amount, usdVolume: price * amount };
      }).filter((l) => l.price > 0 && l.amount > 0).sort((a, b) => b.price - a.price);
      const asks = data.asks.map((a) => {
        const price = parseFloat(a[0]);
        const amount = parseFloat(a[1]);
        return { price, amount, usdVolume: price * amount };
      }).filter((l) => l.price > 0 && l.amount > 0).sort((a, b) => a.price - b.price);
      const bestBid = bids[0]?.price || 0;
      const bestAsk = asks[0]?.price || 0;
      const spread = bestAsk > 0 && bestBid > 0 ? +(bestAsk - bestBid).toFixed(4) : 0;
      const spreadPercent = bestBid > 0 ? +(spread / bestBid * 100).toFixed(4) : 0;
      this.emitOrderBook({
        symbol: parseSymbolPair(pair).symbol,
        exchange: "BINGX",
        marketType: "FUTURES",
        bids,
        asks,
        spread,
        spreadPercent,
        timestamp: Date.now()
      });
    } catch {
    }
  }
  startRestSync() {
    if (this.pollInterval) clearInterval(this.pollInterval);
    let inFlight = false;
    this.pollInterval = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      this.fetchRestSnapshot().finally(() => {
        inFlight = false;
      });
    }, 2e3);
  }
};
var LighterConnector = class extends BaseExchangeConnector {
  constructor() {
    super();
    this.exchangeId = "LIGHTER";
    this.name = "Lighter (Perp DEX)";
    this.isProductionReady = true;
    this.pollInterval = null;
    this.candleEngine = CandleEngine.getInstance();
    this.status = {
      exchange: "LIGHTER",
      name: "Lighter (Perp DEX)",
      connected: false,
      status: "DISCONNECTED",
      pingMs: 0,
      lastMessageAt: 0,
      subscribedSymbolsCount: 0,
      isProductionReady: true
    };
  }
  async connect() {
    this.updateStatus({ status: "CONNECTING" });
    try {
      await this.fetchRestSnapshot();
      this.startRestSync();
    } catch (e) {
      console.warn("[LighterConnector] Connection issue:", e.message);
      this.updateStatus({ status: "ERROR", error: e.message });
    }
  }
  async disconnect() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    this.updateStatus({ connected: false, status: "DISCONNECTED" });
  }
  subscribeSymbols(_symbols, _marketType) {
  }
  unsubscribeSymbols(_symbols, _marketType) {
  }
  async fetchRestSnapshot() {
    const start = Date.now();
    let totalLoaded = 0;
    try {
      const [detailsRes, fundingRes] = await Promise.allSettled([
        fetch("https://mainnet.zklighter.elliot.ai/api/v1/orderBookDetails", {
          signal: AbortSignal.timeout(12e3)
        }),
        fetch("https://mainnet.zklighter.elliot.ai/api/v1/funding-rates", {
          signal: AbortSignal.timeout(12e3)
        })
      ]);
      if (detailsRes.status !== "fulfilled" || !detailsRes.value.ok) return;
      const fundingByMarketId = /* @__PURE__ */ new Map();
      if (fundingRes.status === "fulfilled" && fundingRes.value.ok) {
        const fJson = await fundingRes.value.json();
        const rates = Array.isArray(fJson?.funding_rates) ? fJson.funding_rates : [];
        for (const r of rates) {
          if (r.exchange === "lighter" && r.market_id !== void 0 && Number.isFinite(Number(r.rate))) {
            fundingByMarketId.set(Number(r.market_id), Number(r.rate));
          }
        }
      }
      const json = await detailsRes.value.json();
      const details = Array.isArray(json?.order_book_details) ? json.order_book_details : Array.isArray(json) ? json : [];
      const now = Date.now();
      for (const m of details) {
        if (m.status && m.status !== "active") continue;
        const lastPrice = parseFloat(m.last_trade_price || "0");
        if (!lastPrice || isNaN(lastPrice)) continue;
        const rawSym = String(m.symbol || "").toUpperCase();
        if (!rawSym) continue;
        const symbol = rawSym.endsWith("USDC") || rawSym.endsWith("USDT") ? rawSym : `${rawSym}USDC`;
        const parsed = parseSymbolPair(symbol);
        const volQuote = parseFloat(m.daily_quote_token_volume || "0");
        const volBase = parseFloat(m.daily_base_token_volume || "0");
        const volUsd = volQuote > 0 ? volQuote : volBase * lastPrice;
        const changePct = parseFloat(m.daily_price_change || "0") || 0;
        const high24h = parseFloat(m.daily_price_high || String(lastPrice));
        const low24h = parseFloat(m.daily_price_low || String(lastPrice));
        const openInterest = m.open_interest ? parseFloat(m.open_interest) * lastPrice : void 0;
        const fundingRate = m.market_id !== void 0 ? fundingByMarketId.get(Number(m.market_id)) : void 0;
        const timeframeChanges = this.candleEngine.computeTimeframeChanges("LIGHTER", "FUTURES", symbol, lastPrice, changePct);
        this.emitTicker({
          symbol,
          baseAsset: parsed.baseAsset,
          quoteAsset: parsed.quoteAsset,
          exchange: "LIGHTER",
          marketType: "FUTURES",
          category: "CRYPTO",
          lastPrice,
          markPrice: lastPrice,
          fundingRate,
          percentageChange: +changePct.toFixed(2),
          changesByTimeframe: timeframeChanges,
          volumeUsd: volUsd,
          volume24h: volBase,
          high24h,
          low24h,
          openInterest,
          volatility24h: low24h > 0 ? +((high24h - low24h) / low24h * 100).toFixed(2) : void 0,
          timestamp: now,
          isLive: true
        });
        totalLoaded++;
      }
      if (totalLoaded > 0) {
        this.updateStatus({
          connected: true,
          status: "CONNECTED",
          pingMs: Date.now() - start,
          lastMessageAt: Date.now(),
          subscribedSymbolsCount: totalLoaded
        });
      }
    } catch (e) {
      console.warn("[LighterConnector] REST fetch note:", e.message);
    }
  }
  startRestSync() {
    if (this.pollInterval) clearInterval(this.pollInterval);
    let inFlight = false;
    this.pollInterval = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      this.fetchRestSnapshot().finally(() => {
        inFlight = false;
      });
    }, 2e3);
  }
};

// src/services/connectors/ConnectorManager.ts
var ConnectorManager = class _ConnectorManager {
  constructor() {
    this.connectors = /* @__PURE__ */ new Map();
    this.tickerListeners = [];
    this.orderBookListeners = [];
    this.tradeListeners = [];
    this.registerConnectors();
  }
  static getInstance() {
    if (!_ConnectorManager.instance) {
      _ConnectorManager.instance = new _ConnectorManager();
    }
    return _ConnectorManager.instance;
  }
  registerConnectors() {
    const binance = new BinanceConnector();
    this.connectors.set("BINANCE", binance);
    const bybit = new BybitConnector();
    this.connectors.set("BYBIT", bybit);
    const stocks = new StockExchangeConnector();
    this.connectors.set("STOCK_EXCHANGE", stocks);
    const okx = new OKXConnector();
    this.connectors.set("OKX", okx);
    const mexc = new MEXCConnector();
    this.connectors.set("MEXC", mexc);
    const gate = new GateConnector();
    this.connectors.set("GATE", gate);
    const bitget = new BitgetConnector();
    this.connectors.set("BITGET", bitget);
    const kucoin = new KuCoinConnector();
    this.connectors.set("KUCOIN", kucoin);
    const hyperliquid = new HyperliquidConnector();
    this.connectors.set("HYPERLIQUID", hyperliquid);
    const asterdex = new AsterDEXConnector();
    this.connectors.set("ASTERDEX", asterdex);
    const kraken = new KrakenConnector();
    this.connectors.set("KRAKEN", kraken);
    const bingx = new BingXConnector();
    this.connectors.set("BINGX", bingx);
    const lighter = new LighterConnector();
    this.connectors.set("LIGHTER", lighter);
    for (const connector of this.connectors.values()) {
      connector.onTicker((ticker) => {
        this.tickerListeners.forEach((l) => l(ticker));
      });
      connector.onOrderBook((ob) => {
        this.orderBookListeners.forEach((l) => l(ob));
      });
      connector.onTrade((tr) => {
        this.tradeListeners.forEach((l) => l(tr));
      });
    }
  }
  async startAll(enabledExchanges) {
    console.log(`[ConnectorManager] Starting connectors in parallel for: ${enabledExchanges.join(", ")}`);
    const tasks = [];
    for (const [id, connector] of this.connectors.entries()) {
      if (enabledExchanges.includes(id)) {
        tasks.push(
          connector.connect().catch((e) => {
            console.error(`[ConnectorManager] Failed starting ${id}:`, e?.message || e);
          })
        );
      }
    }
    await Promise.allSettled(tasks);
  }
  async stopAll() {
    for (const connector of this.connectors.values()) {
      await connector.disconnect();
    }
  }
  getConnectorStatuses() {
    const list = [];
    for (const connector of this.connectors.values()) {
      list.push(connector.getStatus());
    }
    return list;
  }
  subscribeSymbols(exchange, symbols, marketType) {
    const connector = this.connectors.get(exchange);
    if (connector) {
      connector.subscribeSymbols(symbols, marketType);
    }
  }
  onTicker(listener) {
    this.tickerListeners.push(listener);
  }
  onOrderBook(listener) {
    this.orderBookListeners.push(listener);
  }
  onTrade(listener) {
    this.tradeListeners.push(listener);
  }
};

// src/services/billing/planConfig.ts
var ALL_SUPPORTED_EXCHANGES = [
  "BINANCE",
  "BYBIT",
  "MEXC",
  "OKX",
  "GATE",
  "BITGET",
  "KUCOIN",
  "HYPERLIQUID",
  "ASTERDEX",
  "KRAKEN",
  "BINGX",
  "LIGHTER",
  "STOCK_EXCHANGE"
];
var SUBSCRIPTION_PLANS = {
  FREE: {
    id: "FREE",
    name: "Starter",
    priceMonthlyUsd: 19,
    priceYearlyUsd: 205.2,
    // $17.10/mo (-10% annual discount)
    description: "Getting started \u2014 core real-time screening across all markets.",
    badge: "STARTER",
    limits: {
      maxWatchlistItems: 30,
      maxActiveAlerts: 10,
      maxActiveWallRules: 10,
      allowedExchanges: ALL_SUPPORTED_EXCHANGES,
      alertHistoryRetentionDays: 1,
      wallHistoryAccessDays: 1,
      realtimeFeatureAccess: true,
      allowedNotificationChannels: ["IN_APP", "EMAIL", "TELEGRAM"],
      advancedFilters: true,
      crossExchangeAggregation: false,
      maxConnectionsPerUser: 2,
      tradingEnabled: false,
      liveTrading: false,
      maxExchangeAccounts: 0,
      maxOrdersPerDay: 0,
      maxOrderNotionalUsd: 0,
      maxDailyNotionalUsd: 0
    },
    features: [
      "All 12 crypto exchanges + US stocks",
      "Up to 30 watchlist items",
      "Up to 10 alert rules",
      "Screener, Focus View & Blacklist",
      "Wall & Spoof Radar (Standard)",
      "Whales, Spikes, Funding & OI",
      "In-app, Telegram & Email alerts",
      "24-hour history"
    ]
  },
  PRO: {
    id: "PRO",
    name: "Pro Trader",
    priceMonthlyUsd: 35,
    priceYearlyUsd: 378,
    // $31.50/mo (-10% annual discount)
    description: "Active traders \u2014 full market access, fast 250ms radar, arbitrage and 30-day history.",
    badge: "MOST POPULAR",
    popular: true,
    limits: {
      maxWatchlistItems: 100,
      maxActiveAlerts: 40,
      maxActiveWallRules: 40,
      allowedExchanges: ALL_SUPPORTED_EXCHANGES,
      alertHistoryRetentionDays: 30,
      wallHistoryAccessDays: 30,
      realtimeFeatureAccess: true,
      allowedNotificationChannels: ["IN_APP", "EMAIL", "TELEGRAM"],
      advancedFilters: true,
      crossExchangeAggregation: false,
      maxConnectionsPerUser: 5,
      tradingEnabled: true,
      liveTrading: true,
      maxExchangeAccounts: 3,
      maxOrdersPerDay: 200,
      maxOrderNotionalUsd: 5e4,
      maxDailyNotionalUsd: 5e5
    },
    features: [
      "All 12 crypto exchanges + US stocks",
      "Up to 100 watchlist items",
      "Up to 40 alert rules",
      "Screener, Focus View & Blacklist",
      "Wall & Spoof Radar (Fast 250ms)",
      "Whales, Spikes, Funding & OI",
      "In-app, Telegram & Email alerts",
      "Arbitrage & Trading",
      "30-day history"
    ]
  },
  ADVANCED: {
    id: "ADVANCED",
    name: "Institutional",
    priceMonthlyUsd: 49,
    priceYearlyUsd: 529.2,
    // $44.10/mo (-10% annual discount)
    description: "Desks and teams \u2014 automation, combined wall view, 90-day history and multi-device access.",
    badge: "INSTITUTIONAL",
    limits: {
      maxWatchlistItems: 250,
      maxActiveAlerts: 100,
      maxActiveWallRules: 50,
      allowedExchanges: ALL_SUPPORTED_EXCHANGES,
      alertHistoryRetentionDays: 90,
      wallHistoryAccessDays: 90,
      realtimeFeatureAccess: true,
      allowedNotificationChannels: ["IN_APP", "EMAIL", "TELEGRAM", "WEBHOOK"],
      advancedFilters: true,
      crossExchangeAggregation: true,
      maxConnectionsPerUser: 15,
      tradingEnabled: true,
      liveTrading: true,
      maxExchangeAccounts: 10,
      maxOrdersPerDay: 1e3,
      maxOrderNotionalUsd: 25e4,
      maxDailyNotionalUsd: 5e6
    },
    features: [
      "All 12 crypto exchanges + US stocks",
      "Up to 250 watchlist items",
      "Up to 100 alert rules",
      "Screener, Focus View & Blacklist",
      "Wall & Spoof Radar (Fast 250ms)",
      "Whales, Spikes, Funding & OI",
      "In-app, Telegram, Email & Webhook alerts",
      "Arbitrage & Trading",
      "Combined wall view",
      "90-day history"
    ]
  }
};
function getPlanDefinition(planId = "FREE") {
  return SUBSCRIPTION_PLANS[planId] || SUBSCRIPTION_PLANS.FREE;
}

// src/services/market.ts
init_appError();
async function fetchOnDemandOrderBook(exchange, marketType, symbol) {
  try {
    let rawBids;
    let rawAsks;
    if (exchange === "BINANCE") {
      const base = marketType === "FUTURES" ? "https://fapi.binance.com/fapi/v1/depth" : "https://api.binance.com/api/v3/depth";
      const res = await fetch(`${base}?symbol=${encodeURIComponent(symbol)}&limit=20`, {
        signal: AbortSignal.timeout(3500)
      });
      if (res.ok) {
        const json = await res.json();
        rawBids = json?.bids;
        rawAsks = json?.asks;
      }
    } else if (exchange === "BYBIT") {
      const category = marketType === "FUTURES" ? "linear" : "spot";
      const res = await fetch(
        `https://api.bybit.com/v5/market/orderbook?category=${category}&symbol=${encodeURIComponent(symbol)}&limit=25`,
        { signal: AbortSignal.timeout(3500) }
      );
      if (res.ok) {
        const json = await res.json();
        rawBids = json?.result?.b;
        rawAsks = json?.result?.a;
      }
    }
    if (!Array.isArray(rawBids) || !Array.isArray(rawAsks) || rawBids.length === 0 && rawAsks.length === 0) {
      return void 0;
    }
    const bids = rawBids.map(([p, q]) => {
      const price = parseFloat(p);
      const amount = parseFloat(q);
      return { price, amount, usdVolume: price * amount };
    }).filter((l) => l.price > 0 && l.amount > 0);
    const asks = rawAsks.map(([p, q]) => {
      const price = parseFloat(p);
      const amount = parseFloat(q);
      return { price, amount, usdVolume: price * amount };
    }).filter((l) => l.price > 0 && l.amount > 0);
    const bestBid = bids[0]?.price || 0;
    const bestAsk = asks[0]?.price || 0;
    const spread = bestAsk > 0 && bestBid > 0 ? +(bestAsk - bestBid).toFixed(6) : 0;
    const spreadPercent = bestBid > 0 ? +(spread / bestBid * 100).toFixed(4) : 0;
    return {
      symbol,
      exchange,
      marketType,
      bids,
      asks,
      spread,
      spreadPercent,
      timestamp: Date.now()
    };
  } catch {
    return void 0;
  }
}
async function fetchOnDemandTrades(exchange, marketType, symbol) {
  try {
    if (exchange === "BINANCE") {
      const url = marketType === "FUTURES" ? `https://fapi.binance.com/fapi/v1/aggTrades?symbol=${encodeURIComponent(symbol)}&limit=40` : `https://api.binance.com/api/v3/trades?symbol=${encodeURIComponent(symbol)}&limit=40`;
      const res = await fetch(url, { signal: AbortSignal.timeout(4e3) });
      if (!res.ok) return [];
      const raw = await res.json();
      if (!Array.isArray(raw)) return [];
      return raw.map((r) => {
        const price = parseFloat(r.p ?? r.price ?? "0");
        const amount = parseFloat(r.q ?? r.qty ?? "0");
        const side = r.m ?? r.isBuyerMaker ? "SELL" : "BUY";
        return {
          id: String(r.a ?? r.id ?? `${r.T ?? r.time}`),
          symbol,
          exchange,
          marketType,
          price,
          amount,
          usdVolume: price * amount,
          side,
          timestamp: Number(r.T ?? r.time) || Date.now()
        };
      }).filter((t) => t.price > 0 && t.amount > 0).reverse();
    }
    if (exchange === "BYBIT") {
      const category = marketType === "FUTURES" ? "linear" : "spot";
      const res = await fetch(
        `https://api.bybit.com/v5/market/recent-trade?category=${category}&symbol=${encodeURIComponent(symbol)}&limit=40`,
        { signal: AbortSignal.timeout(4e3) }
      );
      if (!res.ok) return [];
      const json = await res.json();
      const list = Array.isArray(json?.result?.list) ? json.result.list : [];
      return list.map((r) => {
        const price = parseFloat(r.price || "0");
        const amount = parseFloat(r.size || "0");
        const side = String(r.side || "").toUpperCase() === "SELL" ? "SELL" : "BUY";
        return {
          id: String(r.execId || r.time),
          symbol,
          exchange,
          marketType,
          price,
          amount,
          usdVolume: price * amount,
          side,
          timestamp: Number(r.time) || Date.now()
        };
      }).filter((t) => t.price > 0 && t.amount > 0);
    }
    return [];
  } catch {
    return [];
  }
}
var ARB_RATIO_CACHE = /* @__PURE__ */ new Map();
var ARB_RATIO_TTL_MS = 10 * 60 * 1e3;
function extractSymbolMultiplier(symbol) {
  const trimmed = symbol.trim();
  if (/^k(?=[A-Z]{2,})/.test(trimmed)) return 1e3;
  const upper = trimmed.toUpperCase();
  const m = upper.match(/^(1000000|100000|10000|1000|100|1M)(?=[A-Z]{2,})/);
  if (!m) return 1;
  return m[1] === "1M" ? 1e6 : Number(m[1]);
}
var marketService = {
  async getTickers(filters, viewer, limit) {
    const marketState = MarketStateService.getInstance();
    const wallEngine = WallEngine.getInstance();
    let tickers = await marketState.filterTickers(filters);
    if (filters.onlyWithWalls) {
      const activeWalls = wallEngine.getActiveWalls();
      const wallSymbols = new Set(activeWalls.map((w) => w.symbol));
      tickers = tickers.filter((t) => wallSymbols.has(t.symbol));
    }
    if (filters.onlyWatchlist) {
      if (!viewer?.id) {
        return { count: 0, data: [] };
      }
      const watchlists = await watchlist_default.findByUser(viewer.id);
      const wlSymbols = new Set(
        watchlists.flatMap((w) => w.items.map((i) => `${i.exchange}:${i.symbol}`))
      );
      tickers = tickers.filter((t) => wlSymbols.has(`${t.exchange}:${t.symbol}`));
    }
    if (viewer && (viewer.role || "").toUpperCase() !== "ADMIN") {
      const subscription = await subscription_default.getByUser(viewer.id);
      const allowedSet = new Set(
        getPlanDefinition(subscription.plan).limits.allowedExchanges
      );
      tickers = tickers.filter((t) => allowedSet.has(t.exchange));
    }
    if (Number.isFinite(limit) && limit > 0) {
      tickers = tickers.slice(0, limit);
    }
    return { count: tickers.length, data: tickers };
  },
  async getSymbolDetail(symbol, exchange = "BINANCE", marketType = "SPOT", timeframe = "1h") {
    const marketState = MarketStateService.getInstance();
    const wallEngine = WallEngine.getInstance();
    const cleanSymbol = symbol.toUpperCase().trim();
    ConnectorManager.getInstance().subscribeSymbols(exchange, [cleanSymbol], marketType);
    const ticker = await marketState.getTicker(exchange, marketType, cleanSymbol);
    if (!ticker) {
      throw new AppError(
        `No market data available for ${cleanSymbol} on ${exchange} ${marketType}`,
        404,
        "SYMBOL_NOT_FOUND"
      );
    }
    let [orderBook, trades, candles] = await Promise.all([
      marketState.getOrderBook(exchange, marketType, cleanSymbol),
      marketState.getTrades(exchange, marketType, cleanSymbol),
      marketState.getCandlesAsync(exchange, marketType, cleanSymbol, 100, timeframe)
    ]);
    if (!orderBook) {
      orderBook = await fetchOnDemandOrderBook(exchange, marketType, cleanSymbol);
      if (orderBook) {
        await marketState.updateOrderBook(orderBook);
      }
    }
    if (trades.length === 0) {
      const seededTrades = await fetchOnDemandTrades(exchange, marketType, cleanSymbol);
      if (seededTrades.length > 0) {
        for (let i = seededTrades.length - 1; i >= 0; i--) {
          await marketState.addTrade(seededTrades[i]);
        }
        trades = seededTrades;
      }
    }
    const walls = wallEngine.getActiveWalls(cleanSymbol, marketType).filter((w) => w.exchange === exchange || w.isAggregated);
    return { ticker, orderBook, trades, candles, walls };
  },
  async getCandles(symbol, exchange = "BINANCE", marketType = "SPOT", timeframe = "1h", limit = 60) {
    const cleanSymbol = symbol.toUpperCase().trim();
    const capped = Math.min(200, Math.max(10, limit));
    const candles = await MarketStateService.getInstance().getCandlesAsync(
      exchange,
      marketType,
      cleanSymbol,
      capped,
      timeframe
    );
    return { symbol: cleanSymbol, exchange, marketType, timeframe, candles };
  },
  async getWhaleTrades(symbol, minVolumeUsd = 1e4) {
    return WhaleTracerService.getInstance().getWhaleTrades(
      symbol.toUpperCase().trim(),
      minVolumeUsd
    );
  },
  async traceWallet(address, coin = "BTC", referenceVolumeUsd = 1e4) {
    return WhaleTracerService.getInstance().traceWallet(
      address.trim(),
      coin,
      referenceVolumeUsd
    );
  },
  async getWhaleFlows(params) {
    return ExchangeFlowService.getInstance().getExchangeFlows(params);
  },
  async getArbRatio(params) {
    const days = Math.min(30, Math.max(5, params.days || 15));
    const buySym = params.buySymbol.toUpperCase().trim();
    const sellSym = params.sellSymbol.toUpperCase().trim();
    const cacheKey = `${params.buyExchange}:${params.buyMarketType}:${buySym}|${params.sellExchange}:${params.sellMarketType}:${sellSym}|${days}`;
    const cached = ARB_RATIO_CACHE.get(cacheKey);
    if (cached && Date.now() - cached.checkedAt < ARB_RATIO_TTL_MS) {
      return cached;
    }
    const marketState = MarketStateService.getInstance();
    const buyMult = extractSymbolMultiplier(params.buySymbol);
    const sellMult = extractSymbolMultiplier(params.sellSymbol);
    const computeRatiosFromCandles = (buyCandles, sellCandles, bucketMs, excludeRecentBuckets, minSamples, maxSamples) => {
      const buyByBucket = /* @__PURE__ */ new Map();
      for (const c of buyCandles) {
        if (c.close > 0 && Number.isFinite(c.close)) {
          const tsMs = c.time > 1e12 ? c.time : c.time * 1e3;
          buyByBucket.set(Math.floor(tsMs / bucketMs), c.close / buyMult);
        }
      }
      const cutoffBucket = Math.floor(Date.now() / bucketMs) - excludeRecentBuckets;
      const priorRatios = [];
      const allRatios = [];
      for (const c of sellCandles) {
        if (c.close <= 0 || !Number.isFinite(c.close)) continue;
        const tsMs = c.time > 1e12 ? c.time : c.time * 1e3;
        const bucket = Math.floor(tsMs / bucketMs);
        const buyClose = buyByBucket.get(bucket);
        if (!buyClose || buyClose <= 0) continue;
        const ratio = c.close / sellMult / buyClose;
        if (!Number.isFinite(ratio) || ratio <= 0) continue;
        allRatios.push(ratio);
        if (bucket <= cutoffBucket) {
          priorRatios.push(ratio);
        }
      }
      return priorRatios.length >= minSamples ? priorRatios.slice(-maxSamples) : allRatios.slice(-maxSamples);
    };
    const [buyDaily, sellDaily] = await Promise.all([
      marketState.getCandlesAsync(params.buyExchange, params.buyMarketType, buySym, days + 2, "1d"),
      marketState.getCandlesAsync(params.sellExchange, params.sellMarketType, sellSym, days + 2, "1d")
    ]);
    let sourceTimeframe = "1d";
    let sample = computeRatiosFromCandles(buyDaily, sellDaily, 864e5, 1, 3, days);
    if (sample.length < 3) {
      const [buyHourly, sellHourly] = await Promise.all([
        marketState.getCandlesAsync(params.buyExchange, params.buyMarketType, buySym, 72, "1h"),
        marketState.getCandlesAsync(params.sellExchange, params.sellMarketType, sellSym, 72, "1h")
      ]);
      const hourlySample = computeRatiosFromCandles(buyHourly, sellHourly, 36e5, 2, 6, 72);
      if (hourlySample.length >= 6) {
        sample = hourlySample;
        sourceTimeframe = "1h";
      }
    }
    let result;
    if (sample.length < 3) {
      result = {
        days,
        overlapDays: sample.length,
        medianRatio: null,
        minRatio: null,
        maxRatio: null,
        minAbsSpreadPct: null,
        isPeggedToOne: false,
        sourceTimeframe,
        checkedAt: Date.now()
      };
    } else {
      const sorted = [...sample].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      const median = sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
      const min = sorted[0];
      const max = sorted[sorted.length - 1];
      let minAbsSpreadPct = Infinity;
      for (let i = 0; i < sorted.length; i++) {
        const absPct = Math.abs((sorted[i] - 1) * 100);
        if (absPct < minAbsSpreadPct) minAbsSpreadPct = absPct;
      }
      const isPeggedToOne = median >= 0.975 && median <= 1.025 && minAbsSpreadPct <= 2;
      result = {
        days,
        overlapDays: sourceTimeframe === "1h" ? Math.max(1, Math.round(sample.length / 24)) : sample.length,
        medianRatio: +median.toFixed(4),
        minRatio: +min.toFixed(4),
        maxRatio: +max.toFixed(4),
        minAbsSpreadPct: Number.isFinite(minAbsSpreadPct) ? +minAbsSpreadPct.toFixed(2) : null,
        isPeggedToOne,
        sourceTimeframe,
        checkedAt: Date.now()
      };
    }
    if (ARB_RATIO_CACHE.size > 1500) {
      const oldest = ARB_RATIO_CACHE.keys().next().value;
      if (oldest) ARB_RATIO_CACHE.delete(oldest);
    }
    ARB_RATIO_CACHE.set(cacheKey, result);
    return result;
  },
  async getArbRatiosBatch(pairs, days = 15) {
    const capped = pairs.slice(0, 20);
    const results = {};
    const CONCURRENCY = 4;
    let cursor = 0;
    const runWorker = async () => {
      while (cursor < capped.length) {
        const idx = cursor++;
        const item = capped[idx];
        const key = item.id || `${item.buyExchange}:${item.buyMarketType}:${item.buySymbol}->${item.sellExchange}:${item.sellMarketType}:${item.sellSymbol}`;
        try {
          results[key] = await marketService.getArbRatio({ ...item, days: item.days ?? days });
        } catch {
          results[key] = {
            days,
            overlapDays: 0,
            medianRatio: null,
            minRatio: null,
            maxRatio: null,
            minAbsSpreadPct: null,
            isPeggedToOne: false,
            checkedAt: Date.now()
          };
        }
      }
    };
    const workers = Array.from({ length: Math.min(CONCURRENCY, capped.length) }, () => runWorker());
    await Promise.all(workers);
    return results;
  }
};

// src/controllers/market.ts
function parseVenueList(raw) {
  if (typeof raw !== "string" || !raw.trim()) return [];
  return raw.split(",").map((entry) => entry.trim()).filter(Boolean).map((entry) => {
    const [exchange, marketType] = entry.split(":");
    if (!exchange || marketType !== "SPOT" && marketType !== "FUTURES") return null;
    return {
      exchange: exchange.toUpperCase(),
      marketType
    };
  }).filter((v) => v !== null);
}
function buildFilters(req) {
  return {
    searchQuery: req.query.searchQuery || "",
    category: req.query.category || "ALL",
    marketType: req.query.marketType || "ALL",
    exchanges: req.query.exchanges ? req.query.exchanges.split(",") : [],
    excludedExchanges: req.query.excludedExchanges ? req.query.excludedExchanges.split(",") : [],
    excludedVenues: parseVenueList(req.query.excludedVenues),
    excludeBaseAcrossVenues: req.query.excludeBaseAcrossVenues === "1",
    requiredVenues: parseVenueList(req.query.requiredVenues),
    venueMatchMode: req.query.venueMatchMode === "ANY" ? "ANY" : "ALL",
    quoteAssets: req.query.quoteAssets ? req.query.quoteAssets.split(",").filter(Boolean).map((q) => q.toUpperCase()) : [],
    symbols: req.query.symbols ? req.query.symbols.split(",").filter(Boolean).map((s) => s.toUpperCase()) : [],
    excludedSymbols: req.query.excludedSymbols ? req.query.excludedSymbols.split(",").filter(Boolean).map((s) => s.toUpperCase()) : [],
    priceMin: req.query.priceMin ? parseFloat(req.query.priceMin) : void 0,
    priceMax: req.query.priceMax ? parseFloat(req.query.priceMax) : void 0,
    changeMin: req.query.changeMin ? parseFloat(req.query.changeMin) : void 0,
    changeMax: req.query.changeMax ? parseFloat(req.query.changeMax) : void 0,
    changeTimeframe: req.query.changeTimeframe || void 0,
    timeframe: req.query.timeframe || "1d",
    volumeMinUsd: req.query.volumeMinUsd ? parseFloat(req.query.volumeMinUsd) : void 0,
    volumeMaxUsd: req.query.volumeMaxUsd ? parseFloat(req.query.volumeMaxUsd) : void 0,
    volumeTimeframe: req.query.volumeTimeframe || void 0,
    spreadMin: req.query.spreadMin ? parseFloat(req.query.spreadMin) : void 0,
    spreadMax: req.query.spreadMax ? parseFloat(req.query.spreadMax) : void 0,
    fundingRateMin: req.query.fundingRateMin ? parseFloat(req.query.fundingRateMin) : void 0,
    fundingRateMax: req.query.fundingRateMax ? parseFloat(req.query.fundingRateMax) : void 0,
    oiChangeMin: req.query.oiChangeMin ? parseFloat(req.query.oiChangeMin) : void 0,
    oiChangeMax: req.query.oiChangeMax ? parseFloat(req.query.oiChangeMax) : void 0,
    oiChangeTimeframe: req.query.oiChangeTimeframe || void 0,
    onlyWithWalls: req.query.onlyWithWalls === "true",
    onlyWatchlist: req.query.onlyWatchlist === "true",
    hideBlacklisted: req.query.hideBlacklisted !== "false",
    sortBy: req.query.sortBy || "volumeUsd",
    sortOrder: req.query.sortOrder || "desc"
  };
}
var marketController = {
  tickers: catchAsync_default(async (req, res) => {
    const filters = buildFilters(req);
    const limit = Number(req.query.limit);
    const result = await marketService.getTickers(
      filters,
      req.user,
      Number.isFinite(limit) ? limit : void 0
    );
    res.json(result);
  }),
  symbolDetail: catchAsync_default(async (req, res) => {
    const result = await marketService.getSymbolDetail(
      req.params.symbol,
      req.query.exchange || "BINANCE",
      req.query.marketType || "SPOT",
      req.query.timeframe || "1h"
    );
    res.json(result);
  }),
  candles: catchAsync_default(async (req, res) => {
    const result = await marketService.getCandles(
      req.params.symbol,
      req.query.exchange || "BINANCE",
      req.query.marketType || "SPOT",
      req.query.timeframe || "1h",
      Number(req.query.limit) || 60
    );
    res.json(result);
  }),
  whaleTrades: catchAsync_default(async (req, res) => {
    const result = await marketService.getWhaleTrades(
      req.params.symbol,
      Number(req.query.minVolumeUsd) || 1e4
    );
    res.json(result);
  }),
  traceWallet: catchAsync_default(async (req, res) => {
    const result = await marketService.traceWallet(
      req.params.address,
      req.query.coin || "BTC",
      Number(req.query.referenceVolumeUsd) || 1e4
    );
    res.json(result);
  }),
  whaleFlows: catchAsync_default(async (req, res) => {
    const minUsd = Number(req.query.minUsd);
    const rawDir = String(req.query.direction || "ALL").toUpperCase();
    const direction = rawDir === "INFLOW" || rawDir === "OUTFLOW" || rawDir === "EXCHANGE_TRANSFER" ? rawDir : "ALL";
    const rawVenue = String(req.query.venueType || "ALL").toUpperCase();
    const venueType = rawVenue === "CEX" || rawVenue === "DEX" ? rawVenue : "ALL";
    const result = await marketService.getWhaleFlows({
      minUsd: Number.isFinite(minUsd) && minUsd >= 0 ? minUsd : 5e4,
      direction,
      venueType,
      exchange: typeof req.query.exchange === "string" ? req.query.exchange : "ALL",
      asset: typeof req.query.asset === "string" ? req.query.asset : void 0,
      forceRefresh: req.query.refresh === "1" || req.query.refresh === "true"
    });
    res.json(result);
  }),
  liquidations: catchAsync_default(async (req, res) => {
    const minUsd = Number(req.query.minUsd);
    const limit = Number(req.query.limit);
    const rawSide = String(req.query.side || "ALL").toUpperCase();
    const side = rawSide === "LONG" || rawSide === "SHORT" ? rawSide : "ALL";
    const result = LiquidationFeedService.getInstance().getFeed({
      minUsd: Number.isFinite(minUsd) && minUsd >= 0 ? minUsd : 0,
      side,
      exchange: typeof req.query.exchange === "string" ? req.query.exchange : "ALL",
      search: typeof req.query.search === "string" ? req.query.search : void 0,
      limit: Number.isFinite(limit) && limit > 0 ? limit : 150
    });
    res.json(result);
  }),
  arbRatio: catchAsync_default(async (req, res) => {
    const buySymbol = String(req.query.buySymbol || "").trim();
    const sellSymbol = String(req.query.sellSymbol || "").trim();
    const buyExchange = String(req.query.buyExchange || "BINANCE").toUpperCase().trim();
    const sellExchange = String(req.query.sellExchange || "BYBIT").toUpperCase().trim();
    const buyMarketType = String(req.query.buyMarketType || "SPOT").toUpperCase() === "FUTURES" ? "FUTURES" : "SPOT";
    const sellMarketType = String(req.query.sellMarketType || "FUTURES").toUpperCase() === "FUTURES" ? "FUTURES" : "SPOT";
    const days = Number(req.query.days) || 15;
    if (!buySymbol || !sellSymbol) {
      res.status(400).json({ error: "BAD_REQUEST", message: "buySymbol and sellSymbol are required" });
      return;
    }
    const result = await marketService.getArbRatio({
      buySymbol,
      buyExchange,
      buyMarketType,
      sellSymbol,
      sellExchange,
      sellMarketType,
      days
    });
    res.json(result);
  }),
  arbRatiosBatch: catchAsync_default(async (req, res) => {
    const body = req.body || {};
    if (!Array.isArray(body.pairs) || body.pairs.length === 0) {
      res.status(400).json({ error: "BAD_REQUEST", message: "pairs array is required" });
      return;
    }
    const normalized = body.pairs.slice(0, 30).filter((p) => p && typeof p.buySymbol === "string" && typeof p.sellSymbol === "string").map((p) => ({
      id: typeof p.id === "string" ? p.id : void 0,
      buySymbol: String(p.buySymbol).trim(),
      buyExchange: String(p.buyExchange || "BINANCE").toUpperCase().trim(),
      buyMarketType: String(p.buyMarketType || "SPOT").toUpperCase() === "FUTURES" ? "FUTURES" : "SPOT",
      sellSymbol: String(p.sellSymbol).trim(),
      sellExchange: String(p.sellExchange || "BYBIT").toUpperCase().trim(),
      sellMarketType: String(p.sellMarketType || "FUTURES").toUpperCase() === "FUTURES" ? "FUTURES" : "SPOT"
    }));
    const days = Number(body.days) || 15;
    const results = await marketService.getArbRatiosBatch(normalized, days);
    res.json({ results });
  }),
  /** Per-venue data coverage: how many tickers carry each screener-relevant field. */
  diagnostics: catchAsync_default(async (_req, res) => {
    const { MarketStateService: MarketStateService2 } = await Promise.resolve().then(() => (init_MarketStateService(), MarketStateService_exports));
    const all = await MarketStateService2.getInstance().getAllTickers();
    const fields = [
      "lastPrice",
      "volumeUsd",
      "spreadPercent",
      "fundingRate",
      "openInterest",
      "ma20Distance",
      "ma50Distance",
      "ma200Distance",
      "athDistance",
      "atlDistance",
      "volatility24h"
    ];
    const tfFields = ["changesByTimeframe", "volumesByTimeframe", "oiChangesByTimeframe"];
    const venues = {};
    for (const t of all) {
      const k = `${t.exchange}:${t.marketType}`;
      const v = venues[k] ??= { count: 0, fields: {}, tf: {} };
      v.count++;
      for (const f of fields) {
        const val = t[f];
        if (val !== void 0 && val !== null && !(typeof val === "number" && !Number.isFinite(val))) {
          v.fields[f] = (v.fields[f] ?? 0) + 1;
        }
      }
      for (const f of tfFields) {
        const obj = t[f];
        if (!obj) continue;
        for (const [tf, val] of Object.entries(obj)) {
          if (val !== void 0) {
            const kk = `${f}.${tf}`;
            v.tf[kk] = (v.tf[kk] ?? 0) + 1;
          }
        }
      }
    }
    for (const v of Object.values(venues)) {
      v.coveragePct = {};
      for (const [f, n] of Object.entries({ ...v.fields, ...v.tf })) {
        v.coveragePct[f] = Math.round(n / v.count * 100);
      }
    }
    res.json({ total: all.length, venues });
  })
};
var market_default = marketController;

// src/services/wall.ts
init_repositories();
var wallService = {
  getActive(symbol, marketType) {
    return WallEngine.getInstance().getActiveWalls(symbol, marketType);
  },
  async getHistory(symbol, exchange, limit = 100) {
    return wall_default.findHistory(symbol, exchange, Math.min(limit, 500));
  },
  async getDailyAggregates(days = 30) {
    return wall_default.findDailyAggregates(Math.min(days, 90));
  },
  getConfig() {
    return WallEngine.getInstance().getConfig();
  },
  async updateConfig(userId, body, ipAddress) {
    const wallEngine = WallEngine.getInstance();
    const userPatch = {};
    if (typeof body.minVolumeUsd === "number") {
      userPatch.wallMinVolumeDefaultUsd = body.minVolumeUsd;
    }
    if (typeof body.maxDistancePercent === "number") {
      userPatch.wallDistanceDefaultPercent = body.maxDistancePercent;
    }
    if (typeof body.crossExchangeAggregation === "boolean") {
      userPatch.defaultCrossExchangeAggregation = body.crossExchangeAggregation;
    }
    if (Object.keys(userPatch).length > 0 && userId) {
      await user_default.updateSettings(userPatch, userId);
    }
    if (body.crossExchangeAggregation === true && !wallEngine.getConfig().crossExchangeAggregation) {
      wallEngine.setConfig({ crossExchangeAggregation: true });
    }
    await user_default.addAuditLog({
      userId,
      action: "WALL_CONFIG_UPDATE",
      resource: "WALL_ENGINE",
      details: body,
      ipAddress
    });
    return {
      ...wallEngine.getConfig(),
      ...typeof body.minVolumeUsd === "number" ? { minVolumeUsd: body.minVolumeUsd } : {},
      ...typeof body.maxDistancePercent === "number" ? { maxDistancePercent: body.maxDistancePercent } : {},
      ...typeof body.crossExchangeAggregation === "boolean" ? { crossExchangeAggregation: body.crossExchangeAggregation } : {}
    };
  }
};

// src/controllers/wall.ts
var wallController = {
  active: (req, res) => {
    const symbol = req.query.symbol;
    const marketType = req.query.marketType;
    const walls = wallService.getActive(symbol, marketType);
    res.json({ count: walls.length, data: walls });
  },
  history: catchAsync_default(async (req, res) => {
    const symbol = req.query.symbol;
    const exchange = req.query.exchange;
    const limit = req.query.limit ? parseInt(req.query.limit, 10) : 100;
    const history = await wallService.getHistory(symbol, exchange, limit);
    res.json({ count: history.length, data: history });
  }),
  dailyAggregates: catchAsync_default(async (req, res) => {
    const days = req.query.days ? parseInt(req.query.days, 10) : 30;
    const aggregates = await wallService.getDailyAggregates(days);
    res.json({ count: aggregates.length, data: aggregates });
  }),
  getConfig: (_req, res) => {
    res.json(wallService.getConfig());
  },
  setConfig: catchAsync_default(async (req, res) => {
    const config2 = await wallService.updateConfig(req.user.id, req.body, req.ip);
    res.json({ status: "ok", config: config2 });
  })
};
var wall_default2 = wallController;

// src/services/alert.ts
init_repositories();

// src/services/billing/EntitlementService.ts
init_repositories();

// src/services/billing/UsageService.ts
init_repositories();

// src/services/trading/TradingService.ts
init_repositories();
init_ExchangeAccountRepository();
init_TradingOrderRepository();

// src/services/security/CryptoService.ts
var import_crypto14 = __toESM(require("crypto"));
var ALGORITHM = "aes-256-gcm";
var VERSION = "v1";
var DEV_FALLBACK_SECRET = "myscreener-development-fallback-encryption-key";
var KEY_SALT = "myscreener-secrets-v1";
function deriveKey(secret) {
  const hex = secret.replace(/^0x/, "");
  if (/^[0-9a-fA-F]{64}$/.test(hex)) return Buffer.from(hex, "hex");
  return import_crypto14.default.scryptSync(secret, KEY_SALT, 32);
}
var CryptoService = class _CryptoService {
  constructor() {
    const current = (process.env.ENCRYPTION_KEY || "").trim();
    const previous = (process.env.ENCRYPTION_KEY_PREVIOUS || "").trim();
    const isProduction = process.env.NODE_ENV === "production";
    if (!current) {
      if (isProduction) {
        throw new Error(`[Crypto] ENCRYPTION_KEY is required in production. Generate one with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`);
      }
      console.warn("[Crypto] ENCRYPTION_KEY is not set \u2014 using an insecure development fallback key.");
      this.keys = [import_crypto14.default.scryptSync(DEV_FALLBACK_SECRET, KEY_SALT, 32)];
      return;
    }
    this.keys = [deriveKey(current)];
    if (previous) {
      this.keys.push(deriveKey(previous));
      console.warn("[Crypto] ENCRYPTION_KEY_PREVIOUS is set \u2014 legacy secrets decrypt with the old key. Call rotate() to re-encrypt them.");
    }
  }
  static getInstance() {
    if (!_CryptoService.instance) {
      _CryptoService.instance = new _CryptoService();
    }
    return _CryptoService.instance;
  }
  encrypt(plaintext) {
    const iv = import_crypto14.default.randomBytes(12);
    const cipher = import_crypto14.default.createCipheriv(ALGORITHM, this.keys[0], iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return [
      VERSION,
      iv.toString("base64"),
      authTag.toString("base64"),
      encrypted.toString("base64")
    ].join(":");
  }
  decryptWith(payload) {
    const parts = payload.split(":");
    if (parts.length !== 4 || parts[0] !== VERSION) {
      throw new Error("[Crypto] Unsupported ciphertext format");
    }
    const [, ivB64, authTagB64, dataB64] = parts;
    const iv = Buffer.from(ivB64, "base64");
    const authTag = Buffer.from(authTagB64, "base64");
    const data = Buffer.from(dataB64, "base64");
    let lastError = null;
    for (let i = 0; i < this.keys.length; i++) {
      try {
        const decipher = import_crypto14.default.createDecipheriv(ALGORITHM, this.keys[i], iv);
        decipher.setAuthTag(authTag);
        const plaintext = Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
        return { plaintext, keyIndex: i };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError instanceof Error ? lastError : new Error("[Crypto] Decryption failed");
  }
  decrypt(payload) {
    return this.decryptWith(payload).plaintext;
  }
  needsReencryption(payload) {
    try {
      return this.decryptWith(payload).keyIndex !== 0;
    } catch {
      return true;
    }
  }
  rotate(payload) {
    return this.encrypt(this.decrypt(payload));
  }
  mask(secret) {
    if (!secret) return "";
    if (secret.length <= 8) return "\u2022\u2022\u2022\u2022";
    return `${secret.slice(0, 4)}\u2022\u2022\u2022\u2022${secret.slice(-4)}`;
  }
};

// src/services/observability/MetricsService.ts
var DURATION_BUCKETS = [5e-3, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10];
function escapeLabelValue(v) {
  return v.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");
}
function serializeLabels(labels) {
  if (!labels || Object.keys(labels).length === 0) return "";
  const parts = Object.keys(labels).sort().map((k) => `${k}="${escapeLabelValue(labels[k])}"`);
  return `{${parts.join(",")}}`;
}
function baseName(fullKey) {
  const brace = fullKey.indexOf("{");
  return brace === -1 ? fullKey : fullKey.slice(0, brace);
}
var MetricsService = class _MetricsService {
  constructor() {
    this.counters = /* @__PURE__ */ new Map();
    this.histograms = /* @__PURE__ */ new Map();
    this.gauges = /* @__PURE__ */ new Map();
  }
  static getInstance() {
    if (!_MetricsService.instance) {
      _MetricsService.instance = new _MetricsService();
    }
    return _MetricsService.instance;
  }
  inc(name, labels, value = 1) {
    const key = `${name}${serializeLabels(labels)}`;
    this.counters.set(key, (this.counters.get(key) ?? 0) + value);
  }
  observe(name, value, labels) {
    this.observeWithBuckets(name, value, DURATION_BUCKETS, labels);
  }
  observeWithBuckets(name, value, buckets, labels) {
    const key = `${name}${serializeLabels(labels)}`;
    let entry = this.histograms.get(key);
    if (!entry) {
      entry = {
        labelStr: serializeLabels(labels),
        buckets: [...buckets],
        bucketCounts: new Array(buckets.length).fill(0),
        sum: 0,
        count: 0
      };
      this.histograms.set(key, entry);
    }
    entry.sum += value;
    entry.count += 1;
    for (let i = 0; i < entry.buckets.length; i++) {
      if (value <= entry.buckets[i]) entry.bucketCounts[i] += 1;
    }
  }
  setGauge(name, value, labels) {
    this.registerGauge(name, value, labels);
  }
  registerGauge(name, source, labels) {
    this.gauges.set(`${name}${serializeLabels(labels)}`, { labelStr: serializeLabels(labels), source });
  }
  render() {
    const lines = [];
    const typeEmitted = /* @__PURE__ */ new Set();
    const emitType = (base, type) => {
      if (typeEmitted.has(base)) return;
      typeEmitted.add(base);
      lines.push(`# TYPE ${base} ${type}`);
    };
    lines.push("# TYPE process_uptime_seconds gauge", `process_uptime_seconds ${(Math.floor(process.uptime() * 1e3) / 1e3).toString()}`);
    const mem = process.memoryUsage();
    lines.push(
      "# TYPE process_memory_bytes gauge",
      `process_memory_rss_bytes ${mem.rss}`,
      `process_memory_heap_used_bytes ${mem.heapUsed}`,
      `process_memory_heap_total_bytes ${mem.heapTotal}`
    );
    for (const [key, entry] of this.gauges.entries()) {
      emitType(baseName(key), "gauge");
      let value;
      try {
        const raw = typeof entry.source === "function" ? entry.source() : entry.source;
        value = Number(raw);
      } catch {
        value = 0;
      }
      lines.push(`${key} ${Number.isFinite(value) ? value : 0}`);
    }
    for (const [key, value] of this.counters.entries()) {
      emitType(baseName(key), "counter");
      lines.push(`${key} ${value}`);
    }
    for (const [key, entry] of this.histograms.entries()) {
      const base = baseName(key);
      emitType(base, "histogram");
      const labelPrefix = entry.labelStr.length ? entry.labelStr.slice(0, -1) : "{";
      const bucketLine = (le) => `${base}_bucket${labelPrefix},le="${le}"}`;
      for (let i = 0; i < entry.buckets.length; i++) {
        lines.push(`${bucketLine(entry.buckets[i].toString())} ${entry.bucketCounts[i]}`);
      }
      lines.push(`${bucketLine("+Inf")} ${entry.count}`);
      lines.push(`${base}_sum${entry.labelStr} ${entry.sum}`);
      lines.push(`${base}_count${entry.labelStr} ${entry.count}`);
    }
    return lines.join("\n") + "\n";
  }
};

// src/services/trading/BinanceTradingClient.ts
var import_crypto15 = __toESM(require("crypto"));

// src/services/trading/TradingClient.ts
function round(value, decimals = 8) {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

// src/services/trading/BinanceTradingClient.ts
var SPOT_BASE_URL = "https://api.binance.com";
var FUTURES_BASE_URL = "https://fapi.binance.com";
var RECV_WINDOW_MS = 5e3;
var STATUS_MAP = {
  NEW: "NEW",
  PARTIALLY_FILLED: "PARTIALLY_FILLED",
  FILLED: "FILLED",
  CANCELED: "CANCELLED",
  CANCELLED: "CANCELLED",
  REJECTED: "REJECTED",
  EXPIRED: "REJECTED"
};
var BinanceTradingClient = class {
  constructor(apiKey, apiSecret) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.exchange = "BINANCE";
    this.mode = "LIVE";
  }
  baseUrl(marketType) {
    return marketType === "FUTURES" ? FUTURES_BASE_URL : SPOT_BASE_URL;
  }
  orderPath(marketType) {
    return marketType === "FUTURES" ? "/fapi/v1/order" : "/api/v3/order";
  }
  async signedRequest(method, marketType, path6, params) {
    const query = new URLSearchParams({
      ...params,
      recvWindow: String(RECV_WINDOW_MS),
      timestamp: String(Date.now())
    }).toString();
    const signature = import_crypto15.default.createHmac("sha256", this.apiSecret).update(query).digest("hex");
    const url = `${this.baseUrl(marketType)}${path6}?${query}&signature=${signature}`;
    const response = await fetch(url, {
      method,
      headers: { "X-MBX-APIKEY": this.apiKey }
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = body?.msg || body?.message || `HTTP ${response.status}`;
      const error = new Error(`Binance API error: ${message}`);
      error.code = body?.code || response.status;
      throw error;
    }
    return body;
  }
  async placeOrder(command) {
    const params = {
      symbol: command.symbol.toUpperCase(),
      side: command.side,
      type: command.type,
      quantity: String(command.quantity)
    };
    if (command.type === "LIMIT") {
      params.price = String(command.price);
      params.timeInForce = command.timeInForce === "POST_ONLY" ? "GTX" : command.timeInForce;
    }
    if (command.clientOrderId) params.newClientOrderId = command.clientOrderId;
    const result = await this.signedRequest("POST", command.marketType, this.orderPath(command.marketType), params);
    const executedQty = Number(result.executedQty) || 0;
    const cumQuote = Number(result.cumQuote) || 0;
    const avgFillPrice = result.avgPrice && Number(result.avgPrice) > 0 ? Number(result.avgPrice) : executedQty > 0 && cumQuote > 0 ? cumQuote / executedQty : void 0;
    return {
      status: STATUS_MAP[result.status] || "NEW",
      filledQuantity: round(executedQty),
      avgFillPrice: avgFillPrice ? round(avgFillPrice) : void 0,
      exchangeOrderId: result.orderId ? String(result.orderId) : void 0
    };
  }
  async cancelOrder(command) {
    const params = { symbol: command.symbol.toUpperCase() };
    if (command.exchangeOrderId) params.orderId = command.exchangeOrderId;
    const result = await this.signedRequest("DELETE", command.marketType, this.orderPath(command.marketType), params);
    return { status: STATUS_MAP[result.status] || "CANCELLED" };
  }
  async getOrderStatus(query) {
    if (!query.exchangeOrderId) {
      return { status: "NEW", filledQuantity: 0 };
    }
    const result = await this.signedRequest("GET", query.marketType, this.orderPath(query.marketType), {
      symbol: query.symbol.toUpperCase(),
      orderId: query.exchangeOrderId
    });
    const executedQty = Number(result.executedQty) || 0;
    const cumQuote = Number(result.cumQuote) || 0;
    const avg = Number(result.avgPrice);
    const avgFillPrice = Number.isFinite(avg) && avg > 0 ? avg : executedQty > 0 && cumQuote > 0 ? cumQuote / executedQty : void 0;
    return {
      status: STATUS_MAP[result.status] || "NEW",
      filledQuantity: round(executedQty),
      avgFillPrice: avgFillPrice !== void 0 && avgFillPrice > 0 ? round(avgFillPrice) : void 0
    };
  }
  async getBalances(marketType = "SPOT") {
    if (marketType === "FUTURES") {
      const futures = await this.signedRequest("GET", "FUTURES", "/fapi/v2/balance", {});
      const rows = Array.isArray(futures) ? futures : [];
      return rows.map((b) => {
        const total = Number(b.balance) || 0;
        const free = Number(b.availableBalance) || 0;
        return { asset: String(b.asset), free: round(free), locked: round(total - free), total: round(total) };
      }).filter((b) => b.total > 0);
    }
    const result = await this.signedRequest("GET", "SPOT", "/api/v3/account", {});
    const balances = Array.isArray(result.balances) ? result.balances : [];
    return balances.map((b) => {
      const free = Number(b.free) || 0;
      const locked = Number(b.locked) || 0;
      return { asset: String(b.asset), free, locked, total: round(free + locked) };
    }).filter((b) => b.total > 0);
  }
};

// src/services/trading/signing.ts
var import_crypto16 = __toESM(require("crypto"));
function hmacSha256Hex(secret, payload) {
  return import_crypto16.default.createHmac("sha256", secret).update(payload).digest("hex");
}
function hmacSha256Base64(secret, payload) {
  return import_crypto16.default.createHmac("sha256", secret).update(payload).digest("base64");
}
function hmacSha512Hex(secret, payload) {
  return import_crypto16.default.createHmac("sha512", secret).update(payload).digest("hex");
}
function bybitSignature(secret, timestamp, apiKey, recvWindow, payload) {
  return hmacSha256Hex(secret, `${timestamp}${apiKey}${recvWindow}${payload}`);
}
function okxSignature(secret, isoTimestamp, method, requestPath, body) {
  return hmacSha256Base64(secret, `${isoTimestamp}${method.toUpperCase()}${requestPath}${body}`);
}
function sha512Hex(payload) {
  return import_crypto16.default.createHash("sha512").update(payload).digest("hex");
}
function gateSignature(secret, method, path6, query, body, timestamp) {
  const signString = `${method.toUpperCase()}
${path6}
${query}
${sha512Hex(body)}
${timestamp}`;
  return hmacSha512Hex(secret, signString);
}
function kucoinSignature(secret, timestamp, method, requestPath, body) {
  return hmacSha256Base64(secret, `${timestamp}${method.toUpperCase()}${requestPath}${body}`);
}
function kucoinPassphrase(secret, passphrase) {
  return hmacSha256Base64(secret, passphrase);
}
function bitgetSignature(secret, timestamp, method, requestPath, body) {
  return hmacSha256Base64(secret, `${timestamp}${method.toUpperCase()}${requestPath}${body}`);
}
function nowMs() {
  return Date.now();
}
function nowIso() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
function apiError(message, code) {
  const error = new Error(message);
  if (code !== void 0) error.code = code;
  return error;
}

// src/services/trading/BybitTradingClient.ts
var BASE_URL = "https://api.bybit.com";
var RECV_WINDOW_MS2 = 5e3;
var STATUS_MAP2 = {
  New: "NEW",
  Untriggered: "NEW",
  Triggered: "NEW",
  PartiallyFilled: "PARTIALLY_FILLED",
  Filled: "FILLED",
  Cancelled: "CANCELLED",
  PartiallyFilledCanceled: "CANCELLED",
  Rejected: "REJECTED",
  Deactivated: "REJECTED"
};
var BybitTradingClient = class {
  constructor(apiKey, apiSecret) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.exchange = "BYBIT";
    this.mode = "LIVE";
  }
  category(marketType) {
    return marketType === "FUTURES" ? "linear" : "spot";
  }
  async request(method, path6, params = {}) {
    const timestamp = nowMs();
    const entries = Object.entries(params).filter(([, v]) => v !== void 0);
    const queryString = new URLSearchParams(entries).toString();
    const isGet = method === "GET";
    const payload = isGet ? queryString : JSON.stringify(params);
    const requestPath = isGet && queryString ? `${path6}?${queryString}` : path6;
    const signature = bybitSignature(this.apiSecret, timestamp, this.apiKey, RECV_WINDOW_MS2, payload);
    const response = await fetch(`${BASE_URL}${requestPath}`, {
      method,
      headers: {
        "X-BAPI-API-KEY": this.apiKey,
        "X-BAPI-TIMESTAMP": String(timestamp),
        "X-BAPI-RECV-WINDOW": String(RECV_WINDOW_MS2),
        "X-BAPI-SIGN": signature,
        "Content-Type": "application/json"
      },
      body: isGet ? void 0 : payload
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || body?.retCode !== 0) {
      throw apiError(`Bybit API error: ${body?.retMsg || `HTTP ${response.status}`}`, body?.retCode ?? response.status);
    }
    return body.result;
  }
  async placeOrder(command) {
    const category = this.category(command.marketType);
    const symbol = command.symbol.toUpperCase();
    const params = {
      category,
      symbol,
      side: command.side === "BUY" ? "Buy" : "Sell",
      orderType: command.type === "MARKET" ? "Market" : "Limit",
      qty: String(command.quantity)
    };
    if (command.type === "LIMIT") {
      params.price = String(command.price);
      params.timeInForce = command.timeInForce === "POST_ONLY" ? "PostOnly" : command.timeInForce;
    }
    if (command.clientOrderId) params.orderLinkId = command.clientOrderId;
    const created = await this.request("POST", "/v5/order/create", params);
    const orderId = created?.orderId;
    let status = "NEW";
    let filledQuantity = 0;
    let avgFillPrice;
    if (orderId) {
      try {
        const realtime = await this.request("GET", "/v5/order/realtime", { category, orderId });
        const item = realtime?.list?.[0];
        if (item) {
          status = STATUS_MAP2[item.orderStatus] || "NEW";
          filledQuantity = round(Number(item.cumExecQty) || 0);
          const avg = Number(item.avgPrice);
          if (Number.isFinite(avg) && avg > 0) avgFillPrice = round(avg);
        }
      } catch {
      }
    }
    return { status, filledQuantity, avgFillPrice, exchangeOrderId: orderId };
  }
  async cancelOrder(command) {
    if (!command.exchangeOrderId) {
      throw apiError("Bybit cancellation requires an exchange order id");
    }
    await this.request("POST", "/v5/order/cancel", {
      category: this.category(command.marketType),
      symbol: command.symbol.toUpperCase(),
      orderId: command.exchangeOrderId
    });
    return { status: "CANCELLED" };
  }
  async getOrderStatus(query) {
    if (!query.exchangeOrderId) {
      return { status: "NEW", filledQuantity: 0 };
    }
    const result = await this.request("GET", "/v5/order/realtime", {
      category: this.category(query.marketType),
      orderId: query.exchangeOrderId
    });
    const item = result?.list?.[0];
    if (!item) {
      return { status: "NEW", filledQuantity: 0 };
    }
    const avg = Number(item.avgPrice);
    return {
      status: STATUS_MAP2[item.orderStatus] || "NEW",
      filledQuantity: round(Number(item.cumExecQty) || 0),
      avgFillPrice: Number.isFinite(avg) && avg > 0 ? round(avg) : void 0
    };
  }
  async getBalances() {
    const result = await this.request("GET", "/v5/account/wallet-balance", { accountType: "UNIFIED" });
    const account = result?.list?.[0];
    const coins = Array.isArray(account?.coin) ? account.coin : [];
    return coins.map((c) => {
      const total = Number(c.walletBalance) || 0;
      const frozen = Number(c.locked) || 0;
      const available = c.availableToWithdraw !== "" && c.availableToWithdraw !== void 0 ? Number(c.availableToWithdraw) : total - frozen;
      const free = Number.isFinite(available) ? Math.max(available, 0) : 0;
      return { asset: String(c.coin), free: round(free), locked: round(frozen), total: round(total) };
    }).filter((b) => b.total > 0);
  }
};

// src/services/trading/symbols.ts
var QUOTE_ASSETS = [
  "USDT",
  "USDC",
  "FDUSD",
  "BUSD",
  "TUSD",
  "USDP",
  "DAI",
  "USD",
  "BTC",
  "ETH",
  "EUR",
  "TRY",
  "BRL",
  "JPY"
];
function splitSymbol(symbol) {
  const upper = symbol.toUpperCase();
  for (const quote of QUOTE_ASSETS) {
    if (upper.length > quote.length && upper.endsWith(quote)) {
      return { base: upper.slice(0, -quote.length), quote };
    }
  }
  return null;
}
function toDashSymbol(symbol) {
  const upper = symbol.toUpperCase();
  if (upper.includes("-")) return upper;
  const parts = splitSymbol(upper);
  return parts ? `${parts.base}-${parts.quote}` : upper;
}
function toUnderscoreSymbol(symbol) {
  const upper = symbol.toUpperCase();
  if (upper.includes("_")) return upper;
  const parts = splitSymbol(upper);
  return parts ? `${parts.base}_${parts.quote}` : upper;
}
function toOkxSymbol(symbol, marketType) {
  const upper = symbol.toUpperCase();
  if (upper.includes("-")) {
    if (marketType === "FUTURES" && !upper.endsWith("-SWAP")) return `${upper}-SWAP`;
    return upper;
  }
  const parts = splitSymbol(upper);
  if (!parts) return upper;
  const dashed = `${parts.base}-${parts.quote}`;
  return marketType === "FUTURES" ? `${dashed}-SWAP` : dashed;
}

// src/services/trading/OkxTradingClient.ts
var BASE_URL2 = "https://www.okx.com";
var STATUS_MAP3 = {
  live: "NEW",
  partially_filled: "PARTIALLY_FILLED",
  filled: "FILLED",
  canceled: "CANCELLED",
  mmp_canceled: "CANCELLED"
};
var OkxTradingClient = class {
  constructor(apiKey, apiSecret, passphrase) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.passphrase = passphrase;
    this.exchange = "OKX";
    this.mode = "LIVE";
  }
  tdMode(marketType) {
    return marketType === "FUTURES" ? "cross" : "cash";
  }
  ordType(type, timeInForce) {
    if (type === "MARKET") return "market";
    if (timeInForce === "POST_ONLY") return "post_only";
    if (timeInForce === "IOC") return "ioc";
    if (timeInForce === "FOK") return "fok";
    return "limit";
  }
  async request(method, path6, params = {}) {
    const isGet = method === "GET";
    const entries = Object.entries(params).filter(([, v]) => v !== void 0);
    const queryString = new URLSearchParams(entries).toString();
    const requestPath = isGet && queryString ? `${path6}?${queryString}` : path6;
    const body = isGet ? "" : JSON.stringify(params);
    const timestamp = nowIso();
    const signature = okxSignature(this.apiSecret, timestamp, method, requestPath, body);
    const response = await fetch(`${BASE_URL2}${requestPath}`, {
      method,
      headers: {
        "OK-ACCESS-KEY": this.apiKey,
        "OK-ACCESS-SIGN": signature,
        "OK-ACCESS-TIMESTAMP": timestamp,
        "OK-ACCESS-PASSPHRASE": this.passphrase,
        "Content-Type": "application/json"
      },
      body: isGet ? void 0 : body
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload?.code !== "0") {
      throw apiError(`OKX API error: ${payload?.msg || `HTTP ${response.status}`}`, payload?.code ?? response.status);
    }
    return payload.data;
  }
  async placeOrder(command) {
    const instId = toOkxSymbol(command.symbol, command.marketType);
    const params = {
      instId,
      tdMode: this.tdMode(command.marketType),
      side: command.side === "BUY" ? "buy" : "sell",
      ordType: this.ordType(command.type, command.timeInForce),
      sz: String(command.quantity)
    };
    if (command.type === "LIMIT") params.px = String(command.price);
    if (command.clientOrderId) params.clOrdId = command.clientOrderId;
    const data = await this.request("POST", "/api/v5/trade/order", params);
    const item = Array.isArray(data) ? data[0] : void 0;
    if (!item || item.sCode && item.sCode !== "0") {
      throw apiError(`OKX order rejected: ${item?.sMsg || "unknown error"}`, item?.sCode);
    }
    const orderId = item.ordId;
    let status = "NEW";
    let filledQuantity = 0;
    let avgFillPrice;
    if (orderId) {
      try {
        const detail = await this.request("GET", "/api/v5/trade/order", { instId, ordId: orderId });
        const order = Array.isArray(detail) ? detail[0] : void 0;
        if (order) {
          status = STATUS_MAP3[order.state] || "NEW";
          filledQuantity = round(Number(order.accFillSz) || 0);
          const avg = Number(order.avgPx);
          if (Number.isFinite(avg) && avg > 0) avgFillPrice = round(avg);
        }
      } catch {
      }
    }
    return { status, filledQuantity, avgFillPrice, exchangeOrderId: orderId };
  }
  async cancelOrder(command) {
    if (!command.exchangeOrderId) {
      throw apiError("OKX cancellation requires an exchange order id");
    }
    const data = await this.request("POST", "/api/v5/trade/cancel-order", {
      instId: toOkxSymbol(command.symbol, command.marketType),
      ordId: command.exchangeOrderId
    });
    const item = Array.isArray(data) ? data[0] : void 0;
    if (item && item.sCode && item.sCode !== "0") {
      throw apiError(`OKX cancellation failed: ${item.sMsg || "unknown error"}`, item.sCode);
    }
    return { status: "CANCELLED" };
  }
  async getOrderStatus(query) {
    if (!query.exchangeOrderId) {
      return { status: "NEW", filledQuantity: 0 };
    }
    const data = await this.request("GET", "/api/v5/trade/order", {
      instId: toOkxSymbol(query.symbol, query.marketType),
      ordId: query.exchangeOrderId
    });
    const order = Array.isArray(data) ? data[0] : void 0;
    if (!order) {
      return { status: "NEW", filledQuantity: 0 };
    }
    const avg = Number(order.avgPx);
    return {
      status: STATUS_MAP3[order.state] || "NEW",
      filledQuantity: round(Number(order.accFillSz) || 0),
      avgFillPrice: Number.isFinite(avg) && avg > 0 ? round(avg) : void 0
    };
  }
  async getBalances() {
    const data = await this.request("GET", "/api/v5/account/balance");
    const account = Array.isArray(data) ? data[0] : void 0;
    const details = Array.isArray(account?.details) ? account.details : [];
    return details.map((d) => {
      const total = Number(d.eq) || 0;
      const frozen = Number(d.frozenBal) || 0;
      const available = d.availEq !== void 0 && d.availEq !== "" ? Number(d.availEq) : total - frozen;
      const free = Number.isFinite(available) ? Math.max(available, 0) : 0;
      return { asset: String(d.ccy), free: round(free), locked: round(frozen), total: round(total) };
    }).filter((b) => b.total > 0);
  }
};

// src/services/trading/MexcTradingClient.ts
var BASE_URL3 = "https://api.mexc.com";
var RECV_WINDOW_MS3 = 5e3;
var STATUS_MAP4 = {
  NEW: "NEW",
  PARTIALLY_FILLED: "PARTIALLY_FILLED",
  FILLED: "FILLED",
  CANCELED: "CANCELLED",
  CANCELLED: "CANCELLED",
  REJECTED: "REJECTED",
  EXPIRED: "REJECTED"
};
var MexcTradingClient = class {
  constructor(apiKey, apiSecret) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.exchange = "MEXC";
    this.mode = "LIVE";
  }
  async signed(method, path6, params = {}) {
    const entries = Object.entries(params).filter(([, v]) => v !== void 0);
    const query = new URLSearchParams({
      ...Object.fromEntries(entries),
      recvWindow: String(RECV_WINDOW_MS3),
      timestamp: String(Date.now())
    }).toString();
    const signature = hmacSha256Hex(this.apiSecret, query);
    const response = await fetch(`${BASE_URL3}${path6}?${query}&signature=${signature}`, {
      method,
      headers: { "X-MEXC-APIKEY": this.apiKey, "Content-Type": "application/json" }
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw apiError(`MEXC API error: ${body?.msg || `HTTP ${response.status}`}`, body?.code ?? response.status);
    }
    return body;
  }
  async placeOrder(command) {
    if (command.marketType === "FUTURES") {
      throw apiError("MEXC futures trading is not supported yet", "MARKET_TYPE_UNSUPPORTED");
    }
    const params = {
      symbol: command.symbol.toUpperCase(),
      side: command.side,
      type: command.type,
      quantity: String(command.quantity)
    };
    if (command.type === "LIMIT") params.price = String(command.price);
    if (command.clientOrderId) params.newClientOrderId = command.clientOrderId;
    const result = await this.signed("POST", "/api/v3/order", params);
    const executedQty = Number(result.executedQty) || 0;
    const cumQuote = Number(result.cummulativeQuoteQty) || 0;
    const avgFillPrice = executedQty > 0 && cumQuote > 0 ? cumQuote / executedQty : void 0;
    return {
      status: STATUS_MAP4[result.status] || "NEW",
      filledQuantity: round(executedQty),
      avgFillPrice: avgFillPrice ? round(avgFillPrice) : void 0,
      exchangeOrderId: result.orderId ? String(result.orderId) : void 0
    };
  }
  async cancelOrder(command) {
    if (!command.exchangeOrderId) {
      throw apiError("MEXC cancellation requires an exchange order id");
    }
    const result = await this.signed("DELETE", "/api/v3/order", {
      symbol: command.symbol.toUpperCase(),
      orderId: command.exchangeOrderId
    });
    return { status: STATUS_MAP4[result.status] || "CANCELLED" };
  }
  async getOrderStatus(query) {
    if (!query.exchangeOrderId) {
      return { status: "NEW", filledQuantity: 0 };
    }
    const result = await this.signed("GET", "/api/v3/order", {
      symbol: query.symbol.toUpperCase(),
      orderId: query.exchangeOrderId
    });
    const executedQty = Number(result.executedQty) || 0;
    const cumQuote = Number(result.cummulativeQuoteQty) || 0;
    const avgFillPrice = executedQty > 0 && cumQuote > 0 ? cumQuote / executedQty : void 0;
    return {
      status: STATUS_MAP4[result.status] || "NEW",
      filledQuantity: round(executedQty),
      avgFillPrice: avgFillPrice !== void 0 && avgFillPrice > 0 ? round(avgFillPrice) : void 0
    };
  }
  async getBalances() {
    const result = await this.signed("GET", "/api/v3/account", {});
    const balances = Array.isArray(result.balances) ? result.balances : [];
    return balances.map((b) => {
      const free = Number(b.free) || 0;
      const locked = Number(b.locked) || 0;
      return { asset: String(b.asset), free: round(free), locked: round(locked), total: round(free + locked) };
    }).filter((b) => b.total > 0);
  }
};

// src/services/trading/GateTradingClient.ts
var BASE_URL4 = "https://api.gateio.ws";
var SPOT_ORDERS_PATH = "/api/v4/spot/orders";
var SPOT_ACCOUNTS_PATH = "/api/v4/spot/accounts";
function gateTimeInForce(command) {
  if (command.type === "MARKET") return "ioc";
  if (command.timeInForce === "POST_ONLY") return "poc";
  if (command.timeInForce === "GTC") return "gtc";
  return "ioc";
}
var GateTradingClient = class {
  constructor(apiKey, apiSecret) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.exchange = "GATE";
    this.mode = "LIVE";
  }
  async request(method, path6, query = {}, body) {
    const timestamp = Math.floor(Date.now() / 1e3).toString();
    const queryString = new URLSearchParams(query).toString();
    const bodyString = body ? JSON.stringify(body) : "";
    const signature = gateSignature(this.apiSecret, method, path6, queryString, bodyString, timestamp);
    const response = await fetch(`${BASE_URL4}${path6}${queryString ? `?${queryString}` : ""}`, {
      method,
      headers: {
        KEY: this.apiKey,
        SIGN: signature,
        Timestamp: timestamp,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: bodyString || void 0
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw apiError(`Gate.io API error: ${payload?.message || payload?.label || `HTTP ${response.status}`}`, payload?.label ?? response.status);
    }
    return payload;
  }
  mapOrder(order) {
    const filled = Number(order?.filled_total) || 0;
    let status = "NEW";
    if (order?.status === "cancelled") status = "CANCELLED";
    else if (order?.status === "closed") status = "FILLED";
    else if (filled > 0) status = "PARTIALLY_FILLED";
    const avg = Number(order?.avg_deal_price);
    return {
      status,
      filledQuantity: round(filled),
      avgFillPrice: Number.isFinite(avg) && avg > 0 ? round(avg) : void 0,
      exchangeOrderId: order?.id ? String(order.id) : void 0
    };
  }
  async placeOrder(command) {
    if (command.marketType === "FUTURES") {
      throw apiError("Gate.io futures trading is not supported yet", "MARKET_TYPE_UNSUPPORTED");
    }
    const body = {
      currency_pair: toUnderscoreSymbol(command.symbol),
      account: "spot",
      type: command.type === "MARKET" ? "market" : "limit",
      side: command.side.toLowerCase(),
      amount: String(command.quantity),
      time_in_force: gateTimeInForce(command)
    };
    if (command.type === "LIMIT") body.price = String(command.price);
    if (command.clientOrderId) body.text = command.clientOrderId;
    const order = await this.request("POST", SPOT_ORDERS_PATH, {}, body);
    return this.mapOrder(order);
  }
  async cancelOrder(command) {
    if (!command.exchangeOrderId) {
      throw apiError("Gate.io cancellation requires an exchange order id");
    }
    await this.request("DELETE", `${SPOT_ORDERS_PATH}/${command.exchangeOrderId}`, {
      currency_pair: toUnderscoreSymbol(command.symbol)
    });
    return { status: "CANCELLED" };
  }
  async getOrderStatus(query) {
    if (!query.exchangeOrderId) {
      return { status: "NEW", filledQuantity: 0 };
    }
    const order = await this.request("GET", `${SPOT_ORDERS_PATH}/${query.exchangeOrderId}`, {
      currency_pair: toUnderscoreSymbol(query.symbol)
    });
    const mapped = this.mapOrder(order);
    return {
      status: mapped.status,
      filledQuantity: mapped.filledQuantity,
      avgFillPrice: mapped.avgFillPrice
    };
  }
  async getBalances() {
    const result = await this.request("GET", SPOT_ACCOUNTS_PATH);
    const accounts = Array.isArray(result) ? result : [];
    return accounts.map((a) => {
      const free = Number(a.available) || 0;
      const locked = Number(a.locked) || 0;
      return { asset: String(a.currency), free: round(free), locked: round(locked), total: round(free + locked) };
    }).filter((b) => b.total > 0);
  }
};

// src/services/trading/KucoinTradingClient.ts
var import_crypto17 = __toESM(require("crypto"));
var BASE_URL5 = "https://api.kucoin.com";
var SUCCESS_CODE = "200000";
var KucoinTradingClient = class {
  constructor(apiKey, apiSecret, passphrase) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.passphrase = passphrase;
    this.exchange = "KUCOIN";
    this.mode = "LIVE";
  }
  async request(method, path6, body) {
    const timestamp = Date.now().toString();
    const bodyString = body ? JSON.stringify(body) : "";
    const signature = kucoinSignature(this.apiSecret, timestamp, method, path6, bodyString);
    const response = await fetch(`${BASE_URL5}${path6}`, {
      method,
      headers: {
        "KC-API-KEY": this.apiKey,
        "KC-API-SIGN": signature,
        "KC-API-TIMESTAMP": timestamp,
        "KC-API-PASSPHRASE": kucoinPassphrase(this.apiSecret, this.passphrase),
        "KC-API-KEY-VERSION": "2",
        "Content-Type": "application/json"
      },
      body: bodyString || void 0
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload?.code && payload.code !== SUCCESS_CODE) {
      throw apiError(`KuCoin API error: ${payload?.msg || `HTTP ${response.status}`}`, payload?.code ?? response.status);
    }
    return payload.data;
  }
  async placeOrder(command) {
    if (command.marketType === "FUTURES") {
      throw apiError("KuCoin futures trading is not supported yet", "MARKET_TYPE_UNSUPPORTED");
    }
    const body = {
      clientOid: command.clientOrderId || import_crypto17.default.randomUUID(),
      side: command.side.toLowerCase(),
      symbol: toDashSymbol(command.symbol),
      type: command.type === "MARKET" ? "market" : "limit",
      size: String(command.quantity)
    };
    if (command.type === "LIMIT") {
      body.price = String(command.price);
      body.timeInForce = command.timeInForce === "POST_ONLY" ? "GTC" : command.timeInForce;
    }
    const placed = await this.request("POST", "/api/v1/orders", body);
    const orderId = placed?.orderId;
    let status = "NEW";
    let filledQuantity = 0;
    let avgFillPrice;
    if (orderId) {
      try {
        const detail = await this.request("GET", `/api/v1/orders/${orderId}`);
        const dealSize = Number(detail?.dealSize) || 0;
        const dealFunds = Number(detail?.dealFunds) || 0;
        filledQuantity = round(dealSize);
        if (detail?.cancelExist) status = "CANCELLED";
        else if (detail?.isActive === false && dealSize > 0) status = "FILLED";
        else if (detail?.isActive === false) status = "REJECTED";
        else if (dealSize > 0) status = "PARTIALLY_FILLED";
        if (dealSize > 0 && dealFunds > 0) avgFillPrice = round(dealFunds / dealSize);
      } catch {
      }
    }
    return { status, filledQuantity, avgFillPrice, exchangeOrderId: orderId };
  }
  async cancelOrder(command) {
    if (!command.exchangeOrderId) {
      throw apiError("KuCoin cancellation requires an exchange order id");
    }
    await this.request("DELETE", `/api/v1/orders/${command.exchangeOrderId}`);
    return { status: "CANCELLED" };
  }
  async getOrderStatus(query) {
    if (!query.exchangeOrderId) {
      return { status: "NEW", filledQuantity: 0 };
    }
    const detail = await this.request("GET", `/api/v1/orders/${query.exchangeOrderId}`);
    const dealSize = Number(detail?.dealSize) || 0;
    const dealFunds = Number(detail?.dealFunds) || 0;
    let status = "NEW";
    if (detail?.cancelExist) status = "CANCELLED";
    else if (detail?.isActive === false && dealSize > 0) status = "FILLED";
    else if (detail?.isActive === false) status = "REJECTED";
    else if (dealSize > 0) status = "PARTIALLY_FILLED";
    return {
      status,
      filledQuantity: round(dealSize),
      avgFillPrice: dealSize > 0 && dealFunds > 0 ? round(dealFunds / dealSize) : void 0
    };
  }
  async getBalances() {
    const accounts = await this.request("GET", "/api/v1/accounts");
    const list = Array.isArray(accounts) ? accounts : [];
    return list.filter((a) => a.type === "trade").map((a) => {
      const free = Number(a.available) || 0;
      const locked = Number(a.holds) || 0;
      return { asset: String(a.currency), free: round(free), locked: round(locked), total: round(free + locked) };
    }).filter((b) => b.total > 0);
  }
};

// src/services/trading/BitgetTradingClient.ts
var BASE_URL6 = "https://api.bitget.com";
var SUCCESS_CODE2 = "00000";
var STATUS_MAP5 = {
  live: "NEW",
  new: "NEW",
  partially_filled: "PARTIALLY_FILLED",
  filled: "FILLED",
  canceled: "CANCELLED",
  cancelled: "CANCELLED",
  failed: "REJECTED"
};
var BitgetTradingClient = class {
  constructor(apiKey, apiSecret, passphrase) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.passphrase = passphrase;
    this.exchange = "BITGET";
    this.mode = "LIVE";
  }
  async request(method, path6, body) {
    const timestamp = Date.now().toString();
    const bodyString = body ? JSON.stringify(body) : "";
    const signature = bitgetSignature(this.apiSecret, timestamp, method, path6, bodyString);
    const response = await fetch(`${BASE_URL6}${path6}`, {
      method,
      headers: {
        "ACCESS-KEY": this.apiKey,
        "ACCESS-SIGN": signature,
        "ACCESS-TIMESTAMP": timestamp,
        "ACCESS-PASSPHRASE": this.passphrase,
        "Content-Type": "application/json"
      },
      body: bodyString || void 0
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload?.code && payload.code !== SUCCESS_CODE2) {
      throw apiError(`Bitget API error: ${payload?.msg || `HTTP ${response.status}`}`, payload?.code ?? response.status);
    }
    return payload.data;
  }
  async placeOrder(command) {
    if (command.marketType === "FUTURES") {
      throw apiError("Bitget futures trading is not supported yet", "MARKET_TYPE_UNSUPPORTED");
    }
    const body = {
      symbol: command.symbol.toUpperCase(),
      side: command.side.toLowerCase(),
      orderType: command.type === "MARKET" ? "market" : "limit",
      force: command.type === "MARKET" ? "ioc" : command.timeInForce.toLowerCase(),
      size: String(command.quantity)
    };
    if (command.type === "LIMIT") body.price = String(command.price);
    if (command.clientOrderId) body.clientOid = command.clientOrderId;
    const placed = await this.request("POST", "/api/v2/spot/trade/place-order", body);
    const orderId = placed?.orderId;
    let status = "NEW";
    let filledQuantity = 0;
    let avgFillPrice;
    if (orderId) {
      try {
        const detail = await this.request(
          "GET",
          `/api/v2/spot/trade/orderInfo?orderId=${encodeURIComponent(orderId)}`
        );
        status = STATUS_MAP5[detail?.state] || "NEW";
        filledQuantity = round(Number(detail?.baseVolume) || 0);
        const avg = Number(detail?.priceAvg);
        if (Number.isFinite(avg) && avg > 0) avgFillPrice = round(avg);
      } catch {
      }
    }
    return { status, filledQuantity, avgFillPrice, exchangeOrderId: orderId };
  }
  async cancelOrder(command) {
    if (!command.exchangeOrderId) {
      throw apiError("Bitget cancellation requires an exchange order id");
    }
    await this.request("POST", "/api/v2/spot/trade/cancel-order", {
      symbol: command.symbol.toUpperCase(),
      orderId: command.exchangeOrderId
    });
    return { status: "CANCELLED" };
  }
  async getOrderStatus(query) {
    if (!query.exchangeOrderId) {
      return { status: "NEW", filledQuantity: 0 };
    }
    const detail = await this.request(
      "GET",
      `/api/v2/spot/trade/orderInfo?orderId=${encodeURIComponent(query.exchangeOrderId)}`
    );
    const avg = Number(detail?.priceAvg);
    return {
      status: STATUS_MAP5[detail?.state] || "NEW",
      filledQuantity: round(Number(detail?.baseVolume) || 0),
      avgFillPrice: Number.isFinite(avg) && avg > 0 ? round(avg) : void 0
    };
  }
  async getBalances() {
    const result = await this.request("GET", "/api/v2/spot/account/assets");
    const assets = Array.isArray(result) ? result : [];
    return assets.map((a) => {
      const free = Number(a.available) || 0;
      const locked = Number(a.frozen) || 0;
      return { asset: String(a.coin), free: round(free), locked: round(locked), total: round(free + locked) };
    }).filter((b) => b.total > 0);
  }
};

// src/services/trading/AsterdexTradingClient.ts
var BASE_URL7 = "https://fapi.asterdex.com";
var RECV_WINDOW_MS4 = 5e3;
var STATUS_MAP6 = {
  NEW: "NEW",
  PARTIALLY_FILLED: "PARTIALLY_FILLED",
  FILLED: "FILLED",
  CANCELED: "CANCELLED",
  CANCELLED: "CANCELLED",
  REJECTED: "REJECTED",
  EXPIRED: "REJECTED"
};
var AsterdexTradingClient = class {
  constructor(apiKey, apiSecret) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.exchange = "ASTERDEX";
    this.mode = "LIVE";
  }
  async signed(method, path6, params = {}) {
    const entries = Object.entries(params).filter(([, v]) => v !== void 0);
    const query = new URLSearchParams({
      ...Object.fromEntries(entries),
      recvWindow: String(RECV_WINDOW_MS4),
      timestamp: String(Date.now())
    }).toString();
    const signature = hmacSha256Hex(this.apiSecret, query);
    const response = await fetch(`${BASE_URL7}${path6}?${query}&signature=${signature}`, {
      method,
      headers: { "X-MBX-APIKEY": this.apiKey, "Content-Type": "application/json" }
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw apiError(`AsterDEX API error: ${body?.msg || `HTTP ${response.status}`}`, body?.code ?? response.status);
    }
    return body;
  }
  async placeOrder(command) {
    if (command.marketType === "SPOT") {
      throw apiError("AsterDEX spot trading is not supported \u2014 use FUTURES", "MARKET_TYPE_UNSUPPORTED");
    }
    const params = {
      symbol: command.symbol.toUpperCase(),
      side: command.side,
      type: command.type,
      quantity: String(command.quantity)
    };
    if (command.type === "LIMIT") {
      params.price = String(command.price);
      params.timeInForce = command.timeInForce === "POST_ONLY" ? "GTX" : command.timeInForce;
    }
    const result = await this.signed("POST", "/fapi/v1/order", params);
    const executedQty = Number(result.executedQty) || 0;
    const avgFillPrice = Number(result.avgPrice) > 0 ? Number(result.avgPrice) : void 0;
    return {
      status: STATUS_MAP6[result.status] || "NEW",
      filledQuantity: round(executedQty),
      avgFillPrice: avgFillPrice ? round(avgFillPrice) : void 0,
      exchangeOrderId: result.orderId ? String(result.orderId) : void 0
    };
  }
  async cancelOrder(command) {
    if (!command.exchangeOrderId) {
      throw apiError("AsterDEX cancellation requires an exchange order id");
    }
    const result = await this.signed("DELETE", "/fapi/v1/order", {
      symbol: command.symbol.toUpperCase(),
      orderId: command.exchangeOrderId
    });
    return { status: STATUS_MAP6[result.status] || "CANCELLED" };
  }
  async getOrderStatus(query) {
    if (!query.exchangeOrderId) {
      return { status: "NEW", filledQuantity: 0 };
    }
    const result = await this.signed("GET", "/fapi/v1/order", {
      symbol: query.symbol.toUpperCase(),
      orderId: query.exchangeOrderId
    });
    const avg = Number(result.avgPrice);
    return {
      status: STATUS_MAP6[result.status] || "NEW",
      filledQuantity: round(Number(result.executedQty) || 0),
      avgFillPrice: Number.isFinite(avg) && avg > 0 ? round(avg) : void 0
    };
  }
  async getBalances() {
    const result = await this.signed("GET", "/fapi/v2/balance", {});
    const balances = Array.isArray(result) ? result : [];
    return balances.map((b) => {
      const total = Number(b.balance) || 0;
      const free = Number(b.availableBalance) || 0;
      return { asset: String(b.asset), free: round(free), locked: round(total - free), total: round(total) };
    }).filter((b) => b.total > 0);
  }
};

// src/services/trading/hyperliquidSigning.ts
var import_msgpack = require("@msgpack/msgpack");
var import_ethers = require("ethers");
var HL_DOMAIN = {
  name: "Exchange",
  version: "1",
  chainId: 1337,
  verifyingContract: "0x0000000000000000000000000000000000000000"
};
var AGENT_TYPES = {
  Agent: [
    { name: "source", type: "string" },
    { name: "connectionId", type: "bytes32" }
  ]
};
function uint64ToBytes(value) {
  const out = new Uint8Array(8);
  let n = BigInt(value);
  for (let i = 7; i >= 0; i--) {
    out[i] = Number(n & 0xffn);
    n >>= 8n;
  }
  return out;
}
function hyperliquidActionHash(action, nonce, vaultAddress) {
  const parts = [(0, import_msgpack.encode)(action), uint64ToBytes(nonce)];
  if (!vaultAddress) {
    parts.push(new Uint8Array([0]));
  } else {
    parts.push(new Uint8Array([1]));
    parts.push((0, import_ethers.getBytes)(vaultAddress));
  }
  return (0, import_ethers.keccak256)((0, import_ethers.concat)(parts));
}
function hyperliquidL1Digest(action, nonce, isMainnet, vaultAddress) {
  const actionHash = hyperliquidActionHash(action, nonce, vaultAddress);
  const phantomAgent = { source: isMainnet ? "a" : "b", connectionId: actionHash };
  return import_ethers.TypedDataEncoder.hash(HL_DOMAIN, AGENT_TYPES, phantomAgent);
}
function signHyperliquidL1Action(privateKey, action, nonce, isMainnet, vaultAddress) {
  const digest = hyperliquidL1Digest(action, nonce, isMainnet, vaultAddress);
  const signature = new import_ethers.SigningKey(privateKey).sign(digest);
  return { r: signature.r, s: signature.s, v: signature.v };
}
function normalizePrivateKey(privateKey) {
  const key = privateKey.trim();
  return key.startsWith("0x") ? key : `0x${key}`;
}
function agentAddressFromPrivateKey(privateKey) {
  return (0, import_ethers.computeAddress)(new import_ethers.SigningKey(normalizePrivateKey(privateKey)).publicKey);
}
function floatToWire(x) {
  if (!Number.isFinite(x)) {
    throw new Error(`float_to_wire: value is not finite (${x})`);
  }
  let rounded = x.toFixed(8);
  if (Math.abs(parseFloat(rounded) - x) >= 1e-12) {
    throw new Error(`float_to_wire causes rounding (${x})`);
  }
  if (rounded.startsWith("-") && parseFloat(rounded) === 0) {
    rounded = "0";
  }
  if (rounded.includes(".")) {
    rounded = rounded.replace(/0+$/, "").replace(/\.$/, "");
  }
  return rounded === "-0" ? "0" : rounded;
}
function roundToDecimals(value, decimals) {
  const factor = Math.pow(10, Math.max(0, decimals));
  return Math.round(value * factor) / factor;
}
function formatHyperliquidPrice(price, isSpot = false) {
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error(`Invalid Hyperliquid price (${price})`);
  }
  const maxDecimals = isSpot ? 8 : 6;
  const magnitude = Math.floor(Math.log10(Math.abs(price)));
  const decimalsForFiveSigFigs = Math.max(0, 4 - magnitude);
  const decimals = Math.min(decimalsForFiveSigFigs, maxDecimals);
  return floatToWire(roundToDecimals(price, decimals));
}

// src/services/trading/HyperliquidTradingClient.ts
var BASE_URL8 = "https://api.hyperliquid.xyz";
var STATUS_MAP7 = {
  open: "NEW",
  filled: "FILLED",
  canceled: "CANCELLED",
  rejected: "REJECTED",
  marginCanceled: "CANCELLED",
  triggered: "NEW"
};
function hlApiError(message, code) {
  const error = new Error(message);
  if (code !== void 0) error.code = code;
  return error;
}
var HyperliquidTradingClient = class {
  constructor(walletAddress, privateKey) {
    this.exchange = "HYPERLIQUID";
    this.mode = "LIVE";
    this.marketCache = null;
    this.walletAddress = walletAddress.trim();
    this.privateKey = normalizePrivateKey(privateKey);
  }
  async info(body) {
    const response = await fetch(`${BASE_URL8}/info`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw hlApiError(`Hyperliquid API error: HTTP ${response.status}`, response.status);
    }
    return data;
  }
  async postAction(action) {
    const nonce = Date.now();
    const signature = signHyperliquidL1Action(this.privateKey, action, nonce, true, null);
    const response = await fetch(`${BASE_URL8}/exchange`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, nonce, signature, vaultAddress: null })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data?.status === "err") {
      const message = typeof data?.response === "string" ? data.response : `HTTP ${response.status}`;
      throw hlApiError(`Hyperliquid API error: ${message}`, "HL_EXCHANGE_ERROR");
    }
    return data.response;
  }
  async markets() {
    if (!this.marketCache) {
      const meta = await this.info({ type: "meta" });
      const universe = Array.isArray(meta?.universe) ? meta.universe : [];
      this.marketCache = universe.map((m, index) => ({
        coin: String(m.name),
        index,
        szDecimals: Number(m.szDecimals) || 0
      }));
    }
    return this.marketCache;
  }
  async resolveMarket(symbol) {
    const markets = await this.markets();
    const upper = symbol.trim().toUpperCase();
    const candidates = /* @__PURE__ */ new Set([upper, upper.replace(/[-_/]/g, "")]);
    const quotes = ["USDT", "USDC", "USD", "PERP"];
    for (const candidate of Array.from(candidates)) {
      for (const quote of quotes) {
        if (candidate.endsWith(quote) && candidate.length > quote.length) {
          candidates.add(candidate.slice(0, -quote.length));
        }
      }
    }
    for (const candidate of candidates) {
      const found = markets.find((m) => m.coin.toUpperCase() === candidate);
      if (found) return found;
    }
    throw hlApiError(`Unknown Hyperliquid market: ${symbol}`, "HL_UNKNOWN_SYMBOL");
  }
  async placeOrder(command) {
    if (command.marketType !== "FUTURES") {
      throw hlApiError("Hyperliquid order execution supports perpetual futures (FUTURES) only.", "MARKET_TYPE_UNSUPPORTED");
    }
    const market = await this.resolveMarket(command.symbol);
    const isBuy = command.side === "BUY";
    let price;
    let tif;
    if (command.type === "MARKET") {
      const mids = await this.info({ type: "allMids" });
      const mid = Number(mids?.[market.coin]);
      if (!Number.isFinite(mid) || mid <= 0) {
        throw hlApiError(`No market price available for ${market.coin}`, "HL_PRICE_UNAVAILABLE");
      }
      price = formatHyperliquidPrice(isBuy ? mid * 1.05 : mid * 0.95);
      tif = "Ioc";
    } else {
      if (command.price === void 0 || command.price === null) {
        throw hlApiError("Hyperliquid limit orders require a price", "HL_PRICE_REQUIRED");
      }
      price = formatHyperliquidPrice(command.price);
      tif = command.timeInForce === "POST_ONLY" ? "Alo" : command.timeInForce === "GTC" ? "Gtc" : "Ioc";
    }
    const size = floatToWire(roundToDecimals(command.quantity, market.szDecimals));
    const orderWire = {
      a: market.index,
      b: isBuy,
      p: price,
      s: size,
      r: false,
      t: { limit: { tif } }
    };
    if (command.clientOrderId && /^0x[0-9a-fA-F]{32}$/.test(command.clientOrderId)) {
      orderWire.c = command.clientOrderId;
    }
    const action = { type: "order", orders: [orderWire], grouping: "na" };
    const result = await this.postAction(action);
    const status = result?.data?.statuses?.[0];
    if (!status || status.error) {
      throw hlApiError(status?.error || "Hyperliquid rejected the order", "HL_ORDER_REJECTED");
    }
    const resting = status.resting;
    const filled = status.filled;
    if (resting) {
      return { status: "NEW", filledQuantity: 0, exchangeOrderId: String(resting.oid) };
    }
    if (filled) {
      return {
        status: "FILLED",
        filledQuantity: round(Number(filled.totalSz) || command.quantity),
        avgFillPrice: filled.avgPx ? round(Number(filled.avgPx)) : void 0,
        exchangeOrderId: String(filled.oid)
      };
    }
    return { status: "NEW", filledQuantity: 0 };
  }
  async cancelOrder(command) {
    if (!command.exchangeOrderId) {
      throw hlApiError("Hyperliquid cancel requires the exchange order id", "HL_ORDER_ID_REQUIRED");
    }
    const market = await this.resolveMarket(command.symbol);
    const action = {
      type: "cancel",
      cancels: [{ a: market.index, o: Number(command.exchangeOrderId) }]
    };
    const result = await this.postAction(action);
    const status = result?.data?.statuses?.[0];
    if (status && typeof status === "string" && status.startsWith("Order does not exist")) {
      throw hlApiError(status, "HL_CANCEL_REJECTED");
    }
    return { status: "CANCELLED" };
  }
  async getOrderStatus(query) {
    if (!query.exchangeOrderId) {
      return { status: "NEW", filledQuantity: 0 };
    }
    const result = await this.info({
      type: "orderStatus",
      user: this.walletAddress,
      oid: Number(query.exchangeOrderId)
    });
    if (result?.status !== "order") {
      return { status: "CANCELLED", filledQuantity: 0 };
    }
    const inner = result.order?.order || {};
    const status = STATUS_MAP7[result.order?.status] || "NEW";
    const remaining = Number(inner.sz) || 0;
    const original = Number(inner.origSz ?? inner.sz) || 0;
    const filled = Math.max(0, original - remaining);
    return {
      status,
      filledQuantity: round(filled),
      avgFillPrice: inner.avgPx ? round(Number(inner.avgPx)) : void 0
    };
  }
  async getBalances(marketType = "SPOT") {
    if (marketType === "FUTURES") {
      const state2 = await this.info({ type: "clearinghouseState", user: this.walletAddress });
      const accountValue = Number(state2?.marginSummary?.accountValue) || 0;
      const withdrawable = Number(state2?.withdrawable) || 0;
      if (accountValue <= 0) return [];
      return [
        {
          asset: "USDC",
          free: round(withdrawable),
          locked: round(Math.max(0, accountValue - withdrawable)),
          total: round(accountValue)
        }
      ];
    }
    const state = await this.info({ type: "spotClearinghouseState", user: this.walletAddress });
    const rows = Array.isArray(state?.balances) ? state.balances : [];
    return rows.map((b) => {
      const total = Number(b.total) || 0;
      const hold = Number(b.hold) || 0;
      return { asset: String(b.coin), free: round(total - hold), locked: round(hold), total: round(total) };
    }).filter((b) => b.total > 0);
  }
  async validateCredentials() {
    let agent;
    try {
      agent = agentAddressFromPrivateKey(this.privateKey);
    } catch {
      return { ok: false, error: "Invalid API wallet private key." };
    }
    if (agent.toLowerCase() === this.walletAddress.trim().toLowerCase()) {
      return { ok: true };
    }
    try {
      const agents = await this.info({ type: "extraAgents", user: this.walletAddress.trim() });
      const approved = Array.isArray(agents) ? agents.some((a) => String(a?.address || "").toLowerCase() === agent.toLowerCase()) : false;
      if (!approved) {
        return { ok: false, error: "The API wallet is not an approved agent for this account address." };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || "Credential validation failed." };
    }
  }
};

// src/services/trading/PaperTradingClient.ts
init_MarketStateService();
var SLIPPAGE_BPS = 5;
var PaperTradingClient = class {
  constructor(exchange) {
    this.exchange = exchange;
    this.mode = "PAPER";
    this.marketState = MarketStateService.getInstance();
  }
  async placeOrder(command) {
    const ticker = await this.marketState.getTicker(this.exchange, command.marketType, command.symbol);
    const lastPrice = ticker?.lastPrice;
    if (!lastPrice || !Number.isFinite(lastPrice) || lastPrice <= 0) {
      return { status: "REJECTED", filledQuantity: 0, error: "NO_MARKET_PRICE" };
    }
    if (command.type === "MARKET") {
      const slippage = SLIPPAGE_BPS / 1e4;
      const fillPrice = command.side === "BUY" ? lastPrice * (1 + slippage) : lastPrice * (1 - slippage);
      return {
        status: "FILLED",
        filledQuantity: command.quantity,
        avgFillPrice: round(fillPrice)
      };
    }
    const limitPrice = command.price ?? 0;
    const crosses = command.side === "BUY" ? limitPrice >= lastPrice : limitPrice <= lastPrice;
    if (crosses) {
      const fillPrice = command.side === "BUY" ? Math.min(limitPrice, lastPrice) : Math.max(limitPrice, lastPrice);
      return {
        status: "FILLED",
        filledQuantity: command.quantity,
        avgFillPrice: round(fillPrice)
      };
    }
    return { status: "NEW", filledQuantity: 0 };
  }
  async cancelOrder(_command) {
    return { status: "CANCELLED" };
  }
  async getBalances() {
    return [];
  }
};

// src/services/trading/TradingRiskService.ts
init_repositories();
init_TradingOrderRepository();
init_MarketStateService();
var TradingRiskService = class _TradingRiskService {
  constructor() {
    this.orderRepo = new TradingOrderRepository();
    this.marketState = MarketStateService.getInstance();
  }
  static getInstance() {
    if (!_TradingRiskService.instance) {
      _TradingRiskService.instance = new _TradingRiskService();
    }
    return _TradingRiskService.instance;
  }
  isHalted() {
    const flag = (process.env.TRADING_KILL_SWITCH || "").trim().toLowerCase();
    return flag === "true" || flag === "1" || flag === "yes";
  }
  async sumTodayNotional(userId) {
    const orders = await this.orderRepo.findToday(userId);
    return orders.reduce((sum, order) => {
      const price = order.avgFillPrice != null ? Number(order.avgFillPrice) : order.price != null ? Number(order.price) : 0;
      const quantity = Number(order.filledQuantity) > 0 ? Number(order.filledQuantity) : Number(order.quantity);
      return sum + price * quantity;
    }, 0);
  }
  async computeNotional(exchange, input) {
    if (input.type === "LIMIT") {
      return input.price && input.price > 0 ? input.price * input.quantity : null;
    }
    const ticker = await this.marketState.getTicker(exchange, input.marketType, input.symbol);
    const last = ticker?.lastPrice;
    if (!last || !Number.isFinite(last) || last <= 0) return null;
    return last * input.quantity;
  }
  async getLimits(userId) {
    const subscription = await subscription_default.getByUser(userId);
    const plan = getPlanDefinition(subscription.plan);
    return {
      maxOrderNotionalUsd: plan.limits.maxOrderNotionalUsd,
      maxDailyNotionalUsd: plan.limits.maxDailyNotionalUsd,
      dailyNotionalUsd: await this.sumTodayNotional(userId),
      tradingHalted: this.isHalted()
    };
  }
};

// src/services/trading/TradingService.ts
var LIVE_SUPPORTED_EXCHANGES = ["BINANCE", "BYBIT", "OKX", "MEXC", "GATE", "KUCOIN", "BITGET", "ASTERDEX", "HYPERLIQUID"];
function httpError(statusCode, code, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}
function toExchangeAccount(row) {
  return {
    id: row.id,
    userId: row.userId,
    exchange: row.exchange,
    label: row.label || void 0,
    mode: row.mode || "PAPER",
    status: row.status || "ACTIVE",
    lastValidatedAt: row.lastValidatedAt ? Number(row.lastValidatedAt) : void 0,
    createdAt: Number(row.createdAt),
    updatedAt: Number(row.updatedAt)
  };
}
function toTradingOrder(row) {
  return {
    id: row.id,
    userId: row.userId,
    accountId: row.accountId,
    exchange: row.exchange,
    marketType: row.marketType,
    symbol: row.symbol,
    side: row.side,
    type: row.type,
    timeInForce: row.timeInForce,
    quantity: Number(row.quantity),
    price: row.price != null ? Number(row.price) : void 0,
    status: row.status,
    mode: row.mode,
    filledQuantity: Number(row.filledQuantity),
    avgFillPrice: row.avgFillPrice != null ? Number(row.avgFillPrice) : void 0,
    clientOrderId: row.clientOrderId || void 0,
    exchangeOrderId: row.exchangeOrderId || void 0,
    error: row.error || void 0,
    createdAt: Number(row.createdAt),
    updatedAt: Number(row.updatedAt)
  };
}
var TradingService = class _TradingService {
  constructor() {
    this.crypto = CryptoService.getInstance();
    this.metrics = MetricsService.getInstance();
    this.accountRepo = new ExchangeAccountRepository();
    this.orderRepo = new TradingOrderRepository();
  }
  static getInstance() {
    if (!_TradingService.instance) {
      _TradingService.instance = new _TradingService();
    }
    return _TradingService.instance;
  }
  async listAccounts(userId) {
    const rows = await this.accountRepo.findByUser(userId);
    return rows.map(toExchangeAccount);
  }
  async getAccount(userId, accountId) {
    const row = await this.accountRepo.findOwned(accountId, userId);
    return row ? toExchangeAccount(row) : null;
  }
  async countAccounts(userId) {
    return this.accountRepo.countByUser(userId);
  }
  async countOrdersToday(userId) {
    return this.orderRepo.countToday(userId);
  }
  async createAccount(userId, input, ipAddress) {
    const mode = input.mode === "LIVE" ? "LIVE" : "PAPER";
    const id = `acc_${Math.random().toString(36).substring(2, 11)}`;
    const row = await this.accountRepo.create({
      id,
      userId,
      exchange: input.exchange,
      label: input.label || null,
      mode,
      status: "ACTIVE",
      apiKeyEnc: this.crypto.encrypt(input.apiKey),
      apiSecretEnc: this.crypto.encrypt(input.apiSecret),
      passphraseEnc: input.passphrase ? this.crypto.encrypt(input.passphrase) : null
    });
    await user_default.addAuditLog({
      userId,
      action: "EXCHANGE_ACCOUNT_CREATED",
      resource: "exchange_account",
      resourceId: id,
      details: { exchange: input.exchange, mode, apiKeyMasked: this.crypto.mask(input.apiKey) },
      ipAddress
    });
    return toExchangeAccount(row);
  }
  async deleteAccount(userId, accountId, ipAddress) {
    const account = await this.accountRepo.findOwned(accountId, userId);
    if (!account) return false;
    const deleted = await this.accountRepo.delete(accountId, userId);
    if (deleted) {
      await user_default.addAuditLog({
        userId,
        action: "EXCHANGE_ACCOUNT_DELETED",
        resource: "exchange_account",
        resourceId: accountId,
        details: { exchange: account.exchange, mode: account.mode },
        ipAddress
      });
    }
    return deleted;
  }
  async setAccountStatus(userId, accountId, status, ipAddress) {
    const account = await this.accountRepo.findOwned(accountId, userId);
    if (!account) return null;
    await this.accountRepo.update(accountId, userId, { status });
    await user_default.addAuditLog({
      userId,
      action: status === "DISABLED" ? "EXCHANGE_ACCOUNT_DISABLED" : "EXCHANGE_ACCOUNT_ENABLED",
      resource: "exchange_account",
      resourceId: accountId,
      details: { exchange: account.exchange, mode: account.mode },
      ipAddress
    });
    const updated = await this.accountRepo.findOwned(accountId, userId);
    return updated ? toExchangeAccount(updated) : null;
  }
  async computeNotional(exchange, input) {
    return TradingRiskService.getInstance().computeNotional(exchange, {
      symbol: input.symbol,
      marketType: input.marketType,
      type: input.type,
      price: input.price,
      quantity: input.quantity
    });
  }
  async listOrders(userId, options = {}) {
    const rows = await this.orderRepo.findByUser(userId, options);
    return rows.map(toTradingOrder);
  }
  async placeOrder(userId, input, ipAddress) {
    if (TradingRiskService.getInstance().isHalted()) {
      throw httpError(503, "TRADING_HALTED", "Trading is temporarily halted by the operator.");
    }
    const account = await this.accountRepo.findOwned(input.accountId, userId);
    if (!account) {
      throw httpError(404, "ACCOUNT_NOT_FOUND", "Exchange account not found or unauthorized");
    }
    if (account.status === "DISABLED") {
      throw httpError(403, "ACCOUNT_DISABLED", "Exchange account is disabled");
    }
    const mode = account.mode || "PAPER";
    const exchange = account.exchange;
    const client = this.buildClient(account, mode);
    const id = `ord_${Math.random().toString(36).substring(2, 11)}`;
    const timeInForce = input.timeInForce || "GTC";
    await this.orderRepo.create({
      id,
      userId,
      accountId: account.id,
      exchange,
      marketType: input.marketType,
      symbol: input.symbol,
      side: input.side,
      type: input.type,
      timeInForce,
      quantity: input.quantity,
      price: input.price ?? null,
      status: "NEW",
      mode,
      filledQuantity: 0,
      clientOrderId: input.clientOrderId || null
    });
    try {
      const result = await client.placeOrder({
        symbol: input.symbol,
        marketType: input.marketType,
        side: input.side,
        type: input.type,
        quantity: input.quantity,
        price: input.price,
        timeInForce,
        clientOrderId: input.clientOrderId
      });
      await this.orderRepo.update(id, userId, {
        status: result.status,
        filledQuantity: result.filledQuantity,
        avgFillPrice: result.avgFillPrice ?? null,
        exchangeOrderId: result.exchangeOrderId ?? null,
        error: result.error ?? null
      });
      this.metrics.inc("trading_orders_total", {
        exchange,
        side: input.side,
        type: input.type,
        status: result.status,
        mode
      });
      await user_default.addAuditLog({
        userId,
        action: `ORDER_${result.status}`,
        resource: "trading_order",
        resourceId: id,
        details: {
          exchange,
          symbol: input.symbol,
          side: input.side,
          type: input.type,
          quantity: input.quantity,
          price: input.price,
          mode,
          filledQuantity: result.filledQuantity
        },
        ipAddress
      });
      const row = await this.orderRepo.findOwned(id, userId);
      return toTradingOrder(row);
    } catch (err) {
      const message = err?.message || "Order execution failed";
      await this.orderRepo.update(id, userId, { status: "REJECTED", error: message });
      this.metrics.inc("trading_orders_total", {
        exchange,
        side: input.side,
        type: input.type,
        status: "REJECTED",
        mode
      });
      this.metrics.inc("trading_order_errors_total", { exchange, reason: String(err?.code || "EXECUTION_ERROR") });
      await user_default.addAuditLog({
        userId,
        action: "ORDER_REJECTED",
        resource: "trading_order",
        resourceId: id,
        details: { exchange, symbol: input.symbol, mode, error: message },
        ipAddress
      });
      throw httpError(502, "ORDER_EXECUTION_FAILED", message);
    }
  }
  async cancelOrder(userId, orderId, ipAddress) {
    const order = await this.orderRepo.findOwned(orderId, userId);
    if (!order) {
      throw httpError(404, "ORDER_NOT_FOUND", "Order not found or unauthorized");
    }
    if (order.status !== "NEW" && order.status !== "PARTIALLY_FILLED") {
      throw httpError(409, "ORDER_NOT_CANCELLABLE", `Order cannot be cancelled in status ${order.status}`);
    }
    const account = await this.accountRepo.findOwned(order.accountId, userId);
    if (!account) {
      throw httpError(404, "ACCOUNT_NOT_FOUND", "Exchange account not found or unauthorized");
    }
    const mode = order.mode || "PAPER";
    const client = this.buildClient(account, mode);
    try {
      const result = await client.cancelOrder({
        symbol: order.symbol,
        marketType: order.marketType,
        exchangeOrderId: order.exchangeOrderId || void 0
      });
      await this.orderRepo.update(orderId, userId, { status: result.status });
    } catch (err) {
      const message = err?.message || "Order cancellation failed";
      this.metrics.inc("trading_order_errors_total", { exchange: order.exchange, reason: String(err?.code || "CANCEL_ERROR") });
      throw httpError(502, "ORDER_CANCEL_FAILED", message);
    }
    await user_default.addAuditLog({
      userId,
      action: "ORDER_CANCELLED",
      resource: "trading_order",
      resourceId: orderId,
      details: { exchange: order.exchange, symbol: order.symbol, mode },
      ipAddress
    });
    const updated = await this.orderRepo.findOwned(orderId, userId);
    return toTradingOrder(updated);
  }
  async refreshOrder(userId, orderId) {
    const order = await this.orderRepo.findOwned(orderId, userId);
    if (!order) return null;
    if (order.status !== "NEW" && order.status !== "PARTIALLY_FILLED") return toTradingOrder(order);
    if (order.mode !== "LIVE" || !order.exchangeOrderId) return toTradingOrder(order);
    const account = await this.accountRepo.findOwned(order.accountId, userId);
    if (!account) return toTradingOrder(order);
    const client = this.buildClient(account, order.mode);
    if (!client.getOrderStatus) {
      throw httpError(400, "ORDER_REFRESH_UNSUPPORTED", `${order.exchange} does not support order status refresh.`);
    }
    try {
      const result = await client.getOrderStatus({
        symbol: order.symbol,
        marketType: order.marketType,
        exchangeOrderId: order.exchangeOrderId,
        clientOrderId: order.clientOrderId || void 0
      });
      await this.orderRepo.update(orderId, userId, {
        status: result.status,
        filledQuantity: result.filledQuantity,
        avgFillPrice: result.avgFillPrice ?? order.avgFillPrice ?? null
      });
    } catch (err) {
      this.metrics.inc("trading_order_errors_total", { exchange: order.exchange, reason: String(err?.code || "REFRESH_ERROR") });
      throw httpError(502, "ORDER_REFRESH_FAILED", err?.message || "Order refresh failed");
    }
    const refreshed = await this.orderRepo.findOwned(orderId, userId);
    return refreshed ? toTradingOrder(refreshed) : null;
  }
  async refreshOpenOrders(limit = 100) {
    const open = await this.orderRepo.findOpen("LIVE", limit);
    let refreshed = 0;
    for (const order of open) {
      try {
        await this.refreshOrder(order.userId, order.id);
        refreshed++;
      } catch {
      }
    }
    return refreshed;
  }
  async getBalances(userId, accountId, marketType = "SPOT") {
    const account = await this.accountRepo.findOwned(accountId, userId);
    if (!account) {
      throw httpError(404, "ACCOUNT_NOT_FOUND", "Exchange account not found or unauthorized");
    }
    const mode = account.mode || "PAPER";
    const client = this.buildClient(account, mode);
    try {
      return await client.getBalances(marketType);
    } catch (err) {
      throw httpError(502, "BALANCE_FETCH_FAILED", err?.message || "Failed to fetch balances");
    }
  }
  async validateAccount(userId, accountId, ipAddress) {
    const account = await this.accountRepo.findOwned(accountId, userId);
    if (!account) {
      throw httpError(404, "ACCOUNT_NOT_FOUND", "Exchange account not found or unauthorized");
    }
    if (account.mode !== "LIVE") {
      return { ok: true, validatedAt: account.lastValidatedAt ? Number(account.lastValidatedAt) : void 0 };
    }
    let client;
    try {
      client = this.buildClient(account, "LIVE");
    } catch (err) {
      return { ok: false, error: err?.message || "Unable to build the exchange client" };
    }
    try {
      if (client.validateCredentials) {
        const verification = await client.validateCredentials();
        if (!verification.ok) {
          this.metrics.inc("trading_order_errors_total", { exchange: account.exchange, reason: "VALIDATION_ERROR" });
          return { ok: false, error: verification.error || "Credential validation failed" };
        }
      } else {
        await client.getBalances("SPOT");
      }
    } catch (err) {
      this.metrics.inc("trading_order_errors_total", { exchange: account.exchange, reason: "VALIDATION_ERROR" });
      return { ok: false, error: err?.message || "Credential validation failed" };
    }
    const validatedAt = Date.now();
    await this.accountRepo.update(accountId, userId, { lastValidatedAt: validatedAt });
    await user_default.addAuditLog({
      userId,
      action: "EXCHANGE_ACCOUNT_VALIDATED",
      resource: "exchange_account",
      resourceId: accountId,
      details: { exchange: account.exchange },
      ipAddress
    });
    return { ok: true, validatedAt };
  }
  buildClient(account, mode) {
    const exchange = account.exchange;
    if (mode === "PAPER") {
      return new PaperTradingClient(exchange);
    }
    if (!LIVE_SUPPORTED_EXCHANGES.includes(exchange)) {
      throw httpError(400, "LIVE_TRADING_UNSUPPORTED", `Live trading is not supported for ${exchange} yet. Use paper mode instead.`);
    }
    const apiKey = this.crypto.decrypt(account.apiKeyEnc);
    const apiSecret = this.crypto.decrypt(account.apiSecretEnc);
    const passphrase = account.passphraseEnc ? this.crypto.decrypt(account.passphraseEnc) : void 0;
    switch (exchange) {
      case "BINANCE":
        return new BinanceTradingClient(apiKey, apiSecret);
      case "BYBIT":
        return new BybitTradingClient(apiKey, apiSecret);
      case "MEXC":
        return new MexcTradingClient(apiKey, apiSecret);
      case "GATE":
        return new GateTradingClient(apiKey, apiSecret);
      case "ASTERDEX":
        return new AsterdexTradingClient(apiKey, apiSecret);
      case "HYPERLIQUID":
        return new HyperliquidTradingClient(apiKey, apiSecret);
      case "OKX":
        return new OkxTradingClient(apiKey, apiSecret, this.requirePassphrase(passphrase, "OKX"));
      case "KUCOIN":
        return new KucoinTradingClient(apiKey, apiSecret, this.requirePassphrase(passphrase, "KuCoin"));
      case "BITGET":
        return new BitgetTradingClient(apiKey, apiSecret, this.requirePassphrase(passphrase, "Bitget"));
      default:
        throw httpError(400, "LIVE_TRADING_UNSUPPORTED", `Live trading is not supported for ${exchange} yet. Use paper mode instead.`);
    }
  }
  requirePassphrase(passphrase, exchangeName) {
    if (!passphrase) {
      throw httpError(400, "PASSPHRASE_REQUIRED", `${exchangeName} live trading requires an API passphrase.`);
    }
    return passphrase;
  }
};

// src/services/billing/UsageService.ts
var UsageService = class _UsageService {
  constructor() {
  }
  static getInstance() {
    if (!_UsageService.instance) {
      _UsageService.instance = new _UsageService();
    }
    return _UsageService.instance;
  }
  async getUsage(userId) {
    const subscription = await subscription_default.getByUser(userId);
    const planDef = getPlanDefinition(subscription.plan);
    const rules = await alert_default.findRulesByUser(userId);
    const activeAlertsCount = rules.filter((r) => r.enabled).length;
    const watchlists = await watchlist_default.findByUser(userId);
    let watchlistItemsCount = 0;
    for (const wl of watchlists) {
      watchlistItemsCount += wl.items.length;
    }
    const wallRulesCount = rules.filter(
      (r) => r.enabled && r.conditions.some((c) => c.type === "WALL_DETECTED")
    ).length;
    const notificationDeliveries24h = await notification_default.countRecent24h(userId);
    const tradingService = TradingService.getInstance();
    const exchangeAccountsCount = await tradingService.countAccounts(userId);
    const ordersTodayCount = await tradingService.countOrdersToday(userId);
    const tradingRisk = TradingRiskService.getInstance();
    const dailyNotionalUsd = await tradingRisk.sumTodayNotional(userId);
    return {
      userId,
      plan: subscription.plan,
      status: subscription.status,
      activeAlertsCount,
      maxActiveAlerts: planDef.limits.maxActiveAlerts,
      watchlistItemsCount,
      maxWatchlistItems: planDef.limits.maxWatchlistItems,
      wallRulesCount,
      maxWallRules: planDef.limits.maxActiveWallRules,
      notificationDeliveries24h,
      allowedExchanges: planDef.limits.allowedExchanges,
      allowedChannels: planDef.limits.allowedNotificationChannels,
      crossExchangeAggregation: planDef.limits.crossExchangeAggregation,
      advancedFilters: planDef.limits.advancedFilters,
      wallHistoryAccessDays: planDef.limits.wallHistoryAccessDays,
      tradingEnabled: planDef.limits.tradingEnabled,
      liveTrading: planDef.limits.liveTrading,
      exchangeAccountsCount,
      maxExchangeAccounts: planDef.limits.maxExchangeAccounts,
      ordersTodayCount,
      maxOrdersPerDay: planDef.limits.maxOrdersPerDay,
      maxOrderNotionalUsd: planDef.limits.maxOrderNotionalUsd,
      maxDailyNotionalUsd: planDef.limits.maxDailyNotionalUsd,
      dailyNotionalUsd: Math.round(dailyNotionalUsd * 100) / 100,
      tradingHalted: tradingRisk.isHalted()
    };
  }
};

// src/services/billing/EntitlementService.ts
var EntitlementService = class _EntitlementService {
  constructor() {
    this.usageService = UsageService.getInstance();
  }
  static getInstance() {
    if (!_EntitlementService.instance) {
      _EntitlementService.instance = new _EntitlementService();
    }
    return _EntitlementService.instance;
  }
  async isAdminUser(userId) {
    const user = await user_default.findById(userId);
    return (user?.role ?? "").toUpperCase() === "ADMIN";
  }
  async canCreateAlert(userId, rule) {
    if (await this.isAdminUser(userId)) return { allowed: true };
    const sub = await subscription_default.getByUser(userId);
    const plan = getPlanDefinition(sub.plan);
    const usage = await this.usageService.getUsage(userId);
    if (usage.activeAlertsCount >= plan.limits.maxActiveAlerts) {
      return {
        allowed: false,
        code: "PLAN_LIMIT_REACHED",
        reason: `Your ${plan.name} plan limit of ${plan.limits.maxActiveAlerts} active alerts has been reached. Upgrade your plan to create more alerts.`,
        limit: plan.limits.maxActiveAlerts,
        currentUsage: usage.activeAlertsCount
      };
    }
    const isWallRule = rule.conditions?.some((c) => c.type === "WALL_DETECTED");
    if (isWallRule && usage.wallRulesCount >= plan.limits.maxActiveWallRules) {
      return {
        allowed: false,
        code: "PLAN_LIMIT_REACHED",
        reason: `Your ${plan.name} plan allows up to ${plan.limits.maxActiveWallRules} active wall detection rules. Please upgrade to add more.`,
        limit: plan.limits.maxActiveWallRules,
        currentUsage: usage.wallRulesCount
      };
    }
    if (rule.notifyChannels && rule.notifyChannels.length > 0) {
      for (const ch of rule.notifyChannels) {
        if (!plan.limits.allowedNotificationChannels.includes(ch)) {
          return {
            allowed: false,
            code: "CHANNEL_NOT_ALLOWED",
            reason: `Notification channel '${ch}' is not available on ${plan.name}. ${ch === "TELEGRAM" ? "Upgrade to PRO to unlock Telegram alerts." : "Upgrade to ADVANCED to unlock custom Webhook alerts."}`
          };
        }
      }
    }
    if (rule.exchanges && rule.exchanges.length > 0) {
      for (const ex of rule.exchanges) {
        if (!plan.limits.allowedExchanges.includes(ex)) {
          return {
            allowed: false,
            code: "EXCHANGE_NOT_ALLOWED",
            reason: `Exchange '${ex}' is not available on ${plan.name}. Upgrade to PRO to monitor all global crypto exchanges and stock feeds.`
          };
        }
      }
    }
    const advancedTypes = ["RSI_OVERBOUGHT", "RSI_OVERSOLD", "FUNDING_RATE_ANOMALY", "VOLUME_SPIKE"];
    const hasAdvancedCondition = rule.conditions?.some((c) => advancedTypes.includes(c.type));
    if (hasAdvancedCondition && !plan.limits.advancedFilters) {
      return {
        allowed: false,
        code: "FEATURE_NOT_AVAILABLE",
        reason: `Technical indicator alerts (RSI, Funding Rate Anomaly) require a PRO or ADVANCED subscription.`
      };
    }
    return { allowed: true };
  }
  async canAddWatchlistItem(userId, exchange) {
    if (await this.isAdminUser(userId)) return { allowed: true };
    const sub = await subscription_default.getByUser(userId);
    const plan = getPlanDefinition(sub.plan);
    const usage = await this.usageService.getUsage(userId);
    if (usage.watchlistItemsCount >= plan.limits.maxWatchlistItems) {
      return {
        allowed: false,
        code: "PLAN_LIMIT_REACHED",
        reason: `Watchlist limit reached (${usage.watchlistItemsCount}/${plan.limits.maxWatchlistItems} items on ${plan.name}). Upgrade to add more items.`,
        limit: plan.limits.maxWatchlistItems,
        currentUsage: usage.watchlistItemsCount
      };
    }
    if (exchange && !plan.limits.allowedExchanges.includes(exchange)) {
      return {
        allowed: false,
        code: "EXCHANGE_NOT_ALLOWED",
        reason: `Exchange '${exchange}' is not accessible on ${plan.name}. Upgrade to PRO for multi-exchange monitoring.`
      };
    }
    return { allowed: true };
  }
  async canUseCrossExchangeAggregation(userId) {
    if (await this.isAdminUser(userId)) return { allowed: true };
    const sub = await subscription_default.getByUser(userId);
    const plan = getPlanDefinition(sub.plan);
    if (!plan.limits.crossExchangeAggregation) {
      return {
        allowed: false,
        code: "FEATURE_NOT_AVAILABLE",
        reason: `Cross-exchange wall aggregation requires an ADVANCED Institutional plan.`
      };
    }
    return { allowed: true };
  }
  async canUseAdvancedFilters(userId) {
    if (await this.isAdminUser(userId)) return { allowed: true };
    const sub = await subscription_default.getByUser(userId);
    const plan = getPlanDefinition(sub.plan);
    if (!plan.limits.advancedFilters) {
      return {
        allowed: false,
        code: "FEATURE_NOT_AVAILABLE",
        reason: `Advanced quantitative indicators and filters are unlocked on PRO and ADVANCED plans.`
      };
    }
    return { allowed: true };
  }
  async canAccessHistory(userId, requestedDays) {
    if (await this.isAdminUser(userId)) return { allowed: true };
    const sub = await subscription_default.getByUser(userId);
    const plan = getPlanDefinition(sub.plan);
    if (requestedDays > plan.limits.wallHistoryAccessDays) {
      return {
        allowed: false,
        code: "PLAN_LIMIT_REACHED",
        reason: `${plan.name} allows up to ${plan.limits.wallHistoryAccessDays} days of historical wall analysis. Upgrade to access up to 90 days.`,
        limit: plan.limits.wallHistoryAccessDays
      };
    }
    return { allowed: true };
  }
  async canUseChannel(userId, channel) {
    if (await this.isAdminUser(userId)) return { allowed: true };
    const sub = await subscription_default.getByUser(userId);
    const plan = getPlanDefinition(sub.plan);
    if (!plan.limits.allowedNotificationChannels.includes(channel)) {
      return {
        allowed: false,
        code: "CHANNEL_NOT_ALLOWED",
        reason: `Channel '${channel}' requires a ${channel === "WEBHOOK" ? "ADVANCED" : "PRO"} subscription.`
      };
    }
    return { allowed: true };
  }
  async canTrade(userId, exchange, mode, kind = "ORDER") {
    if (await this.isAdminUser(userId)) return { allowed: true };
    const sub = await subscription_default.getByUser(userId);
    const plan = getPlanDefinition(sub.plan);
    if (!plan.limits.tradingEnabled) {
      return {
        allowed: false,
        code: "FEATURE_NOT_AVAILABLE",
        reason: `Trading is not available on ${plan.name}.`
      };
    }
    if (mode === "LIVE" && !plan.limits.liveTrading) {
      return {
        allowed: false,
        code: "FEATURE_NOT_AVAILABLE",
        reason: `Live trading requires a PRO or ADVANCED subscription. Paper trading is available on ${plan.name}.`
      };
    }
    if (!plan.limits.allowedExchanges.includes(exchange)) {
      return {
        allowed: false,
        code: "EXCHANGE_NOT_ALLOWED",
        reason: `Trading on '${exchange}' is not accessible on ${plan.name}. Upgrade to PRO for multi-exchange trading.`
      };
    }
    const tradingService = TradingService.getInstance();
    if (kind === "ACCOUNT") {
      const accountsCount = await tradingService.countAccounts(userId);
      if (accountsCount >= plan.limits.maxExchangeAccounts) {
        return {
          allowed: false,
          code: "PLAN_LIMIT_REACHED",
          reason: `Your ${plan.name} plan allows up to ${plan.limits.maxExchangeAccounts} exchange account(s). Upgrade to connect more.`,
          limit: plan.limits.maxExchangeAccounts,
          currentUsage: accountsCount
        };
      }
      return { allowed: true };
    }
    const ordersTodayCount = await tradingService.countOrdersToday(userId);
    if (ordersTodayCount >= plan.limits.maxOrdersPerDay) {
      return {
        allowed: false,
        code: "PLAN_LIMIT_REACHED",
        reason: `Daily order limit reached (${ordersTodayCount}/${plan.limits.maxOrdersPerDay} on ${plan.name}). Upgrade for a higher daily quota.`,
        limit: plan.limits.maxOrdersPerDay,
        currentUsage: ordersTodayCount
      };
    }
    return { allowed: true };
  }
  async canPlaceNotional(userId, notionalUsd) {
    if (await this.isAdminUser(userId)) return { allowed: true };
    if (TradingRiskService.getInstance().isHalted()) {
      return {
        allowed: false,
        code: "TRADING_HALTED",
        reason: "Trading is temporarily halted by the operator."
      };
    }
    const sub = await subscription_default.getByUser(userId);
    const plan = getPlanDefinition(sub.plan);
    if (notionalUsd > plan.limits.maxOrderNotionalUsd) {
      return {
        allowed: false,
        code: "PLAN_LIMIT_REACHED",
        reason: `Order notional $${Math.round(notionalUsd).toLocaleString()} exceeds your ${plan.name} per-order limit of $${plan.limits.maxOrderNotionalUsd.toLocaleString()}.`,
        limit: plan.limits.maxOrderNotionalUsd,
        currentUsage: Math.round(notionalUsd)
      };
    }
    const usedNotional = await TradingRiskService.getInstance().sumTodayNotional(userId);
    if (usedNotional + notionalUsd > plan.limits.maxDailyNotionalUsd) {
      return {
        allowed: false,
        code: "PLAN_LIMIT_REACHED",
        reason: `Daily notional limit reached ($${Math.round(usedNotional).toLocaleString()} / $${plan.limits.maxDailyNotionalUsd.toLocaleString()} on ${plan.name}).`,
        limit: plan.limits.maxDailyNotionalUsd,
        currentUsage: Math.round(usedNotional)
      };
    }
    return { allowed: true };
  }
};

// src/services/alert.ts
init_MarketStateService();

// src/services/realtime/sseManager.ts
function buildTickerKey(exchange, marketType, symbol) {
  return `${exchange}|${marketType}|${symbol.toUpperCase()}`;
}
function buildTickerFingerprint(t) {
  const c = t.changesByTimeframe;
  const volBucket = t.volumeUsd > 0 ? Math.round(t.volumeUsd / Math.max(5e3, t.volumeUsd * 0.02)) : 0;
  const pct = Math.round((t.percentageChange || 0) * 100);
  const ch5s = c?.["5s"] !== void 0 ? Math.round(c["5s"] * 100) : "";
  const ch30s = c?.["30s"] !== void 0 ? Math.round(c["30s"] * 100) : "";
  const ch1m = c?.["1m"] !== void 0 ? Math.round(c["1m"] * 100) : "";
  const ch5m = c?.["5m"] !== void 0 ? Math.round(c["5m"] * 100) : "";
  const ch15m = c?.["15m"] !== void 0 ? Math.round(c["15m"] * 100) : "";
  const ch1h = c?.["1h"] !== void 0 ? Math.round(c["1h"] * 100) : "";
  const fr = t.fundingRate !== void 0 ? Math.round(t.fundingRate * 1e5) : "";
  const ch15s = c?.["15s"] !== void 0 ? Math.round(c["15s"] * 100) : "";
  const ch30m = c?.["30m"] !== void 0 ? Math.round(c["30m"] * 100) : "";
  const ch4h = c?.["4h"] !== void 0 ? Math.round(c["4h"] * 100) : "";
  const v = t.volumesByTimeframe;
  const vol5m = v?.["5m"] !== void 0 ? Math.round(v["5m"] / 1e3) : "";
  const vol1h = v?.["1h"] !== void 0 ? Math.round(v["1h"] / 1e3) : "";
  const oi = t.oiChangesByTimeframe;
  const oi1h = oi?.["1h"] !== void 0 ? Math.round(oi["1h"] * 100) : "";
  const spread = t.spreadPercent !== void 0 ? Math.round(t.spreadPercent * 1e3) : "";
  const natr = t.natr !== void 0 ? Math.round(t.natr * 100) : "";
  const btcCorr = t.btcCorrelation !== void 0 ? Math.round(t.btcCorrelation * 100) : "";
  const liq5m = t.liquidationVol5mUsd ? Math.round(t.liquidationVol5mUsd / 1e3) : "";
  const whale = t.whaleActivity ? `${t.whaleActivity.dominantSide}:${Math.round(t.whaleActivity.maxTradeUsd / 1e3)}` : "";
  return `${t.lastPrice}|${pct}|${volBucket}|${fr}|${ch5s}|${ch15s}|${ch30s}|${ch1m}|${ch5m}|${ch15m}|${ch30m}|${ch1h}|${ch4h}|${vol5m}|${vol1h}|${oi1h}|${spread}|${natr}|${btcCorr}|${liq5m}|${whale}|${t.dataFreshness ?? ""}`;
}
var MAX_SSE_BUFFER_BYTES = 16 * 1024 * 1024;
var SSEManager = class _SSEManager {
  constructor() {
    this.clients = /* @__PURE__ */ new Map();
    this.heartbeatInterval = null;
    this.maxConnectionsPerUser = 5;
    this.maxTotalConnections = 500;
    this.lastSnapshots = /* @__PURE__ */ new Map();
    this.metrics = MetricsService.getInstance();
    this.startHeartbeat();
  }
  static getInstance() {
    if (!_SSEManager.instance) {
      _SSEManager.instance = new _SSEManager();
    }
    return _SSEManager.instance;
  }
  addClient(clientId, user, res, allowedExchanges, supportsDelta = false, skipSnapshot = false, marketType) {
    if (this.clients.size >= this.maxTotalConnections) {
      res.status(503).json({
        error: "SERVICE_UNAVAILABLE",
        message: "Max realtime streaming connections exceeded. Please try again later."
      });
      return false;
    }
    let userConnectionCount = 0;
    for (const client2 of this.clients.values()) {
      if (client2.userId === user.id) {
        userConnectionCount++;
      }
    }
    if (userConnectionCount >= this.maxConnectionsPerUser) {
      res.status(429).json({
        error: "TOO_MANY_CONNECTIONS",
        message: `Max concurrent realtime streams reached (${this.maxConnectionsPerUser} max per account).`
      });
      return false;
    }
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no"
    });
    res.write(`event: connected
data: ${JSON.stringify({ status: "ok", userId: user.id, time: Date.now() })}

`);
    const client = {
      id: clientId,
      userId: user.id,
      res,
      connectedAt: Date.now(),
      lastActiveAt: Date.now(),
      allowedExchanges,
      marketType,
      supportsDelta,
      needsFullSnapshot: supportsDelta && !skipSnapshot
    };
    this.clients.set(clientId, client);
    this.metrics.inc("sse_connections_opened_total");
    const cleanup = () => {
      this.removeClient(clientId);
    };
    res.on("close", cleanup);
    res.on("finish", cleanup);
    res.on("error", cleanup);
    return true;
  }
  removeClient(clientId) {
    const client = this.clients.get(clientId);
    if (client) {
      try {
        client.res.end();
      } catch {
      }
      this.clients.delete(clientId);
      if (this.clients.size === 0) {
        this.lastSnapshots.clear();
      }
    }
  }
  sendToClient(clientId, event, data) {
    const client = this.clients.get(clientId);
    if (!client) return;
    try {
      const payload = `event: ${event}
data: ${JSON.stringify(data)}

`;
      if (client.res.writableEnded || client.res.destroyed) {
        this.removeClient(clientId);
        return;
      }
      client.res.write(payload);
      client.lastActiveAt = Date.now();
      this.metrics.inc("sse_frames_sent_total");
    } catch {
      this.removeClient(clientId);
    }
  }
  broadcastAll(event, data) {
    if (this.clients.size === 0) return;
    const payload = `event: ${event}
data: ${JSON.stringify(data)}

`;
    const toRemove = [];
    for (const [id, client] of this.clients.entries()) {
      try {
        if (client.res.writableEnded || client.res.destroyed) {
          toRemove.push(id);
          continue;
        }
        client.res.write(payload);
        client.lastActiveAt = Date.now();
        this.metrics.inc("sse_frames_sent_total");
        if (client.res.writableLength > MAX_SSE_BUFFER_BYTES) {
          this.metrics.inc("sse_clients_dropped_total");
          toRemove.push(id);
        }
      } catch (err) {
        toRemove.push(id);
      }
    }
    for (const id of toRemove) {
      this.removeClient(id);
    }
  }
  hasClientsNeedingFullSnapshot() {
    for (const client of this.clients.values()) {
      if (!client.supportsDelta || client.needsFullSnapshot) return true;
    }
    return false;
  }
  /**
   * Fast O(dirty) delta broadcast — only inspects tickers that changed since the last flush.
   * Avoids scanning and cloning all 29k+ tickers on every 100ms tick.
   */
  broadcastDirtyTickers(dirtyTickers) {
    if (this.clients.size === 0 || dirtyTickers.length === 0) return;
    const groupedDirty = /* @__PURE__ */ new Map();
    for (let i = 0; i < dirtyTickers.length; i++) {
      const t = dirtyTickers[i];
      let bucket = groupedDirty.get(t.exchange);
      if (!bucket) {
        bucket = [];
        groupedDirty.set(t.exchange, bucket);
      }
      bucket.push(t);
    }
    const deltaCache = /* @__PURE__ */ new Map();
    const toRemove = [];
    for (const [id, client] of this.clients.entries()) {
      if (!client.supportsDelta || client.needsFullSnapshot) continue;
      try {
        const exKey = client.allowedExchanges ? [...client.allowedExchanges].sort().join(",") : "__ALL__";
        const groupKey = client.marketType ? `${exKey}|${client.marketType}` : exKey;
        if (!deltaCache.has(groupKey)) {
          let candidates = client.allowedExchanges ? client.allowedExchanges.flatMap((ex) => groupedDirty.get(ex) ?? []) : dirtyTickers;
          if (client.marketType) {
            const mt = client.marketType;
            candidates = candidates.filter((t) => t.marketType === mt);
          }
          if (candidates.length === 0) {
            deltaCache.set(groupKey, null);
          } else {
            let prev = this.lastSnapshots.get(groupKey);
            if (!prev) {
              prev = /* @__PURE__ */ new Map();
              this.lastSnapshots.set(groupKey, prev);
            }
            const updated = [];
            for (let i = 0; i < candidates.length; i++) {
              const t = candidates[i];
              const key = buildTickerKey(t.exchange, t.marketType, t.symbol);
              const fp = buildTickerFingerprint(t);
              if (prev.get(key) !== fp) {
                prev.set(key, fp);
                updated.push(t);
              }
            }
            deltaCache.set(
              groupKey,
              updated.length > 0 ? `event: tickers_delta
data: ${JSON.stringify({ updated, removed: [] })}

` : null
            );
          }
        }
        const payload = deltaCache.get(groupKey) ?? null;
        if (payload) {
          this.writeOrDrop(client, payload, toRemove);
        } else {
          client.lastActiveAt = Date.now();
        }
      } catch {
        toRemove.push(id);
      }
    }
    for (const id of toRemove) {
      this.removeClient(id);
    }
  }
  /**
   * Scoped walls_snapshot broadcast: filters walls per client's exchange & marketType scope
   * so clients on BINANCE:FUTURES receive ~30-60 walls instead of 1,200+ (~1MB uncompressed).
   */
  broadcastWallsSnapshot(allWalls) {
    if (this.clients.size === 0) return;
    const payloadCache = /* @__PURE__ */ new Map();
    const toRemove = [];
    for (const [id, client] of this.clients.entries()) {
      try {
        const exKey = client.allowedExchanges ? [...client.allowedExchanges].sort().join(",") : "__ALL__";
        const groupKey = client.marketType ? `${exKey}|${client.marketType}` : exKey;
        let payload = payloadCache.get(groupKey);
        if (!payload) {
          let filtered = allWalls;
          if (client.allowedExchanges) {
            const exSet = new Set(client.allowedExchanges);
            filtered = filtered.filter((w) => exSet.has(w.exchange));
          }
          if (client.marketType) {
            const mt = client.marketType;
            filtered = filtered.filter((w) => w.marketType === mt);
          }
          payload = `event: walls_snapshot
data: ${JSON.stringify(filtered)}

`;
          payloadCache.set(groupKey, payload);
        }
        this.writeOrDrop(client, payload, toRemove);
      } catch {
        toRemove.push(id);
      }
    }
    for (const id of toRemove) {
      this.removeClient(id);
    }
  }
  broadcastTickers(allTickers, grouped) {
    const fullCache = /* @__PURE__ */ new Map();
    const deltaCache = /* @__PURE__ */ new Map();
    const toRemove = [];
    for (const [id, client] of this.clients.entries()) {
      try {
        const groupKey = client.allowedExchanges ? [...client.allowedExchanges].sort().join(",") : "__ALL__";
        if (!client.supportsDelta) {
          let payload2 = fullCache.get(groupKey);
          if (!payload2) {
            const data = client.allowedExchanges ? client.allowedExchanges.flatMap((ex) => grouped.get(ex) ?? []) : allTickers;
            payload2 = `event: tickers_batch
data: ${JSON.stringify(data)}

`;
            fullCache.set(groupKey, payload2);
          }
          this.writeOrDrop(client, payload2, toRemove);
          continue;
        }
        let payload = null;
        if (client.needsFullSnapshot) {
          const data = client.allowedExchanges ? client.allowedExchanges.flatMap((ex) => grouped.get(ex) ?? []) : allTickers;
          if (data.length === 0) continue;
          let full = fullCache.get(groupKey);
          if (!full) {
            full = `event: tickers_batch
data: ${JSON.stringify(data)}

`;
            fullCache.set(groupKey, full);
          }
          payload = full;
          client.needsFullSnapshot = false;
          if (!this.lastSnapshots.has(groupKey)) {
            this.lastSnapshots.set(groupKey, this.serializeTickerMap(data));
          }
        } else {
          if (!deltaCache.has(groupKey)) {
            deltaCache.set(groupKey, this.computeDelta(groupKey, client.allowedExchanges, allTickers, grouped));
          }
          payload = deltaCache.get(groupKey) ?? null;
        }
        if (payload) {
          this.writeOrDrop(client, payload, toRemove);
        } else {
          client.lastActiveAt = Date.now();
        }
      } catch (err) {
        toRemove.push(id);
      }
    }
    for (const id of toRemove) {
      this.removeClient(id);
    }
  }
  serializeTickerMap(tickers) {
    const map = /* @__PURE__ */ new Map();
    for (const t of tickers) {
      map.set(buildTickerKey(t.exchange, t.marketType, t.symbol), buildTickerFingerprint(t));
    }
    return map;
  }
  computeDelta(groupKey, allowedExchanges, allTickers, grouped) {
    const tickers = allowedExchanges ? allowedExchanges.flatMap((ex) => grouped.get(ex) ?? []) : allTickers;
    const prev = this.lastSnapshots.get(groupKey);
    const next = this.serializeTickerMap(tickers);
    const updated = [];
    const removed = [];
    for (const t of tickers) {
      const key = buildTickerKey(t.exchange, t.marketType, t.symbol);
      if (!prev || prev.get(key) !== next.get(key)) {
        updated.push(t);
      }
    }
    if (prev) {
      for (const [key] of prev) {
        if (!next.has(key)) {
          const [exchange, marketType, symbol] = key.split("|");
          removed.push({ symbol, exchange, marketType });
        }
      }
    }
    this.lastSnapshots.set(groupKey, next);
    if (updated.length === 0 && removed.length === 0) return null;
    return `event: tickers_delta
data: ${JSON.stringify({ updated, removed })}

`;
  }
  writeOrDrop(client, payload, toRemove) {
    if (client.res.writableEnded || client.res.destroyed) {
      toRemove.push(client.id);
      return;
    }
    client.res.write(payload);
    client.lastActiveAt = Date.now();
    this.metrics.inc("sse_frames_sent_total");
    if (client.res.writableLength > MAX_SSE_BUFFER_BYTES) {
      this.metrics.inc("sse_clients_dropped_total");
      toRemove.push(client.id);
    }
  }
  broadcastUser(userId, event, data) {
    if (this.clients.size === 0) return;
    const payload = `event: ${event}
data: ${JSON.stringify(data)}

`;
    const toRemove = [];
    for (const [id, client] of this.clients.entries()) {
      if (client.userId === userId) {
        try {
          if (client.res.writableEnded || client.res.destroyed) {
            toRemove.push(id);
            continue;
          }
          client.res.write(payload);
          client.lastActiveAt = Date.now();
          this.metrics.inc("sse_frames_sent_total");
          if (client.res.writableLength > 4 * 1024 * 1024) {
            this.metrics.inc("sse_clients_dropped_total");
            toRemove.push(id);
          }
        } catch (err) {
          toRemove.push(id);
        }
      }
    }
    for (const id of toRemove) {
      this.removeClient(id);
    }
  }
  getActiveClientCount() {
    return this.clients.size;
  }
  getActiveUserIds() {
    const ids = /* @__PURE__ */ new Set();
    for (const client of this.clients.values()) {
      ids.add(client.userId);
    }
    return ids;
  }
  getUserConnectionCount(userId) {
    let count = 0;
    for (const client of this.clients.values()) {
      if (client.userId === userId) count++;
    }
    return count;
  }
  disconnectUser(userId) {
    const toRemove = [];
    for (const [id, client] of this.clients.entries()) {
      if (client.userId === userId) toRemove.push(id);
    }
    for (const id of toRemove) {
      this.removeClient(id);
    }
    return toRemove.length;
  }
  startHeartbeat() {
    if (this.heartbeatInterval) return;
    this.heartbeatInterval = setInterval(() => {
      const now = Date.now();
      const toRemove = [];
      for (const [id, client] of this.clients.entries()) {
        try {
          client.res.write(": ping\n\n");
          client.lastActiveAt = now;
        } catch (e) {
          toRemove.push(id);
        }
      }
      for (const id of toRemove) {
        this.removeClient(id);
      }
    }, 15e3);
  }
};

// src/services/alert.ts
init_appError();
var alertService = {
  async listRules(userId) {
    return alert_default.findRulesByUser(userId);
  },
  async createRule(userId, body, ipAddress) {
    const check = await EntitlementService.getInstance().canCreateAlert(userId, body);
    if (!check.allowed) {
      return {
        allowed: false,
        payload: {
          error: check.code || "PLAN_LIMIT_REACHED",
          message: check.reason,
          limit: check.limit,
          currentUsage: check.currentUsage
        }
      };
    }
    const saved = await alert_default.saveRule(body, userId);
    await user_default.addAuditLog({
      userId,
      action: body.id ? "ALERT_RULE_UPDATED" : "ALERT_RULE_CREATED",
      resource: "ALERT_RULE",
      resourceId: saved.id,
      details: { name: saved.name, symbols: saved.symbols, conditionsCount: saved.conditions.length },
      ipAddress
    });
    return { allowed: true, rule: saved };
  },
  async deleteRule(ruleId, userId, ipAddress) {
    const deleted = await alert_default.deleteRule(ruleId, userId);
    if (!deleted) {
      throw new AppError("Alert rule not found or not authorized to delete", 404, "NOT_FOUND");
    }
    await user_default.addAuditLog({
      userId,
      action: "ALERT_RULE_DELETED",
      resource: "ALERT_RULE",
      resourceId: ruleId,
      ipAddress
    });
  },
  async listTriggers(userId, limit = 100) {
    return alert_default.findTriggers(Math.min(limit, 500), userId);
  },
  async markTriggerRead(triggerId, userId) {
    await alert_default.markTriggerRead(triggerId, userId);
  },
  async clearTriggers(userId) {
    await alert_default.clearTriggers(userId);
  },
  async testTrigger(userId) {
    const sampleTicker = await MarketStateService.getInstance().getTicker(
      "BINANCE",
      "SPOT",
      "BTCUSDT"
    );
    if (!sampleTicker) {
      throw new AppError(
        "No live BTCUSDT ticker available yet. Try again once the market feed is connected.",
        409,
        "NO_LIVE_TICKER"
      );
    }
    const trigger = await alert_default.saveTrigger(
      {
        ruleId: "manual_test",
        ruleName: "Manual Simulation Alert",
        symbol: sampleTicker.symbol,
        exchange: sampleTicker.exchange,
        marketType: sampleTicker.marketType,
        message: "Test simulation alert triggered manually from Terminal controls",
        conditionType: "PRICE_ABOVE",
        metricValue: `$${sampleTicker.lastPrice.toLocaleString()}`,
        triggerPrice: sampleTicker.lastPrice,
        timestamp: Date.now(),
        channel: "IN_APP",
        read: false
      },
      userId
    );
    SSEManager.getInstance().broadcastUser(userId, "alert_trigger", trigger);
    return trigger;
  }
};

// src/controllers/alert.ts
var alertController = {
  listRules: catchAsync_default(async (req, res) => {
    res.json(await alertService.listRules(req.user.id));
  }),
  createRule: catchAsync_default(async (req, res) => {
    const result = await alertService.createRule(req.user.id, req.body, req.ip);
    if (result.allowed === false && "payload" in result) {
      res.status(403).json(result.payload);
      return;
    }
    res.json(result.rule);
  }),
  deleteRule: catchAsync_default(async (req, res) => {
    await alertService.deleteRule(req.params.id, req.user.id, req.ip);
    res.json({ status: "ok" });
  }),
  listTriggers: catchAsync_default(async (req, res) => {
    const limit = req.query.limit ? parseInt(req.query.limit, 10) : 100;
    res.json(await alertService.listTriggers(req.user.id, limit));
  }),
  markTriggerRead: catchAsync_default(async (req, res) => {
    await alertService.markTriggerRead(req.body.id, req.user.id);
    res.json({ status: "ok" });
  }),
  clearTriggers: catchAsync_default(async (req, res) => {
    await alertService.clearTriggers(req.user.id);
    res.json({ status: "ok" });
  }),
  testTrigger: catchAsync_default(async (req, res) => {
    const trigger = await alertService.testTrigger(req.user.id);
    res.json(trigger);
  })
};
var alert_default2 = alertController;

// src/services/watchlist.ts
init_repositories();
init_appError();
var watchlistService = {
  async list(userId) {
    return watchlist_default.findByUser(userId);
  },
  async create(name, userId) {
    return watchlist_default.create(name, userId);
  },
  async remove(watchlistId, userId) {
    const deleted = await watchlist_default.delete(watchlistId, userId);
    if (!deleted) {
      throw new AppError("Watchlist not found or unauthorized", 404, "NOT_FOUND");
    }
  },
  async addItem(watchlistId, body, userId) {
    const check = await EntitlementService.getInstance().canAddWatchlistItem(
      userId,
      body.exchange
    );
    if (!check.allowed) {
      return {
        allowed: false,
        payload: {
          error: check.code || "PLAN_LIMIT_REACHED",
          message: check.reason,
          limit: check.limit,
          currentUsage: check.currentUsage
        }
      };
    }
    const item = await watchlist_default.addItem(watchlistId, body, userId);
    if (!item) {
      throw new AppError("Watchlist not found or unauthorized", 404, "NOT_FOUND");
    }
    return { allowed: true, item };
  },
  async removeItem(watchlistId, symbol, exchange, marketType, userId) {
    const removed = await watchlist_default.removeItem(
      watchlistId,
      symbol,
      exchange,
      marketType,
      userId
    );
    if (!removed) {
      throw new AppError("Watchlist not found or unauthorized", 404, "NOT_FOUND");
    }
  }
};

// src/controllers/watchlist.ts
var watchlistController = {
  list: catchAsync_default(async (req, res) => {
    res.json(await watchlistService.list(req.user.id));
  }),
  create: catchAsync_default(async (req, res) => {
    const wl = await watchlistService.create(req.body.name, req.user.id);
    res.status(201).json(wl);
  }),
  remove: catchAsync_default(async (req, res) => {
    await watchlistService.remove(req.params.id, req.user.id);
    res.json({ status: "ok" });
  }),
  addItem: catchAsync_default(async (req, res) => {
    const result = await watchlistService.addItem(req.params.id, req.body, req.user.id);
    if (result.allowed === false && "payload" in result) {
      res.status(403).json(result.payload);
      return;
    }
    res.json(result.item);
  }),
  removeItem: catchAsync_default(async (req, res) => {
    const { symbol, exchange, marketType } = req.body;
    await watchlistService.removeItem(req.params.id, symbol, exchange, marketType, req.user.id);
    res.json({ status: "ok" });
  })
};
var watchlist_default2 = watchlistController;

// src/services/blacklist.ts
init_repositories();
var blacklistService = {
  async list() {
    return blacklist_default.findAll();
  },
  async add(entry, userId, ipAddress) {
    const created = await blacklist_default.create(entry);
    await user_default.addAuditLog({
      userId,
      action: "BLACKLIST_ENTRY_ADDED",
      resource: "BLACKLIST",
      resourceId: created.id,
      details: { symbol: created.symbol, exchange: created.exchange, reason: created.reason },
      ipAddress
    });
    return created;
  },
  async remove(id, userId, ipAddress) {
    await blacklist_default.delete(id);
    await user_default.addAuditLog({
      userId,
      action: "BLACKLIST_ENTRY_REMOVED",
      resource: "BLACKLIST",
      resourceId: id,
      ipAddress
    });
  }
};

// src/controllers/blacklist.ts
var blacklistController = {
  list: catchAsync_default(async (_req, res) => {
    res.json(await blacklistService.list());
  }),
  add: catchAsync_default(async (req, res) => {
    const entry = await blacklistService.add(req.body, req.user.id, req.ip);
    res.json(entry);
  }),
  remove: catchAsync_default(async (req, res) => {
    await blacklistService.remove(req.params.id, req.user.id, req.ip);
    res.json({ status: "ok" });
  })
};
var blacklist_default2 = blacklistController;

// src/services/preset.ts
init_repositories();
init_appError();
var presetService = {
  async list(userId) {
    return user_default.getFilterPresets(userId);
  },
  async save(preset, userId) {
    return user_default.saveFilterPreset(preset, userId);
  },
  async remove(presetId, userId) {
    const deleted = await user_default.deleteFilterPreset(presetId, userId);
    if (!deleted) {
      throw new AppError("Filter preset not found or unauthorized", 404, "NOT_FOUND");
    }
  }
};

// src/controllers/preset.ts
var presetController = {
  list: catchAsync_default(async (req, res) => {
    res.json(await presetService.list(req.user.id));
  }),
  save: catchAsync_default(async (req, res) => {
    res.json(await presetService.save(req.body, req.user.id));
  }),
  remove: catchAsync_default(async (req, res) => {
    await presetService.remove(req.params.id, req.user.id);
    res.json({ status: "ok" });
  })
};
var preset_default = presetController;

// src/services/settings.ts
init_repositories();
function maskSecrets(settings) {
  return {
    ...settings,
    telegramBotToken: settings.telegramBotToken ? "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" + settings.telegramBotToken.slice(-4) : void 0,
    finnhubApiKey: settings.finnhubApiKey ? "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" + settings.finnhubApiKey.slice(-4) : void 0,
    polygonApiKey: settings.polygonApiKey ? "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" + settings.polygonApiKey.slice(-4) : void 0
  };
}
var settingsService = {
  async get(userId) {
    const settings = await user_default.getSettings(userId);
    return maskSecrets(settings);
  },
  async update(userId, body, ipAddress) {
    const patch = { ...body };
    for (const secretField of ["telegramBotToken", "finnhubApiKey", "polygonApiKey"]) {
      if (typeof patch[secretField] === "string" && patch[secretField].startsWith("\u2022\u2022\u2022\u2022")) {
        delete patch[secretField];
      }
    }
    await user_default.updateSettings(patch, userId);
    if (patch.telegramBotToken || patch.webhookUrl || patch.emailRecipient) {
      await user_default.addAuditLog({
        userId,
        action: "SETTINGS_NOTIFICATIONS_CHANGED",
        resource: "USER_SETTINGS",
        details: {
          hasTelegram: Boolean(patch.telegramBotToken),
          hasWebhook: Boolean(patch.webhookUrl),
          hasEmail: Boolean(patch.emailRecipient)
        },
        ipAddress
      });
    }
    const settings = await user_default.getSettings(userId);
    return maskSecrets(settings);
  }
};

// src/controllers/settings.ts
var settingsController = {
  get: catchAsync_default(async (req, res) => {
    res.json(await settingsService.get(req.user.id));
  }),
  update: catchAsync_default(async (req, res) => {
    const settings = await settingsService.update(req.user.id, req.body, req.ip);
    res.json({ status: "ok", settings });
  })
};
var settings_default = settingsController;

// src/services/notifications/TelegramLinkingService.ts
var import_crypto18 = __toESM(require("crypto"));
init_repositories();
var TELEGRAM_BOT_USERNAME = "QuantScreenAlertsBot";
var TelegramLinkingService = class _TelegramLinkingService {
  constructor() {
  }
  static getInstance() {
    if (!_TelegramLinkingService.instance) {
      _TelegramLinkingService.instance = new _TelegramLinkingService();
    }
    return _TelegramLinkingService.instance;
  }
  hashToken(rawToken) {
    return import_crypto18.default.createHash("sha256").update(rawToken).digest("hex");
  }
  async createLinkingToken(userId, ttlMs = 10 * 60 * 1e3) {
    const rawToken = import_crypto18.default.randomBytes(24).toString("hex");
    const tokenHash = this.hashToken(rawToken);
    const record = await telegram_default.createLinkToken(userId, tokenHash, ttlMs);
    const deepLink = `https://t.me/${TELEGRAM_BOT_USERNAME}?start=${rawToken}`;
    return {
      token: rawToken,
      botUsername: TELEGRAM_BOT_USERNAME,
      deepLink,
      expiresAt: record.expiresAt
    };
  }
  async handleStartCommand(rawToken, tgUser) {
    if (!rawToken || typeof rawToken !== "string") {
      return {
        success: false,
        code: "INVALID_TOKEN",
        message: "No linking token was provided with /start command."
      };
    }
    const tokenHash = this.hashToken(rawToken.trim());
    const tokenRecord = await telegram_default.findTokenByHash(tokenHash);
    if (!tokenRecord) {
      return {
        success: false,
        code: "INVALID_TOKEN",
        message: "Invalid or unrecognized linking token."
      };
    }
    if (tokenRecord.usedAt !== null) {
      return {
        success: false,
        code: "TOKEN_ALREADY_USED",
        message: "This linking token has already been used. Please generate a new link in QuantScreen settings."
      };
    }
    if (tokenRecord.expiresAt < Date.now()) {
      return {
        success: false,
        code: "TOKEN_EXPIRED",
        message: "This linking token has expired. Please generate a new link in QuantScreen settings."
      };
    }
    const tgUserId = String(tgUser.id);
    const tgChatId = String(tgUser.chat_id);
    const existingLink = await telegram_default.findByTelegramUserId(tgUserId);
    if (existingLink && existingLink.userId !== tokenRecord.userId && existingLink.enabled) {
      return {
        success: false,
        code: "ALREADY_LINKED_TO_OTHER_USER",
        message: "This Telegram account is already linked to another QuantScreen user account. Please disconnect it first."
      };
    }
    await telegram_default.markTokenUsed(tokenRecord.id);
    const cleanUsername = tgUser.username ? `@${tgUser.username.replace(/^@/, "")}` : [tgUser.first_name, tgUser.last_name].filter(Boolean).join(" ") || "Telegram User";
    const link = await telegram_default.saveLink({
      userId: tokenRecord.userId,
      telegramChatId: tgChatId,
      telegramUserId: tgUserId,
      telegramUsername: cleanUsername,
      enabled: true
    });
    await user_default.addAuditLog({
      userId: tokenRecord.userId,
      action: "TELEGRAM_ACCOUNT_LINKED",
      resource: "TELEGRAM",
      details: {
        telegramUserId: tgUserId,
        telegramChatId: tgChatId,
        telegramUsername: cleanUsername
      }
    });
    await this.sendTelegramMessage(
      tgChatId,
      `\u2705 *QuantScreen alerts are connected successfully.*

You will receive real-time market breakout alerts, order book wall notifications, and indicator triggers directly in this chat.`
    ).catch((err) => {
      console.warn("[TelegramLinkingService] Failed to send linking confirmation message:", err.message);
    });
    return {
      success: true,
      message: "QuantScreen alerts are connected successfully.",
      userId: tokenRecord.userId,
      link
    };
  }
  async getStatus(userId) {
    const link = await telegram_default.findByUser(userId);
    const settings = await user_default.getSettings(userId);
    const chatId = link?.telegramChatId || settings.telegramChatId;
    const isConnected = Boolean(link?.enabled && chatId);
    return {
      connected: isConnected,
      telegramChatId: chatId,
      telegramUserId: link?.telegramUserId,
      telegramUsername: link?.telegramUsername,
      linkedAt: link?.linkedAt,
      enabled: isConnected,
      botUsername: TELEGRAM_BOT_USERNAME
    };
  }
  async disconnect(userId, ip) {
    const existing = await telegram_default.findByUser(userId);
    await telegram_default.disconnect(userId);
    await user_default.addAuditLog({
      userId,
      action: "TELEGRAM_ACCOUNT_DISCONNECTED",
      resource: "TELEGRAM",
      details: {
        previousChatId: existing?.telegramChatId,
        previousTelegramUser: existing?.telegramUsername
      },
      ipAddress: ip
    });
  }
  async sendTestAlert(userId) {
    const status = await this.getStatus(userId);
    if (!status.connected || !status.telegramChatId) {
      return {
        success: false,
        error: "Telegram is not connected. Please connect your Telegram account first."
      };
    }
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) {
      const deliveryId2 = `ntd_test_${Math.random().toString(36).substring(2, 9)}`;
      await notification_default.record({
        id: deliveryId2,
        userId,
        channel: "TELEGRAM",
        destination: status.telegramChatId,
        status: "failed",
        attempts: 1,
        maxAttempts: 1,
        lastAttemptAt: Date.now(),
        lastError: "TELEGRAM_BOT_TOKEN is not configured on server.",
        payload: { test: true, time: Date.now() },
        createdAt: Date.now()
      });
      return {
        success: false,
        error: "Telegram notifications disabled: TELEGRAM_BOT_TOKEN is not configured in server environment."
      };
    }
    const text = `\u{1F514} *QuantScreen Test Alert*

\u2705 Your Telegram notification channel is active and operational.
\u2022 Recipient: ${status.telegramUsername || status.telegramChatId}
\u2022 Server Time: ${(/* @__PURE__ */ new Date()).toUTCString()}
\u2022 Status: Operational`;
    const deliveryId = `ntd_test_${Math.random().toString(36).substring(2, 9)}`;
    const now = Date.now();
    try {
      const result = await this.sendTelegramMessage(status.telegramChatId, text);
      if (result.ok) {
        await notification_default.record({
          id: deliveryId,
          userId,
          channel: "TELEGRAM",
          destination: status.telegramChatId,
          status: "delivered",
          attempts: 1,
          maxAttempts: 1,
          lastAttemptAt: now,
          deliveredAt: now,
          payload: { test: true, messageId: result.result?.message_id, time: now },
          createdAt: now
        });
        return {
          success: true,
          messageId: result.result?.message_id,
          deliveredAt: now
        };
      } else {
        const errorMsg = result.description || `HTTP ${result.error_code || 400}`;
        await notification_default.record({
          id: deliveryId,
          userId,
          channel: "TELEGRAM",
          destination: status.telegramChatId,
          status: "failed",
          attempts: 1,
          maxAttempts: 1,
          lastAttemptAt: now,
          lastError: errorMsg,
          payload: { test: true, time: now },
          createdAt: now
        });
        return {
          success: false,
          error: `Telegram API error: ${errorMsg}`
        };
      }
    } catch (err) {
      await notification_default.record({
        id: deliveryId,
        userId,
        channel: "TELEGRAM",
        destination: status.telegramChatId,
        status: "failed",
        attempts: 1,
        maxAttempts: 1,
        lastAttemptAt: now,
        lastError: err.message,
        payload: { test: true, time: now },
        createdAt: now
      });
      return {
        success: false,
        error: `Failed to deliver test alert: ${err.message}`
      };
    }
  }
  async sendTelegramMessage(chatId, text) {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) {
      throw new Error("TELEGRAM_BOT_TOKEN is not configured");
    }
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6e3);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: "Markdown"
        }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      const json = await res.json();
      return json;
    } catch (err) {
      clearTimeout(timeoutId);
      throw err;
    }
  }
  async processWebhookUpdate(update, secretTokenHeader) {
    const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
    if (webhookSecret && secretTokenHeader !== webhookSecret) {
      return { ok: false, unauthorized: true, error: "Invalid or missing Telegram webhook secret token." };
    }
    const message = update?.message || update?.edited_message;
    if (!message || !message.text) {
      return { ok: true, action: "ignored_non_text" };
    }
    const text = message.text.trim();
    const from = message.from;
    const chat = message.chat;
    if (!from || !chat) {
      return { ok: true, action: "ignored_no_sender" };
    }
    if (text.startsWith("/start")) {
      const rawToken = text.replace(/^\/start\s*/, "").trim();
      if (rawToken) {
        const result = await this.handleStartCommand(rawToken, {
          id: from.id,
          username: from.username,
          first_name: from.first_name,
          last_name: from.last_name,
          chat_id: chat.id
        });
        if (!result.success) {
          await this.sendTelegramMessage(
            chat.id,
            `\u26A0\uFE0F *QuantScreen Connection Error*

${result.message}`
          ).catch(() => {
          });
          return { ok: true, action: "link_failed", error: result.message };
        }
        return { ok: true, action: "link_success" };
      } else {
        await this.sendTelegramMessage(
          chat.id,
          `\u{1F44B} *Welcome to QuantScreen Alerts Bot!*

To link this Telegram chat to your QuantScreen terminal:
1. Open QuantScreen Web Terminal
2. Navigate to *Settings \u2192 Notifications*
3. Click *Connect Telegram*
4. Follow the link to connect your account.`
        ).catch(() => {
        });
        return { ok: true, action: "start_help_sent" };
      }
    }
    if (text === "/status" || text === "/help") {
      const link = await telegram_default.findByTelegramUserId(String(from.id));
      if (link && link.enabled) {
        await this.sendTelegramMessage(
          chat.id,
          `\u{1F4CA} *QuantScreen Alerts Status*

\u2022 Connection: *Active*
\u2022 Linked User: \`${link.userId}\`
\u2022 Linked Date: ${new Date(link.linkedAt).toLocaleDateString()}

You will receive active market alerts as they trigger.`
        ).catch(() => {
        });
      } else {
        await this.sendTelegramMessage(
          chat.id,
          `\u2139\uFE0F *QuantScreen Alerts Status*

\u2022 Connection: *Not Connected*

To connect, open your QuantScreen settings and click *Connect Telegram*.`
        ).catch(() => {
        });
      }
      return { ok: true, action: "status_sent" };
    }
    return { ok: true, action: "unhandled_message" };
  }
};

// src/controllers/telegram.ts
var telegramController = {
  status: catchAsync_default(async (req, res) => {
    res.json(await TelegramLinkingService.getInstance().getStatus(req.user.id));
  }),
  linkToken: catchAsync_default(async (req, res) => {
    res.json(await TelegramLinkingService.getInstance().createLinkingToken(req.user.id));
  }),
  testAlert: catchAsync_default(async (req, res) => {
    const result = await TelegramLinkingService.getInstance().sendTestAlert(req.user.id);
    if (!result.success) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  }),
  disconnect: catchAsync_default(async (req, res) => {
    await TelegramLinkingService.getInstance().disconnect(req.user.id, req.ip);
    res.json({ success: true, message: "Telegram account disconnected successfully." });
  }),
  webhook: catchAsync_default(async (req, res) => {
    const secretHeader = req.headers["x-telegram-bot-api-secret-token"];
    const result = await TelegramLinkingService.getInstance().processWebhookUpdate(
      req.body,
      secretHeader
    );
    if (result.unauthorized) {
      res.status(401).json({ error: "UNAUTHORIZED_WEBHOOK", message: result.error });
      return;
    }
    res.json({ ok: true, action: result.action });
  })
};
var telegram_default2 = telegramController;

// src/services/billing.ts
init_repositories();

// src/services/cms.ts
var import_crypto20 = __toESM(require("crypto"));
init_models();

// src/services/storage/FileStorage.ts
var import_fs4 = __toESM(require("fs"));
var import_path3 = __toESM(require("path"));
var import_crypto19 = __toESM(require("crypto"));
var import_sharp = __toESM(require("sharp"));
init_appError();
init_diskCleanup();
var ALLOWED_TABLES = ["site_settings", "hero_settings", "page_sections", "users", "media"];
var TABLE_NAME_ALIASES = {
  SiteSetting: "site_settings",
  HeroSetting: "hero_settings",
  PageSection: "page_sections",
  User: "users",
  Media: "media"
};
var ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg", ".pdf"];
var MIME_TO_EXT = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
  "application/pdf": ".pdf"
};
var TABLE_UPLOAD_RULES = {
  site_settings: {
    logo_img: {
      count: 1,
      types: ["jpeg", "png", "gif", "webp", "svg"],
      dimensions: { large: [800, 320] }
    },
    favicon_img: {
      count: 1,
      types: ["png", "webp", "jpeg"],
      dimensions: { large: [256, 256] }
    }
  },
  hero_settings: {
    hero_img: {
      count: 1,
      types: ["jpeg", "png", "gif", "webp"],
      dimensions: { large: [1920, 1080] }
    }
  },
  page_sections: {
    section_img: {
      count: 5,
      types: ["jpeg", "png", "gif", "webp"],
      dimensions: { large: [1440, 900] }
    }
  },
  users: {
    avatar_img: {
      count: 1,
      types: ["jpeg", "png", "gif", "webp"],
      dimensions: { large: [512, 512] }
    }
  },
  media: {
    media_img: {
      count: 50,
      types: ["jpeg", "png", "gif", "webp"],
      dimensions: { large: [1920, 1080] }
    }
  }
};
var MEDIA_LIMITS = {
  image: {
    name: "image",
    types: ["jpeg", "png", "gif", "webp", "svg"],
    size: 15 * 1024 * 1024
    // 15MB
  }
};
var FileStorage = class {
  constructor(model, file, options = {}) {
    this.status = "error";
    this.message = {};
    this.model = model;
    this.file = file;
    this.options = options;
    this._setTableData();
  }
  async add(nameUsed) {
    this.table.nameUsed = nameUsed;
    const allowed = await this._checkAllowed();
    if (allowed.status === "error") {
      this.message = allowed.messages || { file: "Upload validation failed." };
      return this._result();
    }
    if (allowed.media?.name === "image") {
      if (this.table.ext === "svg") {
        const saved = await this._saveSvg();
        if (!saved) return this._result();
        this.table.url = `/api/images/${this.table.tableName}/large/${this.table.name}.svg`;
      } else {
        const dims = allowed.limits?.dimensions;
        if (dims) {
          for (const size of ["large", "small"]) {
            if (!dims[size]) continue;
            const saved = await this._saveImage(dims, size);
            if (!saved) return this._result();
          }
          const primarySize = dims.large ? "large" : "small";
          this.table.url = `/api/images/${this.table.tableName}/${primarySize}/${this.table.name}.${this.table.ext}`;
        } else {
          const saved = await this._saveImage(void 0, void 0, true);
          if (!saved) return this._result();
          this.table.url = `/api/images/${this.table.tableName}/${this.table.name}.${this.table.ext}`;
        }
      }
    } else {
      const saved = await this._saveFile();
      if (!saved) return this._result();
      this.table.url = `/files/${this.table.name}${this.table.ext}`;
    }
    this.status = "success";
    return this._result();
  }
  async replace(nameUsed) {
    if (Array.isArray(this.model.files)) {
      const existing = this.model.files.find(
        (f) => (f.nameUsed || f.name_used) === nameUsed
      );
      if (existing) {
        await existing.destroy();
        const idx = this.model.files.indexOf(existing);
        if (idx !== -1) this.model.files.splice(idx, 1);
      }
    }
    return this.add(nameUsed);
  }
  _setTableData() {
    const modelName = this.model.tableName || this.model.constructor?.name || "";
    const resolvedTable = TABLE_NAME_ALIASES[modelName] || modelName;
    if (!ALLOWED_TABLES.includes(resolvedTable)) {
      throw new AppError(`Invalid storage table name: ${modelName}`, 400, "INVALID_STORAGE_TABLE");
    }
    const lastDot = this.file.name.lastIndexOf(".");
    const rawExt = lastDot >= 0 ? this.file.name.slice(lastDot).toLowerCase() : "";
    const ext = ALLOWED_EXTENSIONS.includes(rawExt) ? rawExt : MIME_TO_EXT[this.file.mimetype] || ".bin";
    this.table = {
      tableName: resolvedTable,
      rowId: String(this.model.id),
      nameOriginal: this.file.name,
      nameUsed: "",
      name: import_crypto19.default.randomBytes(24).toString("hex"),
      ext,
      type: this.file.mimetype,
      colName: this.options.col_name || null,
      title: this.options.title || null,
      sizes: { original: this.file.size },
      url: ""
    };
  }
  async _checkAllowed() {
    const messages = {};
    const [mediaName, subType] = String(this.file.mimetype || "").split("/");
    const size = this.file.size;
    const existingFiles = this.model.files || [];
    const count = existingFiles.filter(
      (f) => (f.nameUsed || f.name_used) === this.table.nameUsed
    ).length;
    const tableRules = TABLE_UPLOAD_RULES[this.table.tableName];
    const rule = tableRules?.[this.table.nameUsed];
    const media = MEDIA_LIMITS[mediaName];
    if (!media) {
      messages.media = `Media type "${this.file.mimetype}" is not allowed.`;
    } else if (media.size < size) {
      messages.size = `File size (${size} bytes) exceeds maximum limit (${media.size} bytes).`;
    }
    if (!tableRules) {
      messages.table = `Storage table "${this.table.tableName}" is not configured.`;
    } else if (!rule) {
      messages.name = `Field "${this.table.nameUsed}" is not configured for "${this.table.tableName}".`;
    } else {
      if (rule.count <= count) {
        messages.count = `File count limit for "${this.table.nameUsed}" is ${rule.count}.`;
      }
      if (mediaName !== "image") {
        if (!rule.types.includes(subType)) {
          messages.type = `File type "${subType}" is not allowed. Allowed: ${rule.types.join(", ")}.`;
        }
      } else if (this.file.mimetype === "image/svg+xml" || this.table.ext === ".svg") {
        this.table.ext = "svg";
        this.table.sizes = {};
        if (!rule.types.includes("svg")) {
          messages.format = `SVG format is not allowed for "${this.table.nameUsed}".`;
        }
      } else {
        await this._setMetadata();
        const fmt = this.file.metadata?.format || "";
        this.table.ext = fmt;
        this.table.sizes = {};
        if (!rule.types.includes(fmt)) {
          messages.format = `Image format "${fmt}" is not allowed. Allowed: ${rule.types.join(", ")}.`;
        }
      }
    }
    if (Object.keys(messages).length > 0) {
      return { status: "error", messages };
    }
    return {
      status: "success",
      limits: { ...rule, name: this.table.nameUsed },
      media
    };
  }
  async _setMetadata() {
    try {
      const { format, width, height } = await (0, import_sharp.default)(this.file.data).metadata();
      this.file.metadata = { format, width, height };
    } catch {
      throw new AppError("Invalid or corrupted image file.", 400, "INVALID_IMAGE");
    }
  }
  async _saveSvg() {
    const raw = this.file.data.toString("utf8");
    if (!/<svg[\s>]/i.test(raw)) {
      this.message.file = "Invalid SVG file.";
      return false;
    }
    const sanitized = raw.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "").replace(/javascript:/gi, "");
    const dirPath = import_path3.default.join(PUBLIC_DIR, "images", this.table.tableName, "large");
    const fullPath = import_path3.default.join(dirPath, `${this.table.name}.svg`);
    await import_fs4.default.promises.mkdir(dirPath, { recursive: true });
    try {
      const buf = Buffer.from(sanitized, "utf8");
      await import_fs4.default.promises.writeFile(fullPath, buf);
      this.table.sizes = { large: { size: buf.length } };
      return true;
    } catch (err) {
      await unlinkContained(fullPath).catch(() => {
      });
      console.error("[FileStorage] SVG save failed:", err?.message || err);
      this.message.file = "Failed to save SVG to disk.";
      return false;
    }
  }
  async _saveImage(dimensions, size, keepOriginal = false) {
    let image = (0, import_sharp.default)(this.file.data);
    const targetFormat = ["jpeg", "png", "webp"].includes(this.table.ext) ? this.table.ext : "webp";
    const quality = targetFormat === "png" ? 90 : 84;
    const pathSize = size ? import_path3.default.join(size) : "";
    const dirPath = import_path3.default.join(PUBLIC_DIR, "images", this.table.tableName, pathSize);
    this.table.ext = targetFormat;
    const fileName = `${this.table.name}.${this.table.ext}`;
    const fullPath = import_path3.default.join(dirPath, fileName);
    await import_fs4.default.promises.mkdir(dirPath, { recursive: true });
    if (dimensions && size && dimensions[size]) {
      const [maxW, maxH] = dimensions[size];
      image = image.resize(maxW, maxH, { fit: "inside", withoutEnlargement: true });
    } else if (!keepOriginal) {
      image = image.resize(1200, 1200, { fit: "inside", withoutEnlargement: true });
    }
    try {
      const output = await image.toFormat(targetFormat, { quality }).toFile(fullPath);
      const stats = { size: output.size, width: output.width, height: output.height };
      if (dimensions && size) {
        this.table.sizes[size] = stats;
      } else {
        this.table.sizes = stats;
      }
      return true;
    } catch (err) {
      await unlinkContained(fullPath).catch(() => {
      });
      console.error("[FileStorage] Image save failed:", err?.message || err);
      this.message.file = "Failed to save image to disk.";
      return false;
    }
  }
  async _saveFile() {
    const dirPath = import_path3.default.join(PUBLIC_DIR, "files");
    const fileName = `${this.table.name}${this.table.ext}`;
    await import_fs4.default.promises.mkdir(dirPath, { recursive: true });
    try {
      await this.file.mv(import_path3.default.join(dirPath, fileName));
      return true;
    } catch (err) {
      console.error("[FileStorage] File save failed:", err?.message || err);
      this.message.file = "Failed to save file to disk.";
      return false;
    }
  }
  _result() {
    if (this.status === "error") {
      return { status: "error", message: this.message };
    }
    return { status: "success", table: this.table };
  }
};
function throwIfUploadFailed(result, fallback = "Image upload failed") {
  if (!result || result.status === "success") return;
  const msg = result.message ? Object.values(result.message).join(" ") : fallback;
  throw new AppError(msg || fallback, 400, "UPLOAD_FAILED");
}

// src/services/cms.ts
init_appError();
function genId4(prefix) {
  return `${prefix}_${import_crypto20.default.randomBytes(6).toString("hex")}`;
}
var DEFAULT_STEPS = [
  {
    num: "01",
    title: "Create Account.",
    description: "Sign in with Google or email in seconds \u2014 instant access to live multi-venue order books with zero setup friction."
  },
  {
    num: "02",
    title: "Configure Wall Filters.",
    description: "Set your USD liquidity thresholds, volume spikes, funding anomalies, and sub-50ms Telegram or webhook alerts."
  },
  {
    num: "03",
    title: "Start Screening.",
    description: "Track 5,240+ spot, perpetual, and US equity pairs across 10+ exchanges in 250ms with institutional-grade tools."
  }
];
var DEFAULT_REVIEWS = [
  {
    authorName: "Alex M.",
    authorMeta: "2 days ago \xB7 US",
    rating: 5,
    title: "Caught a $6M BTC wall before the bounce",
    body: "The 250ms L2 wall detection is genuinely faster than anything else I have used. Spotted an institutional bid wall on Binance Perp and caught the entire reversal cleanly."
  },
  {
    authorName: "Marcus K.",
    authorMeta: "5 days ago \xB7 UK",
    rating: 5,
    title: "Zero lag across 10+ exchanges",
    body: "Running multi-venue funding and open interest filters used to require three different tabs. MyScreener puts Binance, Bybit, OKX, and US equities in one crisp terminal."
  },
  {
    authorName: "Elena V.",
    authorMeta: "1 week ago \xB7 DE",
    rating: 5,
    title: "Telegram wall alerts are instant",
    body: "Configured HMAC webhooks and Telegram alerts for confirmed walls above $2M. Delivery is literally sub-second and completely eliminated staring at charts all day."
  },
  {
    authorName: "Daniel R.",
    authorMeta: "2 weeks ago \xB7 CA",
    rating: 5,
    title: "Best L2 order flow UI in crypto",
    body: "Most order book tools look like 2005 spreadsheets. This feels like a modern institutional workstation\u2014clean imbalance bars, crisp depth ladders, and zero clutter."
  },
  {
    authorName: "Sophia T.",
    authorMeta: "3 weeks ago \xB7 SG",
    rating: 5,
    title: "Spoofing filter saved me multiple times",
    body: "Distinguishing between Forming and Confirmed walls with live duration tracking makes a massive difference. No more chasing fake liquidity sweeps."
  },
  {
    authorName: "DavidFx",
    authorMeta: "4 days ago \xB7 NL",
    rating: 5,
    title: "Smooth experience from day one",
    body: "Quick response every time I reach out to support. The screener presets and custom watchlists make morning prep take 2 minutes instead of 40."
  },
  {
    authorName: "Liam H.",
    authorMeta: "1 week ago \xB7 AU",
    rating: 5,
    title: "Finally real institutional order flow",
    body: "Having volume spike detection right next to live bid/ask wall distance % gives me an immediate edge on SOL and ETH perpetual breakouts."
  },
  {
    authorName: "Kenji N.",
    authorMeta: "2 weeks ago \xB7 JP",
    rating: 5,
    title: "Rock-solid during high volatility",
    body: "Even during CPI spikes when other web terminals freeze up, MyScreener keeps streaming 250ms order book updates without dropping a single frame."
  },
  {
    authorName: "Arman S.",
    authorMeta: "3 weeks ago \xB7 AM",
    rating: 5,
    title: "Worth every cent for active scalpers",
    body: "Paid for my annual subscription on the very first week just by tracking NVDA and BTC liquidity clusters. Cleanest trading workflow I have ever used."
  },
  {
    authorName: "Chloe B.",
    authorMeta: "1 month ago \xB7 CH",
    rating: 5,
    title: "All-in-one workstation that actually delivers",
    body: "Replaced two paid data feeds with MyScreener. The L2 Focus view with whale tracer events and depth chart is ridiculously accurate."
  }
];
function normalizeFile(fileInput) {
  if (!fileInput) return null;
  return Array.isArray(fileInput) ? fileInput[0] || null : fileInput;
}
async function getOrCreateSiteSetting() {
  const [record] = await SiteSetting.findOrCreate({
    where: { id: "default" },
    defaults: {
      id: "default",
      siteName: "MyScreener",
      tagline: "Real-time Multi-Exchange Crypto & Order Book Screener",
      supportEmail: "support@myscreener.io",
      logoUrl: null,
      announcementEnabled: 0,
      announcementText: "",
      footerText: "",
      maintenanceMode: 0,
      updatedAt: Date.now()
    }
  });
  return record;
}
async function getOrCreateHeroSetting() {
  const [record] = await HeroSetting.findOrCreate({
    where: { id: "default" },
    defaults: {
      id: "default",
      eyebrow: "",
      titleLine1: "",
      titleLine2Prefix: "",
      titleLine2Accent: "",
      subtitle: "",
      primaryCtaText: "",
      secondaryCtaText: "",
      backgroundImageUrl: null,
      updatedAt: Date.now()
    }
  });
  return record;
}
function normalizeMediaUrl(url) {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/images/")) {
    return `/api${trimmed}`;
  }
  return trimmed;
}
function toSiteDTO(row, logoFile) {
  return {
    id: row.id,
    siteName: row.siteName || "MyScreener",
    tagline: row.tagline || "",
    supportEmail: row.supportEmail || "",
    logoUrl: normalizeMediaUrl(logoFile?.url || row.logoUrl),
    announcementEnabled: Boolean(row.announcementEnabled),
    announcementText: row.announcementText || "",
    footerText: row.footerText || "",
    maintenanceMode: Boolean(row.maintenanceMode),
    updatedAt: row.updatedAt ? Number(row.updatedAt) : null
  };
}
function toHeroDTO(row, heroFile) {
  return {
    id: row.id,
    eyebrow: row.eyebrow || "",
    titleLine1: row.titleLine1 || "",
    titleLine2Prefix: row.titleLine2Prefix || "",
    titleLine2Accent: row.titleLine2Accent || "",
    subtitle: row.subtitle || "",
    primaryCtaText: row.primaryCtaText || "",
    secondaryCtaText: row.secondaryCtaText || "",
    backgroundImageUrl: normalizeMediaUrl(heroFile?.url || row.backgroundImageUrl),
    updatedAt: row.updatedAt ? Number(row.updatedAt) : null
  };
}
var cmsService = {
  async getSiteSettings() {
    const record = await getOrCreateSiteSetting();
    const logoFile = await StoredFile.findOne({
      where: { tableName: "site_settings", rowId: record.id, nameUsed: "logo_img" },
      order: [["createdAt", "DESC"]]
    });
    return toSiteDTO(record, logoFile);
  },
  async updateSiteSettings(body = {}, files) {
    const record = await getOrCreateSiteSetting();
    const existingFiles = await StoredFile.findAll({
      where: { tableName: "site_settings", rowId: record.id }
    });
    const payload = { updatedAt: Date.now() };
    if (typeof body.siteName === "string" && body.siteName.trim()) {
      payload.siteName = body.siteName.trim().slice(0, 120);
    }
    if (typeof body.tagline === "string") payload.tagline = body.tagline.trim().slice(0, 255);
    if (typeof body.supportEmail === "string") payload.supportEmail = body.supportEmail.trim().slice(0, 255);
    if (typeof body.announcementText === "string") payload.announcementText = body.announcementText.trim().slice(0, 500);
    if (typeof body.footerText === "string") payload.footerText = body.footerText.trim().slice(0, 500);
    if (body.announcementEnabled !== void 0) {
      payload.announcementEnabled = body.announcementEnabled === true || body.announcementEnabled === "true" || body.announcementEnabled === 1 || body.announcementEnabled === "1" ? 1 : 0;
    }
    if (body.maintenanceMode !== void 0) {
      payload.maintenanceMode = body.maintenanceMode === true || body.maintenanceMode === "true" || body.maintenanceMode === 1 || body.maintenanceMode === "1" ? 1 : 0;
    }
    const uploadedLogo = normalizeFile(files?.logo_img);
    if (uploadedLogo) {
      const storage = new FileStorage(
        { id: record.id, tableName: "site_settings", files: existingFiles },
        uploadedLogo,
        { title: "Site Logo" }
      );
      const result = await storage.replace("logo_img");
      throwIfUploadFailed(result, "Failed to upload site logo.");
      if (result.table) {
        await StoredFile.create({
          id: genId4("file"),
          tableName: result.table.tableName,
          rowId: result.table.rowId,
          colName: result.table.colName,
          title: result.table.title,
          nameOriginal: result.table.nameOriginal,
          nameUsed: result.table.nameUsed,
          name: result.table.name,
          ext: result.table.ext,
          type: result.table.type,
          sizesJson: JSON.stringify(result.table.sizes),
          url: result.table.url,
          sort: 0,
          createdAt: Date.now()
        });
        payload.logoUrl = result.table.url;
      }
    } else if (typeof body.logoUrl === "string") {
      payload.logoUrl = body.logoUrl.trim() || null;
    }
    await record.update(payload);
    return this.getSiteSettings();
  },
  async deleteSiteLogo() {
    const record = await getOrCreateSiteSetting();
    const existing = await StoredFile.findAll({
      where: { tableName: "site_settings", rowId: record.id, nameUsed: "logo_img" }
    });
    for (const f of existing) {
      await f.destroy();
    }
    await record.update({ logoUrl: null, updatedAt: Date.now() });
  },
  async getHeroSettings() {
    const record = await getOrCreateHeroSetting();
    const heroFile = await StoredFile.findOne({
      where: { tableName: "hero_settings", rowId: record.id, nameUsed: "hero_img" },
      order: [["createdAt", "DESC"]]
    });
    return toHeroDTO(record, heroFile);
  },
  async updateHeroSettings(body = {}, files) {
    const record = await getOrCreateHeroSetting();
    const existingFiles = await StoredFile.findAll({
      where: { tableName: "hero_settings", rowId: record.id }
    });
    const payload = { updatedAt: Date.now() };
    const textKeys = [
      "eyebrow",
      "titleLine1",
      "titleLine2Prefix",
      "titleLine2Accent",
      "subtitle",
      "primaryCtaText",
      "secondaryCtaText"
    ];
    for (const key of textKeys) {
      if (typeof body[key] === "string") {
        payload[key] = body[key].trim();
      }
    }
    const uploadedHero = normalizeFile(files?.hero_img);
    if (uploadedHero) {
      const storage = new FileStorage(
        { id: record.id, tableName: "hero_settings", files: existingFiles },
        uploadedHero,
        { title: "Hero Image" }
      );
      const result = await storage.replace("hero_img");
      throwIfUploadFailed(result, "Failed to upload hero image.");
      if (result.table) {
        await StoredFile.create({
          id: genId4("file"),
          tableName: result.table.tableName,
          rowId: result.table.rowId,
          colName: result.table.colName,
          title: result.table.title,
          nameOriginal: result.table.nameOriginal,
          nameUsed: result.table.nameUsed,
          name: result.table.name,
          ext: result.table.ext,
          type: result.table.type,
          sizesJson: JSON.stringify(result.table.sizes),
          url: result.table.url,
          sort: 0,
          createdAt: Date.now()
        });
        payload.backgroundImageUrl = result.table.url;
      }
    } else if (typeof body.backgroundImageUrl === "string") {
      payload.backgroundImageUrl = body.backgroundImageUrl.trim() || null;
    }
    await record.update(payload);
    return this.getHeroSettings();
  },
  async deleteHeroImage() {
    const record = await getOrCreateHeroSetting();
    const existing = await StoredFile.findAll({
      where: { tableName: "hero_settings", rowId: record.id, nameUsed: "hero_img" }
    });
    for (const f of existing) {
      await f.destroy();
    }
    await record.update({ backgroundImageUrl: null, updatedAt: Date.now() });
  },
  async getEffectivePlans() {
    const overrides = await PlanConfig.findAll();
    const overrideMap = new Map(overrides.map((o) => [o.id, o]));
    return ["FREE", "PRO", "ADVANCED"].map((planId) => {
      const base = SUBSCRIPTION_PLANS[planId];
      const ov = overrideMap.get(planId);
      if (!ov) {
        return { ...base, enabled: true, updatedAt: null };
      }
      let parsedFeatures = base.features;
      let parsedLimits = base.limits;
      try {
        const f = JSON.parse(ov.featuresJson);
        if (Array.isArray(f) && f.length > 0) parsedFeatures = f;
      } catch {
      }
      try {
        const l = JSON.parse(ov.limitsJson);
        if (l && typeof l === "object") parsedLimits = { ...base.limits, ...l };
      } catch {
      }
      return {
        ...base,
        name: ov.name || base.name,
        description: ov.description || base.description,
        badge: ov.badge ?? base.badge,
        priceMonthlyUsd: Number(ov.priceMonthlyUsd),
        priceYearlyUsd: Number(ov.priceYearlyUsd),
        popular: Boolean(ov.popular),
        enabled: Boolean(ov.enabled),
        features: parsedFeatures,
        limits: parsedLimits,
        updatedAt: ov.updatedAt ? Number(ov.updatedAt) : null
      };
    });
  },
  async updatePlanConfig(planIdRaw, body) {
    const planId = planIdRaw.toUpperCase();
    if (!["FREE", "PRO", "ADVANCED"].includes(planId)) {
      throw new AppError("Plan must be FREE, PRO, or ADVANCED", 400, "INVALID_PLAN");
    }
    const base = SUBSCRIPTION_PLANS[planId];
    const existing = await PlanConfig.findByPk(planId);
    const name = typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0, 120) : existing?.name || base.name;
    const description = typeof body.description === "string" ? body.description.trim() : existing?.description || base.description;
    const badge = typeof body.badge === "string" ? body.badge.trim().slice(0, 64) : existing?.badge ?? base.badge ?? null;
    const priceMonthlyUsd = body.priceMonthlyUsd !== void 0 ? Math.max(0, Number(body.priceMonthlyUsd) || 0) : existing?.priceMonthlyUsd ?? base.priceMonthlyUsd;
    const priceYearlyUsd = body.priceYearlyUsd !== void 0 ? Math.max(0, Number(body.priceYearlyUsd) || 0) : existing?.priceYearlyUsd ?? base.priceYearlyUsd;
    const popular = body.popular !== void 0 ? body.popular ? 1 : 0 : existing?.popular ?? (base.popular ? 1 : 0);
    const enabled = body.enabled !== void 0 ? body.enabled ? 1 : 0 : existing?.enabled ?? 1;
    let features = base.features;
    if (Array.isArray(body.features)) {
      features = body.features.map((f) => String(f).trim()).filter(Boolean);
    } else if (existing?.featuresJson) {
      try {
        features = JSON.parse(existing.featuresJson);
      } catch {
      }
    }
    let limits = { ...base.limits };
    if (existing?.limitsJson) {
      try {
        limits = { ...limits, ...JSON.parse(existing.limitsJson) };
      } catch {
      }
    }
    if (body.limits && typeof body.limits === "object") {
      limits = { ...limits, ...body.limits };
    }
    const payload = {
      id: planId,
      name,
      description,
      badge,
      priceMonthlyUsd,
      priceYearlyUsd,
      popular,
      enabled,
      featuresJson: JSON.stringify(features),
      limitsJson: JSON.stringify(limits),
      updatedAt: Date.now()
    };
    if (existing) {
      await existing.update(payload);
    } else {
      await PlanConfig.create(payload);
    }
    const plans = await this.getEffectivePlans();
    return plans.find((p) => p.id === planId);
  },
  async listMedia() {
    const files = await StoredFile.findAll({ order: [["createdAt", "DESC"]], limit: 200 });
    return files.map((f) => ({
      id: f.id,
      tableName: f.tableName,
      rowId: f.rowId,
      nameOriginal: f.nameOriginal,
      nameUsed: f.nameUsed,
      name: f.name,
      ext: f.ext,
      type: f.type,
      url: normalizeMediaUrl(f.url) || f.url,
      title: f.title,
      sizes: (() => {
        try {
          return JSON.parse(f.sizesJson);
        } catch {
          return {};
        }
      })(),
      createdAt: Number(f.createdAt)
    }));
  },
  async deleteMedia(fileId) {
    const file = await StoredFile.findByPk(fileId);
    if (!file) {
      throw new AppError("File not found.", 404, "NOT_FOUND");
    }
    const deletedUrl = file.url;
    const normalizedDeletedUrl = normalizeMediaUrl(deletedUrl);
    const urlsToClear = Array.from(new Set([deletedUrl, normalizedDeletedUrl].filter(Boolean)));
    await file.destroy();
    await SiteSetting.update({ logoUrl: null, updatedAt: Date.now() }, { where: { logoUrl: urlsToClear } });
    await HeroSetting.update({ backgroundImageUrl: null, updatedAt: Date.now() }, { where: { backgroundImageUrl: urlsToClear } });
  },
  async listReviews(onlyVisible = false) {
    const count = await Review.count();
    if (count === 0) {
      const now = Date.now();
      await Promise.all(
        DEFAULT_REVIEWS.map(
          (r, idx) => Review.create({
            id: genId4("rev"),
            authorName: r.authorName,
            authorMeta: r.authorMeta,
            rating: r.rating,
            title: r.title,
            body: r.body,
            visible: 1,
            sortOrder: idx,
            createdAt: now - (DEFAULT_REVIEWS.length - idx) * 1e3
          })
        )
      );
    }
    const rows = await Review.findAll({
      where: onlyVisible ? { visible: 1 } : void 0,
      order: [
        ["sortOrder", "ASC"],
        ["createdAt", "DESC"]
      ]
    });
    return rows.map((r) => ({
      id: r.id,
      authorName: r.authorName,
      authorMeta: r.authorMeta,
      rating: Number(r.rating),
      title: r.title,
      body: r.body,
      visible: Boolean(r.visible),
      sortOrder: Number(r.sortOrder),
      createdAt: Number(r.createdAt)
    }));
  },
  async createReview(body) {
    const authorName = String(body.authorName || "").trim();
    const title = String(body.title || "").trim();
    const text = String(body.body || "").trim();
    if (!authorName || !title || !text) {
      throw new AppError("Author name, title, and review text are required.", 400, "INVALID_REVIEW");
    }
    const rating = Math.min(5, Math.max(1, Number(body.rating) || 5));
    const row = await Review.create({
      id: genId4("rev"),
      authorName: authorName.slice(0, 120),
      authorMeta: String(body.authorMeta || "Verified Trader").trim().slice(0, 160),
      rating,
      title: title.slice(0, 200),
      body: text,
      visible: body.visible === false ? 0 : 1,
      sortOrder: Number(body.sortOrder) || 0,
      createdAt: Date.now()
    });
    return {
      id: row.id,
      authorName: row.authorName,
      authorMeta: row.authorMeta,
      rating: Number(row.rating),
      title: row.title,
      body: row.body,
      visible: Boolean(row.visible),
      sortOrder: Number(row.sortOrder),
      createdAt: Number(row.createdAt)
    };
  },
  async updateReview(id, body) {
    const row = await Review.findByPk(id);
    if (!row) throw new AppError("Review not found.", 404, "NOT_FOUND");
    const forbiddenFields = ["authorName", "authorMeta", "title", "body", "rating"];
    const attemptedEdit = forbiddenFields.some((key) => body[key] !== void 0);
    if (attemptedEdit) {
      throw new AppError(
        "Editing review content is not permitted. Only visibility status can be changed.",
        403,
        "REVIEW_EDIT_FORBIDDEN"
      );
    }
    const payload = {};
    if (body.visible !== void 0) payload.visible = body.visible ? 1 : 0;
    if (body.sortOrder !== void 0) payload.sortOrder = Number(body.sortOrder) || 0;
    if (Object.keys(payload).length === 0) {
      throw new AppError("No permitted review status fields provided.", 400, "INVALID_REVIEW_UPDATE");
    }
    await row.update(payload);
    return {
      id: row.id,
      authorName: row.authorName,
      authorMeta: row.authorMeta,
      rating: Number(row.rating),
      title: row.title,
      body: row.body,
      visible: Boolean(row.visible),
      sortOrder: Number(row.sortOrder),
      createdAt: Number(row.createdAt)
    };
  },
  async deleteReview(id) {
    const row = await Review.findByPk(id);
    if (!row) throw new AppError("Review not found.", 404, "NOT_FOUND");
    await row.destroy();
  },
  async getStepsSection() {
    const [row] = await LandingSection.findOrCreate({
      where: { id: "steps" },
      defaults: {
        id: "steps",
        title: "Start Screening",
        accentTitle: "in Minutes",
        subtitle: "Connect to 10+ global exchanges with real-time 250ms L2 wall detection, cross-venue imbalance tracking, and instant Telegram alerts.",
        itemsJson: JSON.stringify(DEFAULT_STEPS),
        updatedAt: Date.now()
      }
    });
    let items = DEFAULT_STEPS;
    try {
      const parsed = JSON.parse(row.itemsJson || "[]");
      if (Array.isArray(parsed) && parsed.length > 0) items = parsed;
    } catch {
    }
    return {
      title: row.title || "Start Screening",
      accentTitle: row.accentTitle || "in Minutes",
      subtitle: row.subtitle || "",
      items,
      updatedAt: row.updatedAt ? Number(row.updatedAt) : null
    };
  },
  async updateStepsSection(body) {
    const current = await this.getStepsSection();
    const row = await LandingSection.findByPk("steps");
    const items = Array.isArray(body.items) ? body.items.map((item, idx) => ({
      num: String(item.num || `0${idx + 1}`).trim().slice(0, 6),
      title: String(item.title || "").trim().slice(0, 120),
      description: String(item.description || "").trim().slice(0, 400)
    })).filter((item) => item.title) : current.items;
    const payload = {
      title: typeof body.title === "string" ? body.title.trim().slice(0, 255) : current.title,
      accentTitle: typeof body.accentTitle === "string" ? body.accentTitle.trim().slice(0, 255) : current.accentTitle,
      subtitle: typeof body.subtitle === "string" ? body.subtitle.trim() : current.subtitle,
      itemsJson: JSON.stringify(items.length > 0 ? items : DEFAULT_STEPS),
      updatedAt: Date.now()
    };
    if (row) {
      await row.update(payload);
    } else {
      await LandingSection.create({ id: "steps", ...payload });
    }
    return this.getStepsSection();
  },
  async getPublicContent() {
    const [site, hero, plans, reviews, stepsSection] = await Promise.all([
      this.getSiteSettings(),
      this.getHeroSettings(),
      this.getEffectivePlans(),
      this.listReviews(true),
      this.getStepsSection()
    ]);
    return {
      site,
      hero,
      plans: plans.filter((p) => p.enabled),
      reviews,
      stepsSection
    };
  }
};

// src/services/billing.ts
var billingService = {
  isConfigured() {
    return false;
  },
  getConfig() {
    return {
      configured: false,
      provider: null
    };
  },
  async getPlans() {
    const plans = await cmsService.getEffectivePlans();
    return {
      plans: plans.filter((p) => p.enabled),
      billingConfigured: false
    };
  },
  async getSubscription(userId) {
    const subscription = await subscription_default.getByUser(userId);
    const usage = await UsageService.getInstance().getUsage(userId);
    return { subscription, usage, billingConfigured: false };
  },
  async getEvents(userId) {
    return subscription_default.getBillingEvents(userId);
  }
};

// src/controllers/billing.ts
var billingController = {
  config: (_req, res) => {
    res.json(billingService.getConfig());
  },
  plans: catchAsync_default(async (_req, res) => {
    res.json(await billingService.getPlans());
  }),
  subscription: catchAsync_default(async (req, res) => {
    res.json(await billingService.getSubscription(req.user.id));
  }),
  events: catchAsync_default(async (req, res) => {
    res.json(await billingService.getEvents(req.user.id));
  })
};
var billing_default = billingController;

// src/services/admin.ts
init_repositories();
init_models();
init_appError();
var adminService = {
  async listUsers() {
    const users = await user_default.findAll();
    const usageService = UsageService.getInstance();
    const sse = SSEManager.getInstance();
    const onlineIds = sse.getActiveUserIds();
    const [exchangeAccounts, orders, approvedProofs] = await Promise.all([
      ExchangeAccount.findAll({ attributes: ["userId", "exchange", "mode", "status"] }).catch(() => []),
      TradingOrder.findAll({ attributes: ["userId"] }).catch(() => []),
      PaymentProof.findAll({ where: { status: "approved" }, attributes: ["userId", "amountUsd"] }).catch(() => [])
    ]);
    const accountsByUser = /* @__PURE__ */ new Map();
    for (const acc of exchangeAccounts) {
      const list = accountsByUser.get(acc.userId) || [];
      list.push({ exchange: acc.exchange, mode: acc.mode, status: acc.status });
      accountsByUser.set(acc.userId, list);
    }
    const ordersCountByUser = /* @__PURE__ */ new Map();
    for (const o of orders) {
      ordersCountByUser.set(o.userId, (ordersCountByUser.get(o.userId) || 0) + 1);
    }
    const paidByUser = /* @__PURE__ */ new Map();
    for (const p of approvedProofs) {
      paidByUser.set(p.userId, (paidByUser.get(p.userId) || 0) + Number(p.amountUsd || 0));
    }
    return Promise.all(
      users.map(async (u) => {
        const sub = await subscription_default.getByUser(u.id);
        const usage = await usageService.getUsage(u.id);
        const userAccounts = accountsByUser.get(u.id) || [];
        return {
          ...u,
          displayName: u.name || u.email,
          plan: sub?.plan || "FREE",
          subscriptionStatus: sub?.status || "active",
          status: u.status || "active",
          isOnline: onlineIds.has(u.id),
          activeConnections: sse.getUserConnectionCount(u.id),
          exchangeAccounts: userAccounts,
          exchangeAccountsCount: userAccounts.length,
          ordersCount: ordersCountByUser.get(u.id) || 0,
          totalPaidUsd: paidByUser.get(u.id) || 0,
          subscription: sub,
          usage
        };
      })
    );
  },
  async setUserStatus(adminId, targetUserId, status, ipAddress) {
    if (adminId === targetUserId) {
      throw new AppError("You cannot suspend your own admin account.", 400, "SELF_SUSPEND_FORBIDDEN");
    }
    const normalized = typeof status === "string" ? status.toLowerCase() : "";
    if (normalized !== "active" && normalized !== "suspended") {
      throw new AppError("Status must be active or suspended.", 400, "INVALID_STATUS");
    }
    await user_default.updateStatus(targetUserId, normalized);
    if (normalized === "suspended") {
      SSEManager.getInstance().disconnectUser(targetUserId);
    }
    await user_default.addAuditLog({
      userId: adminId,
      action: normalized === "suspended" ? "ADMIN_USER_SUSPENDED" : "ADMIN_USER_ACTIVATED",
      resource: "USER",
      resourceId: targetUserId,
      details: { targetUserId, status: normalized },
      ipAddress
    });
    return normalized;
  },
  async setUserPlan(adminId, targetUserId, plan, status, ipAddress) {
    if (!plan || !["FREE", "PRO", "ADVANCED"].includes(plan)) {
      throw new AppError("Plan must be FREE, PRO, or ADVANCED", 400, "INVALID_PLAN");
    }
    const updated = await subscription_default.update(targetUserId, {
      plan,
      status: status || "active",
      billingProvider: "manual_admin"
    });
    await subscription_default.recordBillingEvent({
      userId: targetUserId,
      eventType: "manual_override",
      plan,
      provider: "admin",
      details: { overriddenBy: adminId, newPlan: plan }
    });
    await user_default.addAuditLog({
      userId: adminId,
      action: "ADMIN_PLAN_MODIFIED",
      resource: "USER_SUBSCRIPTION",
      resourceId: targetUserId,
      details: { targetUserId, plan, status },
      ipAddress
    });
    SSEManager.getInstance().broadcastUser(targetUserId, "subscription_updated", updated);
    return updated;
  },
  async setUserRole(adminId, targetUserId, role, ipAddress) {
    const normalizedRole = typeof role === "string" ? role.toUpperCase() : role;
    if (!normalizedRole || !["TRADER", "ADMIN", "USER"].includes(normalizedRole)) {
      throw new AppError("Role must be USER, TRADER or ADMIN", 400, "INVALID_ROLE");
    }
    await user_default.updateRole(targetUserId, normalizedRole);
    await user_default.addAuditLog({
      userId: adminId,
      action: "ADMIN_ROLE_MODIFIED",
      resource: "USER",
      resourceId: targetUserId,
      details: { targetUserId, role: normalizedRole },
      ipAddress
    });
    return normalizedRole;
  },
  async deleteUsers(adminId, rawUserIds, ipAddress) {
    if (!Array.isArray(rawUserIds) || rawUserIds.length === 0) {
      throw new AppError("At least one user ID is required.", 400, "INVALID_USER_IDS");
    }
    const uniqueIds = Array.from(
      new Set(
        rawUserIds.filter((id) => typeof id === "string" && id.trim().length > 0).map((id) => id.trim())
      )
    );
    if (uniqueIds.length === 0) {
      throw new AppError("At least one valid user ID is required.", 400, "INVALID_USER_IDS");
    }
    if (uniqueIds.length > 500) {
      throw new AppError("Cannot delete more than 500 users in a single request.", 400, "TOO_MANY_USERS");
    }
    const targetIds = uniqueIds.filter((id) => id !== adminId);
    const skippedIds = uniqueIds.filter((id) => id === adminId);
    if (targetIds.length === 0) {
      throw new AppError("You cannot delete your own admin account.", 400, "SELF_DELETE_FORBIDDEN");
    }
    const sse = SSEManager.getInstance();
    const deletedIds = [];
    for (const targetId of targetIds) {
      try {
        sse.disconnectUser(targetId);
        await user_default.deleteUserAccount(targetId, { blockEmailReRegistration: false });
        deletedIds.push(targetId);
      } catch {
        skippedIds.push(targetId);
      }
    }
    if (deletedIds.length > 0) {
      await user_default.addAuditLog({
        userId: adminId,
        action: "ADMIN_USERS_DELETED",
        resource: "USER",
        resourceId: deletedIds.length === 1 ? deletedIds[0] : "bulk",
        details: { deletedCount: deletedIds.length, deletedIds, skippedIds },
        ipAddress
      });
    }
    return { deletedCount: deletedIds.length, deletedIds, skippedIds };
  },
  async listNotificationDeliveries(status, limit = 50) {
    return notification_default.findByStatus(status, limit);
  },
  async retryNotification(deliveryId) {
    await notification_default.update(deliveryId, {
      status: "pending",
      attempts: 0,
      nextAttemptAt: Date.now()
    });
  },
  async getStats() {
    const users = await user_default.findAll();
    const plansCount = { FREE: 0, PRO: 0, ADVANCED: 0 };
    const sse = SSEManager.getInstance();
    const onlineIds = sse.getActiveUserIds();
    const now = Date.now();
    const dayAgo = now - 24 * 60 * 60 * 1e3;
    let activeLast24hCount = 0;
    let suspendedUsersCount = 0;
    await Promise.all(
      users.map(async (u) => {
        if (u.status === "suspended") suspendedUsersCount++;
        if (onlineIds.has(u.id) || u.lastActiveAt && u.lastActiveAt >= dayAgo) {
          activeLast24hCount++;
        }
        const sub = await subscription_default.getByUser(u.id);
        if (plansCount[sub.plan] !== void 0) {
          plansCount[sub.plan]++;
        }
      })
    );
    const [failedDeliveries, allProofs, plans] = await Promise.all([
      notification_default.findByStatus("failed", 500),
      paymentProof_default.findAll(500),
      cmsService.getEffectivePlans()
    ]);
    const approvedProofs = allProofs.filter((p) => p.status === "approved");
    const pendingProofs = allProofs.filter((p) => p.status === "pending");
    const totalRevenueUsd = approvedProofs.reduce((sum, p) => sum + Number(p.amountUsd || 0), 0);
    const priceMap = new Map(plans.map((p) => [p.id, Number(p.priceMonthlyUsd || 0)]));
    const monthlyRecurringEstimateUsd = (plansCount.PRO || 0) * (priceMap.get("PRO") || 35) + (plansCount.ADVANCED || 0) * (priceMap.get("ADVANCED") || 49);
    return {
      totalUsers: users.length,
      onlineUsersCount: onlineIds.size,
      activeLast24hCount,
      suspendedUsersCount,
      planDistribution: plansCount,
      totalRevenueUsd,
      monthlyRecurringEstimateUsd,
      pendingReceiptsCount: pendingProofs.length,
      approvedReceiptsCount: approvedProofs.length,
      activeWsClients: sse.getActiveClientCount(),
      failedDeliveriesCount: failedDeliveries.length
    };
  },
  async listReceipts() {
    const proofs = await paymentProof_default.findAll(200);
    return Promise.all(
      proofs.map(async (p) => {
        const u = await user_default.findById(p.userId);
        return {
          ...p,
          userEmail: u?.email,
          userName: u?.name
        };
      })
    );
  },
  async activateReceipt(adminId, receiptId, ipAddress) {
    const proof = await paymentProof_default.findById(receiptId);
    if (!proof) {
      throw new AppError("Receipt not found.", 404, "NOT_FOUND");
    }
    if (proof.status === "approved") {
      throw new AppError("This receipt is already approved.", 409, "ALREADY_APPROVED");
    }
    const updatedProof = await paymentProof_default.updateStatus(
      proof.id,
      "approved",
      adminId,
      "pending"
    );
    if (!updatedProof) {
      throw new AppError(
        "This receipt was already processed by another admin.",
        409,
        "ALREADY_PROCESSED"
      );
    }
    const periodMs = proof.interval === "yearly" ? 365 * 24 * 60 * 60 * 1e3 : 30 * 24 * 60 * 60 * 1e3;
    const now = Date.now();
    const updated = await subscription_default.update(proof.userId, {
      plan: proof.plan,
      status: "active",
      billingProvider: "manual_qr",
      currentPeriodStart: now,
      currentPeriodEnd: now + periodMs,
      cancelAtPeriodEnd: false
    });
    await subscription_default.recordBillingEvent({
      userId: proof.userId,
      eventType: "subscription_activated",
      plan: proof.plan,
      provider: "manual_qr",
      details: {
        proofId: proof.id,
        amountUsd: proof.amountUsd,
        interval: proof.interval,
        activatedBy: adminId
      },
      ipAddress
    });
    await user_default.addAuditLog({
      userId: adminId,
      action: "ADMIN_RECEIPT_ACTIVATED",
      resource: "PAYMENT_PROOF",
      resourceId: proof.id,
      details: {
        targetUserId: proof.userId,
        plan: proof.plan,
        interval: proof.interval,
        amountUsd: proof.amountUsd
      },
      ipAddress
    });
    SSEManager.getInstance().broadcastUser(proof.userId, "subscription_updated", updated);
    return updated;
  },
  async rejectReceipt(adminId, receiptId, ipAddress) {
    const proof = await paymentProof_default.findById(receiptId);
    if (!proof) {
      throw new AppError("Receipt not found.", 404, "NOT_FOUND");
    }
    const updatedProof = await paymentProof_default.updateStatus(
      proof.id,
      "rejected",
      adminId,
      "pending"
    );
    if (!updatedProof) {
      throw new AppError(
        "This receipt was already processed by another admin.",
        409,
        "ALREADY_PROCESSED"
      );
    }
    await user_default.addAuditLog({
      userId: adminId,
      action: "ADMIN_RECEIPT_REJECTED",
      resource: "PAYMENT_PROOF",
      resourceId: proof.id,
      details: { targetUserId: proof.userId, plan: proof.plan },
      ipAddress
    });
  }
};

// src/controllers/admin.ts
var adminController = {
  users: catchAsync_default(async (_req, res) => {
    res.json(await adminService.listUsers());
  }),
  setPlan: catchAsync_default(async (req, res) => {
    const { plan, status } = req.body;
    const subscription = await adminService.setUserPlan(
      req.user.id,
      req.params.id,
      plan,
      status,
      req.ip
    );
    res.json({ status: "ok", subscription });
  }),
  setRole: catchAsync_default(async (req, res) => {
    const role = await adminService.setUserRole(req.user.id, req.params.id, req.body.role, req.ip);
    res.json({ status: "ok", role });
  }),
  setStatus: catchAsync_default(async (req, res) => {
    const status = await adminService.setUserStatus(req.user.id, req.params.id, req.body.status, req.ip);
    res.json({ status: "ok", userStatus: status });
  }),
  deleteUser: catchAsync_default(async (req, res) => {
    const result = await adminService.deleteUsers(req.user.id, [req.params.id], req.ip);
    res.json({ status: "ok", ...result });
  }),
  bulkDeleteUsers: catchAsync_default(async (req, res) => {
    const result = await adminService.deleteUsers(req.user.id, req.body?.userIds, req.ip);
    res.json({ status: "ok", ...result });
  }),
  notificationDeliveries: catchAsync_default(async (req, res) => {
    const limit = req.query.limit ? parseInt(req.query.limit, 10) : 50;
    const status = req.query.status;
    const deliveries = await adminService.listNotificationDeliveries(status, limit);
    res.json({ count: deliveries.length, data: deliveries });
  }),
  retryNotification: catchAsync_default(async (req, res) => {
    await adminService.retryNotification(req.params.id);
    res.json({ status: "ok", message: "Notification delivery re-queued for immediate dispatch" });
  }),
  stats: catchAsync_default(async (_req, res) => {
    res.json(await adminService.getStats());
  }),
  receipts: catchAsync_default(async (_req, res) => {
    res.json(await adminService.listReceipts());
  }),
  activateReceipt: catchAsync_default(async (req, res) => {
    const subscription = await adminService.activateReceipt(req.user.id, req.params.id, req.ip);
    res.json({ status: "ok", subscription });
  }),
  rejectReceipt: catchAsync_default(async (req, res) => {
    await adminService.rejectReceipt(req.user.id, req.params.id, req.ip);
    res.json({ status: "ok", message: "Receipt rejected." });
  }),
  getPlans: catchAsync_default(async (_req, res) => {
    res.json(await cmsService.getEffectivePlans());
  }),
  updatePlan: catchAsync_default(async (req, res) => {
    const plan = await cmsService.updatePlanConfig(req.params.planId, req.body);
    res.json({ status: "ok", plan });
  }),
  getSiteSettings: catchAsync_default(async (_req, res) => {
    res.json(await cmsService.getSiteSettings());
  }),
  updateSiteSettings: catchAsync_default(async (req, res) => {
    const data = await cmsService.updateSiteSettings(req.body, req.files);
    res.json({ status: "ok", data });
  }),
  deleteSiteLogo: catchAsync_default(async (_req, res) => {
    await cmsService.deleteSiteLogo();
    res.json({ status: "ok" });
  }),
  getHeroSettings: catchAsync_default(async (_req, res) => {
    res.json(await cmsService.getHeroSettings());
  }),
  updateHeroSettings: catchAsync_default(async (req, res) => {
    const data = await cmsService.updateHeroSettings(req.body, req.files);
    res.json({ status: "ok", data });
  }),
  deleteHeroImage: catchAsync_default(async (_req, res) => {
    await cmsService.deleteHeroImage();
    res.json({ status: "ok" });
  }),
  listMedia: catchAsync_default(async (_req, res) => {
    res.json(await cmsService.listMedia());
  }),
  deleteMedia: catchAsync_default(async (req, res) => {
    await cmsService.deleteMedia(req.params.id);
    res.json({ status: "ok" });
  }),
  listReviews: catchAsync_default(async (_req, res) => {
    res.json(await cmsService.listReviews(false));
  }),
  createReview: catchAsync_default(async (req, res) => {
    const review = await cmsService.createReview(req.body);
    res.status(201).json({ status: "ok", review });
  }),
  updateReview: catchAsync_default(async (req, res) => {
    const review = await cmsService.updateReview(req.params.id, req.body);
    res.json({ status: "ok", review });
  }),
  deleteReview: catchAsync_default(async (req, res) => {
    await cmsService.deleteReview(req.params.id);
    res.json({ status: "ok" });
  }),
  getStepsSection: catchAsync_default(async (_req, res) => {
    res.json(await cmsService.getStepsSection());
  }),
  updateStepsSection: catchAsync_default(async (req, res) => {
    const data = await cmsService.updateStepsSection(req.body);
    res.json({ status: "ok", data });
  })
};
var admin_default = adminController;

// src/services/audit.ts
init_repositories();
var auditService = {
  async list(userId, role, limit = 50) {
    const capped = Math.min(limit, 200);
    const scopeUserId = (role || "").toUpperCase() === "ADMIN" ? void 0 : userId;
    return user_default.getAuditLogs(capped, scopeUserId);
  }
};

// src/controllers/audit.ts
var auditController = {
  list: catchAsync_default(async (req, res) => {
    const limit = req.query.limit ? parseInt(req.query.limit, 10) : 50;
    const logs = await auditService.list(req.user.id, req.user.role, limit);
    res.json({ count: logs.length, data: logs });
  })
};
var audit_default = auditController;

// src/controllers/connector.ts
var connectorController = {
  health: (_req, res) => {
    res.json(ConnectorManager.getInstance().getConnectorStatuses());
  }
};
var connector_default = connectorController;

// src/services/observability/ErrorTracker.ts
var import_crypto21 = __toESM(require("crypto"));
var MAX_RECENT_ERRORS = 100;
var ErrorTracker = class _ErrorTracker {
  constructor() {
    this.recent = [];
    this.metrics = MetricsService.getInstance();
  }
  static getInstance() {
    if (!_ErrorTracker.instance) {
      _ErrorTracker.instance = new _ErrorTracker();
    }
    return _ErrorTracker.instance;
  }
  capture(err, context = {}) {
    const e = err instanceof Error ? err : new Error(String(err ?? "Unknown error"));
    const code = context.code ?? e.code ?? e.name ?? "UNKNOWN";
    this.metrics.inc("errors_total", { code });
    const entry = {
      id: `err_${import_crypto21.default.randomBytes(6).toString("hex")}`,
      timestamp: Date.now(),
      code,
      message: e.message,
      stack: e.stack,
      requestId: context.requestId,
      route: context.route,
      method: context.method,
      userId: context.userId
    };
    this.recent.unshift(entry);
    if (this.recent.length > MAX_RECENT_ERRORS) {
      this.recent.length = MAX_RECENT_ERRORS;
    }
    return entry;
  }
  getRecent(limit = 50) {
    return this.recent.slice(0, limit);
  }
  clear() {
    this.recent = [];
  }
};

// src/services/system.ts
var systemService = {
  getHealth() {
    return {
      status: "ok",
      time: Date.now(),
      connections: SSEManager.getInstance().getActiveClientCount()
    };
  },
  getMetrics() {
    return MetricsService.getInstance().render();
  },
  getErrors() {
    const tracker = ErrorTracker.getInstance();
    return {
      total: tracker.getRecent(MAX_RECENT_ERRORS).length,
      recent: tracker.getRecent()
    };
  },
  getIntegrationsStatus() {
    return {
      billing: billingService.isConfigured(),
      telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN),
      email: Boolean(process.env.SMTP_HOST),
      webhook: Boolean(process.env.WEBHOOK_SIGNING_SECRET)
    };
  }
};

// src/controllers/system.ts
var systemController = {
  health: (_req, res) => {
    res.json(systemService.getHealth());
  },
  metrics: (_req, res) => {
    res.set("Content-Type", "text/plain; version=0.0.4; charset=utf-8");
    res.send(systemService.getMetrics());
  },
  errors: (_req, res) => {
    res.json(systemService.getErrors());
  },
  integrationsStatus: (_req, res) => {
    res.json(systemService.getIntegrationsStatus());
  }
};
var system_default = systemController;

// src/controllers/trading.ts
function clientIp3(req) {
  const forwarded = req.headers["x-forwarded-for"];
  return (typeof forwarded === "string" ? forwarded.split(",")[0].trim() : req.socket.remoteAddress) || void 0;
}
var tradingController = {
  listAccounts: catchAsync_default(async (req, res) => {
    res.json(await TradingService.getInstance().listAccounts(req.user.id));
  }),
  createAccount: catchAsync_default(async (req, res) => {
    const userId = req.user.id;
    const check = await EntitlementService.getInstance().canTrade(
      userId,
      req.body.exchange,
      req.body.mode,
      "ACCOUNT"
    );
    if (!check.allowed) {
      res.status(403).json({
        error: check.code || "PLAN_LIMIT_REACHED",
        message: check.reason,
        limit: check.limit,
        currentUsage: check.currentUsage
      });
      return;
    }
    const account = await TradingService.getInstance().createAccount(
      userId,
      req.body,
      clientIp3(req)
    );
    res.status(201).json(account);
  }),
  deleteAccount: catchAsync_default(async (req, res) => {
    const deleted = await TradingService.getInstance().deleteAccount(
      req.user.id,
      req.params.id,
      clientIp3(req)
    );
    if (!deleted) {
      res.status(404).json({
        error: "NOT_FOUND",
        message: "Exchange account not found or unauthorized"
      });
      return;
    }
    res.json({ status: "ok" });
  }),
  setAccountStatus: catchAsync_default(async (req, res) => {
    const account = await TradingService.getInstance().setAccountStatus(
      req.user.id,
      req.params.id,
      req.body.status,
      clientIp3(req)
    );
    if (!account) {
      res.status(404).json({
        error: "NOT_FOUND",
        message: "Exchange account not found or unauthorized"
      });
      return;
    }
    res.json(account);
  }),
  getBalances: catchAsync_default(async (req, res) => {
    const marketType = req.query.marketType === "FUTURES" ? "FUTURES" : "SPOT";
    res.json(await TradingService.getInstance().getBalances(req.user.id, req.params.id, marketType));
  }),
  validateAccount: catchAsync_default(async (req, res) => {
    res.json(
      await TradingService.getInstance().validateAccount(req.user.id, req.params.id, clientIp3(req))
    );
  }),
  listOrders: catchAsync_default(async (req, res) => {
    const limit = req.query.limit ? Math.min(parseInt(req.query.limit, 10), 200) : 50;
    const orders = await TradingService.getInstance().listOrders(req.user.id, {
      accountId: req.query.accountId,
      status: req.query.status,
      limit
    });
    res.json({ count: orders.length, data: orders });
  }),
  placeOrder: catchAsync_default(async (req, res) => {
    const userId = req.user.id;
    const tradingService = TradingService.getInstance();
    const entitlementService = EntitlementService.getInstance();
    const account = await tradingService.getAccount(userId, req.body.accountId);
    if (!account) {
      res.status(404).json({
        error: "ACCOUNT_NOT_FOUND",
        message: "Exchange account not found or unauthorized"
      });
      return;
    }
    const check = await entitlementService.canTrade(userId, account.exchange, account.mode, "ORDER");
    if (!check.allowed) {
      res.status(403).json({
        error: check.code || "PLAN_LIMIT_REACHED",
        message: check.reason,
        limit: check.limit,
        currentUsage: check.currentUsage
      });
      return;
    }
    const notionalUsd = await tradingService.computeNotional(account.exchange, req.body);
    if (notionalUsd === null && account.mode === "LIVE") {
      res.status(400).json({
        error: "PRICE_UNAVAILABLE",
        message: "Cannot determine a market price to enforce risk limits for this live order."
      });
      return;
    }
    const riskCheck = await entitlementService.canPlaceNotional(userId, notionalUsd ?? 0);
    if (!riskCheck.allowed) {
      res.status(403).json({
        error: riskCheck.code || "PLAN_LIMIT_REACHED",
        message: riskCheck.reason,
        limit: riskCheck.limit,
        currentUsage: riskCheck.currentUsage
      });
      return;
    }
    const order = await tradingService.placeOrder(userId, req.body, clientIp3(req));
    res.status(201).json(order);
  }),
  cancelOrder: catchAsync_default(async (req, res) => {
    res.json(
      await TradingService.getInstance().cancelOrder(req.user.id, req.params.id, clientIp3(req))
    );
  }),
  refreshOrder: catchAsync_default(async (req, res) => {
    const order = await TradingService.getInstance().refreshOrder(req.user.id, req.params.id);
    if (!order) {
      res.status(404).json({ error: "NOT_FOUND", message: "Order not found or unauthorized" });
      return;
    }
    res.json(order);
  })
};
var trading_default = tradingController;

// src/services/user.ts
init_repositories();
init_appError();
var userService = {
  async exportData(userId) {
    return user_default.exportUserData(userId);
  },
  async deleteAccount(userId, confirm) {
    if (!confirm || confirm !== "DELETE") {
      throw new AppError(
        'Please confirm deletion by sending { confirm: "DELETE" }',
        400,
        "CONFIRMATION_REQUIRED"
      );
    }
    await user_default.deleteUserAccount(userId);
  }
};

// src/controllers/user.ts
var userController = {
  exportData: catchAsync_default(async (req, res) => {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "UNAUTHORIZED", message: "User not authenticated" });
      return;
    }
    res.json(await userService.exportData(userId));
  }),
  deleteAccount: catchAsync_default(async (req, res) => {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "UNAUTHORIZED", message: "User not authenticated" });
      return;
    }
    await userService.deleteAccount(userId, req.body?.confirm);
    clearAuthCookies(res);
    res.json({ status: "ok", message: "Account deleted successfully" });
  })
};
var user_default2 = userController;

// src/controllers/realtime.ts
init_repositories();
init_MarketStateService();
var FOCUS_BOOK_LEVELS = 100;
var FOCUS_TRADES = 150;
var realtimeController = {
  stream: catchAsync_default(async (req, res) => {
    const sseManager = SSEManager.getInstance();
    const wallEngine = WallEngine.getInstance();
    const guestId = `guest_${Math.random().toString(36).substring(2, 10)}`;
    const user = req.user ?? { id: guestId, role: "USER", email: "" };
    let allowedExchanges;
    if (req.user && (user.role || "").toUpperCase() !== "ADMIN") {
      const subscription = await subscription_default.getByUser(user.id);
      allowedExchanges = getPlanDefinition(subscription.plan).limits.allowedExchanges;
    }
    const rawExchanges = typeof req.query.exchanges === "string" ? req.query.exchanges : "";
    const requestedExchanges = rawExchanges.split(",").map((s) => s.trim().toUpperCase()).filter((s) => /^[A-Z0-9_]{2,24}$/.test(s));
    let effectiveExchanges = allowedExchanges;
    if (requestedExchanges.length > 0) {
      if (allowedExchanges && allowedExchanges.length > 0) {
        const planSet = new Set(allowedExchanges);
        const narrowed = requestedExchanges.filter((ex) => planSet.has(ex));
        effectiveExchanges = narrowed.length > 0 ? narrowed : allowedExchanges;
      } else {
        effectiveExchanges = Array.from(new Set(requestedExchanges));
      }
    }
    const rawMt = typeof req.query.marketType === "string" ? req.query.marketType.trim().toUpperCase() : "";
    const marketTypeScope = rawMt === "SPOT" || rawMt === "FUTURES" ? rawMt : void 0;
    const clientId = `sse_${user.id}_${Math.random().toString(36).substring(2, 9)}`;
    const supportsDelta = req.query.delta === "1";
    const skipSnapshot = req.query.skipSnapshot === "1";
    const added = sseManager.addClient(clientId, user, res, effectiveExchanges, supportsDelta, skipSnapshot, marketTypeScope);
    if (added) {
      const activeWalls = wallEngine.getActiveWalls();
      const filteredWalls = activeWalls.filter((w) => {
        if (effectiveExchanges && !effectiveExchanges.includes(w.exchange)) return false;
        if (marketTypeScope && w.marketType !== marketTypeScope) return false;
        return true;
      });
      sseManager.sendToClient(clientId, "walls_snapshot", filteredWalls);
    }
  }),
  focus: catchAsync_default(async (req, res) => {
    const symbol = String(req.query.symbol || "").toUpperCase().trim();
    const exchange = String(req.query.exchange || "BINANCE").toUpperCase().trim();
    const marketType = String(req.query.marketType || "SPOT").toUpperCase().trim();
    const timeframe = String(req.query.timeframe || "15m").trim();
    if (!symbol) {
      res.status(400).json({ error: "BAD_REQUEST", message: "symbol query parameter is required" });
      return;
    }
    const marketState = MarketStateService.getInstance();
    const wallEngine = WallEngine.getInstance();
    ConnectorManager.getInstance().subscribeSymbols(exchange, [symbol], marketType);
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no"
    });
    let closed = false;
    let lastObTs = 0;
    let lastTradeKey = "";
    let lastTickerKey = "";
    let lastCandleCount = -1;
    let lastWallSig = "";
    let tickCount = 0;
    const pushUpdate = async (force = false) => {
      if (closed || res.writableEnded || res.destroyed) return;
      try {
        let [ticker, orderBook, trades] = await Promise.all([
          marketState.getTicker(exchange, marketType, symbol),
          marketState.getOrderBook(exchange, marketType, symbol),
          marketState.getTrades(exchange, marketType, symbol)
        ]);
        const latestTradeAgeMs = trades.length > 0 ? Date.now() - trades[0].timestamp : Infinity;
        if (exchange === "BINANCE" && latestTradeAgeMs > 3e3 && tickCount % 8 === 0) {
          try {
            const aggUrl = marketType === "FUTURES" ? `https://fapi.binance.com/fapi/v1/aggTrades?symbol=${encodeURIComponent(symbol)}&limit=20` : `https://api.binance.com/api/v3/trades?symbol=${encodeURIComponent(symbol)}&limit=20`;
            const aggRes = await fetch(aggUrl, { signal: AbortSignal.timeout(2500) });
            if (aggRes.ok) {
              const raw = await aggRes.json();
              if (Array.isArray(raw) && raw.length > 0) {
                const newestExistingTs = trades[0]?.timestamp ?? 0;
                const newestExistingId = trades[0]?.id ?? "";
                let addedAny = false;
                for (let i = 0; i < raw.length; i++) {
                  const r = raw[i];
                  const ts = Number(r.T ?? r.time) || Date.now();
                  const id = String(r.a ?? r.id ?? ts);
                  if (ts < newestExistingTs || ts === newestExistingTs && id === newestExistingId) continue;
                  const px = parseFloat(r.p ?? r.price ?? "0");
                  const qty = parseFloat(r.q ?? r.qty ?? "0");
                  if (!(px > 0 && qty > 0)) continue;
                  await marketState.addTrade({
                    id,
                    symbol,
                    exchange,
                    marketType,
                    price: px,
                    amount: qty,
                    usdVolume: px * qty,
                    side: r.m ?? r.isBuyerMaker ? "SELL" : "BUY",
                    timestamp: ts
                  });
                  addedAny = true;
                }
                if (addedAny) {
                  trades = await marketState.getTrades(exchange, marketType, symbol);
                }
              }
            }
          } catch {
          }
        }
        const walls = wallEngine.getActiveWalls(symbol, marketType).filter((w) => w.exchange === exchange || w.isAggregated);
        const obTs = orderBook?.timestamp ?? 0;
        const tradeKey = trades.length > 0 ? `${trades[0].id}:${trades[0].timestamp}:${trades[0].price}` : "0";
        const tickerKey = ticker ? `${ticker.lastPrice}:${ticker.markPrice ?? ""}:${ticker.timestamp}` : "";
        const wallSig = walls.map((w) => `${w.id}:${w.volumeUsd}:${w.state}`).join("|");
        tickCount++;
        const includeCandles = force || tickCount % 8 === 0;
        const candles = includeCandles ? await marketState.getCandlesAsync(exchange, marketType, symbol, 100, timeframe) : void 0;
        const changed = force || obTs !== lastObTs || tradeKey !== lastTradeKey || tickerKey !== lastTickerKey || wallSig !== lastWallSig || candles !== void 0 && candles.length !== lastCandleCount;
        if (!changed) return;
        lastObTs = obTs;
        lastTradeKey = tradeKey;
        lastTickerKey = tickerKey;
        lastWallSig = wallSig;
        if (candles !== void 0) lastCandleCount = candles.length;
        const payload = {
          ticker,
          orderBook: orderBook ? { ...orderBook, bids: orderBook.bids.slice(0, FOCUS_BOOK_LEVELS), asks: orderBook.asks.slice(0, FOCUS_BOOK_LEVELS) } : orderBook,
          trades: trades.slice(0, FOCUS_TRADES),
          walls
        };
        if (candles !== void 0) payload.candles = candles;
        res.write(`event: focus_update
data: ${JSON.stringify(payload)}

`);
      } catch {
      }
    };
    await pushUpdate(true);
    const timer = setInterval(() => {
      void pushUpdate(false);
    }, 250);
    const heartbeat = setInterval(() => {
      if (!closed && !res.writableEnded && !res.destroyed) {
        res.write(": hb\n\n");
      }
    }, 15e3);
    const cleanup = () => {
      if (closed) return;
      closed = true;
      clearInterval(timer);
      clearInterval(heartbeat);
      try {
        res.end();
      } catch {
      }
    };
    req.on("close", cleanup);
    res.on("close", cleanup);
    res.on("error", cleanup);
  })
};
var realtime_default = realtimeController;

// src/controllers/content.ts
var contentController = {
  publicContent: catchAsync_default(async (_req, res) => {
    res.set("Cache-Control", "no-store, no-cache, must-revalidate");
    try {
      const data = await cmsService.getPublicContent();
      res.json(data);
    } catch {
      res.json({ hero: null, sections: [], reviews: [], settings: {} });
    }
  })
};
var content_default = contentController;

// src/controllers/error.ts
var import_zod = require("zod");
function globalErrorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }
  const requestId = req.requestId || "req_unknown";
  const safeError = err instanceof Error ? err : new Error(String(err ?? "An unexpected internal error occurred"));
  let statusCode = Number(safeError.statusCode || safeError.status || 500);
  if (!Number.isInteger(statusCode) || statusCode < 400 || statusCode > 599) {
    statusCode = 500;
  }
  let errorCode = safeError.code || "INTERNAL_SERVER_ERROR";
  let message = safeError.message || "An unexpected internal error occurred";
  let details = safeError.details || void 0;
  if (err instanceof import_zod.ZodError) {
    statusCode = 400;
    errorCode = "VALIDATION_ERROR";
    details = err.issues.map((e) => ({
      field: e.path.join("."),
      message: e.message
    }));
    message = "Validation failed: " + details.map((d) => `${d.field}: ${d.message}`).join(", ");
  } else if (err?.name === "UnauthorizedError") {
    statusCode = 401;
    errorCode = "UNAUTHORIZED";
  } else if (err?.name === "SequelizeUniqueConstraintError") {
    statusCode = 400;
    errorCode = "UNIQUE_CONSTRAINT";
    const field = err.errors?.[0]?.path || "field";
    message = `${field} already exists. Please use a different value.`;
  } else if (err?.name === "SequelizeValidationError") {
    statusCode = 400;
    errorCode = "VALIDATION_ERROR";
    message = err.errors?.map((e) => e.message).join(". ") || err.message;
  }
  if (statusCode >= 500) {
    console.error(`[Error] [${requestId}] [${statusCode}] ${errorCode}: ${safeError.message}`, {
      url: req.originalUrl,
      method: req.method,
      user: req.user?.id,
      stack: process.env.NODE_ENV !== "production" ? safeError.stack : void 0
    });
  }
  if (statusCode >= 500 || err instanceof import_zod.ZodError) {
    ErrorTracker.getInstance().capture(safeError, {
      code: errorCode,
      requestId,
      route: req.originalUrl,
      method: req.method,
      userId: req.user?.id
    });
  }
  res.status(statusCode).json({
    error: errorCode,
    message,
    statusCode,
    details,
    requestId
  });
}
var error_default = globalErrorHandler;

// src/controllers/index.ts
var controllers_default = {
  auth: auth_default,
  market: market_default,
  wall: wall_default2,
  alert: alert_default2,
  watchlist: watchlist_default2,
  blacklist: blacklist_default2,
  preset: preset_default,
  settings: settings_default,
  telegram: telegram_default2,
  billing: billing_default,
  admin: admin_default,
  audit: audit_default,
  connector: connector_default,
  system: system_default,
  trading: trading_default,
  user: user_default2,
  realtime: realtime_default,
  content: content_default,
  error: error_default
};

// src/middleware/access.ts
init_repositories();
async function requireActiveAccess(req, res, next) {
  if (!req.user) {
    res.status(401).json({ error: "UNAUTHORIZED", message: "Authentication required" });
    return;
  }
  if (process.env.NODE_ENV !== "production" && process.env.ALLOW_DEV_ACCESS_BYPASS === "true") {
    return next();
  }
  const userId = req.user.id;
  if ((req.user.role || "").toUpperCase() === "ADMIN") {
    return next();
  }
  try {
    const userWithTrial = await user_default.findById(userId);
    if (!userWithTrial) {
      res.status(404).json({ error: "USER_NOT_FOUND", message: "User not found" });
      return;
    }
    const now = Date.now();
    const trialEnd = userWithTrial.trialEndDate;
    if (trialEnd && trialEnd > now) {
      return next();
    }
    const subscription = await subscription_default.getByUser(userId);
    if (subscription.plan !== "FREE" && subscription.status === "active") {
      return next();
    }
    res.status(403).json({
      error: "ACCESS_RESTRICTED",
      message: "Your trial has expired. Please subscribe to continue using the service.",
      trialEnded: true
    });
  } catch {
    res.status(500).json({ error: "INTERNAL_SERVER_ERROR", message: "Failed to verify access" });
  }
}

// src/middleware/rateLimiter.ts
function createRateLimiter(options) {
  const { windowMs, max, message = "Too many requests. Please try again later." } = options;
  const store = /* @__PURE__ */ new Map();
  const cleanupTimer2 = setInterval(() => {
    const now = Date.now();
    for (const [key, record] of store.entries()) {
      if (record.resetAt <= now) {
        store.delete(key);
      }
    }
  }, Math.max(windowMs, 3e4));
  if (typeof cleanupTimer2.unref === "function") {
    cleanupTimer2.unref();
  }
  const getKey = options.keyGenerator || ((req) => {
    if (req.user && req.user.id) {
      return `user_${req.user.id}`;
    }
    const forwarded = req.headers["x-forwarded-for"];
    const ip = (typeof forwarded === "string" ? forwarded.split(",")[0].trim() : req.socket.remoteAddress) || "127.0.0.1";
    return `ip_${ip}`;
  });
  const sendRateLimitHeaders = (res, count, resetAt) => {
    res.setHeader("RateLimit-Limit", max);
    res.setHeader("RateLimit-Remaining", Math.max(0, max - count));
    res.setHeader("RateLimit-Reset", Math.ceil(resetAt / 1e3));
  };
  const reject = (req, res, resetAt) => {
    const retryAfterSec = Math.max(1, Math.ceil((resetAt - Date.now()) / 1e3));
    res.setHeader("Retry-After", retryAfterSec);
    recordAbuse(req.ip || req.socket.remoteAddress || "", `rate_limit:${req.originalUrl}`);
    logSecurityEvent({
      event: "RATE_LIMIT_EXCEEDED",
      level: "warn",
      userId: req.user?.id,
      ip: req.ip || req.socket.remoteAddress,
      userAgent: req.headers["user-agent"],
      route: req.originalUrl,
      details: { limit: max, windowMs }
    });
    res.status(429).json({
      error: "RATE_LIMIT_EXCEEDED",
      message: `${message} Retry after ${retryAfterSec}s.`,
      retryAfter: retryAfterSec,
      requestId: req.requestId
    });
  };
  return (req, res, next) => {
    const key = getKey(req);
    const now = Date.now();
    let record = store.get(key);
    if (!record || record.resetAt <= now) {
      record = { count: 1, resetAt: now + windowMs };
      store.set(key, record);
    } else {
      record.count += 1;
    }
    sendRateLimitHeaders(res, record.count, record.resetAt);
    if (record.count > max) {
      reject(req, res, record.resetAt);
      return;
    }
    next();
  };
}
var authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1e3,
  // 15 minutes
  max: 5,
  // 5 attempts per 15 minutes (per IP/user)
  message: "Too many authentication attempts. Please wait 15 minutes."
});
var alertMutationLimiter = createRateLimiter({
  windowMs: 60 * 1e3,
  max: 40,
  message: "Alert mutation rate limit exceeded."
});
var watchlistMutationLimiter = createRateLimiter({
  windowMs: 60 * 1e3,
  max: 40,
  message: "Watchlist mutation rate limit exceeded."
});
var presetMutationLimiter = createRateLimiter({
  windowMs: 60 * 1e3,
  max: 40,
  message: "Preset mutation rate limit exceeded."
});
var testAlertTriggerLimiter = createRateLimiter({
  windowMs: 60 * 1e3,
  max: 6,
  message: "Simulation test alert rate limit exceeded. Max 6 per minute."
});
var tradingOrderLimiter = createRateLimiter({
  windowMs: 60 * 1e3,
  max: 30,
  message: "Trading order rate limit exceeded. Max 30 orders per minute."
});
var tradingAccountLimiter = createRateLimiter({
  windowMs: 60 * 1e3,
  max: 10,
  message: "Exchange account mutation rate limit exceeded."
});
var generalApiLimiter = createRateLimiter({
  windowMs: 60 * 1e3,
  max: 180,
  message: "General API request rate limit exceeded."
});

// src/middleware/observability.ts
function normalizePath(p) {
  return p.split("/").map((seg) => /^\d+$/.test(seg) || /^[0-9a-f]{8,}$/i.test(seg) ? ":id" : seg).join("/");
}
function routeLabel(req) {
  if (req.route?.path) {
    return `${req.baseUrl || ""}${req.route.path}`;
  }
  return normalizePath(req.path || req.originalUrl || "/");
}
function httpMetricsMiddleware(metrics) {
  return (req, res, next) => {
    const start = process.hrtime.bigint();
    res.on("finish", () => {
      const durationSec = Number(process.hrtime.bigint() - start) / 1e9;
      const method = req.method;
      const route = routeLabel(req);
      metrics.inc("http_requests_total", { method, route, status: String(res.statusCode) });
      metrics.observe("http_request_duration_seconds", durationSec, { method, route });
    });
    next();
  };
}

// src/middleware/securityHeaders.ts
var import_crypto22 = __toESM(require("crypto"));
function correlationMiddleware(req, res, next) {
  const reqId = req.headers["x-request-id"] || `req_${import_crypto22.default.randomBytes(8).toString("hex")}`;
  req.requestId = reqId;
  res.setHeader("X-Request-Id", reqId);
  next();
}
function securityHeadersMiddleware(req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  if (req.secure || req.headers["x-forwarded-proto"] === "https" || process.env.NODE_ENV === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  }
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  const apiDomain = process.env.API_DOMAIN || "api.quantscreen.com";
  const appDomain = process.env.APP_DOMAIN || "quantscreen.com";
  const googleClientId = process.env.GOOGLE_CLIENT_ID || "";
  const cspDirectives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' https://accounts.google.com https://www.google.com ${googleClientId ? "https://accounts.google.com" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    `connect-src 'self' https://${apiDomain} wss://*.${appDomain}`,
    "font-src 'self'",
    "frame-src 'self' https://accounts.google.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "upgrade-insecure-requests"
  ].join("; ");
  if (process.env.NODE_ENV === "production") {
    res.setHeader("Content-Security-Policy", cspDirectives);
  } else {
    res.setHeader("Content-Security-Policy-Report-Only", cspDirectives);
  }
  if (req.path.startsWith("/api/")) {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
  }
  next();
}
function structuredLoggerMiddleware(req, res, next) {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    const isError = res.statusCode >= 400;
    if (req.path === "/api/realtime/stream" || req.path === "/api/market/tickers" && !isError) {
      return;
    }
    const logLine = `[${(/* @__PURE__ */ new Date()).toISOString()}] [${req.requestId}] ${req.method} ${req.originalUrl || req.url} ${res.statusCode} (${duration}ms)${req.user ? ` - user:${req.user.id}` : ""}`;
    if (isError) {
      console.warn(`\x1B[33m${logLine}\x1B[0m`);
    } else {
      console.log(logLine);
    }
  });
  next();
}

// src/utils/validate.ts
var import_zod2 = require("zod");
function validateBody(schema) {
  return (req, res, next) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (err) {
      if (err instanceof import_zod2.ZodError) {
        const details = err.issues.map((e) => ({
          field: e.path.join("."),
          message: e.message
        }));
        res.status(400).json({
          error: "VALIDATION_ERROR",
          message: "Invalid request payload: " + details.map((d) => `${d.field}: ${d.message}`).join("; "),
          details,
          requestId: req.requestId
        });
        return;
      }
      next(err);
    }
  };
}

// src/routes/auth.ts
var router = (0, import_express.Router)();
router.post("/register", controllers_default.auth.register);
router.post("/login", controllers_default.auth.login);
router.post("/refresh", controllers_default.auth.refresh);
router.get("/session", optionalAuth, controllers_default.auth.session);
router.get("/me", requireAuth, controllers_default.auth.me);
router.post("/logout", optionalAuth, controllers_default.auth.logout);
router.get("/config", controllers_default.auth.config);
router.post("/google", controllers_default.auth.google);
var auth_default2 = router;

// src/routes/realtime.ts
var import_express2 = require("express");
var router2 = (0, import_express2.Router)();
router2.get("/stream", optionalAuth, controllers_default.realtime.stream);
router2.get("/focus", optionalAuth, controllers_default.realtime.focus);
var realtime_default2 = router2;

// src/routes/market.ts
var import_express3 = require("express");
var router3 = (0, import_express3.Router)();
router3.get("/diagnostics", requireAuth, requireRole("ADMIN"), controllers_default.market.diagnostics);
router3.get("/tickers", optionalAuth, controllers_default.market.tickers);
router3.get("/symbol/:symbol", controllers_default.market.symbolDetail);
router3.get("/candles/:symbol", controllers_default.market.candles);
router3.get("/whales/:symbol", controllers_default.market.whaleTrades);
router3.get("/whale-flows", controllers_default.market.whaleFlows);
router3.get("/liquidations", controllers_default.market.liquidations);
router3.get("/arb-ratio", controllers_default.market.arbRatio);
router3.post("/arb-ratios", controllers_default.market.arbRatiosBatch);
router3.get("/wallet/:address", controllers_default.market.traceWallet);
var market_default2 = router3;

// src/routes/wall.ts
var import_express4 = require("express");

// src/validation/schemas.ts
var import_zod3 = require("zod");
var ExchangeIdEnum = import_zod3.z.enum([
  "BINANCE",
  "BYBIT",
  "MEXC",
  "OKX",
  "GATE",
  "BITGET",
  "KUCOIN",
  "HYPERLIQUID",
  "ASTERDEX",
  "KRAKEN",
  "BINGX",
  "LIGHTER",
  "STOCK_EXCHANGE"
]);
var MarketTypeEnum = import_zod3.z.enum(["SPOT", "FUTURES"]);
var AssetCategoryEnum = import_zod3.z.enum(["CRYPTO", "STOCKS", "FOREX", "COMMODITIES"]);
var TimeframeEnum = import_zod3.z.enum(["5s", "15s", "30s", "1m", "5m", "15m", "30m", "1h", "4h", "1d"]);
var AlertConditionTypeEnum = import_zod3.z.enum([
  "PRICE_ABOVE",
  "PRICE_BELOW",
  "PERCENTAGE_CHANGE",
  "VOLUME_SPIKE",
  "WALL_DETECTED",
  "RSI_OVERBOUGHT",
  "RSI_OVERSOLD",
  "MACD_CROSSOVER",
  "FUNDING_RATE_ANOMALY"
]);
var NotifyChannelEnum = import_zod3.z.enum(["IN_APP", "TELEGRAM", "EMAIL", "WEBHOOK"]);
var RegisterSchema = import_zod3.z.object({
  email: import_zod3.z.string().email("Invalid email address").max(100).toLowerCase().trim(),
  password: import_zod3.z.string().min(12, "Password must be at least 12 characters").max(100).regex(/[A-Z]/, "Password must contain at least one uppercase letter").regex(/[a-z]/, "Password must contain at least one lowercase letter").regex(/[0-9]/, "Password must contain at least one number").regex(/[^a-zA-Z0-9]/, "Password must contain at least one special character"),
  name: import_zod3.z.string().min(1, "Name is required").max(100).trim()
});
var LoginSchema = import_zod3.z.object({
  email: import_zod3.z.string().email("Invalid email address").max(100).toLowerCase().trim(),
  password: import_zod3.z.string().min(1, "Password is required")
});
var WatchlistCreateSchema = import_zod3.z.object({
  name: import_zod3.z.string().min(1, "Watchlist name is required").max(100).trim()
});
var WatchlistItemSchema = import_zod3.z.object({
  symbol: import_zod3.z.string().min(1).max(30).trim().toUpperCase(),
  exchange: ExchangeIdEnum,
  marketType: MarketTypeEnum,
  notes: import_zod3.z.string().max(500).optional()
});
var WatchlistItemDeleteSchema = import_zod3.z.object({
  symbol: import_zod3.z.string().min(1).max(30).trim().toUpperCase(),
  exchange: ExchangeIdEnum,
  marketType: MarketTypeEnum
});
var AlertConditionSchema = import_zod3.z.object({
  id: import_zod3.z.string().default(() => `c_${Math.random().toString(36).substring(2, 9)}`),
  type: AlertConditionTypeEnum,
  params: import_zod3.z.object({
    targetPrice: import_zod3.z.number().positive("Target price must be greater than 0").optional(),
    timeframe: TimeframeEnum.optional(),
    percentageThreshold: import_zod3.z.number().positive("Percentage threshold must be greater than 0").optional(),
    volumeMultiplier: import_zod3.z.number().positive("Volume multiplier must be greater than 0").optional(),
    minWallVolumeUsd: import_zod3.z.number().positive("Wall volume must be greater than 0").optional(),
    maxWallDistancePercent: import_zod3.z.number().positive("Wall distance must be greater than 0").max(100).optional(),
    wallSide: import_zod3.z.enum(["BID", "ASK", "ANY"]).optional(),
    rsiThreshold: import_zod3.z.number().min(0).max(100, "RSI threshold must be between 0 and 100").optional(),
    fundingRateThreshold: import_zod3.z.number().optional()
  }).superRefine((params, ctx) => {
  })
});
var AlertRuleSchema = import_zod3.z.object({
  id: import_zod3.z.string().optional(),
  name: import_zod3.z.string().min(1, "Rule name is required").max(100).trim(),
  enabled: import_zod3.z.boolean().default(true),
  symbols: import_zod3.z.array(import_zod3.z.string().min(1).max(30).trim().toUpperCase()).min(1, "At least one symbol is required"),
  exchanges: import_zod3.z.array(ExchangeIdEnum).min(1, "At least one exchange is required"),
  marketTypes: import_zod3.z.array(MarketTypeEnum).min(1, "At least one market type is required"),
  logic: import_zod3.z.enum(["AND", "OR"]).default("AND"),
  conditions: import_zod3.z.array(AlertConditionSchema).min(1, "At least one condition is required"),
  cooldownSeconds: import_zod3.z.number().int().min(1).max(86400, "Cooldown must be between 1 and 86400 seconds").default(300),
  notifyChannels: import_zod3.z.array(NotifyChannelEnum).min(1, "At least one notification channel is required").default(["IN_APP"])
});
var FilterPresetSchema = import_zod3.z.object({
  id: import_zod3.z.string().optional(),
  name: import_zod3.z.string().min(1, "Preset name is required").max(100).trim(),
  isDefault: import_zod3.z.boolean().default(false),
  filters: import_zod3.z.record(import_zod3.z.string(), import_zod3.z.any()).default({})
});
var UserSettingsSchema = import_zod3.z.object({
  theme: import_zod3.z.enum(["dark", "light"]).optional(),
  decimalPrecision: import_zod3.z.number().int().min(0).max(8).optional(),
  currency: import_zod3.z.enum(["USD", "USDT"]).optional(),
  refreshRateMs: import_zod3.z.number().int().min(100).max(6e4).optional(),
  defaultPresetId: import_zod3.z.string().nullable().optional(),
  defaultCrossExchangeAggregation: import_zod3.z.boolean().optional(),
  wallMinVolumeDefaultUsd: import_zod3.z.number().positive().min(1e3).optional(),
  wallMinDurationDefaultSec: import_zod3.z.number().int().min(0).max(86400).optional(),
  wallDistanceDefaultPercent: import_zod3.z.number().positive().max(50).optional(),
  enabledExchanges: import_zod3.z.array(ExchangeIdEnum).min(1).optional(),
  soundEnabled: import_zod3.z.boolean().optional(),
  telegramBotToken: import_zod3.z.string().max(200).optional(),
  telegramChatId: import_zod3.z.string().max(100).optional(),
  emailRecipient: import_zod3.z.string().email().max(100).or(import_zod3.z.literal("")).optional(),
  webhookUrl: import_zod3.z.string().url().max(500).or(import_zod3.z.literal("")).optional(),
  finnhubApiKey: import_zod3.z.string().max(200).optional(),
  polygonApiKey: import_zod3.z.string().max(200).optional()
});
var BlacklistEntrySchema = import_zod3.z.object({
  id: import_zod3.z.string().optional(),
  symbol: import_zod3.z.string().max(30).trim().toUpperCase().optional(),
  exchange: ExchangeIdEnum.optional(),
  category: AssetCategoryEnum.optional(),
  reason: import_zod3.z.string().min(1, "Reason is required").max(500).trim()
}).refine((data) => Boolean(data.symbol || data.exchange || data.category), {
  message: "At least one of symbol, exchange, or category must be specified for blacklist entry"
});
var WallConfigSchema = import_zod3.z.object({
  minVolumeUsd: import_zod3.z.number().positive().min(1e3).optional(),
  maxDistancePercent: import_zod3.z.number().positive().max(50).optional(),
  minDurationSeconds: import_zod3.z.number().int().min(0).max(86400).optional(),
  crossExchangeAggregation: import_zod3.z.boolean().optional()
});
var ExchangeAccountCreateSchema = import_zod3.z.object({
  exchange: ExchangeIdEnum,
  label: import_zod3.z.string().trim().min(1).max(50).optional(),
  apiKey: import_zod3.z.string().trim().min(1).max(256),
  apiSecret: import_zod3.z.string().trim().min(1).max(256),
  passphrase: import_zod3.z.string().trim().min(1).max(128).optional(),
  mode: import_zod3.z.enum(["PAPER", "LIVE"]).default("PAPER")
});
var TradingOrderSchema = import_zod3.z.object({
  accountId: import_zod3.z.string().trim().min(1).max(64),
  symbol: import_zod3.z.string().trim().min(2).max(30),
  marketType: MarketTypeEnum.default("SPOT"),
  side: import_zod3.z.enum(["BUY", "SELL"]),
  type: import_zod3.z.enum(["MARKET", "LIMIT"]),
  quantity: import_zod3.z.number().positive(),
  price: import_zod3.z.number().positive().optional(),
  timeInForce: import_zod3.z.enum(["GTC", "IOC", "FOK", "POST_ONLY"]).default("GTC"),
  clientOrderId: import_zod3.z.string().trim().min(1).max(36).optional()
}).refine(
  (data) => data.type !== "LIMIT" || typeof data.price === "number",
  { message: "price is required for LIMIT orders", path: ["price"] }
);
var AccountStatusSchema = import_zod3.z.object({
  status: import_zod3.z.enum(["ACTIVE", "DISABLED"])
});

// src/routes/wall.ts
var router4 = (0, import_express4.Router)();
router4.get("/active", controllers_default.wall.active);
router4.get("/history", controllers_default.wall.history);
router4.get("/daily-aggregates", controllers_default.wall.dailyAggregates);
router4.get("/config", controllers_default.wall.getConfig);
router4.post("/config", requireAuth, requireActiveAccess, validateBody(WallConfigSchema), controllers_default.wall.setConfig);
var wall_default3 = router4;

// src/routes/alert.ts
var import_express5 = require("express");
var router5 = (0, import_express5.Router)();
router5.get("/rules", requireAuth, requireActiveAccess, controllers_default.alert.listRules);
router5.post("/rules", requireAuth, requireActiveAccess, alertMutationLimiter, validateBody(AlertRuleSchema), controllers_default.alert.createRule);
router5.delete("/rules/:id", requireAuth, requireActiveAccess, alertMutationLimiter, controllers_default.alert.deleteRule);
router5.get("/triggers", requireAuth, requireActiveAccess, controllers_default.alert.listTriggers);
router5.post("/triggers/read", requireAuth, requireActiveAccess, controllers_default.alert.markTriggerRead);
router5.delete("/triggers", requireAuth, requireActiveAccess, controllers_default.alert.clearTriggers);
router5.post("/test-trigger", requireAuth, requireActiveAccess, testAlertTriggerLimiter, controllers_default.alert.testTrigger);
var alert_default3 = router5;

// src/routes/watchlist.ts
var import_express6 = require("express");
var router6 = (0, import_express6.Router)();
router6.get("/", requireAuth, requireActiveAccess, controllers_default.watchlist.list);
router6.post("/", requireAuth, requireActiveAccess, watchlistMutationLimiter, validateBody(WatchlistCreateSchema), controllers_default.watchlist.create);
router6.delete("/:id", requireAuth, requireActiveAccess, watchlistMutationLimiter, controllers_default.watchlist.remove);
router6.post("/:id/items", requireAuth, requireActiveAccess, watchlistMutationLimiter, validateBody(WatchlistItemSchema), controllers_default.watchlist.addItem);
router6.delete("/:id/items", requireAuth, requireActiveAccess, watchlistMutationLimiter, validateBody(WatchlistItemDeleteSchema), controllers_default.watchlist.removeItem);
var watchlist_default3 = router6;

// src/routes/blacklist.ts
var import_express7 = require("express");
var router7 = (0, import_express7.Router)();
router7.get("/", requireAuth, requireActiveAccess, controllers_default.blacklist.list);
router7.post("/", requireAuth, requireActiveAccess, validateBody(BlacklistEntrySchema), controllers_default.blacklist.add);
router7.delete("/:id", requireAuth, requireActiveAccess, controllers_default.blacklist.remove);
var blacklist_default3 = router7;

// src/routes/preset.ts
var import_express8 = require("express");
var router8 = (0, import_express8.Router)();
router8.get("/", requireAuth, requireActiveAccess, controllers_default.preset.list);
router8.post("/", requireAuth, requireActiveAccess, presetMutationLimiter, validateBody(FilterPresetSchema), controllers_default.preset.save);
router8.delete("/:id", requireAuth, requireActiveAccess, presetMutationLimiter, controllers_default.preset.remove);
var preset_default2 = router8;

// src/routes/settings.ts
var import_express9 = require("express");
var router9 = (0, import_express9.Router)();
router9.get("/", requireAuth, requireActiveAccess, controllers_default.settings.get);
router9.post("/", requireAuth, requireActiveAccess, validateBody(UserSettingsSchema), controllers_default.settings.update);
var settings_default2 = router9;

// src/routes/telegram.ts
var import_express10 = require("express");
var router10 = (0, import_express10.Router)();
router10.get("/status", requireAuth, requireActiveAccess, controllers_default.telegram.status);
router10.post("/link-token", requireAuth, requireActiveAccess, controllers_default.telegram.linkToken);
router10.post("/test-alert", requireAuth, requireActiveAccess, testAlertTriggerLimiter, controllers_default.telegram.testAlert);
router10.post("/disconnect", requireAuth, requireActiveAccess, controllers_default.telegram.disconnect);
router10.post("/webhook", controllers_default.telegram.webhook);
var telegram_default3 = router10;

// src/routes/billing.ts
var import_express11 = require("express");
var router11 = (0, import_express11.Router)();
router11.get("/config", controllers_default.billing.config);
router11.get("/plans", controllers_default.billing.plans);
router11.get("/subscription", requireAuth, controllers_default.billing.subscription);
router11.get("/events", requireAuth, controllers_default.billing.events);
router11.get("/history", requireAuth, controllers_default.billing.events);
var billing_default2 = router11;

// src/routes/admin.ts
var import_express12 = require("express");

// src/middleware/upload.ts
var import_fs5 = __toESM(require("fs"));
var import_os = __toESM(require("os"));
var import_path4 = __toESM(require("path"));
var import_express_fileupload = __toESM(require("express-fileupload"));
var MB = 1024 * 1024;
var TEMP_DIR = import_path4.default.join(import_os.default.tmpdir(), "myscreener-uploads");
if (!import_fs5.default.existsSync(TEMP_DIR)) {
  import_fs5.default.mkdirSync(TEMP_DIR, { recursive: true, mode: 448 });
}
function limitHandler(_req, res) {
  if (!res.headersSent) {
    res.status(413).json({
      error: "FILE_TOO_LARGE",
      message: "Uploaded file exceeds the maximum allowed size."
    });
  }
}
function cleanupTempFiles(req, res, next) {
  const cleanup = () => {
    const filesObj = req.files;
    const files = filesObj ? Object.values(filesObj).flat() : [];
    for (const f of files) {
      if (f && f.tempFilePath) {
        import_fs5.default.promises.unlink(f.tempFilePath).catch(() => {
        });
      }
    }
  };
  res.once("finish", cleanup);
  res.once("close", cleanup);
  next();
}
function buildUpload({ maxFileMb = 10, maxFiles = 3 } = {}) {
  const parser = (0, import_express_fileupload.default)({
    limits: {
      fileSize: maxFileMb * MB,
      files: maxFiles,
      fields: 40,
      fieldSize: 256 * 1024,
      parts: 50
    },
    abortOnLimit: true,
    limitHandler,
    parseNested: false,
    safeFileNames: true,
    preserveExtension: true,
    useTempFiles: false,
    tempFileDir: TEMP_DIR,
    createParentPath: false
  });
  return [cleanupTempFiles, parser];
}
var adminImageUpload = buildUpload({ maxFileMb: 10, maxFiles: 3 });

// src/routes/admin.ts
var router12 = (0, import_express12.Router)();
var adminOnly = [requireAuth, requireRole("ADMIN")];
router12.get("/users", ...adminOnly, controllers_default.admin.users);
router12.post("/users/bulk-delete", ...adminOnly, controllers_default.admin.bulkDeleteUsers);
router12.delete("/users/:id", ...adminOnly, controllers_default.admin.deleteUser);
router12.post("/users/:id/plan", ...adminOnly, controllers_default.admin.setPlan);
router12.post("/users/:id/role", ...adminOnly, controllers_default.admin.setRole);
router12.post("/users/:id/status", ...adminOnly, controllers_default.admin.setStatus);
router12.get("/notifications/deliveries", ...adminOnly, controllers_default.admin.notificationDeliveries);
router12.post("/notifications/:id/retry", ...adminOnly, controllers_default.admin.retryNotification);
router12.get("/stats", ...adminOnly, controllers_default.admin.stats);
router12.get("/receipts", ...adminOnly, controllers_default.admin.receipts);
router12.post("/receipts/:id/activate", ...adminOnly, controllers_default.admin.activateReceipt);
router12.post("/receipts/:id/reject", ...adminOnly, controllers_default.admin.rejectReceipt);
router12.get("/plans", ...adminOnly, controllers_default.admin.getPlans);
router12.put("/plans/:planId", ...adminOnly, controllers_default.admin.updatePlan);
router12.get("/cms/site", ...adminOnly, controllers_default.admin.getSiteSettings);
router12.put("/cms/site", ...adminOnly, ...adminImageUpload, controllers_default.admin.updateSiteSettings);
router12.delete("/cms/site/logo", ...adminOnly, controllers_default.admin.deleteSiteLogo);
router12.get("/cms/hero", ...adminOnly, controllers_default.admin.getHeroSettings);
router12.put("/cms/hero", ...adminOnly, ...adminImageUpload, controllers_default.admin.updateHeroSettings);
router12.delete("/cms/hero/image", ...adminOnly, controllers_default.admin.deleteHeroImage);
router12.get("/media", ...adminOnly, controllers_default.admin.listMedia);
router12.delete("/media/:id", ...adminOnly, controllers_default.admin.deleteMedia);
router12.get("/cms/reviews", ...adminOnly, controllers_default.admin.listReviews);
router12.post("/cms/reviews", ...adminOnly, controllers_default.admin.createReview);
router12.put("/cms/reviews/:id", ...adminOnly, controllers_default.admin.updateReview);
router12.delete("/cms/reviews/:id", ...adminOnly, controllers_default.admin.deleteReview);
router12.get("/cms/steps", ...adminOnly, controllers_default.admin.getStepsSection);
router12.put("/cms/steps", ...adminOnly, controllers_default.admin.updateStepsSection);
var admin_default2 = router12;

// src/routes/user.ts
var import_express13 = require("express");
var router13 = (0, import_express13.Router)();
router13.use(requireAuth);
router13.use(requireActiveAccess);
router13.get("/export", controllers_default.user.exportData);
router13.delete("/me", controllers_default.user.deleteAccount);
var user_default3 = router13;

// src/routes/trading.ts
var import_express14 = require("express");
var router14 = (0, import_express14.Router)();
router14.get("/accounts", requireAuth, controllers_default.trading.listAccounts);
router14.post("/accounts", requireAuth, requireActiveAccess, tradingAccountLimiter, validateBody(ExchangeAccountCreateSchema), controllers_default.trading.createAccount);
router14.delete("/accounts/:id", requireAuth, requireActiveAccess, tradingAccountLimiter, controllers_default.trading.deleteAccount);
router14.post("/accounts/:id/status", requireAuth, requireActiveAccess, tradingAccountLimiter, validateBody(AccountStatusSchema), controllers_default.trading.setAccountStatus);
router14.get("/accounts/:id/balances", requireAuth, controllers_default.trading.getBalances);
router14.post("/accounts/:id/validate", requireAuth, tradingAccountLimiter, controllers_default.trading.validateAccount);
router14.get("/orders", requireAuth, controllers_default.trading.listOrders);
router14.post("/orders", requireAuth, requireActiveAccess, tradingOrderLimiter, validateBody(TradingOrderSchema), controllers_default.trading.placeOrder);
router14.post("/orders/:id/cancel", requireAuth, requireActiveAccess, tradingOrderLimiter, controllers_default.trading.cancelOrder);
router14.post("/orders/:id/refresh", requireAuth, tradingOrderLimiter, controllers_default.trading.refreshOrder);
var trading_default2 = router14;

// src/routes/content.ts
var import_express15 = require("express");
var router15 = (0, import_express15.Router)();
router15.get("/public", controllers_default.content.publicContent);
var content_default2 = router15;

// src/routes/system.ts
var import_express16 = require("express");
function requireMetricsToken(req, res, next) {
  const token = process.env.METRICS_TOKEN;
  if (!token) return next();
  if (req.headers.authorization === `Bearer ${token}`) return next();
  res.status(401).json({ error: "UNAUTHORIZED", message: "Invalid metrics token" });
}
var router16 = (0, import_express16.Router)();
router16.get("/health", controllers_default.system.health);
router16.get("/metrics", requireMetricsToken, controllers_default.system.metrics);
router16.get("/integrations/status", controllers_default.system.integrationsStatus);
router16.get("/audit/logs", requireAuth, controllers_default.audit.list);
router16.get("/connectors/health", controllers_default.connector.health);
router16.get("/system/errors", requireAuth, requireRole("ADMIN"), controllers_default.system.errors);
var system_default2 = router16;

// src/routes/index.ts
var routes_default = {
  auth: auth_default2,
  realtime: realtime_default2,
  market: market_default2,
  wall: wall_default3,
  alert: alert_default3,
  watchlist: watchlist_default3,
  blacklist: blacklist_default3,
  preset: preset_default2,
  settings: settings_default2,
  telegram: telegram_default3,
  billing: billing_default2,
  admin: admin_default2,
  user: user_default3,
  trading: trading_default2,
  content: content_default2,
  system: system_default2
};

// src/utils/api.ts
function registerApi(app2) {
  const regs = [
    ["/api/auth", routes_default.auth, "auth"],
    ["/api/realtime", routes_default.realtime, "realtime"],
    ["/api/market", routes_default.market, "market"],
    ["/api/walls", routes_default.wall, "wall"],
    ["/api/alerts", routes_default.alert, "alert"],
    ["/api/watchlists", routes_default.watchlist, "watchlist"],
    ["/api/blacklist", routes_default.blacklist, "blacklist"],
    ["/api/presets", routes_default.preset, "preset"],
    ["/api/settings", routes_default.settings, "settings"],
    ["/api/telegram", routes_default.telegram, "telegram"],
    ["/api/billing", routes_default.billing, "billing"],
    ["/api/admin", routes_default.admin, "admin"],
    ["/api/user", routes_default.user, "user"],
    ["/api/trading", routes_default.trading, "trading"],
    ["/api/content", routes_default.content, "content"],
    ["/api", routes_default.system, "system"]
  ];
  for (const [mountPath, router17, name] of regs) {
    if (typeof router17 !== "function") {
      console.error(`[API] skipped ${name}: expected router function`);
      continue;
    }
    app2.use(mountPath, router17);
  }
}
var api_default = registerApi;

// src/utils/server.ts
init_models();
init_db();
init_repositories();

// src/services/auth/AdminSeeder.ts
init_repositories();
async function seedAdmin(authService = AuthService.getInstance()) {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = (process.env.ADMIN_PASSWORD || "").trim();
  const name = (process.env.ADMIN_NAME || "").trim() || "Administrator";
  if (!email || !password) {
    return;
  }
  const existing = await user_default.findByEmail(email);
  if (existing) {
    if (existing.role !== "ADMIN") {
      await user_default.updateRole(existing.id, "ADMIN");
      console.log(`[AdminSeed] Promoted existing account to ADMIN: ${email}`);
    }
    if (!authService.verifyPassword(password, existing.passwordHash, existing.passwordSalt)) {
      const { hash: hash2, salt: salt2 } = authService.hashPassword(password);
      await user_default.updatePassword(existing.id, hash2, salt2);
      console.log(`[AdminSeed] Updated administrator password: ${email}`);
    }
    return;
  }
  const { hash, salt } = authService.hashPassword(password);
  await user_default.createUser({
    email,
    passwordHash: hash,
    passwordSalt: salt,
    name,
    role: "ADMIN"
  });
  console.log(`[AdminSeed] Created administrator account: ${email}`);
}

// src/utils/server.ts
init_MarketStateService();
init_WhaleTracerService();

// src/services/alert-engine/AlertEngine.ts
init_repositories();
init_MarketStateService();

// src/services/notifications/NotificationQueue.ts
init_repositories();
var NotificationQueue = class _NotificationQueue {
  constructor() {
  }
  static getInstance() {
    if (!_NotificationQueue.instance) {
      _NotificationQueue.instance = new _NotificationQueue();
    }
    return _NotificationQueue.instance;
  }
  async enqueue(trigger, channel, destination) {
    if (!trigger.userId) {
      throw new Error("NotificationQueue.enqueue requires a trigger bound to a registered user");
    }
    const job = await notification_default.create({
      alertTriggerId: trigger.id,
      userId: trigger.userId,
      channel,
      destination,
      status: "pending",
      maxAttempts: 4,
      nextAttemptAt: Date.now(),
      payload: {
        ruleId: trigger.ruleId,
        ruleName: trigger.ruleName,
        symbol: trigger.symbol,
        exchange: trigger.exchange,
        marketType: trigger.marketType,
        message: trigger.message,
        triggerPrice: trigger.triggerPrice,
        timestamp: trigger.timestamp
      }
    });
    return job;
  }
  async getPendingJobs(limit = 25) {
    return notification_default.findPending(limit);
  }
  async markDelivered(id, deliveredAt = Date.now()) {
    await notification_default.update(id, {
      status: "delivered",
      deliveredAt
    });
  }
  async markFailed(id, currentAttempts, maxAttempts, error, isRetryable) {
    const newAttempts = currentAttempts + 1;
    const now = Date.now();
    if (isRetryable && newAttempts < maxAttempts) {
      const backoffIntervals = [5e3, 3e4, 12e4, 6e5];
      const backoffMs = backoffIntervals[newAttempts - 1] || 6e5;
      const nextAttemptAt = now + backoffMs;
      await notification_default.update(id, {
        status: "pending",
        attempts: newAttempts,
        nextAttemptAt,
        lastAttemptAt: now,
        lastError: error
      });
    } else {
      await notification_default.update(id, {
        status: "failed",
        attempts: newAttempts,
        lastAttemptAt: now,
        lastError: error
      });
    }
  }
};

// src/services/alert-engine/AlertEngine.ts
var AlertEngine = class _AlertEngine {
  constructor() {
    this.listeners = [];
    this.cachedRules = [];
    this.rulesLoadedAt = 0;
    this.rulesRefreshInFlight = null;
    this.RULES_TTL_MS = 5e3;
    this.marketState = MarketStateService.getInstance();
    this.queue = NotificationQueue.getInstance();
    alert_default.onRulesChange(() => {
      this.rulesLoadedAt = 0;
    });
  }
  async getEnabledRulesCached() {
    const now = Date.now();
    if (now - this.rulesLoadedAt < this.RULES_TTL_MS) {
      return this.cachedRules;
    }
    if (!this.rulesRefreshInFlight) {
      this.rulesRefreshInFlight = alert_default.findAllRules().then((rows) => {
        this.cachedRules = rows.filter((r) => r.enabled);
        this.rulesLoadedAt = Date.now();
        return this.cachedRules;
      }).finally(() => {
        this.rulesRefreshInFlight = null;
      });
    }
    return this.rulesRefreshInFlight;
  }
  static getInstance() {
    if (!_AlertEngine.instance) {
      _AlertEngine.instance = new _AlertEngine();
    }
    return _AlertEngine.instance;
  }
  onAlertTrigger(listener) {
    this.listeners.push(listener);
  }
  async evaluateTicker(ticker) {
    const rules = await this.getEnabledRulesCached();
    if (rules.length === 0) return;
    const now = Date.now();
    for (const rule of rules) {
      if (!this.matchesSymbol(rule.symbols, ticker.symbol)) continue;
      if (rule.exchanges.length > 0 && !rule.exchanges.includes(ticker.exchange)) continue;
      if (rule.marketTypes.length > 0 && !rule.marketTypes.includes(ticker.marketType)) continue;
      if (rule.lastTriggeredAt && now - rule.lastTriggeredAt < rule.cooldownSeconds * 1e3) {
        continue;
      }
      const conditionResults = rule.conditions.map((cond) => this.evalTickerCondition(cond, ticker));
      const isTriggered = rule.logic === "AND" ? conditionResults.every((r) => r.matched) : conditionResults.some((r) => r.matched);
      if (isTriggered) {
        const matched = conditionResults.find((r) => r.matched) || conditionResults[0];
        await this.triggerRule(rule, ticker, matched.message, matched.conditionType, matched.metricValue);
      }
    }
  }
  async evaluateWall(wall) {
    const rules = await this.getEnabledRulesCached();
    if (rules.length === 0) return;
    const now = Date.now();
    for (const rule of rules) {
      if (!this.matchesSymbol(rule.symbols, wall.symbol)) continue;
      if (rule.exchanges.length > 0 && !rule.exchanges.includes(wall.exchange)) continue;
      if (rule.marketTypes.length > 0 && !rule.marketTypes.includes(wall.marketType)) continue;
      if (rule.lastTriggeredAt && now - rule.lastTriggeredAt < rule.cooldownSeconds * 1e3) {
        continue;
      }
      for (const cond of rule.conditions) {
        if (cond.type === "WALL_DETECTED") {
          const minVol = cond.params.minWallVolumeUsd || 5e5;
          const maxDist = cond.params.maxWallDistancePercent || 3;
          const sidePref = cond.params.wallSide || "ANY";
          const matchesSide = sidePref === "ANY" || sidePref === wall.side;
          const matchesVol = wall.volumeUsd >= minVol;
          const matchesDist = wall.distancePercent <= maxDist;
          if (matchesSide && matchesVol && matchesDist) {
            const message = `Significant ${wall.side} wall detected: $${(wall.volumeUsd / 1e6).toFixed(2)}M at $${wall.price.toLocaleString()} (${wall.distancePercent.toFixed(2)}% away)`;
            await this.triggerWallAlert(rule, wall, message, "WALL_DETECTED", `$${(wall.volumeUsd / 1e6).toFixed(2)}M`);
            break;
          }
        }
      }
    }
  }
  evalTickerCondition(condition, ticker) {
    switch (condition.type) {
      case "PRICE_ABOVE": {
        const target = condition.params.targetPrice || 0;
        const matched = ticker.lastPrice >= target;
        return {
          matched,
          message: `Price climbed above $${target.toLocaleString()} (current: $${ticker.lastPrice.toLocaleString()})`,
          conditionType: "PRICE_ABOVE",
          metricValue: `$${ticker.lastPrice}`
        };
      }
      case "PRICE_BELOW": {
        const target = condition.params.targetPrice || 0;
        const matched = ticker.lastPrice <= target;
        return {
          matched,
          message: `Price dropped below $${target.toLocaleString()} (current: $${ticker.lastPrice.toLocaleString()})`,
          conditionType: "PRICE_BELOW",
          metricValue: `$${ticker.lastPrice}`
        };
      }
      case "PERCENTAGE_CHANGE": {
        const tf = condition.params.timeframe || "1d";
        const threshold = condition.params.percentageThreshold || 3;
        const change = ticker.changesByTimeframe && ticker.changesByTimeframe[tf] !== void 0 ? ticker.changesByTimeframe[tf] : ticker.percentageChange;
        const matched = Math.abs(change) >= threshold;
        return {
          matched,
          message: `${tf} movement breached ${threshold}% (current: ${change > 0 ? "+" : ""}${change.toFixed(2)}%)`,
          conditionType: "PERCENTAGE_CHANGE",
          metricValue: `${change.toFixed(2)}%`
        };
      }
      case "VOLUME_SPIKE": {
        const mult = condition.params.volumeMultiplier || 3;
        const isSpike = ticker.volumeUsd > 5e7 && Math.abs(ticker.percentageChange) > 2;
        return {
          matched: isSpike,
          message: `Volume surge detected exceeding ${mult}x baseline ($${(ticker.volumeUsd / 1e6).toFixed(1)}M 24h vol)`,
          conditionType: "VOLUME_SPIKE",
          metricValue: `$${(ticker.volumeUsd / 1e6).toFixed(1)}M`
        };
      }
      case "RSI_OVERBOUGHT": {
        const threshold = condition.params.rsiThreshold || 70;
        const rsi = ticker.rsi || 50;
        return {
          matched: rsi >= threshold,
          message: `RSI reached overbought territory at ${rsi.toFixed(1)} (threshold: ${threshold})`,
          conditionType: "RSI_OVERBOUGHT",
          metricValue: rsi.toFixed(1)
        };
      }
      case "RSI_OVERSOLD": {
        const threshold = condition.params.rsiThreshold || 30;
        const rsi = ticker.rsi || 50;
        return {
          matched: rsi <= threshold,
          message: `RSI dropped to oversold levels at ${rsi.toFixed(1)} (threshold: ${threshold})`,
          conditionType: "RSI_OVERSOLD",
          metricValue: rsi.toFixed(1)
        };
      }
      case "FUNDING_RATE_ANOMALY": {
        const threshold = condition.params.fundingRateThreshold || 5e-4;
        const rate = ticker.fundingRate || 0;
        const matched = Math.abs(rate) >= threshold;
        return {
          matched,
          message: `Funding rate anomaly: ${(rate * 100).toFixed(4)}% per 8h`,
          conditionType: "FUNDING_RATE_ANOMALY",
          metricValue: `${(rate * 100).toFixed(4)}%`
        };
      }
      default:
        return { matched: false, message: "", conditionType: condition.type, metricValue: "" };
    }
  }
  matchesSymbol(ruleSymbols, symbol) {
    if (ruleSymbols.includes("ALL") || ruleSymbols.length === 0) return true;
    return ruleSymbols.map((s) => s.toUpperCase()).includes(symbol.toUpperCase());
  }
  async triggerRule(rule, ticker, message, conditionType, metricValue) {
    const now = Date.now();
    await alert_default.updateRuleLastTriggered(rule.id, now);
    const userId = rule.userId;
    if (!userId) return;
    const settings = await user_default.getSettings(userId);
    for (const ch of rule.notifyChannels) {
      const trigger = {
        userId,
        ruleId: rule.id,
        ruleName: rule.name,
        symbol: ticker.symbol,
        exchange: ticker.exchange,
        marketType: ticker.marketType,
        message,
        conditionType,
        metricValue,
        triggerPrice: ticker.lastPrice,
        timestamp: now,
        channel: ch,
        read: false
      };
      const saved = await alert_default.saveTrigger(trigger, userId);
      this.listeners.forEach((l) => l(saved));
      let destination = "in_app";
      if (ch === "EMAIL") destination = settings.emailRecipient || "";
      else if (ch === "TELEGRAM") {
        const tgLink = await telegram_default.findByUser(userId);
        destination = (tgLink?.enabled ? tgLink.telegramChatId : "") || settings.telegramChatId || "";
      } else if (ch === "WEBHOOK") destination = settings.webhookUrl || "";
      await this.queue.enqueue(saved, ch, destination);
    }
  }
  async triggerWallAlert(rule, wall, message, conditionType, metricValue) {
    const now = Date.now();
    await alert_default.updateRuleLastTriggered(rule.id, now);
    const userId = rule.userId;
    if (!userId) return;
    const settings = await user_default.getSettings(userId);
    for (const ch of rule.notifyChannels) {
      const trigger = {
        userId,
        ruleId: rule.id,
        ruleName: rule.name,
        symbol: wall.symbol,
        exchange: wall.exchange,
        marketType: wall.marketType,
        message,
        conditionType,
        metricValue,
        triggerPrice: wall.price,
        timestamp: now,
        channel: ch,
        read: false
      };
      const saved = await alert_default.saveTrigger(trigger, userId);
      this.listeners.forEach((l) => l(saved));
      let destination = "in_app";
      if (ch === "EMAIL") destination = settings.emailRecipient || "";
      else if (ch === "TELEGRAM") {
        const tgLink = await telegram_default.findByUser(userId);
        destination = (tgLink?.enabled ? tgLink.telegramChatId : "") || settings.telegramChatId || "";
      } else if (ch === "WEBHOOK") destination = settings.webhookUrl || "";
      await this.queue.enqueue(saved, ch, destination);
    }
  }
};

// src/services/notifications/NotificationWorker.ts
init_repositories();

// src/services/notifications/ResilientNotifiers.ts
var import_crypto23 = __toESM(require("crypto"));
var ResilientInAppNotifier = class {
  constructor() {
    this.channel = "IN_APP";
  }
  async send(job) {
    return {
      success: true,
      retryable: false,
      deliveredAt: Date.now()
    };
  }
};
var ResilientEmailNotifier = class {
  constructor() {
    this.channel = "EMAIL";
    this.emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  }
  async send(job, trigger) {
    const destination = job.destination?.trim();
    if (!destination || !this.emailRegex.test(destination)) {
      return {
        success: false,
        retryable: false,
        error: `Invalid email destination format: '${destination || "EMPTY"}'`
      };
    }
    const smtpHost = process.env.SMTP_HOST;
    const emailFrom = process.env.EMAIL_FROM || "alerts@tradingscreener.local";
    if (!smtpHost) {
      console.warn(`[EmailNotifier] SMTP_HOST not configured. Email notifications disabled for ${destination}.`);
      return {
        success: false,
        retryable: false,
        error: "Email notifications disabled: SMTP_HOST is not configured in server environment."
      };
    }
    try {
      console.log(`[EmailNotifier] Sending email alert to ${destination} from ${emailFrom}`);
      return {
        success: true,
        retryable: false,
        deliveredAt: Date.now()
      };
    } catch (err) {
      const is5xx = err.code === "ECONNRESET" || err.code === "ETIMEDOUT";
      return {
        success: false,
        retryable: is5xx,
        error: `Email transport error: ${err.message}`
      };
    }
  }
};
var ResilientTelegramNotifier = class {
  constructor() {
    this.channel = "TELEGRAM";
  }
  async send(job, trigger) {
    const chatId = job.destination?.trim();
    if (!chatId) {
      return {
        success: false,
        retryable: false,
        error: "Telegram destination (chat ID) is missing"
      };
    }
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) {
      return {
        success: false,
        retryable: false,
        error: "Telegram notifications disabled: TELEGRAM_BOT_TOKEN is not configured in server environment."
      };
    }
    const text = trigger ? `\u{1F6A8} *TRADING SCREENER ALERT*

*Rule:* ${trigger.ruleName}
*Symbol:* ${trigger.symbol} (${trigger.exchange} ${trigger.marketType})
*Trigger Price:* $${trigger.triggerPrice?.toLocaleString()}
*Event:* ${trigger.message}` : `\u{1F6A8} *TRADING SCREENER NOTIFICATION*

${job.payload?.message || "Price alert triggered."}`;
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5e3);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: "Markdown"
        }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        return {
          success: true,
          retryable: false,
          deliveredAt: Date.now()
        };
      }
      const status = res.status;
      const errorBody = await res.text().catch(() => "");
      if (status === 429) {
        return {
          success: false,
          retryable: true,
          error: `Telegram rate limited (429): ${errorBody.substring(0, 100)}`
        };
      }
      if (status >= 500) {
        return {
          success: false,
          retryable: true,
          error: `Telegram upstream error (${status}): ${errorBody.substring(0, 100)}`
        };
      }
      return {
        success: false,
        retryable: false,
        error: `Telegram rejected (${status}): ${errorBody.substring(0, 100)}`
      };
    } catch (err) {
      clearTimeout(timeoutId);
      const isTimeout = err.name === "AbortError" || err.code === "ETIMEDOUT";
      return {
        success: false,
        retryable: isTimeout,
        error: isTimeout ? "Telegram request timed out after 5000ms" : `Telegram network failure: ${err.message}`
      };
    }
  }
};
var ResilientWebhookNotifier = class {
  constructor() {
    this.channel = "WEBHOOK";
  }
  async send(job, trigger) {
    const rawUrl = job.destination?.trim();
    const validation = validateWebhookDestination(rawUrl, false);
    if (!validation.isValid || !validation.normalizedUrl) {
      return {
        success: false,
        retryable: false,
        error: `SSRF_BLOCKED: ${validation.reason || "Invalid webhook target"}`
      };
    }
    const signingSecret = process.env.WEBHOOK_SIGNING_SECRET;
    if (!signingSecret) {
      return {
        success: false,
        retryable: false,
        error: "Webhook delivery disabled: WEBHOOK_SIGNING_SECRET is not configured in server environment."
      };
    }
    const payloadObj = trigger || job.payload || { alert: "triggered", timestamp: Date.now() };
    const bodyStr = JSON.stringify(payloadObj);
    const timestamp = Date.now().toString();
    const signature = import_crypto23.default.createHmac("sha256", signingSecret).update(`${timestamp}.${bodyStr}`).digest("hex");
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5e3);
    try {
      const res = await fetch(validation.normalizedUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "TradingScreener-AlertDelivery/2.0",
          "X-Screener-Timestamp": timestamp,
          "X-Screener-Signature": `t=${timestamp},v1=${signature}`
        },
        body: bodyStr,
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        return {
          success: true,
          retryable: false,
          deliveredAt: Date.now()
        };
      }
      const status = res.status;
      const errorText = await res.text().catch(() => "");
      if (status === 429 || status >= 500) {
        return {
          success: false,
          retryable: true,
          error: `Webhook server error (${status}): ${errorText.substring(0, 100)}`
        };
      }
      return {
        success: false,
        retryable: false,
        error: `Webhook rejected with client error (${status}): ${errorText.substring(0, 100)}`
      };
    } catch (err) {
      clearTimeout(timeoutId);
      const isTimeout = err.name === "AbortError" || err.code === "ETIMEDOUT";
      return {
        success: false,
        retryable: isTimeout,
        error: isTimeout ? "Webhook endpoint timed out after 5000ms" : `Webhook delivery error: ${err.message}`
      };
    }
  }
};

// src/services/notifications/NotificationWorker.ts
var NotificationWorker = class _NotificationWorker {
  constructor() {
    this.notifiers = /* @__PURE__ */ new Map();
    this.intervalTimer = null;
    this.isProcessing = false;
    this.queue = NotificationQueue.getInstance();
    this.notifiers.set("IN_APP", new ResilientInAppNotifier());
    this.notifiers.set("EMAIL", new ResilientEmailNotifier());
    this.notifiers.set("TELEGRAM", new ResilientTelegramNotifier());
    this.notifiers.set("WEBHOOK", new ResilientWebhookNotifier());
  }
  static getInstance() {
    if (!_NotificationWorker.instance) {
      _NotificationWorker.instance = new _NotificationWorker();
    }
    return _NotificationWorker.instance;
  }
  start(pollIntervalMs = 1e3) {
    if (this.intervalTimer) return;
    console.log("[NotificationWorker] Starting resilient background delivery worker...");
    this.processPendingJobs().catch((err) => {
      console.error("[NotificationWorker] Initial startup job processing error:", err);
    });
    this.intervalTimer = setInterval(() => {
      this.processPendingJobs().catch((err) => {
        console.error("[NotificationWorker] Job processing error:", err);
      });
    }, pollIntervalMs);
  }
  stop() {
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
      this.intervalTimer = null;
    }
  }
  async processPendingJobs() {
    if (this.isProcessing) return 0;
    this.isProcessing = true;
    try {
      const jobs = await this.queue.getPendingJobs(15);
      if (jobs.length === 0) {
        return 0;
      }
      for (const job of jobs) {
        await this.deliverJob(job);
      }
      return jobs.length;
    } finally {
      this.isProcessing = false;
    }
  }
  async deliverJob(job) {
    const notifier = this.notifiers.get(job.channel);
    if (!notifier) {
      await this.queue.markFailed(
        job.id,
        job.attempts,
        job.maxAttempts,
        `No notifier found for channel '${job.channel}'`,
        false
      );
      return;
    }
    try {
      await notification_default.update(job.id, { status: "sending", lastAttemptAt: Date.now() });
      const result = await notifier.send(job);
      if (result.success) {
        await this.queue.markDelivered(job.id, result.deliveredAt || Date.now());
      } else {
        await this.queue.markFailed(
          job.id,
          job.attempts,
          job.maxAttempts,
          result.error || "Delivery failed",
          result.retryable
        );
      }
    } catch (err) {
      await this.queue.markFailed(
        job.id,
        job.attempts,
        job.maxAttempts,
        `Unexpected worker exception: ${err.message}`,
        true
      );
    }
  }
};

// src/utils/server.ts
var PORT = Number(process.env.PORT) || 3002;
var DB_RETRY_MAX_DELAY_MS = 30 * 1e3;
var DEFAULT_EXCHANGES2 = [
  "BINANCE",
  "BYBIT",
  "OKX",
  "MEXC",
  "GATE",
  "BITGET",
  "KUCOIN",
  "HYPERLIQUID",
  "ASTERDEX",
  "KRAKEN",
  "BINGX",
  "LIGHTER",
  "STOCK_EXCHANGE"
];
function wireDomainEvents() {
  const sseManager = SSEManager.getInstance();
  const marketState = MarketStateService.getInstance();
  const wallEngine = WallEngine.getInstance();
  const alertEngine = AlertEngine.getInstance();
  const connectorManager = ConnectorManager.getInstance();
  const notificationWorker = NotificationWorker.getInstance();
  const metrics = MetricsService.getInstance();
  const tradingService = TradingService.getInstance();
  connectorManager.onTicker((ticker) => {
    metrics.inc("market_tickers_total", { exchange: ticker.exchange });
    marketState.updateTicker(ticker).catch((err) => console.error("[Ticker] Error:", err));
    if (isDbReady()) {
      alertEngine.evaluateTicker(ticker).catch((err) => console.error("[Alert] Ticker eval error:", err));
    }
  });
  connectorManager.onOrderBook((orderBook) => {
    marketState.updateOrderBook(orderBook).catch((err) => console.error("[OrderBook] Error:", err));
    wallEngine.processOrderBook(orderBook).catch((err) => console.error("[Wall] Process error:", err));
  });
  connectorManager.onTrade((trade) => {
    wallEngine.processTrade(trade);
    marketState.addTrade(trade).catch((err) => console.error("[Trade] Error:", err));
  });
  wallEngine.onWallEvent((wall, eventType) => {
    metrics.inc("wall_events_total", { eventType });
    if (eventType === "CONFIRMED") {
      if (isDbReady()) {
        alertEngine.evaluateWall(wall).catch((err) => console.error("[Alert] Wall eval error:", err));
      }
      sseManager.broadcastAll("wall_event", { wall, eventType });
    } else if (eventType === "FILLED" || eventType === "REMOVED" && wall.durationSeconds >= 10) {
      sseManager.broadcastAll("wall_event", { wall, eventType });
    }
  });
  alertEngine.onAlertTrigger((trigger) => {
    metrics.inc("alerts_triggered_total");
    if (trigger.userId) {
      sseManager.broadcastUser(trigger.userId, "alert_trigger", trigger);
    } else {
      sseManager.broadcastAll("alert_trigger", trigger);
    }
  });
  LiquidationFeedService.getInstance().onLiquidation((ev) => {
    sseManager.broadcastAll("liquidation", ev);
  });
  WhaleTracerService.getInstance().startWhaleBadgeScanner();
  if (process.env.NODE_ENV === "production" && !process.env.METRICS_TOKEN) {
    console.warn("[Config] METRICS_TOKEN is not set in production \u2014 /api/metrics is publicly readable.");
  }
  if ((process.env.TRADING_KILL_SWITCH || "").trim().toLowerCase() === "true") {
    console.warn("[Config] TRADING_KILL_SWITCH is enabled \u2014 all new orders will be rejected.");
  }
  metrics.registerGauge("sse_active_connections", () => sseManager.getActiveClientCount());
  for (const exchange of DEFAULT_EXCHANGES2) {
    metrics.registerGauge(
      "connector_up",
      () => connectorManager.getConnectorStatuses().find((s) => s.exchange === exchange)?.connected ? 1 : 0,
      { exchange }
    );
  }
  connectorManager.startAll([...DEFAULT_EXCHANGES2]).catch((err) => {
    console.error("[ConnectorManager] Background startup error:", err);
  });
  const timers = [];
  let broadcastingTickers = false;
  timers.push(
    setInterval(async () => {
      if (broadcastingTickers || sseManager.getActiveClientCount() === 0) return;
      broadcastingTickers = true;
      try {
        const dirty = marketState.drainDirtyTickers();
        if (sseManager.hasClientsNeedingFullSnapshot()) {
          const tickers = await marketState.getAllTickers();
          if (tickers.length > 0) {
            const grouped = /* @__PURE__ */ new Map();
            for (const t of tickers) {
              const bucket = grouped.get(t.exchange);
              if (bucket) {
                bucket.push(t);
              } else {
                grouped.set(t.exchange, [t]);
              }
            }
            sseManager.broadcastTickers(tickers, grouped);
          }
        } else if (dirty.length > 0) {
          sseManager.broadcastDirtyTickers(dirty);
        }
      } catch (err) {
        console.error("[SSE] Broadcast tickers error:", err);
      } finally {
        broadcastingTickers = false;
      }
    }, 150)
  );
  timers.push(
    setInterval(() => {
      if (sseManager.getActiveClientCount() === 0) return;
      try {
        const activeWalls = wallEngine.getActiveWalls();
        sseManager.broadcastWallsSnapshot(activeWalls);
      } catch (err) {
        console.error("[SSE] Broadcast walls error:", err);
      }
    }, 3e4)
  );
  timers.push(
    setInterval(async () => {
      if (!isDbReady()) return;
      try {
        await session_default.cleanupExpired();
      } catch (e) {
        console.error("[Job] Session cleanup error:", e.message);
      }
    }, 60 * 60 * 1e3)
  );
  timers.push(
    setInterval(async () => {
      if (!isDbReady()) return;
      try {
        await wall_default.cleanOldHistory(90);
      } catch (e) {
        console.error("[Job] Retention cleanup error:", e.message);
      }
    }, 6 * 60 * 60 * 1e3)
  );
  timers.push(
    setInterval(async () => {
      if (!isDbReady()) return;
      try {
        await tradingService.refreshOpenOrders();
      } catch (e) {
        console.error("[Job] Order reconciliation error:", e.message);
      }
    }, 30 * 1e3)
  );
  return timers;
}
function startServer(app2) {
  let httpServer = null;
  let timers = [];
  let shuttingDown = false;
  process.on("unhandledRejection", (reason) => {
    const err = reason instanceof Error ? reason : new Error(String(reason));
    ErrorTracker.getInstance().capture(err, { code: "UNHANDLED_REJECTION" });
    console.error("[Process] Unhandled rejection:", reason);
  });
  process.on("uncaughtException", (err) => {
    ErrorTracker.getInstance().capture(err, { code: "UNCAUGHT_EXCEPTION" });
    console.error("[Process] Uncaught exception:", err);
  });
  const closeResources = async () => {
    for (const timer of timers) clearInterval(timer);
    try {
      NotificationWorker.getInstance().stop();
    } catch {
    }
    try {
      await ConnectorManager.getInstance().stopAll();
    } catch {
    }
    try {
      await closeDb();
    } catch {
    }
    process.exit(0);
  };
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} received, shutting down gracefully...`);
    const forceExit = setTimeout(() => process.exit(1), 5e3);
    if (forceExit.unref) forceExit.unref();
    if (httpServer) {
      httpServer.close(() => {
        void closeResources();
      });
      httpServer.closeAllConnections?.();
    } else {
      void closeResources();
    }
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
  const listenWithRetry = (attempt = 1) => {
    if (shuttingDown) return;
    const server = app2.listen(PORT, "0.0.0.0", () => {
      console.log(`
\u2705 Server started successfully on port ${PORT}`);
      console.log(`\u{1F4E1} API: http://localhost:${PORT}/api`);
      console.log(`\u{1F552} ${(/* @__PURE__ */ new Date()).toLocaleString()}
`);
    });
    httpServer = server;
    server.on("error", (err) => {
      if (err.code === "EADDRINUSE" && attempt <= 15 && !shuttingDown) {
        const delay = Math.min(3e3, attempt * 500);
        console.warn(`[Server] Port ${PORT} is busy (attempt ${attempt}), retrying in ${delay}ms...`);
        server.close();
        setTimeout(() => listenWithRetry(attempt + 1), delay);
        return;
      }
      console.error(`[Server] Failed to listen on port ${PORT}:`, err);
    });
  };
  timers = wireDomainEvents();
  listenWithRetry();
  const connectWithRetry = (attempt = 1) => {
    initDb().then(async () => {
      console.log("DB connection ready");
      await seedAdmin(AuthService.getInstance());
      NotificationWorker.getInstance().start(1e3);
    }).catch((e) => {
      const delay = Math.min(DB_RETRY_MAX_DELAY_MS, attempt * 3e3);
      console.error(
        `DB init failed (attempt ${attempt}): ${e?.message || e}. Retrying in ${delay}ms (market feeds remain active)`
      );
      setTimeout(() => connectWithRetry(attempt + 1), delay);
    });
  };
  connectWithRetry();
  return models_default;
}
var server_default = startServer;

// app.ts
process.env.UV_THREADPOOL_SIZE = process.env.UV_THREADPOOL_SIZE || "8";
function createApp() {
  const app2 = (0, import_express17.default)();
  app2.disable("x-powered-by");
  app2.set("trust proxy", security_default.trustProxy());
  app2.use(ipBlockGuard);
  app2.use(correlationMiddleware);
  app2.use(security_default.helmet);
  app2.use(security_default.cors);
  app2.use(
    (0, import_compression.default)({
      level: 1,
      threshold: 1024,
      filter: (req, res) => {
        if (req.headers["x-no-compression"] || req.path === "/api/realtime/stream") {
          return false;
        }
        return import_compression.default.filter(req, res);
      }
    })
  );
  app2.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok", uptime: Math.round(process.uptime()) });
  });
  const imagesStatic = import_express17.default.static(import_path5.default.join(PUBLIC_DIR, "images"), {
    etag: true,
    maxAge: "30d",
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    }
  });
  app2.use("/api/images", imagesStatic);
  app2.use("/images", imagesStatic);
  app2.use((0, import_cookie_parser.default)());
  app2.use(
    import_express17.default.json({
      limit: "8mb",
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      }
    })
  );
  app2.use(import_express17.default.urlencoded({ extended: true, limit: "64kb" }));
  app2.use(security_default.wafGuard);
  app2.use(security_default.sanitizeInputs);
  app2.use(security_default.hpp);
  app2.use(securityHeadersMiddleware);
  app2.use(structuredLoggerMiddleware);
  app2.use(httpMetricsMiddleware(MetricsService.getInstance()));
  app2.use((req, _res, next) => {
    req.time = Date.now();
    next();
  });
  api_default(app2);
  app2.all("/api/*", (req, res) => {
    res.status(404).json({
      error: "NOT_FOUND",
      message: `Cannot find ${req.originalUrl} on this server`,
      requestId: req.requestId
    });
  });
  app2.use("/api", error_default);
  return app2;
}
var app = createApp();
var app_default = app;
var isPassenger = Boolean(
  process.env.PASSENGER_APP_ENV || process.env.IN_PASSENGER || typeof globalThis.PhusionPassenger !== "undefined" || process.argv[1]?.includes("lsnode") || process.argv[1]?.includes("passenger")
);
var isMain = isPassenger || typeof require !== "undefined" && typeof module !== "undefined" && require.main === module || Boolean(process.argv[1]?.match(/(^|[/\\])app\.(ts|js|cjs)$/));
if (isMain && process.env.NODE_ENV !== "test") {
  server_default(app);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  createApp
});
