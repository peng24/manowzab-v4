<template>
  <div class="ap-app">
    <!-- 🍋 Minimalist Splash while checking Firebase auth session -->
    <AuthSplash v-if="!authStore.authReady" />

    <!-- 🔒 High-Security Authentication Gate -->
    <AuthGate v-else-if="!authStore.isAuthenticated" />

    <template v-else>
      <!-- ============ STICKY HEADER ============ -->
      <header class="ap-header">
        <div class="ap-header-left">
          <a :href="baseUrl" class="ap-brand-link">
            <span class="ap-logo">🍋</span>
            <span class="ap-brand-name">MANOWZAB</span>
          </a>
          <span class="ap-nav-divider">/</span>
          <div class="ap-title-wrap">
            <h1 class="ap-title">
              <i class="fa-solid fa-address-book text-warning"></i> สมุดที่อยู่ลูกค้า
            </h1>
            <span class="ap-subtitle">Customer Address Book</span>
          </div>
        </div>

        <div class="ap-header-actions">
          <button
            class="ap-act-btn merge"
            :class="{ 'has-dups': duplicateGroups.length > 0 }"
            @click="openMergeModal('')"
            title="ตรวจหาและรวมลูกค้าชื่อซ้ำ / ไอดีซ้ำ / เบอร์ซ้ำ / ที่อยู่ซ้ำ"
          >
            <i class="fa-solid fa-code-merge"></i>
            <span>รวมชื่อซ้ำ</span>
            <span v-if="duplicateGroups.length > 0" class="ap-merge-badge">{{ duplicateGroups.length }}</span>
          </button>
          <button class="ap-act-btn add" @click="openAddCustomer" title="เพิ่มข้อมูลลูกค้า / ที่อยู่ใหม่">
            <i class="fa-solid fa-user-plus"></i> เพิ่มลูกค้าใหม่
          </button>
          <button class="ap-act-btn import" @click="showImportModal = true" title="นำเข้าที่อยู่จาก Note / แชท">
            <i class="fa-solid fa-file-import"></i> นำเข้าจาก Note
          </button>
          <button class="ap-act-btn export" @click="exportCSV" title="ส่งออกเป็นไฟล์ Excel / CSV">
            <i class="fa-solid fa-file-excel"></i> ส่งออก CSV
          </button>

          <span class="ap-header-sep"></span>

          <a :href="baseUrl" class="ap-nav-link" title="กลับหน้าหลัก Command Center">
            <i class="fa-solid fa-desktop"></i> หน้าหลัก
          </a>
          <a :href="`${baseUrl}shipping/`" class="ap-nav-link" title="ไปหน้ารายการจัดส่ง">
            <i class="fa-solid fa-truck-fast"></i> จัดส่ง
          </a>
          <a :href="`${baseUrl}history/`" class="ap-nav-link" title="ไปหน้าประวัติการขาย">
            <i class="fa-solid fa-clock-rotate-left"></i> ประวัติ
          </a>
          <a :href="`${baseUrl}photos/`" class="ap-nav-link" title="ไปหน้ารวมรูปสินค้า & แจ้งรูปเพี้ยน">
            <i class="fa-solid fa-images"></i> รวมรูป
          </a>

          <button class="ap-icon-btn refresh" @click="refreshData" title="รีเฟรชข้อมูล">
            <i class="fa-solid fa-arrows-rotate" :class="{ 'fa-spin': isRefreshing }"></i>
          </button>

          <button class="ap-icon-btn logout" @click="handleLogout" title="ออกจากระบบ">
            <i class="fa-solid fa-arrow-right-from-bracket"></i>
          </button>
        </div>
      </header>
      <UpdatePrompt :has-header-pill="false" />

      <!-- ============ STATS METRICS STRIP ============ -->
      <section class="ap-stats-strip">
        <div class="ap-stat-card">
          <div class="stat-icon-wrap all">
            <i class="fa-solid fa-users"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">ลูกค้าทั้งหมด</span>
            <span class="stat-val">{{ totalCustomersCount }}</span>
          </div>
        </div>

        <div class="ap-stat-card">
          <div class="stat-icon-wrap has-addr">
            <i class="fa-solid fa-location-dot"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">มีที่อยู่จัดส่งแล้ว</span>
            <span class="stat-val text-success">{{ withAddressCount }}</span>
          </div>
        </div>

        <div class="ap-stat-card">
          <div class="stat-icon-wrap no-addr">
            <i class="fa-solid fa-location-cross"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">ยังไม่มีที่อยู่</span>
            <span class="stat-val text-danger">{{ missingAddressCount }}</span>
          </div>
        </div>

        <div class="ap-stat-card">
          <div class="stat-icon-wrap multi-addr">
            <i class="fa-solid fa-house-chimney"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">มีหลายที่อยู่</span>
            <span class="stat-val text-primary">{{ multiAddressCount }}</span>
          </div>
        </div>

        <div class="ap-stat-card">
          <div class="stat-icon-wrap vip">
            <i class="fa-solid fa-crown"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">ลูกค้า VIP (มียอดซื้อ)</span>
            <span class="stat-val text-warning">{{ vipCount }}</span>
          </div>
        </div>

        <div
          class="ap-stat-card is-clickable"
          :class="{ 'is-active-special': activeFilter === 'specialArea' }"
          @click="activeFilter = activeFilter === 'specialArea' ? 'all' : 'specialArea'"
          title="คลิกเพื่อกรองเฉพาะลูกค้าพื้นที่พิเศษ Flash Express"
        >
          <div class="stat-icon-wrap special-area">
            <i class="fa-solid fa-triangle-exclamation"></i>
          </div>
          <div class="stat-info">
            <span class="stat-label">พื้นที่พิเศษ (Flash)</span>
            <span class="stat-val text-special">{{ specialAreaCount }}</span>
          </div>
        </div>
      </section>

      <!-- ============ TOOLBAR & FILTERS ============ -->
      <section class="ap-toolbar">
        <div class="ap-search-box">
          <i class="fa-solid fa-magnifying-glass search-icon"></i>
          <input
            ref="searchInputRef"
            type="text"
            v-model="searchQuery"
            class="ap-search-input"
            placeholder="ค้นหาชื่อลูกค้า, ชื่อผู้รับ, เบอร์โทร, จังหวัด, รหัสไปรษณีย์... (กด / เพื่อค้นหา)"
          />
          <button v-if="searchQuery" class="clear-search-btn" @click="searchQuery = ''" title="ล้างคำค้นหา">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <!-- Filter Chips -->
        <div class="ap-filter-chips">
          <button
            v-for="chip in filterChips"
            :key="chip.key"
            class="ap-filter-chip"
            :class="[
              { active: activeFilter === chip.key },
              chip.accent ? `chip-accent-${chip.accent}` : ''
            ]"
            @click="activeFilter = chip.key"
          >
            {{ chip.label }}
            <span class="chip-count">{{ chip.count }}</span>
          </button>
        </div>

        <!-- Sort Select -->
        <div class="ap-sort-wrap">
          <label class="sort-label"><i class="fa-solid fa-arrow-down-short-wide"></i> เรียงตาม:</label>
          <select v-model="sortBy" class="ap-sort-select">
            <option value="updatedAt">🕒 อัปเดตล่าสุด</option>
            <option value="realSpent">💰 ยอดซื้อจริงสูงสุด (SalesPilot)</option>
            <option value="name">🔤 ชื่อ ก-ฮ</option>
            <option value="bookings">👑 ยอดจองไลฟ์สูงสุด</option>
            <option value="addresses">🏠 จำนวนที่อยู่</option>
          </select>
        </div>
      </section>

      <!-- ============ DESKTOP DATA TABLE ============ -->
      <main class="ap-table-wrapper">
        <table class="ap-table">
          <thead>
            <tr>
              <th class="th-num">#</th>
              <th class="th-cust">ลูกค้า</th>
              <th class="th-recipient">ผู้รับ & เบอร์โทร</th>
              <th class="th-address">ที่อยู่จัดส่ง</th>
              <th class="th-multi">หลายที่อยู่</th>
              <th class="th-status">การจัดส่ง & ช่องทาง</th>
              <th class="th-updated">อัปเดตเมื่อ</th>
              <th class="th-actions">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="filteredCustomers.length === 0" class="tr-empty">
              <td colspan="8">
                <div class="empty-state">
                  <i class="fa-solid fa-users-slash empty-icon"></i>
                  <div class="empty-title">ไม่พบข้อมูลลูกค้า</div>
                  <div class="empty-sub">ลองปรับเงื่อนไขการค้นหา หรือเพิ่มลูกค้าใหม่</div>
                  <button class="btn btn-sm btn-primary" style="margin-top: 10px;" @click="openAddCustomer">
                    <i class="fa-solid fa-plus"></i> เพิ่มลูกค้าคนแรก
                  </button>
                </div>
              </td>
            </tr>

            <tr
              v-for="(cust, idx) in filteredCustomers"
              :key="cust.normKey || idx"
              class="ap-row"
              :class="{ 'has-missing-addr': !cust.hasAddress }"
            >
              <!-- 1. Index -->
              <td class="td-num">{{ idx + 1 }}</td>

              <!-- 2. Customer Name -->
              <td class="td-cust">
                <div class="cust-name-cell">
                  <div class="cust-avatar" :style="{ backgroundColor: getAvatarColor(cust.name) }">
                    {{ cust.name?.[0] || '?' }}
                  </div>
                  <div class="cust-name-info">
                    <span class="cust-main-name" @click="editCustomer(cust)" title="คลิกเพื่อแก้ไขข้อมูล">
                      <CustomerTierBadge
                        :tier="getCustomerTierBySpend(cust.realTotalSpent)"
                        :tooltip="formatCustomerTierTooltip(cust)"
                        size="md"
                      />
                      <span>{{ cust.name }}</span>
                    </span>
                    <div class="cust-badges-row">
                      <span
                        v-if="cust.realTotalSpent > 0"
                        class="badge-real-spent"
                        :class="getCustomerTierBySpend(cust.realTotalSpent).id"
                        :title="formatCustomerTierTooltip(cust)"
                      >
                        {{ getCustomerTierBySpend(cust.realTotalSpent).shortLabel }} · ฿{{ Math.round(cust.realTotalSpent).toLocaleString() }}
                      </span>
                      <span v-if="cust.totalBookings > 0" class="badge-vip" title="ยอดจองสะสมในไลฟ์">
                        ⭐ {{ cust.totalBookings }} ออเดอร์
                      </span>
                      <button
                        v-if="isCustomerDuplicate(cust)"
                        type="button"
                        class="badge-dup-trigger"
                        @click.stop="openMergeModal(cust.name)"
                        title="พบข้อมูลซ้ำกับรายชื่อหรือไอดีอื่น — คลิกเพื่อตรวจสอบไอดี เบอร์โทร ที่อยู่ และรวมชื่อ"
                      >
                        <i class="fa-solid fa-code-merge"></i>
                        {{ cust.deliveryIds.length > 1 ? `ซ้ำ (${cust.deliveryIds.length} ไอดี)` : "พบซ้ำ" }}
                      </button>
                    </div>
                  </div>
                </div>
              </td>

              <!-- 3. Recipient & Phone -->
              <td class="td-recipient">
                <div class="recipient-cell">
                  <div class="recipient-name">
                    <i class="fa-solid fa-user-tag text-muted"></i>
                    <span>{{ cust.recipientName || cust.name || '-' }}</span>
                  </div>
                  <div class="recipient-phone" v-if="cust.phone">
                    <i class="fa-solid fa-phone text-muted"></i>
                    <span>{{ cust.phone }}</span>
                    <button class="mini-copy-btn" @click.stop="copyText(cust.phone, 'คัดลอกเบอร์โทรแล้ว!')" title="คัดลอกเบอร์โทร">
                      <i class="fa-regular fa-copy"></i>
                    </button>
                  </div>
                  <span v-else class="text-dim">-</span>
                </div>
              </td>

              <!-- 4. Address -->
              <td class="td-address">
                <div v-if="cust.hasAddress" class="address-cell-wrap">
                  <div class="address-cell">
                    <span class="address-text" :title="cust.address">{{ cust.address }}</span>
                    <button
                      class="mini-copy-btn addr-copy"
                      @click.stop="copyDeliverySlip(cust)"
                      title="คัดลอกข้อมูลจัดส่งทั้งหมด (ชื่อ, เบอร์, ที่อยู่)"
                    >
                      <i class="fa-regular fa-copy"></i> คัดลอก
                    </button>
                  </div>
                  <div
                    v-if="getCustomerSpecialMeta(cust).info.isSpecial || getCustomerSpecialMeta(cust).info.needsReview"
                    class="address-special-row"
                  >
                    <button
                      v-if="getCustomerSpecialMeta(cust).info.isSpecial"
                      type="button"
                      class="ap-special-fee-pill"
                      :class="{ 'is-custom': getCustomerSpecialMeta(cust).customFee !== null }"
                      @click.stop="promptEditSpecialFee(cust)"
                      :title="`${getCustomerSpecialMeta(cust).info.reason} • คลิกเพื่อระบุค่าจัดส่งพื้นที่พิเศษของคนนี้`"
                    >
                      <span>🏝️ พื้นที่พิเศษ {{ getCustomerSpecialMeta(cust).effectiveFee }}฿</span>
                      <span
                        v-if="getCustomerSpecialMeta(cust).feeInfo?.zoneTypeLabel"
                        class="ap-special-zone-sub"
                      >
                        ({{ getCustomerSpecialMeta(cust).feeInfo.zoneTypeLabel }} {{ getCustomerSpecialMeta(cust).feeInfo.surchargeText }})
                      </span>
                    </button>
                    <button
                      v-else-if="getCustomerSpecialMeta(cust).info.needsReview"
                      type="button"
                      class="ap-special-review-pill"
                      @click.stop="editCustomer(cust)"
                      :title="`${getCustomerSpecialMeta(cust).info.reason} • คลิกเพื่อแก้ไข/ระบุตำบลให้ชัดเจน`"
                    >
                      ⚠️ เช็กตำบลพื้นที่พิเศษ
                    </button>
                  </div>
                </div>
                <div v-else class="no-address-tag">
                  <i class="fa-solid fa-triangle-exclamation"></i> ยังไม่มีที่อยู่
                </div>
              </td>

              <!-- 5. Multi-Address Badge -->
              <td class="td-multi">
                <button
                  class="multi-addr-btn"
                  :class="{ active: cust.addressCount > 1 }"
                  @click="editCustomer(cust)"
                  :title="`มี ${cust.addressCount} ที่อยู่ — คลิกเพื่อดูหรือเลือกที่อยู่หลัก`"
                >
                  <i class="fa-solid fa-house"></i>
                  <span>{{ cust.addressCount }} ที่อยู่</span>
                </button>
              </td>

              <!-- 6. Payment & Channel -->
              <td class="td-status">
                <div class="status-cell">
                  <!-- Payment -->
                  <span v-if="cust.paymentType === 'transfer'" class="pill pay transfer" title="การจัดส่ง: โอนเงิน">
                    <i class="fa-solid fa-money-bill-transfer"></i> โอน
                  </span>
                  <span v-else-if="cust.paymentType === 'cod'" class="pill pay cod" title="การจัดส่ง: COD (เก็บเงินปลายทาง)">
                    <i class="fa-solid fa-box"></i> COD
                  </span>
                  <span v-else class="pill pay unset" title="ยังไม่ระบุรูปแบบจัดส่ง">
                    -
                  </span>

                  <!-- Channel -->
                  <span v-if="cust.contactChannel === 'line'" class="pill channel line" title="ช่องทางติดต่อ: Line">
                    <i class="fa-brands fa-line"></i> Line
                  </span>
                  <span v-else-if="cust.contactChannel === 'lineoa'" class="pill channel lineoa" title="ช่องทางติดต่อ: OA">
                    <i class="fa-solid fa-comment-dots"></i> OA
                  </span>
                  <span v-else-if="cust.contactChannel === 'phone'" class="pill channel phone" title="ช่องทางติดต่อ: โทรศัพท์">
                    <i class="fa-solid fa-phone"></i> โทร
                  </span>
                </div>
              </td>

              <!-- 7. Updated Time -->
              <td class="td-updated">
                <span class="time-text">{{ formatTimeAgo(cust.updatedAt) }}</span>
              </td>

              <!-- 8. Actions -->
              <td class="td-actions">
                <div class="act-btn-group">
                  <button class="row-act-btn edit" @click="editCustomer(cust)" title="แก้ไขข้อมูล">
                    <i class="fa-solid fa-pen-to-square"></i>
                  </button>
                  <button
                    class="row-act-btn merge"
                    :class="{ highlight: isCustomerDuplicate(cust) }"
                    @click="openMergeModal(cust.name)"
                    title="ตรวจไอดี/เบอร์/ที่อยู่ และรวมชื่อซ้ำ"
                  >
                    <i class="fa-solid fa-code-merge"></i>
                  </button>
                  <button class="row-act-btn copy" @click="copyDeliverySlip(cust)" title="คัดลอกข้อมูลส่งพัสดุ">
                    <i class="fa-solid fa-clipboard-list"></i>
                  </button>
                  <button class="row-act-btn delete" @click="confirmDeleteCustomer(cust)" title="ลบออกจากสมุดที่อยู่">
                    <i class="fa-solid fa-trash-can"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </main>

      <!-- ✏️ Modal แก้ไขข้อมูลลูกค้า (ชื่อเล่น, ที่อยู่, ช่องทางติดต่อ) -->
      <CustomerQuickEditModal ref="quickEditModalRef" />

      <!-- 📥 Modal นำเข้าที่อยู่จาก Note / แชท -->
      <AddressImportModal
        v-if="showImportModal"
        :customers="deliveryCustomersList"
        :addressBook="addressBook"
        @close="showImportModal = false"
      />

      <!-- 🔀 Modal ตรวจสอบและรวมลูกค้าชื่อซ้ำ (เช็คไอดี เบอร์โทร ที่อยู่) -->
      <AddressMergeModal
        v-if="showMergeModal"
        :visible="showMergeModal"
        :groups="duplicateGroups"
        :candidates="duplicateCandidates"
        :addressBook="addressBook"
        :deliveryCustomers="deliveryCustomers"
        :nicknames="nicknamesMap"
        :initialFocusCustomerName="mergeFocusName"
        @close="showMergeModal = false"
      />
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, defineAsyncComponent } from "vue";
import { useAuthStore } from "../stores/auth";
import { useCustomerStore } from "../stores/customer";
import { useBlacklistStore } from "../stores/blacklist";
import { useNicknameStore } from "../stores/nickname";
import AuthSplash from "../components/AuthSplash.vue";
import UpdatePrompt from "../components/UpdatePrompt.vue";
const AuthGate = defineAsyncComponent(() => import("../components/AuthGate.vue"));
const CustomerQuickEditModal = defineAsyncComponent(() => import("../components/CustomerQuickEditModal.vue"));
const AddressImportModal = defineAsyncComponent(() => import("../components/AddressImportModal.vue"));
const AddressMergeModal = defineAsyncComponent(() => import("../components/AddressMergeModal.vue"));
import { ref as dbRef, update } from "firebase/database";
import { db } from "../composables/useFirebase";
import { normalizeName } from "../utils/addressParser";
import { escapeHtml } from "../utils/dbUtils";
import {
  buildCustomerDeletePlan,
  findDuplicateCustomerGroups,
  inspectCustomerDeleteState,
} from "../utils/addressMergeUtils";
import {
  getCustomerTierBySpend,
  formatCustomerTierTooltip,
} from "../utils/customerTierUtils";
import CustomerTierBadge from "../components/CustomerTierBadge.vue";
import {
  createFlashSpecialAreaIndex,
  formatSpecialAreaLabel,
  getFlashSpecialAreaFeeInfo,
  getFlashSpecialAreaPreferences,
  matchFlashSpecialArea,
  parseSpecialShippingFee,
  resolveCustomerSpecialShippingFee,
} from "../utils/flashSpecialAreas";
import {
  getInitialFlashSpecialAreaDataset,
  syncFlashSpecialAreas,
} from "../utils/flashSpecialAreasSync";
import { promptCustomerSpecialShippingFee } from "../utils/specialShippingFeePrompt";
import Swal from "sweetalert2";

