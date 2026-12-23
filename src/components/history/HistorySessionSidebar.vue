<template>
  <div class="sidebar" :class="{ 'mobile-open': mobileOpen }">
    <div class="sidebar-header">
      <div class="sidebar-title-group">
        <span>รายการย้อนหลัง</span>
        <span v-if="items.length > 0" class="sidebar-count-pill">
          {{ items.length }}
        </span>
      </div>
      <div class="sidebar-tools">
        <button class="btn-icon-sm" @click="$emit('refresh')" title="รีเฟรชรายการ">
          <i class="fa-solid fa-rotate-right"></i>
        </button>
        <button class="btn-icon-sm" @click="$emit('recalculate')" title="คำนวณยอดขายใหม่ทั้งหมด">
          <i class="fa-solid fa-wrench"></i>
        </button>
        <button class="btn-icon-sm-danger" @click="$emit('cleanup')" title="ล้างประวัติเก่าเกิน 90 วัน">
          <i class="fa-solid fa-broom"></i>
        </button>
      </div>
    </div>

    <div class="sidebar-search-bar">
      <i class="fa-solid fa-magnifying-glass sidebar-search-icon"></i>
      <input
        :value="searchQuery"
        type="text"
        class="sidebar-search-input"
        placeholder="ค้นหาชื่อไลฟ์ / วันที่ / ID..."
        @input="$emit('update:searchQuery', $event.target.value)"
      />
      <button
        v-if="searchQuery"
        type="button"
        class="sidebar-search-clear"
        @click="$emit('update:searchQuery', '')"
        title="ล้างค้นหา"
      >
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>

    <div v-if="isLoading" class="sidebar-state-msg">
      <i class="fa-solid fa-spinner fa-spin"></i> กำลังโหลดรายการ...
    </div>

    <div v-else class="sidebar-list">
      <div
        v-for="item in items"
        :key="item.videoId"
        class="sidebar-item"
        :class="{ active: selectedId === item.videoId }"
        @click="$emit('select', item)"
      >
        <div class="sidebar-item-top">
          <span class="item-date-chip">
            <i class="fa-regular fa-calendar"></i> {{ formatDate(item.timestamp) }}
          </span>
          <span v-if="item.totalItems > 0" class="item-sold-chip">
            {{ item.totalItems }} ตัว
          </span>
        </div>
        <div class="item-title" :title="item.title || item.videoId">{{ item.title || "ไม่มีชื่อไลฟ์" }}</div>
        <div class="item-meta">
          <span class="item-meta-label">ยอดขาย</span>
          <span class="item-meta-value">฿{{ (item.totalSales || 0).toLocaleString() }}</span>
        </div>
      </div>

      <div v-if="items.length === 0" class="sidebar-state-msg">
        <i class="fa-regular fa-folder-open" style="font-size: 1.5em; opacity: 0.45;"></i>
        <span>{{ searchQuery ? 'ไม่พบชื่อไลฟ์ที่ค้นหา' : 'ยังไม่มีข้อมูลประวัติการขาย' }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  items: { type: Array, required: true },
  selectedId: { type: String, default: "" },
  isLoading: { type: Boolean, default: false },
  mobileOpen: { type: Boolean, default: false },
  searchQuery: { type: String, default: "" },
  formatDate: { type: Function, required: true },
});

defineEmits(["select", "refresh", "recalculate", "cleanup", "update:searchQuery"]);
</script>

