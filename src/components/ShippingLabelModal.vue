<template>
  <div class="slm-overlay" @click.self="$emit('close')">
    <div class="slm-modal">
      <!-- Non-printable Header & Toolbar -->
      <div class="slm-header no-print">
        <div class="slm-title">
          <span>🏷️ ใบปะหน้าพัสดุ 130x76 mm (แนวนอน)</span>
          <span class="slm-count-badge">{{ printableCustomers.length }} รายการ</span>
        </div>
        <button class="slm-close-btn" @click="$emit('close')" title="ปิด">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <!-- Non-printable Controls -->
      <div class="slm-controls no-print">
        <!-- Quick Filters -->
        <div class="slm-filter-group">
          <button
            class="slm-filter-btn"
            :class="{ active: filterType === 'unprinted' }"
            @click="setFilter('unprinted')"
          >
            ⏳ ยังไม่พิมพ์ ({{ unprintedCount }})
          </button>
          <button
            class="slm-filter-btn"
            :class="{ active: filterType === 'today' }"
            @click="setFilter('today')"
          >
            🚨 ส่งวันนี้ ({{ todayCount }})
          </button>
          <button
            class="slm-filter-btn"
            :class="{ active: filterType === 'pack-tonight' }"
            @click="setFilter('pack-tonight')"
          >
            📦 แพ็คคืนนี้ ({{ packTonightCount }})
          </button>
          <button
            class="slm-filter-btn"
            :class="{ active: filterType === 'all-requested' }"
            @click="setFilter('all-requested')"
          >
            🌐 ทั้งหมดที่รอส่ง ({{ allRequestedCount }})
          </button>
        </div>

        <!-- 👥 Customer Selector Bar & Chips (เลือกรายบุคคล) -->
        <div class="slm-customer-selector">
          <div class="slm-selector-header">
            <div class="slm-search-box">
              <i class="fa-solid fa-magnifying-glass slm-search-icon"></i>
              <input
                type="text"
                v-model="searchQuery"
                class="slm-search-input"
                placeholder="🔍 ค้นหาชื่อลูกค้า / ผู้รับ (เช่น หนิง, ปิยะวาท)..."
              />
              <button v-if="searchQuery" class="slm-clear-search" @click="searchQuery = ''">✕</button>
            </div>
            <div class="slm-quick-select-btns">
              <button class="slm-mini-btn" @click="selectedIds = currentPool.map(c => c.id)">
                <i class="fa-solid fa-check-double"></i> เลือกทั้งหมด
              </button>
              <button class="slm-mini-btn" @click="selectedIds = []">
                <i class="fa-solid fa-xmark"></i> ยกเลิกทั้งหมด
              </button>
              <button class="slm-mini-btn highlight" @click="selectedIds = currentPool.filter(c => !c.labelPrinted).map(c => c.id)">
                <i class="fa-solid fa-filter"></i> เฉพาะที่ยังไม่พิมพ์
              </button>
            </div>
          </div>

          <div class="slm-chips-scroll">
            <div
              v-for="c in currentPool"
              :key="c.id"
              class="slm-cust-chip"
              :class="{
                'selected': selectedIds.includes(c.id),
                'printed': c.labelPrinted,
                'no-address': !getCustomerAddress(c)
              }"
              @click="toggleCustomerSelection(c.id)"
              :title="`คลิกเพื่อ ${selectedIds.includes(c.id) ? 'ยกเลิก' : 'เลือก'} ${c.name}`"
            >
              <span class="chip-checkbox">
                <i class="fa-solid" :class="selectedIds.includes(c.id) ? 'fa-square-check' : 'fa-square'"></i>
              </span>
              <span class="chip-name">{{ c.name }}</span>
              <span class="chip-items" v-if="c.itemCount">({{ c.itemCount }} ชิ้น)</span>
              <!-- 📚 Multi-address tag on chip -->
              <span
                v-if="getCustomerAddressCount(c) > 1"
                class="chip-multi-addr-tag"
                @click.stop="selectedCustomerForAddress = c"
                :title="`ลูกค้ารายนี้มี ${getCustomerAddressCount(c)} ที่อยู่ (เลือก: ${getActiveAddressLabel(c) || 'ที่อยู่นี้'}) — คลิกเพื่อเปลี่ยนที่อยู่จัดส่ง`"
              >
                <i class="fa-solid fa-layer-group"></i>
                <span>{{ getCustomerAddressCount(c) }} ที่อยู่</span>
                <span class="chip-active-lbl" v-if="getActiveAddressLabel(c)">: {{ getActiveAddressLabel(c) }}</span>
              </span>
              <span
                class="chip-payment-tag"
                :class="getCustomerPaymentType(c) === 'cod' ? 'is-cod' : (getCustomerPaymentType(c) === 'transfer' ? 'is-transfer' : 'is-unspecified')"
                @click.stop="togglePaymentType(c)"
                :title="`รูปแบบจัดส่ง: ${getPaymentTypeDisplay(c)} (คลิกเพื่อสลับระหว่าง โอน / COD)`"
              >
                <template v-if="getCustomerPaymentType(c) === 'cod'">💵 COD</template>
                <template v-else-if="getCustomerPaymentType(c) === 'transfer'">💳 โอน</template>
                <template v-else>❓ ยังไม่ระบุ</template>
              </span>
              <span
                class="chip-status-tag"
                :class="c.labelPrinted ? 'is-printed' : 'is-unprinted'"
                @click.stop="toggleCustomerPrinted(c)"
                :title="c.labelPrinted ? 'พิมพ์แล้ว (คลิกเพื่อเปลี่ยนเป็นยังไม่พิมพ์)' : 'ยังไม่พิมพ์ (คลิกเพื่อเปลี่ยนเป็นพิมพ์แล้ว)'"
              >
                <i :class="c.labelPrinted ? 'fa-solid fa-circle-check' : 'fa-solid fa-print'"></i>
                {{ c.labelPrinted ? 'พิมพ์แล้ว' : 'ยังไม่พิมพ์' }}
              </span>
              <span v-if="!getCustomerAddress(c)" class="chip-warn-tag" title="ยังไม่มีที่อยู่">
                ⚠️ รอที่อยู่
              </span>
              <span
                v-else-if="isCustomerSpecialAreaActive(c)"
                class="chip-special-tag"
                :class="{ 'has-custom-fee': getCustomerCustomSpecialFee(c) !== null }"
                @click.stop="promptEditSpecialShippingFee(c)"
                :title="`${getCustomerSpecialAreaTooltip(c)} — คลิกเพื่อระบุค่าจัดส่งของคนนี้`"
              >
                🏝️ พื้นที่พิเศษ {{ getCustomerEffectiveSpecialFee(c) }}฿
              </span>
              <span
                v-else-if="getCustomerSpecialAreaInfo(c).needsReview"
                class="chip-review-tag"
                :title="getCustomerSpecialAreaInfo(c).reason"
              >
                ⚠️ เช็กตำบล
              </span>
            </div>
            <div v-if="currentPool.length === 0" class="slm-no-chips">
              ไม่พบรายชื่อในหมวดนี้
            </div>
          </div>
        </div>

        <div class="slm-options-row">
          <!-- Orientation Selector -->
          <div class="slm-select-wrap">
            <label><i class="fa-solid fa-rotate"></i> ทิศทาง:</label>
            <div class="slm-orient-tabs">
              <button
                class="slm-orient-btn"
                :class="{ active: orientation === 'landscape' }"
                @click="orientation = 'landscape'"
              >
                🔄 แนวนอน (130x76mm)
              </button>
              <button
                class="slm-orient-btn"
                :class="{ active: orientation === 'portrait' }"
                @click="orientation = 'portrait'"
              >
                ↕️ แนวตั้ง (76x130mm)
              </button>
            </div>
          </div>

          <!-- Paper Size Selection -->
          <div class="slm-select-wrap">
            <label><i class="fa-solid fa-scroll"></i> ขนาดฉลาก:</label>
            <select v-model="paperSize" class="slm-select">
              <option value="thermal-76x130">สติ๊กเกอร์ 76 x 130 mm (มาตรฐานของคุณ)</option>
              <option value="thermal-100x150">สติ๊กเกอร์ 100 x 150 mm (4x6")</option>
              <option value="thermal-80x100">สติ๊กเกอร์ 80 x 100 mm</option>
              <option value="a4-grid">กระดาษ A4 (สติ๊กเกอร์ 2 คอลัมน์)</option>
            </select>
          </div>

          <!-- Font Size Scale Selection -->
          <div class="slm-select-wrap">
            <label><i class="fa-solid fa-text-height"></i> ขนาดตัวหนังสือ:</label>
            <select v-model="labelFontScale" class="slm-select" @change="saveFontScale">
              <option value="preview">พอดีตามพรีวิว (แนะนำ)</option>
              <option value="compact">กะทัดรัด (ย่อ -10%)</option>
              <option value="large">ตัวใหญ่ (+20%)</option>
            </select>
          </div>

          <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
            <!-- Flash Express Special Areas Controls -->
            <label
              class="slm-tourism-toggle"
              :title="`ตรวจรวมพื้นที่ท่องเที่ยวพิเศษของ Flash Express (${flashAreaIndex.counts.tourism} ตำบล เช่น ภูเก็ต สมุย กระบี่ พัทยา เกาะช้าง — มีค่าส่งเพิ่ม +30฿ ขึ้นไป)`"
            >
              <input
                type="checkbox"
                v-model="includeTourismAreas"
                @change="saveIncludeTourismPref"
              />
              <span>รวมท่องเที่ยวพิเศษ ({{ flashAreaIndex.counts.tourism }})</span>
            </label>

            <button
              type="button"
              class="slm-sync-flash-btn"
              :class="{ syncing: isSyncingFlashAreas }"
              :disabled="isSyncingFlashAreas"
              @click="handleRefreshFlashAreas"
              :title="flashAreaSyncTooltip"
            >
              <i class="fa-solid fa-rotate" :class="{ 'slm-spin': isSyncingFlashAreas }"></i>
              <span>{{ isSyncingFlashAreas ? 'กำลังอัปเดต...' : `อัปเดตพื้นที่ Flash (${activeSpecialAreaCount})` }}</span>
            </button>

            <!-- Export to Excel Button for Printer App -->
            <button class="slm-export-excel-btn" @click="exportExcelForApp" title="ส่งออกไฟล์เพื่อนำเข้าไปเปิดในแอปเครื่องพิมพ์">
              <i class="fa-solid fa-file-excel"></i> ส่งออก Excel เข้าแอปปริ้นเตอร์
            </button>

            <!-- Sender Settings Toggle -->
            <button class="slm-toggle-sender-btn" @click="showSenderConfig = !showSenderConfig">
              <i class="fa-solid fa-store"></i> {{ showSenderConfig ? 'ซ่อนข้อมูลร้าน' : 'แก้ไขข้อมูลร้านผู้ส่ง' }}
            </button>
          </div>
        </div>

        <!-- Sender Config Drawer -->
        <div v-if="showSenderConfig" class="slm-sender-box">
          <div class="slm-sender-title">🏠 ข้อมูลผู้ส่งและข้อความขอบคุณ (บันทึกจำไว้ในเครื่องอัตโนมัติ)</div>
          <div class="slm-sender-grid">
            <input type="text" v-model="sender.name" class="slm-input" placeholder="ชื่อร้าน (เช่น มะนาวแซ่บ)" />
            <input type="text" v-model="sender.phone" class="slm-input" placeholder="เบอร์โทรผู้ส่ง" />
            <input type="text" v-model="sender.address" class="slm-input slm-col-span" placeholder="ที่อยู่ผู้ส่ง (บ้านเลขที่ ตำบล อำเภอ จังหวัด รหัสไปรษณีย์)" />
            <input type="text" v-model="sender.thankYouText" class="slm-input slm-col-span" placeholder="ข้อความขอบคุณท้ายใบปะหน้า (เช่น 🙏 ขอบคุณที่อุดหนุนนะคะ ❤️)" />
            <input type="text" v-model="specialAreaLabelText" class="slm-input slm-col-span" :placeholder="`ข้อความพื้นที่พิเศษมุมล่างซ้าย (ค่าเริ่มต้น: ${DEFAULT_SPECIAL_AREA_LABEL})`" />
          </div>
        </div>

        <!-- Select All Bar -->
        <div class="slm-select-bar">
          <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
            <label class="slm-check-all">
              <input
                type="checkbox"
                :checked="isAllSelected"
                @change="toggleSelectAll($event.target.checked)"
              />
              <span>เลือก {{ selectedIds.length }} จาก {{ currentPool.length }} คน</span>
            </label>
            <span class="slm-addr-counter" v-if="printableCustomers.length > 0">
              <span class="cnt-item has"><i class="fa-solid fa-circle-check"></i> มีที่อยู่ {{ hasAddressCount }}</span>
              <span class="cnt-item missing" v-if="missingAddressCount > 0"><i class="fa-solid fa-circle-exclamation"></i> รอที่อยู่ {{ missingAddressCount }}</span>
              <span
                class="cnt-item special"
                v-if="specialAreaPrintableCount > 0"
                :title="`พบ ${specialAreaPrintableCount} ใบปะหน้าที่อยู่ในพื้นที่พิเศษ Flash Express (จะพิมพ์ ${effectiveSpecialAreaLabel} ที่มุมล่างซ้าย)`"
              >
                <i class="fa-solid fa-triangle-exclamation"></i> พื้นที่พิเศษ {{ specialAreaPrintableCount }}
              </span>
              <span
                class="cnt-item review"
                v-if="needsReviewPrintableCount > 0"
                :title="`มี ${needsReviewPrintableCount} รายการที่รหัสไปรษณีย์มีบางตำบลเป็นพื้นที่พิเศษ แต่ที่อยู่ยังไม่ระบุตำบล`"
              >
                <i class="fa-solid fa-magnifying-glass-location"></i> เช็กตำบล {{ needsReviewPrintableCount }}
              </span>
            </span>
          </div>

          <div style="display: flex; gap: 8px;">
            <button class="btn btn-primary slm-print-btn" @click="handlePrint" :disabled="printableCustomers.length === 0">
              <i class="fa-solid fa-print"></i> สั่งพิมพ์ใบปะหน้า ({{ printableCustomers.length }} ใบ)
            </button>
          </div>
        </div>
      </div>

      <!-- Preview & Printable Area -->
      <div class="slm-preview-area" :class="['paper-' + paperSize, 'mode-' + orientation]">
        <div v-if="printableCustomers.length === 0" class="slm-empty-state no-print">
          <i class="fa-solid fa-box-open slm-empty-icon"></i>
          <div>ไม่มีรายการที่เลือกพิมพ์ (กรุณาคลิกเลือกรายชื่อลูกค้าด้านบน)</div>
        </div>

        <!-- Labels Loop (Landscape Mode by Default) -->
        <div
          v-for="customer in printableCustomers"
          :key="customer.id"
          class="shipping-label-card"
          :class="[
            'label-' + paperSize,
            orientation === 'landscape' ? 'layout-landscape' : 'layout-portrait',
            'font-scale-' + labelFontScale
          ]"
        >
          <!-- 📚 Multi-Address Banner in Preview (Excluded from print) -->
          <div
            v-if="getCustomerAddressCount(customer) > 1"
            class="label-multi-addr-banner no-print"
            @click="selectedCustomerForAddress = customer"
            title="คลิกเพื่อสลับหรือเลือกที่อยู่จัดส่ง"
          >
            <div class="banner-text">
              <i class="fa-solid fa-layer-group"></i>
              <span>มี <b>{{ getCustomerAddressCount(customer) }} ที่อยู่</b> • กำลังเลือกส่งที่: <b class="highlight-label">{{ getActiveAddressLabel(customer) || 'ที่อยู่นี้' }}</b></span>
            </div>
            <button class="banner-switch-btn" type="button" @click.stop="selectedCustomerForAddress = customer">
              <i class="fa-solid fa-arrow-right-arrow-left"></i> สลับ/เลือกที่อยู่
            </button>
          </div>

          <!-- 🏝️ Special Area Per-Customer Fee Control Bar in Preview (Excluded from print) -->
          <div
            v-if="isCustomerSpecialAreaActive(customer)"
            class="label-special-fee-banner no-print"
            @click.stop
          >
            <div class="lsf-header">
              <div class="lsf-zone-title">
                <i class="fa-solid fa-triangle-exclamation"></i>
                <span>{{ getCustomerSpecialAreaZoneHint(customer) }}</span>
                <span
                  v-if="getCustomerCustomSpecialFee(customer) !== null"
                  class="lsf-custom-pill"
                >
                  กำหนดเอง
                </span>
              </div>
              <button
                class="lsf-hide-btn"
                type="button"
                @click.stop="toggleCustomerSpecialAreaOverride(customer)"
                title="ซ่อนป้ายพื้นที่พิเศษเฉพาะใบนี้"
              >
                ซ่อนป้ายนี้
              </button>
            </div>
            <div class="lsf-controls">
              <span class="lsf-label">ค่าส่งใบนี้:</span>
              <div class="lsf-presets">
                <button
                  v-for="preset in SPECIAL_SHIPPING_FEE_PRESETS"
                  :key="preset"
                  type="button"
                  class="lsf-preset-btn"
                  :class="{ active: getCustomerEffectiveSpecialFee(customer) === preset }"
                  @click.stop="saveSpecialShippingFeeForCustomer(customer, preset)"
                  :title="`ตั้งค่าส่งพื้นที่พิเศษของ ${customer.name} เป็น ${preset} บาท`"
                >
                  {{ preset }}฿
                </button>
              </div>
              <label class="lsf-input-wrap" title="พิมพ์ค่าจัดส่งพื้นที่พิเศษของคนนี้แล้วกด Enter">
                <input
                  type="number"
                  inputmode="numeric"
                  min="1"
                  max="9999"
                  step="5"
                  class="lsf-fee-input"
                  :value="getCustomerEffectiveSpecialFee(customer)"
                  @change="onInlineSpecialFeeChange(customer, $event)"
                  @keydown.enter.prevent="onInlineSpecialFeeChange(customer, $event)"
                  @click.stop
                />
                <span class="lsf-unit">฿</span>
              </label>
              <button
                v-if="getCustomerCustomSpecialFee(customer) !== null"
                type="button"
                class="lsf-reset-btn"
                @click.stop="saveSpecialShippingFeeForCustomer(customer, null)"
                :title="`รีเซ็ตกลับเป็นค่าเริ่มต้น (${extractSpecialAreaLabelFeeBaht(effectiveSpecialAreaLabel)}฿)`"
              >
                ↺ ค่าเริ่มต้น
              </button>
            </div>
          </div>

          <!-- 🏝️ Special Area Review / Hidden Override Banner in Preview (Excluded from print) -->
          <div
            v-else-if="getCustomerSpecialAreaInfo(customer).needsReview || hasCustomerSpecialAreaOverride(customer)"
            class="label-special-review-banner no-print"
          >
            <div class="banner-text">
              <i class="fa-solid fa-magnifying-glass-location"></i>
              <span v-if="getCustomerSpecialAreaInfo(customer).needsReview && !hasCustomerSpecialAreaOverride(customer)">
                {{ getCustomerSpecialAreaInfo(customer).reason }}
              </span>
              <span v-else>
                ซ่อนป้ายพื้นที่พิเศษชั่วคราวสำหรับใบนี้ ({{ getCustomerSpecialAreaInfo(customer).reason }})
              </span>
            </div>
            <button
              class="banner-special-btn"
              type="button"
              @click.stop="toggleCustomerSpecialAreaOverride(customer)"
            >
              ใส่ป้ายพื้นที่พิเศษ
            </button>
          </div>

          <!-- LANDSCAPE: 2-Column Split Layout -->
          <div class="label-main-grid" v-if="orientation === 'landscape'">
            <!-- Left Column: Sender (FROM) + Bottom-Left System Info -->
            <div class="ls-sender-col">
              <div class="ls-sender-info">
                <div class="ls-sender-name">{{ sender.name || 'มะนาวแซ่บ' }}</div>
                <div class="ls-sender-addr" style="white-space: pre-line;">
                  {{ sender.address || '191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000' }}
                </div>
                <div class="ls-sender-phone">โทร. {{ sender.phone || '095-155-5706' }}</div>
              </div>

              <!-- 📌 Bottom-Left Meta: System Name & Payment Type (Plain Text) -->
              <div class="ls-bottom-left">
                <div class="ls-meta-text system-name" :title="`ชื่อลูกค้าในระบบ: ${customer.name}`">
                  <span>{{ getSystemNameDisplay(customer) }}</span>
                  <span
                    class="ls-contact-tag"
                    @click.stop="toggleContactChannel(customer)"
                    title="คลิกเพื่อสลับช่องทางติดต่อ (Line / LineOA / โทร)"
                  >
                    ({{ getContactChannelShort(customer) }})
                  </span>
                </div>
                <div
                  class="ls-meta-text payment-text"
                  @click.stop="togglePaymentType(customer)"
                  title="คลิกเพื่อสลับ โอน / COD"
                >
                  {{ getPaymentTypeDisplay(customer) }}
                </div>
                <div
                  v-if="isCustomerSpecialAreaActive(customer)"
                  class="ls-special-area-tag"
                  @click.stop="promptEditSpecialShippingFee(customer)"
                  :title="`${getCustomerSpecialAreaTooltip(customer)} (คลิกเพื่อระบุค่าจัดส่งพื้นที่พิเศษของคนนี้)`"
                >
                  {{ getCustomerSpecialAreaLabel(customer) }}
                </div>
              </div>
            </div>

            <!-- Right Column: Top-Right Item Count Note + Receiver (TO) -->
            <div class="ls-receiver-col">
              <div class="ls-item-count-note">
                <span>สินค้า</span><span class="item-count-blank"></span><span>ชิ้น</span>
              </div>
              <div class="ls-receiver-info">
                <div class="ls-receiver-name">{{ getRecipientDisplayName(customer) }}</div>
                <div class="ls-receiver-addr">
                  {{ getCustomerCleanAddress(customer) || '⚠️ ยังไม่มีที่อยู่จัดส่ง (กรุณานำเข้าจาก Note หรือพิมพ์เพิ่ม)' }}
                </div>
                <div class="ls-receiver-zip" v-if="getCustomerZip(customer)">
                  <span class="zip-big">{{ getCustomerZip(customer) }}</span>
                </div>
                <div class="ls-receiver-phone">
                  โทร {{ getCustomerPhone(customer) || '-' }}
                </div>
              </div>
            </div>
          </div>

          <!-- PORTRAIT: Stacked Layout -->
          <div class="label-portrait-body" v-else>
            <div class="label-sender-block">
              <div class="sender-body">
                <div class="sender-name-line">{{ sender.name || 'มะนาวแซ่บ' }}</div>
                <div class="sender-addr-line" style="white-space: pre-line;">
                  {{ sender.address || '191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000' }}
                </div>
                <div class="sender-phone-line">โทร. {{ sender.phone || '095-155-5706' }}</div>
              </div>
            </div>

            <div class="label-receiver-block">
              <div class="ls-item-count-note portrait-item-count">
                <span>สินค้า</span><span class="item-count-blank"></span><span>ชิ้น</span>
              </div>
              <div class="receiver-body">
                <div class="receiver-name">{{ getRecipientDisplayName(customer) }}</div>
                <div class="receiver-address">
                  {{ getCustomerCleanAddress(customer) || '⚠️ ยังไม่มีที่อยู่จัดส่ง (กรุณานำเข้าจาก Note หรือพิมพ์เพิ่ม)' }}
                </div>
                <div class="receiver-zipcode" v-if="getCustomerZip(customer)">
                  <span class="zip-num">{{ getCustomerZip(customer) }}</span>
                </div>
                <div class="receiver-phone">
                  โทร {{ getCustomerPhone(customer) || '-' }}
                </div>
              </div>
            </div>

            <!-- Portrait Bottom Left Meta (Plain Text) -->
            <div class="portrait-meta-bottom">
              <div class="ls-meta-text system-name" :title="`ชื่อลูกค้าในระบบ: ${customer.name}`">
                <span>{{ getSystemNameDisplay(customer) }}</span>
                <span
                  class="ls-contact-tag"
                  @click.stop="toggleContactChannel(customer)"
                  title="คลิกเพื่อสลับช่องทางติดต่อ (Line / LineOA / โทร)"
                >
                  ({{ getContactChannelShort(customer) }})
                </span>
              </div>
              <div
                class="ls-meta-text payment-text"
                @click.stop="togglePaymentType(customer)"
                title="คลิกเพื่อสลับ โอน / COD"
              >
                {{ getPaymentTypeDisplay(customer) }}
              </div>
              <div
                v-if="isCustomerSpecialAreaActive(customer)"
                class="ls-special-area-tag"
                @click.stop="promptEditSpecialShippingFee(customer)"
                :title="`${getCustomerSpecialAreaTooltip(customer)} (คลิกเพื่อระบุค่าจัดส่งพื้นที่พิเศษของคนนี้)`"
              >
                {{ getCustomerSpecialAreaLabel(customer) }}
              </div>
            </div>
          </div>

          <!-- Bottom Thank You Message -->
          <div class="label-thankyou-footer">
            {{ sender.thankYouText || '🙏 ขอบคุณที่อุดหนุนนะคะ ❤️' }}
          </div>
        </div>
      </div>
    </div>

    <!-- 📍 Multiple Address Manager Modal -->
    <CustomerAddressModal
      v-if="currentCustomerForModal"
      :customer="currentCustomerForModal"
      :addressBook="addressBook"
      @close="selectedCustomerForAddress = null"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from "vue";
