"use strict";
// Allows only relative paths or http/https URLs for stored media fields.
function isSafeMediaUrl(value) {
  if (!value || typeof value !== "string") return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const MAP_EMBED_HOSTS = new Set(["www.google.com", "maps.google.com"]);

function extractMapEmbedUrl(raw) {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (!trimmed.includes("<iframe")) return trimmed;
  const match = trimmed.match(/src=["']([^"']+)["']/i);
  return match?.[1]?.trim() || "";
}

function isSafeMapEmbedUrl(value) {
  if (value === undefined || value === null) return true;
  if (typeof value !== "string") return false;
  if (!value.trim()) return true;
  const urlStr = extractMapEmbedUrl(value);
  if (!urlStr) return false;
  try {
    const url = new URL(urlStr);
    if (url.protocol !== "https:" || !MAP_EMBED_HOSTS.has(url.hostname)) return false;
    if (url.pathname.startsWith("/maps/embed")) return true;
    return url.pathname === "/maps" && url.searchParams.get("output") === "embed";
  } catch {
    return false;
  }
}

module.exports = { isSafeMediaUrl, isSafeMapEmbedUrl };