<style scoped>
.sidebar {
  width: 280px;
  flex-shrink: 0;
  background: rgba(13, 18, 30, 0.96);
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  padding: 12px 14px;
  background: rgba(15, 23, 42, 0.9);
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
  color: #cbd5e1;
  font-size: 0.88em;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sidebar-title-group {
  display: flex;
  align-items: center;
  gap: 7px;
}

.sidebar-count-pill {
  font-size: 0.78em;
  font-weight: 700;
  color: #f3cf7a;
  background: rgba(229, 184, 105, 0.14);
  border: 1px solid rgba(229, 184, 105, 0.28);
  padding: 1px 7px;
  border-radius: 999px;
}

.sidebar-tools {
  display: flex;
  align-items: center;
  gap: 4px;
}

.btn-icon-sm {
  background: transparent;
  border: none;
  color: #94a3b8;
  cursor: pointer;
}

.btn-icon-sm:hover {
  color: #fff;
}

.btn-icon-sm-danger {
  background: transparent;
  border: none;
  color: #f87171;
  cursor: pointer;
  transition: color 0.2s;
}

.btn-icon-sm-danger:hover {
  color: #f43f5e;
}

.sidebar-state-msg {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 36px 16px;
  color: #64748b;
  font-size: 0.88em;
  text-align: center;
}

.sidebar-search-bar {
  position: relative;
  display: flex;
  align-items: center;
  padding: 10px 10px;
  background: rgba(15, 23, 42, 0.6);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  flex-shrink: 0;
}

.sidebar-search-icon {
  position: absolute;
  left: 20px;
  color: #64748b;
  font-size: 0.8em;
  pointer-events: none;
}

.sidebar-search-input {
  width: 100%;
  padding: 7px 28px 7px 30px;
  background: rgba(30, 41, 59, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 10px;
  color: #f8fafc;
  font-size: 0.84em;
  outline: none;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.sidebar-search-input:focus {
  border-color: rgba(229, 184, 105, 0.6);
  background: rgba(15, 23, 42, 0.95);
  box-shadow: 0 0 0 2px rgba(229, 184, 105, 0.16);
}

.sidebar-search-clear {
  position: absolute;
  right: 16px;
  background: transparent;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  font-size: 0.85em;
  padding: 2px 4px;
}

.sidebar-search-clear:hover {
  color: #ffffff;
}

.sidebar-list {
  flex: 1;
  overflow-y: auto;
  padding: 6px 0;
}

.sidebar-item {
  padding: 11px 12px;
  margin: 5px 8px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.025);
  border: 1px solid rgba(255, 255, 255, 0.06);
  cursor: pointer;
  transition: all 0.18s ease;
}

.sidebar-item:hover {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(229, 184, 105, 0.28);
  transform: translateX(2px);
}

.sidebar-item.active {
  background: linear-gradient(135deg, rgba(229, 184, 105, 0.18) 0%, rgba(180, 130, 50, 0.08) 100%);
  border: 1.5px solid rgba(243, 207, 122, 0.72);
  box-shadow: 0 4px 16px rgba(229, 184, 105, 0.14);
}

.sidebar-item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 5px;
}

.item-date-chip {
  color: #94a3b8;
  font-size: 0.75em;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.item-sold-chip {
  font-size: 0.72em;
  font-weight: 700;
  color: #6ee7b7;
  background: rgba(16, 185, 129, 0.14);
  border: 1px solid rgba(16, 185, 129, 0.26);
  padding: 1px 7px;
  border-radius: 999px;
  white-space: nowrap;
}

.item-title {
  color: #e2e8f0;
  font-weight: 600;
  font-size: 0.9em;
  line-height: 1.38;
  margin-bottom: 7px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}

.item-meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding-top: 6px;
  border-top: 1px dashed rgba(255, 255, 255, 0.08);
}

.item-meta-label {
  color: #64748b;
  font-size: 0.76em;
  font-weight: 500;
}

.item-meta-value {
  color: #fde047;
  font-size: 0.94em;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.sidebar-item.active .item-title { color: #ffffff; }
.sidebar-item.active .item-date-chip { color: #fde68a; }
.sidebar-item.active .item-meta-label { color: #cbd5e1; }
.sidebar-item.active .item-meta-value { color: #fef08a; }

@media (max-width: 768px) {
  .sidebar {
    width: 100%;
    height: 200px;
    border-right: none;
    border-bottom: 1px solid #334155;
  }
}

@media (max-width: 860px) {
  .sidebar {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 30;
    width: min(300px, 84vw);
    height: auto;
    transform: translateX(-100%);
    transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
    box-shadow: 12px 0 36px rgba(0, 0, 0, 0.65);
  }

  .sidebar.mobile-open {
    transform: translateX(0);
  }
}
</style>
