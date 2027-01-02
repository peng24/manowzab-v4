const heroCard = document.getElementById("hero-card");
const heroIcon = document.getElementById("hero-icon");
const heroTitle = document.getElementById("hero-title");
const heroDesc = document.getElementById("hero-desc");
const heroBoardPill = document.getElementById("hero-board-pill");
const heroBoardText = document.getElementById("hero-board-text");
const heroCta = document.getElementById("hero-cta");

const stepYt = document.getElementById("step-yt");
const stepYtSub = document.getElementById("step-yt-sub");
const stepRelay = document.getElementById("step-relay");
const stepRelaySub = document.getElementById("step-relay-sub");
const stepWeb = document.getElementById("step-web");
const stepWebSub = document.getElementById("step-web-sub");

const sentCountEl = document.getElementById("sent-count");
const lastMsgBox = document.getElementById("last-msg-box");
const lastMsgAuthor = document.getElementById("last-msg-author");
const lastMsgText = document.getElementById("last-msg-text");

const modeHint = document.getElementById("mode-hint");
const modeButtons = Array.from(document.querySelectorAll(".seg-btn"));
const resetBtn = document.getElementById("reset-btn");
const refreshBtn = document.getElementById("refresh-btn");
const openWebBtn = document.getElementById("open-web-btn");

const MODE_HINTS = {
  auto: "แชทใหม่ทุกข้อความจะไหลเข้ากระดานอัตโนมัติทันที (ไม่ใช้โควตา API)",
  click: "จะมีปุ่ม [+ ส่ง] ข้างข้อความใน YouTube กดเลือกส่งเฉพาะข้อความที่ต้องการ",
  paused: "หยุดส่งแชทชั่วคราว เหมาะตอนเปิดดูไลฟ์ช่องอื่นที่ไม่ใช่ของร้าน",
};

function setPipeState(el, state) {
  el.classList.remove("is-ok", "is-warn", "is-err", "is-wait");
  el.classList.add(`is-${state}`);
}

