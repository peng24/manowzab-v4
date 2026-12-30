import { isYouTubeHandle } from "./customerIdentityGuard";

const PURE_CANCEL_OR_NUMBER_PREFIX_REGEX =
  /^((?:(?:ยกเลิก|ลบ|เอาออก|ไม่เอา|cancel|cf|f)\s+)*)((?:\d+(?:[\s,/+-]+\d+)*)\s+)?(.*)$/i;

/**
 * Builds a deduplicated, searchable directory of known customers combining
 * Firebase `nicknames`, `addressBook`, and `deliveryByNormKey`.
 */
export function buildCustomerDirectory({
  nicknames = {},
  addressBook = {},
  deliveryByNormKey = {},
} = {}) {
  const byNormName = new Map();

  function upsert(rawName, { handle = "", spend = 0 } = {}) {
    const name = String(rawName || "").trim();
    if (!name) return;
    const norm = name.toLowerCase();
    let rec = byNormName.get(norm);
    if (!rec) {
      rec = {
        name,
        handles: new Set(),
        spend: 0,
      };
      byNormName.set(norm, rec);
    }
    if (handle && isYouTubeHandle(handle)) {
      rec.handles.add(String(handle).trim());
    }
    if (Number.isFinite(spend) && spend > rec.spend) {
      rec.spend = spend;
    }
  }

  // 1. Nicknames (primary source linking @handle / UC... -> short nickname)
  for (const [key, entry] of Object.entries(nicknames || {})) {
    const nick = typeof entry === "object" ? entry?.nick : entry;
    const realName = typeof entry === "object" ? entry?.realName : "";
    const handle = isYouTubeHandle(realName)
      ? realName
      : isYouTubeHandle(key)
        ? key
        : "";
    if (nick) {
      upsert(nick, { handle });
    } else if (handle) {
      upsert(handle, { handle });
    }
  }

  // 2. Delivery customers (has totalSpend / active customer names)
  for (const cust of Object.values(deliveryByNormKey || {})) {
    if (!cust || typeof cust !== "object") continue;
    const name = cust.name || cust.customerName || "";
    const spend = Number(cust.totalSpent || cust.totalPrice || 0) || 0;
    const handle = isYouTubeHandle(cust.realName)
      ? cust.realName
      : isYouTubeHandle(cust.uid)
        ? cust.uid
        : "";
    upsert(name, { handle, spend });
  }

  // 3. Address book
  for (const [key, entry] of Object.entries(addressBook || {})) {
    const name = (entry && typeof entry === "object" && (entry.customerName || entry.name)) || key;
    upsert(name);
  }

  return Array.from(byNormName.values())
    .map((rec) => {
      const handles = Array.from(rec.handles);
      return {
        name: rec.name,
        handles,
        primaryHandle: handles[0] || "",
        spend: rec.spend,
        searchBlob: `${rec.name} ${handles.join(" ")}`.toLowerCase(),
      };
    })
    .sort((a, b) => b.spend - a.spend || a.name.localeCompare(b.name, "th"));
}

/**
 * Extracts the editable customer-name fragment from an Admin Quick Command input.
 * Examples:
 *  - "12 กว"      -> { prefix: "12 ", query: "กว" }
 *  - "14 15 @som" -> { prefix: "14 15 ", query: "@som" }
 *  - "สมฤ"        -> { prefix: "", query: "สมฤ" }
 *  - "12"         -> { prefix: "12", query: "" } (no dropdown for pure digits)
 *  - "ยกเลิก 8"   -> { prefix: "ยกเลิก 8", query: "" }
 */
export function extractQuickCommandQuery(rawInput) {
  const input = String(rawInput || "");
  if (!input.trim()) return { prefix: "", query: "" };

  // Pure numbers or numbers separated by spaces -> do not open name dropdown
  if (/^\s*(?:(?:ยกเลิก|ลบ|เอาออก|ไม่เอา|cancel|cf|f)\s+)?\d+(?:[\s,/+-]+\d+)*\s*$/i.test(input)) {
    return { prefix: input, query: "" };
  }

  const m = input.match(PURE_CANCEL_OR_NUMBER_PREFIX_REGEX);
  if (!m) return { prefix: "", query: input.trim() };

  const cmdPrefix = m[1] || "";
  const numPrefix = m[2] || "";
  const tail = (m[3] || "").trim();

  // Ignore trailing shipping keywords after a space (e.g., "สมฤทธิ์ ส่ง")
  if (tail.includes(" ") && /(?:ส่ง|ฝาก|เก็บ|โอน|ปลายทาง|cod)/i.test(tail)) {
    return { prefix: input, query: "" };
  }

  return {
    prefix: `${cmdPrefix}${numPrefix}`,
    query: tail,
  };
}

/**
 * Filters customer directory entries matching `query` across nickname or `@handle`.
 */
export function filterCustomerSuggestions(directory, query, limit = 6) {
  const q = String(query || "").trim().toLowerCase();
  if (!q || !Array.isArray(directory) || directory.length === 0) return [];

  const startsWith = [];
  const contains = [];

  for (const item of directory) {
    const nameLower = item.name.toLowerCase();
    const handleStarts = item.handles.some((h) => h.toLowerCase().startsWith(q));
    if (nameLower.startsWith(q) || handleStarts) {
      startsWith.push(item);
    } else if (item.searchBlob.includes(q)) {
      contains.push(item);
    }
    if (startsWith.length >= limit * 2 && contains.length >= limit) break;
  }

  return [...startsWith, ...contains].slice(0, limit);
}

/**
 * Replaces the active customer-name fragment in the Quick Command input with the chosen name.
 */
export function applyCustomerSuggestion(rawInput, selectedName) {
  const cleanName = String(selectedName || "").trim();
  if (!cleanName) return String(rawInput || "");
  const { prefix } = extractQuickCommandQuery(rawInput);
  if (!prefix) {
    // Name-first command (e.g. "สมฤ" -> "สมฤทธิ์ " so admin can type "ส่งเลย")
    return `${cleanName} `;
  }
  return `${prefix}${cleanName}`;
}
