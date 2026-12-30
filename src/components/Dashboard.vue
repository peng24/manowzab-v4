<template>
  <div class="dashboard-overlay" @click.self="$emit('close')">
    <div class="dashboard-content">
      <div class="dashboard-header">
        <div class="dash-title">🚚 คิวจัดส่ง (รอบปัจจุบัน)</div>
        <div style="display: flex; gap: 8px; align-items: center;">
          <button class="btn btn-shipping-mgr" @click="syncAllToDelivery" title="Sync ทุกคนไป Shipping Manager">
            📦 Sync All
          </button>
          <button class="btn btn-dark" @click="$emit('close')">ปิด</button>
        </div>
      </div>

      <!-- Sales Stats Section -->
      <div class="stats-section">
        <div class="stat-card">
          <div class="stat-value-row">
            <span class="stat-label-inline">ขายแล้ว:</span>
            <span class="main-number">{{ totalCF }}/{{ totalItems }}</span>
            
            <div class="progress-track">
              <div class="progress-fill" :style="{ width: percentage + '%' }">
                <div class="shimmer"></div>
              </div>
            </div>
            
            <div class="percent-text" :class="percentageColorClass">
              {{ Math.round(percentage) }}% {{ motivationalEmoji }}
            </div>
          </div>
        </div>
      </div>

      <div style="overflow-x: auto; flex: 1">
        <table class="shipping-table">
          <thead>
            <tr>
              <th>ลำดับ</th>
              <th>ลูกค้า (แก้ไขได้)</th>
              <th>แชท</th>
              <th>รายการ</th>
              <th>ราคารวม</th>
              <th>จัดการ</th>
            </tr>
          </thead>
          <tbody>
            <!-- Add Customer Row -->
            <tr v-if="notReadyCustomers.length > 0">
              <td
                colspan="6"
                style="text-align: center; padding: 10px; background: #2a2a2a"
              >
                <div
                  style="
                    display: flex;
                    gap: 10px;
                    justify-content: center;
                    align-items: center;
                  "
                >
                  <i class="fa-solid fa-user-plus"></i>
                  <select
                    v-model="selectedCustomer"
                    style="
                      padding: 5px;
                      border-radius: 4px;
                      background: #444;
                      color: #fff;
                      border: 1px solid #555;
                      max-width: 200px;
                    "
                  >
                    <option value="">-- เลือกลูกค้าเพื่อส่งของ --</option>
                    <option
                      v-for="customer in notReadyCustomers"
                      :key="customer.uid"
                      :value="customer.uid"
                    >
                      {{ customer.name }} ({{ customer.itemCount }} รายการ)
                    </option>
                  </select>
                  <button
                    class="btn btn-success"
                    @click="addToShipping"
                    style="padding: 4px 10px; font-size: 0.9em"
                    :disabled="!selectedCustomer"
                  >
                    เพิ่ม
                  </button>
                </div>
              </td>
            </tr>

            <!-- Empty State -->
            <tr
              v-if="shippingList.length === 0 && notReadyCustomers.length === 0"
            >
              <td
                colspan="6"
                style="text-align: center; color: #888; padding: 20px"
              >
                ยังไม่มีรายการที่แจ้งพร้อมส่ง
              </td>
            </tr>

            <!-- Shipping List -->
            <tr v-for="(item, index) in shippingList" :key="item.uid">
              <td>{{ index + 1 }}</td>
              <td>
                <div style="display: flex; align-items: center; gap: 6px;">
                  <CustomerTierBadge
                    v-if="getDashCustomerTier(item)"
                    :tier="getDashCustomerTier(item)"
                    :tooltip="getDashCustomerTierTooltip(item)"
                    size="md"
                  />
                  <input
                    class="edit-input"
                    :class="{ 'unsaved-owner': isUnsavedOwner(item.editableName) }"
                    v-model="item.editableName"
                    @change="updateCustomerName(item.uid, item.editableName)"
                    placeholder="พิมพ์ชื่อแล้ว Enter"
                  />
                  <span
                    class="booking-badge"
                    v-if="item.bookingCount > 0"
                    :title="`จองได้ ${item.bookingCount} ตัว`"
                  >
                    👗 {{ item.bookingCount }} ตัว
                  </span>
                </div>
              </td>
              <td style="text-align: center">
                <button
                  class="btn-icon-chat"
                  @click="openChatHistory(item.uid, item)"
                  title="ดูประวัติแชท"
                >
                  <i class="fa-solid fa-comments"></i>
                </button>
              </td>
              <td style="font-size: 0.9em">{{ item.itemsText }}</td>
              <td style="color: #ffd700; font-weight: bold">
                ฿{{ item.totalPrice.toLocaleString() }}
              </td>
              <td style="text-align: center">
                <button
                  class="btn btn-dark"
                  style="
                    background: #d32f2f;
                    color: white;
                    padding: 4px 8px;
                    font-size: 0.8em;
                  "
                  @click="removeFromShipping(item.uid)"
                >
                  <i class="fa-solid fa-trash"></i>
                </button>
              </td>
            </tr>

            <!-- All Ready Message -->
            <tr
              v-if="shippingList.length > 0 && notReadyCustomers.length === 0"
            >
              <td
                colspan="6"
                style="text-align: center; color: #00e676; padding: 10px"
              >
                ✅ ลูกค้าทุกคนอยู่ในรายการส่งของแล้ว
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>

  <!-- Chat History Modal -->
  <div
    v-if="selectedChatUid"
    class="chat-history-modal"
    @click.self="selectedChatUid = null"
  >
    <div class="chat-history-content">
      <div class="chat-history-header">
        <div class="user-info">
          <img
            :src="
              selectedChatUser.avatar ||
              'https://www.gstatic.com/youtube/img/creator/avatars/sample_avatar.png'
            "
            class="avatar-small"
          />
          <div>
            <h3>{{ selectedChatUser.name }}</h3>
            <div class="sub-text">ประวัติแชทแจ้งโอน/ส่งของ</div>
          </div>
        </div>
        <button class="btn-close" @click="selectedChatUid = null">
          <i class="fa-solid fa-times"></i>
        </button>
      </div>

      <div class="chat-history-body" id="history-body">
        <div
          v-if="userChatHistory.length === 0"
          style="text-align: center; color: #555; margin-top: 50px"
        >
          - ไม่มีประวัติแชท -
        </div>
        <div
          v-for="(msg, index) in userChatHistory"
          :key="index"
          class="chat-bubble-row"
        >
          <div class="chat-bubble-time">
            {{ new Date(msg.timestamp).toLocaleTimeString("th-TH") }}
          </div>
          <div class="chat-bubble-text">{{ msg.text }}</div>
        </div>
      </div>

      <div class="chat-history-footer">
        <button class="btn-sync-chat" @click="syncChatFromMemory">
          <i class="fa-solid fa-rotate"></i> ดึงข้อความย้อนหลัง (Sync)
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { isOutstandingBooking } from "../utils/deliveryState";
import { ref, computed, onMounted, onUnmounted } from "vue";
import { useStockStore } from "../stores/stock";
import { useSystemStore } from "../stores/system";
import { useChatStore } from "../stores/chat";
import { useCustomerStore } from "../stores/customer";
import {
  getCustomerTierFromMeta,
  formatCustomerTierTooltip,
} from "../utils/customerTierUtils";
import CustomerTierBadge from "./CustomerTierBadge.vue";
import { ref as dbRef, onValue, update, push, get } from "firebase/database";
import { db } from "../composables/useFirebase";
import Swal from "sweetalert2";
import { channelIndex, isChannel } from "../utils/bookingIdentity";
import { syncDeliveryCustomerForOwner, normalizeCustomerName, isProxyUid, resolveDeliveryUid } from "../utils/deliverySync";
import { sanitizeDbKey } from "../utils/dbUtils";
import { findDuplicateNicknameOwner, suggestUniqueNickname } from "../utils/customerIdentityGuard";
import { logger } from "../utils/logger";

