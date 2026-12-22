#!/usr/bin/env python3
"""
Generate both crisp 1200x675 px (16:9) default cover images for Manowzab LINE OA:
  1. assets/live-default.jpg   -> Bright, energetic Manowzab Live cover
  2. assets/dayoff-default.jpg -> Clean, warm Day-Off cover
And emit `src/defaultCovers.ts` with both optimized JPEGs.
"""

from __future__ import annotations

import base64
import os
import subprocess
import tempfile
from pathlib import Path
from PIL import Image

WIDTH = 1200
HEIGHT = 675

LIVE_HTML = """<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1200px;
    height: 675px;
    overflow: hidden;
    font-family: 'Anuphan', 'Kanit', 'Leelawadee UI', 'Tahoma', sans-serif;
    background: linear-gradient(135deg, #fef08a 0%, #bef264 48%, #4d7c0f 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }
  .orb-1 {
    position: absolute;
    width: 520px;
    height: 520px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 255, 255, 0.55) 0%, rgba(255, 255, 255, 0) 70%);
    top: -170px;
    left: -120px;
  }
  .orb-2 {
    position: absolute;
    width: 520px;
    height: 520px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(250, 204, 21, 0.45) 0%, rgba(250, 204, 21, 0) 70%);
    bottom: -180px;
    right: -120px;
  }
  .card {
    position: relative;
    z-index: 2;
    width: 1056px;
    padding: 50px 52px 54px;
    border-radius: 40px;
    background: rgba(255, 255, 255, 0.94);
    border: 6px solid #ffffff;
    box-shadow: 0 24px 56px rgba(20, 83, 45, 0.24);
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 18px;
  }
  .live-pill {
    display: inline-flex;
    align-items: center;
    gap: 14px;
    background: linear-gradient(135deg, #ef4444, #dc2626);
    color: #ffffff;
    font-size: 34px;
    font-weight: 800;
    padding: 12px 36px;
    border-radius: 999px;
    box-shadow: 0 10px 24px rgba(220, 38, 38, 0.30);
  }
  .live-dot {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #ffffff;
  }
  .brand-title {
    font-size: 112px;
    font-weight: 800;
    color: #14532d;
    line-height: 1.08;
    letter-spacing: -1px;
  }
  .sub {
    font-size: 40px;
    font-weight: 700;
    color: #334155;
    line-height: 1.3;
  }
  .tags {
    display: flex;
    gap: 16px;
    margin-top: 8px;
  }
  .tag {
    background: #fef9c3;
    border: 3px solid #facc15;
    color: #713f12;
    font-size: 28px;
    font-weight: 800;
    padding: 10px 26px;
    border-radius: 999px;
  }
</style>
</head>
<body>
  <div class="orb-1"></div>
  <div class="orb-2"></div>
  <div class="card">
    <div class="live-pill"><span class="live-dot"></span><span>MANOWZAB LIVE</span></div>
    <div class="brand-title">ไลฟ์สด มะนาวแซ่บ</div>
    <div class="sub">เสื้อมือสองคัดเกรด สวยคุ้ม หลักสิบ!</div>
    <div class="tags">
      <span class="tag">โอน 40฿ • ปลายทาง 50฿</span>
      <span class="tag">ฝากของรวมหลายไลฟ์ได้</span>
    </div>
  </div>
</body>
</html>
"""

DAYOFF_HTML = """<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1200px;
    height: 675px;
    overflow: hidden;
    font-family: 'Anuphan', 'Kanit', 'Leelawadee UI', 'Tahoma', sans-serif;
    background: linear-gradient(135deg, #1e293b 0%, #334155 55%, #0f172a 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }
  .glow-1 {
    position: absolute;
    width: 460px;
    height: 460px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(250, 204, 21, 0.22) 0%, rgba(250, 204, 21, 0) 70%);
    top: -120px;
    right: -80px;
  }
  .glow-2 {
    position: absolute;
    width: 420px;
    height: 420px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(132, 204, 22, 0.20) 0%, rgba(132, 204, 22, 0) 70%);
    bottom: -140px;
    left: -80px;
  }
  .card {
    position: relative;
    z-index: 2;
    width: 1060px;
    padding: 56px 52px;
    border-radius: 36px;
    background: rgba(255, 255, 255, 0.08);
    border: 3px solid rgba(254, 240, 138, 0.35);
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 22px;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    background: #facc15;
    color: #0f172a;
    font-size: 32px;
    font-weight: 800;
    padding: 12px 34px;
    border-radius: 999px;
  }
  .headline {
    font-size: 96px;
    font-weight: 800;
    color: #ffffff;
    line-height: 1.12;
    letter-spacing: -0.5px;
  }
  .sub {
    font-size: 38px;
    font-weight: 600;
    color: #e2e8f0;
    line-height: 1.35;
  }
  .brand {
    margin-top: 8px;
    font-size: 30px;
    font-weight: 700;
    color: #bef264;
  }
</style>
</head>
<body>
  <div class="glow-1"></div>
  <div class="glow-2"></div>
  <div class="card">
    <div class="pill">แจ้งข่าวจากร้านมะนาวแซ่บ</div>
    <div class="headline">วันนี้งดไลฟ์นะคะ</div>
    <div class="sub">กดดูไลฟ์ย้อนหลังและเอฟต่อได้เหมือนเดิมค่า</div>
    <div class="brand">ร้านมะนาวแซ่บ  •  เสื้อมือสองคัดเกรด</div>
  </div>
</body>
</html>
"""


def find_edge() -> str:
    for path in (
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    ):
        if os.path.exists(path):
            return path
    raise RuntimeError("Microsoft Edge not found")


def render_jpg(edge: str, html: str, out_jpg: Path) -> bytes:
    with tempfile.TemporaryDirectory() as tmp:
        html_path = Path(tmp) / "cover.html"
        raw_png = Path(tmp) / "raw.png"
        html_path.write_text(html, encoding="utf-8")

        cmd = [
            edge,
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            "--force-device-scale-factor=1",
            f"--window-size={WIDTH},{HEIGHT}",
            f"--screenshot={raw_png}",
            html_path.as_uri(),
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=30)
        if res.returncode != 0 or not raw_png.exists():
            raise RuntimeError(f"Edge render failed: {res.stderr}")

        with Image.open(raw_png) as img:
            rgb = img.convert("RGB")
            if rgb.size != (WIDTH, HEIGHT):
                rgb = rgb.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)
            rgb.save(out_jpg, format="JPEG", quality=84, optimize=True)

    return out_jpg.read_bytes()


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    assets_dir = root / "assets"
    assets_dir.mkdir(parents=True, exist_ok=True)
    edge = find_edge()

    live_bytes = render_jpg(edge, LIVE_HTML, assets_dir / "live-default.jpg")
    dayoff_bytes = render_jpg(edge, DAYOFF_HTML, assets_dir / "dayoff-default.jpg")

    out_ts = root / "src" / "defaultDayOffCover.ts"
    out_ts.write_text(
        f"// Auto-generated by scripts/generate-default-covers.py ({WIDTH}x{HEIGHT} JPEGs)\n"
        f"export const DEFAULT_LIVE_COVER_BASE64 = '{base64.b64encode(live_bytes).decode('ascii')}';\n"
        f"export const DEFAULT_DAYOFF_COVER_BASE64 = '{base64.b64encode(dayoff_bytes).decode('ascii')}';\n",
        encoding="utf-8",
    )
    print(f"live-default.jpg: {len(live_bytes)/1024:.1f} KB | dayoff-default.jpg: {len(dayoff_bytes)/1024:.1f} KB")


if __name__ == "__main__":
    main()
