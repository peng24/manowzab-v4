import { ref, runTransaction } from "firebase/database";
import { db } from "../composables/useFirebase";

function people(item, includeTime) {
  return JSON.stringify([item, ...(Array.isArray(item?.queue) ? item.queue : [])]
    .filter(p => p?.owner)
    .map(p => [p.owner, p.uid || "", ...(includeTime ? [p.time || 0] : [])]));
}

export function captureItemEdit(videoId, num, item, details) {
  return { videoId, num, original: JSON.parse(JSON.stringify(item || {})), details: String(details || "").trim() };
}

// Compare the draft with the opening state, then apply only intended fields
// to the transaction's current value, preserving concurrent queue/photo updates.
export function mergeItemEdit(current, base, draft) {
  const old = base.original;
  const next = { ...current };
  if (people(old, false) !== people(draft, false)) {
    if (people(current, true) !== people(old, true)) return;
    for (const key of ["owner", "uid", "time", "source", "queue", "backdated"]) {
      next[key] = draft[key] ?? null;
    }
  }
  if ((Number(old.price) || 0) !== (Number(draft.price) || 0)) {
    if ((Number(current?.price) || 0) !== (Number(old.price) || 0)) return;
    next.price = draft.price ?? null;
  }
  if (base.details !== (draft.details || "")) {
    if (current?.details !== old.details || current?.size !== old.size) return;
    next.details = draft.details || null;
    next.size = null;
  }
  return next;
}

export async function commitItemEdit(videoId, num, base, draft) {
  if (!videoId || !num || base?.videoId !== videoId || base.num !== num) {
    throw new Error("เปลี่ยนไลฟ์หรือรายการแล้ว กรุณาเปิดรายการใหม่");
  }
  const result = await runTransaction(ref(db, `stock/${videoId}/${num}`),
    current => mergeItemEdit(current, base, draft), { applyLocally: false });
  if (!result.committed) throw new Error("ข้อมูลมีการเปลี่ยนแปลง กรุณาเปิดรายการใหม่ก่อนแก้ไข");
  return result.snapshot.val() || {};
}
