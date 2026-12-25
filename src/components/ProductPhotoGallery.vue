<template>
  <div class="ppg-root" :class="{ 'ppg-compact': compact }">
    <!-- Top Summary + Filter + Controls Bar -->
    <div class="ppg-toolbar">
      <div class="ppg-filters" role="tablist" aria-label="กรองรายการรูปสินค้า">
        <button
          type="button"
          class="ppg-filter-pill"
          :class="{ active: activeFilter === 'all' }"
          @click="activeFilter = 'all'"
        >
          ทั้งหมด <span class="ppg-pill-num">{{ galleryStats.total }}</span>
        </button>
        <button
          type="button"
          class="ppg-filter-pill"
          :class="{ active: activeFilter === 'with_photo' }"
          @click="activeFilter = 'with_photo'"
        >
          <i class="fa-solid fa-image"></i> มีรูป
          <span class="ppg-pill-num">{{ galleryStats.withPhoto }}</span>
        </button>
        <button
          v-if="galleryStats.missingPhoto > 0"
          type="button"
          class="ppg-filter-pill pill-muted"
          :class="{ active: activeFilter === 'missing' }"
          @click="activeFilter = 'missing'"
        >
          ยังไม่มีรูป <span class="ppg-pill-num">{{ galleryStats.missingPhoto }}</span>
        </button>
        <button
          type="button"
          class="ppg-filter-pill pill-flagged"
          :class="{ active: activeFilter === 'flagged', 'has-items': galleryStats.flagged > 0 }"
          @click="activeFilter = 'flagged'"
        >
          <i class="fa-solid fa-flag"></i> แจ้งแล้ว
          <span class="ppg-pill-num">{{ galleryStats.flagged }}</span>
        </button>
        <button
          type="button"
          class="ppg-filter-pill pill-dup"
          :class="{ active: activeFilter === 'duplicate', 'has-items': galleryStats.duplicate > 0 }"
          @click="activeFilter = 'duplicate'"
        >
          👯 รูปซ้ำ
          <span class="ppg-pill-num">{{ galleryStats.duplicate }}</span>
        </button>
        <button
          type="button"
          class="ppg-filter-pill pill-clean"
          :class="{ active: activeFilter === 'clean' }"
          @click="activeFilter = 'clean'"
        >
          ✅ ปกติ
          <span class="ppg-pill-num">{{ galleryStats.clean }}</span>
        </button>
        <button
          type="button"
          class="ppg-filter-pill pill-vacant"
          :class="{ active: activeFilter === 'vacant' }"
          @click="activeFilter = 'vacant'"
        >
          ✨ ว่าง
          <span class="ppg-pill-num">{{ galleryStats.vacant }}</span>
        </button>
      </div>

      <div class="ppg-tools-right">
        <div class="ppg-search-wrap">
          <i class="fa-solid fa-magnifying-glass ppg-search-icon"></i>
          <input
            v-model="searchQuery"
            type="text"
            class="ppg-search-input"
            placeholder="ค้นหา #เบอร์, สี/ลาย (ฉลุ ดำ), ไซส์, ชื่อ..."
            @keydown.esc="searchQuery = ''"
          />
          <button
            v-if="searchQuery"
            type="button"
            class="ppg-search-clear"
            @click="searchQuery = ''"
            title="ล้างค้นหา"
          >
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div class="ppg-density-group" role="group" aria-label="ขนาดการ์ดรูป">
          <button
            type="button"
            class="ppg-density-btn"
            :class="{ active: density === 'lg' }"
            @click="setDensity('lg')"
            title="การ์ดใหญ่ (3–4 คอลัมน์)"
          >
            ใหญ่
          </button>
          <button
            type="button"
            class="ppg-density-btn"
            :class="{ active: density === 'md' }"
            @click="setDensity('md')"
            title="การ์ดปกติ (5 คอลัมน์)"
          >
            ปกติ
          </button>
          <button
            type="button"
            class="ppg-density-btn"
            :class="{ active: density === 'sm' }"
            @click="setDensity('sm')"
            title="การ์ดกะทัดรัด (7 คอลัมน์ — เห็นรูปซ้ำง่าย)"
          >
            เล็ก
          </button>
        </div>

        <button
          type="button"
          class="ppg-action-btn ppg-btn-copy"
          :class="{ copied: reportCopied }"
          :disabled="galleryStats.flagged === 0"
          @click="copyFeedbackReport"
          title="คัดลอกรายการแจ้งรูปเพี้ยน/รูปซ้ำทั้งหมดเป็นข้อความ"
        >
          <i class="fa-solid" :class="reportCopied ? 'fa-check' : 'fa-clipboard-list'"></i>
          <span>{{ reportCopied ? "คัดลอกแล้ว!" : `คัดลอกสรุป (${galleryStats.flagged})` }}</span>
        </button>

        <button
          type="button"
          class="ppg-icon-btn"
          :disabled="isLoadingFeedback"
          @click="handleRefresh"
          title="รีเฟรชข้อมูลรูปและรายการแจ้งปัญหา"
        >
          <i class="fa-solid fa-rotate-right" :class="{ 'fa-spin': isLoadingFeedback }"></i>
        </button>
      </div>
    </div>

    <!-- 🏷️ AI Visual Tag Quick-Filter Bar (auto-populated & color-grouped from Marqo-FashionSigLIP visualTags) -->
    <div v-if="topVisualTags.length > 0" class="ppg-vtag-bar" role="group" aria-label="กรองตามสีและลายเสื้อ">
      <span class="ppg-vtag-bar-label">🏷️ สี/ลาย:</span>
      <button
        v-for="entry in topVisualTags"
        :key="entry.tag"
        type="button"
        class="ppg-vtag-filter-chip"
        :class="[entry.meta.className, { active: activeVisualTag === entry.tag }]"
        @click="toggleVisualTag(entry.tag)"
      >
        <span
          v-if="entry.meta.swatch"
          class="ppg-vtag-dot"
          :style="{ background: entry.meta.swatch }"
          aria-hidden="true"
        ></span>
        {{ entry.tag }} <span class="ppg-pill-num">{{ entry.count }}</span>
      </button>
      <button
        v-if="activeVisualTag"
        type="button"
        class="ppg-vtag-filter-clear"
        @click="activeVisualTag = ''"
      >
        ล้างแท็ก
      </button>
    </div>

    <!-- Banner when session ID cannot save feedback (e.g. demo or empty) -->
    <div v-if="!canSaveFeedback" class="ppg-info-banner">
      <i class="fa-solid fa-circle-info"></i>
      <span>โหมดดูอย่างเดียว (ยังไม่ได้เลือกไลฟ์ที่มี Video ID จริง — ไม่สามารถบันทึกการแจ้งรูปเพี้ยนได้)</span>
    </div>

    <!-- Empty State -->
    <div v-if="filteredItems.length === 0" class="ppg-empty-state">
      <div class="ppg-empty-icon">
        <i class="fa-regular fa-images"></i>
      </div>
      <div class="ppg-empty-title">
        {{
          galleryStats.total === 0
            ? "ยังไม่มีรายการสินค้าในไลฟ์นี้"
            : activeFilter === "flagged"
              ? "ยังไม่มีรายการที่แจ้งรูปเพี้ยน"
              : activeFilter === "duplicate"
                ? "ยังไม่มีรายการที่แจ้งรูปซ้ำ"
                : "ไม่พบรายการรูปสินค้าที่ตรงกับตัวกรอง"
        }}
      </div>
      <button
        v-if="activeFilter !== 'all' || searchQuery || activeVisualTag"
        type="button"
        class="ppg-reset-btn"
        @click="resetFilters"
      >
        แสดงทั้งหมด ({{ galleryStats.total }})
      </button>
    </div>

    <!-- Photo Cards Grid -->
    <div v-else class="ppg-grid" :class="[`density-${density}`]">
      <article
        v-for="item in filteredItems"
        :key="item.itemId"
        :ref="(el) => setCardRef(item.itemId, el)"
        class="ppg-card"
        :class="{
          'is-flagged': item.isFlagged,
          'is-dup': item.isDuplicate,
          'is-missing': !item.hasPhoto,
          'is-highlighted': highlightedItemId === item.itemId,
        }"
      >
        <!-- 3:4 Image Frame -->
        <div
          class="ppg-media"
          :class="{ clickable: item.hasPhoto }"
          @click="item.hasPhoto && openLightbox(item.itemId)"
        >
          <img
            v-if="getCardImageUrl(item) && !brokenImages[item.itemId]"
            :src="getCardImageUrl(item)"
            :alt="`รูปสินค้ารายการที่ ${item.itemId}`"
            class="ppg-img"
            loading="lazy"
            decoding="async"
            @error="brokenImages[item.itemId] = true"
          />
          <div v-else class="ppg-placeholder">
            <i class="fa-regular fa-image"></i>
            <span>{{ item.hasPhoto ? "โหลดรูปไม่สำเร็จ" : "ยังไม่มีรูป" }}</span>
          </div>

          <!-- Top-Left Item Number Pill -->
          <span class="ppg-badge-num">#{{ item.itemId }}</span>

          <!-- Top-Right Flag / Try-On Status -->
          <div class="ppg-media-top-right">
            <button
              v-if="item.imageUrl && item.tryonImageUrl"
              type="button"
              class="ppg-tryon-pill"
              :class="{ active: Boolean(tryonModeMap[item.itemId]) }"
              @click.stop="toggleCardTryon(item.itemId)"
              title="สลับดูรูปสินค้า / รูปลองใส่"
            >
              {{ tryonModeMap[item.itemId] ? "👗 ลองใส่" : "👕 หลัก" }}
            </button>
            <span
              v-if="item.isDuplicate"
              class="ppg-badge-status status-dup"
              :title="item.feedback?.duplicateOf ? `แจ้งรูปซ้ำกับ #${item.feedback.duplicateOf}` : 'แจ้งรูปซ้ำ'"
            >
              👯 {{ item.feedback?.duplicateOf ? `ซ้ำ #${item.feedback.duplicateOf}` : "ซ้ำ" }}
            </span>
            <span
              v-else-if="item.isFlagged"
              class="ppg-badge-status status-flagged"
              title="แจ้งรูปเพี้ยนแล้ว"
            >
              🚩 แจ้งแล้ว
            </span>
          </div>

          <!-- Subtle Hover Zoom Icon -->
          <span v-if="item.hasPhoto" class="ppg-zoom-pill" aria-hidden="true">
            <i class="fa-solid fa-magnifying-glass-plus"></i>
          </span>
        </div>

        <!-- Compact Product Info Row -->
        <div class="ppg-meta">
          <div class="ppg-meta-row">
            <span v-if="item.price > 0" class="ppg-price">฿{{ item.price }}</span>
            <span v-else class="ppg-price ppg-price-empty">รอราคา</span>
            <span v-if="getCompactSize(item)" class="ppg-size" :title="item.details">
              {{ getCompactSize(item) }}
            </span>
            <span
              class="ppg-owner"
              :class="{ vacant: !item.owner }"
              :title="item.owner || 'ยังว่าง'"
            >
              {{ item.owner || "ว่าง" }}
            </span>
          </div>

          <!-- 🏷️ AI Visual Attribute Tags (distinct color per category & real color swatch) -->
          <div v-if="item.visualTags && item.visualTags.length > 0" class="ppg-card-vtags">
            <button
              v-for="tag in item.visualTags.slice(0, 4)"
              :key="tag"
              type="button"
              class="ppg-card-vtag"
              :class="[getTagStyle(tag).className, { active: activeVisualTag === tag }]"
              @click.stop="toggleVisualTag(tag)"
              :title="`กรองเฉพาะเสื้อ ${tag}`"
            >
              <span
                v-if="getTagStyle(tag).swatch"
                class="ppg-vtag-dot"
                :style="{ background: getTagStyle(tag).swatch }"
                aria-hidden="true"
              ></span>
              {{ tag }}
            </button>
          </div>

          <!-- Duplicate Cross-Link Pill (click to jump directly to the paired card!) -->
          <div v-if="item.feedback?.duplicateOf" class="ppg-dup-link-row">
            <button
              type="button"
              class="ppg-dup-jump-btn"
              @click="jumpToCard(item.feedback.duplicateOf)"
              :title="`เลื่อนไปดูรูปเบอร์ #${item.feedback.duplicateOf} ที่ซ้ำกัน`"
            >
              <i class="fa-solid fa-link"></i>
              ซ้ำกับเบอร์ #{{ item.feedback.duplicateOf }}
              <i class="fa-solid fa-arrow-right"></i>
            </button>
          </div>
        </div>

        <!-- Inline 1-Click Issue & Duplicate Flagging Bar -->
        <div v-if="canSaveFeedback" class="ppg-flag-panel">
          <div class="ppg-flag-chips">
            <button
              v-for="reason in CAPTURE_FEEDBACK_REASONS"
              :key="reason.code"
              type="button"
              class="ppg-chip"
              :class="{
                selected: isReasonSelected(item.itemId, reason.code),
                'chip-dup': reason.code === 'duplicate',
              }"
              :disabled="Boolean(savingMap[item.itemId])"
              @click="toggleReason(item, reason.code)"
              :title="`${reason.icon} ${reason.label}`"
            >
              <span class="ppg-chip-ic">{{ reason.icon }}</span>
              <span class="ppg-chip-tx">{{ reason.label }}</span>
            </button>

            <button
              type="button"
              class="ppg-chip chip-note"
              :class="{ active: Boolean(noteOpenMap[item.itemId] || item.feedback?.note) }"
              :disabled="Boolean(savingMap[item.itemId])"
              @click="toggleNoteBox(item.itemId)"
              title="เพิ่มหมายเหตุเพิ่มเติม"
            >
              📝
            </button>

            <button
              v-if="item.isFlagged"
              type="button"
              class="ppg-chip chip-clear"
              :disabled="Boolean(savingMap[item.itemId])"
              @click="clearItemFeedback(item)"
              title="ยกเลิกการแจ้งรูปนี้ (ปกติ)"
            >
              ล้าง
            </button>
          </div>

          <!-- Duplicate Target Picker (auto-opens when 'รูปซ้ำ' is selected on this card) -->
          <div v-if="isReasonSelected(item.itemId, 'duplicate')" class="ppg-dup-picker">
            <span class="ppg-dup-label">ซ้ำกับ #</span>
            <button
              v-if="item.itemId > 1"
              type="button"
              class="ppg-dup-quick"
              :class="{ active: item.feedback?.duplicateOf === item.itemId - 1 }"
              :disabled="Boolean(savingMap[item.itemId])"
              @click="linkDuplicatePair(item, item.itemId - 1)"
              :title="`เชื่อมรูปซ้ำทั้งคู่ #${item.itemId} ↔ #${item.itemId - 1}`"
            >
              #{{ item.itemId - 1 }}
            </button>
            <button
              v-if="item.itemId < galleryStats.total"
              type="button"
              class="ppg-dup-quick"
              :class="{ active: item.feedback?.duplicateOf === item.itemId + 1 }"
              :disabled="Boolean(savingMap[item.itemId])"
              @click="linkDuplicatePair(item, item.itemId + 1)"
              :title="`เชื่อมรูปซ้ำทั้งคู่ #${item.itemId} ↔ #${item.itemId + 1}`"
            >
              #{{ item.itemId + 1 }}
            </button>
            <input
              type="number"
              inputmode="numeric"
              min="1"
              max="300"
              class="ppg-dup-input"
              :value="dupDraftMap[item.itemId] ?? item.feedback?.duplicateOf ?? ''"
              placeholder="เบอร์"
              @input="dupDraftMap[item.itemId] = $event.target.value"
              @keyup.enter="applyDraftDuplicatePair(item)"
            />
            <button
              type="button"
              class="ppg-dup-link-apply"
              :disabled="Boolean(savingMap[item.itemId]) || !isValidDupDraft(item)"
              @click="applyDraftDuplicatePair(item)"
              title="บันทึกแจ้งรูปซ้ำทั้ง 2 เบอร์พร้อมกัน"
            >
              เชื่อมทั้งคู่
            </button>
          </div>

          <!-- Optional Note Editor -->
          <div v-if="noteOpenMap[item.itemId]" class="ppg-note-row">
            <input
              type="text"
              maxlength="160"
              class="ppg-note-input"
              :value="noteDraftMap[item.itemId] ?? item.feedback?.note ?? ''"
              placeholder="ระบุหมายเหตุสั้นๆ (กด Enter บันทึก)..."
              @input="noteDraftMap[item.itemId] = $event.target.value"
              @keyup.enter="saveItemNote(item)"
              @blur="saveItemNote(item)"
            />
          </div>

          <div v-else-if="item.feedback?.note" class="ppg-note-preview" @click="toggleNoteBox(item.itemId)">
            📝 {{ item.feedback.note }}
          </div>

          <div v-if="statusToastMap[item.itemId]" class="ppg-card-status">
            {{ statusToastMap[item.itemId] }}
          </div>
        </div>
      </article>
    </div>

    <!-- Keyboard-Navigable Fullscreen Lightbox (← / → / Esc) -->
    <Teleport to="body">
      <div
        v-if="lightboxItem"
        class="ppg-lightbox-overlay"
        @click.self="closeLightbox"
      >
        <div class="ppg-lightbox-shell">
          <button
            type="button"
            class="ppg-lb-close"
            @click="closeLightbox"
            title="ปิด (Esc)"
          >
            <i class="fa-solid fa-xmark"></i>
          </button>

          <button
            v-if="lightboxPrevId !== null"
            type="button"
            class="ppg-lb-nav prev"
            @click="openLightbox(lightboxPrevId)"
            title="รูปก่อนหน้า (ลูกศรซ้าย)"
          >
            <i class="fa-solid fa-chevron-left"></i>
          </button>

          <button
            v-if="lightboxNextId !== null"
            type="button"
            class="ppg-lb-nav next"
            @click="openLightbox(lightboxNextId)"
            title="รูปถัดไป (ลูกศรขวา)"
          >
            <i class="fa-solid fa-chevron-right"></i>
          </button>

          <div class="ppg-lb-stage">
            <img
              :src="getCardImageUrl(lightboxItem)"
              :alt="`รูปสินค้ารายการที่ ${lightboxItem.itemId}`"
              class="ppg-lb-img"
              decoding="async"
            />
          </div>

          <div class="ppg-lb-sidebar">
            <div class="ppg-lb-head">
              <span class="ppg-lb-num">#{{ lightboxItem.itemId }}</span>
              <span v-if="lightboxItem.price > 0" class="ppg-lb-price">฿{{ lightboxItem.price }}</span>
              <span class="ppg-lb-owner" :class="{ vacant: !lightboxItem.owner }">
                {{ lightboxItem.owner || "ยังว่าง" }}
              </span>
            </div>
            <div v-if="lightboxItem.details" class="ppg-lb-details">
              {{ lightboxItem.details }}
            </div>

            <div class="ppg-lb-actions">
              <button
                v-if="lightboxItem.imageUrl && lightboxItem.tryonImageUrl"
                type="button"
                class="ppg-lb-btn"
                @click="toggleCardTryon(lightboxItem.itemId)"
              >
                <i class="fa-solid fa-repeat"></i>
                {{ tryonModeMap[lightboxItem.itemId] ? "ดูรูปสินค้าหลัก" : "ดูรูปลองใส่" }}
              </button>
              <button
                type="button"
                class="ppg-lb-btn primary"
                :disabled="isCopyingLightbox"
                @click="copyLightboxImage"
              >
                <i class="fa-solid" :class="isCopyingLightbox ? 'fa-spinner fa-spin' : 'fa-copy'"></i>
                {{ lightboxCopyLabel }}
              </button>
              <button
                type="button"
                class="ppg-lb-btn"
                :disabled="isDownloadingLightbox"
                @click="downloadLightboxImage"
              >
                <i
                  class="fa-solid"
                  :class="isDownloadingLightbox ? 'fa-spinner fa-spin' : (lightboxDownloadLabel === 'บันทึก .jpg แล้ว!' ? 'fa-check' : 'fa-download')"
                ></i>
                {{ lightboxDownloadLabel }}
              </button>
            </div>

            <!-- Full 1-click Flagging right inside Lightbox -->
            <div v-if="canSaveFeedback" class="ppg-lb-flag-box">
              <div class="ppg-lb-flag-title">
                <i class="fa-solid fa-flag"></i> แจ้งรูปเพี้ยน / รูปซ้ำ
              </div>
              <div class="ppg-flag-chips">
                <button
                  v-for="reason in CAPTURE_FEEDBACK_REASONS"
                  :key="reason.code"
                  type="button"
                  class="ppg-chip"
                  :class="{
                    selected: isReasonSelected(lightboxItem.itemId, reason.code),
                    'chip-dup': reason.code === 'duplicate',
                  }"
                  :disabled="Boolean(savingMap[lightboxItem.itemId])"
                  @click="toggleReason(lightboxItem, reason.code)"
                >
                  <span class="ppg-chip-ic">{{ reason.icon }}</span>
                  <span class="ppg-chip-tx">{{ reason.label }}</span>
                </button>
                <button
                  v-if="lightboxItem.isFlagged"
                  type="button"
                  class="ppg-chip chip-clear"
                  :disabled="Boolean(savingMap[lightboxItem.itemId])"
                  @click="clearItemFeedback(lightboxItem)"
                >
                  ล้าง
                </button>
              </div>

              <div v-if="isReasonSelected(lightboxItem.itemId, 'duplicate')" class="ppg-dup-picker">
                <span class="ppg-dup-label">ซ้ำกับ #</span>
                <button
                  v-if="lightboxItem.itemId > 1"
                  type="button"
                  class="ppg-dup-quick"
                  :class="{ active: lightboxItem.feedback?.duplicateOf === lightboxItem.itemId - 1 }"
                  :disabled="Boolean(savingMap[lightboxItem.itemId])"
                  @click="linkDuplicatePair(lightboxItem, lightboxItem.itemId - 1)"
                >
                  #{{ lightboxItem.itemId - 1 }}
                </button>
                <button
                  v-if="lightboxItem.itemId < galleryStats.total"
                  type="button"
                  class="ppg-dup-quick"
                  :class="{ active: lightboxItem.feedback?.duplicateOf === lightboxItem.itemId + 1 }"
                  :disabled="Boolean(savingMap[lightboxItem.itemId])"
                  @click="linkDuplicatePair(lightboxItem, lightboxItem.itemId + 1)"
                >
                  #{{ lightboxItem.itemId + 1 }}
                </button>
                <input
                  type="number"
                  inputmode="numeric"
                  min="1"
                  max="300"
                  class="ppg-dup-input"
                  :value="dupDraftMap[lightboxItem.itemId] ?? lightboxItem.feedback?.duplicateOf ?? ''"
                  placeholder="เบอร์"
                  @input="dupDraftMap[lightboxItem.itemId] = $event.target.value"
                  @keyup.enter="applyDraftDuplicatePair(lightboxItem)"
                />
                <button
                  type="button"
                  class="ppg-dup-link-apply"
                  :disabled="Boolean(savingMap[lightboxItem.itemId]) || !isValidDupDraft(lightboxItem)"
                  @click="applyDraftDuplicatePair(lightboxItem)"
                >
                  เชื่อมทั้งคู่
                </button>
              </div>

              <div class="ppg-note-row">
                <input
                  type="text"
                  maxlength="160"
                  class="ppg-note-input"
                  :value="noteDraftMap[lightboxItem.itemId] ?? lightboxItem.feedback?.note ?? ''"
                  placeholder="หมายเหตุเพิ่มเติม (กด Enter บันทึก)..."
                  @input="noteDraftMap[lightboxItem.itemId] = $event.target.value"
                  @keyup.enter="saveItemNote(lightboxItem)"
                  @blur="saveItemNote(lightboxItem)"
                />
              </div>

              <div v-if="statusToastMap[lightboxItem.itemId]" class="ppg-card-status">
                {{ statusToastMap[lightboxItem.itemId] }}
              </div>
            </div>

            <div class="ppg-lb-hint">
              ใช้ปุ่ม <strong>← / →</strong> เลื่อนดูรูปถัดไป • <strong>Esc</strong> เพื่อปิด
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watch } from "vue";
import {
  CAPTURE_FEEDBACK_REASONS,
  buildPhotoGalleryItems,
  buildSessionFeedbackPath,
  downloadProductImageAsJpg,
  filterPhotoGalleryItems,
  formatCaptureFeedbackReport,
} from "../utils/productImageUtils";
import {
  fetchSessionCaptureFeedback,
  saveCaptureFeedback,
  saveDuplicatePairFeedback,
} from "../utils/captureFeedbackSync";
import { formatCompactStockSize } from "../utils/stockSizeUtils";
import { getVisualTagMeta } from "../utils/visualTagSearchUtils";

