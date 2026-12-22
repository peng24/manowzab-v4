#!/usr/bin/env python3
"""
Sync real customer nicknames from Manowzab v4 Firebase RTDB
(`nicknames`, `delivery_customers`, `address_book`) into the
Cloudflare Worker autocomplete catalog (`PUT /api/nicknames`).

Usage:
  npm run nicknames:sync
"""

from __future__ import annotations

import json
import os
import sys
import urllib.request
from http.cookiejar import CookieJar
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
CAPTURE_AI_DIR = ROOT_DIR.parent.parent / "live-product-capture-ai"
WORKER_URL = "https://manowzab-line-oa.peng24.workers.dev"
USER_AGENT = "ManowzabNicknameSync/1.0"


def load_env(path: Path) -> dict[str, str]:
    env: dict[str, str] = {}
    if not path.exists():
        return env
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def fetch_firebase_nicknames() -> list[str]:
    prev_cwd = os.getcwd()
    try:
        os.chdir(CAPTURE_AI_DIR)
        sys.path.insert(0, str(CAPTURE_AI_DIR))
        from src.services.firebase_sync import FirebaseSync  # type: ignore

        sync = FirebaseSync()
        if not sync.ensure_token():
            raise RuntimeError("Firebase authentication failed (check live-product-capture-ai/config/firebase_auth.json)")

        names: set[str] = set()

        def add_name(val: object) -> None:
            if not isinstance(val, str):
                return
            cleaned = " ".join(val.strip().split())
            if cleaned and not cleaned.startswith("@") and len(cleaned) <= 40:
                names.add(cleaned)

        for node in ("nicknames", "delivery_customers", "address_book"):
            resp = sync._rtdb_request("GET", node, timeout=20)
            if resp is None or resp.status_code != 200:
                continue
            data = resp.json()
            if not isinstance(data, dict):
                continue
            for _uid, entry in data.items():
                if isinstance(entry, str):
                    add_name(entry)
                elif isinstance(entry, dict):
                    for field in ("nick", "nickname", "displayName", "name", "customerName"):
                        add_name(entry.get(field))

        return sorted(names)
    finally:
        os.chdir(prev_cwd)


def upload_to_worker(nicknames: list[str], admin_pin: str) -> int:
    jar = CookieJar()
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))

    login_req = urllib.request.Request(
        f"{WORKER_URL}/api/login",
        data=json.dumps({"pin": admin_pin}).encode("utf-8"),
        headers={"Content-Type": "application/json", "User-Agent": USER_AGENT},
        method="POST",
    )
    with opener.open(login_req, timeout=15) as resp:
        if resp.status != 200:
            raise RuntimeError(f"Admin login failed: HTTP {resp.status}")

    put_req = urllib.request.Request(
        f"{WORKER_URL}/api/nicknames",
        data=json.dumps({"nicknames": nicknames}).encode("utf-8"),
        headers={"Content-Type": "application/json", "User-Agent": USER_AGENT},
        method="PUT",
    )
    with opener.open(put_req, timeout=20) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
        return int(payload.get("count", 0))


def main() -> None:
    env = load_env(ROOT_DIR / ".env")
    admin_pin = env.get("ADMIN_PIN", "")
    if not admin_pin:
        raise RuntimeError("Missing ADMIN_PIN in line-oa-worker/.env")

    print("1) Fetching customer nicknames from Firebase RTDB...")
    nicknames = fetch_firebase_nicknames()
    print(f"   Found {len(nicknames)} unique customer nicknames.")

    print("2) Uploading autocomplete catalog to Cloudflare Worker...")
    saved_count = upload_to_worker(nicknames, admin_pin)
    print(f"   ✅ Synced {saved_count} nicknames to {WORKER_URL}/api/nicknames")


if __name__ == "__main__":
    main()
