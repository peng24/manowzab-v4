<template>
  <Teleport to="body">
    <Transition name="cqe-fade">
      <div v-if="isOpen" class="cqe-overlay" @click.self="close" @keydown.esc="close">
        <div class="cqe-modal" role="dialog" aria-modal="true">
          <!-- Header -->
          <div class="cqe-header">
            <div class="cqe-header-title">
              <i class="fa-solid fa-user-pen cqe-title-icon"></i>
              <span>แก้ไขข้อมูลลูกค้า</span>
            </div>
            <button class="cqe-close-btn" @click="close" type="button" title="ปิด (Esc)">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <!-- Real name subtitle banner -->
          <div class="cqe-sub-banner" v-if="realNameStr">
            <i class="fa-brands fa-youtube cqe-yt-icon"></i>
            <span class="cqe-sub-text">ชื่อจริง: <b>{{ realNameStr }}</b></span>
          </div>

          <!-- Loading state -->
          <div v-if="isLoading" class="cqe-loading">
            <i class="fa-solid fa-circle-notch fa-spin"></i>
            <span>กำลังโหลดข้อมูลลูกค้า...</span>
          </div>

          <!-- Form Body -->
          <div v-else class="cqe-body">
            <!-- 1. ชื่อเล่น -->
            <div class="cqe-form-group">
              <div class="cqe-label-row">
                <label class="cqe-label">
                  <i class="fa-solid fa-id-badge text-info"></i>
                  <span>ชื่อเล่น (ใช้แสดงในระบบและเสียงอ่าน):</span>
                </label>
                <button
                  v-if="canClearNickname"
                  type="button"
                  class="cqe-btn-clear-nick"
                  @click="handleClearNickname"
                  :disabled="isSaving"
                  title="ลบชื่อเล่นที่ตั้งผิด แล้วกลับไปใช้ชื่อจริงจาก YouTube"
                >
                  <i class="fa-solid fa-trash-can"></i>
                  <span>ลบชื่อเล่น</span>
                </button>
              </div>
              <input
                ref="nicknameInputRef"
                type="text"
                v-model="formData.nickname"
                class="cqe-input"
                :placeholder="canClearNickname ? `เว้นว่างเพื่อกลับไปใช้ชื่อจริง (${realNameStr})` : 'เช่น เมธินี'"
                @keydown.enter.prevent="handleNicknameEnter"
              />
              <div v-if="isClearingNicknamePreview" class="cqe-clear-nick-hint">
                <i class="fa-solid fa-rotate-left"></i>
                <span>กดบันทึกเพื่อลบชื่อเล่น และกลับไปใช้ชื่อจริง <b>{{ realNameStr }}</b></span>
              </div>
              <div v-if="isProxyEditMode" class="cqe-safety-hint">
                <i class="fa-solid fa-shield-halved"></i>
                <span>โหมดแก้ชื่อจองแทน: จะไม่ผูกชื่อเล่นถาวรทับลูกค้าคนอื่น</span>
              </div>
              <div v-if="!isProxyEditMode && duplicateNicknameInfo.isDuplicate" class="cqe-duplicate-error">
                <i class="fa-solid fa-circle-xmark"></i>
                <div class="cqe-duplicate-body">
                  <div>
                    <b>ชื่อเล่น "{{ formData.nickname.trim() }}" ซ้ำกับลูกค้ารายอื่นแล้ว!</b>
                    <span v-if="duplicateNicknameInfo.conflictRealName">
                      ({{ duplicateNicknameInfo.conflictRealName }})
                    </span>
                  </div>
                  <div class="cqe-duplicate-sub">
                    กรุณาตั้งชื่อให้ต่างกันเพื่อป้องกันออเดอร์และที่อยู่รวมกันผิดคน
                  </div>
                  <button
                    v-if="suggestedUniqueName"
                    type="button"
                    class="cqe-suggest-btn"
                    @click="applySuggestedUniqueName"
                  >
                    <i class="fa-solid fa-wand-magic-sparkles"></i>
                    ใช้ชื่อ "{{ suggestedUniqueName }}" แทน
                  </button>
                </div>
              </div>
              <div v-else-if="nameCollisionInfo.hasCollision" class="cqe-collision-warning">
                <i class="fa-solid fa-triangle-exclamation"></i>
                <div>
                  <b>พบลูกค้าชื่อ "{{ formData.nickname.trim() }}" อยู่ในระบบแล้ว</b>
                  <span v-if="nameCollisionInfo.hasExistingAddress">
                    (มีที่อยู่เดิมแล้ว: {{ nameCollisionInfo.existingRecipient || formData.nickname.trim() }})
                  </span>
                  — ระบบจะป้องกันไม่นำที่อยู่เดิมของ "{{ originalCustomerDisplayName }}" ไปเขียนทับเพื่อกันส่งของผิดคน
                </div>
              </div>
            </div>

            <!-- 2. ช่องทางการติดต่อ -->
            <div class="cqe-form-group">
              <label class="cqe-label">
                <i class="fa-solid fa-comments text-success"></i>
                <span>ช่องทางการติดต่อ:</span>
              </label>
              <div class="cqe-channel-options">
                <button
                  type="button"
                  class="cqe-channel-btn none"
                  :class="{ active: !formData.contactChannel }"
                  @click="formData.contactChannel = ''"
                >
                  - (ยังไม่ระบุ)
                </button>
                <button
                  type="button"
                  class="cqe-channel-btn line"
                  :class="{ active: formData.contactChannel === 'line' }"
                  @click="formData.contactChannel = 'line'"
                >
                  💬 Line
                </button>
                <button
                  type="button"
                  class="cqe-channel-btn lineoa"
                  :class="{ active: formData.contactChannel === 'lineoa' }"
                  @click="formData.contactChannel = 'lineoa'"
                >
                  💚 OA
                </button>
                <button
                  type="button"
                  class="cqe-channel-btn phone"
                  :class="{ active: formData.contactChannel === 'phone' }"
                  @click="formData.contactChannel = 'phone'"
                >
                  📞 โทรศัพท์
                </button>
              </div>
            </div>

            <!-- 3. รูปแบบการจัดส่งและการชำระเงิน -->
            <div class="cqe-form-group">
              <label class="cqe-label">
                <i class="fa-solid fa-truck-fast text-info"></i>
                <span>รูปแบบการจัดส่งและการชำระเงิน:</span>
              </label>
              <div class="cqe-channel-options">
                <button
                  type="button"
                  class="cqe-channel-btn none"
                  :class="{ active: !formData.paymentType }"
                  @click="formData.paymentType = ''"
                >
                  ❓ ยังไม่ระบุ
                </button>
                <button
                  type="button"
                  class="cqe-channel-btn transfer"
                  :class="{ active: formData.paymentType === 'transfer' }"
                  @click="formData.paymentType = 'transfer'"
                >
                  💳 โอนเงิน
                </button>
                <button
                  type="button"
                  class="cqe-channel-btn cod"
                  :class="{ active: formData.paymentType === 'cod' }"
                  @click="formData.paymentType = 'cod'"
                >
                  💵 COD (ปลายทาง)
                </button>
              </div>
            </div>

            <!-- 4. ที่อยู่จัดส่ง (ใช้ Modal จัดการที่อยู่แบบเดียวกับรายการจัดส่ง) -->
            <div class="cqe-form-group">
              <div class="cqe-label-row">
                <label class="cqe-label">
                  <i class="fa-solid fa-map-location-dot text-warning"></i>
                  <span>ที่อยู่จัดส่ง:</span>
                  <span v-if="addressCount > 0" class="cqe-addr-count-badge">{{ addressCount }} ที่อยู่</span>
                </label>
                <button
                  type="button"
                  class="cqe-btn-open-addr"
                  @click="openAddressModal"
                >
                  <i :class="addressCount > 0 ? 'fa-solid fa-pen-to-square' : 'fa-solid fa-plus'"></i>
                  <span>{{ addressCount > 0 ? 'แก้ไข / จัดการที่อยู่' : 'เพิ่มที่อยู่จัดส่ง' }}</span>
                </button>
              </div>

              <div
                class="cqe-addr-summary-card"
                :class="{ empty: !formData.address }"
                @click="openAddressModal"
                role="button"
                tabindex="0"
                @keydown.enter.prevent="openAddressModal"
              >
                <template v-if="formData.address">
                  <div class="cqe-addr-sum-line" v-if="formData.recipientName || formData.phone">
                    <span v-if="formData.recipientName" class="cqe-addr-recipient">
                      <i class="fa-solid fa-user-tag"></i> {{ formData.recipientName }}
                    </span>
                    <span v-if="formData.phone" class="cqe-addr-phone">
                      <i class="fa-solid fa-phone"></i> {{ formData.phone }}
                    </span>
                  </div>
                  <div class="cqe-addr-sum-text">{{ formData.address }}</div>
                  <div class="cqe-addr-sum-hint">
                    <i class="fa-solid fa-wand-magic-sparkles"></i>
                    คลิกเพื่อแก้ไข / วางข้อความที่อยู่ด่วน / จัดการหลายที่อยู่
                  </div>
                </template>
                <template v-else>
                  <div class="cqe-addr-empty-text">
                    <i class="fa-solid fa-location-dot"></i>
                    <span>ยังไม่มีที่อยู่จัดส่ง — คลิกเพื่อเพิ่มหรือวางข้อความที่อยู่ด่วน</span>
                  </div>
                </template>
              </div>
            </div>

            <!-- 6. สถานะ Blacklist -->
            <div class="cqe-form-group cqe-blacklist-group">
              <label class="cqe-label">
                <i class="fa-solid fa-shield-halved text-danger"></i>
                <span>สถานะ Blacklist (บัญชีดำ):</span>
              </label>
              <div class="cqe-bl-row">
                <div class="cqe-bl-status">
                  <span v-if="isCustomerBanned" class="cqe-bl-badge banned">
                    🚫 ถูกแบน: {{ banInfo?.reason || 'อยู่ในบัญชีดำ' }}
                  </span>
                  <span v-else class="cqe-bl-badge normal">
                    ✅ สถานะปกติ (ไม่ได้ถูกแบน)
                  </span>
                </div>
                <button
                  type="button"
                  class="cqe-btn-ban-action"
                  :class="isCustomerBanned ? 'unban' : 'ban'"
                  @click="handleToggleBan"
                >
                  <i :class="isCustomerBanned ? 'fa-solid fa-user-check' : 'fa-solid fa-ban'"></i>
                  <span>{{ isCustomerBanned ? 'ปลดแบน' : 'แบนลูกค้านี้' }}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Footer Buttons -->
          <div class="cqe-footer">
            <button type="button" class="cqe-btn cqe-btn-cancel" @click="close" :disabled="isSaving">
              ยกเลิก
            </button>
            <button type="button" class="cqe-btn cqe-btn-save" @click="save" :disabled="isSaving">
              <i v-if="isSaving" class="fa-solid fa-circle-notch fa-spin"></i>
              <i v-else class="fa-solid fa-floppy-disk"></i>
              <span>{{ isSaving ? 'กำลังบันทึก...' : 'บันทึก' }}</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 📍 Modal จัดการที่อยู่จัดส่ง (ตัวเดียวกับหน้าจัดส่ง — รองรับวางด่วนและหลายที่อยู่) -->
    <div v-if="isAddressModalOpen && addressModalCustomer" class="cqe-addr-modal-host">
      <CustomerAddressModal
        :customer="addressModalCustomer"
        :addressBook="customerStore.addressBook"
        @close="isAddressModalOpen = false"
        @updated="handleAddressModalUpdated"
      />
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onUnmounted, defineAsyncComponent } from "vue";
import { ref as dbRef, get, update } from "firebase/database";
import { db } from "../composables/useFirebase";
import { normalizeName, parseSingleAddress } from "../utils/addressParser";