const DENSITY_STORAGE_KEY = "manowzab_photo_gallery_density";

const props = defineProps({
  videoId: { type: String, default: "" },
  itemsMap: { type: [Object, Array], default: () => ({}) },
  stockSize: { type: Number, default: 50 },
  sessionTitle: { type: String, default: "" },
  sessionDateLabel: { type: String, default: "" },
  compact: { type: Boolean, default: false },
});

const emit = defineEmits(["feedback-change", "refresh"]);

const feedbackMap = ref({});
const isLoadingFeedback = ref(false);
const activeFilter = ref("all");
const activeVisualTag = ref("");
const searchQuery = ref("");
const density = ref(loadInitialDensity());
const reportCopied = ref(false);
const highlightedItemId = ref(null);
const lightboxItemId = ref(null);
const isCopyingLightbox = ref(false);
const lightboxCopyLabel = ref("คัดลอกรูป");
const isDownloadingLightbox = ref(false);
const lightboxDownloadLabel = ref("บันทึก");

const savingMap = reactive({});
const statusToastMap = reactive({});
const dupDraftMap = reactive({});
const noteOpenMap = reactive({});
const noteDraftMap = reactive({});
const tryonModeMap = reactive({});
const brokenImages = reactive({});

const cardRefs = new Map();
let loadSeq = 0;
let reportCopiedTimer = null;
let highlightTimer = null;
let lightboxCopyTimer = null;
let lightboxDownloadTimer = null;
const statusTimers = new Map();