const emit = defineEmits(["close"]);

const stockStore = useStockStore();
const systemStore = useSystemStore();
const chatStore = useChatStore();
const customerStore = useCustomerStore();

function getDashCustomerTier(item) {
  const name = item?.editableName || item?.name || "";
  if (!name.trim()) return null;
  const meta = customerStore.getCustomerMetaByName(name.trim(), item?.uid);
  return getCustomerTierFromMeta(meta);
}

function getDashCustomerTierTooltip(item) {
  const name = item?.editableName || item?.name || "";
  if (!name.trim()) return "";
  const meta = customerStore.getCustomerMetaByName(name.trim(), item?.uid);
  return formatCustomerTierTooltip(meta);
}

const selectedCustomer = ref("");
const shippingData = ref({});
const savedNames = ref({});
const deliveryCustomers = ref({}); // 🆕 ข้อมูลลูกค้าจัดส่งทั้งหมด (รวมวันก่อนหน้า)

// Chat History State
const selectedChatUid = ref(null);
const selectedChatUser = ref({});
const userChatHistory = ref([]);
let historyScrollTimer = null;

// Calculate customer orders (Unify by normalized customer name so mixed proxy/UID bookings merge into 1 customer)
const deliveryByName = computed(() => Object.fromEntries(Object.values(deliveryCustomers.value)
  .filter(c => c?.name).map(c => [normalizeCustomerName(c.name), c])));