let refreshTimer = null;

const baseUrl = import.meta.env.BASE_URL || "/";
const authStore = useAuthStore();
const customerStore = useCustomerStore();
const blacklistStore = useBlacklistStore();
const nicknameStore = useNicknameStore();

// State (backed by Centralized Customer Store)
const addressBook = computed(() => customerStore.addressBook || {});
const deliveryCustomers = computed(() => customerStore.deliveryCustomersRaw || {});
const deliveryCustomersList = computed(() => customerStore.deliveryCustomersList || []);
const nicknamesMap = computed(() => nicknameStore.nicknames || {});
const isRefreshing = ref(false);
const searchQuery = ref("");
const activeFilter = ref("all");
const sortBy = ref("updatedAt");
const showImportModal = ref(false);
const showMergeModal = ref(false);
const mergeFocusName = ref("");
const searchInputRef = ref(null);
const quickEditModalRef = ref(null);
const cleanupFns = [];
let isPageUnmounted = false;

// 🏝️ Flash Express Special Area Detection & Per-Customer Fee
const flashAreaDataset = ref(getInitialFlashSpecialAreaDataset());
const flashAreaPrefs = ref(getFlashSpecialAreaPreferences());
const flashAreaIndex = computed(() => createFlashSpecialAreaIndex(flashAreaDataset.value));

