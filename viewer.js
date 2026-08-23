const params = new URLSearchParams(location.search);
const id = params.get("id");
const key = "shot:" + id;

const imgEl = document.getElementById("shot");
const infoEl = document.getElementById("info");
const toastEl = document.getElementById("toast");

let dataUrl = null;

function fail(text) {
  document.querySelector("main").innerHTML = "";
  const div = document.createElement("div");
  div.id = "msg";
  div.textContent = text;
  document.body.appendChild(div);
}

let toastTimer = null;
function toast(text, isError) {
  toastEl.textContent = text;
  toastEl.className = "show" + (isError ? " error" : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toastEl.className = isError ? "error" : ""), 2200);
}

async function load() {
  if (!id) return fail("No screenshot specified.");
  const data = (await chrome.storage.local.get(key))[key];
  if (!data) return fail("Screenshot expired or not found. Take a new one.");
  dataUrl = data.dataUrl;
  imgEl.src = dataUrl;
  infoEl.textContent = `${data.width} \u00d7 ${data.height} px`;
}

async function copyImage() {
  if (!dataUrl) return;
  try {
    const blob = await (await fetch(dataUrl)).blob();
    await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
    toast("Copied to clipboard");
  } catch (e) {
    toast("Copy failed: " + e.message, true);
  }
}

function download() {
  if (!dataUrl) return;
  const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = `screenshot-${ts}.png`;
  a.click();
  toast("Downloading\u2026");
}

document.getElementById("btnCopy").addEventListener("click", copyImage);
document.getElementById("btnDownload").addEventListener("click", download);
document.getElementById("btnNewTab").addEventListener("click", () => {
  if (dataUrl) chrome.tabs.create({ url: dataUrl });
});
imgEl.addEventListener("click", () => document.body.classList.toggle("natural"));

load();
