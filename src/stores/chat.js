import { defineStore } from "pinia";
import { ref, reactive } from "vue";
import { ref as dbRef, onChildAdded, push, query, limitToLast, get, set, orderByKey, endBefore } from "firebase/database";
import { db } from "../composables/useFirebase";
import { useAudio } from "../composables/useAudio";
import { logger } from "../utils/logger";
import { useNicknameStore } from "./nickname";
import { useSystemStore } from "./system";
import { useBlacklistStore } from "./blacklist";
import { archiveChatEntries, getAllChatEntries, clearChatEntries } from "../utils/chatIdb";
import { extractAdminCustomerName } from "../utils/chatParserUtils";

export function isPriceAnnouncementMessage(m) {
  if (!m) return false;
  return (
    m.type === "price_update" ||
    m.id?.startsWith("ai-price-") ||
    m.id?.startsWith("voice-price-") ||
    m.text?.includes("[AI ตั้งราคา]") ||
    m.realName === "AI ระบบเสียง" ||
    m.authorName === "AI ระบบเสียง" ||
    m.authorName === "ระบบตรวจจับราคา (AI)" ||
    m.authorName === "ระบบเสียงสด (AI)" ||
    m.displayName === "ตรวจจับราคา 🎙️" ||
    m.displayName === "ตั้งราคาอัตโนมัติ 💰" ||
    m.detectionMethod === "realtime-live-ai" ||
    m.detectionMethod === "voice-price-extractor" ||
    m.uid === "voice-chat-uid" ||
    (m.uid && typeof m.uid === "string" && m.uid.includes("voice-chat"))
  );
}