import { ref as dbRef, update, runTransaction } from "firebase/database";
import { db } from "../composables/useFirebase";
import { normalizeName, cleanShippingLabelAddress } from "../utils/addressParser";
import { labelKey, confirmPrinted } from "../utils/labelPrint";
import { escapeHtml } from "../utils/dbUtils";
import {
  DEFAULT_SPECIAL_AREA_LABEL,
  SPECIAL_SHIPPING_FEE_PRESETS,
  createFlashSpecialAreaIndex,
  extractSpecialAreaLabelFeeBaht,
  formatFlashDatasetDate,
  formatSpecialAreaLabel,
  getFlashSpecialAreaFeeInfo,
  matchFlashSpecialArea,
  parseSpecialShippingFee,
  resolveCustomerSpecialShippingFee,
} from "../utils/flashSpecialAreas";
import {
  getInitialFlashSpecialAreaDataset,
  saveCustomerSpecialShippingFee,
  syncFlashSpecialAreas,
} from "../utils/flashSpecialAreasSync";
import { promptCustomerSpecialShippingFee } from "../utils/specialShippingFeePrompt";
import CustomerAddressModal from "./CustomerAddressModal.vue";
import Swal from "sweetalert2";

let printTimeout = null;

const props = defineProps({
  customers: {
    type: Array,
    default: () => [],
  },
  addressBook: {
    type: Object,
    default: () => ({}),
  },
  initialSelectedId: {
    type: String,
    default: null,
  },
});