async function runSilentFlashAreasSync() {
  try {
    const res = await syncFlashSpecialAreas({ force: false });
    if (!isPageUnmounted && res?.dataset) {
      flashAreaDataset.value = res.dataset;
    }
  } catch {
    /* keep cached/bundled snapshot */
  }
}

function cleanupListeners() {
  cleanupFns.forEach((fn) => {
    if (typeof fn === "function") fn();
  });
  cleanupFns.length = 0;
}

// Load Firebase Real-time listeners via Centralized Stores
function initListeners() {
  cleanupListeners();
  cleanupFns.push(customerStore.initCustomerListeners());
  cleanupFns.push(blacklistStore.initBlacklistListener());
  cleanupFns.push(nicknameStore.initNicknameListener());
  runSilentFlashAreasSync();
}

// Aggregated Unified Customer List
const allCustomers = computed(() => {
  const map = new Map();

  // 1. Process central address_book entries (merge duplicates instead of overwriting)
  Object.entries(addressBook.value || {}).forEach(([normKey, book]) => {
    if (!book) return;
    const name = book.name || normKey;
    const norm = normalizeName(name);

    const rawAddrs = book.addresses;
    const addresses = Array.isArray(rawAddrs)
      ? rawAddrs.filter(Boolean)
      : (rawAddrs && typeof rawAddrs === "object" ? Object.values(rawAddrs).filter(Boolean) : []);
    const activeAddr = addresses.find((a) => a.id === book.selectedAddressId) || addresses[0] || null;

    const fullAddr = activeAddr?.address || book.address || "";
    const recName = activeAddr?.recipientName || book.recipientName || name;
    const phone = activeAddr?.phone || book.phone || "";
    const postal = activeAddr?.postalCode || book.postalCode || "";
    const contact = activeAddr?.contactChannel || book.contactChannel || "";
    const payment = activeAddr?.paymentType || book.paymentType || "";
    const specialFee =
      parseSpecialShippingFee(activeAddr?.specialShippingFee) ??
      parseSpecialShippingFee(book.specialShippingFee);
    const addrCount = Math.max(addresses.length, fullAddr ? 1 : 0);
    const rawStats = book.salesStats && typeof book.salesStats === "object" ? book.salesStats : null;
    const realTotalSpent = Number(rawStats?.totalSpent) || 0;
    const realYearSpent = Number(rawStats?.yearSpent) || 0;
    const realOrderCount = Number(rawStats?.orderCount) || 0;
    const realSpendRank = Number(rawStats?.spendRank) || 0;
    const vipTier = String(rawStats?.vipTier || "").trim();

    if (map.has(norm)) {
      const existing = map.get(norm);
      if (realTotalSpent > (existing.realTotalSpent || 0)) {
        existing.realTotalSpent = realTotalSpent;
        existing.realYearSpent = realYearSpent;
        existing.realOrderCount = realOrderCount;
        existing.realSpendRank = realSpendRank;
        existing.vipTier = vipTier;
      }
      if (!existing.addressBookKeys.includes(normKey)) {
        existing.addressBookKeys.push(normKey);
      }
      if (!existing.hasAddress && fullAddr && fullAddr.trim()) {
        existing.address = fullAddr;
        existing.hasAddress = true;
        existing.recipientName = recName || existing.recipientName;
        existing.phone = phone || existing.phone;
        existing.postalCode = postal || existing.postalCode;
        existing.addresses = addresses;
        existing.selectedAddressId = book.selectedAddressId || activeAddr?.id || "";
      }
      if (existing.specialShippingFee === null && specialFee !== null) {
        existing.specialShippingFee = specialFee;
      }
      existing.addressCount = Math.max(existing.addressCount, addrCount);
      if (!existing.contactChannel && contact) existing.contactChannel = contact;
      if (!existing.paymentType && payment) existing.paymentType = payment;
      if ((book.updatedAt || 0) > (existing.updatedAt || 0)) {
        existing.updatedAt = book.updatedAt || 0;
      }
      return;
    }

    map.set(norm, {
      normName: norm,
      normKey,
      addressBookKeys: [normKey],
      deliveryIds: [],
      name,
      recipientName: recName,
      phone,
      address: fullAddr,
      postalCode: postal,
      addresses,
      selectedAddressId: book.selectedAddressId || activeAddr?.id || "",
      hasAddress: Boolean(fullAddr && fullAddr.trim()),
      addressCount: addrCount,
      contactChannel: contact,
      paymentType: payment,
      specialShippingFee: specialFee,
      totalBookings: 0,
      realTotalSpent,
      realYearSpent,
      realOrderCount,
      realSpendRank,
      vipTier,
      updatedAt: book.updatedAt || 0,
      rawBook: book,
    });
  });

  // 2. Merge with delivery_customers (for lifetime purchases and missing customers)
  Object.entries(deliveryCustomers.value || {}).forEach(([id, cust]) => {
    if (!cust || !cust.name) return;
    const norm = normalizeName(cust.name);
    const custSpecialFee = resolveCustomerSpecialShippingFee(cust, null);

    if (map.has(norm)) {
      const existing = map.get(norm);
      if (!existing.deliveryIds.includes(id)) {
        existing.deliveryIds.push(id);
      }
      if (cust.totalBookings && cust.totalBookings > existing.totalBookings) {
        existing.totalBookings = cust.totalBookings;
      }
      if (!existing.hasAddress && cust.address && cust.address.trim()) {
        existing.address = cust.address;
        existing.hasAddress = true;
        existing.recipientName = cust.recipientName || existing.recipientName;
        existing.phone = cust.phone || existing.phone;
        existing.postalCode = cust.postalCode || existing.postalCode;
        existing.addressCount = Math.max(existing.addressCount, 1);
        if (!existing.addresses || existing.addresses.length === 0) {
          existing.addresses = Array.isArray(cust.addresses) ? cust.addresses.filter(Boolean) : [];
          existing.selectedAddressId = cust.selectedAddressId || "";
        }
      }
      if (existing.specialShippingFee === null && custSpecialFee !== null) {
        existing.specialShippingFee = custSpecialFee;
      }
      if (!existing.contactChannel && cust.contactChannel) {
        existing.contactChannel = cust.contactChannel;
      }
      if (!existing.paymentType && cust.paymentType) {
        existing.paymentType = cust.paymentType;
      }
    } else {
      const addresses = Array.isArray(cust.addresses) ? cust.addresses.filter(Boolean) : [];
      const fullAddr = cust.address || "";
      map.set(norm, {
        normName: norm,
        normKey: norm.replace(/[.#$[\]/]/g, "_"),
        addressBookKeys: [],
        deliveryIds: [id],
        name: cust.name,
        recipientName: cust.recipientName || cust.name,
        phone: cust.phone || "",
        address: fullAddr,
        postalCode: cust.postalCode || "",
        addresses,
        selectedAddressId: cust.selectedAddressId || "",
        hasAddress: Boolean(fullAddr && fullAddr.trim()),
        addressCount: Math.max(addresses.length, fullAddr ? 1 : 0),
        contactChannel: cust.contactChannel || "",
        paymentType: cust.paymentType || "",
        specialShippingFee: custSpecialFee,
        totalBookings: cust.totalBookings || 0,
        realTotalSpent: 0,
        realYearSpent: 0,
        realOrderCount: 0,
        realSpendRank: 0,
        vipTier: "",
        updatedAt: cust.updatedAt || 0,
        rawDeliv: cust,
      });
    }
  });

  return Array.from(map.values());
});

// Duplicate customer detection (checks ID, phone, address, recipient, and similar/split names)
const duplicateAnalysis = computed(() =>
  findDuplicateCustomerGroups({
    addressBook: addressBook.value,
    deliveryCustomers: deliveryCustomers.value,
    nicknames: nicknamesMap.value,
  })
);
const duplicateGroups = computed(() => duplicateAnalysis.value.groups || []);
const duplicateCandidates = computed(() => duplicateAnalysis.value.candidates || []);
const duplicateCustomerNormNames = computed(() => {
  const set = new Set();
  for (const g of duplicateGroups.value) {
    for (const m of g.members) {
      if (m.normName) set.add(m.normName);
    }
  }
  return set;
});

function isCustomerDuplicate(cust) {
  if (!cust) return false;
  if (Array.isArray(cust.deliveryIds) && cust.deliveryIds.length > 1) return true;
  return duplicateCustomerNormNames.value.has(normalizeName(cust.name));
}

function openMergeModal(focusName = "") {
  mergeFocusName.value = focusName || "";
  showMergeModal.value = true;
}

// Special Area Lookup Map (O(1) per customer row)
const EMPTY_SPECIAL_META = Object.freeze({
  info: Object.freeze({ isSpecial: false, needsReview: false, reason: "" }),
  customFee: null,
  effectiveFee: 90,
  feeInfo: null,
});

const specialAreaByNorm = computed(() => {
  const map = Object.create(null);
  const idx = flashAreaIndex.value;
  const includeTourism = flashAreaPrefs.value.includeTourism;
  const labelText = flashAreaPrefs.value.labelText;
  const defaultFee = flashAreaPrefs.value.labelFeeBaht;
  const book = addressBook.value;

  for (const c of allCustomers.value) {
    if (!c.hasAddress) continue;
    const info = matchFlashSpecialArea(
      idx,
      { address: c.address || "", postalCode: c.postalCode || "" },
      { includeTourism }
    );
    const customFee =
      c.specialShippingFee ?? resolveCustomerSpecialShippingFee(c, book);
    map[c.normName] = {
      info,
      customFee,
      effectiveFee: customFee ?? defaultFee,
      feeInfo: info.isSpecial
        ? getFlashSpecialAreaFeeInfo(info, {
            labelText,
            labelFeeBaht: customFee ?? undefined,
          })
        : null,
    };
  }
  return map;
});

function getCustomerSpecialMeta(cust) {
  if (!cust?.normName) return EMPTY_SPECIAL_META;
  return specialAreaByNorm.value[cust.normName] || EMPTY_SPECIAL_META;
}

async function promptEditSpecialFee(cust) {
  if (!cust) return;
  if (cust.deliveryIds?.length > 1) {
    await Swal.fire({ icon: "warning", title: "พบหลายบัญชี กรุณาเลือกแก้ค่าส่งรายคนในหน้าจัดส่ง" });
    return;
  }
  const meta = getCustomerSpecialMeta(cust);
  const primaryId =
    Array.isArray(cust.deliveryIds) && cust.deliveryIds.length > 0 ? cust.deliveryIds[0] : "";
  const targetCustomer = {
    id: primaryId,
    name: cust.name,
    address: cust.address || "",
    selectedAddressId: cust.selectedAddressId || "",
    addresses: cust.addresses || [],
    specialShippingFee: meta.customFee,
  };
  await promptCustomerSpecialShippingFee({
    customer: targetCustomer,
    addressBook: addressBook.value,
    specialInfo: meta.info,
    templateLabel: flashAreaPrefs.value.labelText,
  });

}

// Metrics
const totalCustomersCount = computed(() => allCustomers.value.length);
const withAddressCount = computed(() => allCustomers.value.filter((c) => c.hasAddress).length);
const missingAddressCount = computed(() => allCustomers.value.filter((c) => !c.hasAddress).length);
const multiAddressCount = computed(() => allCustomers.value.filter((c) => c.addressCount > 1).length);
const vipCount = computed(() => allCustomers.value.filter((c) => c.totalBookings > 0 || c.realTotalSpent > 0).length);
const duplicateCustomersCount = computed(() => allCustomers.value.filter((c) => isCustomerDuplicate(c)).length);
const specialAreaCount = computed(
  () => allCustomers.value.filter((c) => getCustomerSpecialMeta(c).info.isSpecial).length
);
const specialReviewCount = computed(
  () => allCustomers.value.filter((c) => getCustomerSpecialMeta(c).info.needsReview).length
);

// Filter chips
const filterChips = computed(() => {
  const chips = [
    { key: "all", label: "ทั้งหมด", count: totalCustomersCount.value },
    { key: "specialArea", label: "🏝️ พื้นที่พิเศษ", count: specialAreaCount.value, accent: "special" },
  ];
  if (specialReviewCount.value > 0) {
    chips.push({
      key: "specialReview",
      label: "⚠️ เช็กตำบลพื้นที่พิเศษ",
      count: specialReviewCount.value,
      accent: "review",
    });
  }
  chips.push(
    { key: "duplicates", label: "🔀 พบซ้ำ", count: duplicateCustomersCount.value },
    { key: "hasAddr", label: "📍 มีที่อยู่แล้ว", count: withAddressCount.value },
    { key: "missingAddr", label: "⚠️ ยังไม่มีที่อยู่", count: missingAddressCount.value },
    { key: "multiAddr", label: "🏠 มีหลายที่อยู่", count: multiAddressCount.value },
    { key: "transfer", label: "💳 โอนเงิน", count: allCustomers.value.filter((c) => c.paymentType === "transfer").length },
    { key: "cod", label: "💵 COD", count: allCustomers.value.filter((c) => c.paymentType === "cod").length },
    { key: "vip", label: "👑 ลูกค้า VIP", count: vipCount.value }
  );
  return chips;
});

// Filtered & Sorted Customers
const filteredCustomers = computed(() => {
  let list = allCustomers.value;

  // Filter Tab
  if (activeFilter.value === "specialArea") {
    list = list.filter((c) => getCustomerSpecialMeta(c).info.isSpecial);
  } else if (activeFilter.value === "specialReview") {
    list = list.filter((c) => getCustomerSpecialMeta(c).info.needsReview);
  } else if (activeFilter.value === "duplicates") {
    list = list.filter((c) => isCustomerDuplicate(c));
  } else if (activeFilter.value === "hasAddr") {
    list = list.filter((c) => c.hasAddress);
  } else if (activeFilter.value === "missingAddr") {
    list = list.filter((c) => !c.hasAddress);
  } else if (activeFilter.value === "multiAddr") {
    list = list.filter((c) => c.addressCount > 1);
  } else if (activeFilter.value === "transfer") {
    list = list.filter((c) => c.paymentType === "transfer");
  } else if (activeFilter.value === "cod") {
    list = list.filter((c) => c.paymentType === "cod");
  } else if (activeFilter.value === "vip") {
    list = list.filter((c) => c.totalBookings > 0 || c.realTotalSpent > 0);
  }

  // Search
  const q = searchQuery.value.trim().toLowerCase();
  if (q) {
    list = list.filter((c) => {
      const specialMeta = getCustomerSpecialMeta(c);
      return (
        c.name.toLowerCase().includes(q) ||
        (c.recipientName && c.recipientName.toLowerCase().includes(q)) ||
        (c.phone && c.phone.includes(q)) ||
        (c.address && c.address.toLowerCase().includes(q)) ||
        (c.postalCode && c.postalCode.includes(q)) ||
        (specialMeta.info?.reason && specialMeta.info.reason.toLowerCase().includes(q)) ||
        (specialMeta.feeInfo?.zoneTypeLabel && specialMeta.feeInfo.zoneTypeLabel.toLowerCase().includes(q))
      );
    });
  }

  // Sort
  return [...list].sort((a, b) => {
    if (sortBy.value === "realSpent") {
      if ((b.realTotalSpent || 0) !== (a.realTotalSpent || 0)) {
        return (b.realTotalSpent || 0) - (a.realTotalSpent || 0);
      }
      return (b.totalBookings || 0) - (a.totalBookings || 0);
    }
    if (sortBy.value === "name") {
      return a.name.localeCompare(b.name, "th");
    }
    if (sortBy.value === "bookings") {
      return (b.totalBookings || 0) - (a.totalBookings || 0);
    }
    if (sortBy.value === "addresses") {
      return (b.addressCount || 0) - (a.addressCount || 0);
    }
    // Default updatedAt
    return (b.updatedAt || 0) - (a.updatedAt || 0);
  });
});

// Avatar Colors Generator
function getAvatarColor(name) {
  if (!name) return "#3b82f6";
  const colors = [
    "#ef4444", "#f97316", "#f59e0b", "#10b981", "#06b6d4",
    "#3b82f6", "#6366f1", "#8b5cf6", "#ec4899", "#14b8a6"
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

// Format relative date
function formatTimeAgo(timestamp) {
  if (!timestamp) return "-";
  const now = Date.now();
  const diff = now - timestamp;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "เมื่อสักครู่";
  if (mins < 60) return `${mins} นาทีที่แล้ว`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} ชม. ที่แล้ว`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} วันที่แล้ว`;
  const date = new Date(timestamp);
  return date.toLocaleDateString("th-TH", { day: "numeric", month: "short" });
}

// Copy Helper
async function copyText(text, successMsg = "คัดลอกสำเร็จ!") {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "success",
      title: successMsg,
      showConfirmButton: false,
      timer: 1800,
    });
  } catch (err) {
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "error",
      title: "ไม่สามารถคัดลอกได้",
      showConfirmButton: false,
      timer: 1800,
    });
  }
}