const customerOrders = computed(() => {
  const orders = {};
  const channels = channelIndex(stockStore.stockData, deliveryCustomers.value);

  Object.keys(stockStore.stockData).forEach((num) => {
    const item = stockStore.stockData[num];
    if (item && item.owner) {
      const normName = normalizeCustomerName(item.owner);
      const channel = isChannel(item.uid) ? item.uid : channels.get(normName);
      const delivery = channel ? deliveryCustomers.value[channel] : deliveryByName.value[normName];
      if (!isOutstandingBooking(delivery?.sessions?.[systemStore.currentVideoId], num, item)) return;
      const groupKey = channel || (normName ? `name:${sanitizeDbKey(normName)}` : `box-${num}`);

      if (!orders[groupKey]) {
        orders[groupKey] = {
          name: item.owner.trim(),
          uid: channel || ((item.uid && !isProxyUid(item.uid)) ? item.uid : groupKey),
          items: [],
          totalPrice: 0,
        };
      } else {
        // If this item has a real YouTube channel UID, prefer it
        if (item.uid && !isProxyUid(item.uid) && isProxyUid(orders[groupKey].uid)) {
          orders[groupKey].uid = item.uid;
        }
      }

      const price = item.price ? parseInt(item.price) : 0;
      orders[groupKey].items.push({ num, price });
      orders[groupKey].totalPrice += (isNaN(price) ? 0 : price);
    }
  });

  return orders;
});

// ✅ Helper: ค้นหา shipping ready status — รองรับทั้ง groupKey, uid และชื่อลูกค้า
function isShippingReady(currentShipping, groupKey, name) {
  if (!currentShipping) return false;
  // Direct match with groupKey
  if (currentShipping[groupKey]?.ready) return true;

  const order = customerOrders.value[groupKey];
  const uid = order?.uid;
  if (uid && currentShipping[uid]?.ready) return true;
  if (isChannel(uid)) return false;

  const normName = normalizeCustomerName(name);

  // Check if any key in currentShipping is marked ready for this customer
  return Object.keys(currentShipping).some((key) => {
    if (!currentShipping[key]?.ready) return false;
    if (uid && key === uid) return true;
    if (key === groupKey) return true;
    return Object.values(stockStore.stockData).some(
      (item) => item && normalizeCustomerName(item.owner) === normName && (item.uid === key || `name:${normalizeCustomerName(item.owner)}` === key)
    );
  });
}