function loadInitialDensity() {
  try {
    const saved = localStorage.getItem(DENSITY_STORAGE_KEY);
    if (saved === "lg" || saved === "md" || saved === "sm") return saved;
  } catch {
    // Ignore storage restriction
  }
  return "md";
}

function setDensity(mode) {
  density.value = mode;
  try {
    localStorage.setItem(DENSITY_STORAGE_KEY, mode);
  } catch {
    // Ignore storage restriction
  }
}

const canSaveFeedback = computed(() => Boolean(buildSessionFeedbackPath(props.videoId)));

const galleryData = computed(() =>
  buildPhotoGalleryItems(props.itemsMap, props.stockSize, feedbackMap.value)
);
const allItems = computed(() => galleryData.value.items);
const galleryStats = computed(() => galleryData.value.stats);

const topVisualTags = computed(() => {
  const counts = new Map();
  for (const item of allItems.value) {
    if (!Array.isArray(item.visualTags)) continue;
    for (const tag of item.visualTags) {
      counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "th"))
    .slice(0, 14)
    .map(([tag, count]) => ({ tag, count, meta: getVisualTagMeta(tag) }))
    .sort((a, b) => a.meta.order - b.meta.order || b.count - a.count || a.tag.localeCompare(b.tag, "th"));
});

