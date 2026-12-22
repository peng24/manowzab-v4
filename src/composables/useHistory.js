import { ref } from "vue";
import { ref as dbRef, get, set, remove, child, update } from "firebase/database";
import { db } from "./useFirebase";
import { extractPreservedProductFields } from "../utils/productImageUtils";
import { isPriceAnnouncementMessage } from "../stores/chat";
import { useNicknameStore } from "../stores/nickname";
import { useSystemStore } from "../stores/system";
import { resolveStoredProxyName } from "../utils/chatDisplayUtils";
import { logger } from "../utils/logger";

import { stockTotals } from '../utils/stockTotals';
import { protectedSessions, historyCutoff, deleteSessions } from "../utils/historyCleanup";

export function useHistory() {
    const historyList = ref([]);
    const isLoading = ref(false);

    /**
     * Fetch History List
     * Query: history/{videoId} (Ordered by timestamp desc in client)
     */
    async function fetchHistoryList() {
        isLoading.value = true;
        historyList.value = [];

        try {
            const historyRef = dbRef(db, "history");
            const snapshot = await get(historyRef);

            if (snapshot.exists()) {
                const data = snapshot.val();
                // Convert object to array
                const list = Object.keys(data).map((key) => ({
                    videoId: key,
                    ...data[key],
                }));

                // Sort by timestamp Descending (Newest first)
                // Ensure timestamp exists, otherwise use 0
                list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

                historyList.value = list;
            }
        } catch (error) {
            console.error("❌ Fetch History Error:", error);
        } finally {
            isLoading.value = false;
        }
    }

    /**
     * Fetch Details for a specific Live (from stock node)
     * @param {string} videoId 
     * @returns {Promise<Object>} Object of orders/stock items
     */
    async function fetchHistoryDetails(videoId) {
        const getFallbackSize = () => {
            try {
                const parsed = parseInt(localStorage.getItem("lastStockSize"), 10);
                if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 300) return parsed;
            } catch {
                /* ignore */
            }
            return 50;
        };
        if (!videoId) return { orders: {}, stockSize: getFallbackSize() };
        
        try {
            const stockRef = dbRef(db, `stock/${videoId}`);
            const sizeRef = dbRef(db, `settings/${videoId}/stockSize`);
            const defaultSizeRef = dbRef(db, "settings/defaultStockSize");

            const [stockSnap, sizeSnap, defaultSizeSnap] = await Promise.all([
                get(stockRef),
                get(sizeRef),
                get(defaultSizeRef),
            ]);

            const parsedDefault = defaultSizeSnap.exists() ? parseInt(defaultSizeSnap.val(), 10) : NaN;
            const fallbackSize = Number.isFinite(parsedDefault) && parsedDefault >= 1
                ? Math.min(parsedDefault, 300)
                : getFallbackSize();
            
            return {
                orders: stockSnap.exists() ? stockSnap.val() : {},
                stockSize: sizeSnap.exists() ? sizeSnap.val() : fallbackSize
            };
        } catch (error) {
            console.error("❌ Fetch History Details Error:", error);
            return { orders: {}, stockSize: getFallbackSize() };
        }
    }

    /**
     * Fetch Historical Chat Messages for a specific Live (from chats/{videoId})
     * Filters out silent AI price announcements and sorts chronologically.
     * @param {string} videoId
     * @returns {Promise<Array>} Sorted chat message array
     */
    async function fetchHistoryChats(videoId) {
        if (!videoId) return [];

        try {
            const snap = await get(dbRef(db, `chats/${videoId}`));
            if (!snap.exists()) return [];

            const raw = snap.val() || {};
            let nicknameStore = null;
            try {
                nicknameStore = useNicknameStore();
            } catch (e) {
                nicknameStore = null;
            }

            const list = [];
            Object.entries(raw).forEach(([fbKey, msg]) => {
                if (!msg || typeof msg !== "object") return;
                if (isPriceAnnouncementMessage(msg)) return;

                const entry = {
                    id: msg.id || fbKey,
                    ...msg,
                };

                if (nicknameStore && !entry.proxyCustomerName && !entry.isAdminNote) {
                    const lookupReal = entry.realName || entry.authorName;
                    if (nicknameStore.hasNickname(entry.uid, lookupReal)) {
                        const resolved = nicknameStore.getNickname(entry.uid, lookupReal);
                        if (resolved) {
                            entry.displayName = resolved;
                        }
                    }
                }

                const cleanedProxy = resolveStoredProxyName(entry);
                if (cleanedProxy) {
                    entry.proxyCustomerName = cleanedProxy;
                }

                list.push(entry);
            });

            list.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
            return list;
        } catch (error) {
            console.error("❌ Fetch History Chats Error:", error);
            return [];
        }
    }

    /**
     * Update History Item (Edit/Clear)
     * @param {string} videoId 
     * @param {string|number} itemId 
     * @param {Object|null} data - { owner, price, ... } or null to clear owner
     */
    async function updateHistoryItem(videoId, itemId, data) {
        if (!videoId || !itemId) return;

        try {
            const itemRef = dbRef(db, `stock/${videoId}/${itemId}`);
            
            if (data) {
                // Update existing or set new
                // We use 'update' to merge, but ensuring crucial fields
                const updateData = {
                    ...data,
                    updatedAt: Date.now() // Track edit time
                };
                // If it's a new owned entry (was empty), ensure time exists if not provided
                if (data.owner && !updateData.time) updateData.time = Date.now();
                
                await update(itemRef, updateData);
            } else {
                // Clear Owner while preserving AI-synced price, details, and R2 product images if present
                const existingSnap = await get(itemRef);
                const existing = existingSnap.exists() ? existingSnap.val() : null;
                const preserved = extractPreservedProductFields(existing);
                if (Object.keys(preserved).length > 0) {
                    await set(itemRef, preserved);
                } else {
                    await remove(itemRef);
                }
            }
        } catch (error) {
            console.error("❌ Update Item Error:", error);
            throw error;
        }
    }

    /**
     * Update and persist the live stream title for a historical session.
     * @param {string} videoId
     * @param {string} newTitle
     * @returns {Promise<string|null>}
     */
    async function updateHistoryTitle(videoId, newTitle) {
        const cleanTitle = typeof newTitle === "string" ? newTitle.trim() : "";
        if (!videoId || !cleanTitle) return null;

        await update(dbRef(db, `history/${videoId}`), {
            title: cleanTitle,
            lastUpdated: Date.now(),
        });

        const existing = historyList.value.find((item) => item.videoId === videoId);
        if (existing) {
            existing.title = cleanTitle;
        }
        return cleanTitle;
    }

    /**
     * Fetch official live stream title and start timestamp from YouTube Data API v3.
     * @param {string} videoId
     * @returns {Promise<{title: string, timestamp: number|null}|null>}
     */
    async function fetchYouTubeVideoTitle(videoId) {
        if (!videoId || videoId === "demo") return null;
        const rawKeys = import.meta.env.VITE_YOUTUBE_API_KEYS || "";
        const apiKeys = rawKeys.split(",").map((k) => k.trim()).filter(Boolean);
        if (apiKeys.length === 0 || typeof fetch !== "function") return null;

        for (const key of apiKeys) {
            try {
                const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,liveStreamingDetails&id=${encodeURIComponent(videoId)}&key=${encodeURIComponent(key)}`;
                const res = await fetch(url);
                if (!res.ok) continue;
                const data = await res.json();
                const item = data?.items?.[0];
                const ytTitle = (item?.snippet?.title || "").trim();
                if (!ytTitle) return null;

                const actualStartMs = item?.liveStreamingDetails?.actualStartTime
                    ? new Date(item.liveStreamingDetails.actualStartTime).getTime()
                    : NaN;
                const publishedMs = item?.snippet?.publishedAt
                    ? new Date(item.snippet.publishedAt).getTime()
                    : NaN;
                const resolvedTs =
                    Number.isFinite(actualStartMs) && actualStartMs > 0
                        ? actualStartMs
                        : (Number.isFinite(publishedMs) && publishedMs > 0 ? publishedMs : null);

                return { title: ytTitle, timestamp: resolvedTs };
            } catch (err) {
                continue;
            }
        }
        return null;
    }

    /**
     * Fetch title from YouTube and persist into history/{videoId} non-destructively.
     * Preserves existing timestamp and totals.
     * @param {string} videoId
     * @returns {Promise<{title: string, timestamp: number|null}|null>}
     */
    async function syncMissingHistoryTitle(videoId) {
        const meta = await fetchYouTubeVideoTitle(videoId);
        if (!meta || !meta.title) return null;

        const historyRef = dbRef(db, `history/${videoId}`);
        const snap = await get(historyRef);
        const existing = snap.exists() ? snap.val() : null;

        const payload = {
            title: meta.title,
            lastUpdated: Date.now(),
        };
        if ((!existing || !existing.timestamp) && meta.timestamp) {
            payload.timestamp = meta.timestamp;
        }
        await update(historyRef, payload);

        const target = historyList.value.find((item) => item.videoId === videoId);
        if (target) {
            target.title = meta.title;
            if (!target.timestamp && payload.timestamp) {
                target.timestamp = payload.timestamp;
            }
        }
        return {
            title: meta.title,
            timestamp: target?.timestamp || payload.timestamp || null,
        };
    }

    /**
     * Delete History
     * Removes from both 'history/' and 'chats/' nodes
     */
    /**
     * Delete History
     * Removes all nodes associated with a videoId cleanly (no orphaned data)
     */
    async function deleteHistory(videoId) {
        const deleted = await deleteSessions([videoId], () => useSystemStore().currentVideoId, false);
        if (!deleted.length) throw new Error("ไลฟ์นี้กำลังเปิดอยู่หรือยังมีสินค้าค้างส่ง");
        await fetchHistoryList();
    }

    /**
     * Get preview of history items older than 3 months (90 days)
     * @returns {Promise<Object>} Preview details
     */
    async function getCleanupPreview() {
        const cutoff = historyCutoff();
        const protectedIds = await protectedSessions();
        
        // Ensure historyList is up to date
        await fetchHistoryList();
        
        const totalLives = historyList.value.length;
        let activeVid = "";
        try {
            activeVid = useSystemStore()?.currentVideoId || "";
        } catch {
            activeVid = "";
        }
        const olderLives = historyList.value.filter(
            item =>
                typeof item.timestamp === "number" &&
                item.timestamp > 0 &&
                item.timestamp < cutoff && !protectedIds.has(item.videoId) &&
                item.videoId &&
                item.videoId !== activeVid
        );
        const olderLivesCount = olderLives.length;
        
        let totalBytes = 0;
        
        if (olderLivesCount > 0) {
            // Fetch size details in parallel
            const sizePromises = olderLives.map(async (item) => {
                const vid = item.videoId;
                let bytes = 0;
                try {
                    const [historySnap, chatsSnap, stockSnap, settingsSnap, voiceSnap, shippingSnap] = await Promise.all([
                        get(dbRef(db, `history/${vid}`)).catch(() => null),
                        get(dbRef(db, `chats/${vid}`)).catch(() => null),
                        get(dbRef(db, `stock/${vid}`)).catch(() => null),
                        get(dbRef(db, `settings/${vid}`)).catch(() => null),
                        get(dbRef(db, `voice_chats/${vid}`)).catch(() => null),
                        get(dbRef(db, `system/shipping/${vid}`)).catch(() => null)
                    ]);
                    
                    if (historySnap?.exists()) bytes += JSON.stringify(historySnap.val()).length;
                    if (chatsSnap?.exists()) bytes += JSON.stringify(chatsSnap.val()).length;
                    if (stockSnap?.exists()) bytes += JSON.stringify(stockSnap.val()).length;
                    if (settingsSnap?.exists()) bytes += JSON.stringify(settingsSnap.val()).length;
                    if (voiceSnap?.exists()) bytes += JSON.stringify(voiceSnap.val()).length;
                    if (shippingSnap?.exists()) bytes += JSON.stringify(shippingSnap.val()).length;
                } catch (err) {
                    console.error(`Error estimating size for video ${vid}:`, err);
                }
                return bytes;
            });
            
            const sizes = await Promise.all(sizePromises);
            totalBytes = sizes.reduce((sum, size) => sum + size, 0);
        }
        
        return {
            totalLives,
            olderLivesCount,
            olderLives,
            estimatedSizeInBytes: totalBytes
        };
    }

    /**
     * Delete multiple history sessions cleanly
     * @param {Array<string>} videoIds 
     */
    async function deleteMultipleHistory(videoIds) {
        if (!Array.isArray(videoIds) || !videoIds.length) return;
        const removed = await deleteSessions(videoIds, () => useSystemStore().currentVideoId);
        await fetchHistoryList();
        return removed;
    }

    /**
     * Recalculate Totals for ALL history items (Batch Fix)
     */
    async function recalculateAllHistory() {
        if (!historyList.value.length) return;
        
        isLoading.value = true;
        try {
            for (const item of historyList.value) {
                const stockRef = dbRef(db, `stock/${item.videoId}`);
                const snap = await get(stockRef);
                
                if (snap.exists()) {
                    const stockData = snap.val();
                    const { totalSales, soldCount: totalItems } = stockTotals(stockData);

                    // Update History Node
                    await update(dbRef(db, `history/${item.videoId}`), {
                        totalSales,
                        totalItems
                    });
                }
            }
            // Refresh list
            await fetchHistoryList();
            return true;
        } catch (error) {
            console.error("❌ Recalculate Error:", error);
            throw error;
        } finally {
            isLoading.value = false;
        }
    }

    return {
        historyList,
        isLoading,
        fetchHistoryList,
        fetchHistoryDetails,
        fetchHistoryChats,
        updateHistoryItem,
        updateHistoryTitle,
        fetchYouTubeVideoTitle,
        syncMissingHistoryTitle,
        deleteHistory,
        getCleanupPreview, // ✅ Export
        deleteMultipleHistory, // ✅ Export
        recalculateAllHistory // ✅ Export
    };
}
