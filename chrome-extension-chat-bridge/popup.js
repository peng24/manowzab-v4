const statusBadge = document.getElementById("status-badge");
const boardStatus = document.getElementById("board-status");
const ytStatus = document.getElementById("yt-status");
const sentCountEl = document.getElementById("sent-count");
const resetBtn = document.getElementById("reset-btn");
const modeButtons = Array.from(document.querySelectorAll(".mode-btn"));

function render(status) {
  if (!status) return;
  const ack = status.lastWebappAck;
  const hasManowzab = (status.manowzabTabCount || 0) > 0;
  const crossTag = status.crossProfile ? " (ข้ามโปรไฟล์)" : "";

  statusBadge.classList.remove("badge-ok", "badge-warn", "badge-err");
  if (hasManowzab && ack && !ack.needsBoard) {
    statusBadge.classList.add("badge-ok");
    statusBadge.textContent = status.crossProfile ? "ข้ามโปรไฟล์ ✓" : "พร้อมส่ง ✓";
    boardStatus.textContent = ack.isConnected
      ? `${ack.currentVideoId} (API หลัก)`
      : `${ack.currentVideoId}${crossTag}`;
  } else if (hasManowzab) {
    statusBadge.classList.add("badge-warn");
    statusBadge.textContent = "รอเปิดกระดาน";
    boardStatus.textContent = "กรุณาเปิดกระดานสำรอง";
  } else if (status.relayOnline) {
    statusBadge.classList.add("badge-warn");
    statusBadge.textContent = "Relay พร้อม";
    boardStatus.textContent = "รอเปิดแท็บ Manowzab";
  } else {
    statusBadge.classList.add("badge-err");
    statusBadge.textContent = "ไม่พบแท็บเว็บ";
    boardStatus.textContent = "เปิด Relay หากคนละโปรไฟล์";
  }

  ytStatus.textContent =
    status.ytTabCount > 0 ? `เปิดอยู่ ${status.ytTabCount} แท็บ` : "ยังไม่เปิดแชท YouTube";

  sentCountEl.textContent = String(status.sentCount || 0);

  modeButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-mode") === status.mode);
  });
}

function refresh() {
  chrome.runtime.sendMessage({ type: "GET_STATUS" }, (status) => {
    if (!chrome.runtime.lastError && status) {
      render(status);
    }
  });
}

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const mode = btn.getAttribute("data-mode");
    chrome.runtime.sendMessage({ type: "SET_MODE", mode }, (status) => {
      if (!chrome.runtime.lastError && status) render(status);
    });
  });
});

resetBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "RESET_COUNT" }, (status) => {
    if (!chrome.runtime.lastError && status) render(status);
  });
});

refresh();
