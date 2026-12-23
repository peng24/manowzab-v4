import { describe, it, expect } from "vitest";
import { buildThermalLabelsDocument, resolveLabelDimensions } from "../utils/labelHtmlBuilder";

describe("labelHtmlBuilder (Phase 3 thermal label extraction)", () => {
  it("resolves landscape and portrait dimensions for all supported thermal paper sizes", () => {
    expect(resolveLabelDimensions("thermal-76x130", "landscape")).toEqual({
      baseW: 76,
      baseH: 130,
      pageWidth: "130mm",
      pageHeight: "76mm",
      isLandscape: true,
    });
    expect(resolveLabelDimensions("thermal-100x150", "portrait")).toEqual({
      baseW: 100,
      baseH: 150,
      pageWidth: "100mm",
      pageHeight: "150mm",
      isLandscape: false,
    });
    expect(resolveLabelDimensions("thermal-80x100", "landscape")).toEqual({
      baseW: 80,
      baseH: 100,
      pageWidth: "100mm",
      pageHeight: "80mm",
      isLandscape: true,
    });
  });

  it("renders landscape COD label with special area badge, escaped XSS, and Sarabun/Kanit typography", () => {
    const html = buildThermalLabelsDocument({
      sender: {
        name: "มะนาวแซ่บ <Shop>",
        phone: "095-155-5706",
        address: "191 หมู่ 3\nอุบลราชธานี 34000",
        thankYouText: "ขอบคุณค่ะ ❤️",
      },
      labels: [
        {
          recipient: 'คุณสมศรี <script>alert("xss")</script>',
          address: "99/1 หมู่ 5 ต.เกาะสมุย อ.เกาะสมุย จ.สุราษฎร์ธานี",
          zip: "84140",
          phone: "081-234-5678",
          paymentDisplay: "ปลายทาง (COD)",
          systemName: "พี่สมศรี",
          contactChannelDisplay: "OA",
          isSpecialArea: true,
          specialAreaLabel: "พื้นที่พิเศษ +50฿",
        },
      ],
      paperSize: "thermal-100x150",
      orientation: "landscape",
      fontScale: "large",
    });

    expect(html).toContain("size: 150mm 100mm;");
    expect(html).toContain("'Sarabun', 'Kanit'");
    expect(html).not.toContain("TH Sarabun New");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;");
    expect(html).toContain("191 หมู่ 3<br>อุบลราชธานี 34000");
    expect(html).toContain('<div class="print-card landscape">');
    expect(html).toContain('<div class="meta-special-area">พื้นที่พิเศษ +50฿</div>');
    expect(html).toContain("พี่สมศรี (OA)");
    expect(html).toContain("ปลายทาง (COD)");
    // 13.5 * 1.2 = 16.2pt for large font scale
    expect(html).toContain("font-size: 16.2pt;");
  });

  it("renders portrait paid label without special area badge and applies long-address classes", () => {
    const html = buildThermalLabelsDocument({
      sender: {},
      labels: [
        {
          recipient: "คุณลูกค้าชื่อยาวมากเป็นพิเศษเกินยี่สิบหกตัวอักษรแน่นอน",
          address: "123/456 ".repeat(20),
          zip: "10110",
          phone: "089-999-8888",
          paymentDisplay: "โอนแล้ว",
          systemName: "แม่ตุ๊ก",
          contactChannelDisplay: "Line",
          isSpecialArea: false,
          specialAreaLabel: "",
        },
      ],
      paperSize: "thermal-76x130",
      orientation: "portrait",
      fontScale: "compact",
    });

    expect(html).toContain("size: 76mm 130mm;");
    expect(html).toContain('<div class="print-card portrait">');
    expect(html).toContain('class="receiver-name name-long"');
    expect(html).toContain('class="receiver-addr addr-xlong"');
    expect(html).not.toContain('<div class="meta-special-area">');
    // 13.5 * 0.9 = 12.2pt (12.15 -> 12.2pt)
    expect(html).toContain("font-size: 12.2pt;");
  });
});
