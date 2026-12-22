#!/usr/bin/env python3
"""
Generate a senior-friendly, extra-large-text 2500x843 px LINE Rich Menu image
for Manowzab (ร้านมะนาวแซ่บ) with 3 bold, high-contrast buttons:
  1. ดูไลฟ์สด (กดเข้าดูที่นี่)
  2. ค่าส่ง กติกา (โอน 40 • ปลายทาง 50)
  3. ดูย้อนหลัง (เอฟย้อนหลัง / ฝากของ)

Outputs: assets/rich-menu.png (exact 2500x843 px, < 1 MB for LINE Messaging API)
"""

from __future__ import annotations

import os
import subprocess
import tempfile
from pathlib import Path
from PIL import Image

WIDTH = 2500
HEIGHT = 843

RICH_MENU_HTML = """<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 2500px;
    height: 843px;
    overflow: hidden;
    font-family: 'Anuphan', 'Kanit', 'Leelawadee UI', 'Tahoma', sans-serif;
    background: #f1f5f9;
  }
  .grid {
    display: flex;
    width: 2500px;
    height: 843px;
    padding: 22px;
    gap: 24px;
    align-items: stretch;
  }
  .card {
    flex: 1;
    background: #ffffff;
    border-radius: 40px;
    border: 10px solid #cbd5e1;
    box-shadow: 0 12px 24px rgba(15, 23, 42, 0.10);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: 36px 24px 36px;
    text-align: center;
  }
  .card.live   { border-color: #dc2626; background: linear-gradient(180deg, #fff5f5 0%, #ffffff 48%); }
  .card.ship   { border-color: #d97706; background: linear-gradient(180deg, #fffbeb 0%, #ffffff 48%); }
  .card.replay { border-color: #4d7c0f; background: linear-gradient(180deg, #f7fee7 0%, #ffffff 48%); }

  .icon-wrap {
    width: 210px;
    height: 210px;
    border-radius: 999px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .live .icon-wrap   { background: #dc2626; box-shadow: 0 10px 24px rgba(220, 38, 38, 0.30); }
  .ship .icon-wrap   { background: #d97706; box-shadow: 0 10px 24px rgba(217, 119, 6, 0.30); }
  .replay .icon-wrap { background: #4d7c0f; box-shadow: 0 10px 24px rgba(77, 124, 15, 0.30); }

  .title {
    font-size: 112px;
    font-weight: 800;
    color: #0f172a;
    line-height: 1.08;
    letter-spacing: -0.5px;
  }
  .ship .title   { font-size: 104px; }
  .replay .title { font-size: 104px; }

  .sub-pill {
    width: 100%;
    padding: 24px 18px;
    border-radius: 26px;
    color: #ffffff;
    font-size: 56px;
    font-weight: 800;
    line-height: 1.1;
    letter-spacing: 0.2px;
  }
  .live .sub-pill   { background: #dc2626; }
  .ship .sub-pill   { background: #b45309; font-size: 52px; }
  .replay .sub-pill { background: #4d7c0f; font-size: 50px; }
</style>
</head>
<body>
  <div class="grid">
    <!-- Button 1: Watch Live -->
    <div class="card live">
      <div class="icon-wrap">
        <svg width="124" height="124" viewBox="0 0 124 124" fill="none">
          <polygon points="44,24 44,100 102,62" fill="#FFFFFF"/>
        </svg>
      </div>
      <div class="title">ดูไลฟ์สด</div>
      <div class="sub-pill">กดเข้าดูที่นี่</div>
    </div>

    <!-- Button 2: Shipping & Rules -->
    <div class="card ship">
      <div class="icon-wrap">
        <svg width="124" height="124" viewBox="0 0 124 124" fill="none">
          <rect x="18" y="42" width="88" height="64" rx="12" fill="#FFFFFF"/>
          <rect x="10" y="24" width="104" height="24" rx="8" fill="#FEF3C7"/>
          <rect x="52" y="24" width="20" height="44" rx="4" fill="#B45309"/>
        </svg>
      </div>
      <div class="title">ค่าส่ง กติกา</div>
      <div class="sub-pill">โอน 40 • ปลายทาง 50</div>
    </div>

    <!-- Button 3: Replay / Hold -->
    <div class="card replay">
      <div class="icon-wrap">
        <svg width="124" height="124" viewBox="0 0 124 124" fill="none">
          <path d="M40 48V38C40 25.8 49.8 16 62 16C74.2 16 84 25.8 84 38V48" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round"/>
          <rect x="20" y="44" width="84" height="64" rx="14" fill="#FFFFFF"/>
          <circle cx="62" cy="76" r="12" fill="#4D7C0F"/>
        </svg>
      </div>
      <div class="title">ดูย้อนหลัง</div>
      <div class="sub-pill">เอฟย้อนหลัง / ฝากของ</div>
    </div>
  </div>
</body>
</html>
"""


def find_edge() -> str | None:
    candidates = [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    ]
    for path in candidates:
        if os.path.exists(path):
            return path
    return None


def render_with_edge(edge_path: str, out_path: Path) -> bool:
    with tempfile.TemporaryDirectory() as tmp:
        html_path = Path(tmp) / "rich-menu.html"
        raw_png = Path(tmp) / "raw.png"
        html_path.write_text(RICH_MENU_HTML, encoding="utf-8")

        cmd = [
            edge_path,
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            "--force-device-scale-factor=1",
            f"--window-size={WIDTH},{HEIGHT}",
            f"--screenshot={raw_png}",
            html_path.as_uri(),
        ]
        res = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=30,
        )
        if res.returncode != 0 or not raw_png.exists():
            return False

        with Image.open(raw_png) as img:
            rgb = img.convert("RGB")
            if rgb.size != (WIDTH, HEIGHT):
                rgb = rgb.crop((0, 0, min(rgb.width, WIDTH), min(rgb.height, HEIGHT)))
                if rgb.size != (WIDTH, HEIGHT):
                    rgb = rgb.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)
            rgb.save(out_path, format="PNG", optimize=True)
        return True


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    out_path = root / "assets" / "rich-menu.png"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    edge = find_edge()
    if edge and render_with_edge(edge, out_path):
        size_kb = out_path.stat().st_size / 1024
        print(f"Generated {out_path} via Edge DirectWrite ({WIDTH}x{HEIGHT}px, {size_kb:.1f} KB)")
        return

    raise RuntimeError("Could not render Rich Menu image via Edge headless.")


if __name__ == "__main__":
    main()