const CustomerAddressModal = defineAsyncComponent(() => import("./CustomerAddressModal.vue"));
import { escapeHtml, sanitizeDbKey } from "../utils/dbUtils";
import { useChatStore } from "../stores/chat";
import { useStockStore } from "../stores/stock";
import { useSystemStore } from "../stores/system";
import { useBlacklistStore } from "../stores/blacklist";
import { isChannel } from "../utils/bookingIdentity";
import { useCustomerStore } from "../stores/customer";
import { useNicknameStore } from "../stores/nickname";
import { normalizeCustomerName, syncDeliveryCustomerForOwner } from "../utils/deliverySync";
import { isAdminUser } from "../utils/chatParserUtils";
import {
  detectCrossCustomerCollision,
  findDuplicateNicknameOwner,
  isTemporaryOrSyntheticUid,
  isYouTubeHandle,
  suggestUniqueNickname,
} from "../utils/customerIdentityGuard";
import Swal from "sweetalert2";

const chatStore = useChatStore();
const stockStore = useStockStore();
const systemStore = useSystemStore();
const blacklistStore = useBlacklistStore();
const customerStore = useCustomerStore();
const nicknameStore = useNicknameStore();

const isOpen = ref(false);
const isLoading = ref(false);
const isSaving = ref(false);
const isAddressModalOpen = ref(false);
const currentChat = ref(null);
const nicknameInputRef = ref(null);

const formData = ref({
  nickname: "",
  contactChannel: "",
  paymentType: "",
  address: "",
  recipientName: "",
  phone: "",
  postalCode: "",
});

const parseNotice = ref("");
const matchedCustId = ref(null);
const existingAddressList = ref([]);
const existingActiveAddrId = ref(null);

const realNameStr = computed(() => {
  if (!currentChat.value) return "";
  return (
    currentChat.value.realName ||
    currentChat.value.authorName ||
    currentChat.value.displayName ||
    ""
  );
});

const originalCustomerDisplayName = computed(() => {
  return currentChat.value?.displayName || realNameStr.value || "";
});

const isProxyEditMode = computed(() => {
  if (!currentChat.value) return false;
  const uid = currentChat.value.uid || null;
  return Boolean(currentChat.value.isProxyEdit) || (uid !== null && isTemporaryOrSyntheticUid(uid));
});

const canClearNickname = computed(() => {
  if (!currentChat.value || isProxyEditMode.value) return false;
  const real = realNameStr.value.trim();
  if (!real) return false;
  const uid = currentChat.value.uid || null;
  const hasStoredNick = Boolean(uid && !isTemporaryOrSyntheticUid(uid) && nicknameStore.hasNickname(uid, real));
  const diffFromReal = Boolean(originalCustomerDisplayName.value.trim() && originalCustomerDisplayName.value.trim() !== real);
  return hasStoredNick || diffFromReal;
});

const isClearingNicknamePreview = computed(() => {
  return canClearNickname.value && !formData.value.nickname.trim();
});

async function handleClearNickname() {
  if (!canClearNickname.value || isSaving.value) return;
  const currentShown = (formData.value.nickname || originalCustomerDisplayName.value || "").trim();
  const real = realNameStr.value.trim();
  const res = await Swal.fire({
    icon: "question",
    titleText: currentShown ? `ลบชื่อเล่น "${currentShown}"?` : "ลบชื่อเล่นที่บันทึกไว้?",
    text: `ระบบจะลบชื่อเล่นนี้และกลับไปแสดงชื่อจริง "${real}" แทน`,
    showCancelButton: true,
    confirmButtonText: "🗑️ ลบชื่อเล่น",
    cancelButtonText: "ยกเลิก",
    confirmButtonColor: "#ef4444",
    cancelButtonColor: "#64748b",
  });
  if (!res.isConfirmed) return;
  formData.value.nickname = "";
  await save();
}

const nameCollisionInfo = computed(() => {
  if (!currentChat.value) {
    return { isNameChanged: false, hasCollision: false, hasExistingAddress: false };
  }
  return detectCrossCustomerCollision({
    originalName: originalCustomerDisplayName.value,
    newName: formData.value.nickname,
    addressBook: customerStore.addressBook || {},
    deliveryByNormKey: customerStore.deliveryByNormKey || {},
    matchedCustId: matchedCustId.value,
  });
});

