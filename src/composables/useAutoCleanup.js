import { ref } from "vue";
import { ref as dbRef, get, query, orderByChild, endAt } from "firebase/database";
import { db } from "../composables/useFirebase";
import { useSystemStore } from "../stores/system";
import { useAuthStore } from "../stores/auth";
import { CONSTANTS } from "../config/constants";
import { logger } from "../utils/logger";

import { historyCutoff, deleteSessions } from "../utils/historyCleanup";

export function useAutoCleanup() {
    const systemStore = useSystemStore();
    const authStore = useAuthStore();
    const isCleaning = ref(false);

    async function initAutoCleanup() {
        // 1. Safety Check: Run only for authenticated Firebase Admins
        if (!authStore.isAuthenticated) {
            return;
        }

        // 2. Delay to avoid network contention at startup
        logger.debug(`Auto Cleanup: Waiting ${CONSTANTS.CLEANUP.STARTUP_DELAY_MS / 1000}s before check...`);
        const timerId = setTimeout(async () => {
            await performCleanup();
        }, CONSTANTS.CLEANUP.STARTUP_DELAY_MS);

        return () => clearTimeout(timerId);
    }

    async function performCleanup() {
        if (isCleaning.value) return;
        isCleaning.value = true;

        try {
            logger.system("Auto Cleanup: Checking for old chats...");

            // 3. Calculate Cutoff Date
            const cutoffTimestamp = historyCutoff();

            // 4. Query 'history' node for old videos (with graceful fallback if '.indexOn: timestamp' is not deployed yet)
            const historyRef = dbRef(db, "history");
            let snapshot;
            try {
                const oldHistoryQuery = query(historyRef, orderByChild("timestamp"), endAt(cutoffTimestamp));
                snapshot = await get(oldHistoryQuery);
            } catch (queryErr) {
                const errMsg = String(queryErr?.message || queryErr || "");
                if (errMsg.includes("Index not defined")) {
                    logger.debug("Auto Cleanup: '/history' timestamp index not deployed yet; falling back to client-side filter.");
                    snapshot = await get(historyRef);
                } else {
                    throw queryErr;
                }
            }

            if (!snapshot.exists()) {
                logger.system("Auto Cleanup: No old history found.");
                return;
            }

            const ids = [];
            snapshot.forEach(child => {
                const date = child.val()?.timestamp;
                if (typeof date === "number" && date > 0 && date < cutoffTimestamp) ids.push(child.key);
            });
            if (!authStore.isAuthenticated) return;
            const removed = await deleteSessions(ids, () => systemStore.currentVideoId);
            logger.system(`Auto Cleanup: Removed ${removed.length} expired sessions.`);
        } catch (error) {
            logger.error("Auto Cleanup Error:", error);
        } finally {
            isCleaning.value = false;
        }
    }

    return { initAutoCleanup };
}