// ✅ Helper: ค้นหา delivery_customers entry จาก UID หรือชื่อแบบ normalize (เฉพาะรายการที่ยังค้างส่ง)
function findDeliveryCustomer(uid, name) {
  const direct = deliveryCustomers.value[uid];
  if (direct && direct.status !== "done") return direct;
  if (isChannel(uid)) return null;

  const normName = normalizeCustomerName(name);
  if (normName) {
    return Object.values(deliveryCustomers.value).find(
      c => c && c.status !== "done" && normalizeCustomerName(c.name) === normName
    ) || null;
  }
  return null;
}

// Get ready customers (in shipping list)
const shippingList = computed(() => {
  const currentShipping = shippingData.value[systemStore.currentVideoId] || {};
  const videoId = systemStore.currentVideoId;

  return Object.keys(customerOrders.value)
    .filter((groupKey) => {
      const order = customerOrders.value[groupKey];
      return isShippingReady(currentShipping, groupKey, order.name);
    })
    .map((groupKey) => {
      const order = customerOrders.value[groupKey];
      const itemsText = order.items
        .map((i) => `#${i.num}${i.price > 0 ? `(${i.price})` : ""}`)
        .join(", ");

      // คำนวณจำนวนจองรวมจากวันอื่นๆ ที่ยังค้างส่งอยู่
      let bookingCount = order.items.length;
      const delCust = findDeliveryCustomer(order.uid, order.name);
      if (delCust && delCust.status !== "done") {
        const sessions = delCust.sessions || {};
        let pastCount = 0;
        Object.keys(sessions).forEach((vid) => {
          if (vid !== videoId) {
            const s = sessions[vid];
            if (s && s.status !== "done") {
              pastCount += s.count || 0;
            }
          }
        });
        bookingCount += pastCount;
      }

      const displayName =
        savedNames.value[order.uid]?.nick ||
        savedNames.value[groupKey]?.nick ||
        order.name;

      return {
        uid: groupKey,
        actualUid: order.uid,
        name: displayName,
        editableName: displayName,
        itemsText,
        totalPrice: order.totalPrice,
        bookingCount,
      };
    });
});

// Get not ready customers
const notReadyCustomers = computed(() => {
  const currentShipping = shippingData.value[systemStore.currentVideoId] || {};
  const videoId = systemStore.currentVideoId;

  return Object.keys(customerOrders.value)
    .filter((groupKey) => {
      const order = customerOrders.value[groupKey];
      return !isShippingReady(currentShipping, groupKey, order.name);
    })
    .map((groupKey) => {
      const order = customerOrders.value[groupKey];

      let bookingCount = order.items.length;
      const delCust = findDeliveryCustomer(order.uid, order.name);
      if (delCust && delCust.status !== "done") {
        const sessions = delCust.sessions || {};
        let pastCount = 0;
        Object.keys(sessions).forEach((vid) => {
          if (vid !== videoId) {
            const s = sessions[vid];
            if (s && s.status !== "done") {
              pastCount += s.count || 0;
            }
          }
        });
        bookingCount += pastCount;
      }

      const displayName =
        savedNames.value[order.uid]?.nick ||
        savedNames.value[groupKey]?.nick ||
        order.name;

      return {
        uid: groupKey,
        actualUid: order.uid,
        name: displayName,
        itemCount: bookingCount,
      };
    });
});

// Sales Stats
const totalCF = computed(() => {
  return Object.values(stockStore.stockData).filter(item => item?.owner).length;
});

const totalItems = computed(() => {
  return stockStore.stockSize || 0;
});

const percentage = computed(() => {
  if (totalItems.value === 0) return 0;
  return (totalCF.value / totalItems.value) * 100;
});