defineEmits(["close"]);

const filterType = ref("unprinted"); // 'unprinted' | 'today' | 'pack-tonight' | 'all-requested'
const orientation = ref("landscape"); // 'landscape' (แนวนอน 130x76mm) | 'portrait' (แนวตั้ง 76x130mm)
const paperSize = ref("thermal-76x130"); // Default 76x130mm
const labelFontScale = ref(localStorage.getItem("manowzab_label_font_scale") || "preview"); // 'preview' | 'compact' | 'large'
const showSenderConfig = ref(false);
const selectedIds = ref([]);
const searchQuery = ref("");
const selectedCustomerForAddress = ref(null);

// 🏝️ Flash Express Special Areas (Auto-updated from official flashexpress.co.th)
const flashAreaDataset = ref(getInitialFlashSpecialAreaDataset());
const isSyncingFlashAreas = ref(false);
const includeTourismAreas = ref(localStorage.getItem("manowzab_flash_include_tourism") !== "false");
const specialAreaLabelText = ref(
  localStorage.getItem("manowzab_special_area_label") || DEFAULT_SPECIAL_AREA_LABEL
);
const specialAreaOverrides = ref({});

const flashAreaIndex = computed(() => createFlashSpecialAreaIndex(flashAreaDataset.value));
const activeSpecialAreaCount = computed(() => {
  const c = flashAreaIndex.value.counts;
  return includeTourismAreas.value ? c.total : c.upcountry;
});
const effectiveSpecialAreaLabel = computed(() => {
  const trimmed = String(specialAreaLabelText.value || "").trim();
  return trimmed || DEFAULT_SPECIAL_AREA_LABEL;
});
const flashAreaSyncTooltip = computed(() => {
  const ds = flashAreaDataset.value;
  const c = flashAreaIndex.value.counts;
  const dateText = formatFlashDatasetDate(ds);
  const diffNote =
    ds?.lastDiff && (ds.lastDiff.addedCount > 0 || ds.lastDiff.removedCount > 0)
      ? ` • ล่าสุดเปลี่ยน +${ds.lastDiff.addedCount}/-${ds.lastDiff.removedCount}`
      : "";
  return `ข้อมูลทางการ Flash Express: พื้นที่ห่างไกล ${c.upcountry} ตำบล (${c.upcountryZips} รหัส) + ท่องเที่ยวพิเศษ ${c.tourism} ตำบล (${c.tourismZips} รหัส) • ตรวจล่าสุด ${dateText}${diffNote} — อัปเดตอัตโนมัติทุก 24 ชม. (คลิกเพื่อตรวจตอนนี้)`;
});

watch(specialAreaLabelText, (val) => {
  localStorage.setItem("manowzab_special_area_label", String(val || "").trim());
});

function saveIncludeTourismPref() {
  localStorage.setItem("manowzab_flash_include_tourism", includeTourismAreas.value ? "true" : "false");
}

async function runFlashAreasSync({ force = false } = {}) {
  if (isSyncingFlashAreas.value) return;
  isSyncingFlashAreas.value = true;
  try {
    const res = await syncFlashSpecialAreas({ force });
    if (isLabelModalUnmounted) return;
    if (res?.dataset) {
      flashAreaDataset.value = res.dataset;
    }
    if (res?.changed && res?.diff) {
      Swal.fire({
        icon: "info",
        title: `อัปเดตพื้นที่พิเศษ Flash Express (+${res.diff.addedCount} เพิ่ม, -${res.diff.removedCount} ลบ)`,
        toast: true,
        position: "top-end",
        timer: 3500,
        showConfirmButton: false,
      });
    } else if (force) {
      if (res?.status === "fallback") {
        Swal.fire({
          icon: "warning",
          title: "เชื่อมต่อ Flash Express ไม่ได้ชั่วคราว — ใช้ข้อมูลสำรองล่าสุดอยู่",
          toast: true,
          position: "top-end",
          timer: 2800,
          showConfirmButton: false,
        });
      } else {
        const count = includeTourismAreas.value
          ? flashAreaIndex.value.counts.total
          : flashAreaIndex.value.counts.upcountry;
        Swal.fire({
          icon: "success",
          title: `พื้นที่พิเศษ Flash Express เป็นปัจจุบันแล้ว (${count} ตำบล)`,
          toast: true,
          position: "top-end",
          timer: 2200,
          showConfirmButton: false,
        });
      }
    }
  } catch (err) {
    console.warn("[ShippingLabelModal] Flash special areas sync warning:", err);
  } finally {
    if (!isLabelModalUnmounted) {
      isSyncingFlashAreas.value = false;
    }
  }
}

function handleRefreshFlashAreas() {
  runFlashAreasSync({ force: true });
}

function saveFontScale() {
  localStorage.setItem("manowzab_label_font_scale", labelFontScale.value);
}

const currentCustomerForModal = computed(() => {
  if (!selectedCustomerForAddress.value) return null;
  return props.customers.find((c) => c.id === selectedCustomerForAddress.value.id) || selectedCustomerForAddress.value;
});

// Sender State with LocalStorage memory (Defaults from user screenshot)
const sender = ref({
  name: localStorage.getItem("manowzab_sender_name") || "มะนาวแซ่บ",
  phone: localStorage.getItem("manowzab_sender_phone") || "095-155-5706",
  address: localStorage.getItem("manowzab_sender_address") || "191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000",
  thankYouText: localStorage.getItem("manowzab_sender_thankyou") || "🙏 ขอบคุณที่อุดหนุนนะคะ ❤️",
});

watch(
  sender,
  (val) => {
    localStorage.setItem("manowzab_sender_name", val.name || "");
    localStorage.setItem("manowzab_sender_phone", val.phone || "");
    localStorage.setItem("manowzab_sender_address", val.address || "");
    localStorage.setItem("manowzab_sender_thankyou", val.thankYouText || "");
  },
  { deep: true }
);

// Helper for countdown
function getDiffDays(deliveryDate) {
  if (!deliveryDate) return Infinity;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(deliveryDate);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target - today) / (1000 * 60 * 60 * 24));
}

const allAvailableCustomers = computed(() => {
  const filtered = props.customers.filter((c) => {
    // If opening for a specific customer directly via individual print button, allow that customer
    if (props.initialSelectedId && c.id === props.initialSelectedId) return true;
    // Otherwise, strictly include only active customers who have requested delivery (มีวันจัดส่ง / พร้อมส่ง)
    return (
      c &&
      c.status !== "done" &&
      c.deliveryDate &&
      typeof c.deliveryDate === "string" &&
      c.deliveryDate.trim() !== ""
    );
  });

  // Sort by delivery date / countdown days ascending (matching ShippingManager table order)
  return [...filtered].sort((a, b) => {
    const daysA = getDiffDays(a.deliveryDate);
    const daysB = getDiffDays(b.deliveryDate);
    if (daysA !== daysB) return daysA - daysB;
    return (a.deliveryDate || "").localeCompare(b.deliveryDate || "");
  });
});

const unprintedCount = computed(() => {
  return allAvailableCustomers.value.filter((c) => !c.labelPrinted).length;
});

const todayCount = computed(() => {
  return allAvailableCustomers.value.filter((c) => getDiffDays(c.deliveryDate) === 0).length;
});

const packTonightCount = computed(() => {
  return allAvailableCustomers.value.filter((c) => getDiffDays(c.deliveryDate) === 1).length;
});

const allRequestedCount = computed(() => {
  return allAvailableCustomers.value.length;
});

const currentPool = computed(() => {
  let list = allAvailableCustomers.value;
  if (filterType.value === "unprinted") {
    list = allAvailableCustomers.value.filter((c) => !c.labelPrinted);
  } else if (filterType.value === "today") {
    list = allAvailableCustomers.value.filter((c) => getDiffDays(c.deliveryDate) === 0);
  } else if (filterType.value === "pack-tonight") {
    list = allAvailableCustomers.value.filter((c) => getDiffDays(c.deliveryDate) === 1);
  }

  // If props.initialSelectedId is provided, always ensure the target customer is in list and prioritized at the top
  if (props.initialSelectedId) {
    const target = allAvailableCustomers.value.find((c) => c.id === props.initialSelectedId);
    if (target && !list.some((c) => c.id === props.initialSelectedId)) {
      list = [target, ...list];
    }
  }

  if (searchQuery.value.trim()) {
    const q = searchQuery.value.trim().toLowerCase();
    list = list.filter((c) => {
      const name = (c.name || "").toLowerCase();
      const rec = (c.recipientName || "").toLowerCase();
      const addr = (getCustomerAddress(c) || "").toLowerCase();
      return name.includes(q) || rec.includes(q) || addr.includes(q);
    });
  }

  return list;
});

const printableCustomers = computed(() => {
  return currentPool.value.filter((c) => selectedIds.value.includes(c.id));
});

const hasAddressCount = computed(() => {
  return printableCustomers.value.filter((c) => !!getCustomerAddress(c)).length;
});

const missingAddressCount = computed(() => {
  return printableCustomers.value.length - hasAddressCount.value;
});

const specialAreaByCustomerId = computed(() => {
  const map = Object.create(null);
  const idx = flashAreaIndex.value;
  const includeTourism = includeTourismAreas.value;
  for (const c of allAvailableCustomers.value) {
    if (!c?.id) continue;
    const data = getCustomerAddressData(c);
    map[c.id] = matchFlashSpecialArea(
      idx,
      {
        address: data.address || "",
        postalCode: data.postalCode || "",
      },
      { includeTourism }
    );
  }
  return map;
});

function getCustomerSpecialAreaInfo(customer) {
  if (!customer?.id) {
    return { isSpecial: false, needsReview: false, reason: "", category: null, categoryLabel: "" };
  }
  return (
    specialAreaByCustomerId.value[customer.id] || {
      isSpecial: false,
      needsReview: false,
      reason: "",
      category: null,
      categoryLabel: "",
    }
  );
}

function getSpecialAreaOverrideKey(customer) {
  if (!customer?.id) return "";
  const data = getCustomerAddressData(customer);
  return `${customer.id}::${(data.postalCode || "").trim()}::${(data.address || "").trim()}`;
}

function getCustomerSpecialAreaOverride(customer) {
  const key = getSpecialAreaOverrideKey(customer);
  return key ? specialAreaOverrides.value[key] : undefined;
}

function hasCustomerSpecialAreaOverride(customer) {
  return getCustomerSpecialAreaOverride(customer) !== undefined;
}

function isCustomerSpecialAreaActive(customer) {
  if (!customer?.id) return false;
  const override = getCustomerSpecialAreaOverride(customer);
  if (override !== undefined) return Boolean(override);
  return Boolean(getCustomerSpecialAreaInfo(customer).isSpecial);
}

function getCustomerCustomSpecialFee(customer) {
  return resolveCustomerSpecialShippingFee(customer, props.addressBook);
}