const duplicateNicknameInfo = computed(() => {
  if (!currentChat.value || isProxyEditMode.value) {
    return { isDuplicate: false };
  }
  return findDuplicateNicknameOwner({
    candidateName: formData.value.nickname,
    currentUid: currentChat.value.uid || null,
    currentRealName: realNameStr.value,
    currentDisplayName: originalCustomerDisplayName.value,
    matchedCustId: matchedCustId.value,
    nicknames: nicknameStore.nicknames || {},
    addressBook: customerStore.addressBook || {},
    deliveryByNormKey: customerStore.deliveryByNormKey || {},
  });
});

const suggestedUniqueName = computed(() => {
  if (!duplicateNicknameInfo.value?.isDuplicate) return "";
  return suggestUniqueNickname(formData.value.nickname, {
    nicknames: nicknameStore.nicknames || {},
    addressBook: customerStore.addressBook || {},
    deliveryByNormKey: customerStore.deliveryByNormKey || {},
  });
});

function applySuggestedUniqueName() {
  if (suggestedUniqueName.value) {
    formData.value.nickname = suggestedUniqueName.value;
    nextTick(() => nicknameInputRef.value?.focus());
  }
}

// 🛡️ Blacklist Integration
const isCustomerBanned = computed(() => {
  if (!currentChat.value) return false;
  const uid = currentChat.value.uid;
  const name = currentChat.value.realName || currentChat.value.displayName || currentChat.value.authorName || formData.value.nickname;
  return blacklistStore.isBanned(uid, name);
});

const banInfo = computed(() => {
  if (!currentChat.value) return null;
  const uid = currentChat.value.uid;
  const name = currentChat.value.realName || currentChat.value.displayName || currentChat.value.authorName || formData.value.nickname;
  return blacklistStore.getBanInfo(uid, name);
});