const motivationalEmoji = computed(() => {
  const pct = percentage.value;
  if (pct === 0) return "✌️";
  if (pct <= 20) return "✌️";
  if (pct <= 50) return "🔥";
  if (pct <= 80) return "🚀";
  return "💰";
});

const percentageColorClass = computed(() => {
  const pct = percentage.value;
  if (pct <= 20) return "color-low";
  if (pct <= 50) return "color-medium";
  if (pct <= 80) return "color-high";
  return "color-complete";
});

async function addToShipping() {
  if (!selectedCustomer.value) return;

  const groupKey = selectedCustomer.value;
  const order = customerOrders.value[groupKey];
  const videoId = systemStore.currentVideoId;

  // ✅ Resolve shipping uid: proxy keys ใช้ชื่อจริงเป็น key
  let shippingUid = order.uid || groupKey;
  if (isProxyGroupKey(shippingUid) || isProxyUid(shippingUid)) {
    try {
      shippingUid = await resolveDeliveryUid(shippingUid, order.name);
    } catch (error) {
      await Swal.fire({ icon: "warning", title: "ตรวจสอบรหัสลูกค้า", text: error.message });
      return;
    }
  }

  const customerName = savedNames.value[shippingUid]?.nick || savedNames.value[groupKey]?.nick || order.name;

  // 1. Mark ready in shipping (system/shipping)
  try {
    const safeShippingUid = sanitizeDbKey(shippingUid);
    const safeGroupKey = sanitizeDbKey(groupKey);
    const updates = {};
    if (safeShippingUid) {
      updates[`system/shipping/${videoId}/${safeShippingUid}/ready`] = true;
      updates[`system/shipping/${videoId}/${safeShippingUid}/timestamp`] = Date.now();
    }
    if (safeGroupKey && safeGroupKey !== safeShippingUid) {
      updates[`system/shipping/${videoId}/${safeGroupKey}/ready`] = true;
      updates[`system/shipping/${videoId}/${safeGroupKey}/timestamp`] = Date.now();
    }
    if (Object.keys(updates).length > 0) {
      await update(dbRef(db), updates);
    }
  } catch (err) {
    logger.warn("Shipping mark ready error:", err);
  }

  // 2. AUTO-SYNC to delivery_customers
  await syncCustomerToDelivery(shippingUid, customerName, order, videoId);

  Swal.fire({
    icon: "success",
    title: "เพิ่มลงรายการส่งของ + Sync แล้ว",
    text: `${customerName}: ${order.items.length} รายการ`,
    timer: 1500,
    showConfirmButton: false,
  });
  selectedCustomer.value = "";
}

// ✅ Helper: ตรวจว่า uid เป็น proxy group key หรือไม่
function isProxyGroupKey(uid) {
  return uid && uid.startsWith("name:");
}

// ✅ Auto-sync ลูกค้าคนเดียว
async function syncCustomerToDelivery(uid, name, order, videoId) {
  await syncDeliveryCustomerForOwner(name, uid, videoId, stockStore.stockData);
}

// ✅ Sync ทั้งรายการ shipping list ไป delivery_customers
async function syncAllToDelivery() {
  const videoId = systemStore.currentVideoId;
  if (!videoId) return;

  const list = shippingList.value;
  if (list.length === 0) {
    Swal.fire({ icon: "info", title: "ไม่มีลูกค้าใน shipping list", timer: 1500, showConfirmButton: false });
    return;
  }

  let count = 0;
  for (const item of list) {
    const order = customerOrders.value[item.uid];
    if (order) {
      await syncCustomerToDelivery(item.uid, item.name, order, videoId);
      count++;
    }
  }

  Swal.fire({
    icon: "success",
    title: `📦 Sync เสร็จ!`,
    text: `Sync ${count} คน ไป Shipping Manager แล้ว`,
    timer: 2000,
    showConfirmButton: false,
  });
}

