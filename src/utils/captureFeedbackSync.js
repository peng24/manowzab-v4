/**
 * Lightweight Firebase RTDB persistence for 1-click Admin Photo Quality Feedback.
 *
 * Stored under `settings/capture_feedback/{videoId}/{itemId}` so it:
 * - Inherits existing admin-only RTDB rules on `settings` immediately
 * - Stays 100% isolated from `stock/{videoId}` (zero order/reconciliation side effects)
 * - Pulls cleanly into `live-product-capture-ai/scripts/analyze_capture_logs.py --pull-firebase`
 */

import { ref as dbRef, get, set, update, remove } from "firebase/database";
import { db } from "../composables/useFirebase";
import {
  buildCaptureFeedbackPath,
  buildCaptureFeedbackPayload,
  buildSessionFeedbackPath,
  normalizeSessionFeedbackSnapshot,
} from "./productImageUtils";

/**
 * Fetches all photo feedback entries for an entire livestream session in ONE single RTDB read.
 * Normalizes sparse RTDB arrays into a clean object map keyed by string itemId.
 *
 * @param {string} videoId
 * @returns {Promise<Record<string, { status: string, reasons: string[], duplicateOf: number | null, note: string, source: string, updatedAt: number, imageUrl: string }>>}
 */
export async function fetchSessionCaptureFeedback(videoId) {
  const path = buildSessionFeedbackPath(videoId);
  if (!path) return {};
  try {
    const snap = await get(dbRef(db, path));
    return normalizeSessionFeedbackSnapshot(snap.val());
  } catch (err) {
    console.warn("[CaptureFeedback] Session fetch warning:", err);
    return {};
  }
}

/**
 * Fetches existing feedback entry for a specific item (on-demand read; no persistent listener).
 * @param {string} videoId
 * @param {number|string} itemId
 * @returns {Promise<{ status: string, reasons: string[], duplicateOf?: number | null, note?: string, updatedAt?: number } | null>}
 */
export async function fetchCaptureFeedback(videoId, itemId) {
  const path = buildCaptureFeedbackPath(videoId, itemId);
  if (!path) return null;
  try {
    const snap = await get(dbRef(db, path));
    const val = snap.val();
    if (!val || typeof val !== "object" || !Array.isArray(val.reasons) || val.reasons.length === 0) {
      return null;
    }
    return val;
  } catch (err) {
    console.warn("[CaptureFeedback] Fetch warning:", err);
    return null;
  }
}

/**
 * Saves or clears 1-click photo issue feedback for a product item.
 * Passing an empty `reasons` array cleanly deletes the feedback node (undo).
 *
 * @param {string} videoId
 * @param {number|string} itemId
 * @param {{ reasons: string[], duplicateOf?: number|string|null, imageUrl?: string, source?: string, note?: string }} input
 * @returns {Promise<{ ok: boolean, cleared?: boolean, payload?: Record<string, any> | null, error?: any }>}
 */
export async function saveCaptureFeedback(videoId, itemId, input) {
  const path = buildCaptureFeedbackPath(videoId, itemId);
  if (!path) {
    return { ok: false, error: "invalid_path" };
  }
  const payload = buildCaptureFeedbackPayload({ ...input, itemId });
  try {
    if (!payload) {
      await remove(dbRef(db, path));
      return { ok: true, cleared: true, payload: null };
    }
    await set(dbRef(db, path), payload);
    return { ok: true, cleared: false, payload };
  } catch (err) {
    console.warn("[CaptureFeedback] Save error:", err);
    return { ok: false, error: err };
  }
}

/**
 * Atomically marks TWO product items (`itemA` <-> `itemB`) as duplicate photos of each other
 * in a single Firebase `update()` call while preserving any existing reasons/notes on both items.
 *
 * @param {string} videoId
 * @param {number|string} itemA
 * @param {number|string} itemB
 * @param {{ existingA?: Record<string, any> | null, existingB?: Record<string, any> | null, imageUrlA?: string, imageUrlB?: string, source?: string }} options
 * @returns {Promise<{ ok: boolean, payloadA?: Record<string, any>, payloadB?: Record<string, any>, error?: any }>}
 */
export async function saveDuplicatePairFeedback(
  videoId,
  itemA,
  itemB,
  { existingA = null, existingB = null, imageUrlA = "", imageUrlB = "", source = "web_gallery" } = {}
) {
  const sessionPath = buildSessionFeedbackPath(videoId);
  const idA = parseInt(itemA, 10);
  const idB = parseInt(itemB, 10);
  if (
    !sessionPath ||
    !Number.isFinite(idA) ||
    !Number.isFinite(idB) ||
    idA < 1 ||
    idA > 300 ||
    idB < 1 ||
    idB > 300 ||
    idA === idB
  ) {
    return { ok: false, error: "invalid_pair" };
  }

  const now = Date.now();
  const reasonsA = Array.isArray(existingA?.reasons) ? [...existingA.reasons, "duplicate"] : ["duplicate"];
  const reasonsB = Array.isArray(existingB?.reasons) ? [...existingB.reasons, "duplicate"] : ["duplicate"];

  const payloadA = buildCaptureFeedbackPayload({
    itemId: idA,
    reasons: reasonsA,
    duplicateOf: idB,
    note: existingA?.note || "",
    imageUrl: imageUrlA || existingA?.imageUrl || "",
    source,
    updatedAt: now,
  });
  const payloadB = buildCaptureFeedbackPayload({
    itemId: idB,
    reasons: reasonsB,
    duplicateOf: idA,
    note: existingB?.note || "",
    imageUrl: imageUrlB || existingB?.imageUrl || "",
    source,
    updatedAt: now,
  });

  if (!payloadA || !payloadB) {
    return { ok: false, error: "invalid_payload" };
  }

  try {
    await update(dbRef(db, sessionPath), {
      [String(idA)]: payloadA,
      [String(idB)]: payloadB,
    });
    return { ok: true, payloadA, payloadB };
  } catch (err) {
    console.warn("[CaptureFeedback] Duplicate pair save error:", err);
    return { ok: false, error: err };
  }
}