function getTagStyle(tag) {
  return getVisualTagMeta(tag);
}

const filteredItems = computed(() =>
  filterPhotoGalleryItems(allItems.value, {
    filter: activeFilter.value,
    query: searchQuery.value,
    visualTag: activeVisualTag.value,
  })
);

function toggleVisualTag(tag) {
  activeVisualTag.value = activeVisualTag.value === tag ? "" : tag;
}

const itemsWithPhotoInFilter = computed(() =>
  filteredItems.value.filter((it) => it.hasPhoto)
);

const lightboxItem = computed(() => {
  if (lightboxItemId.value === null) return null;
  return allItems.value.find((it) => it.itemId === lightboxItemId.value) || null;
});

const lightboxPrevId = computed(() => {
  if (lightboxItemId.value === null) return null;
  const list = itemsWithPhotoInFilter.value;
  const idx = list.findIndex((it) => it.itemId === lightboxItemId.value);
  return idx > 0 ? list[idx - 1].itemId : null;
});

const lightboxNextId = computed(() => {
  if (lightboxItemId.value === null) return null;
  const list = itemsWithPhotoInFilter.value;
  const idx = list.findIndex((it) => it.itemId === lightboxItemId.value);
  return idx >= 0 && idx < list.length - 1 ? list[idx + 1].itemId : null;
});

function setCardRef(itemId, el) {
  if (el) cardRefs.set(itemId, el);
  else cardRefs.delete(itemId);
}

function getCardImageUrl(item) {
  if (!item) return "";
  if (tryonModeMap[item.itemId] && item.tryonImageUrl) return item.tryonImageUrl;
  return item.imageUrl || item.tryonImageUrl || "";
}

function getCompactSize(item) {
  return formatCompactStockSize(item?.details || "");
}

function toggleCardTryon(itemId) {
  tryonModeMap[itemId] = !tryonModeMap[itemId];
  delete brokenImages[itemId];
}

function isReasonSelected(itemId, code) {
  const fb = feedbackMap.value[String(itemId)];
  return Boolean(fb && Array.isArray(fb.reasons) && fb.reasons.includes(code));
}

function flashCardStatus(itemId, msg) {
  statusToastMap[itemId] = msg;
  const oldTimer = statusTimers.get(itemId);
  if (oldTimer) clearTimeout(oldTimer);
  statusTimers.set(
    itemId,
    setTimeout(() => {
      if (statusToastMap[itemId] === msg) {
        delete statusToastMap[itemId];
      }
      statusTimers.delete(itemId);
    }, 2400)
  );
}

function emitFeedbackChange() {
  emit("feedback-change", {
    count: galleryStats.value.flagged,
    duplicateCount: galleryStats.value.duplicate,
    withPhoto: galleryStats.value.withPhoto,
    feedbackMap: feedbackMap.value,
  });
}

async function loadSessionFeedback() {
  const seq = ++loadSeq;
  if (!canSaveFeedback.value) {
    feedbackMap.value = {};
    emitFeedbackChange();
    return;
  }
  isLoadingFeedback.value = true;
  try {
    const map = await fetchSessionCaptureFeedback(props.videoId);
    if (seq !== loadSeq) return;
    feedbackMap.value = map || {};
    emitFeedbackChange();
  } finally {
    if (seq === loadSeq) {
      isLoadingFeedback.value = false;
    }
  }
}

async function handleRefresh() {
  emit("refresh");
  await loadSessionFeedback();
}

function resetFilters() {
  activeFilter.value = "all";
  activeVisualTag.value = "";
  searchQuery.value = "";
}

async function toggleReason(item, code) {
  if (!canSaveFeedback.value || savingMap[item.itemId]) return;
  const key = String(item.itemId);
  const existing = feedbackMap.value[key] || null;
  const prevReasons = Array.isArray(existing?.reasons) ? [...existing.reasons] : [];
  const nextReasons = prevReasons.includes(code)
    ? prevReasons.filter((r) => r !== code)
    : [...prevReasons, code];

  const nextDupOf = nextReasons.includes("duplicate") ? existing?.duplicateOf ?? null : null;

  savingMap[item.itemId] = true;
  const res = await saveCaptureFeedback(props.videoId, item.itemId, {
    reasons: nextReasons,
    duplicateOf: nextDupOf,
    note: existing?.note || "",
    imageUrl: getCardImageUrl(item),
    source: "web_gallery",
  });
  savingMap[item.itemId] = false;

  if (res.ok) {
    const nextMap = { ...feedbackMap.value };
    if (res.cleared || !res.payload) {
      delete nextMap[key];
      delete dupDraftMap[item.itemId];
      flashCardStatus(item.itemId, "ยกเลิกแจ้งแล้ว ✓");
    } else {
      nextMap[key] = {
        ...res.payload,
        duplicateOf: res.payload.duplicateOf ?? null,
        note: res.payload.note || "",
      };
      flashCardStatus(item.itemId, "บันทึกแล้ว ✓");
    }
    feedbackMap.value = nextMap;
    emitFeedbackChange();
  } else {
    flashCardStatus(item.itemId, "บันทึกไม่สำเร็จ");
  }
}

async function clearItemFeedback(item) {
  if (!canSaveFeedback.value || savingMap[item.itemId]) return;
  const key = String(item.itemId);
  savingMap[item.itemId] = true;
  const res = await saveCaptureFeedback(props.videoId, item.itemId, {
    reasons: [],
    source: "web_gallery",
  });
  savingMap[item.itemId] = false;

  if (res.ok) {
    const nextMap = { ...feedbackMap.value };
    delete nextMap[key];
    delete dupDraftMap[item.itemId];
    delete noteDraftMap[item.itemId];
    delete noteOpenMap[item.itemId];
    feedbackMap.value = nextMap;
    emitFeedbackChange();
    flashCardStatus(item.itemId, "ล้างแล้ว ✓");
  } else {
    flashCardStatus(item.itemId, "ล้างไม่สำเร็จ");
  }
}