function removeFromShipping(uid) {
  Swal.fire({
    title: "ลบออกจากรายการ?",
    text: "คุณต้องการลบลูกค้าคนนี้ออกจากรายการส่งของหรือไม่?",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "ลบ",
    cancelButtonText: "ยกเลิก",
    confirmButtonColor: "#d32f2f",
  }).then((result) => {
    if (result.isConfirmed) {
      const order = customerOrders.value[uid];
      const videoId = systemStore.currentVideoId;
      const updates = {};
      const safeUid = sanitizeDbKey(uid);
      if (safeUid) updates[`system/shipping/${videoId}/${safeUid}/ready`] = null;
      if (order?.uid && order.uid !== uid) {
        const safeOrderUid = sanitizeDbKey(order.uid);
        if (safeOrderUid) updates[`system/shipping/${videoId}/${safeOrderUid}/ready`] = null;
      }
      if (order?.name) {
        const normName = normalizeCustomerName(order.name);
        Object.values(stockStore.stockData || {}).forEach((item) => {
          if (item && normalizeCustomerName(item.owner) === normName && item.uid) {
            const safeItemUid = sanitizeDbKey(item.uid);
            if (safeItemUid) updates[`system/shipping/${videoId}/${safeItemUid}/ready`] = null;
          }
        });
      }
      update(dbRef(db), updates)
        .then(() => {
          Swal.fire({
            icon: "success",
            title: "ลบออกจากรายการแล้ว",
            timer: 1500,
            showConfirmButton: false,
          });
        })
        .catch((error) => {
          console.error("Error removing from shipping:", error);
          Swal.fire("Error", "ลบไม่สำเร็จ", "error");
        });
    }
  });
}

function updateCustomerName(uid, name) {
  if (!name || !name.trim() || !uid) return;
  const trimmedName = name.trim();
  const order = customerOrders.value[uid];
  const updates = {};

  // 🛡️ Never write global `nicknames/` keys for proxy, manual, or synthetic `name:` group keys
  const isSafeKey = (k) => Boolean(k) && !isProxyGroupKey(k) && !isProxyUid(k) && k !== "manual";
  const effectiveUid = isSafeKey(uid) ? uid : (order?.uid && isSafeKey(order.uid) ? order.uid : null);

  if (effectiveUid) {
    const dupCheck = findDuplicateNicknameOwner({
      candidateName: trimmedName,
      currentUid: effectiveUid,
      currentDisplayName: order?.name || "",
      nicknames: savedNames.value || {},
    });
    if (dupCheck.isDuplicate) {
      const suggestion = suggestUniqueNickname(trimmedName, { nicknames: savedNames.value || {} });
      Swal.fire({
        icon: "error",
        titleText: `ชื่อเล่น "${trimmedName}" ซ้ำกับลูกค้ารายอื่น`,
        text: suggestion
          ? `ชื่อนี้มีลูกค้าใช้งานแล้ว (${dupCheck.conflictRealName || dupCheck.conflictKey}) แนะนำให้ตั้งเป็น "${suggestion}" เพื่อป้องกันส่งของผิดคน`
          : `ชื่อนี้มีลูกค้าใช้งานแล้ว กรุณาตั้งชื่อให้ต่างกันเพื่อป้องกันส่งของผิดคน`,
        timer: 3500,
        showConfirmButton: true,
      });
      return;
    }
  }

  if (isSafeKey(uid)) {
    const safeUid = sanitizeDbKey(uid);
    if (safeUid && safeUid !== "invalid_key") {
      updates[`nicknames/${safeUid}/nick`] = trimmedName;
    }
  }
  if (order?.uid && order.uid !== uid && isSafeKey(order.uid)) {
    const safeOrderUid = sanitizeDbKey(order.uid);
    if (safeOrderUid && safeOrderUid !== "invalid_key") {
      updates[`nicknames/${safeOrderUid}/nick`] = trimmedName;
    }
  }

  if (Object.keys(updates).length === 0) return;

  update(dbRef(db), updates)
    .then(() => {
      logger.debug("✅ Updated nickname:", trimmedName);
    })
    .catch((error) => {
      console.error("Error updating nickname:", error);
    });
}