async function handleToggleBan() {
  if (!currentChat.value) return;
  const uid = currentChat.value.uid;
  const name = currentChat.value.realName || currentChat.value.displayName || currentChat.value.authorName || formData.value.nickname;

  if (isCustomerBanned.value) {
    const res = await Swal.fire({
      titleText: `ปลดแบนคุณ ${name}?`,
      text: "ลูกค้าจะสามารถส่งเสียงอ่านและจองสินค้าได้ตามปกติ",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#10b981",
      cancelButtonColor: "#64748b",
      confirmButtonText: "ปลดแบน",
      cancelButtonText: "ยกเลิก",
    });

    if (res.isConfirmed) {
      const unbanKey =
        banInfo.value?.channelId ||
        banInfo.value?.normName ||
        banInfo.value?.displayName ||
        uid ||
        name;
      await blacklistStore.unbanUser(unbanKey);
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        titleText: `ปลดแบนคุณ ${name} แล้ว`,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  } else {
    const { value: formValues } = await Swal.fire({
      titleText: `🚫 แบนคุณ ${name}?`,
      html: `
        <div style="text-align: left; font-size: 0.9rem; margin-top: 10px;">
          <p style="color: #94a3b8; margin-bottom: 8px;">ผู้ใช้ที่ถูกแบนจะไม่สามารถจองสินค้าได้ และระบบจะปิดเสียงอ่าน/เอฟเฟกต์อัตโนมัติ</p>
          <label style="display: block; font-weight: bold; margin-bottom: 4px; color: #cbd5e1;">เหตุผลในการแบน:</label>
          <select id="swal-modal-ban-reason" class="swal2-select" style="display: block; width: 100%; margin: 0 0 10px 0; background: #0f172a; color: #f8fafc; border: 1px solid #334155; border-radius: 6px; padding: 8px;">
            <option value="CF แล้วไม่โอน / หายเงียบ">CF แล้วไม่โอน / หายเงียบ</option>
            <option value="ก่อกวน / กวนประสาทในไลฟ์">ก่อกวน / กวนประสาทในไลฟ์</option>
            <option value="ยกเลิกออเดอร์ซ้ำๆ">ยกเลิกออเดอร์ซ้ำๆ</option>
            <option value="ใช้คำพูดไม่สุภาพ">ใช้คำพูดไม่สุภาพ</option>
            <option value="custom">เหตุผลอื่นๆ (ระบุข้างล่าง)...</option>
          </select>
          <input id="swal-modal-custom-reason" class="swal2-input" placeholder="ระบุเหตุผลเพิ่มเติม" style="display: none; width: 100%; margin: 0; background: #0f172a; color: #f8fafc; border: 1px solid #334155; border-radius: 6px; padding: 8px; font-size: 0.9rem;" />
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      confirmButtonText: "🚫 ยืนยันการแบน",
      cancelButtonText: "ยกเลิก",
      didOpen: () => {
        const selectEl = document.getElementById("swal-modal-ban-reason");
        const customInput = document.getElementById("swal-modal-custom-reason");
        if (selectEl && customInput) {
          selectEl.addEventListener("change", (e) => {
            customInput.style.display = e.target.value === "custom" ? "block" : "none";
          });
        }
      },
      preConfirm: () => {
        const selectEl = document.getElementById("swal-modal-ban-reason");
        const customInput = document.getElementById("swal-modal-custom-reason");
        let reason = selectEl ? selectEl.value : "CF แล้วไม่โอน / ก่อกวน";
        if (reason === "custom") {
          reason = customInput?.value?.trim() || "CF แล้วไม่โอน / ก่อกวน";
        }
        return { reason };
      },
    });

    if (formValues) {
      await blacklistStore.banUser({
        channelId: uid,
        displayName: name,
        reason: formValues.reason,
        bannedBy: "แอดมิน (หน้าแก้ไขข้อมูลลูกค้า)",
      });

      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: `แบนคุณ ${name} เรียบร้อยแล้ว`,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  }
}

// ✅ Quick Address Parser on input
function handleAddressInput() {
  const raw = formData.value.address;
  if (!raw || !raw.trim()) {
    parseNotice.value = "";
    return;
  }

  const parsed = parseSingleAddress(raw);
  if (parsed) {
    const hits = [];
    if (parsed.phone && !formData.value.phone) {
      formData.value.phone = parsed.phone;
      hits.push("เบอร์โทร");
    }
    if (parsed.postalCode && !formData.value.postalCode) {
      formData.value.postalCode = parsed.postalCode;
    }
    if (parsed.name && !formData.value.recipientName) {
      formData.value.recipientName = parsed.name;
      hits.push("ชื่อผู้รับ");
    }
    if (!formData.value.paymentType) {
      if (/\bcod\b|เก็บเงินปลายทาง|เก็บปลายทาง/i.test(raw)) {
        formData.value.paymentType = "cod";
        hits.push("COD");
      } else if (/โอนเงิน|โอนแล้ว|ชำระแล้ว/i.test(raw)) {
        formData.value.paymentType = "transfer";
        hits.push("โอน");
      }
    }
    if (hits.length > 0) {
      parseNotice.value = `✨ ตรวจพบ: ${hits.join(", ")}`;
    } else {
      parseNotice.value = "";
    }
  }
}

function handleNicknameEnter() {
  save();
}

function normalizeSavedAddresses(raw) {
  if (Array.isArray(raw)) return raw.filter(Boolean);
  if (raw && typeof raw === "object") return Object.values(raw).filter(Boolean);
  return [];
}

let openSeq = 0;

/**
 * Open Modal with chat item
 */
async function open(chat) {
  if (!chat) return;
  const isAdminAccount =
    !chat.isProxyEdit &&
    (Boolean(chat.isAdmin) ||
      isAdminUser(chat.realName || chat.authorName || "", chat.displayName || ""));
  if (isAdminAccount) {
    return;
  }
  const seq = ++openSeq;
  currentChat.value = chat;
  isOpen.value = true;
  isLoading.value = true;
  isSaving.value = false;
  parseNotice.value = "";
  matchedCustId.value = null;
  existingAddressList.value = [];
  existingActiveAddrId.value = null;

  const currentDisplayName = chat.displayName || "";
  const currentRealName = chat.realName || chat.authorName || currentDisplayName;

  formData.value = {
    nickname: currentDisplayName,
    contactChannel: "",
    paymentType: "",
    address: "",
    recipientName: "",
    phone: "",
    postalCode: "",
  };

  try {
    // 1. Search in address_book
    const normName = normalizeName(currentDisplayName).replace(/[.#$[\]/]/g, "_");
    const normReal = currentRealName ? normalizeName(currentRealName).replace(/[.#$[\]/]/g, "_") : "";

    let bookData = null;
    if (normName) {
      const snap = await get(dbRef(db, `address_book/${normName}`));
      if (seq !== openSeq || !isOpen.value) return;
      if (snap.exists()) bookData = snap.val();
    }
    if (!bookData && normReal && normReal !== normName) {
      const snapReal = await get(dbRef(db, `address_book/${normReal}`));
      if (seq !== openSeq || !isOpen.value) return;
      if (snapReal.exists()) bookData = snapReal.val();
    }

    if (bookData) {
      if (bookData.contactChannel) formData.value.contactChannel = bookData.contactChannel;
      if (bookData.paymentType) formData.value.paymentType = bookData.paymentType;
      if (bookData.address) formData.value.address = bookData.address;
      if (bookData.phone) formData.value.phone = bookData.phone;
      if (bookData.recipientName) formData.value.recipientName = bookData.recipientName;
      if (bookData.postalCode) formData.value.postalCode = bookData.postalCode;
      const bookAddrs = normalizeSavedAddresses(bookData.addresses);
      if (bookAddrs.length > 0) existingAddressList.value = bookAddrs;
      if (bookData.selectedAddressId) existingActiveAddrId.value = bookData.selectedAddressId;

      if (!formData.value.paymentType && existingAddressList.value.length > 0) {
        const activeAddr = existingAddressList.value.find((a) => a && a.id === existingActiveAddrId.value) || existingAddressList.value[0];
        if (activeAddr?.paymentType) formData.value.paymentType = activeAddr.paymentType;
      }
    }

    // 2. Search in delivery_customers
    const custSnap = await get(dbRef(db, "delivery_customers"));
    if (seq !== openSeq || !isOpen.value) return;
    if (custSnap.exists()) {
      const allCusts = custSnap.val();
      const matched = allCusts[chat.uid] ? [chat.uid, allCusts[chat.uid]] : Object.entries(allCusts).find(([id, c]) => {
        if (isChannel(chat.uid) && isChannel(id)) return false;
        if (!c) return false;
        if (chat.uid && id === chat.uid) return true;
        const cNorm = normalizeName(c.name || "");
        return (
          (normName && cNorm === normalizeName(currentDisplayName)) ||
          (normReal && cNorm === normalizeName(currentRealName))
        );
      });

      if (matched) {
        matchedCustId.value = matched[0];
        const custData = matched[1];
        if (!formData.value.contactChannel && custData.contactChannel) {
          formData.value.contactChannel = custData.contactChannel;
        }
        if (!formData.value.paymentType && custData.paymentType) {
          formData.value.paymentType = custData.paymentType;
        }
        if (!formData.value.address && custData.address) {
          formData.value.address = custData.address;
        }
        if (!formData.value.phone && custData.phone) {
          formData.value.phone = custData.phone;
        }
        if (!formData.value.recipientName && custData.recipientName) {
          formData.value.recipientName = custData.recipientName;
        }
        if (!formData.value.postalCode && custData.postalCode) {
          formData.value.postalCode = custData.postalCode;
        }
        const custAddrs = normalizeSavedAddresses(custData.addresses);
        if (custAddrs.length > 0) {
          existingAddressList.value = custAddrs;
        }
        if (custData.selectedAddressId) {
          existingActiveAddrId.value = custData.selectedAddressId;
        }
      }
    }
  } catch (err) {
    console.warn("CustomerQuickEditModal load error:", err);
  } finally {
    if (seq === openSeq && isOpen.value) {
      isLoading.value = false;
      nextTick(() => {
        if (nicknameInputRef.value) {
          nicknameInputRef.value.focus();
          nicknameInputRef.value.select();
        }
      });
    }
  }
}

function close(force = false) {
  if (isSaving.value && !force) return;
  isAddressModalOpen.value = false;
  isOpen.value = false;
  currentChat.value = null;
}

const addressCount = computed(() => {
  if (existingAddressList.value.length > 0) return existingAddressList.value.length;
  return formData.value.address && formData.value.address.trim() ? 1 : 0;
});

const addressModalCustomer = computed(() => {
  if (!currentChat.value) return null;
  const effectiveName = (
    formData.value.nickname ||
    currentChat.value.displayName ||
    realNameStr.value ||
    ""
  ).trim();
  return {
    id: matchedCustId.value || null,
    name: effectiveName,
    addresses: existingAddressList.value,
    selectedAddressId: existingActiveAddrId.value || "",
    address: formData.value.address || "",
    recipientName: formData.value.recipientName || "",
    phone: formData.value.phone || "",
    postalCode: formData.value.postalCode || "",
    paymentType: formData.value.paymentType || "",
    contactChannel: formData.value.contactChannel || "",
  };
});

function openAddressModal() {
  if (!addressModalCustomer.value?.name) return;
  isAddressModalOpen.value = true;
}

async function handleAddressModalUpdated(updatedAddr) {
  if (updatedAddr && typeof updatedAddr === "object") {
    if (typeof updatedAddr.address === "string") formData.value.address = updatedAddr.address;
    if (typeof updatedAddr.recipientName === "string") formData.value.recipientName = updatedAddr.recipientName;
    if (typeof updatedAddr.phone === "string") formData.value.phone = updatedAddr.phone;
    if (typeof updatedAddr.postalCode === "string") formData.value.postalCode = updatedAddr.postalCode;
    if (updatedAddr.paymentType !== undefined) formData.value.paymentType = updatedAddr.paymentType || "";
    if (updatedAddr.contactChannel !== undefined) formData.value.contactChannel = updatedAddr.contactChannel || "";
    if (updatedAddr.id) existingActiveAddrId.value = updatedAddr.id;
  }

  // Reload latest addresses array from Firebase so summary & subsequent saves stay 100% in sync
  try {
    const effectiveName = (
      formData.value.nickname ||
      currentChat.value?.displayName ||
      realNameStr.value ||
      ""
    ).trim();
    const normKey = effectiveName ? normalizeName(effectiveName).replace(/[.#$[\]/]/g, "_") : "";
    if (normKey) {
      const snap = await get(dbRef(db, `address_book/${normKey}`));
      if (snap.exists()) {
        const book = snap.val();
        const addrs = normalizeSavedAddresses(book.addresses);
        existingAddressList.value = addrs;
        if (book.selectedAddressId) existingActiveAddrId.value = book.selectedAddressId;
        if (book.address !== undefined) formData.value.address = book.address || "";
        if (book.recipientName !== undefined) formData.value.recipientName = book.recipientName || "";
        if (book.phone !== undefined) formData.value.phone = book.phone || "";
        if (book.postalCode !== undefined) formData.value.postalCode = book.postalCode || "";
        if (book.paymentType !== undefined) formData.value.paymentType = book.paymentType || "";
        if (book.contactChannel !== undefined) formData.value.contactChannel = book.contactChannel || "";
      }
    }
  } catch (err) {
    console.warn("CustomerQuickEditModal refresh after address update error:", err);
  }
}

/**
 * Save nickname, address, and contact channel to Firebase
 */
async function save() {
  if (!currentChat.value || isSaving.value) return;

  const trimmedNick = formData.value.nickname.trim();
  const rawReal = realNameStr.value;
  // Capture original displayName & uid BEFORE mutating chatStore.messages in-place!
  const originalDisplayName = currentChat.value.displayName || "";
  const originalUid = currentChat.value.uid || null;
  const targetUid = originalUid || rawReal || trimmedNick;
  if (!targetUid && !trimmedNick) {
    close();
    return;
  }

  // 🛡️ Layer 1 & 2 Safety: Check proxy/synthetic context, duplicate nickname & cross-customer collision BEFORE touching Firebase!
  const isProxyContext =
    Boolean(currentChat.value.isProxyEdit) ||
    (originalUid !== null && isTemporaryOrSyntheticUid(originalUid));

  // 🛡️ Admin Account Guard: Never write customer nickname/address/delivery records onto an admin YouTube UID
  const isAdminAccount =
    !isProxyContext &&
    (Boolean(currentChat.value.isAdmin) || isAdminUser(rawReal, originalDisplayName));
  if (isAdminAccount) {
    close();
    return;
  }

  // 🛡️ Duplicate Nickname Hard Block for real customer accounts (prevents two YouTube accounts merging orders/addresses!)
  if (!isProxyContext && trimmedNick) {
    const dupCheck = findDuplicateNicknameOwner({
      candidateName: trimmedNick,
      currentUid: originalUid,
      currentRealName: rawReal,
      currentDisplayName: originalDisplayName,
      matchedCustId: matchedCustId.value,
      nicknames: nicknameStore.nicknames || {},
      addressBook: customerStore.addressBook || {},
      deliveryByNormKey: customerStore.deliveryByNormKey || {},
    });
    if (dupCheck.isDuplicate) {
      const suggestion = suggestUniqueNickname(trimmedNick, {
        nicknames: nicknameStore.nicknames || {},
        addressBook: customerStore.addressBook || {},
        deliveryByNormKey: customerStore.deliveryByNormKey || {},
      });
      const safeDupName = escapeHtml(trimmedNick);
      const safeOwnerInfo = escapeHtml(dupCheck.conflictRealName || dupCheck.conflictRecipient || dupCheck.conflictKey || "ลูกค้ารายอื่น");
      const safeSuggestion = escapeHtml(suggestion);
      const res = await Swal.fire({
        icon: "error",
        titleText: `ชื่อเล่น "${trimmedNick}" ซ้ำกับลูกค้ารายอื่น!`,
        html: `<div style="text-align:left; font-size:0.92em; line-height:1.6;">
          <p style="margin:0 0 8px;">ชื่อ <b>"${safeDupName}"</b> ถูกใช้งานอยู่แล้วโดย <b>${safeOwnerInfo}</b></p>
          <p style="margin:0 0 8px; color:#fca5a5;">ห้ามตั้งชื่อเล่นซ้ำกันระหว่างลูกค้าคนละคน เพราะจะทำให้ระบบรวมออเดอร์และที่อยู่ผิดคน</p>
          ${suggestion ? `<p style="margin:0; color:#7dd3fc;">💡 แนะนำให้ตั้งชื่อแยก เช่น <b>"${safeSuggestion}"</b> หรือเติมจังหวัด/นามสกุล</p>` : ""}
        </div>`,
        showCancelButton: Boolean(suggestion),
        confirmButtonText: suggestion ? `ใช้ชื่อ "${suggestion}" แทน` : "กลับไปแก้ไขชื่อ",
        cancelButtonText: "กลับไปพิมพ์เอง",
        confirmButtonColor: "#0ea5e9",
        cancelButtonColor: "#64748b",
      });
      if (suggestion && res.isConfirmed) {
        formData.value.nickname = suggestion;
        nextTick(() => nicknameInputRef.value?.focus());
      }
      return;
    }
  }

  const isClearingNickname =
    !isProxyContext && !trimmedNick && Boolean(rawReal) && canClearNickname.value;

  const collision = isClearingNickname
    ? { isNameChanged: true, hasCollision: false, hasExistingAddress: false }
    : detectCrossCustomerCollision({
        originalName: originalDisplayName || rawReal,
        newName: trimmedNick,
        addressBook: customerStore.addressBook || {},
        deliveryByNormKey: customerStore.deliveryByNormKey || {},
        matchedCustId: matchedCustId.value,
      });

  // 🛡️ If renaming collides with another existing customer, confirm & block address/delivery overwrite!
  if (collision.hasCollision) {
    const safeOrig = escapeHtml(originalDisplayName || rawReal);
    const safeNew = escapeHtml(trimmedNick);
    const confirmRes = await Swal.fire({
      icon: "warning",
      titleText: `พบลูกค้าชื่อ "${trimmedNick}" ในระบบอยู่แล้ว`,
      html: `<div style="text-align:left; font-size:0.92em; line-height:1.6;">
        <p style="margin:0 0 8px;">คุณกำลังเปลี่ยนชื่อจาก <b>"${safeOrig}"</b> เป็น <b>"${safeNew}"</b></p>
        <p style="margin:0 0 8px; color:#fcd34d;">เพื่อป้องกันส่งของผิดคน ระบบจะ <b>ไม่นำที่อยู่เดิมของ "${safeOrig}" ไปเขียนทับ</b> ข้อมูลของ "${safeNew}"</p>
        <p style="margin:0; color:#94a3b8;">ระบบจะเปลี่ยนเฉพาะชื่อเจ้าของรายการจองที่ตรงกันให้เป็น "${safeNew}" เท่านั้น</p>
      </div>`,
      showCancelButton: true,
      confirmButtonText: "ยืนยัน (ไม่ทับที่อยู่)",
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#f59e0b",
      cancelButtonColor: "#64748b",
    });
    if (!confirmRes.isConfirmed) {
      return;
    }
  }

  isSaving.value = true;
  const timestamp = Date.now();
  const multiPathUpdates = {};

  // 1. Save or Clear Nickname
  // 🛡️ Strict Identity Key Guard:
  // - NEVER write/delete `nicknames/` for proxy/manual edits (prevents permanent global hijacking like "กุ้ง" -> "พี่กวาง").
  // - For real YouTube accounts, update `nicknames/${safeTargetUid}` (Channel ID) and ONLY touch `nicknames/${safeReal}`
  //   when `rawReal` is a globally unique YouTube `@handle` (never plain Thai names).
  const safeTargetUid = sanitizeDbKey(targetUid);
  const canTouchNickKey =
    !isProxyContext && originalUid && !isTemporaryOrSyntheticUid(originalUid) && safeTargetUid !== "invalid_key";

  if (canTouchNickKey && (trimmedNick || isClearingNickname)) {
    const nickPayload = isClearingNickname
      ? null
      : {
          nick: trimmedNick,
          realName: rawReal,
          updatedAt: timestamp,
        };
    multiPathUpdates[`nicknames/${safeTargetUid}`] = nickPayload;

    if (rawReal && originalUid !== rawReal && isYouTubeHandle(rawReal)) {
      const safeReal = sanitizeDbKey(rawReal);
      if (safeReal !== safeTargetUid && safeReal !== "invalid_key") {
        multiPathUpdates[`nicknames/${safeReal}`] = nickPayload;
      }
    }
  } else if (isClearingNickname && !isProxyContext && rawReal && isYouTubeHandle(rawReal)) {
    const safeReal = sanitizeDbKey(rawReal);
    if (safeReal !== "invalid_key") {
      multiPathUpdates[`nicknames/${safeReal}`] = null;
    }
  }

  // 2. Prepare Address, Contact Channel & Payment Type
  const effectiveName = isClearingNickname ? rawReal : trimmedNick;
  const primaryName = effectiveName || originalDisplayName || rawReal;
  const normKey = normalizeName(primaryName).replace(/[.#$[\]/]/g, "_");
  const cleanAddress = formData.value.address.trim();
  let phoneVal = formData.value.phone.trim();
  let recipientVal = formData.value.recipientName.trim();
  let zipVal = formData.value.postalCode.trim();
  const contactChannelVal = formData.value.contactChannel || "";
  const paymentTypeVal = formData.value.paymentType || "";

  if (cleanAddress) {
    // Always re-extract postal code from edited address so province changes never retain stale zip
    const zipMatch = cleanAddress.match(/\b[1-9]\d{4}\b/);
    if (zipMatch) {
      zipVal = zipMatch[0];
    }
    if (!phoneVal) {
      const phoneMatch = cleanAddress.match(/0\d{1,2}[-\s]?\d{3,4}[-\s]?\d{4}/);
      if (phoneMatch) phoneVal = phoneMatch[0];
    }
  }

  // 3. Save to address_book
  // 🛡️ Cross-Customer Address Guard: When renaming to another existing customer (`collision.hasCollision`),
  // NEVER overwrite target customer's address_book with the old customer's loaded form fields!
  // Also skip creating an empty ghost address_book entry when only clearing a wrong nickname.
  const hasProfileFields = Boolean(
    cleanAddress || phoneVal || recipientVal || contactChannelVal || paymentTypeVal
  );
  if (normKey && !collision.hasCollision) {
    if (!isClearingNickname || hasProfileFields) {
      multiPathUpdates[`address_book/${normKey}/name`] = primaryName;
      multiPathUpdates[`address_book/${normKey}/contactChannel`] = contactChannelVal;
      multiPathUpdates[`address_book/${normKey}/paymentType`] = paymentTypeVal;
      if (phoneVal) multiPathUpdates[`address_book/${normKey}/phone`] = phoneVal;
      if (recipientVal) multiPathUpdates[`address_book/${normKey}/recipientName`] = recipientVal;
      if (cleanAddress) {
        multiPathUpdates[`address_book/${normKey}/address`] = cleanAddress;
        multiPathUpdates[`address_book/${normKey}/recipientName`] = recipientVal || primaryName;
        multiPathUpdates[`address_book/${normKey}/phone`] = phoneVal || "";
        multiPathUpdates[`address_book/${normKey}/postalCode`] = zipVal || "";

        // Maintain addresses list (filter null holes safely)
        const addrs = existingAddressList.value.filter(Boolean).map((a) => ({ ...a }));
        const activeId = existingActiveAddrId.value || "addr_" + timestamp;
        const addrObj = {
          id: activeId,
          label: "ที่อยู่หลัก",
          recipientName: recipientVal || primaryName,
          phone: phoneVal || "",
          address: cleanAddress,
          postalCode: zipVal || "",
          contactChannel: contactChannelVal,
          paymentType: paymentTypeVal,
        };
        if (addrs.length > 0) {
          const foundIdx = addrs.findIndex((a) => a && a.id === activeId);
          if (foundIdx >= 0) addrs[foundIdx] = { ...addrs[foundIdx], ...addrObj };
          else addrs[0] = { ...addrs[0], ...addrObj };
        } else {
          addrs.push(addrObj);
        }
        multiPathUpdates[`address_book/${normKey}/addresses`] = addrs;
        multiPathUpdates[`address_book/${normKey}/selectedAddressId`] = activeId;
      }
      multiPathUpdates[`address_book/${normKey}/updatedAt`] = timestamp;
    }
  }

  // 4. Save to delivery_customers (if customer exists in shipping manager)
  // 🛡️ Cross-Customer Delivery Guard: NEVER rename Customer A's delivery_customers record to Customer B
  // when Customer B already exists (or during proxy reassign), which would hijack Customer A's orders/address!
  if (matchedCustId.value && !collision.hasCollision && !(isProxyContext && collision.isNameChanged)) {
    if (effectiveName) {
      multiPathUpdates[`delivery_customers/${matchedCustId.value}/name`] = effectiveName;
    }
    multiPathUpdates[`delivery_customers/${matchedCustId.value}/contactChannel`] = contactChannelVal;
    multiPathUpdates[`delivery_customers/${matchedCustId.value}/paymentType`] = paymentTypeVal;
    if (phoneVal) multiPathUpdates[`delivery_customers/${matchedCustId.value}/phone`] = phoneVal;
    if (recipientVal) multiPathUpdates[`delivery_customers/${matchedCustId.value}/recipientName`] = recipientVal;
    if (cleanAddress) {
      multiPathUpdates[`delivery_customers/${matchedCustId.value}/address`] = cleanAddress;
      multiPathUpdates[`delivery_customers/${matchedCustId.value}/recipientName`] = recipientVal || primaryName;
      multiPathUpdates[`delivery_customers/${matchedCustId.value}/phone`] = phoneVal || "";
      multiPathUpdates[`delivery_customers/${matchedCustId.value}/postalCode`] = zipVal || "";

      const addrs = existingAddressList.value.filter(Boolean).map((a) => ({ ...a }));
      const activeId = existingActiveAddrId.value || "addr_" + timestamp;
      const addrObj = {
        id: activeId,
        label: "ที่อยู่หลัก",
        recipientName: recipientVal || primaryName,
        phone: phoneVal || "",
        address: cleanAddress,
        postalCode: zipVal || "",
        contactChannel: contactChannelVal,
        paymentType: paymentTypeVal,
      };
      if (addrs.length > 0) {
        const foundIdx = addrs.findIndex((a) => a && a.id === activeId);
        if (foundIdx >= 0) addrs[foundIdx] = { ...addrs[foundIdx], ...addrObj };
        else addrs[0] = { ...addrs[0], ...addrObj };
      } else {
        addrs.push(addrObj);
      }
      multiPathUpdates[`delivery_customers/${matchedCustId.value}/addresses`] = addrs;
      multiPathUpdates[`delivery_customers/${matchedCustId.value}/selectedAddressId`] = activeId;
    }
    multiPathUpdates[`delivery_customers/${matchedCustId.value}/updatedAt`] = timestamp;
    const original = customerStore.deliveryCustomersRaw?.[matchedCustId.value];
    if (original?.labelPrinted && ["address", "recipientName", "phone", "postalCode", "paymentType", "contactChannel"].some(field => {
      const path = `delivery_customers/${matchedCustId.value}/${field}`;
      return path in multiPathUpdates && multiPathUpdates[path] !== original[field];
    })) {
      multiPathUpdates[`delivery_customers/${matchedCustId.value}/labelPrinted`] = false;
      multiPathUpdates[`delivery_customers/${matchedCustId.value}/labelPrintedAt`] = null;
    }
  }

  // 5. Update Customer Name in Stock Items (รายการสินค้า)
  const targetVideoId = currentChat.value.videoId || systemStore.currentVideoId;
  let updatedStockCount = 0;
  const affectedStockItems = [];
  const reassignedUid =
    collision.hasCollision || (isProxyContext && collision.isNameChanged)
      ? (collision.existingDeliveryId || `proxy-reassign-${timestamp}-${Math.random().toString(36).slice(2, 6)}`)
      : null;

  if (effectiveName && targetVideoId) {
    let currentStockData = stockStore.stockData || {};
    try {
      const stockSnap = await get(dbRef(db, `stock/${targetVideoId}`));
      if (stockSnap.exists()) {
        currentStockData = stockSnap.val();
      }
    } catch (e) {
      console.warn("CustomerQuickEditModal: Failed to fetch stock snapshot, falling back to local:", e);
    }

    const oldDisplayName = originalDisplayName;
    const chatAuthor = currentChat.value.authorName;
    const chatReal = currentChat.value.realName;
    const chatUid = originalUid;

    const matchCandidates = [
      oldDisplayName,
      chatAuthor,
      chatReal,
      rawReal,
    ].filter(Boolean);

    // 🛡️ Scoped Proxy Match: When editing a specific proxy message with a unique proxyUid,
    // ONLY modify stock items belonging to THAT proxyUid (never sweep unrelated bookings of another customer with the same name).
    const strictProxyUidOnly = Boolean(isProxyContext && chatUid && chatUid !== "manual");

    const isCustomerMatch = (itemOwner, itemUid) => {
      // 1. Direct UID match
      if (chatUid && itemUid && itemUid === chatUid) {
        return true;
      }
      if (strictProxyUidOnly || (isChannel(chatUid) && isChannel(itemUid))) {
        return false;
      }
      // 2. Owner name match
      const normItemOwner = normalizeCustomerName(itemOwner);
      if (normItemOwner) {
        for (const cand of matchCandidates) {
          if (normItemOwner === normalizeCustomerName(cand)) {
            return true;
          }
        }
      }
      // 3. Fallback: match if itemUid holds previous name
      if (itemUid) {
        const normItemUid = normalizeCustomerName(itemUid);
        for (const cand of matchCandidates) {
          if (normItemUid === normalizeCustomerName(cand)) {
            return true;
          }
        }
      }
      return false;
    };

    Object.entries(currentStockData).forEach(([numStr, item]) => {
      if (!item) return;
      const num = parseInt(numStr, 10);
      let itemChanged = false;
      let newQueue = null;

      // Check main owner
      let ownerChanged = false;
      if (item.owner && item.owner !== effectiveName && isCustomerMatch(item.owner, item.uid)) {
        multiPathUpdates[`stock/${targetVideoId}/${num}/owner`] = effectiveName;
        if (reassignedUid) {
          multiPathUpdates[`stock/${targetVideoId}/${num}/uid`] = reassignedUid;
        }
        itemChanged = true;
        ownerChanged = true;
      }

      // Check reservation queue
      if (Array.isArray(item.queue) && item.queue.length > 0) {
        let queueChanged = false;
        newQueue = item.queue.map((q) => {
          if (q && q.owner && q.owner !== effectiveName && isCustomerMatch(q.owner, q.uid)) {
            queueChanged = true;
            return reassignedUid ? { ...q, owner: effectiveName, uid: reassignedUid } : { ...q, owner: effectiveName };
          }
          return q;
        });

        if (queueChanged) {
          multiPathUpdates[`stock/${targetVideoId}/${num}/queue`] = newQueue;
          itemChanged = true;
        } else {
          newQueue = null;
        }
      }

      if (itemChanged) {
        updatedStockCount++;
        affectedStockItems.push({ num, ownerChanged, newQueue });
      }
    });
  }

  // 6. Sync displayName on existing live chat messages in Firebase RTDB so page reloads reflect rename/clear
  const matchedChatMessages = [];
  if (effectiveName && chatStore.messages) {
    chatStore.messages.forEach((m) => {
      if (isProxyContext) {
        if (originalUid && m.proxyUid && m.proxyUid === originalUid) {
          matchedChatMessages.push(m);
        }
        return;
      }
      const matchesUid = Boolean(originalUid && m.uid && m.uid === originalUid);
      if (isChannel(originalUid) && isChannel(m.uid) && !matchesUid) return;
      const matchesReal = Boolean(rawReal && (m.realName === rawReal || m.authorName === rawReal));
      const matchesDisplay = Boolean(originalDisplayName && m.displayName === originalDisplayName);
      if (matchesUid || matchesReal || matchesDisplay) {
        matchedChatMessages.push(m);
        if (targetVideoId && m._firebaseKey && m.displayName !== effectiveName) {
          const safeMsgKey = sanitizeDbKey(m._firebaseKey);
          if (safeMsgKey !== "invalid_key") {
            multiPathUpdates[`chats/${targetVideoId}/${safeMsgKey}/displayName`] = effectiveName;
          }
        }
      }
    });
  }

  try {
    if (Object.keys(multiPathUpdates).length > 0) {
      await update(dbRef(db), multiPathUpdates);
    }

    // Local memory update for chat rows ONLY AFTER Firebase write succeeds
    if (effectiveName && matchedChatMessages.length > 0) {
      matchedChatMessages.forEach((m) => {
        if (isProxyContext) {
          m.proxyCustomerName = effectiveName;
          m._cachedProxyName = effectiveName;
        } else {
          m.displayName = effectiveName;
        }
      });
    }

    // Local memory update for stock items (only update owner when owner actually matched!)
    if (effectiveName && affectedStockItems.length > 0 && stockStore.stockData) {
      affectedStockItems.forEach(({ num, ownerChanged, newQueue }) => {
        const item = stockStore.stockData[num];
        if (item) {
          if (ownerChanged && item.owner && item.owner !== effectiveName) {
            item.owner = effectiveName;
            if (reassignedUid) item.uid = reassignedUid;
          }
          if (newQueue) {
            item.queue = newQueue;
          }
        }
      });
    }

    // Auto-sync delivery customers count for this video (use separate UIDs when name changed!)
    if (updatedStockCount > 0 && targetVideoId) {
      const newSyncUid = reassignedUid || (!collision.isNameChanged ? targetUid : null);
      syncDeliveryCustomerForOwner(effectiveName, newSyncUid, targetVideoId).catch((e) =>
        console.warn("Delivery sync error for new name:", e)
      );
      const oldName = originalDisplayName;
      if (oldName && oldName !== effectiveName) {
        const oldSyncUid = matchedCustId.value || (!reassignedUid ? null : originalUid);
        syncDeliveryCustomerForOwner(oldName, oldSyncUid, targetVideoId).catch((e) =>
          console.warn("Delivery sync error for old name:", e)
        );
      }
    }

    const stockMsg = updatedStockCount > 0 ? ` (อัปเดตในสินค้า ${updatedStockCount} รายการ)` : "";
    const successTitle = isClearingNickname
      ? `ลบชื่อเล่นแล้ว — กลับไปใช้ชื่อ "${rawReal}"${stockMsg}`
      : `บันทึกข้อมูล "${primaryName}" สำเร็จ${stockMsg}`;
    Swal.fire({
      icon: "success",
      title: successTitle,
      toast: true,
      position: "top-end",
      showConfirmButton: false,
      timer: 2000,
    });
    isSaving.value = false;
    close(true);
  } catch (err) {
    console.error("CustomerQuickEditModal save error:", err);
    Swal.fire({
      icon: "error",
      title: "บันทึกไม่สำเร็จ",
      text: err.message || "เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล",
      timer: 2500,
      toast: true,
      position: "top-end",
      showConfirmButton: false,
    });
  } finally {
    isSaving.value = false;
  }
}

function handleEscKey(e) {
  if (e.key === "Escape" && isOpen.value && !isSaving.value) {
    if (isAddressModalOpen.value) {
      isAddressModalOpen.value = false;
      return;
    }
    close();
  }
}

onMounted(() => window.addEventListener("keydown", handleEscKey));
onUnmounted(() => window.removeEventListener("keydown", handleEscKey));

defineExpose({
  open,
  close,
});
</script>

<style scoped>
/* Overlay Backdrop */
.cqe-overlay {
  position: fixed;
  inset: 0;
  background: rgba(6, 10, 18, 0.86);
  z-index: 99999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  animation: cqeFadeIn 0.15s ease-out;
}

/* Modal Card */
.cqe-modal {
  background: #1e1e24;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 14px;
  width: 100%;
  max-width: 480px;
  box-shadow: 0 20px 45px rgba(0, 0, 0, 0.7);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: #f8fafc;
  animation: cqeSlideUp 0.18s ease-out;
}

/* Header */
.cqe-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px 10px;
}

.cqe-header-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1.25em;
  font-weight: 800;
  color: #ffffff;
  letter-spacing: 0.2px;
}

.cqe-title-icon {
  color: #818cf8;
  font-size: 1.1em;
}

.cqe-close-btn {
  background: transparent;
  border: none;
  color: #94a3b8;
  font-size: 1.2em;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: all 0.15s ease;
}

.cqe-close-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
}

/* Sub-banner (ชื่อจริง) */
.cqe-sub-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 20px 12px;
  font-size: 0.9em;
  color: #94a3b8;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.cqe-yt-icon {
  color: #ef4444;
  font-size: 1em;
}

.cqe-sub-text b {
  color: #e2e8f0;
  font-weight: 600;
}

/* Loading */
.cqe-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 40px 20px;
  color: #94a3b8;
  font-size: 1em;
}

.cqe-loading i {
  color: #818cf8;
  font-size: 1.4em;
}

/* Body */
.cqe-body {
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-height: 70vh;
  overflow-y: auto;
}

.cqe-form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.cqe-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.92em;
  font-weight: 700;
  color: #cbd5e1;
}

.cqe-label-sub {
  font-size: 0.85em;
  font-weight: 600;
  color: #94a3b8;
}

.cqe-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
}

.cqe-btn-clear-nick {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 7px;
  border: 1px solid rgba(244, 63, 94, 0.45);
  background: rgba(244, 63, 94, 0.14);
  color: #fda4af;
  font-size: 0.78em;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  font-family: inherit;
}

.cqe-btn-clear-nick:hover:not(:disabled) {
  background: rgba(244, 63, 94, 0.28);
  border-color: rgba(251, 113, 133, 0.75);
  color: #ffffff;
}

.cqe-btn-clear-nick:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.cqe-clear-nick-hint {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 2px;
  padding: 7px 10px;
  border-radius: 8px;
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(245, 158, 11, 0.35);
  color: #fde68a;
  font-size: 0.82em;
  line-height: 1.4;
}

.cqe-parse-badge {
  font-size: 0.82em;
  font-weight: 600;
  color: #34d399;
  background: rgba(16, 185, 129, 0.15);
  border: 1px solid rgba(16, 185, 129, 0.35);
  padding: 2px 8px;
  border-radius: 10px;
}

/* Inputs */
.cqe-input {
  background: #111827;
  border: 1px solid #334155;
  border-radius: 8px;
  color: #f8fafc;
  font-size: 0.96em;
  padding: 10px 12px;
  transition: all 0.15s ease;
  width: 100%;
  box-sizing: border-box;
  font-family: inherit;
}

.cqe-input:focus {
  border-color: #22c55e;
  box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.22);
  outline: none;
}

.cqe-input::placeholder {
  color: #64748b;
  font-size: 0.9em;
}

.cqe-input-sm {
  padding: 8px 10px;
  font-size: 0.9em;
}

.cqe-textarea {
  resize: vertical;
  min-height: 75px;
  line-height: 1.45;
}

/* 2-column row */
.cqe-row-2col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

/* Contact Channel Pill Options */
.cqe-channel-options {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.cqe-channel-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  border-radius: 18px;
  border: 1px solid #334155;
  background: #0f172a;
  color: #94a3b8;
  font-size: 0.88em;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
  user-select: none;
}

.cqe-channel-btn:hover {
  border-color: #64748b;
  color: #e2e8f0;
  background: rgba(255, 255, 255, 0.04);
}

.cqe-channel-btn.active.none {
  background: rgba(148, 163, 184, 0.18);
  color: #f1f5f9;
  border: 1px dashed #94a3b8;
}

.cqe-channel-btn.active.line {
  background: rgba(34, 197, 94, 0.18);
  color: #4ade80;
  border: 1px solid #22c55e;
}

.cqe-channel-btn.active.lineoa {
  background: rgba(16, 185, 129, 0.18);
  color: #34d399;
  border: 1px solid #10b981;
}

.cqe-channel-btn.active.phone {
  background: rgba(59, 130, 246, 0.18);
  color: #60a5fa;
  border: 1px solid #3b82f6;
}

.cqe-channel-btn.active.transfer {
  background: rgba(99, 102, 241, 0.2);
  color: #818cf8;
  border: 1px solid #6366f1;
}

.cqe-channel-btn.active.cod {
  background: rgba(245, 158, 11, 0.2);
  color: #fbbf24;
  border: 1px solid #f59e0b;
}

/* Footer */
.cqe-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding: 14px 20px 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(0, 0, 0, 0.15);
}

.cqe-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.95em;
  font-weight: 700;
  padding: 8px 22px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  transition: all 0.15s ease;
  font-family: inherit;
}

.cqe-btn-cancel {
  background: #475569;
  color: #f1f5f9;
}

.cqe-btn-cancel:hover:not(:disabled) {
  background: #334155;
  color: #ffffff;
}

.cqe-btn-save {
  background: #6366f1;
  color: #ffffff;
  box-shadow: 0 4px 12px rgba(99, 102, 241, 0.35);
}

.cqe-btn-save:hover:not(:disabled) {
  background: #4f46e5;
  box-shadow: 0 6px 16px rgba(99, 102, 241, 0.5);
  transform: translateY(-1px);
}

.cqe-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Blacklist Management Row */
.cqe-blacklist-group {
  margin-top: 6px;
  background: rgba(15, 23, 42, 0.4);
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid #334155;
}

.cqe-bl-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 6px;
}

.cqe-bl-status {
  flex: 1;
  min-width: 0;
}

.cqe-bl-badge {
  font-size: 0.82rem;
  padding: 4px 8px;
  border-radius: 6px;
  display: inline-block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.cqe-bl-badge.banned {
  background: rgba(239, 68, 68, 0.2);
  color: #fca5a5;
  border: 1px solid rgba(239, 68, 68, 0.4);
  font-weight: 600;
}

.cqe-bl-badge.normal {
  background: rgba(16, 185, 129, 0.15);
  color: #6ee7b7;
  border: 1px solid rgba(16, 185, 129, 0.3);
}

.cqe-btn-ban-action {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 0.82rem;
  font-weight: 600;
  border: none;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
}

.cqe-btn-ban-action.ban {
  background: #ef4444;
  color: #fff;
}

.cqe-btn-ban-action.ban:hover {
  background: #dc2626;
  transform: translateY(-1px);
}

.cqe-btn-ban-action.unban {
  background: #10b981;
  color: #fff;
}

.cqe-btn-ban-action.unban:hover {
  background: #059669;
  transform: translateY(-1px);
}

/* Animations */
@keyframes cqeFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes cqeSlideUp {
  from { transform: translateY(12px) scale(0.98); opacity: 0; }
  to { transform: translateY(0) scale(1); opacity: 1; }
}

.cqe-fade-enter-active,
.cqe-fade-leave-active {
  transition: opacity 0.15s ease;
}

.cqe-fade-enter-from,
.cqe-fade-leave-to {
  opacity: 0;
}

.cqe-safety-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(56, 189, 248, 0.12);
  border: 1px solid rgba(56, 189, 248, 0.28);
  color: #7dd3fc;
  font-size: 0.78rem;
  line-height: 1.4;
}

.cqe-collision-warning {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 6px;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(245, 158, 11, 0.14);
  border: 1px solid rgba(251, 191, 36, 0.5);
  color: #fde68a;
  font-size: 0.8rem;
  line-height: 1.45;
}

.cqe-collision-warning i {
  margin-top: 2px;
  color: #fbbf24;
  flex-shrink: 0;
}

.cqe-duplicate-error {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 6px;
  padding: 9px 11px;
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.16);
  border: 1px solid rgba(248, 113, 113, 0.65);
  color: #fecaca;
  font-size: 0.8rem;
  line-height: 1.45;
}

.cqe-duplicate-error > i {
  margin-top: 2px;
  color: #f87171;
  flex-shrink: 0;
}

.cqe-duplicate-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}

.cqe-duplicate-sub {
  color: #fca5a5;
  font-size: 0.76rem;
}

.cqe-suggest-btn {
  align-self: flex-start;
  margin-top: 3px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(56, 189, 248, 0.55);
  background: rgba(14, 165, 233, 0.2);
  color: #e0f2fe;
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: background 0.15s ease, transform 0.15s ease;
}

.cqe-suggest-btn:hover {
  background: rgba(14, 165, 233, 0.35);
  transform: translateY(-1px);
}

.cqe-addr-count-badge {
  display: inline-flex;
  align-items: center;
  padding: 1px 8px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.16);
  border: 1px solid rgba(56, 189, 248, 0.35);
  color: #7dd3fc;
  font-size: 0.72rem;
  font-weight: 600;
}

.cqe-btn-open-addr {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  border-radius: 8px;
  border: 1px solid rgba(56, 189, 248, 0.45);
  background: rgba(14, 165, 233, 0.18);
  color: #bae6fd;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, transform 0.15s ease;
}

.cqe-btn-open-addr:hover {
  background: rgba(14, 165, 233, 0.32);
  color: #ffffff;
  transform: translateY(-1px);
}

.cqe-addr-summary-card {
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.28);
  background: rgba(15, 23, 42, 0.65);
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.cqe-addr-summary-card:hover {
  border-color: rgba(56, 189, 248, 0.6);
  background: rgba(15, 23, 42, 0.9);
}

.cqe-addr-summary-card.empty {
  border-style: dashed;
  border-color: rgba(148, 163, 184, 0.35);
}

.cqe-addr-sum-line {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 0.84rem;
  color: #e2e8f0;
  font-weight: 600;
}

.cqe-addr-recipient i,
.cqe-addr-phone i {
  color: #38bdf8;
  margin-right: 4px;
}

.cqe-addr-sum-text {
  font-size: 0.86rem;
  color: #cbd5e1;
  line-height: 1.45;
  white-space: pre-line;
}

.cqe-addr-sum-hint {
  font-size: 0.74rem;
  color: #7dd3fc;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-top: 2px;
}

.cqe-addr-empty-text {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.84rem;
  color: #94a3b8;
  padding: 4px 0;
}

.cqe-addr-modal-host :deep(.cam-overlay) {
  z-index: 100050;
}

/* Mobile Responsive */
@media (max-width: 480px) {
  .cqe-modal {
    max-width: 95vw;
  }
  .cqe-row-2col {
    grid-template-columns: 1fr;
    gap: 10px;
  }
}
</style>