function isValidDupDraft(item) {
  const raw = dupDraftMap[item.itemId] ?? item.feedback?.duplicateOf;
  const num = parseInt(raw, 10);
  return Number.isFinite(num) && num >= 1 && num <= 300 && num !== item.itemId;
}

async function applyDraftDuplicatePair(item) {
  if (!isValidDupDraft(item)) return;
  const targetId = parseInt(dupDraftMap[item.itemId] ?? item.feedback?.duplicateOf, 10);
  await linkDuplicatePair(item, targetId);
}

async function linkDuplicatePair(item, targetId) {
  if (!canSaveFeedback.value || savingMap[item.itemId]) return;
  const otherNum = parseInt(targetId, 10);
  if (!Number.isFinite(otherNum) || otherNum < 1 || otherNum > 300 || otherNum === item.itemId) {
    return;
  }

  const keyA = String(item.itemId);
  const keyB = String(otherNum);
  const otherItem = allItems.value.find((it) => it.itemId === otherNum);

  savingMap[item.itemId] = true;
  savingMap[otherNum] = true;
  const res = await saveDuplicatePairFeedback(props.videoId, item.itemId, otherNum, {
    existingA: feedbackMap.value[keyA] || null,
    existingB: feedbackMap.value[keyB] || null,
    imageUrlA: getCardImageUrl(item),
    imageUrlB: otherItem ? getCardImageUrl(otherItem) : "",
    source: "web_gallery",
  });
  savingMap[item.itemId] = false;
  savingMap[otherNum] = false;

  if (res.ok) {
    const nextMap = { ...feedbackMap.value };
    nextMap[keyA] = {
      ...res.payloadA,
      duplicateOf: res.payloadA.duplicateOf ?? null,
      note: res.payloadA.note || "",
    };
    nextMap[keyB] = {
      ...res.payloadB,
      duplicateOf: res.payloadB.duplicateOf ?? null,
      note: res.payloadB.note || "",
    };
    feedbackMap.value = nextMap;
    dupDraftMap[item.itemId] = String(otherNum);
    dupDraftMap[otherNum] = String(item.itemId);
    emitFeedbackChange();
    flashCardStatus(item.itemId, `เชื่อมซ้ำ #${item.itemId} ↔ #${otherNum} แล้ว ✓`);
    flashCardStatus(otherNum, `เชื่อมซ้ำกับ #${item.itemId} ✓`);
  } else {
    flashCardStatus(item.itemId, "เชื่อมรูปซ้ำไม่สำเร็จ");
  }
}

function toggleNoteBox(itemId) {
  const next = !noteOpenMap[itemId];
  noteOpenMap[itemId] = next;
  if (next && noteDraftMap[itemId] === undefined) {
    noteDraftMap[itemId] = feedbackMap.value[String(itemId)]?.note || "";
  }
}

async function saveItemNote(item) {
  if (!canSaveFeedback.value || savingMap[item.itemId]) return;
  const key = String(item.itemId);
  const existing = feedbackMap.value[key] || null;
  const draft = String(noteDraftMap[item.itemId] ?? existing?.note ?? "").trim().slice(0, 160);
  const prevNote = existing?.note || "";
  if (draft === prevNote && existing) {
    noteOpenMap[item.itemId] = false;
    return;
  }
  const reasons =
    existing && Array.isArray(existing.reasons) && existing.reasons.length > 0
      ? [...existing.reasons]
      : draft
        ? ["wrong_item"]
        : [];
  if (reasons.length === 0) {
    noteOpenMap[item.itemId] = false;
    return;
  }

  savingMap[item.itemId] = true;
  const res = await saveCaptureFeedback(props.videoId, item.itemId, {
    reasons,
    duplicateOf: existing?.duplicateOf ?? null,
    note: draft,
    imageUrl: getCardImageUrl(item),
    source: "web_gallery",
  });
  savingMap[item.itemId] = false;
  noteOpenMap[item.itemId] = false;

  if (res.ok && res.payload) {
    feedbackMap.value = {
      ...feedbackMap.value,
      [key]: {
        ...res.payload,
        duplicateOf: res.payload.duplicateOf ?? null,
        note: res.payload.note || "",
      },
    };
    emitFeedbackChange();
    flashCardStatus(item.itemId, "บันทึกหมายเหตุแล้ว ✓");
  }
}

function jumpToCard(itemId) {
  if (activeFilter.value !== "all") {
    const existsInFilter = filteredItems.value.some((it) => it.itemId === itemId);
    if (!existsInFilter) {
      activeFilter.value = "all";
      searchQuery.value = "";
    }
  }
  highlightedItemId.value = itemId;
  if (highlightTimer) clearTimeout(highlightTimer);
  highlightTimer = setTimeout(() => {
    highlightedItemId.value = null;
  }, 2200);

  requestAnimationFrame(() => {
    const el = cardRefs.get(itemId);
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });
}

function openLightbox(itemId) {
  lightboxItemId.value = itemId;
  lightboxCopyLabel.value = "คัดลอกรูป";
  lightboxDownloadLabel.value = "บันทึก";
}

function closeLightbox() {
  lightboxItemId.value = null;
}

async function downloadLightboxImage() {
  const item = lightboxItem.value;
  if (!item || isDownloadingLightbox.value) return;
  const url = getCardImageUrl(item);
  if (!url) return;

  isDownloadingLightbox.value = true;
  lightboxDownloadLabel.value = "กำลังบันทึก...";
  try {
    const res = await downloadProductImageAsJpg(url, {
      itemId: item.itemId,
      isTryon: Boolean(tryonModeMap[item.itemId]),
      dateLabel: props.sessionDateLabel,
      sessionTitle: props.sessionTitle,
    });
    lightboxDownloadLabel.value = res.ok ? "บันทึก .jpg แล้ว!" : "เปิดรูปแล้ว";
  } catch {
    lightboxDownloadLabel.value = "บันทึกไม่ได้";
  } finally {
    isDownloadingLightbox.value = false;
    if (lightboxDownloadTimer) clearTimeout(lightboxDownloadTimer);
    lightboxDownloadTimer = setTimeout(() => {
      lightboxDownloadLabel.value = "บันทึก";
    }, 2000);
  }
}

async function copyLightboxImage() {
  const item = lightboxItem.value;
  if (!item || isCopyingLightbox.value) return;
  const url = getCardImageUrl(item);
  if (!url) return;

  isCopyingLightbox.value = true;
  try {
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      const resp = await fetch(url, { mode: "cors" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const blob = await resp.blob();
      const pngBlob = blob.type === "image/png" ? blob : await convertBlobToPng(blob);
      await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob })]);
      lightboxCopyLabel.value = "คัดลอกแล้ว!";
    } else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      lightboxCopyLabel.value = "คัดลอกลิงก์!";
    }
  } catch {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        lightboxCopyLabel.value = "คัดลอกลิงก์!";
      }
    } catch {
      lightboxCopyLabel.value = "คัดลอกไม่ได้";
    }
  } finally {
    isCopyingLightbox.value = false;
    if (lightboxCopyTimer) clearTimeout(lightboxCopyTimer);
    lightboxCopyTimer = setTimeout(() => {
      lightboxCopyLabel.value = "คัดลอกรูป";
    }, 2000);
  }
}

function convertBlobToPng(blob) {
  return new Promise((resolve, reject) => {
    const objUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || 600;
        canvas.height = img.naturalHeight || 800;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((out) => {
          URL.revokeObjectURL(objUrl);
          if (out) resolve(out);
          else reject(new Error("toBlob failed"));
        }, "image/png");
      } catch (err) {
        URL.revokeObjectURL(objUrl);
        reject(err);
      }
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objUrl);
      reject(err);
    };
    img.src = objUrl;
  });
}

async function copyFeedbackReport() {
  const report = formatCaptureFeedbackReport({
    videoId: props.videoId,
    title: props.sessionTitle,
    dateLabel: props.sessionDateLabel,
    items: allItems.value,
  });
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(report);
      reportCopied.value = true;
      if (reportCopiedTimer) clearTimeout(reportCopiedTimer);
      reportCopiedTimer = setTimeout(() => {
        reportCopied.value = false;
      }, 2200);
    }
  } catch (err) {
    console.warn("[PhotoGallery] Copy report warning:", err);
  }
}

