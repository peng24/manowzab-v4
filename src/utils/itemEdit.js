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

export function createManualQueueEntry(backdated = null) {
  return {
    owner: "",
    uid: "manual-" + Date.now(),
    time: Date.now(),
    source: "manual",
    backdated: backdated ? true : null,
  };
}

export function buildEditableQueue(item, resolveUid, options = {}) {
  const { autoCreateEmpty = false, backdated = null } = options;
  const list = [];
  if (item?.owner) {
    list.push({
      owner: item.owner,
      originalOwner: item.owner,
      uid: item.uid || (resolveUid ? resolveUid(item.owner) : null),
      time: item.time || Date.now(),
      source: item.source || "manual",
      backdated: item.backdated || null,
    });
  }
  if (item?.queue) {
    try {
      const parsed = typeof item.queue === "string" ? JSON.parse(item.queue) : item.queue;
      if (Array.isArray(parsed)) {
        list.push(
          ...JSON.parse(JSON.stringify(parsed)).map((entry) => ({
            ...entry,
            originalOwner: entry?.owner || "",
          }))
        );
      }
    } catch {
      // Ignore malformed queue string
    }
  }
  if (autoCreateEmpty && list.length === 0) {
    list.push(createManualQueueEntry(backdated));
  }
  return list;
}

export function reorderQueueList(list, fromIndex, toIndex) {
  if (
    !Array.isArray(list) ||
    fromIndex === null ||
    fromIndex === toIndex ||
    fromIndex < 0 ||
    fromIndex >= list.length ||
    toIndex < 0 ||
    toIndex >= list.length
  ) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  if (!moved) return list;
  next.splice(toIndex, 0, moved);
  return next;
}

// Normalize edited queue entries, re-resolving UID whenever owner changes to a different customer.
export function normalizeEditedQueue(tempQueue, resolveUid, normalizeCustomerName) {
  return (Array.isArray(tempQueue) ? tempQueue : [])
    .map((entry) => {
      const trimmedOwner = typeof entry?.owner === "string" ? entry.owner.trim() : "";
      const origNorm = normalizeCustomerName(entry?.originalOwner || "");
      const newNorm = normalizeCustomerName(trimmedOwner);
      const isDifferentCustomer = Boolean(origNorm && newNorm && origNorm !== newNorm);
      const { originalOwner, ...cleanEntry } = entry || {};
      return {
        ...cleanEntry,
        owner: trimmedOwner,
        uid: isDifferentCustomer
          ? resolveUid(trimmedOwner)
          : (cleanEntry.uid || resolveUid(trimmedOwner)),
        _ownerChanged: isDifferentCustomer,
      };
    })
    .filter((entry) => entry.owner.length > 0);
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
