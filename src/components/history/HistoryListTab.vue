<template>
  <div class="table-container">
    <table class="data-table">
      <thead>
        <tr>
          <th width="64">#</th>
          <th width="86">รหัส</th>
          <th>ลูกค้า & สเปกสินค้า</th>
          <th width="110" class="text-right">ราคา</th>
          <th width="115" class="text-center">ที่มา</th>
          <th width="110">เวลา</th>
          <th width="104" class="text-center">จัดการ</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="orders.length === 0">
          <td colspan="7" class="table-empty-cell">
            <i class="fa-regular fa-face-smile-wink" style="margin-right: 6px; opacity: 0.6;"></i>
            {{ searchQuery ? 'ไม่พบรายการที่ตรงกับคำค้นหา' : 'ยังไม่มีรายการจองในไลฟ์นี้' }}
          </td>
        </tr>
        <tr
          v-for="(order, index) in orders"
          :key="order.stockId"
          class="order-row-clickable"
          @click="$emit('edit', order.stockId)"
        >
          <td class="text-muted">{{ index + 1 }}</td>
          <td>
            <span class="list-stock-badge">#{{ order.stockId }}</span>
          </td>
          <td>
            <div class="customer-name-row">
              <span class="customer-name">
                <CustomerTierBadge
                  :tier="getOwnerTier(order.owner, order.uid)"
                  :tooltip="getOwnerTierTooltip(order.owner, order.uid)"
                  size="sm"
                  class="history-tier-badge"
                />
                <span>{{ order.owner }}</span>
              </span>
              <span
                v-if="order.backdated"
                class="list-backdated-tag"
                :title="getBookingTooltip(order.timestamp, true)"
              >
                <i class="fa-solid fa-clock-rotate-left"></i> ย้อนหลัง
              </span>
            </div>
            <div v-if="formatFullStockDetails(order)" class="history-list-spec">
              <i class="fa-solid fa-ruler"></i> {{ formatFullStockDetails(order) }}
            </div>
          </td>
          <td class="text-right list-price-cell">
            <span v-if="order.price && Number(order.price) > 0">฿{{ Number(order.price).toLocaleString() }}</span>
            <span v-else class="text-muted">—</span>
          </td>
          <td class="text-center">
            <span class="source-pill" :class="getSourceBadgeClass(order.method, order.source)">
              {{ formatSourceLabel(order.method, order.source) }}
            </span>
          </td>
          <td class="text-sm text-muted">
            {{ formatTime(order.timestamp) }}
          </td>
          <td class="text-center">
            <div class="action-btns">
              <button
                class="btn-action btn-action-edit"
                @click.stop="$emit('edit', order.stockId)"
                title="แก้ไขคิว / ราคา / ไซส์"
              >
                <i class="fa-solid fa-pen-to-square"></i>
              </button>
              <button
                class="btn-action btn-action-delete"
                @click.stop="$emit('cancel', order.stockId, order.uid, order.owner)"
                title="ยกเลิกการจอง"
              >
                <i class="fa-solid fa-user-xmark"></i>
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import CustomerTierBadge from "../CustomerTierBadge.vue";
import { formatFullStockDetails } from "../../utils/stockSizeUtils";

defineProps({
  orders: { type: Array, required: true },
  searchQuery: { type: String, default: "" },
  getOwnerTier: { type: Function, required: true },
  getOwnerTierTooltip: { type: Function, required: true },
  getBookingTooltip: { type: Function, required: true },
  getSourceBadgeClass: { type: Function, required: true },
  formatSourceLabel: { type: Function, required: true },
  formatTime: { type: Function, required: true },
});

defineEmits(["edit", "cancel"]);
</script>

<style scoped>
.table-container {
  flex: 1;
  overflow-y: auto;
  padding: 0;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
}

.data-table th {
  background: rgba(15, 23, 42, 0.96);
  color: #94a3b8;
  padding: 11px 14px;
  text-align: left;
  font-size: 0.84em;
  font-weight: 600;
  position: sticky;
  top: 0;
  z-index: 2;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.data-table td {
  padding: 11px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  color: #e2e8f0;
  vertical-align: middle;
}

.order-row-clickable {
  cursor: pointer;
  transition: background 0.15s ease;
}

.order-row-clickable:hover td {
  background: rgba(30, 41, 59, 0.72);
}

.table-empty-cell {
  text-align: center;
  padding: 48px 16px !important;
  color: #64748b;
  font-size: 0.95em;
}

.list-stock-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 9px;
  border-radius: 7px;
  background: rgba(229, 184, 105, 0.14);
  border: 1px solid rgba(229, 184, 105, 0.3);
  color: #fde68a;
  font-weight: 800;
  font-size: 0.88em;
  font-variant-numeric: tabular-nums;
}

.customer-name-row {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.customer-name {
  font-weight: 700;
  color: #f8fafc;
}

.history-tier-badge {
  margin-right: 4px;
  vertical-align: -0.22em;
}

.history-list-spec {
  margin-top: 3px;
  font-size: 0.78em;
  color: #93c5fd;
  display: flex;
  align-items: center;
  gap: 5px;
}

.list-backdated-tag {
  font-size: 0.72em;
  font-weight: 600;
  color: #fdba74;
  background: rgba(249, 115, 22, 0.16);
  border: 1px solid rgba(249, 115, 22, 0.35);
  padding: 1px 6px;
  border-radius: 999px;
}

.list-price-cell {
  color: #fde047;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.source-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 0.76em;
  font-weight: 600;
  white-space: nowrap;
}

.source-pill.src-chat {
  background: rgba(56, 189, 248, 0.15);
  color: #7dd3fc;
  border: 1px solid rgba(56, 189, 248, 0.32);
}

.source-pill.src-manual {
  background: rgba(245, 158, 11, 0.16);
  color: #fcd34d;
  border: 1px solid rgba(245, 158, 11, 0.34);
}

.source-pill.src-queue {
  background: rgba(168, 85, 247, 0.16);
  color: #d8b4fe;
  border: 1px solid rgba(168, 85, 247, 0.34);
}

.source-pill.src-ai {
  background: rgba(16, 185, 129, 0.16);
  color: #6ee7b7;
  border: 1px solid rgba(16, 185, 129, 0.34);
}

.text-right { text-align: right; }
.text-center { text-align: center; }
.text-muted { color: #64748b; }
.text-sm { font-size: 0.85em; }

.action-btns {
  display: flex;
  gap: 6px;
  justify-content: center;
}

.btn-action {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  border: 1px solid #475569;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.85em;
  transition: all 0.2s;
}

.btn-action-edit:hover {
  background: #3b82f6;
  border-color: #3b82f6;
  color: white;
}

.btn-action-delete:hover {
  background: #f59e0b;
  border-color: #f59e0b;
  color: white;
}
</style>