function getCustomerEffectiveSpecialFee(customer) {
  return (
    getCustomerCustomSpecialFee(customer) ??
    extractSpecialAreaLabelFeeBaht(effectiveSpecialAreaLabel.value)
  );
}

function getCustomerSpecialAreaLabel(customer) {
  return formatSpecialAreaLabel({
    template: effectiveSpecialAreaLabel.value,
    feeBaht: getCustomerCustomSpecialFee(customer),
  });
}

function getCustomerSpecialAreaZoneHint(customer) {
  const info = getCustomerSpecialAreaInfo(customer);
  if (getCustomerSpecialAreaOverride(customer) === true && !info.isSpecial) {
    return "เปิดป้ายพื้นที่พิเศษด้วยตนเอง";
  }
  const feeInfo = getFlashSpecialAreaFeeInfo(info, {
    labelText: effectiveSpecialAreaLabel.value,
    labelFeeBaht: getCustomerCustomSpecialFee(customer) ?? undefined,
  });
  if (feeInfo?.surchargeText) {
    return `${feeInfo.zoneTypeLabel} (Flash ${feeInfo.surchargeText})`;
  }
  return info.categoryLabel || "พื้นที่พิเศษ";
}

function getCustomerSpecialAreaTooltip(customer) {
  const info = getCustomerSpecialAreaInfo(customer);
  const customFee = getCustomerCustomSpecialFee(customer);
  const feeTag =
    customFee !== null
      ? ` • กำหนดค่าส่งเฉพาะคนนี้ ${customFee} บาท`
      : ` • ค่าส่งเริ่มต้น ${getCustomerEffectiveSpecialFee(customer)} บาท`;
  if (getCustomerSpecialAreaOverride(customer) === true && !info.isSpecial) {
    return `เปิดป้าย ${getCustomerSpecialAreaLabel(customer)} ด้วยตนเอง${feeTag}`;
  }
  return `${info.reason || getCustomerSpecialAreaLabel(customer)}${feeTag}`;
}

async function saveSpecialShippingFeeForCustomer(customer, rawValue) {
  if (!customer?.id) return;
  const isReset = rawValue === null || rawValue === "";
  const parsed = isReset ? null : parseSpecialShippingFee(rawValue);
  if (!isReset && parsed === null) {
    Swal.fire({
      icon: "warning",
      title: "กรุณากรอกค่าจัดส่ง 1 - 9,999 บาท",
      toast: true,
      position: "top-end",
      timer: 2000,
      showConfirmButton: false,
    });
    return;
  }

  const res = await saveCustomerSpecialShippingFee(customer, parsed, props.addressBook);
  if (!res.ok) {
    Swal.fire({
      icon: "error",
      title: "บันทึกค่าจัดส่งพื้นที่พิเศษไม่สำเร็จ",
      toast: true,
      position: "top-end",
      timer: 2200,
      showConfirmButton: false,
    });
    return;
  }

  const defaultFee = extractSpecialAreaLabelFeeBaht(effectiveSpecialAreaLabel.value);
  Swal.fire({
    icon: "success",
    title:
      res.fee !== null
        ? `ตั้งค่าส่ง "${customer.name}" เป็น ${res.fee}฿ แล้ว`
        : `รีเซ็ตค่าส่ง "${customer.name}" เป็นค่าเริ่มต้น (${defaultFee}฿) แล้ว`,
    toast: true,
    position: "top-end",
    timer: 1800,
    showConfirmButton: false,
  });
}

function onInlineSpecialFeeChange(customer, event) {
  const raw = String(event?.target?.value ?? "").trim();
  if (!raw) {
    saveSpecialShippingFeeForCustomer(customer, null);
    return;
  }
  const parsed = parseSpecialShippingFee(raw);
  if (parsed === null) {
    if (event?.target) {
      event.target.value = String(getCustomerEffectiveSpecialFee(customer));
    }
    Swal.fire({
      icon: "warning",
      title: "กรุณากรอกค่าจัดส่งเป็นตัวเลข 1 - 9,999 บาท",
      toast: true,
      position: "top-end",
      timer: 2000,
      showConfirmButton: false,
    });
    return;
  }
  if (parsed === getCustomerCustomSpecialFee(customer)) return;
  saveSpecialShippingFeeForCustomer(customer, parsed);
}

async function promptEditSpecialShippingFee(customer) {
  if (!customer?.id) return;
  await promptCustomerSpecialShippingFee({
    customer,
    addressBook: props.addressBook,
    specialInfo: getCustomerSpecialAreaInfo(customer),
    templateLabel: effectiveSpecialAreaLabel.value,
  });
}

function toggleCustomerSpecialAreaOverride(customer) {
  const key = getSpecialAreaOverrideKey(customer);
  if (!key) return;
  const nextActive = !isCustomerSpecialAreaActive(customer);
  const autoActive = Boolean(getCustomerSpecialAreaInfo(customer).isSpecial);
  const nextMap = { ...specialAreaOverrides.value };
  if (nextActive === autoActive) {
    delete nextMap[key];
  } else {
    nextMap[key] = nextActive;
  }
  specialAreaOverrides.value = nextMap;
}

const specialAreaPrintableCount = computed(() => {
  return printableCustomers.value.filter((c) => isCustomerSpecialAreaActive(c)).length;
});

const needsReviewPrintableCount = computed(() => {
  return printableCustomers.value.filter(
    (c) => getCustomerSpecialAreaInfo(c).needsReview && !hasCustomerSpecialAreaOverride(c)
  ).length;
});

const isAllSelected = computed(() => {
  return currentPool.value.length > 0 && selectedIds.value.length === currentPool.value.length;
});

watch(
  () => props.initialSelectedId,
  (newId) => {
    if (newId) {
      filterType.value = "all-requested";
      selectedIds.value = [newId];
      searchQuery.value = "";
    } else {
      filterType.value = "all-requested";
      selectedIds.value = currentPool.value.map((c) => c.id);
    }
  },
  { immediate: true }
);

onMounted(() => {
  if (props.initialSelectedId) {
    filterType.value = "all-requested";
    selectedIds.value = [props.initialSelectedId];
    searchQuery.value = "";
  } else if (todayCount.value > 0) {
    setFilter("today");
  } else if (packTonightCount.value > 0) {
    setFilter("pack-tonight");
  } else {
    setFilter("all-requested");
  }
  // Silent background check against Firebase cache & official Flash Express API (every 24h)
  runFlashAreasSync({ force: false });
});

function setFilter(type) {
  filterType.value = type;
  selectedIds.value = currentPool.value.map((c) => c.id);
}

function toggleSelectAll(checked) {
  if (checked) {
    selectedIds.value = currentPool.value.map((c) => c.id);
  } else {
    selectedIds.value = [];
  }
}

function toggleCustomerSelection(id) {
  const idx = selectedIds.value.indexOf(id);
  if (idx > -1) {
    selectedIds.value.splice(idx, 1);
  } else {
    selectedIds.value.push(id);
  }
}

async function toggleCustomerPrinted(c) {
  const newStatus = !c.labelPrinted;
  try {
    await update(dbRef(db, `delivery_customers/${c.id}`), {
      labelPrinted: newStatus,
      labelPrintedAt: newStatus ? Date.now() : null,
    });
    Swal.fire({
      icon: "success",
      title: newStatus ? `ทำเครื่องหมาย "${c.name}" พิมพ์แล้ว` : `ยกเลิกสถานะพิมพ์แล้วของ "${c.name}"`,
      toast: true,
      position: "top-end",
      timer: 1500,
      showConfirmButton: false,
    });
  } catch (err) {
    console.error("Error updating printed status:", err);
  }
}

