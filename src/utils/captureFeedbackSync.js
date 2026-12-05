/**
 * Lightweight Firebase RTDB persistence for 1-click Admin Photo Quality Feedback.
 *
 * Stored under `settings/capture_feedback/{videoId}/{itemId}` so it:
 * - Inherits existing admin-only RTDB rules on `settings` immediately
 * - Stays 100% isolated from `stock/{videoId}` (zero order/reconciliation side effects)
 * - Pulls cleanly into `live-product-capture-ai/scripts/analyze_capture_logs.py --pull-firebase`
 */

import { ref as dbRef, get, set, remove } from "firebase/database";
import { db } from "../composables/useFirebase";
import {
  buildCaptureFeedbackPath,
  buildCaptureFeedbackPayload,
} from "./productImageUtils";

/**
 * Fetches existing feedback entry for a specific item (on-demand read; no persistent listener).
 * @param {string} videoId
 * @param {number|string} itemId
 * @returns {Promise<{ status: string, reasons: string[], note?: string, updatedAt?: number } | null>}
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
 * @param {{ reasons: string[], imageUrl?: string, source?: string, note?: string }} input
 * @returns {Promise<{ ok: boolean, cleared?: boolean, payload?: Record<string, any> | null, error?: any }>}
 */
export async function saveCaptureFeedback(videoId, itemId, input) {
  const path = buildCaptureFeedbackPath(videoId, itemId);
  if (!path) {
    return { ok: false, error: "invalid_path" };
  }
  const payload = buildCaptureFeedbackPayload(input);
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
