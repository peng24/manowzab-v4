#!/usr/bin/env node
/**
 * Syncs official Flash Express Thailand remote ("พื้นที่ห่างไกล") and
 * special tourist ("พื้นที่ท่องเที่ยวพิเศษ") areas into src/data/flashSpecialAreas.json.
 *
 * Official source page: https://www.flashexpress.co.th/fle/outer/remote
 * Usage:
 *   node scripts/sync-flash-special-areas.mjs
 *   node scripts/sync-flash-special-areas.mjs --from-files <upcountry.json> <tourism.json>
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = path.resolve(__dirname, "../src/data/flashSpecialAreas.json");

export const FLASH_SOURCE_PAGE = "https://www.flashexpress.co.th/fle/outer/remote";
export const FLASH_UPCOUNTRY_API = "https://www.flashexpress.co.th/webApi/tools/getUpcountryAddress";
export const FLASH_TOURISM_API = "https://www.flashexpress.co.th/webApi/rate/getTourism";

const MIN_UPCOUNTRY_ROWS = 100;
const MIN_TOURISM_ROWS = 20;
const REQUEST_TIMEOUT_MS = 15000;
const MAX_RETRIES = 3;

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  Referer: FLASH_SOURCE_PAGE,
};

function normalizeRows(rawRows, label) {
  if (!Array.isArray(rawRows)) {
    throw new Error(`[${label}] Expected array data, got ${typeof rawRows}`);
  }
  const seen = new Set();
  const rows = [];
  for (const item of rawRows) {
    if (!item || typeof item !== "object") continue;
    const postalCode = String(item.postal_code ?? "").trim();
    const province = String(item.province_name ?? "").trim();
    const city = String(item.city_name ?? "").trim();
    const district = String(item.district_name ?? "").trim();
    if (!/^[1-9]\d{4}$/.test(postalCode) || !province || !city || !district) {
      continue;
    }
    const key = `${postalCode}|${province}|${city}|${district}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push([postalCode, province, city, district]);
  }
  rows.sort((a, b) => {
    for (let i = 0; i < 4; i++) {
      const cmp = a[i].localeCompare(b[i], "th");
      if (cmp !== 0) return cmp;
    }
    return 0;
  });
  return rows;
}

function computeDatasetHash(upcountry, tourism) {
  const payload = JSON.stringify({ upcountry, tourism });
  return crypto.createHash("sha256").update(payload, "utf8").digest("hex").slice(0, 16);
}

function diffTupleLists(prevList = [], nextList = []) {
  const prevSet = new Set(prevList.map((r) => r.join("|")));
  const nextSet = new Set(nextList.map((r) => r.join("|")));
  const added = [...nextSet].filter((k) => !prevSet.has(k));
  const removed = [...prevSet].filter((k) => !nextSet.has(k));
  return { added, removed };
}

async function fetchJsonWithRetry(url, label) {
  let lastError = null;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        method: "GET",
        headers: BROWSER_HEADERS,
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      const json = await res.json();
      if (!json || Number(json.code) !== 1 || !Array.isArray(json.data)) {
        throw new Error(`Unexpected payload code=${json?.code} message=${json?.message}`);
      }
      return json.data;
    } catch (err) {
      lastError = err;
      if (attempt < MAX_RETRIES) {
        const delayMs = attempt * 1500;
        console.warn(`[${label}] Attempt ${attempt} failed (${err.message}), retrying in ${delayMs}ms...`);
        await new Promise((r) => setTimeout(r, delayMs));
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(`[${label}] Failed after ${MAX_RETRIES} attempts: ${lastError?.message || lastError}`);
}

async function main() {
  const args = process.argv.slice(2);
  let rawUpcountry;
  let rawTourism;

  const fromIdx = args.indexOf("--from-files");
  if (fromIdx !== -1) {
    const upPath = args[fromIdx + 1];
    const toPath = args[fromIdx + 2];
    if (!upPath || !toPath) {
      throw new Error("Usage: --from-files <upcountry.json> <tourism.json>");
    }
    const upJson = JSON.parse(fs.readFileSync(upPath, "utf8"));
    const toJson = JSON.parse(fs.readFileSync(toPath, "utf8"));
    rawUpcountry = Array.isArray(upJson) ? upJson : upJson.data;
    rawTourism = Array.isArray(toJson) ? toJson : toJson.data;
  } else {
    console.log("Fetching official Flash Express special areas...");
    rawUpcountry = await fetchJsonWithRetry(FLASH_UPCOUNTRY_API, "upcountry");
    rawTourism = await fetchJsonWithRetry(FLASH_TOURISM_API, "tourism");
  }

  const upcountry = normalizeRows(rawUpcountry, "upcountry");
  const tourism = normalizeRows(rawTourism, "tourism");

  if (upcountry.length < MIN_UPCOUNTRY_ROWS) {
    throw new Error(`Sanity check failed: upcountry rows=${upcountry.length} (< ${MIN_UPCOUNTRY_ROWS})`);
  }
  if (tourism.length < MIN_TOURISM_ROWS) {
    throw new Error(`Sanity check failed: tourism rows=${tourism.length} (< ${MIN_TOURISM_ROWS})`);
  }

  const hash = computeDatasetHash(upcountry, tourism);
  let existing = null;
  if (fs.existsSync(OUTPUT_PATH)) {
    try {
      existing = JSON.parse(fs.readFileSync(OUTPUT_PATH, "utf8"));
    } catch {
      existing = null;
    }
  }

  if (existing && existing.hash === hash) {
    console.log(
      `No changes detected (hash=${hash}, upcountry=${upcountry.length}, tourism=${tourism.length}). Keeping existing file.`
    );
    return;
  }

  const upDiff = diffTupleLists(existing?.upcountry, upcountry);
  const toDiff = diffTupleLists(existing?.tourism, tourism);

  const output = {
    version: 1,
    source: FLASH_SOURCE_PAGE,
    updatedAt: new Date().toISOString(),
    hash,
    upcountry,
    tourism,
  };

  const formatTupleArray = (rows) =>
    "[\n" + rows.map((r) => `    ${JSON.stringify(r)}`).join(",\n") + "\n  ]";
  const serialized =
    "{\n" +
    `  "version": ${output.version},\n` +
    `  "source": ${JSON.stringify(output.source)},\n` +
    `  "updatedAt": ${JSON.stringify(output.updatedAt)},\n` +
    `  "hash": ${JSON.stringify(output.hash)},\n` +
    `  "upcountry": ${formatTupleArray(output.upcountry)},\n` +
    `  "tourism": ${formatTupleArray(output.tourism)}\n` +
    "}\n";

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, serialized, "utf8");

  const uniqueZips = new Set([...upcountry.map((r) => r[0]), ...tourism.map((r) => r[0])]);
  console.log(
    `Updated ${OUTPUT_PATH}\n` +
      `  hash: ${hash}\n` +
      `  upcountry: ${upcountry.length} (+${upDiff.added.length}, -${upDiff.removed.length})\n` +
      `  tourism:   ${tourism.length} (+${toDiff.added.length}, -${toDiff.removed.length})\n` +
      `  total:     ${upcountry.length + tourism.length} subdistricts across ${uniqueZips.size} postal codes`
  );
}

main().catch((err) => {
  console.error("Sync failed:", err.message || err);
  process.exit(1);
});
