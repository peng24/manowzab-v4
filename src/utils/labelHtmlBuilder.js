import { escapeHtml } from "./dbUtils";

/**
 * Resolves physical page dimensions (mm) for thermal shipping labels.
 * @param {string} paperSize - 'thermal-76x130' | 'thermal-100x150' | 'thermal-80x100'
 * @param {string} orientation - 'landscape' | 'portrait'
 * @returns {{ baseW: number, baseH: number, pageWidth: string, pageHeight: string, isLandscape: boolean }}
 */
export function resolveLabelDimensions(paperSize = "thermal-76x130", orientation = "landscape") {
  const isLandscape = orientation === "landscape";
  let baseW = 76;
  let baseH = 130;
  if (paperSize === "thermal-100x150") {
    baseW = 100;
    baseH = 150;
  } else if (paperSize === "thermal-80x100") {
    baseW = 80;
    baseH = 100;
  }
  const pageWidth = isLandscape ? `${baseH}mm` : `${baseW}mm`;
  const pageHeight = isLandscape ? `${baseW}mm` : `${baseH}mm`;
  return { baseW, baseH, pageWidth, pageHeight, isLandscape };
}

/**
 * Builds the complete standalone HTML document for printing thermal shipping labels.
 * Preserves high-legibility Thai typography ('Sarabun', 'Kanit')
 * and escapes all dynamic sender/recipient fields to prevent XSS.
 *
 * @param {object} params
 * @param {{ name?: string, phone?: string, address?: string, thankYouText?: string }} params.sender
 * @param {Array<{
 *   recipient: string,
 *   address: string,
 *   zip?: string,
 *   phone?: string,
 *   paymentDisplay?: string,
 *   systemName?: string,
 *   contactChannelDisplay?: string,
 *   isSpecialArea?: boolean,
 *   specialAreaLabel?: string,
 * }>} params.labels
 * @param {string} [params.paperSize='thermal-76x130']
 * @param {string} [params.orientation='landscape']
 * @param {string} [params.fontScale='normal'] - 'compact' | 'normal' | 'large'
 * @returns {string}
 */
export function buildThermalLabelsDocument({
  sender = {},
  labels = [],
  paperSize = "thermal-76x130",
  orientation = "landscape",
  fontScale = "normal",
} = {}) {
  const { pageWidth, pageHeight, isLandscape } = resolveLabelDimensions(paperSize, orientation);

  const senderName = escapeHtml(sender.name || "มะนาวแซ่บ");
  const senderPhone = escapeHtml(sender.phone || "095-155-5706");
  const senderAddress = escapeHtml(
    sender.address || "191 หมู่3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000",
  ).replace(/\n/g, "<br>");
  const thankYou = escapeHtml(sender.thankYouText || "🙏 ขอบคุณที่อุดหนุนนะคะ ❤️");

  const fontMultiplier = fontScale === "compact" ? 0.9 : fontScale === "large" ? 1.2 : 1.0;
  const fSize = (basePt) => `${(basePt * fontMultiplier).toFixed(1)}pt`;

  const cardsHtml = labels
    .map((entry) => {
      const rawRecipient = String(entry.recipient ?? "");
      const rawAddress = String(entry.address || "⚠️ ยังไม่มีที่อยู่จัดส่ง");
      const recipient = escapeHtml(rawRecipient);
      const address = escapeHtml(rawAddress);
      const zip = escapeHtml(entry.zip || "");
      const phone = escapeHtml(entry.phone || "-");
      const paymentDisplay = escapeHtml(entry.paymentDisplay || "");
      const systemName = escapeHtml(entry.systemName || "");
      const contactChannelDisplay = escapeHtml(entry.contactChannelDisplay || "");
      const specialAreaBadgeHtml = entry.isSpecialArea
        ? `<div class="meta-special-area">${escapeHtml(entry.specialAreaLabel || "")}</div>`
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
      }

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
    })
    .join("");

  return `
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
  `;
}