function handleKeydown(e) {
  if (lightboxItemId.value === null) return;
  const tag = (e.target?.tagName || "").toLowerCase();
  if (e.key === "Escape") {
    e.stopPropagation();
    closeLightbox();
    return;
  }
  if (tag === "input" || tag === "textarea") return;
  if (e.key === "ArrowLeft" && lightboxPrevId.value !== null) {
    e.preventDefault();
    openLightbox(lightboxPrevId.value);
  } else if (e.key === "ArrowRight" && lightboxNextId.value !== null) {
    e.preventDefault();
    openLightbox(lightboxNextId.value);
  }
}

watch(
  () => props.videoId,
  () => {
    lightboxItemId.value = null;
    for (const k of Object.keys(brokenImages)) delete brokenImages[k];
    for (const k of Object.keys(dupDraftMap)) delete dupDraftMap[k];
    for (const k of Object.keys(noteOpenMap)) delete noteOpenMap[k];
    for (const k of Object.keys(noteDraftMap)) delete noteDraftMap[k];
    loadSessionFeedback();
  },
  { immediate: true }
);

watch(
  () => galleryStats.value.withPhoto,
  () => emitFeedbackChange()
);

onMounted(() => {
  window.addEventListener("keydown", handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleKeydown);
  if (reportCopiedTimer) clearTimeout(reportCopiedTimer);
  if (highlightTimer) clearTimeout(highlightTimer);
  if (lightboxCopyTimer) clearTimeout(lightboxCopyTimer);
  if (lightboxDownloadTimer) clearTimeout(lightboxDownloadTimer);
  for (const t of statusTimers.values()) clearTimeout(t);
  statusTimers.clear();
});

defineExpose({
  refreshFeedback: loadSessionFeedback,
  galleryStats,
});
</script>

<style scoped>
.ppg-root {
  display: flex;
  flex-direction: column;
  gap: 14px;
  color: #f1f5f9;
}

.ppg-compact {
  gap: 10px;
}

/* Toolbar */
.ppg-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 12px;
}

.ppg-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.ppg-filter-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 11px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.2);
  background: rgba(30, 41, 59, 0.65);
  color: #cbd5e1;
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, transform 0.15s ease;
}

.ppg-filter-pill:hover {
  background: rgba(51, 65, 85, 0.85);
  color: #f8fafc;
}

.ppg-filter-pill.active {
  background: rgba(245, 158, 11, 0.2);
  border-color: rgba(251, 191, 36, 0.65);
  color: #fde68a;
}

.ppg-filter-pill.pill-flagged.has-items {
  border-color: rgba(248, 113, 113, 0.45);
  color: #fecaca;
}

.ppg-filter-pill.pill-flagged.active {
  background: rgba(239, 68, 68, 0.25);
  border-color: rgba(248, 113, 113, 0.8);
  color: #fee2e2;
}

.ppg-filter-pill.pill-dup.has-items {
  border-color: rgba(251, 191, 36, 0.45);
  color: #fde68a;
}

.ppg-filter-pill.pill-dup.active {
  background: rgba(245, 158, 11, 0.28);
  border-color: rgba(251, 191, 36, 0.85);
  color: #fef3c7;
}

.ppg-filter-pill.pill-clean.active {
  background: rgba(16, 185, 129, 0.22);
  border-color: rgba(52, 211, 153, 0.7);
  color: #a7f3d0;
}

.ppg-pill-num {
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.55);
  font-size: 0.72rem;
  font-weight: 700;
}

.ppg-tools-right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.ppg-search-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.ppg-search-icon {
  position: absolute;
  left: 10px;
  color: #94a3b8;
  font-size: 0.78rem;
  pointer-events: none;
}

.ppg-search-input {
  width: 205px;
  padding: 6px 26px 6px 28px;
  border-radius: 9px;
  border: 1px solid rgba(148, 163, 184, 0.24);
  background: rgba(15, 23, 42, 0.85);
  color: #f8fafc;
  font-size: 0.8rem;
  font-family: inherit;
  outline: none;
  user-select: text;
}

.ppg-search-input:focus {
  border-color: rgba(251, 191, 36, 0.65);
}

.ppg-search-clear {
  position: absolute;
  right: 6px;
  border: none;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
  padding: 2px 4px;
  font-size: 0.78rem;
}

.ppg-density-group {
  display: inline-flex;
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 9px;
  padding: 2px;
}

.ppg-density-btn {
  border: none;
  background: transparent;
  color: #94a3b8;
  font-size: 0.74rem;
  font-weight: 600;
  font-family: inherit;
  padding: 4px 8px;
  border-radius: 7px;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.ppg-density-btn.active {
  background: rgba(245, 158, 11, 0.24);
  color: #fde68a;
}

.ppg-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 9px;
  border: 1px solid rgba(251, 191, 36, 0.45);
  background: rgba(245, 158, 11, 0.16);
  color: #fde68a;
  font-size: 0.78rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: background-color 0.15s ease, opacity 0.15s ease;
}

.ppg-action-btn:hover:not(:disabled) {
  background: rgba(245, 158, 11, 0.28);
}

.ppg-action-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.ppg-action-btn.copied {
  background: rgba(16, 185, 129, 0.22);
  border-color: rgba(52, 211, 153, 0.65);
  color: #a7f3d0;
}

.ppg-icon-btn {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  border: 1px solid rgba(148, 163, 184, 0.22);
  background: rgba(30, 41, 59, 0.75);
  color: #cbd5e1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.ppg-icon-btn:hover:not(:disabled) {
  background: rgba(51, 65, 85, 0.9);
  color: #fff;
}

.ppg-info-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 10px;
  background: rgba(56, 189, 248, 0.1);
  border: 1px solid rgba(56, 189, 248, 0.3);
  color: #bae6fd;
  font-size: 0.82rem;
}

/* Empty State */
.ppg-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 56px 20px;
  background: rgba(15, 23, 42, 0.5);
  border: 1px dashed rgba(148, 163, 184, 0.22);
  border-radius: 14px;
  text-align: center;
}

.ppg-empty-icon {
  font-size: 2.4rem;
  color: #64748b;
}

.ppg-empty-title {
  font-size: 0.96rem;
  color: #cbd5e1;
  font-weight: 600;
}

.ppg-reset-btn {
  padding: 7px 14px;
  border-radius: 9px;
  border: 1px solid rgba(251, 191, 36, 0.5);
  background: rgba(245, 158, 11, 0.16);
  color: #fde68a;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
}

/* Responsive Photo Wall Grid */
.ppg-grid {
  display: grid;
  gap: 12px;
}

.ppg-grid.density-lg {
  grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
}

.ppg-grid.density-md {
  grid-template-columns: repeat(auto-fill, minmax(215px, 1fr));
}

.ppg-grid.density-sm {
  grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
  gap: 10px;
}

/* Individual Photo Card */
.ppg-card {
  display: flex;
  flex-direction: column;
  background: #111827;
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 13px;
  overflow: hidden;
  transition: transform 0.16s ease, border-color 0.16s ease;
}

.ppg-card:hover {
  border-color: rgba(251, 191, 36, 0.45);
}

.ppg-card.is-flagged {
  border-color: rgba(248, 113, 113, 0.78);
  background: #1a1219;
}

.ppg-card.is-dup {
  border-color: rgba(251, 191, 36, 0.85);
  background: #1c1810;
}

.ppg-card.is-missing {
  opacity: 0.8;
  border-style: dashed;
}

.ppg-card.is-highlighted {
  border-color: #38bdf8;
  transform: translateY(-2px);
}

.ppg-media {
  position: relative;
  width: 100%;
  aspect-ratio: 3 / 4;
  background: #0b1120;
  overflow: hidden;
}

.ppg-media.clickable {
  cursor: zoom-in;
}

.ppg-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.2s ease;
}

.ppg-media.clickable:hover .ppg-img {
  transform: scale(1.02);
}

.ppg-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #64748b;
  font-size: 0.82rem;
}

.ppg-placeholder i {
  font-size: 1.8rem;
  opacity: 0.5;
}

.ppg-badge-num {
  position: absolute;
  top: 8px;
  left: 8px;
  padding: 2px 8px;
  border-radius: 7px;
  background: rgba(15, 23, 42, 0.86);
  border: 1px solid rgba(251, 191, 36, 0.45);
  color: #fde68a;
  font-size: 0.8rem;
  font-weight: 800;
  line-height: 1.3;
}

