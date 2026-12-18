import { ref, get, update } from "firebase/database";
import { db } from "../composables/useFirebase";
import { CONSTANTS } from "../config/constants";

export const historyCutoff = () => Date.now() - CONSTANTS.CLEANUP.HISTORY_RETENTION_DAYS * 86400000;

export function validHistoryId(id) {
  return typeof id === "string" && !!id.trim() && !/[.#$[\]/\u0000-\u001f\u007f]/.test(id);
}

export async function protectedSessions() {
  const [deliveries, active] = await Promise.all([
    get(ref(db, "delivery_customers")), get(ref(db, "system/activeVideo")),
  ]);
  const protectedIds = new Set([active.val()]);
  for (const customer of Object.values(deliveries.val() || {})) {
    for (const [id, session] of Object.entries(customer?.sessions || {})) {
      if (session && session.status !== "done" &&
          (Number(session.count) > 0 || Object.values(session.items || {}).some(Boolean) ||
           (session.count == null && customer.itemCount > 0))) protectedIds.add(id);
    }
  }
  return protectedIds;
}

export async function deleteSessions(ids, activeId, expiredOnly = true) {
  const candidates = [...new Set(ids.filter(validHistoryId))];
  if (!candidates.length) return [];
  const cutoff = historyCutoff();
  const timestamps = expiredOnly ? await Promise.all(candidates.map(async id =>
    (await get(ref(db, `history/${id}/timestamp`))).val())) : [];
  const protectedIds = await protectedSessions();
  const safe = candidates.filter((id, index) => !protectedIds.has(id) && id !== activeId() &&
    (!expiredOnly || (typeof timestamps[index] === "number" && timestamps[index] > 0 && timestamps[index] < cutoff)));
  const patch = {};
  for (const id of safe) {
    for (const node of ["history", "stock", "settings", "voice_chats", "chats", "system/shipping"]) {
      patch[`${node}/${id}`] = null;
    }
  }
  if (safe.length) await update(ref(db), patch);
  return safe;
}
