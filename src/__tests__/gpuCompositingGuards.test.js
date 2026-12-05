import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const SRC_ROOT = path.resolve(process.cwd(), "src");

function listActiveSourceFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith("_backup_") || entry.name === "__tests__") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listActiveSourceFiles(full));
    } else if (/\.(vue|css)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe("High-Refresh (165Hz) GPU Compositing & Live-Stream Smoothness Guards", () => {
  it("contains zero backdrop-filter: blur(...) rules across active Vue/CSS files", () => {
    const offenders = [];
    for (const file of listActiveSourceFiles(SRC_ROOT)) {
      const content = fs.readFileSync(file, "utf8");
      const lines = content.split(/\r?\n/);
      lines.forEach((line, idx) => {
        if (/backdrop-filter\s*:\s*blur\(/i.test(line)) {
          offenders.push(`${path.relative(SRC_ROOT, file)}:${idx + 1}: ${line.trim()}`);
        }
      });
    }
    expect(offenders).toEqual([]);
  });

  it("removes always-on infinite animations that invalidate full-screen layers during live streams", () => {
    const styleCss = fs.readFileSync(path.join(SRC_ROOT, "assets/style.css"), "utf8");
    const stockGrid = fs.readFileSync(path.join(SRC_ROOT, "components/StockGrid.vue"), "utf8");
    const historyModal = fs.readFileSync(path.join(SRC_ROOT, "components/HistoryModal.vue"), "utf8");
    const chatPanel = fs.readFileSync(path.join(SRC_ROOT, "components/ChatPanel.vue"), "utf8");
    const dashboard = fs.readFileSync(path.join(SRC_ROOT, "components/Dashboard.vue"), "utf8");
    const shippingMgr = fs.readFileSync(path.join(SRC_ROOT, "components/ShippingManager.vue"), "utf8");

    expect(styleCss).not.toMatch(/\.status-led\.ok\s*\{[^}]*infinite/);
    expect(styleCss).not.toMatch(/\.status-dot\.online\s*\{[^}]*infinite/);
    expect(styleCss).not.toMatch(/\.ds-overdue\s*\{[^}]*infinite/);
    expect(chatPanel).not.toMatch(/\.chat-live-pill\s+\.pulse-dot\s*\{[^}]*infinite/);
    expect(stockGrid).not.toMatch(/\.mini-shimmer\s*\{[^}]*infinite/);
    expect(historyModal).not.toMatch(/\.mini-shimmer\s*\{[^}]*infinite/);
    expect(dashboard).not.toMatch(/\.shimmer\s*\{[^}]*infinite/);
    expect(shippingMgr).not.toMatch(/\.cd-overdue\s*\{[^}]*infinite/);
    expect(shippingMgr).not.toMatch(/\.cd-red\s*\{[^}]*infinite/);
  });

  it("avoids document.body subtree MutationObservers and deep stockData watcher in live/history modals", () => {
    const stockGrid = fs.readFileSync(path.join(SRC_ROOT, "components/StockGrid.vue"), "utf8");
    const historyModal = fs.readFileSync(path.join(SRC_ROOT, "components/HistoryModal.vue"), "utf8");

    expect(stockGrid).not.toContain("observer.observe(document.body");
    expect(historyModal).not.toContain("observer.observe(document.body");
    expect(stockGrid).toContain("didDestroy:");
    expect(historyModal).toContain("didDestroy:");
    expect(stockGrid).not.toMatch(/watch\(\s*\(\)\s*=>\s*stockStore\.stockData[\s\S]*?\{\s*deep:\s*true\s*\}/);
  });

  it("tightens oversized modal box-shadow blur radii (>= 80px)", () => {
    const filesToCheck = [
      "assets/style.css",
      "components/HistoryModal.vue",
      "components/ShippingManager.vue",
      "components/PhoneticManager.vue",
      "components/ChangelogModal.vue",
    ];
    for (const rel of filesToCheck) {
      const content = fs.readFileSync(path.join(SRC_ROOT, rel), "utf8");
      expect(content, `${rel} still has >=80px shadow blur`).not.toMatch(
        /0\s+\d+px\s+(?:8\d|9\d|1\d\d)px\s+rgba/
      );
    }
  });
});