// Copy full courier formatted slip
function copyDeliverySlip(cust) {
  if (!cust.address) {
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "warning",
      title: "ลูกค้ารายนี้ยังไม่มีที่อยู่",
      showConfirmButton: false,
      timer: 2000,
    });
    return;
  }
  const lines = [
    `ชื่อ: ${cust.recipientName || cust.name}`,
    `เบอร์โทร: ${cust.phone || '-'}`,
    `ที่อยู่: ${cust.address}`,
  ];
  if (cust.paymentType === 'cod') {
    lines.push(`(เก็บเงินปลายทาง COD)`);
  }
  copyText(lines.join('\n'), `📋 คัดลอกข้อมูลจัดส่งของ ${cust.name} แล้ว!`);
}

// Actions
function openAddCustomer() {
  if (quickEditModalRef.value) {
    quickEditModalRef.value.open({
      displayName: "",
      realName: "",
    });
  }
}

function editCustomer(cust) {
  if (quickEditModalRef.value) {
    quickEditModalRef.value.open({
      displayName: cust.name,
      realName: cust.name,
    });
  }
}

async function confirmDeleteCustomer(cust) {
  const deleteState = inspectCustomerDeleteState(cust, {
    addressBook: addressBook.value,
    deliveryCustomers: deliveryCustomers.value,
  });

  let deleteMode = null;

  if (deleteState.hasPendingOrders) {
    // 🛡️ Protect active pending orders / scheduled deliveries from accidental deletion
    const pendingDesc = [];
    if (deleteState.pendingItemCount > 0) {
      pendingDesc.push(`สินค้าค้างจัดส่ง <b>${deleteState.pendingItemCount} ชิ้น</b>`);
    }
    if (deleteState.activeDeliveryDates.length > 0) {
      pendingDesc.push(`นัดจัดส่งวันที่ <b>${escapeHtml(deleteState.activeDeliveryDates[0])}</b>`);
    }

    const res = await Swal.fire({
      titleText: `ไม่สามารถลบรายชื่อ "${cust.name}" ถาวรได้`,
      html: `
        <div style="text-align:left;font-size:0.92em;line-height:1.55;color:#cbd5e1;">
          <div>⚠️ ลูกค้ารายนี้ยังมี ${pendingDesc.join(" และ ")} อยู่ในระบบจัดส่ง</div>
          <div style="margin-top:6px;">หากเป็นชื่อซ้ำกับลูกค้าอีกคน แนะนำให้กด <b>"รวมกับชื่ออื่น"</b> แทน เพื่อไม่ให้ยอดจองหายครับ</div>
        </div>
      `,
      icon: "warning",
      showCancelButton: true,
      showDenyButton: true,
      confirmButtonText: "🔀 ไปรวมกับชื่ออื่น",
      denyButtonText: "ลบเฉพาะที่อยู่ (เก็บยอดจองไว้)",
      cancelButtonText: "ปิด",
      confirmButtonColor: "#f59e0b",
      denyButtonColor: "#ef4444",
      cancelButtonColor: "#334155",
    });

    if (res.isConfirmed) {
      openMergeModal(cust.name);
      return;
    }
    if (res.isDenied) {
      deleteMode = "address_only";
    } else {
      return;
    }
  } else if (deleteState.deliveryIds.length > 0 && deleteState.totalBookings > 0 && cust.hasAddress) {
    // VIP with past orders but 0 pending items -> let admin choose full delete vs address-only
    const res = await Swal.fire({
      titleText: `ลบรายชื่อ "${cust.name}"?`,
      html: `
        <div style="text-align:left;font-size:0.92em;line-height:1.55;color:#cbd5e1;">
          <div>ลูกค้ารายนี้ไม่มีสินค้าค้างจัดส่ง (เคยสั่งซื้อสะสม <b>${deleteState.totalBookings} ออเดอร์</b>)</div>
          <div style="margin-top:6px;">ต้องการ <b>ลบรายชื่อออกทั้งหมด</b> หรือ <b>ลบเฉพาะที่อยู่</b>?</div>
        </div>
      `,
      icon: "warning",
      showCancelButton: true,
      showDenyButton: true,
      confirmButtonText: "ลบรายชื่อออกทั้งหมด",
      denyButtonText: "ลบเฉพาะที่อยู่",
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#ef4444",
      denyButtonColor: "#f59e0b",
      cancelButtonColor: "#334155",
    });

    if (res.isConfirmed) {
      deleteMode = "full";
    } else if (res.isDenied) {
      deleteMode = "address_only";
    } else {
      return;
    }
  } else {
    // Standard delete (no pending orders, no VIP history or no address left) -> remove row completely
    const res = await Swal.fire({
      titleText: `ลบรายชื่อ "${cust.name}"?`,
      text: "รายชื่อและที่อยู่ของลูกค้ารายนี้จะถูกลบออกจากสมุดที่อยู่อย่างถาวร",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "ลบรายชื่อ",
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#334155",
    });

    if (!res.isConfirmed) return;
    deleteMode = "full";
  }

  try {
    const { multiPathUpdates } = buildCustomerDeletePlan({
      cust,
      mode: deleteMode,
      addressBook: addressBook.value,
      deliveryCustomers: deliveryCustomers.value,
    });

    if (Object.keys(multiPathUpdates).length > 0) {
      await update(dbRef(db), multiPathUpdates);
    }

    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "success",
      titleText:
        deleteMode === "full"
          ? `ลบรายชื่อ "${cust.name}" ออกจากสมุดที่อยู่สำเร็จ`
          : `ลบเฉพาะที่อยู่ของ "${cust.name}" สำเร็จ (เก็บยอดจองไว้แล้ว)`,
      showConfirmButton: false,
      timer: 2200,
    });
  } catch (err) {
    Swal.fire({
      icon: "error",
      title: "เกิดข้อผิดพลาดในการลบ",
      text: err?.message || String(err),
    });
  }
}

