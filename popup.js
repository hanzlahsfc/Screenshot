const statusEl = document.getElementById("status");

function send(type) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type }, (res) => {
      void chrome.runtime.lastError;
      resolve(res || { ok: false, error: "Background did not respond" });
    });
  });
}

async function start(type, label) {
  statusEl.className = "status";
  statusEl.textContent = label;
  const res = await send(type);
  if (res.ok) {
    window.close();
  } else {
    statusEl.className = "status err";
    statusEl.textContent = res.error;
  }
}

document.getElementById("btnFull").addEventListener("click", () =>
  start("CAPTURE_FULL", "Capturing full page\u2026")
);
document.getElementById("btnVisible").addEventListener("click", () =>
  start("CAPTURE_VISIBLE", "Capturing\u2026")
);