.ppg-media-top-right {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.ppg-tryon-pill {
  padding: 2px 7px;
  border-radius: 7px;
  border: 1px solid rgba(148, 163, 184, 0.4);
  background: rgba(15, 23, 42, 0.85);
  color: #e2e8f0;
  font-size: 0.68rem;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
}

.ppg-tryon-pill.active {
  background: rgba(168, 85, 247, 0.85);
  border-color: #d8b4fe;
  color: #fff;
}

.ppg-badge-status {
  padding: 2px 8px;
  border-radius: 7px;
  font-size: 0.72rem;
  font-weight: 800;
  line-height: 1.3;
}

.ppg-badge-status.status-flagged {
  background: rgba(220, 38, 38, 0.92);
  color: #fff;
}

.ppg-badge-status.status-dup {
  background: rgba(217, 119, 6, 0.95);
  color: #fffbeb;
}

.ppg-zoom-pill {
  position: absolute;
  right: 8px;
  bottom: 8px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(15, 23, 42, 0.78);
  color: #f8fafc;
  font-size: 0.75rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.16s ease;
}

.ppg-media.clickable:hover .ppg-zoom-pill {
  opacity: 1;
}

/* Meta Strip */
.ppg-meta {
  padding: 8px 9px 6px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
}

.ppg-meta-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 0.78rem;
}

.ppg-price {
  color: #fbbf24;
  font-weight: 800;
  flex-shrink: 0;
}

.ppg-price.ppg-price-empty {
  color: #64748b;
  font-weight: 500;
}

.ppg-size {
  color: #7dd3fc;
  font-weight: 600;
  font-size: 0.74rem;
  flex-shrink: 0;
}

.ppg-owner {
  margin-left: auto;
  color: #e2e8f0;
  font-weight: 600;
  font-size: 0.74rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ppg-owner.vacant {
  color: #64748b;
  font-weight: 500;
}

.ppg-dup-link-row {
  display: flex;
}

.ppg-dup-jump-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 6px;
  border: 1px solid rgba(251, 191, 36, 0.45);
  background: rgba(245, 158, 11, 0.14);
  color: #fde68a;
  font-size: 0.72rem;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
}

.ppg-dup-jump-btn:hover {
  background: rgba(245, 158, 11, 0.28);
}

/* Inline 1-Click Flagging Panel */
.ppg-flag-panel {
  padding: 7px 8px 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ppg-flag-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.ppg-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px 6px;
  border-radius: 6px;
  border: 1px solid rgba(148, 163, 184, 0.22);
  background: rgba(30, 41, 59, 0.65);
  color: #cbd5e1;
  font-size: 0.7rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  line-height: 1.2;
  transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}

.ppg-chip:hover:not(:disabled) {
  background: rgba(51, 65, 85, 0.9);
  color: #f8fafc;
}

.ppg-chip:disabled {
  opacity: 0.55;
  cursor: wait;
}

.ppg-chip.selected {
  background: rgba(239, 68, 68, 0.28);
  border-color: rgba(248, 113, 113, 0.85);
  color: #fecaca;
}

.ppg-chip.chip-dup.selected {
  background: rgba(245, 158, 11, 0.32);
  border-color: rgba(251, 191, 36, 0.9);
  color: #fef3c7;
}

.ppg-chip.chip-note.active {
  border-color: rgba(56, 189, 248, 0.65);
  color: #bae6fd;
}

.ppg-chip.chip-clear {
  background: rgba(71, 85, 105, 0.45);
  color: #f8fafc;
  margin-left: auto;
}

.ppg-chip.chip-clear:hover:not(:disabled) {
  background: rgba(220, 38, 38, 0.35);
  border-color: rgba(248, 113, 113, 0.7);
}

.ppg-grid.density-sm .ppg-chip-tx {
  font-size: 0.66rem;
}

/* Duplicate Pair Linker Bar */
.ppg-dup-picker {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  padding: 5px 6px;
  border-radius: 8px;
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(251, 191, 36, 0.35);
}

.ppg-dup-label {
  font-size: 0.7rem;
  font-weight: 700;
  color: #fde68a;
}

.ppg-dup-quick {
  padding: 2px 6px;
  border-radius: 5px;
  border: 1px solid rgba(251, 191, 36, 0.4);
  background: rgba(15, 23, 42, 0.7);
  color: #fde68a;
  font-size: 0.7rem;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
}

.ppg-dup-quick.active,
.ppg-dup-quick:hover:not(:disabled) {
  background: rgba(245, 158, 11, 0.35);
  color: #fffbeb;
}

.ppg-dup-input {
  width: 52px;
  padding: 2px 5px;
  border-radius: 5px;
  border: 1px solid rgba(148, 163, 184, 0.35);
  background: rgba(15, 23, 42, 0.9);
  color: #f8fafc;
  font-size: 0.72rem;
  font-family: inherit;
  text-align: center;
  outline: none;
  user-select: text;
}

.ppg-dup-link-apply {
  padding: 3px 7px;
  border-radius: 5px;
  border: 1px solid rgba(251, 191, 36, 0.65);
  background: rgba(245, 158, 11, 0.25);
  color: #fef3c7;
  font-size: 0.7rem;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
}

.ppg-dup-link-apply:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* Note */
.ppg-note-row {
  display: flex;
}

.ppg-note-input {
  width: 100%;
  padding: 5px 8px;
  border-radius: 7px;
  border: 1px solid rgba(56, 189, 248, 0.45);
  background: rgba(15, 23, 42, 0.92);
  color: #f8fafc;
  font-size: 0.74rem;
  font-family: inherit;
  outline: none;
  user-select: text;
}

.ppg-note-preview {
  font-size: 0.72rem;
  color: #bae6fd;
  background: rgba(14, 165, 233, 0.12);
  border-radius: 6px;
  padding: 3px 6px;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ppg-card-status {
  font-size: 0.7rem;
  font-weight: 700;
  color: #86efac;
}

/* Fullscreen Lightbox */
.ppg-lightbox-overlay {
  position: fixed;
  inset: 0;
  z-index: 2500;
  background: rgba(2, 6, 23, 0.88);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.ppg-lightbox-shell {
  position: relative;
  display: flex;
  gap: 18px;
  max-width: 1040px;
  max-height: 92vh;
  width: 100%;
  background: #0f172a;
  border: 1px solid rgba(251, 191, 36, 0.32);
  border-radius: 16px;
  padding: 18px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
}

.ppg-lb-close {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 5;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid rgba(148, 163, 184, 0.35);
  background: rgba(15, 23, 42, 0.9);
  color: #f8fafc;
  font-size: 1rem;
  cursor: pointer;
}

.ppg-lb-close:hover {
  background: #ef4444;
  border-color: #f87171;
}

.ppg-lb-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 5;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: 1px solid rgba(251, 191, 36, 0.45);
  background: rgba(15, 23, 42, 0.88);
  color: #fde68a;
  font-size: 1.05rem;
  cursor: pointer;
}

.ppg-lb-nav.prev {
  left: -18px;
}

.ppg-lb-nav.next {
  right: -18px;
}

.ppg-lb-nav:hover {
  background: rgba(245, 158, 11, 0.35);
}

.ppg-lb-stage {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #020617;
  border-radius: 12px;
  overflow: hidden;
}

.ppg-lb-img {
  max-width: 100%;
  max-height: 82vh;
  object-fit: contain;
  display: block;
}

.ppg-lb-sidebar {
  width: 310px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 8px;
  overflow-y: auto;
}

.ppg-lb-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
}

.ppg-lb-num {
  font-size: 1.4rem;
  font-weight: 800;
  color: #fde68a;
}

.ppg-lb-price {
  font-size: 1.15rem;
  font-weight: 800;
  color: #fbbf24;
}

.ppg-lb-owner {
  font-size: 0.88rem;
  font-weight: 600;
  color: #86efac;
}

.ppg-lb-owner.vacant {
  color: #94a3b8;
}

.ppg-lb-details {
  font-size: 0.86rem;
  color: #bae6fd;
  background: rgba(14, 165, 233, 0.1);
  border: 1px solid rgba(56, 189, 248, 0.22);
  border-radius: 8px;
  padding: 7px 10px;
}

.ppg-lb-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ppg-lb-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.28);
  background: rgba(30, 41, 59, 0.85);
  color: #f1f5f9;
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  text-decoration: none;
  cursor: pointer;
}

.ppg-lb-btn.primary {
  background: rgba(245, 158, 11, 0.24);
  border-color: rgba(251, 191, 36, 0.65);
  color: #fde68a;
}

.ppg-lb-flag-box {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: 12px;
  background: rgba(30, 41, 59, 0.55);
  border: 1px solid rgba(248, 113, 113, 0.25);
}