// Export CSV with UTF-8 BOM for Thai Excel
function exportCSV() {
  const list = filteredCustomers.value;
  if (list.length === 0) {
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "info",
      title: "ไม่มีข้อมูลสำหรับส่งออก",
      showConfirmButton: false,
      timer: 2000,
    });
    return;
  }

  const headers = ["ลำดับ", "ชื่อลูกค้า", "ชื่อผู้รับ", "เบอร์โทร", "ที่อยู่", "รหัสไปรษณีย์", "รูปแบบจัดส่ง", "ช่องทางติดต่อ", "ยอดซื้อสะสม", "จำนวนที่อยู่", "พื้นที่พิเศษ"];
  const rows = list.map((c, i) => {
    const specialMeta = getCustomerSpecialMeta(c);
    const specialNote = specialMeta.info.isSpecial
      ? formatSpecialAreaLabel({
          template: flashAreaPrefs.value.labelText,
          feeBaht: specialMeta.customFee,
        })
      : "";
    return [
      i + 1,
      `"${(c.name || '').replace(/"/g, '""')}"`,
      `"${(c.recipientName || '').replace(/"/g, '""')}"`,
      `"${c.phone || ''}"`,
      `"${(c.address || '').replace(/"/g, '""')}"`,
      `"${c.postalCode || ''}"`,
      `"${c.paymentType === 'cod' ? 'COD' : c.paymentType === 'transfer' ? 'โอนเงิน' : ''}"`,
      `"${c.contactChannel || ''}"`,
      c.totalBookings || 0,
      c.addressCount ?? 0,
      `"${specialNote.replace(/"/g, '""')}"`,
    ];
  });

  const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const todayStr = new Date().toISOString().slice(0, 10);
  a.download = `manowzab_address_book_${todayStr}.csv`;
  a.click();
  URL.revokeObjectURL(url);

  Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    title: `📥 ส่งออก CSV ${list.length} รายการสำเร็จ`,
    showConfirmButton: false,
    timer: 2000,
  });
}

