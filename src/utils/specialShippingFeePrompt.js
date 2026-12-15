import Swal from "sweetalert2";
import { escapeHtml } from "./dbUtils";
import {
  DEFAULT_SPECIAL_AREA_LABEL,
  SPECIAL_SHIPPING_FEE_PRESETS,
  extractSpecialAreaLabelFeeBaht,
  formatSpecialAreaLabel,
  getFlashSpecialAreaFeeInfo,
  parseSpecialShippingFee,
  resolveCustomerSpecialShippingFee,
} from "./flashSpecialAreas";
import { saveCustomerSpecialShippingFee } from "./flashSpecialAreasSync";

/**
 * Opens a SweetAlert2 modal allowing the operator to set or reset an individual
 * customer's special-area shipping fee (in Baht), then persists it atomically to Firebase RTDB.
 *
 * @param {object} params
 * @param {object} params.customer
 * @param {Record<string, any>|null} [params.addressBook]
 * @param {object|null} [params.specialInfo] - result of `matchFlashSpecialArea(...)`
 * @param {string} [params.templateLabel] - default label template (e.g. "พื้นที่พิเศษ(ค่าส่ง90บาท)")
 * @returns {Promise<{ saved: boolean, fee?: number|null, reset?: boolean }>}
 */
export async function promptCustomerSpecialShippingFee({
  customer,
  addressBook = null,
  specialInfo = null,
  templateLabel = DEFAULT_SPECIAL_AREA_LABEL,
} = {}) {
  if (!customer || typeof customer !== "object") {
    return { saved: false };
  }

  const baseTemplate = String(templateLabel || "").trim() || DEFAULT_SPECIAL_AREA_LABEL;
  const defaultFee = extractSpecialAreaLabelFeeBaht(baseTemplate);
  const currentCustomFee = resolveCustomerSpecialShippingFee(customer, addressBook);
  const initialFee = currentCustomFee ?? defaultFee;
  const feeInfo = specialInfo?.isSpecial
    ? getFlashSpecialAreaFeeInfo(specialInfo, {
        labelText: baseTemplate,
        labelFeeBaht: initialFee,
      })
    : null;

  const safeName = escapeHtml(customer.name || "ลูกค้า");
  const safeReason = escapeHtml(specialInfo?.reason || "");
  const safeZoneSummary = feeInfo
    ? escapeHtml(`${feeInfo.zoneTypeLabel} (Flash ${feeInfo.surchargeText})`)
    : "";
  const initialPreview = escapeHtml(
    formatSpecialAreaLabel({ template: baseTemplate, feeBaht: currentCustomFee })
  );

  const presetButtonsHtml = SPECIAL_SHIPPING_FEE_PRESETS.map((preset) => {
    const isActive = initialFee === preset;
    return `<button type="button" class="mz-sfee-preset${isActive ? " is-active" : ""}" data-fee="${preset}" style="padding:5px 11px;border-radius:8px;border:1px solid ${
      isActive ? "#f87171" : "#3f3f46"
    };background:${isActive ? "rgba(220,38,38,0.28)" : "#27272a"};color:${
      isActive ? "#fecaca" : "#e4e4e7"
    };font-weight:700;font-size:0.9rem;cursor:pointer;font-family:inherit;">${preset}฿</button>`;
  }).join("");

  let cleanupListeners = null;

  const result = await Swal.fire({
    title: `🏝️ ค่าจัดส่งพื้นที่พิเศษ`,
    html: `
      <div style="text-align:left;font-size:0.92rem;line-height:1.5;color:#e4e4e7;">
        <div style="margin-bottom:8px;padding:8px 10px;border-radius:8px;background:#27272a;border:1px solid #3f3f46;">
          <div style="font-weight:700;color:#ffffff;">คุณ ${safeName}</div>
          ${safeZoneSummary ? `<div style="font-size:0.84rem;color:#fca5a5;margin-top:2px;">${safeZoneSummary}</div>` : ""}
          ${safeReason ? `<div style="font-size:0.78rem;color:#a1a1aa;margin-top:2px;">${safeReason}</div>` : ""}
        </div>

        <div style="font-size:0.82rem;color:#a1a1aa;margin-bottom:6px;">เลือกด่วน (บาท):</div>
        <div id="mz-sfee-presets" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
          ${presetButtonsHtml}
        </div>

        <label for="mz-sfee-input" style="display:block;font-size:0.82rem;color:#d4d4d8;margin-bottom:4px;">
          หรือพิมพ์ค่าจัดส่งเฉพาะคนนี้ (บาท):
        </label>
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
          <input
            id="mz-sfee-input"
            type="number"
            inputmode="numeric"
            min="1"
            max="9999"
            step="5"
            value="${initialFee}"
            placeholder="${defaultFee}"
            style="flex:1;padding:8px 12px;border-radius:8px;border:1px solid #52525b;background:#18181b;color:#ffffff;font-size:1.05rem;font-weight:700;outline:none;font-family:inherit;"
          />
          <span style="font-weight:700;color:#fca5a5;">บาท</span>
        </div>

        <div style="padding:7px 10px;border-radius:8px;background:rgba(220,38,38,0.12);border:1px dashed rgba(248,113,113,0.45);font-size:0.84rem;color:#fecaca;">
          ข้อความบนใบปะหน้า: <b id="mz-sfee-preview" style="color:#ffffff;">${initialPreview}</b>
        </div>
      </div>
    `,
    background: "#18181b",
    color: "#f4f4f5",
    showCancelButton: true,
    showDenyButton: currentCustomFee !== null,
    confirmButtonText: "💾 บันทึกค่าจัดส่ง",
    denyButtonText: `↺ ใช้ค่าเริ่มต้น (${defaultFee}฿)`,
    cancelButtonText: "ยกเลิก",
    confirmButtonColor: "#dc2626",
    denyButtonColor: "#52525b",
    cancelButtonColor: "#3f3f46",
    focusConfirm: false,
    didOpen: (popup) => {
      const inputEl = popup.querySelector("#mz-sfee-input");
      const previewEl = popup.querySelector("#mz-sfee-preview");
      const presetsWrap = popup.querySelector("#mz-sfee-presets");

      const syncPreview = (rawVal) => {
        const parsed = parseSpecialShippingFee(rawVal);
        if (previewEl) {
          previewEl.textContent = formatSpecialAreaLabel({
            template: baseTemplate,
            feeBaht: parsed,
          });
        }
        if (presetsWrap) {
          const btns = presetsWrap.querySelectorAll(".mz-sfee-preset");
          btns.forEach((btn) => {
            const btnFee = Number(btn.getAttribute("data-fee"));
            const active = parsed !== null && btnFee === parsed;
            btn.style.borderColor = active ? "#f87171" : "#3f3f46";
            btn.style.background = active ? "rgba(220,38,38,0.28)" : "#27272a";
            btn.style.color = active ? "#fecaca" : "#e4e4e7";
          });
        }
      };

      const onInput = () => syncPreview(inputEl?.value);
      const onKeydown = (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          Swal.clickConfirm();
        }
      };
      const onPresetClick = (e) => {
        const btn = e.target?.closest?.(".mz-sfee-preset");
        if (!btn || !inputEl) return;
        const val = btn.getAttribute("data-fee") || "";
        inputEl.value = val;
        syncPreview(val);
        inputEl.focus();
      };

      inputEl?.addEventListener("input", onInput);
      inputEl?.addEventListener("keydown", onKeydown);
      presetsWrap?.addEventListener("click", onPresetClick);

      if (inputEl) {
        inputEl.focus();
        inputEl.select();
      }

      cleanupListeners = () => {
        inputEl?.removeEventListener("input", onInput);
        inputEl?.removeEventListener("keydown", onKeydown);
        presetsWrap?.removeEventListener("click", onPresetClick);
      };
    },
    willClose: () => {
      if (cleanupListeners) {
        cleanupListeners();
        cleanupListeners = null;
      }
    },
    preConfirm: () => {
      const inputEl = Swal.getPopup()?.querySelector("#mz-sfee-input");
      const raw = inputEl ? String(inputEl.value || "").trim() : "";
      if (!raw) {
        return null; // blank means reset to default
      }
      const parsed = parseSpecialShippingFee(raw);
      if (parsed === null) {
        Swal.showValidationMessage("กรุณากรอกค่าจัดส่งเป็นตัวเลข 1 - 9,999 บาท");
        return false;
      }
      return parsed;
    },
  });

  if (!result.isConfirmed && !result.isDenied) {
    return { saved: false };
  }

  const nextFee = result.isDenied ? null : result.value;
  const saveRes = await saveCustomerSpecialShippingFee(customer, nextFee, addressBook);
  if (!saveRes.ok) {
    Swal.fire({
      icon: "error",
      title: "บันทึกค่าจัดส่งไม่สำเร็จ",
      text: "กรุณาลองใหม่อีกครั้งครับ",
      toast: true,
      position: "top-end",
      timer: 2500,
      showConfirmButton: false,
    });
    return { saved: false };
  }

  const toastTitle =
    saveRes.fee !== null
      ? `ตั้งค่าส่งพื้นที่พิเศษ "${customer.name}" เป็น ${saveRes.fee}฿ แล้ว`
      : `รีเซ็ตค่าส่งพื้นที่พิเศษ "${customer.name}" เป็นค่าเริ่มต้น (${defaultFee}฿) แล้ว`;

  Swal.fire({
    icon: "success",
    title: toastTitle,
    toast: true,
    position: "top-end",
    timer: 2000,
    showConfirmButton: false,
  });

  return { saved: true, fee: saveRes.fee, reset: saveRes.fee === null };
}
