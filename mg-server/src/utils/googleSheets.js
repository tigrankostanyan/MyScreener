"use strict";
const { google } = require("googleapis");
const fs = require("fs");
const path = require("path");

const credentialsPath = path.join(__dirname, "../../credentials.json");
const REQUEST_TIMEOUT_MS = 8000;
const MAX_ATTEMPTS = 3;
const BASE_RETRY_DELAY_MS = 400;

let auth;
let sheetsClient;
if (fs.existsSync(credentialsPath)) {
  auth = new google.auth.GoogleAuth({
    keyFile: credentialsPath,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  sheetsClient = google.sheets({ version: "v4", auth });
} else if (process.env.SPREADSHEET_ID) {
  console.warn(
    "Google Sheets credentials.json not found! Sheet integration will be disabled.",
  );
}

function buildRegistrationRow(data = {}) {
  const dateStr = new Date().toLocaleString("hy-AM", { timeZone: "Asia/Yerevan" });
  return [
    data.phone || "",
    data.name || "",
    data.packageType || "",
    data.email || "",
    data.course || "",
    data.branch || "",
    data.transmission || "",
    data.message || "",
    dateStr,
  ];
}

function isRetryableSheetError(err) {
  const status = err?.code || err?.status || err?.response?.status;
  if (status === 429 || (typeof status === "number" && status >= 500)) return true;
  const code = err?.code;
  return (
    code === "ETIMEDOUT" ||
    code === "ECONNRESET" ||
    code === "EAI_AGAIN" ||
    code === "ENOTFOUND" ||
    err?.name === "AbortError"
  );
}

function sleep(ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    if (timer.unref) timer.unref();
  });
}

async function appendWithTimeout(spreadsheetId, row) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  if (timer.unref) timer.unref();
  try {
    await sheetsClient.spreadsheets.values.append(
      {
        spreadsheetId,
        range: "Sheet1",
        valueInputOption: "RAW",
        insertDataOption: "INSERT_ROWS",
        resource: { values: [row] },
      },
      { signal: controller.signal },
    );
  } finally {
    clearTimeout(timer);
  }
}

const appendRegistrationToSheet = async (data) => {
  const spreadsheetId = process.env.SPREADSHEET_ID;
  if (!sheetsClient || !spreadsheetId) return false;

  const row = buildRegistrationRow(data);
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      await appendWithTimeout(spreadsheetId, row);
      return true;
    } catch (err) {
      if (attempt < MAX_ATTEMPTS && isRetryableSheetError(err)) {
        await sleep(BASE_RETRY_DELAY_MS * 2 ** (attempt - 1));
        continue;
      }
      console.error("[googleSheets] append failed:", err?.message || err);
      return false;
    }
  }
  return false;
};

module.exports = {
  appendRegistrationToSheet,
  buildRegistrationRow,
};
