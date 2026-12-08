"use strict";
// Static guard for admin SQL dump imports. The dump is piped into the `mysql`
// client, which also executes client-side commands (`\!`, `system`, `source`,
// `tee`...) and any SQL, so both are inspected before the client is spawned.

/**
 * Tokenise the dump: drop string literals, quoted identifiers and plain
 * comments, keep the body of MySQL executable (versioned) comments, and report
 * backslash client commands found outside of quotes.
 */
function tokenize(sql) {
  let out = "";
  let withIdents = "";
  let i = 0;
  let execDepth = 0;
  let backslash = false;
  const n = sql.length;
  while (i < n) {
    const c = sql[i];
    const next = sql[i + 1];
    if (c === "'" || c === '"') {
      i++;
      while (i < n && sql[i] !== c) i += sql[i] === "\\" ? 2 : 1;
      if (i >= n) return { unterminated: true, outside: out, withIdents, backslash };
      i++;
      out += " ";
      withIdents += " ";
    } else if (c === "`") {
      const start = i + 1;
      i++;
      while (i < n && sql[i] !== "`") i++;
      if (i >= n) return { unterminated: true, outside: out, withIdents, backslash };
      const ident = sql.slice(start, i);
      i++;
      out += " x ";
      withIdents += ` \`${ident}\` `;
    } else if (c === "#" || (c === "-" && next === "-" && /[\s\x00-\x1f]|$/.test(sql[i + 2] || " "))) {
      while (i < n && sql[i] !== "\n") i++;
    } else if (c === "/" && next === "*") {
      const executable = sql[i + 2] === "!" || (sql[i + 2] === "M" && sql[i + 3] === "!");
      if (executable) {
        i += sql[i + 2] === "!" ? 3 : 4;
        while (/\d/.test(sql[i] || "")) i++;
        execDepth++;
        out += " ";
        withIdents += " ";
      } else {
        const end = sql.indexOf("*/", i + 2);
        if (end === -1) return { unterminated: true, outside: out, withIdents, backslash };
        i = end + 2;
        out += " ";
        withIdents += " ";
      }
    } else if (c === "*" && next === "/" && execDepth > 0) {
      execDepth--;
      i += 2;
      out += " ";
      withIdents += " ";
    } else if (c === "\\") {
      backslash = true;
      i += 2;
    } else {
      out += c;
      withIdents += c;
      i++;
    }
  }
  return { unterminated: false, outside: out, withIdents, backslash };
}

const DENY = [
  [/\b(?:grant|revoke)\b/, "GRANT/REVOKE"],
  [/\b(?:create|alter|drop|rename)\s+user\b/, "user management"],
  [/\bset\s+(?:global|persist|persist_only|password)\b/, "global/password SET"],
  [/@@\s*(?:global|persist|persist_only)\b/, "global variable"],
  [/\binto\s+(?:outfile|dumpfile)\b/, "INTO OUTFILE/DUMPFILE"],
  [/\bload_file\s*\(/, "LOAD_FILE"],
  [/\bload\s+data\b/, "LOAD DATA"],
  [/\b(?:create|drop)\s+(?:database|schema)\b/, "CREATE/DROP DATABASE"],
  [/\b(?:un)?install\s+(?:plugin|component)\b/, "plugin install"],
  [/\bsoname\b/, "UDF SONAME"],
  [/\bshutdown\b/, "SHUTDOWN"],
  [/\b(?:create|drop)\s+server\b/, "CREATE SERVER"],
  [/\b(?:prepare|execute|deallocate)\b/, "PREPARE/EXECUTE"],
  [
    /\b(?:create|alter|drop)\s+(?:definer\s*=\s*\S+\s+)?(?:trigger|procedure|function|event)\b/,
    "stored routine/trigger/event",
  ],
  [/(?:^|\n|;)\s*delimiter\b/, "DELIMITER"],
  [/(?:^|\n|;)\s*(?:system|source|tee|notee|pager|nopager|edit|ego|prompt|connect|use|rehash|resetconnection)\b/, "mysql client command"],
];

const TABLE_STMT_RE =
  /^\s*(?:insert\s+(?:ignore\s+)?(?:into\s+)?|replace\s+(?:into\s+)?|update\s+(?:ignore\s+)?|delete\s+from\s+|truncate\s+(?:table\s+)?|alter\s+(?:ignore\s+)?table\s+|create\s+(?:temporary\s+)?table\s+(?:if\s+not\s+exists\s+)?|drop\s+(?:temporary\s+)?table\s+(?:if\s+exists\s+)?)(`[^`]+`|[a-z0-9_.$]+)/i;
const LOCK_TABLES_RE = /^\s*lock\s+tables?\s+([\s\S]+)$/i;
const RENAME_TABLE_RE = /^\s*rename\s+table\b/i;

function normalizeIdent(raw) {
  return String(raw || "").replace(/^`|`$/g, "").trim();
}

function validateDumpTargetTable(withIdents, expectedTable) {
  const target = expectedTable.toLowerCase();
  const statements = withIdents.split(";");
  for (const rawStmt of statements) {
    const stmt = rawStmt.trim();
    if (!stmt) continue;
    if (RENAME_TABLE_RE.test(stmt)) {
      return "RENAME TABLE is not allowed in single-table import";
    }
    const lockMatch = LOCK_TABLES_RE.exec(stmt);
    if (lockMatch) {
      const clauses = lockMatch[1].split(",");
      for (const clause of clauses) {
        const token = clause.trim().match(/^(`[^`]+`|[a-z0-9_.$]+)/i)?.[1];
        if (!token) continue;
        const name = normalizeIdent(token);
        if (name.includes(".") || name.toLowerCase() !== target) {
          return `table '${name}' does not match target '${expectedTable}'`;
        }
      }
      continue;
    }
    const match = TABLE_STMT_RE.exec(stmt);
    if (match) {
      const name = normalizeIdent(match[1]);
      if (name.includes(".") || name.toLowerCase() !== target) {
        return `table '${name}' does not match target '${expectedTable}'`;
      }
    }
  }
  return null;
}

/** Returns null when the dump is acceptable, otherwise a short rejection reason. */
function inspectSqlDump(sql, { expectedTable = null } = {}) {
  const { outside, withIdents, backslash, unterminated } = tokenize(sql);
  if (unterminated) return "unterminated string, identifier or comment";
  if (backslash) return "client backslash command outside quotes";
  const text = outside.toLowerCase();
  for (const [re, label] of DENY) if (re.test(text)) return label;
  if (expectedTable) {
    const tableErr = validateDumpTargetTable(withIdents, expectedTable);
    if (tableErr) return tableErr;
  }
  return null;
}

module.exports = { inspectSqlDump, tokenize, validateDumpTargetTable };