export const useChatStore = defineStore("chat", () => {
  const MAX_MESSAGES = 500;
  const MAX_SEEN_IDS = 2000;
  const MAX_FULL_LOG = 3000; // ✅ RAM buffer cap: ป้องกัน fullChatLog ล้น Heap

  const messages = reactive([]); // ✅ reactive array สำหรับแสดงผล UI
  const seenMessageIds = ref({});
  const seenKeyQueue = []; // ✅ FIFO Queue สำหรับ tracking key โดยไม่ต้องเรียก Object.keys() ซ้ำๆ
  const fullChatLog = ref([]);
  const streamStartTime = ref(null);
  const streamVideoId = ref(null);
  const unreadCollapsedCount = ref(0); // ✅ จำนวนข้อความใหม่ขณะซ่อนช่องแชท

  function resetUnreadCollapsed() {
    unreadCollapsedCount.value = 0;
  }

  // ✅ Firebase sync state
  let currentChatListener = null;
  let currentVideoId = null;

  function addMessage(message) {
    if (seenMessageIds.value[message.id]) {
      logger.debug("Duplicate message skipped:", message.id);
      return;
    }

    // 🔇 Silent Price Update Guard: Do not display price update announcements in chat
    if (isPriceAnnouncementMessage(message)) {
      seenMessageIds.value[message.id] = true;
      return;
    }

    // ✅ Resolve current nickname dynamically from nicknameStore (without clobbering Admin Proxy or auto-learned names)
    if (!message.proxyCustomerName && !message.isAdminNote) {
      try {
        const nicknameStore = useNicknameStore();
        const lookupReal = message.realName || message.authorName;
        if (nicknameStore.hasNickname(message.uid, lookupReal)) {
          const resolved = nicknameStore.getNickname(message.uid, lookupReal);
          if (resolved) {
            message.displayName = resolved;
          }
        }
      } catch (e) {
        // Store not ready
      }
    }

    // ✅ Sanitize proxyCustomerName if it accidentally contains action command phrases
    if (message.proxyCustomerName) {
      const cleaned = extractAdminCustomerName(message.proxyCustomerName);
      if (cleaned) {
        message.proxyCustomerName = cleaned;
      }
    }

    seenMessageIds.value[message.id] = true;
    seenKeyQueue.push(message.id);

    // ✅ Memory safety: trim seen IDs cache without expensive Object.keys allocations
    if (seenKeyQueue.length > MAX_SEEN_IDS + 200) {
      const keysToRemove = seenKeyQueue.splice(0, seenKeyQueue.length - MAX_SEEN_IDS);
      for (let i = 0; i < keysToRemove.length; i++) {
        delete seenMessageIds.value[keysToRemove[i]];
      }
    }

    messages.push(message); // ✅ Push เข้า reactive array

    // ✅ Memory safety: trim old messages to prevent unbounded growth during long streams
    if (messages.length > MAX_MESSAGES) {
      messages.splice(0, messages.length - MAX_MESSAGES);
    }

    // ✅ Track unread messages when chat panel is collapsed
    try {
      const systemStore = useSystemStore();
      if (systemStore.isChatCollapsed) {
        unreadCollapsedCount.value++;
      }
    } catch (e) {
      // Store not ready
    }

    const textSnippet = message.text ? (message.text.length > 30 ? message.text.substring(0, 30) + "..." : message.text) : "(empty)";
    logger.chat(`Message added from ${message.authorName || "System"}: "${textSnippet}" (Total: ${messages.length})`);

    // Log for CSV
    const logEntry = {
      id: message.id,
      author: message.authorName,
      comment: message.text,
      videoTime: calculateVideoTime(message.timestamp),
      messageTime: new Date(message.timestamp).toLocaleString("en-US"),
      // ✅ Raw fields สำหรับ HistoryModal และ IDB export
      displayName: message.displayName || message.authorName,
      realName: message.realName || message.displayName || message.authorName,
      text: message.text,
      timestamp: message.timestamp,
    };
    fullChatLog.value.push(logEntry);

    // ✅ Phase 1.1: Archive-then-trim — persist to IndexedDB BEFORE removing from RAM
    // การ export CSV จะอ่านจากทั้ง RAM + IndexedDB ทำให้ได้ข้อมูลครบ 100%
    if (fullChatLog.value.length > MAX_FULL_LOG) {
      const trimCount = fullChatLog.value.length - MAX_FULL_LOG;
      const entriesToArchive = fullChatLog.value.slice(0, trimCount);

      // Background async — ไม่ block main thread
      if (currentVideoId && entriesToArchive.length > 0) {
        archiveChatEntries(currentVideoId, entriesToArchive).catch(() => {});
      }

      fullChatLog.value.splice(0, trimCount);
    }
  }

  function calculateVideoTime(timestamp, start = streamStartTime.value) {
    if (!start) return "0:00";
    const diffMs = timestamp - start;
    if (diffMs < 0) return "0:00";

    const totalSeconds = Math.floor(diffMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds
        .toString()
        .padStart(2, "0")}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  }

  function clearChat(options = {}) {
    const { clearIdb = true } = options || {};
    messages.splice(0); // Clear UI messages
    seenMessageIds.value = {}; // Clear deduplication cache
    seenKeyQueue.length = 0; // Clear FIFO tracking queue
    fullChatLog.value = []; // ✅ Clear RAM log
    streamStartTime.value = null; // ✅ Reset Timer

    // ✅ Only clear IndexedDB archive on explicit user clear (NEVER wipe previous session archive when switching videos)
    if (clearIdb && currentVideoId) {
      clearChatEntries(currentVideoId).catch(() => {});
    }

    logger.chat("Chat & Logs cleared completely");
  }

  /**
   * ✅ Download CSV ที่รวมข้อมูลจาก RAM + IndexedDB archive
   * เพื่อให้ได้ข้อมูลครบ 100% แม้ session ยาวจนมีการ trim
   * @param {string} videoId
   */
  async function buildChatCSV(videoId) {
    const targetVideoId = videoId || currentVideoId;

    // 1. ดึงจาก RAM (เฉพาะเมื่อเป็น session เดียวกัน ป้องกันแชทปนข้ามไลฟ์)
    const inMemory = !videoId || videoId === currentVideoId ? [...fullChatLog.value] : [];

    // 2. ดึงจาก IndexedDB archive (ข้อความที่ถูก trim ออกไปแล้ว)
    const archived = typeof indexedDB !== "undefined" ? await getAllChatEntries(targetVideoId).catch(() => []) : [];

    const serverRows = [];
    const start = streamVideoId.value === targetVideoId ? streamStartTime.value : null;
    try {
      const chat = dbRef(db, `chats/${targetVideoId}`);
      const origin = start || (await get(dbRef(db, `history/${targetVideoId}/timestamp`))).val();
      let before = null;
      while (true) {
        const page = await get(query(chat, orderByKey(), ...(before ? [endBefore(before)] : []), limitToLast(500)));
        let count = 0;
        page.forEach(child => {
          if (count++ === 0) before = child.key;
          const msg = child.val();
          if (!msg || isPriceAnnouncementMessage(msg)) return;
          serverRows.push({
            id: msg.id || child.key, author: msg.authorName || msg.displayName,
            comment: msg.text, timestamp: msg.timestamp, videoTime: calculateVideoTime(msg.timestamp, origin),
            messageTime: new Date(msg.timestamp).toLocaleString("en-US"),
          });
        });
        if (count < 500) break;
      }
    } catch (error) {
      logger.warn("Incomplete chat export", error);
      if (!window.confirm("โหลดแชทย้อนหลังไม่ครบ ต้องการดาวน์โหลดเฉพาะข้อมูลที่มีหรือไม่")) return;
    }

    // 3. Merge by ID with the persisted session taking precedence.
    const seen = new Set();
    const merged = [...serverRows, ...inMemory, ...archived].filter((row) => {
      if (!row.id || seen.has(row.id)) return false;
      seen.add(row.id);
      return true;
    });

    // 4. Sort by timestamp ascending
    merged.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));

    if (merged.length === 0) {
      alert("ไม่มีข้อมูลแชท");
      return;
    }

    // 5. Generate CSV
    let csvContent = "\uFEFF\"Id\",\"Author name\",\"Comment\",\"Video time\",\"Message time\"\n";

    merged.forEach((row) => {
      const safeId = row.id ? String(row.id).replace(/"/g, '""') : "";
      const safeComment = row.comment ? String(row.comment).replace(/"/g, '""') : "";
      const safeAuthor = row.author ? String(row.author).replace(/"/g, '""') : "";
      const safeVideoTime = row.videoTime ? String(row.videoTime).replace(/"/g, '""') : "";
      const safeMessageTime = row.messageTime ? String(row.messageTime).replace(/"/g, '""') : "";

      csvContent += `"${safeId}","${safeAuthor}","${safeComment}","${safeVideoTime}","${safeMessageTime}"\n`;
    });

    return csvContent;
  }

  async function downloadChatCSV(videoId) {
    const targetVideoId = videoId || currentVideoId;
    const csvContent = await buildChatCSV(targetVideoId);
    if (!csvContent) return;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `chat_log_${targetVideoId || "export"}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /**
   * ✅ Sync chat messages from Firebase in real-time
   * Phase 2.4: ใช้ limitToLast(200) เพื่อป้องกัน Reconnect Storm
   * @param {string} videoId - The video ID to sync chats from
   * @returns {Function} Cleanup function to remove listener
   */
  function syncFromFirebase(videoId) {
    if (!videoId) {
      logger.warn("No videoId provided for chat sync");
      return;
    }

    // Clean up previous listener first
    if (currentChatListener) {
      logger.firebase(`Cleaning up old chat listener for ${currentVideoId}`);
      currentChatListener();
      currentChatListener = null;
    }

    // ✅ Auto-Clear RAM only when switching videos (preserve previous video's IndexedDB archive for CSV recovery)
    if (currentVideoId && currentVideoId !== videoId) {
      logger.firebase(
        `Switching video from ${currentVideoId} to ${videoId}. Clearing in-memory chat...`,
      );
      const start = streamVideoId.value === videoId ? streamStartTime.value : null;
      clearChat({ clearIdb: false });
      streamStartTime.value = start;
    }

    currentVideoId = videoId;

    // ✅ Phase 2.4: limitToLast(200) — ป้องกัน Reconnect Storm
    // เมื่อเน็ตหลุดแล้วต่อใหม่ Firebase จะ deliver เฉพาะข้อความล่าสุด 200 รายการ
    // ไม่ทำให้ main thread freeze จากการ replay ข้อมูลหลักพัน
    const chatRef = dbRef(db, `chats/${videoId}`);
    const chatQuery = query(chatRef, limitToLast(200));

    logger.firebase(`Starting Firebase chat sync for: ${videoId} (limitToLast: 200)`);

    const syncStartTime = Date.now();

    // Listen for new chat messages
    const listener = onChildAdded(chatQuery, (snapshot) => {
      const messageData = snapshot.val();
      if (messageData) {
        // 🔇 Silent Price Update Guard: Never show in chat and never play audio (TTS/SFX)
        if (isPriceAnnouncementMessage(messageData)) {
          seenMessageIds.value[messageData.id] = true;
          return;
        }

        const isNew = !seenMessageIds.value[messageData.id];
        if (!isNew) {
          return;
        }

        if (snapshot.key) {
          messageData._firebaseKey = snapshot.key;
        }

        // Add message through the existing addMessage function
        // This handles deduplication and logging
        addMessage(messageData);

        // ✅ 🛡️ Blacklist Guard: Never play audio (TTS/SFX) for banned users (check BOTH realName and displayName)
        let isUserBanned = messageData.isBanned || messageData.type === "banned";
        if (!isUserBanned) {
          try {
            const blacklistStore = useBlacklistStore();
            const rawReal = messageData.realName || messageData.authorName;
            if (
              blacklistStore.isBanned(messageData.uid, rawReal) ||
              (messageData.displayName && blacklistStore.isBanned(messageData.uid, messageData.displayName))
            ) {
              isUserBanned = true;
            }
          } catch (e) {}
        }

        // ✅ Play audio for NEW messages in real-time across all connected devices (Bypassed if banned)
        if (isNew && !isUserBanned && messageData.timestamp >= syncStartTime - 5000) {
          const isVoiceChat = messageData.uid === "voice-chat-uid" || (messageData.uid && typeof messageData.uid === "string" && messageData.uid.includes("voice-chat"));

          // 🔇 Voice chats & price announcements must NEVER play audio (neither SFX nor TTS)
          if (isVoiceChat || isPriceAnnouncementMessage(messageData)) {
            return;
          }

          const { queueAudio } = useAudio();

          // ✅ Never skip reading: use ttsText if available and non-empty, otherwise fallback to message text
          let textToRead = (messageData.ttsText !== undefined && messageData.ttsText !== null && messageData.ttsText !== "")
            ? messageData.ttsText
            : (messageData.text || "");

          queueAudio(messageData.sfxType, messageData.phoneticName, textToRead);
        }
      }
    });

    // Store listener for cleanup
    currentChatListener = listener;

    // Return cleanup function
    return () => {
      logger.firebase(`Cleaning up chat listener for ${videoId}`);
      listener();
      if (currentChatListener === listener) {
        currentChatListener = null;
      }
    };
  }

  /**
   * ✅ Send a new message to Firebase
   * @param {string} videoId - The video ID to save the chat under
   * @param {Object} messageData - The full message object
   * @returns {Promise} Resolves when the message is successfully pushed
   */
  async function sendMessageToFirebase(videoId, messageData) {
    if (!videoId) {
      logger.warn("Cannot send message: No videoId provided");
      return;
    }

    const entry = push(dbRef(db, `chats/${videoId}`));
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        await set(entry, messageData);
        return;
      } catch (error) {
        if (attempt === 2 || currentVideoId !== videoId) throw error;
        await new Promise(resolve => setTimeout(resolve, 300 * 2 ** attempt));
        if (currentVideoId !== videoId) throw error;
      }
    }
  }

  return {
    messages,
    seenMessageIds, // ✅ Export seenMessageIds to check for duplicate processing
    fullChatLog,
    streamStartTime,
    streamVideoId,
    addMessage,
    clearChat,
    buildChatCSV,
    downloadChatCSV,
    syncFromFirebase,
    sendMessageToFirebase,
    unreadCollapsedCount, // ✅ Export
    resetUnreadCollapsed, // ✅ Export
  };
});