function isUnsavedOwner(name) {
  return typeof name === 'string' && name.trim().startsWith('@');
}

// Chat History Functions
async function openChatHistory(uid, item) {
  const actualUid = item?.actualUid || item?.uid || uid;
  selectedChatUid.value = actualUid;
  selectedChatUser.value = {
    name: item.name,
    avatar: null, // เดี๋ยวค่อยดึงจาก chatStore ถ้าต้องการเป๊ะๆ
  };

  // Find avatar from chatStore recent messages (optional optimization)
  const normName = normalizeCustomerName(item.name);
  const found = chatStore.messages.find(
    (m) =>
      m.uid === actualUid ||
      m.uid === uid ||
      (normName && normalizeCustomerName(m.authorName) === normName)
  );
  if (found) selectedChatUser.value.avatar = found.avatar;

  // Load History
  const historyRef = dbRef(
    db,
    `system/shipping/${systemStore.currentVideoId}/${actualUid}/history`
  );
  try {
    const snapshot = await get(historyRef);
    if (snapshot.exists()) {
      const data = snapshot.val();
      userChatHistory.value = Object.values(data).sort(
        (a, b) => a.timestamp - b.timestamp
      );
    } else {
      userChatHistory.value = [];
    }

    // Auto scroll down
    if (historyScrollTimer) clearTimeout(historyScrollTimer);
    historyScrollTimer = setTimeout(() => {
      const body = document.getElementById("history-body");
      if (body) body.scrollTop = body.scrollHeight;
      historyScrollTimer = null;
    }, 100);
  } catch (error) {
    console.error("Error loading chat history:", error);
  }
}

function syncChatFromMemory() {
  if (!selectedChatUid.value) return;

  // Filter messages from memory
  const memoryMsgs = chatStore.messages.filter(
    (m) => m.uid === selectedChatUid.value
  );

  if (memoryMsgs.length === 0) {
    Swal.fire("ไม่พบข้อมูล", "ไม่พบข้อความของลูกค้านี้ในหน่วยความจำ", "info");
    return;
  }

  // Check duplicates and push
  let count = 0;
  const historyRef = dbRef(
    db,
    `system/shipping/${systemStore.currentVideoId}/${selectedChatUid.value}/history`
  );

  memoryMsgs.forEach((memMsg) => {
    // Check if distinct message text is already in history (simple check)
    const exists = userChatHistory.value.some(
      (h) =>
        h.text === memMsg.text && Math.abs(h.timestamp - memMsg.timestamp) < 5000
    );

    if (!exists) {
      push(historyRef, {
        text: memMsg.text,
        timestamp: memMsg.timestamp,
        type: "user",
      }).catch((e) => logger.warn("Push chat history error:", e));
      count++;
    }
  });

  if (count > 0) {
    // Reload UI
    openChatHistory(selectedChatUid.value, selectedChatUser.value);
    Swal.fire("Success", `Sync เพิ่ม ${count} ข้อความ`, "success");
  } else {
    Swal.fire("Up to date", "ไม่มีข้อความใหม่ให้ Sync", "info");
  }
}


const cleanupFns = [];

onMounted(() => {
  // Listen to shipping data
  const unsubShipping = onValue(
    dbRef(db, "system/shipping"),
    (snapshot) => {
      shippingData.value = snapshot.val() || {};
    },
    (err) => {
      logger.warn("Shipping listener warning:", err);
    }
  );
  cleanupFns.push(unsubShipping);

  // Listen to saved names
  const unsubNames = onValue(
    dbRef(db, "nicknames"),
    (snapshot) => {
      savedNames.value = snapshot.val() || {};
    },
    (err) => {
      logger.warn("Nicknames listener warning:", err);
    }
  );
  cleanupFns.push(unsubNames);

  // Listen to delivery customers
  const unsubDelivery = onValue(
    dbRef(db, "delivery_customers"),
    (snapshot) => {
      deliveryCustomers.value = snapshot.val() || {};
    },
    (err) => {
      logger.warn("Delivery customers listener warning:", err);
    }
  );
  cleanupFns.push(unsubDelivery);
});