// Multi-address helpers
function getCustomerSavedAddresses(customer) {
  if (!customer) return [];
  const norm = customer.ambiguousName ? '' : normalizeName(customer.name).replace(/[.#$[\]/]/g, "_");
  const inCust = customer.addresses;
  const inBook = props.addressBook && props.addressBook[norm]?.addresses;
  const rawList = inCust || inBook;
  let list = [];
  if (Array.isArray(rawList)) {
    list = rawList.filter(Boolean);
  } else if (rawList && typeof rawList === "object") {
    list = Object.values(rawList).filter(Boolean);
  }
  if (list.length > 0) return list;
  if (customer.address && customer.address.trim()) {
    const info = getCustomerAddressData(customer);
    return info && info.address ? [info] : [];
  }
  return [];
}

function getCustomerAddressCount(customer) {
  return getCustomerSavedAddresses(customer).length;
}

function getActiveAddressLabel(customer) {
  if (!customer) return "";
  const list = getCustomerSavedAddresses(customer);
  if (!list || list.length === 0) return "";

  if (customer.selectedAddressId) {
    const matched = list.find((a) => a.id === customer.selectedAddressId);
    if (matched) return matched.label || (matched.recipientName ? `${matched.recipientName}` : "");
  }

  if (customer.address && customer.address.trim()) {
    const trimmed = customer.address.trim();
    const matched = list.find((a) => a.address && a.address.trim() === trimmed);
    if (matched) return matched.label || (matched.recipientName ? `${matched.recipientName}` : "");
  }

  return list[0]?.label || "";
}

function getCustomerAddressData(customer) {
  if (customer.address) {
    return {
      recipientName: customer.recipientName || "",
      phone: customer.phone || "",
      address: customer.address || "",
      postalCode: customer.postalCode || "",
    };
  }

  // Lookup in Address Book
  const norm = customer.ambiguousName ? '' : normalizeName(customer.name).replace(/[.#$[\]/]/g, "_");
  if (props.addressBook && props.addressBook[norm]) {
    return props.addressBook[norm];
  }

  return { recipientName: "", phone: "", address: "", postalCode: "" };
}

function getRecipientDisplayName(customer) {
  if (customer.recipientName && customer.recipientName.trim()) {
    return customer.recipientName.trim();
  }
  const data = getCustomerAddressData(customer);
  if (data && data.recipientName && data.recipientName.trim()) {
    return data.recipientName.trim();
  }
  return customer.name;
}

function getCustomerPhone(customer) {
  return getCustomerAddressData(customer).phone;
}

function getCustomerAddress(customer) {
  return getCustomerAddressData(customer).address;
}

function getCustomerZip(customer) {
  const data = getCustomerAddressData(customer);
  if (data.postalCode) return data.postalCode;
  const match = (data.address || "").match(/\b[1-9]\d{4}\b(?!\/|\d)/);
  return match ? match[0] : "";
}

function getCustomerCleanAddress(customer) {
  return cleanShippingLabelAddress({
    rawAddress: getCustomerAddress(customer) || "",
    recipientName: getRecipientDisplayName(customer),
    phone: getCustomerPhone(customer),
    postalCode: getCustomerZip(customer),
  });
}

// 👤 System Name Display Helper (จำกัดความยาวไม่ให้ยาวเกินไปบนใบปะหน้า)
function getSystemNameDisplay(customer, maxLen = 15) {
  const name = (customer?.name || "-").trim();
  if (name.length <= maxLen) return name;
  return name.slice(0, maxLen).trim() + "…";
}

// 💳 Payment Type Helpers (โอน / COD / ยังไม่ระบุ)
function getCustomerPaymentType(customer) {
  if (!customer) return "";
  if (customer.paymentType) {
    const pt = String(customer.paymentType).trim().toLowerCase();
    if (pt === "cod" || pt === "ปลายทาง" || pt === "เก็บเงินปลายทาง" || pt === "เก็บปลายทาง") {
      return "cod";
    }
    if (pt === "transfer" || pt === "โอน" || pt === "โอนเงิน") {
      return "transfer";
    }
  }

  // 1. Fallback: check central address_book
  const norm = customer.ambiguousName ? '' : normalizeName(customer.name).replace(/[.#$[\]/]/g, "_");
  const bookEntry = props.addressBook && norm ? props.addressBook[norm] : null;
  if (bookEntry && bookEntry.paymentType) {
    const pt = String(bookEntry.paymentType).trim().toLowerCase();
    if (pt === "cod" || pt === "ปลายทาง" || pt === "เก็บเงินปลายทาง" || pt === "เก็บปลายทาง") {
      return "cod";
    }
    if (pt === "transfer" || pt === "โอน" || pt === "โอนเงิน") {
      return "transfer";
    }
  }

  // 2. Fallback: check active or saved address's paymentType
  const savedAddrs = getCustomerSavedAddresses(customer);
  const activeAddr = customer.selectedAddressId
    ? savedAddrs.find((a) => a.id === customer.selectedAddressId)
    : savedAddrs[0];
  if (activeAddr && activeAddr.paymentType) {
    const pt = String(activeAddr.paymentType).trim().toLowerCase();
    if (pt === "cod" || pt === "ปลายทาง" || pt === "เก็บเงินปลายทาง" || pt === "เก็บปลายทาง") {
      return "cod";
    }
    if (pt === "transfer" || pt === "โอน" || pt === "โอนเงิน") {
      return "transfer";
    }
  }

  // 3. Smart Heuristic: check note or address for COD keywords
  const note = (customer.note || "").toLowerCase();
  const addr = (customer.address || "").toLowerCase();
  if (
    note.includes("cod") ||
    note.includes("ปลายทาง") ||
    note.includes("เก็บเงิน") ||
    addr.includes("cod") ||
    addr.includes("ปลายทาง")
  ) {
    return "cod";
  }

  return "";
}

function isCodCustomer(customer) {
  return getCustomerPaymentType(customer) === "cod";
}

function getPaymentTypeDisplay(customer) {
  const type = getCustomerPaymentType(customer);
  if (type === "cod") {
    const match = (customer?.note || "").match(/(?:cod|ปลายทาง)\s*[:=]?\s*(\d+)/i);
    if (match && match[1]) {
      return `COD (${match[1]}฿)`;
    }
    return "COD";
  }
  if (type === "transfer") {
    return "โอน";
  }
  return "ยังไม่ระบุ";
}

async function togglePaymentType(customer) {
  if (!customer) return;
  const current = getCustomerPaymentType(customer);
  const nextType = current === "cod" ? "transfer" : (current === "transfer" ? "cod" : "transfer");

  // Optimistic update
  customer.paymentType = nextType;

  const timestamp = Date.now();
  const normKey = customer.ambiguousName ? '' : normalizeName(customer.name).replace(/[.#$[\]/]/g, "_");

  const multiPathUpdates = {
    [`delivery_customers/${customer.id}/paymentType`]: nextType,
    [`delivery_customers/${customer.id}/updatedAt`]: timestamp,
    [`delivery_customers/${customer.id}/labelPrinted`]: false,
    [`delivery_customers/${customer.id}/labelPrintedAt`]: null,
  };

  if (normKey) {
    multiPathUpdates[`address_book/${normKey}/paymentType`] = nextType;
    multiPathUpdates[`address_book/${normKey}/name`] = customer.name.trim();
    multiPathUpdates[`address_book/${normKey}/updatedAt`] = timestamp;
    if (props.addressBook && props.addressBook[normKey]) {
      props.addressBook[normKey].paymentType = nextType;
    }
  }

  // Also update in customer's active address if available
  const savedAddrs = getCustomerSavedAddresses(customer);
  if (savedAddrs.length > 0) {
    const updatedAddrs = savedAddrs.map((a) => ({
      ...a,
      paymentType: (customer.selectedAddressId && a.id === customer.selectedAddressId) || savedAddrs.length === 1
        ? nextType
        : (a.paymentType || nextType),
    }));
    multiPathUpdates[`delivery_customers/${customer.id}/addresses`] = updatedAddrs;
    if (normKey) {
      multiPathUpdates[`address_book/${normKey}/addresses`] = updatedAddrs;
    }
  }

  try {
    await update(dbRef(db), multiPathUpdates);
    Swal.fire({
      icon: "success",
      title: `บันทึกรูปแบบ "${customer.name}" เป็น "${nextType === 'cod' ? 'COD' : 'โอน'}" ไว้ในประวัติลูกค้าแล้ว`,
      toast: true,
      position: "top-end",
      timer: 1500,
      showConfirmButton: false,
    });
  } catch (err) {
    console.error("Error toggling paymentType:", err);
  }
}

// 💬 Contact Channel Helpers (Line / LineOA / โทรศัพท์)
function getCustomerContactChannel(customer) {
  if (!customer) return "";
  if (customer.contactChannel) {
    const cc = String(customer.contactChannel).trim().toLowerCase();
    if (cc === "lineoa" || cc === "line_oa" || cc === "line-oa") return "lineoa";
    if (cc === "phone" || cc === "tel" || cc === "โทร" || cc === "โทรศัพท์") return "phone";
    if (cc === "line") return "line";
  }

  // 1. Fallback: check central address_book
  const norm = customer.ambiguousName ? '' : normalizeName(customer.name).replace(/[.#$[\]/]/g, "_");
  const bookEntry = props.addressBook && norm ? props.addressBook[norm] : null;
  if (bookEntry && bookEntry.contactChannel) {
    const cc = String(bookEntry.contactChannel).trim().toLowerCase();
    if (cc === "lineoa" || cc === "line_oa" || cc === "line-oa") return "lineoa";
    if (cc === "phone" || cc === "tel" || cc === "โทร" || cc === "โทรศัพท์") return "phone";
    if (cc === "line") return "line";
  }

  // 2. Fallback: check active or saved address
  const savedAddrs = getCustomerSavedAddresses(customer);
  const activeAddr = customer.selectedAddressId
    ? savedAddrs.find((a) => a.id === customer.selectedAddressId)
    : savedAddrs[0];
  if (activeAddr && activeAddr.contactChannel) {
    const cc = String(activeAddr.contactChannel).trim().toLowerCase();
    if (cc === "lineoa" || cc === "line_oa" || cc === "line-oa") return "lineoa";
    if (cc === "phone" || cc === "tel" || cc === "โทร" || cc === "โทรศัพท์") return "phone";
    if (cc === "line") return "line";
  }

  return "";
}

function getContactChannelShort(customer) {
  const ch = getCustomerContactChannel(customer);
  if (ch === "lineoa") return "LineOA";
  if (ch === "phone") return "โทร";
  if (ch === "line") return "Line";
  return "-";
}

function getContactChannelDisplay(customer) {
  const ch = getCustomerContactChannel(customer);
  if (ch === "lineoa") return "LineOA";
  if (ch === "phone") return "โทร";
  if (ch === "line") return "Line";
  return "-";
}

async function toggleContactChannel(customer) {
  if (!customer) return;
  const current = getCustomerContactChannel(customer);
  const next = current === "line" ? "lineoa" : (current === "lineoa" ? "phone" : "line");

  // Optimistic update
  customer.contactChannel = next;

  const timestamp = Date.now();
  const normKey = customer.ambiguousName ? '' : normalizeName(customer.name).replace(/[.#$[\]/]/g, "_");

  const multiPathUpdates = {
    [`delivery_customers/${customer.id}/contactChannel`]: next,
    [`delivery_customers/${customer.id}/updatedAt`]: timestamp,
    [`delivery_customers/${customer.id}/labelPrinted`]: false,
    [`delivery_customers/${customer.id}/labelPrintedAt`]: null,
  };

  if (normKey) {
    multiPathUpdates[`address_book/${normKey}/contactChannel`] = next;
    multiPathUpdates[`address_book/${normKey}/name`] = customer.name.trim();
    multiPathUpdates[`address_book/${normKey}/updatedAt`] = timestamp;
    if (props.addressBook && props.addressBook[normKey]) {
      props.addressBook[normKey].contactChannel = next;
    }
  }

  // Also update active/saved addresses
  const savedAddrs = getCustomerSavedAddresses(customer);
  if (savedAddrs.length > 0) {
    const updatedAddrs = savedAddrs.map((a) => ({
      ...a,
      contactChannel: (customer.selectedAddressId && a.id === customer.selectedAddressId) || savedAddrs.length === 1
        ? next
        : (a.contactChannel || next),
    }));
    multiPathUpdates[`delivery_customers/${customer.id}/addresses`] = updatedAddrs;
    if (normKey) {
      multiPathUpdates[`address_book/${normKey}/addresses`] = updatedAddrs;
    }
  }

  try {
    await update(dbRef(db), multiPathUpdates);
    const nextLabel = next === "lineoa" ? "LineOA" : (next === "phone" ? "โทรศัพท์" : "Line");
    Swal.fire({
      icon: "success",
      title: `บันทึกช่องทางติดต่อ "${customer.name}" เป็น "${nextLabel}" เรียบร้อย`,
      toast: true,
      position: "top-end",
      timer: 1500,
      showConfirmButton: false,
    });
  } catch (err) {
    console.error("Error toggling contactChannel:", err);
  }
}

function handlePrint() {
  if (printableCustomers.value.length === 0) return;

  // Remove any previous print iframe
  const oldIframe = document.getElementById("manowzab-label-print-frame");
  if (oldIframe) {
    oldIframe.remove();
  }

  const isLandscape = orientation.value === "landscape";
  let baseW = 76;
  let baseH = 130;
  if (paperSize.value === "thermal-100x150") {
    baseW = 100;
    baseH = 150;
  } else if (paperSize.value === "thermal-80x100") {
    baseW = 80;
    baseH = 100;
  }
  const pageWidth = isLandscape ? `${baseH}mm` : `${baseW}mm`;
  const pageHeight = isLandscape ? `${baseW}mm` : `${baseH}mm`;

  // Give iframe real off-screen dimensions so browser lays out and downloads @font-face before print()
  const iframe = document.createElement("iframe");
  iframe.id = "manowzab-label-print-frame";
  iframe.style.position = "fixed";
  iframe.style.left = "-9999px";
  iframe.style.top = "0";
  iframe.style.width = pageWidth;
  iframe.style.height = pageHeight;
  iframe.style.border = "0";
  iframe.style.visibility = "hidden";
  iframe.style.pointerEvents = "none";
  iframe.style.zIndex = "-9999";
  document.body.appendChild(iframe);

  const senderName = escapeHtml(sender.value.name || "มะนาวแซ่บ");
  const senderPhone = escapeHtml(sender.value.phone || "095-155-5706");
  const senderAddress = escapeHtml(
    sender.value.address || "191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000"
  ).replace(/\n/g, "<br>");
  const thankYou = escapeHtml(sender.value.thankYouText || "🙏 ขอบคุณที่อุดหนุนนะคะ ❤️");

  const fontMultiplier = labelFontScale.value === "compact" ? 0.9 : labelFontScale.value === "large" ? 1.2 : 1.0;
  const fSize = (basePt) => `${(basePt * fontMultiplier).toFixed(1)}pt`;

  const printedSnapshot = JSON.parse(JSON.stringify(printableCustomers.value));
  const renderedKey = c => JSON.stringify([labelKey(c), getCustomerAddressData(c).address,
    getCustomerPhone(c), getRecipientDisplayName(c), getCustomerZip(c), getPaymentTypeDisplay(c),
    getContactChannelShort(c), isCustomerSpecialAreaActive(c), getCustomerSpecialAreaLabel(c)]);
  const printKeys = printedSnapshot.map(renderedKey);
  const cardsHtml = printedSnapshot
    .map((customer) => {
      const rawRecipient = getRecipientDisplayName(customer);
      const rawAddress = getCustomerCleanAddress(customer) || "⚠️ ยังไม่มีที่อยู่จัดส่ง";
      const recipient = escapeHtml(rawRecipient);
      const address = escapeHtml(rawAddress);
      const zip = escapeHtml(getCustomerZip(customer));
      const phone = escapeHtml(getCustomerPhone(customer) || "-");
      const paymentDisplay = escapeHtml(getPaymentTypeDisplay(customer));
      const systemName = escapeHtml(getSystemNameDisplay(customer));
      const contactChannelDisplay = escapeHtml(getContactChannelShort(customer));
      const isSpecialArea = isCustomerSpecialAreaActive(customer);
      const specialAreaBadgeHtml = isSpecialArea
        ? `<div class="meta-special-area">${escapeHtml(getCustomerSpecialAreaLabel(customer))}</div>`
        : "";
      const nameSizeClass = rawRecipient.length > 26 ? "name-long" : "";
      const addrSizeClass =
        rawAddress.length > 130 ? "addr-xlong" : rawAddress.length > 85 ? "addr-long" : "";

      if (isLandscape) {
        return `
          <div class="print-page">
            <div class="print-card landscape">
              <div class="card-grid">
                <!-- Left: Sender + Bottom-Left System Info -->
                <div class="ls-sender">
                  <div class="sender-top-info">
                    <div class="sender-name">${senderName}</div>
                    <div class="sender-addr">${senderAddress}</div>
                    <div class="sender-phone">โทร. ${senderPhone}</div>
                  </div>

                  <!-- 📌 Bottom-Left Meta on Printed Label (Plain Text) -->
                  <div class="ls-meta-bottom">
                    <div class="meta-system-name">${systemName} (${contactChannelDisplay})</div>
                    <div class="meta-payment-row">${paymentDisplay}</div>
                    ${specialAreaBadgeHtml}
                  </div>
                </div>

                <!-- Right: Top-Right Item Count Note + Receiver -->
                <div class="ls-receiver">
                  <div class="item-count-note"><span>สินค้า</span><span class="item-count-blank"></span><span>ชิ้น</span></div>
                  <div class="receiver-info-wrap">
                    <div class="receiver-name ${nameSizeClass}">${recipient}</div>
                    <div class="receiver-addr ${addrSizeClass}">${address}</div>
                    ${zip ? `<div class="receiver-zip">${zip}</div>` : ""}
                    <div class="receiver-phone">โทร ${phone}</div>
                  </div>
                </div>
              </div>

              <!-- Thank you footer -->
              <div class="card-footer">${thankYou}</div>
            </div>
          </div>
        `;
      } else {
        return `
          <div class="print-page">
            <div class="print-card portrait">
              <div class="port-sender">
                <div class="sender-name">${senderName}</div>
                <div class="sender-addr">${senderAddress}</div>
                <div class="sender-phone">โทร. ${senderPhone}</div>
              </div>

              <div class="port-receiver">
                <div class="item-count-note"><span>สินค้า</span><span class="item-count-blank"></span><span>ชิ้น</span></div>
                <div class="receiver-info-wrap">
                  <div class="receiver-name ${nameSizeClass}">${recipient}</div>
                  <div class="receiver-addr ${addrSizeClass}">${address}</div>
                  ${zip ? `<div class="receiver-zip">${zip}</div>` : ""}
                  <div class="receiver-phone">โทร ${phone}</div>
                </div>
              </div>

              <!-- Portrait Bottom-Left Meta (Plain Text) -->
              <div class="port-meta-bottom">
                <div class="meta-system-name">${systemName} (${contactChannelDisplay})</div>
                <div class="meta-payment-row">${paymentDisplay}</div>
                ${specialAreaBadgeHtml}
              </div>

              <div class="card-footer">${thankYou}</div>
            </div>
          </div>
        `;
      }
    })
    .join("");

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>พิมพ์ใบปะหน้าพัสดุ - ${senderName}</title>
        <link id="label-font-link" href="https://fonts.googleapis.com/css2?family=Kanit:wght@400;500;600;700&family=Sarabun:wght@500;600;700;800&display=swap" rel="stylesheet">
        <style>
          @page {
            size: ${pageWidth} ${pageHeight};
            margin: 0mm;
          }
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }
          html, body {
            width: ${pageWidth};
            margin: 0;
            padding: 0;
            background: #ffffff;
            font-family: 'Sarabun', 'Kanit', 'Leelawadee UI', 'Tahoma', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            text-rendering: optimizeLegibility;
            -webkit-font-smoothing: antialiased;
          }
          .print-page {
            width: ${pageWidth};
            height: ${pageHeight};
            max-width: ${pageWidth};
            max-height: ${pageHeight};
            page-break-after: always;
            break-after: page;
            page-break-inside: avoid;
            break-inside: avoid;
            padding: 0;
            margin: 0;
            box-sizing: border-box;
            display: block;
            overflow: hidden;
          }
          .print-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }
          .print-card {
            width: 100%;
            height: 100%;
            border: none;
            border-radius: 0;
            padding: 3.5mm 5.5mm 1.2mm 5.5mm;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            background: #ffffff;
            color: #000000;
            box-sizing: border-box;
            overflow: hidden;
          }
          .card-grid {
            display: flex;
            width: 100%;
            gap: 4.5mm;
            flex: 1;
            min-height: 0;
          }
          .ls-sender {
            width: 33%;
            font-size: ${fSize(8.5)};
            line-height: 1.35;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding-top: 0.5mm;
            padding-bottom: 1.5mm;
          }
          .sender-top-info {
            display: flex;
            flex-direction: column;
          }
          .sender-name {
            font-size: ${fSize(10)};
            font-weight: 700;
            margin-bottom: 2px;
            line-height: 1.25;
          }
          .sender-addr {
            font-size: ${fSize(8.5)};
            font-weight: 500;
            margin-top: 2px;
            line-height: 1.35;
          }
          .sender-phone {
            font-size: ${fSize(8.5)};
            font-weight: 600;
            margin-top: 3px;
          }
          .ls-meta-bottom {
            margin-top: auto;
            padding-top: 1.5mm;
            display: flex;
            flex-direction: column;
            gap: 0.5mm;
            font-size: ${fSize(9)};
            line-height: 1.25;
          }
          .meta-system-name {
            font-size: ${fSize(9)};
            color: #000000;
            font-weight: 700;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 39mm;
          }
          .meta-payment-row {
            font-size: ${fSize(9.5)};
            color: #000000;
            font-weight: 800;
            letter-spacing: 0.3px;
          }
          .meta-special-area {
            display: inline-block;
            width: fit-content;
            margin-top: 0.7mm;
            padding: 0.4mm 1.3mm;
            font-size: ${fSize(7.6)};
            font-weight: 800;
            line-height: 1.2;
            color: #000000;
            background: #ffffff;
            border: 1.2px solid #000000;
            border-radius: 0.8mm;
            white-space: nowrap;
            letter-spacing: 0;
          }
          .ls-receiver {
            flex: 1;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding-bottom: 5.5mm;
            padding-top: 0.5mm;
            padding-left: 0;
            word-break: break-word;
            overflow-wrap: break-word;
            min-width: 0;
          }
          .item-count-note {
            display: flex;
            align-items: baseline;
            justify-content: flex-end;
            font-size: ${fSize(10.5)};
            font-weight: 700;
            color: #000000;
            line-height: 1.25;
            white-space: nowrap;
            margin-bottom: 2mm;
          }
          .item-count-blank {
            display: inline-block;
            min-width: 18mm;
          }
          .receiver-info-wrap {
            margin-top: auto;
          }
          .port-sender {
            font-size: ${fSize(8.5)};
            line-height: 1.35;
          }
          .port-receiver {
            flex: 1;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding-bottom: 7mm;
            padding-top: 1.5mm;
            word-break: break-word;
            overflow-wrap: break-word;
          }
          .port-meta-bottom {
            margin-top: auto;
            padding-top: 1.5mm;
            padding-bottom: 1.5mm;
            display: flex;
            flex-direction: column;
            gap: 0.5mm;
            font-size: ${fSize(9)};
            line-height: 1.25;
          }
          .port-meta-bottom .meta-system-name {
            max-width: 64mm;
          }
          .receiver-name {
            font-size: ${fSize(13.5)};
            font-weight: 700;
            line-height: 1.25;
            margin-bottom: 3px;
          }
          .receiver-name.name-long {
            font-size: ${fSize(11.5)};
          }
          .receiver-addr {
            font-size: ${fSize(11)};
            line-height: 1.38;
            font-weight: 600;
          }
          .receiver-addr.addr-long {
            font-size: ${fSize(9.8)};
            line-height: 1.34;
          }
          .receiver-addr.addr-xlong {
            font-size: ${fSize(8.8)};
            line-height: 1.3;
          }
          .receiver-zip {
            margin-top: 3px;
            font-size: ${fSize(14)};
            font-weight: 800;
            letter-spacing: 2px;
            line-height: 1.15;
          }
          .receiver-phone {
            font-size: ${fSize(11)};
            font-weight: 700;
            margin-top: 3px;
            line-height: 1.25;
          }
          .card-footer {
            text-align: center;
            font-size: ${fSize(9)};
            font-weight: 600;
            margin-top: auto;
            padding-top: 0;
            padding-bottom: 0.5mm;
          }
        </style>
      </head>
      <body>
        ${cardsHtml}
      </body>
    </html>
  `);
  doc.close();

  if (printTimeout) clearTimeout(printTimeout);
  printTimeout = setTimeout(async () => {
    try {
      if (isLabelModalUnmounted || !iframe.isConnected || !iframe.contentWindow) return;
      const fontLink = doc.getElementById("label-font-link");
      if (fontLink && !fontLink.sheet) {
        await Promise.race([
          new Promise((resolve) => {
            fontLink.addEventListener("load", resolve, { once: true });
            fontLink.addEventListener("error", resolve, { once: true });
          }),
          new Promise((resolve) => setTimeout(resolve, 800)),
        ]);
      }
      if (isLabelModalUnmounted || !iframe.isConnected || !iframe.contentWindow) return;
      if (iframe.contentWindow.document?.fonts) {
        await Promise.race([
          iframe.contentWindow.document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 800)),
        ]);
      }
    } catch (e) {}
    if (isLabelModalUnmounted || !iframe.isConnected || !iframe.contentWindow) return;
    iframe.contentWindow.focus();
    iframe.contentWindow.print();

    const answer = await Swal.fire({
      title: "ได้รับฉลากครบแล้วหรือไม่",
      text: `ยืนยันเมื่อพิมพ์สำเร็จครบ ${printedSnapshot.length} ใบเท่านั้น`,
      showCancelButton: true, confirmButtonText: "ครบแล้ว บันทึกว่าพิมพ์แล้ว",
      cancelButtonText: "ยังไม่บันทึก",
    });
    if (!answer.isConfirmed || isLabelModalUnmounted) return;
    const results = await Promise.allSettled(printedSnapshot.map(async (expected, i) => {
      const c = props.customers.find(row => row.id === expected.id);
      if (!c?.id || !getCustomerAddress(c) || printKeys[i] !== renderedKey(c)) return false;
      const tx = await runTransaction(dbRef(db, `delivery_customers/${c.id}`), current => {
        return confirmPrinted(current, expected, Date.now());
      });
      return tx.committed;
    }));
    const skipped = results.filter(r => r.status !== "fulfilled" || !r.value).length;
    if (skipped) Swal.fire({ icon: "warning", title: `ยังไม่ได้บันทึก ${skipped} ใบ`, text: "กรุณาตรวจสอบที่อยู่และสถานะล่าสุด" });
    printTimeout = null;
  }, 150);
}

let isLabelModalUnmounted = false;

onUnmounted(() => {
  isLabelModalUnmounted = true;
  if (printTimeout) {
    clearTimeout(printTimeout);
    printTimeout = null;
  }
  const oldIframe = document.getElementById("manowzab-label-print-frame");
  if (oldIframe) {
    oldIframe.remove();
  }
  if (typeof Swal !== "undefined" && Swal.isVisible()) {
    Swal.close();
  }
});

// 📊 Export to CSV / Excel for Thermal Printer Apps (e.g. Print Master, Niimbot, Phomemo, Flash)
function exportExcelForApp() {
  if (printableCustomers.value.length === 0) {
    Swal.fire({
      icon: "warning",
      title: "ไม่มีรายการที่เลือก",
      text: "กรุณาเลือกรายการลูกค้าที่ต้องการส่งออกก่อนครับ",
    });
    return;
  }

  const csvCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

  const rows = [
    ["ลำดับ", "ชื่อผู้รับ (พิมพ์บนกล่อง)", "ชื่อในระบบ (CF)", "รูปแบบการส่ง", "เบอร์โทร", "ที่อยู่", "รหัสไปรษณีย์", "จำนวนสินค้า", "รอบส่ง", "โน้ต", "ผู้ส่ง", "เบอร์ผู้ส่ง", "ที่อยู่ผู้ส่ง", "พื้นที่พิเศษ"],
  ];

  printableCustomers.value.forEach((c, idx) => {
    const recipient = getRecipientDisplayName(c) || "";
    const phone = getCustomerPhone(c) || "";
    const addr = getCustomerAddress(c) || "";
    const zip = getCustomerZip(c) || "";
    const payment = getPaymentTypeDisplay(c);
    const specialAreaNote = isCustomerSpecialAreaActive(c) ? getCustomerSpecialAreaLabel(c) : "";
    rows.push([
      idx + 1,
      csvCell(recipient),
      csvCell(c.name || ""),
      csvCell(payment),
      csvCell(phone),
      csvCell(addr),
      csvCell(zip),
      c.itemCount || 0,
      csvCell(c.deliveryDate || ""),
      csvCell(c.note || ""),
      csvCell(sender.value.name || ""),
      csvCell(sender.value.phone || ""),
      csvCell(sender.value.address || ""),
      csvCell(specialAreaNote),
    ]);
  });

  const csvContent = "\uFEFF" + rows.map((e) => e.join(",")).join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const nowLocal = new Date();
  const dateStr = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, "0")}-${String(nowLocal.getDate()).padStart(2, "0")}`;
  link.setAttribute("href", url);
  link.setAttribute("download", `รายการที่อยู่จัดส่ง_130x76_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  Swal.fire({
    icon: "success",
    title: "ส่งออกไฟล์สำเร็จ!",
    html: `
      <div style="text-align: left; font-size: 0.9em; line-height: 1.6;">
        ดาวน์โหลดไฟล์ <b>.csv</b> เรียบร้อยแล้ว<br>
        สามารถนำไฟล์นี้ไปกดเปิดในแอปเครื่องพิมพ์ (ปุ่ม <b>Excel</b>) เพื่อพิมพ์สติ๊กเกอร์รวดเดียวได้เลยครับ!
      </div>
    `,
    confirmButtonColor: "#3b82f6",
  });
}
</script>

<style scoped>
.slm-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(4, 7, 15, 0.88);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10000;
  padding: 16px;
  box-sizing: border-box;
}

.slm-modal {
  background: #18181b;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  width: 100%;
  max-width: 920px;
  max-height: 94vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
  overflow: hidden;
  font-family: "Kanit", sans-serif;
}

.slm-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 20px;
  border-bottom: 1px solid #27272a;
}

.slm-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 1.15em;
  font-weight: 700;
  color: #fff;
}

.slm-count-badge {
  font-size: 0.75em;
  background: rgba(16, 185, 129, 0.15);
  color: #34d399;
  border: 1px solid rgba(16, 185, 129, 0.3);
  padding: 2px 10px;
  border-radius: 12px;
}

.slm-close-btn {
  background: transparent;
  border: none;
  color: #a1a1aa;
  font-size: 1.2em;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: all 0.2s;
}

.slm-close-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.slm-controls {
  padding: 12px 18px;
  background: #141417;
  border-bottom: 1px solid #27272a;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.slm-filter-group {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.slm-filter-btn {
  padding: 6px 12px;
  background: #202024;
  border: 1px solid #3f3f46;
  border-radius: 8px;
  color: #a1a1aa;
  font-family: inherit;
  font-size: 0.85em;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s;
}

.slm-filter-btn:hover {
  border-color: #71717a;
  color: #fff;
}

.slm-filter-btn.active {
  background: rgba(59, 130, 246, 0.2);
  border-color: #3b82f6;
  color: #60a5fa;
  font-weight: 700;
}

/* Customer Selector Strip */
.slm-customer-selector {
  background: #18181b;
  border: 1px solid #27272a;
  border-radius: 10px;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.slm-selector-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.slm-search-box {
  position: relative;
  flex: 1;
  min-width: 200px;
  display: flex;
  align-items: center;
}

.slm-search-icon {
  position: absolute;
  left: 10px;
  color: #71717a;
  font-size: 0.85em;
  pointer-events: none;
}

.slm-search-input {
  width: 100%;
  background: #27272a;
  border: 1px solid #3f3f46;
  border-radius: 6px;
  padding: 5px 28px 5px 30px;
  color: #fff;
  font-family: inherit;
  font-size: 0.85em;
  outline: none;
  transition: all 0.2s;
}

.slm-search-input:focus {
  border-color: #3b82f6;
  background: #202024;
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2);
}

.slm-clear-search {
  position: absolute;
  right: 8px;
  background: transparent;
  border: none;
  color: #a1a1aa;
  cursor: pointer;
  font-size: 0.8em;
  padding: 2px 4px;
}

.slm-quick-select-btns {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.slm-mini-btn {
  background: #27272a;
  border: 1px solid #3f3f46;
  color: #d4d4d8;
  padding: 4px 8px;
  border-radius: 6px;
  font-family: inherit;
  font-size: 0.78em;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: all 0.15s;
}

.slm-mini-btn:hover {
  background: #3f3f46;
  color: #fff;
}

.slm-mini-btn.highlight {
  background: rgba(245, 158, 11, 0.12);
  border-color: rgba(245, 158, 11, 0.35);
  color: #fbbf24;
}

.slm-mini-btn.highlight:hover {
  background: rgba(245, 158, 11, 0.22);
}

.slm-chips-scroll {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  padding-bottom: 4px;
  max-height: 85px;
  flex-wrap: wrap;
}

.slm-cust-chip {
  background: #202024;
  border: 1px solid #333338;
  border-radius: 8px;
  padding: 4px 8px;
  color: #a1a1aa;
  font-family: inherit;
  font-size: 0.82em;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: all 0.15s;
  user-select: none;
}

.slm-cust-chip:hover {
  background: #27272a;
  color: #fff;
  border-color: #52525b;
}

.slm-cust-chip.selected {
  background: rgba(59, 130, 246, 0.18);
  border-color: #3b82f6;
  color: #fff;
}

.slm-cust-chip.selected .chip-checkbox {
  color: #3b82f6;
}

.chip-name {
  font-weight: 600;
  color: #f4f4f5;
}

.chip-items {
  font-size: 0.85em;
  color: #10b981;
  font-weight: 700;
}

.chip-status-tag {
  font-size: 0.72em;
  padding: 1px 5px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  transition: all 0.15s;
}

.chip-status-tag.is-printed {
  background: rgba(16, 185, 129, 0.15);
  color: #34d399;
}

.chip-status-tag.is-unprinted {
  background: rgba(245, 158, 11, 0.12);
  color: #fbbf24;
}

.chip-multi-addr-tag {
  font-size: 0.72em;
  padding: 1px 6px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  background: rgba(99, 102, 241, 0.2);
  color: #a5b4fc;
  border: 1px solid rgba(129, 140, 248, 0.4);
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s;
}

.chip-multi-addr-tag:hover {
  background: rgba(99, 102, 241, 0.35);
  border-color: #818cf8;
  color: #ffffff;
}

.chip-multi-addr-tag .chip-active-lbl {
  font-weight: 600;
  color: #e0e7ff;
}

.chip-warn-tag {
  font-size: 0.7em;
  color: #f87171;
  background: rgba(239, 68, 68, 0.1);
  padding: 1px 4px;
  border-radius: 4px;
}

.chip-special-tag {
  font-size: 0.71em;
  font-weight: 700;
  color: #fca5a5;
  background: rgba(220, 38, 38, 0.22);
  border: 1px solid rgba(248, 113, 113, 0.45);
  padding: 1px 6px;
  border-radius: 6px;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.chip-special-tag:hover {
  background: rgba(220, 38, 38, 0.36);
  border-color: #f87171;
  color: #ffffff;
}

.chip-special-tag.has-custom-fee {
  background: rgba(234, 88, 12, 0.28);
  border-color: rgba(251, 146, 60, 0.65);
  color: #fed7aa;
}

.chip-review-tag {
  font-size: 0.71em;
  font-weight: 600;
  color: #fde047;
  background: rgba(234, 179, 8, 0.18);
  border: 1px solid rgba(250, 204, 21, 0.4);
  padding: 1px 5px;
  border-radius: 6px;
  white-space: nowrap;
}

.slm-no-chips {
  font-size: 0.8em;
  color: #71717a;
  padding: 6px;
}



.slm-options-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.slm-orient-tabs {
  display: flex;
  gap: 4px;
  background: #202024;
  padding: 2px;
  border-radius: 6px;
  border: 1px solid #3f3f46;
}

.slm-orient-btn {
  background: transparent;
  border: none;
  color: #a1a1aa;
  font-family: inherit;
  font-size: 0.82em;
  padding: 4px 8px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.slm-orient-btn.active {
  background: #3b82f6;
  color: #fff;
  font-weight: 600;
}

.slm-select-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.85em;
  color: #a1a1aa;
}

.slm-select {
  background: #202024;
  border: 1px solid #3f3f46;
  border-radius: 6px;
  color: #fff;
  padding: 5px 8px;
  font-family: inherit;
  font-size: 0.88em;
  outline: none;
}

.slm-tourism-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.8em;
  color: #e4e4e7;
  background: #202024;
  border: 1px solid #3f3f46;
  border-radius: 6px;
  padding: 5px 8px;
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
}

.slm-tourism-toggle input {
  accent-color: #f59e0b;
  width: 14px;
  height: 14px;
  cursor: pointer;
}

.slm-sync-flash-btn {
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(245, 158, 11, 0.38);
  border-radius: 6px;
  color: #fcd34d;
  padding: 5px 10px;
  font-family: inherit;
  font-size: 0.8em;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: background-color 0.2s, border-color 0.2s, opacity 0.2s;
  white-space: nowrap;
}

.slm-sync-flash-btn:hover:not(:disabled) {
  background: rgba(245, 158, 11, 0.22);
  border-color: #f59e0b;
}

.slm-sync-flash-btn:disabled {
  opacity: 0.7;
  cursor: wait;
}

@keyframes slmRotateOnce {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.slm-spin {
  animation: slmRotateOnce 0.85s linear 12;
}

.slm-export-excel-btn {
  background: rgba(16, 185, 129, 0.15);
  border: 1px solid rgba(16, 185, 129, 0.35);
  border-radius: 6px;
  color: #34d399;
  padding: 5px 10px;
  font-family: inherit;
  font-size: 0.82em;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s;
}

.slm-export-excel-btn:hover {
  background: rgba(16, 185, 129, 0.25);
  border-color: #10b981;
}

.slm-toggle-sender-btn {
  background: transparent;
  border: 1px dashed #52525b;
  border-radius: 6px;
  color: #93c5fd;
  padding: 5px 10px;
  font-family: inherit;
  font-size: 0.82em;
  cursor: pointer;
  transition: all 0.2s;
}

.slm-toggle-sender-btn:hover {
  border-color: #3b82f6;
  background: rgba(59, 130, 246, 0.08);
}

.slm-sender-box {
  background: #1f1f23;
  border: 1px solid #3f3f46;
  border-radius: 8px;
  padding: 10px;
}

.slm-sender-title {
  font-size: 0.8em;
  font-weight: 600;
  color: #a1a1aa;
  margin-bottom: 6px;
}

.slm-sender-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.slm-col-span {
  grid-column: 1 / -1;
}

.slm-input {
  background: #121214;
  border: 1px solid #3f3f46;
  border-radius: 6px;
  color: #fff;
  padding: 5px 8px;
  font-family: inherit;
  font-size: 0.85em;
  outline: none;
}

.slm-input:focus {
  border-color: #3b82f6;
}

.slm-select-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 4px;
}

.slm-check-all {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.88em;
  color: #e4e4e7;
  cursor: pointer;
}

.slm-check-all input {
  accent-color: #3b82f6;
  width: 16px;
  height: 16px;
}

.slm-addr-counter {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.75em;
  font-weight: 500;
}

.cnt-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 12px;
}

.cnt-item.has {
  background: rgba(16, 185, 129, 0.1);
  color: #34d399;
}

.cnt-item.missing {
  background: rgba(245, 158, 11, 0.1);
  color: #fbbf24;
}

.cnt-item.special {
  background: rgba(239, 68, 68, 0.18);
  border: 1px solid rgba(248, 113, 113, 0.35);
  color: #fca5a5;
  font-weight: 700;
}

.cnt-item.review {
  background: rgba(234, 179, 8, 0.14);
  border: 1px solid rgba(250, 204, 21, 0.32);
  color: #fde047;
  font-weight: 600;
}

.slm-print-btn {
  padding: 7px 16px;
  font-size: 0.9em;
  font-weight: 700;
  border-radius: 8px;
}

/* Preview Area */
.slm-preview-area {
  padding: 20px;
  overflow-y: auto;
  flex: 1;
  background: #27272a;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.slm-empty-state {
  text-align: center;
  color: #a1a1aa;
  padding: 40px 20px;
}

.slm-empty-icon {
  font-size: 3em;
  color: #52525b;
  margin-bottom: 12px;
}

/* ==================== 🏷️ LANDSCAPE (แนวนอน 130 x 76 mm) STYLES ==================== */
.shipping-label-card {
  background: #ffffff;
  color: #000000;
  border: none;
  border-radius: 4px;
  padding: 16px 20px 8px 20px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  font-family: "Sarabun", "Kanit", "Leelawadee UI", "Tahoma", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
  page-break-after: always;
}

.shipping-label-card.layout-landscape {
  width: 100%;
  max-width: 580px;
  min-height: 330px;
  aspect-ratio: 130 / 76;
}

.shipping-label-card.layout-portrait {
  width: 100%;
  max-width: 380px;
  min-height: 520px;
  aspect-ratio: 76 / 130;
}

.shipping-label-card.font-scale-compact {
  font-size: 0.9em;
}

.shipping-label-card.font-scale-large {
  font-size: 1.2em;
}

/* 📚 Multi-Address Banner in Preview Cards */
.label-multi-addr-banner {
  background: #1e1b4b;
  border: 1px solid #4338ca;
  color: #e0e7ff;
  padding: 6px 10px;
  border-radius: 6px;
  margin-bottom: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 0.84em;
  font-family: "Kanit", sans-serif;
  cursor: pointer;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15);
  transition: all 0.2s ease;
}

.label-multi-addr-banner:hover {
  background: #312e81;
  border-color: #6366f1;
}

.label-multi-addr-banner .banner-text {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.label-multi-addr-banner .highlight-label {
  color: #a5f3fc;
  background: rgba(6, 182, 212, 0.2);
  padding: 1px 5px;
  border-radius: 3px;
}

.label-multi-addr-banner .banner-switch-btn {
  background: #4f46e5;
  color: #ffffff;
  border: none;
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 0.85em;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: all 0.15s ease;
  white-space: nowrap;
}

.label-multi-addr-banner .banner-switch-btn:hover {
  background: #6366f1;
}

/* 🏝️ Special Area Per-Customer Fee Control Bar in Preview */
.label-special-fee-banner {
  background: #450a0a;
  border: 1px solid #ef4444;
  color: #fee2e2;
  padding: 6px 10px;
  border-radius: 6px;
  margin-bottom: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.78em;
  font-family: "Kanit", sans-serif;
}

.lsf-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.lsf-zone-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  color: #fecaca;
}

.lsf-custom-pill {
  font-size: 0.82em;
  font-weight: 700;
  background: rgba(249, 115, 22, 0.28);
  border: 1px solid rgba(251, 146, 60, 0.6);
  color: #ffedd5;
  padding: 0 6px;
  border-radius: 999px;
}

.lsf-controls {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.lsf-label {
  color: #fca5a5;
  font-weight: 600;
  white-space: nowrap;
}

.lsf-presets {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.lsf-preset-btn {
  background: rgba(24, 24, 27, 0.75);
  color: #fecaca;
  border: 1px solid rgba(248, 113, 113, 0.4);
  padding: 2px 7px;
  border-radius: 4px;
  font-size: 0.92em;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.lsf-preset-btn:hover {
  background: rgba(220, 38, 38, 0.45);
  border-color: #fca5a5;
  color: #ffffff;
}

.lsf-preset-btn.active {
  background: #dc2626;
  border-color: #fca5a5;
  color: #ffffff;
}

.lsf-input-wrap {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  background: #18181b;
  border: 1px solid rgba(248, 113, 113, 0.55);
  border-radius: 4px;
  padding: 1px 6px;
}

.lsf-fee-input {
  width: 54px;
  background: transparent;
  border: none;
  color: #ffffff;
  font-family: inherit;
  font-size: 0.96em;
  font-weight: 700;
  text-align: right;
  outline: none;
}

.lsf-unit {
  color: #fca5a5;
  font-weight: 700;
}

.lsf-reset-btn {
  background: rgba(255, 255, 255, 0.1);
  color: #fde68a;
  border: 1px solid rgba(251, 191, 36, 0.45);
  padding: 2px 7px;
  border-radius: 4px;
  font-size: 0.88em;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.lsf-reset-btn:hover {
  background: rgba(251, 191, 36, 0.22);
}

.lsf-hide-btn {
  background: #7f1d1d;
  color: #fecaca;
  border: 1px solid rgba(248, 113, 113, 0.4);
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 0.86em;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.lsf-hide-btn:hover {
  background: #991b1b;
  color: #ffffff;
}

/* 🏝️ Special Area Review / Override Banner in Preview */
.label-special-review-banner {
  background: #422006;
  border: 1px solid #d97706;
  color: #fef3c7;
  padding: 5px 10px;
  border-radius: 6px;
  margin-bottom: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 0.78em;
  font-family: "Kanit", sans-serif;
}

.label-special-review-banner.is-active {
  background: #450a0a;
  border-color: #ef4444;
  color: #fee2e2;
}

.label-special-review-banner .banner-text {
  display: flex;
  align-items: center;
  gap: 6px;
  line-height: 1.3;
}

.banner-special-btn {
  background: #d97706;
  color: #ffffff;
  border: none;
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 0.9em;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
}

.label-special-review-banner.is-active .banner-special-btn {
  background: #b91c1c;
}

.banner-special-btn:hover {
  opacity: 0.9;
}

.label-top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #000000;
  padding-bottom: 4px;
  margin-bottom: 8px;
}

.label-badge-shop {
  font-size: 1.05em;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.label-index {
  font-size: 0.8em;
  font-weight: 600;
  color: #000000;
}

/* Landscape 2-Column Split Layout */
.label-main-grid {
  display: flex;
  gap: 12px;
  flex: 1;
  align-items: stretch;
  padding: 4px 6px;
}

.ls-sender-col {
  width: 32%;
  min-width: 140px;
  font-size: 0.82em;
  line-height: 1.4;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding-top: 4px;
}

.ls-sender-info {
  display: flex;
  flex-direction: column;
}

.ls-sender-name {
  font-weight: 700;
  font-size: 1.08em;
  margin-bottom: 2px;
}

.ls-sender-addr {
  font-size: 0.92em;
  font-weight: 500;
  margin-top: 2px;
  line-height: 1.38;
}

.ls-sender-phone {
  font-weight: 600;
  font-size: 0.94em;
  margin-top: 3px;
}

/* 📌 Bottom-Left Metadata (ชื่อในระบบ, รูปแบบจัดส่ง โอน/COD) Plain text */
.ls-bottom-left,
.portrait-meta-bottom {
  margin-top: auto;
  padding-top: 6px;
  padding-bottom: 2px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.ls-meta-text {
  font-size: 1.02em;
  line-height: 1.35;
  color: #111827;
  font-weight: 700;
  word-break: break-word;
}

.ls-meta-text.system-name {
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.ls-contact-tag {
  display: inline-block;
  margin-left: 4px;
  font-size: 0.9em;
  font-weight: 600;
  color: #16a34a;
  cursor: pointer;
  padding: 0 4px;
  border-radius: 4px;
  transition: all 0.15s ease;
  user-select: none;
}

.ls-contact-tag:hover {
  background: rgba(22, 163, 74, 0.15);
  text-decoration: underline;
}

.ls-meta-text.payment-text {
  cursor: pointer;
  display: inline-block;
  width: fit-content;
  font-size: 1.1em;
  font-weight: 800;
  transition: opacity 0.15s;
}

.ls-meta-text.payment-text:hover {
  opacity: 0.75;
  text-decoration: underline;
}

.ls-special-area-tag {
  display: inline-block;
  width: fit-content;
  margin-top: 3px;
  padding: 2px 6px;
  font-size: 0.86em;
  font-weight: 800;
  line-height: 1.25;
  color: #991b1b;
  background: #fef2f2;
  border: 1.4px solid #991b1b;
  border-radius: 3px;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  transition: opacity 0.15s;
}

.ls-special-area-tag:hover {
  opacity: 0.78;
}

/* Chip Payment Tag in selector bar */
.chip-payment-tag {
  font-size: 0.72em;
  padding: 1px 6px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}

.chip-payment-tag.is-transfer {
  background: rgba(59, 130, 246, 0.15);
  color: #60a5fa;
  border: 1px solid rgba(59, 130, 246, 0.3);
}

.chip-payment-tag.is-cod {
  background: rgba(245, 158, 11, 0.15);
  color: #fbbf24;
  border: 1px solid rgba(245, 158, 11, 0.35);
}

.chip-payment-tag.is-unspecified {
  background: rgba(148, 163, 184, 0.12);
  color: #94a3b8;
  border: 1px dashed rgba(148, 163, 184, 0.35);
}

/* Right Column: Top-Right Item Count Note + Receiver (TO) */
.ls-receiver-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding-left: 0;
  padding-bottom: 28px;
  padding-top: 4px;
  word-break: break-word;
  overflow-wrap: break-word;
}

.ls-item-count-note {
  display: flex;
  align-items: baseline;
  justify-content: flex-end;
  font-size: 1.05em;
  font-weight: 700;
  color: #000000;
  line-height: 1.25;
  white-space: nowrap;
  margin-bottom: 8px;
}

.item-count-blank {
  display: inline-block;
  min-width: 64px;
}

.ls-receiver-info {
  margin-top: auto;
}

.ls-receiver-name {
  font-size: 1.35em;
  font-weight: 700;
  line-height: 1.25;
  margin-bottom: 3px;
  color: #000000;
}

.ls-receiver-addr {
  font-size: 1.12em;
  line-height: 1.4;
  font-weight: 600;
  color: #000000;
}

.ls-receiver-zip {
  margin-top: 4px;
  font-size: 1.4em;
  font-weight: 800;
  letter-spacing: 2px;
}

.ls-receiver-phone {
  font-size: 1.12em;
  font-weight: 700;
  margin-top: 3px;
  color: #000000;
}

/* Portrait styles */
.label-portrait-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
  padding-top: 8px;
}

.label-sender-block {
  font-size: 0.85em;
  line-height: 1.4;
}

.sender-name-line {
  font-weight: 700;
  font-size: 1.08em;
}

.sender-addr-line {
  font-size: 0.92em;
  font-weight: 500;
  margin-top: 2px;
}

.sender-phone-line {
  font-weight: 600;
  font-size: 0.95em;
  margin-top: 3px;
}

.label-receiver-block {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding-bottom: 12px;
  padding-top: 2px;
}

.receiver-body {
  margin-top: auto;
}

.receiver-name {
  font-size: 1.32em;
  font-weight: 700;
  margin-bottom: 3px;
}

.receiver-address {
  font-size: 1.12em;
  line-height: 1.42;
  font-weight: 600;
}

.receiver-zipcode {
  margin-top: 4px;
  font-size: 1.4em;
  font-weight: 800;
  letter-spacing: 2px;
}

.receiver-phone {
  margin-top: 3px;
  font-size: 1.12em;
  font-weight: 700;
}

/* Bottom Thank You Bar */
.label-thankyou-footer {
  text-align: center;
  font-size: 0.88em;
  font-weight: 600;
  color: #000000;
  padding-top: 4px;
  margin-top: auto;
  letter-spacing: 0.3px;
  width: 100%;
}

/* ==================== 🖨️ PRINT MEDIA STYLES ==================== */
@media print {
  html, body {
    background: #ffffff !important;
    margin: 0 !important;
    padding: 0 !important;
    height: auto !important;
  }

  body * {
    visibility: hidden;
  }

  .slm-overlay,
  .slm-modal,
  .slm-preview-area,
  .slm-preview-area * {
    visibility: visible;
  }

  .no-print,
  .slm-header,
  .slm-toolbar,
  .slm-sender-box,
  .slm-select-bar {
    display: none !important;
  }

  .slm-overlay {
    position: static !important;
    display: block !important;
    width: 100% !important;
    height: auto !important;
    background: transparent !important;
    padding: 0 !important;
    margin: 0 !important;
    z-index: 99999 !important;
  }

  .slm-modal {
    border: none !important;
    box-shadow: none !important;
    background: transparent !important;
    max-width: 100% !important;
    max-height: none !important;
    width: 100% !important;
    height: auto !important;
    padding: 0 !important;
    margin: 0 !important;
    display: block !important;
    overflow: visible !important;
  }

  .slm-preview-area {
    background: transparent !important;
    padding: 0 !important;
    margin: 0 !important;
    display: block !important;
    overflow: visible !important;
    height: auto !important;
    max-height: none !important;
  }

  .shipping-label-card {
    display: flex !important;
    flex-direction: column !important;
    justify-content: space-between !important;
    page-break-before: always !important;
    break-before: page !important;
    page-break-after: always !important;
    break-after: page !important;
    page-break-inside: avoid !important;
    break-inside: avoid !important;
    box-shadow: none !important;
    border: none !important;
    margin: 0 auto !important;
    box-sizing: border-box !important;
    overflow: hidden !important;
  }

  .shipping-label-card:first-child {
    page-break-before: auto !important;
    break-before: auto !important;
  }

  .shipping-label-card.layout-landscape {
    width: 100% !important;
    max-width: 130mm !important;
    height: 74mm !important;
    max-height: 74mm !important;
  }

  .shipping-label-card.layout-landscape .ls-sender-col {
    justify-content: space-between !important;
    padding-bottom: 2mm !important;
  }

  .shipping-label-card.layout-landscape .ls-receiver-col {
    justify-content: space-between !important;
    padding-top: 0.5mm !important;
    padding-left: 0 !important;
  }

  .shipping-label-card.layout-portrait {
    width: 100% !important;
    max-width: 76mm !important;
    height: 128mm !important;
    max-height: 128mm !important;
  }

  .shipping-label-card.layout-portrait .label-receiver-block {
    justify-content: space-between !important;
    padding-top: 2mm !important;
  }

  .label-thankyou-footer {
    font-size: 8.5pt;
    font-weight: bold;
    text-align: center;
    color: #000000;
    margin-top: auto;
    padding-top: 1mm;
  }

  .ls-special-area-tag {
    color: #000000 !important;
    background: #ffffff !important;
    border: 1.2px solid #000000 !important;
    font-size: 7.6pt !important;
    padding: 0.4mm 1.3mm !important;
  }

  /* Exact 130x76 mm landscape page setup */
  @page {
    size: 130mm 76mm;
    margin: 0mm;
  }
}
</style>
