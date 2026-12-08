"use strict";
const Sequelize = require("sequelize");

const dbName = process.env.DB_NAME;
const dbUsername = process.env.DB_USERNAME;
const dbPassword = process.env.DB_PASSWORD;
const dbHost =
  process.env.DB_HOST === "localhost" ? "127.0.0.1" : process.env.DB_HOST;
const dbPort = Number(process.env.DB_PORT);

const dbConfig = {
  host: dbHost,
  port: dbPort,
  dialect: "mysql",
  logging: false,
  pool: {
    max: Number(process.env.DB_POOL_MAX) || 25,
    min: Number(process.env.DB_POOL_MIN) || 2,
    acquire: 20000,
    idle: 5000,
  },
  define: {
    timestamps: true,
    createdAt: true,
    updatedAt: true,
    freezeTableName: true,
    charset: "utf8mb4",
    collate: "utf8mb4_unicode_ci",
  },
};

const connect = new Sequelize(dbName, dbUsername, dbPassword, dbConfig);

if (process.env.NODE_ENV !== "test") {
  connect
    .authenticate()
    .then(() => {
      console.log("DB connection ready");
    })
    .catch((e) => {
      console.error("DB connection error:", e.message);
    });
}

module.exports = { con: connect, Sequelize };