onUnmounted(() => {
  if (historyScrollTimer) {
    clearTimeout(historyScrollTimer);
    historyScrollTimer = null;
  }
  if (typeof Swal !== "undefined" && Swal.isVisible()) {
    Swal.close();
  }
  cleanupFns.forEach(fn => {
    if (typeof fn === 'function') {
      fn();
    }
  });
  cleanupFns.length = 0;
  logger.debug("🧹 Memory Cleaned Up!");
});
</script>

<style scoped>
.dashboard-content {
  background: #121212;
  border-radius: 8px;
  max-width: 95%;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding: 20px;
}

/* Stats Section */
.stats-section {
  padding: 15px 0;
  border-bottom: 1px solid #333;
}

.stat-card {
  background: #111827;
  border-radius: 10px;
  padding: 12px 20px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  min-width: 400px;
}

.stat-label {
  font-size: 0.9rem;
  color: #999;
  margin-bottom: 10px;
  font-weight: 600;
}

.stat-label-inline {
  font-size: 1rem;
  color: #999;
  font-weight: 600;
  white-space: nowrap;
  flex-shrink: 0;
}

.stat-value-row {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: nowrap;
}

.main-number {
  font-size: 2rem;
  font-weight: bold;
  font-family: var(--font-mono, monospace);
  font-variant-numeric: tabular-nums;
  color: #a3e635;
  white-space: nowrap;
  flex-shrink: 0;
}

.progress-track {
  width: 120px;
  height: 10px;
  background: #1f2937;
  border-radius: 999px;
  overflow: hidden;
  position: relative;
  flex-shrink: 0;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #84cc16 0%, #a3e635 60%, #facc15 100%);
  border-radius: 999px;
  transition: width 0.6s ease-out;
  position: relative;
  overflow: hidden;
}

.shimmer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(255, 255, 255, 0.22) 70%,
    rgba(255, 255, 255, 0.35) 100%
  );
  pointer-events: none;
}

@keyframes shimmer {
  0% {
    transform: translate3d(-100%, 0, 0);
  }
  100% {
    transform: translate3d(100%, 0, 0);
  }
}

.percent-text {
  font-size: 0.85rem;
  font-weight: 700;
  letter-spacing: 0.5px;
  white-space: nowrap;
  flex-shrink: 0;
}

.percent-text.color-low {
  color: #9ca3af;
}

.percent-text.color-medium {
  color: #fbbf24;
}

.percent-text.color-high {
  color: #fb923c;
}

.percent-text.color-complete {
  color: #10b981;
}

@media (max-width: 600px) {
  .stat-card {
    min-width: unset;
  }
  
  .stat-value-row {
    gap: 12px;
    flex-wrap: wrap;
  }
  
  .main-number {
    font-size: 1.5rem;
  }
  
  .progress-track {
    width: 80px;
  }
  
  .percent-text {
    font-size: 0.75rem;
  }
}

/* 🛒 Booking Count Badge */
.booking-badge {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  background: linear-gradient(135deg, #ec4899, #8b5cf6);
  color: #fff;
  font-size: 0.95em;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 12px;
  white-space: nowrap;
  animation: badge-pop 0.3s ease-out;
  box-shadow: 0 0 8px rgba(236, 72, 153, 0.3);
  flex-shrink: 0;
}

@keyframes badge-pop {
  0% { transform: scale(0.5); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

.edit-input.unsaved-owner {
  color: #facc15 !important;
  font-weight: 700;
}

.dash-tier-emoji {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1em;
  line-height: 1;
  flex-shrink: 0;
  user-select: none;
}
</style>