function render(status) {
  if (!status) return;
  const ack = status.lastWebappAck;
  const hasManowzab = (status.manowzabTabCount || 0) > 0;
  const hasBoard = hasManowzab && Boolean(ack) && !ack.needsBoard;
  const hasYt = (status.ytTabCount || 0) > 0;
  const mode = status.mode || "auto";

  // 1. 3-Step Visual Pipeline
  if (hasYt) {
    setPipeState(stepYt, "ok");
    stepYtSub.textContent = `${status.ytTabCount} แท็บ ✓`;
  } else {
    setPipeState(stepYt, "warn");
    stepYtSub.textContent = "รอเปิด";
  }

  if (status.relayOnline) {
    setPipeState(stepRelay, "ok");
    stepRelaySub.textContent = "เชื่อมแล้ว ✓";
  } else if (hasManowzab && !status.crossProfile) {
    setPipeState(stepRelay, "ok");
    stepRelaySub.textContent = "ส่งตรง ✓";
  } else {
    setPipeState(stepRelay, "err");
    stepRelaySub.textContent = "ยังไม่เปิด";
  }

  if (hasBoard) {
    setPipeState(stepWeb, "ok");
    stepWebSub.textContent = "เปิดกระดาน ✓";
  } else if (hasManowzab) {
    setPipeState(stepWeb, "warn");
    stepWebSub.textContent = "รอเปิดกระดาน";
  } else {
    setPipeState(stepWeb, "err");
    stepWebSub.textContent = "ยังไม่พบแท็บ";
  }

  // 2. Hero Status Card
  heroCard.classList.remove("state-ok", "state-warn", "state-err", "state-paused");
  heroBoardPill.classList.add("hidden");
  heroCta.classList.add("hidden");

  if (mode === "paused") {
    heroCard.classList.add("state-paused");
    heroIcon.textContent = "⏸️";
    heroTitle.textContent = "พักการส่งแชทชั่วคราว";
    heroDesc.textContent = "แชทจะยังไม่ถูกส่งเข้า Manowzab จนกว่าจะเปิดโหมดอัตโนมัติหรือคลิกส่ง";
    heroCta.classList.remove("hidden");
  } else if (hasBoard && hasYt) {
    heroCard.classList.add("state-ok");
    heroIcon.textContent = mode === "auto" ? "✅" : "🟡";
    heroTitle.textContent =
      mode === "auto"
        ? "พร้อมไลฟ์! กำลังส่งแชทอัตโนมัติ"
        : "พร้อมไลฟ์! โหมดคลิกส่งทีละข้อความ";
    heroDesc.textContent = ack?.isConnected
      ? "YouTube API หลักกำลังทำงานอยู่ (Extension พักโหมด Auto กันแชทซ้ำ)"
      : status.crossProfile
        ? "เชื่อมข้าม 2 โปรไฟล์ผ่าน Relay เรียบร้อยแล้ว"
        : "เชื่อมตรงในโปรไฟล์เดียวกันเรียบร้อยแล้ว";
    heroBoardPill.classList.remove("hidden");
    const boardLabel = ack?.liveTitle && ack.liveTitle !== "รอกระแสข้อมูล..."
      ? `${ack.currentVideoId} • ${ack.liveTitle}`
      : ack.currentVideoId;
    heroBoardText.textContent = boardLabel;
  } else if (hasBoard && !hasYt) {
    heroCard.classList.add("state-warn");
    heroIcon.textContent = "📺";
    heroTitle.textContent = "กระดานพร้อมแล้ว — รอเปิดแชท YouTube";
    heroDesc.textContent = "เปิดหน้า YouTube Studio หรือ Popout Chat เพื่อเริ่มดึงแชทสด";
    heroBoardPill.classList.remove("hidden");
    heroBoardText.textContent = ack.currentVideoId;
  } else if (hasManowzab && !hasBoard) {
    heroCard.classList.add("state-warn");
    heroIcon.textContent = "📋";
    heroTitle.textContent = "ยังไม่ได้เปิดกระดานไลฟ์คืนนี้";
    heroDesc.textContent = "ไปที่ Manowzab → กด ⚡ เครื่องมือ → เปิดกระดานสำรอง";
  } else if (status.relayOnline) {
    heroCard.classList.add("state-warn");
    heroIcon.textContent = "🌐";
    heroTitle.textContent = "Relay พร้อมแล้ว — รอเปิด Manowzab";
    heroDesc.textContent = "เปิดหน้า Manowzab Command Center ในอีกโปรไฟล์ (หรือกดปุ่ม เปิดเว็บ ↗)";
  } else {
    heroCard.classList.add("state-err");
    heroIcon.textContent = "🔌";
    heroTitle.textContent = "ยังไม่เชื่อมกับหน้า Manowzab";
    heroDesc.textContent = "หากเปิดคนละโปรไฟล์ ให้ดับเบิลคลิกไฟล์ start-chat-bridge-relay.bat";
  }

  // 3. Mode Segmented Buttons
  modeButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-mode") === mode);
  });
  modeHint.textContent = MODE_HINTS[mode] || MODE_HINTS.auto;

  // 4. Activity Counter & Last Message Preview
  sentCountEl.textContent = String(status.sentCount || 0);
  if (status.lastMessage && status.lastMessage.text) {
    lastMsgBox.classList.remove("hidden");
    lastMsgAuthor.textContent = `${status.lastMessage.authorName || "ลูกค้า"}:`;
    lastMsgText.textContent = status.lastMessage.text;
  } else {
    lastMsgBox.classList.add("hidden");
  }
}

function refresh() {
  chrome.runtime.sendMessage({ type: "GET_STATUS" }, (status) => {
    if (!chrome.runtime.lastError && status) {
      render(status);
    }
  });
}

function setMode(mode) {
  chrome.runtime.sendMessage({ type: "SET_MODE", mode }, (status) => {
    if (!chrome.runtime.lastError && status) render(status);
  });
}

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => setMode(btn.getAttribute("data-mode")));
});

heroCta.addEventListener("click", () => setMode("auto"));

resetBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "RESET_COUNT" }, (status) => {
    if (!chrome.runtime.lastError && status) render(status);
  });
});

refreshBtn.addEventListener("click", () => {
  refreshBtn.textContent = "…";
  refresh();
  setTimeout(() => {
    refreshBtn.textContent = "↻";
  }, 350);
});

openWebBtn.addEventListener("click", () => {
  chrome.tabs.create({ url: "https://peng24.github.io/manowzab-v4/" });
});

refresh();
setInterval(refresh, 2500);
