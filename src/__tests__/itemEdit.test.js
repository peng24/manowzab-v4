import { describe, expect, it, vi } from "vitest";
import {
  buildEditableQueue,
  createManualQueueEntry,
  normalizeEditedQueue,
  reorderQueueList,
} from "../utils/itemEdit";

vi.mock("../composables/useFirebase", () => ({ db: {} }));

describe("shared itemEdit helpers (StockGrid & HistoryModal)", () => {
  it("builds editable queue from owner + array or JSON-string queue", () => {
    const resolveUid = (name) => `uid:${name}`;
    const list = buildEditableQueue(
      {
        owner: "พี่กวาง",
        uid: "UC_KWANG",
        time: 1000,
        queue: JSON.stringify([{ owner: "แม่ตุ๊ก", uid: "UC_TUK", time: 2000 }]),
      },
      resolveUid
    );

    expect(list).toHaveLength(2);
    expect(list[0]).toMatchObject({
      owner: "พี่กวาง",
      originalOwner: "พี่กวาง",
      uid: "UC_KWANG",
    });
    expect(list[1]).toMatchObject({
      owner: "แม่ตุ๊ก",
      originalOwner: "แม่ตุ๊ก",
      uid: "UC_TUK",
    });
  });

  it("auto-creates an empty manual entry when requested on a vacant item", () => {
    const list = buildEditableQueue({}, () => null, {
      autoCreateEmpty: true,
      backdated: true,
    });
    expect(list).toHaveLength(1);
    expect(list[0].owner).toBe("");
    expect(list[0].source).toBe("manual");
    expect(list[0].backdated).toBe(true);
  });

  it("creates manual queue entries consistently", () => {
    const entry = createManualQueueEntry(false);
    expect(entry.owner).toBe("");
    expect(entry.uid).toMatch(/^manual-\d+$/);
    expect(entry.backdated).toBeNull();
  });

  it("reorders queue items cleanly and ignores invalid indices", () => {
    const base = [{ owner: "A" }, { owner: "B" }, { owner: "C" }];
    expect(reorderQueueList(base, 2, 0).map((x) => x.owner)).toEqual(["C", "A", "B"]);
    expect(reorderQueueList(base, null, 0)).toBe(base);
    expect(reorderQueueList(base, 1, 1)).toBe(base);
    expect(reorderQueueList(base, -1, 0)).toBe(base);
  });

  it("re-resolves UID when owner changes to a different customer and strips originalOwner", () => {
    const resolveUid = (name) => `resolved:${name}`;
    const normalize = (s) => String(s || "").trim().toLowerCase();

    const result = normalizeEditedQueue(
      [
        { owner: "แม่ตุ๊ก", originalOwner: "พี่กวาง", uid: "UC_KWANG", time: 100 },
        { owner: "พี่นิด", originalOwner: "พี่นิด", uid: "UC_NID", time: 200 },
        { owner: "   ", originalOwner: "", uid: "manual-1" },
      ],
      resolveUid,
      normalize
    );

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({
      owner: "แม่ตุ๊ก",
      uid: "resolved:แม่ตุ๊ก",
      _ownerChanged: true,
    });
    expect(result[0].originalOwner).toBeUndefined();
    expect(result[1]).toMatchObject({
      owner: "พี่นิด",
      uid: "UC_NID",
      _ownerChanged: false,
    });
  });
});