function refreshData() {
  isRefreshing.value = true;
  flashAreaPrefs.value = getFlashSpecialAreaPreferences();
  runSilentFlashAreasSync();
  if (refreshTimer) clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    isRefreshing.value = false;
    refreshTimer = null;
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "success",
      title: "รีเฟรชข้อมูลล่าสุดแล้ว",
      showConfirmButton: false,
      timer: 1500,
    });
  }, 400);
}

// Global Keyboard Shortcut: '/' to focus search (never hijack typing inside inputs/modals)
function handleKeydown(e) {
  const activeEl = document.activeElement;
  const isTyping =
    activeEl &&
    (activeEl.tagName === "INPUT" ||
      activeEl.tagName === "TEXTAREA" ||
      activeEl.tagName === "SELECT" ||
      activeEl.isContentEditable);

  if (e.key === "/" && !isTyping && activeEl !== searchInputRef.value) {
    e.preventDefault();
    searchInputRef.value?.focus();
  } else if (e.key === "Escape" && activeEl === searchInputRef.value) {
    searchQuery.value = "";
    searchInputRef.value?.blur();
  }
}

async function handleLogout() {
  const res = await Swal.fire({
    title: "ออกจากระบบ?",
    text: "คุณต้องการออกจากระบบ ใช่หรือไม่",
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "ออกจากระบบ",
    cancelButtonText: "ยกเลิก",
    confirmButtonColor: "#ef4444",
    cancelButtonColor: "#334155",
  });

  if (res.isConfirmed) {
    cleanupListeners();
    if (typeof Swal !== "undefined" && Swal.isVisible()) {
      Swal.close();
    }
    await authStore.logout();
  }
}

watch(
  () => authStore.isAuthenticated,
  (isAuth) => {
    if (isAuth) {
      initListeners();
    } else {
      cleanupListeners();
      if (refreshTimer) {
        clearTimeout(refreshTimer);
        refreshTimer = null;
      }
      if (typeof Swal !== "undefined" && Swal.isVisible()) {
        Swal.close();
      }
    }
  }
);

onMounted(() => {
  if (authStore.isAuthenticated) {
    initListeners();
  }
  window.addEventListener("keydown", handleKeydown);
});

onUnmounted(() => {
  isPageUnmounted = true;
  if (refreshTimer) {
    clearTimeout(refreshTimer);
    refreshTimer = null;
  }
  if (typeof Swal !== "undefined" && Swal.isVisible()) {
    Swal.close();
  }
  cleanupListeners();
  window.removeEventListener("keydown", handleKeydown);
});
</script>

<style>
@import "../assets/style.css";

html, body, #address-app {
  margin: 0;
  padding: 0;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background-color: #0b0f19;
  font-family: var(--font-main, 'Kanit', sans-serif);
  color: #f8fafc;
}