.ppg-lb-flag-title {
  font-size: 0.84rem;
  font-weight: 700;
  color: #fecaca;
}

.ppg-lb-hint {
  margin-top: auto;
  font-size: 0.74rem;
  color: #64748b;
}

.ppg-filter-pill.pill-vacant.active {
  background: rgba(16, 185, 129, 0.22);
  border-color: rgba(52, 211, 153, 0.65);
  color: #a7f3d0;
}

.ppg-vtag-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border-radius: 12px;
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.16);
}

.ppg-vtag-bar-label {
  font-size: 0.76rem;
  font-weight: 700;
  color: #94a3b8;
  margin-right: 2px;
}

.ppg-vtag-filter-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.24);
  background: rgba(30, 41, 59, 0.82);
  color: #e2e8f0;
  font-size: 0.74rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.ppg-vtag-filter-chip:hover {
  border-color: rgba(56, 189, 248, 0.55);
  background: rgba(14, 116, 144, 0.28);
}

.ppg-vtag-filter-chip.active {
  background: rgba(14, 165, 233, 0.28);
  border-color: rgba(56, 189, 248, 0.85);
  color: #e0f2fe;
}

.ppg-vtag-filter-clear {
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid rgba(248, 113, 113, 0.4);
  background: rgba(127, 29, 29, 0.3);
  color: #fecaca;
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
}

.ppg-card-vtags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
}

.ppg-card-vtag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.28);
  background: rgba(15, 23, 42, 0.82);
  color: #cbd5e1;
  font-size: 0.68rem;
  font-weight: 600;
  cursor: pointer;
  line-height: 1.4;
  transition: transform 0.12s ease, border-color 0.15s ease, background-color 0.15s ease;
}

.ppg-vtag-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  flex-shrink: 0;
  border: 1px solid rgba(255, 255, 255, 0.45);
}

/* Color-category distinct palettes (shared across quick-filter bar & card tags) */
.ppg-vtag-filter-chip.vtag-c-black,
.ppg-card-vtag.vtag-c-black {
  background: rgba(39, 39, 42, 0.92);
  border-color: rgba(161, 161, 170, 0.52);
  color: #f4f4f5;
}
.ppg-vtag-filter-chip.vtag-c-white,
.ppg-card-vtag.vtag-c-white {
  background: rgba(248, 250, 252, 0.16);
  border-color: rgba(248, 250, 252, 0.58);
  color: #ffffff;
}
.ppg-vtag-filter-chip.vtag-c-red,
.ppg-card-vtag.vtag-c-red {
  background: rgba(239, 68, 68, 0.18);
  border-color: rgba(248, 113, 113, 0.55);
  color: #fecaca;
}
.ppg-vtag-filter-chip.vtag-c-navy,
.ppg-card-vtag.vtag-c-navy {
  background: rgba(30, 58, 138, 0.42);
  border-color: rgba(96, 165, 250, 0.52);
  color: #bfdbfe;
}
.ppg-vtag-filter-chip.vtag-c-sky,
.ppg-card-vtag.vtag-c-sky {
  background: rgba(14, 165, 233, 0.18);
  border-color: rgba(56, 189, 248, 0.52);
  color: #bae6fd;
}
.ppg-vtag-filter-chip.vtag-c-pink,
.ppg-card-vtag.vtag-c-pink {
  background: rgba(236, 72, 153, 0.18);
  border-color: rgba(244, 114, 182, 0.55);
  color: #fbcfe8;
}
.ppg-vtag-filter-chip.vtag-c-green,
.ppg-card-vtag.vtag-c-green {
  background: rgba(34, 197, 94, 0.16);
  border-color: rgba(74, 222, 128, 0.5);
  color: #bbf7d0;
}
.ppg-vtag-filter-chip.vtag-c-yellow,
.ppg-card-vtag.vtag-c-yellow {
  background: rgba(234, 179, 8, 0.18);
  border-color: rgba(250, 204, 21, 0.55);
  color: #fef08a;
}
.ppg-vtag-filter-chip.vtag-c-orange,
.ppg-card-vtag.vtag-c-orange {
  background: rgba(249, 115, 22, 0.18);
  border-color: rgba(251, 146, 60, 0.55);
  color: #fed7aa;
}
.ppg-vtag-filter-chip.vtag-c-purple,
.ppg-card-vtag.vtag-c-purple {
  background: rgba(168, 85, 247, 0.18);
  border-color: rgba(192, 132, 252, 0.52);
  color: #e9d5ff;
}
.ppg-vtag-filter-chip.vtag-c-brown,
.ppg-card-vtag.vtag-c-brown {
  background: rgba(180, 83, 9, 0.24);
  border-color: rgba(217, 119, 6, 0.55);
  color: #fde68a;
}
.ppg-vtag-filter-chip.vtag-c-cream,
.ppg-card-vtag.vtag-c-cream {
  background: rgba(245, 230, 200, 0.15);
  border-color: rgba(245, 230, 200, 0.48);
  color: #fef3c7;
}
.ppg-vtag-filter-chip.vtag-c-gray,
.ppg-card-vtag.vtag-c-gray {
  background: rgba(100, 116, 139, 0.26);
  border-color: rgba(148, 163, 184, 0.5);
  color: #e2e8f0;
}
.ppg-vtag-filter-chip.vtag-c-multi,
.ppg-card-vtag.vtag-c-multi {
  background: rgba(217, 70, 239, 0.18);
  border-color: rgba(232, 121, 249, 0.55);
  color: #f5d0fe;
}

/* Pattern tags (Rose / Fuchsia / Violet / Slate) */
.ppg-vtag-filter-chip.vtag-p-lace,
.ppg-card-vtag.vtag-p-lace {
  background: rgba(244, 63, 94, 0.15);
  border-color: rgba(251, 113, 133, 0.45);
  color: #fecdd3;
}
.ppg-vtag-filter-chip.vtag-p-floral,
.ppg-card-vtag.vtag-p-floral {
  background: rgba(192, 38, 211, 0.16);
  border-color: rgba(232, 121, 249, 0.45);
  color: #f5d0fe;
}
.ppg-vtag-filter-chip.vtag-p-geo,
.ppg-card-vtag.vtag-p-geo {
  background: rgba(139, 92, 246, 0.16);
  border-color: rgba(167, 139, 250, 0.46);
  color: #ddd6fe;
}
.ppg-vtag-filter-chip.vtag-p-solid,
.ppg-card-vtag.vtag-p-solid {
  background: rgba(71, 85, 105, 0.34);
  border-color: rgba(148, 163, 184, 0.42);
  color: #cbd5e1;
}

/* Style / Neckline / Sleeve tags (Sky / Teal / Indigo) */
.ppg-vtag-filter-chip.vtag-s-neck,
.ppg-card-vtag.vtag-s-neck {
  background: rgba(6, 182, 212, 0.15);
  border-color: rgba(34, 211, 238, 0.45);
  color: #a5f3fc;
}
.ppg-vtag-filter-chip.vtag-s-sleeve,
.ppg-card-vtag.vtag-s-sleeve {
  background: rgba(20, 184, 166, 0.15);
  border-color: rgba(45, 212, 191, 0.45);
  color: #99f6e4;
}
.ppg-vtag-filter-chip.vtag-s-cut,
.ppg-card-vtag.vtag-s-cut {
  background: rgba(99, 102, 241, 0.17);
  border-color: rgba(129, 140, 248, 0.48);
  color: #c7d2fe;
}

/* Fabric tags (Warm Gold-Amber) */
.ppg-vtag-filter-chip.vtag-fabric,
.ppg-card-vtag.vtag-fabric {
  background: rgba(245, 158, 11, 0.16);
  border-color: rgba(251, 191, 36, 0.48);
  color: #fde68a;
}

.ppg-vtag-filter-chip.active,
.ppg-card-vtag.active {
  box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.78);
  border-color: #ffffff;
  color: #ffffff;
}

@media (max-width: 820px) {
  .ppg-search-input {
    width: 155px;
  }

  .ppg-lightbox-shell {
    flex-direction: column;
    max-height: 94vh;
    padding: 12px;
  }

  .ppg-lb-img {
    max-height: 46vh;
  }

  .ppg-lb-sidebar {
    width: 100%;
  }

  .ppg-lb-nav.prev {
    left: 8px;
  }

  .ppg-lb-nav.next {
    right: 8px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ppg-card,
  .ppg-img,
  .ppg-filter-pill,
  .ppg-chip {
    transition: none;
  }
}
</style>