.ap-app {
  display: flex;
  flex-direction: column;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}

/* ============ STICKY HEADER ============ */
.ap-header {
  height: 60px;
  background: #0f1420;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  flex-shrink: 0;
  z-index: 20;
}

.ap-header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ap-brand-link {
  display: flex;
  align-items: center;
  gap: 8px;
  text-decoration: none;
}

.ap-logo {
  font-size: 1.5em;
}

.ap-brand-name {
  font-size: 1.15em;
  font-weight: 800;
  letter-spacing: 1px;
  background: linear-gradient(135deg, #a3e635, #facc15);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.ap-nav-divider {
  color: #475569;
  font-size: 1.1em;
}

.ap-title-wrap {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.ap-title {
  margin: 0;
  font-size: 1.15em;
  font-weight: 700;
  color: #f8fafc;
  display: flex;
  align-items: center;
  gap: 8px;
}

.ap-subtitle {
  font-size: 0.78em;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.ap-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ap-act-btn {
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 0.84em;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s ease;
  border: 1px solid transparent;
}

.ap-act-btn.add {
  background: #10b981;
  color: #fff;
}
.ap-act-btn.add:hover {
  background: #059669;
  transform: translateY(-1px);
}

.ap-act-btn.merge {
  background: rgba(245, 158, 11, 0.14);
  border-color: rgba(245, 158, 11, 0.4);
  color: #fbbf24;
}
.ap-act-btn.merge.has-dups {
  background: rgba(245, 158, 11, 0.24);
  border-color: rgba(251, 191, 36, 0.7);
  color: #fde68a;
}
.ap-act-btn.merge:hover {
  background: rgba(245, 158, 11, 0.32);
  color: #fff;
  transform: translateY(-1px);
}

.ap-merge-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: #f59e0b;
  color: #0b0f19;
  font-size: 0.78em;
  font-weight: 800;
  line-height: 1;
}

.ap-act-btn.import {
  background: rgba(59, 130, 246, 0.15);
  border-color: rgba(59, 130, 246, 0.4);
  color: #60a5fa;
}
.ap-act-btn.import:hover {
  background: rgba(59, 130, 246, 0.25);
  color: #fff;
}

.ap-act-btn.export {
  background: rgba(16, 185, 129, 0.15);
  border-color: rgba(16, 185, 129, 0.4);
  color: #34d399;
}
.ap-act-btn.export:hover {
  background: rgba(16, 185, 129, 0.25);
  color: #fff;
}

.ap-header-sep {
  width: 1px;
  height: 24px;
  background: #334155;
  margin: 0 4px;
}

.ap-nav-link {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 0.84em;
  color: #cbd5e1;
  text-decoration: none;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  transition: all 0.2s ease;
}

.ap-nav-link:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.ap-icon-btn {
  width: 34px;
  height: 34px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: #cbd5e1;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}

.ap-icon-btn:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}

.ap-icon-btn.logout:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #f87171;
  border-color: rgba(239, 68, 68, 0.4);
}

/* ============ STATS METRICS STRIP ============ */
.ap-stats-strip {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
  padding: 12px 20px;
  background: #0f172a;
  border-bottom: 1px solid #1e293b;
  flex-shrink: 0;
}

@media (max-width: 1180px) {
  .ap-stats-strip {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .ap-stats-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.ap-stat-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  background: rgba(30, 41, 59, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 10px;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.ap-stat-card.is-clickable {
  cursor: pointer;
}

.ap-stat-card.is-clickable:hover {
  background: rgba(220, 38, 38, 0.12);
  border-color: rgba(248, 113, 113, 0.4);
}

.ap-stat-card.is-active-special {
  background: rgba(220, 38, 38, 0.18);
  border-color: rgba(248, 113, 113, 0.65);
}

.stat-icon-wrap {
  width: 38px;
  height: 38px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1em;
}

.stat-icon-wrap.all { background: rgba(59, 130, 246, 0.15); color: #60a5fa; }
.stat-icon-wrap.has-addr { background: rgba(16, 185, 129, 0.15); color: #34d399; }
.stat-icon-wrap.no-addr { background: rgba(239, 68, 68, 0.15); color: #f87171; }
.stat-icon-wrap.multi-addr { background: rgba(168, 85, 247, 0.15); color: #c084fc; }
.stat-icon-wrap.vip { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }
.stat-icon-wrap.special-area { background: rgba(239, 68, 68, 0.18); color: #f87171; }
.text-special { color: #fca5a5; }

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-label {
  font-size: 0.76em;
  color: #94a3b8;
}

.stat-val {
  font-size: 1.25em;
  font-weight: 700;
  line-height: 1.2;
}

/* ============ TOOLBAR ============ */
.ap-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 10px 20px;
  background: rgba(15, 23, 42, 0.8);
  border-bottom: 1px solid #1e293b;
  flex-shrink: 0;
  flex-wrap: wrap;
}

.ap-search-box {
  position: relative;
  flex: 1;
  min-width: 280px;
  max-width: 480px;
  display: flex;
  align-items: center;
}

.ap-search-box .search-icon {
  position: absolute;
  left: 12px;
  color: #64748b;
  font-size: 0.9em;
}

.ap-search-input {
  width: 100%;
  padding: 8px 32px 8px 34px;
  background: #0f172a;
  border: 1px solid #334155;
  border-radius: 8px;
  color: #f8fafc;
  font-size: 0.88em;
  font-family: inherit;
  transition: border-color 0.2s ease;
}

.ap-search-input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2);
}

.clear-search-btn {
  position: absolute;
  right: 10px;
  background: transparent;
  border: none;
  color: #64748b;
  cursor: pointer;
  padding: 2px;
}

.ap-filter-chips {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
}

.ap-filter-chip {
  padding: 6px 10px;
  background: rgba(30, 41, 59, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  color: #94a3b8;
  font-size: 0.82em;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
  transition: all 0.2s ease;
}

.ap-filter-chip:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #f8fafc;
}

.ap-filter-chip.active {
  background: rgba(59, 130, 246, 0.2);
  border-color: rgba(59, 130, 246, 0.5);
  color: #60a5fa;
  font-weight: 600;
}

.ap-filter-chip.chip-accent-special {
  border-color: rgba(248, 113, 113, 0.32);
  color: #fca5a5;
}

.ap-filter-chip.chip-accent-special:hover,
.ap-filter-chip.chip-accent-special.active {
  background: rgba(220, 38, 38, 0.24);
  border-color: rgba(248, 113, 113, 0.65);
  color: #fecaca;
  font-weight: 600;
}

.ap-filter-chip.chip-accent-review {
  border-color: rgba(250, 204, 21, 0.35);
  color: #fde047;
}

.ap-filter-chip.chip-accent-review:hover,
.ap-filter-chip.chip-accent-review.active {
  background: rgba(234, 179, 8, 0.22);
  border-color: rgba(250, 204, 21, 0.65);
  color: #fef08a;
  font-weight: 600;
}

.chip-count {
  font-size: 0.82em;
  padding: 1px 5px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 10px;
}

.ap-sort-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sort-label {
  font-size: 0.82em;
  color: #94a3b8;
  white-space: nowrap;
}

.ap-sort-select {
  padding: 6px 10px;
  background: #0f172a;
  border: 1px solid #334155;
  border-radius: 6px;
  color: #f8fafc;
  font-size: 0.82em;
  font-family: inherit;
  cursor: pointer;
}

/* ============ TABLE WORKSPACE ============ */
.ap-table-wrapper {
  flex: 1;
  overflow: auto;
  padding: 0 20px 20px 20px;
  background: #0b0f19;
}

.ap-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 0.88em;
}

.ap-table thead {
  position: sticky;
  top: 0;
  z-index: 10;
  background: #0f172a;
}

.ap-table th {
  padding: 12px 14px;
  text-align: left;
  font-weight: 600;
  color: #94a3b8;
  border-bottom: 2px solid #1e293b;
  white-space: nowrap;
}

.th-num { width: 50px; text-align: center; }
.th-cust { width: 180px; }
.th-recipient { width: 180px; }
.th-address { min-width: 280px; }
.th-multi { width: 110px; text-align: center; }
.th-status { width: 140px; }
.th-updated { width: 110px; }
.th-actions { width: 146px; text-align: center; }

.ap-table tbody tr {
  background: rgba(15, 23, 42, 0.6);
  transition: background 0.15s ease;
}

.ap-table tbody tr:hover {
  background: rgba(30, 41, 59, 0.7);
}

.ap-table td {
  padding: 10px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  vertical-align: middle;
}

.td-num {
  text-align: center;
  color: #64748b;
  font-weight: 600;
  font-size: 0.84em;
}

/* Cust Cell */
.cust-name-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.cust-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  color: #000;
  font-size: 0.9em;
  flex-shrink: 0;
}

.cust-name-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.cust-main-name {
  font-weight: 700;
  color: #f1f5f9;
  cursor: pointer;
  transition: color 0.15s;
}

.cust-main-name:hover {
  color: #38bdf8;
  text-decoration: underline;
}

.cust-badges-row {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  margin-top: 2px;
}

.badge-vip {
  font-size: 0.7em;
  font-weight: 700;
  color: #fbbf24;
  background: rgba(245, 158, 11, 0.15);
  border: 1px solid rgba(245, 158, 11, 0.3);
  padding: 1px 5px;
  border-radius: 4px;
  width: fit-content;
}

.cust-main-name {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.cust-tier-emoji {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.96em;
  line-height: 1;
  flex-shrink: 0;
  user-select: none;
}

.badge-real-spent {
  font-size: 0.72em;
  font-weight: 800;
  color: #fde047;
  background: rgba(245, 158, 11, 0.22);
  border: 1px solid rgba(251, 191, 36, 0.55);
  padding: 1px 6px;
  border-radius: 4px;
  width: fit-content;
}

.badge-real-spent.diamond {
  color: #67e8f9;
  background: rgba(6, 182, 212, 0.24);
  border-color: rgba(34, 211, 238, 0.6);
}

.badge-real-spent.royal {
  color: #fde68a;
  background: rgba(37, 99, 235, 0.28);
  border-color: rgba(250, 204, 21, 0.65);
}

.badge-real-spent.gold {
  color: #fde047;
  background: rgba(234, 179, 8, 0.22);
  border-color: rgba(250, 204, 21, 0.55);
}

.badge-real-spent.silver {
  color: #e2e8f0;
  background: rgba(148, 163, 184, 0.22);
  border-color: rgba(203, 213, 225, 0.5);
}

.badge-real-spent.bronze {
  color: #fdba74;
  background: rgba(194, 65, 12, 0.22);
  border-color: rgba(251, 146, 60, 0.48);
}

.badge-dup-trigger {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 0.69em;
  font-weight: 700;
  font-family: inherit;
  color: #fde68a;
  background: rgba(245, 158, 11, 0.22);
  border: 1px solid rgba(251, 191, 36, 0.5);
  padding: 1px 6px;
  border-radius: 4px;
  cursor: pointer;
  transition: transform 0.15s ease, opacity 0.15s ease;
}

.badge-dup-trigger:hover {
  background: rgba(245, 158, 11, 0.38);
  color: #fff;
  transform: translateY(-1px);
}

/* Recipient Cell */
.recipient-cell {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 0.9em;
}

.recipient-name {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  color: #e2e8f0;
}

.recipient-phone {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #94a3b8;
  font-family: monospace;
  font-size: 0.95em;
}

.mini-copy-btn {
  background: transparent;
  border: none;
  color: #64748b;
  cursor: pointer;
  padding: 2px;
  transition: color 0.15s;
}

.mini-copy-btn:hover {
  color: #38bdf8;
}

/* Address Cell */
.address-cell-wrap {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.address-cell {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.address-special-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.ap-special-fee-pill,
.ap-special-review-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 6px;
  font-family: inherit;
  font-size: 0.78em;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.ap-special-fee-pill {
  background: rgba(220, 38, 38, 0.18);
  border: 1px solid rgba(248, 113, 113, 0.45);
  color: #fca5a5;
}

.ap-special-fee-pill:hover {
  background: rgba(220, 38, 38, 0.32);
  border-color: #f87171;
  color: #ffffff;
}

.ap-special-fee-pill.is-custom {
  background: rgba(234, 88, 12, 0.22);
  border-color: rgba(251, 146, 60, 0.58);
  color: #fed7aa;
}

.ap-special-fee-pill.is-custom:hover {
  background: rgba(234, 88, 12, 0.36);
  border-color: #fb923c;
  color: #ffffff;
}

.ap-special-zone-sub {
  font-weight: 500;
  font-size: 0.92em;
  opacity: 0.88;
}

.ap-special-review-pill {
  background: rgba(234, 179, 8, 0.14);
  border: 1px dashed rgba(250, 204, 21, 0.45);
  color: #fde047;
}

.ap-special-review-pill:hover {
  background: rgba(234, 179, 8, 0.25);
  border-color: #facc15;
}

.address-text {
  color: #cbd5e1;
  font-family: "Sarabun", sans-serif;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.addr-copy {
  flex-shrink: 0;
  padding: 3px 6px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  font-size: 0.78em;
  color: #94a3b8;
  white-space: nowrap;
}

.addr-copy:hover {
  background: rgba(59, 130, 246, 0.2);
  color: #60a5fa;
  border-color: rgba(59, 130, 246, 0.4);
}

.no-address-tag {
  color: #f87171;
  font-size: 0.82em;
  background: rgba(239, 68, 68, 0.1);
  border: 1px dashed rgba(239, 68, 68, 0.3);
  padding: 4px 8px;
  border-radius: 6px;
  width: fit-content;
}

/* Multi-Address Button */
.td-multi {
  text-align: center;
}

.multi-addr-btn {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 0.8em;
  color: #94a3b8;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: all 0.2s;
}

.multi-addr-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.multi-addr-btn.active {
  background: rgba(168, 85, 247, 0.18);
  border-color: rgba(168, 85, 247, 0.45);
  color: #c084fc;
  font-weight: 600;
}

/* Status Cell */
.status-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.76em;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 4px;
  width: fit-content;
}

.pill.pay.transfer { background: rgba(147, 51, 234, 0.2); color: #c084fc; border: 1px solid rgba(147, 51, 234, 0.45); }
.pill.pay.cod { background: rgba(245, 158, 11, 0.18); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.35); }
.pill.pay.unset { color: #64748b; }

.pill.channel.line { background: rgba(6, 199, 85, 0.18); color: #22c55e; border: 1px solid rgba(6, 199, 85, 0.35); }
.pill.channel.lineoa { background: rgba(6, 199, 85, 0.22); color: #4ade80; border: 1px solid rgba(6, 199, 85, 0.45); }
.pill.channel.phone { background: rgba(2, 132, 199, 0.18); color: #38bdf8; border: 1px solid rgba(2, 132, 199, 0.35); }

/* Time */
.time-text {
  font-size: 0.8em;
  color: #64748b;
  white-space: nowrap;
}

/* Actions */
.act-btn-group {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.row-act-btn {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: #94a3b8;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 0.82em;
  transition: all 0.15s ease;
}

.row-act-btn:hover {
  transform: translateY(-1px);
}

.row-act-btn.edit:hover { background: rgba(59, 130, 246, 0.2); color: #60a5fa; border-color: rgba(59, 130, 246, 0.4); }
.row-act-btn.merge.highlight { background: rgba(245, 158, 11, 0.18); color: #fbbf24; border-color: rgba(245, 158, 11, 0.45); }
.row-act-btn.merge:hover { background: rgba(245, 158, 11, 0.28); color: #fde68a; border-color: rgba(251, 191, 36, 0.6); }
.row-act-btn.copy:hover { background: rgba(16, 185, 129, 0.2); color: #34d399; border-color: rgba(16, 185, 129, 0.4); }
.row-act-btn.delete:hover { background: rgba(239, 68, 68, 0.2); color: #f87171; border-color: rgba(239, 68, 68, 0.4); }

/* Empty state */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: #64748b;
}

.empty-icon {
  font-size: 3em;
  margin-bottom: 12px;
  color: #334155;
}

.empty-title {
  font-size: 1.1em;
  font-weight: 600;
  color: #94a3b8;
}

.empty-sub {
  font-size: 0.85em;
  margin-top: 4px;
}
</style>
