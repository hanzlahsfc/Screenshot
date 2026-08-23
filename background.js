const SHOT_PREFIX = "shot:";
const MAX_STORED_SHOTS = 5;
let busy = false;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function captureVisible(windowId) {
  return new Promise((resolve, reject) => {
    chrome.tabs.captureVisibleTab(windowId, { format: "png" }, (dataUrl) => {
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else resolve(dataUrl);
    });
  });
}

async function captureVisibleWithRetry(windowId, maxAttempts = 6) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await captureVisible(windowId);
    } catch (e) {
      const quota = /max calls per second|MAX_CAPTURE_VISIBLE_TAB_CALLS_PER_SECOND/i.test(
        e.message || ""
      );
      if (quota && attempt < maxAttempts) {
        await sleep(1000);
      } else {
        throw e;
      }
    }
  }
}

function sendToTab(tabId, message) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, message, (res) => {
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else resolve(res);
    });
  });
}

async function ensureContentScript(tabId) {
  try {
    await sendToTab(tabId, { type: "PING" });
  } catch {
    await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
    await sleep(80);
  }
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) throw new Error("No active tab found");
  return tab;
}

async function blobToDataUrl(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
  }
  return "data:image/png;base64," + btoa(bin);
}

async function stitch(slices, dpr, cssWidth, cssHeight) {
  const bitmaps = [];
  for (const s of slices) {
    const blob = await (await fetch(s.dataUrl)).blob();
    bitmaps.push({ y: s.y, bitmap: await createImageBitmap(blob) });
  }
  const width = Math.round(cssWidth * dpr);
  const height = Math.max(Math.round(cssHeight * dpr), bitmaps[0].bitmap.height);
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < bitmaps.length; i++) {
    const { y, bitmap } = bitmaps[i];
    const isLast = i === bitmaps.length - 1;
    if (isLast && y > 0) {
      ctx.drawImage(bitmap, 0, height - bitmap.height);
    } else {
      ctx.drawImage(bitmap, 0, Math.round(y * dpr));
    }
  }
  for (const b of bitmaps) b.bitmap.close();
  return canvas.convertToBlob({ type: "image/png" });
}

async function saveShot(dataUrl, width, height) {
  const id = `shot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await chrome.storage.local.set({
    [SHOT_PREFIX + id]: { dataUrl, width, height, createdAt: Date.now() },
  });
  const all = await chrome.storage.local.get(null);
  const keys = Object.keys(all)
    .filter((k) => k.startsWith(SHOT_PREFIX))
    .sort((a, b) => (all[a].createdAt || 0) - (all[b].createdAt || 0));
  while (keys.length > MAX_STORED_SHOTS) {
    await chrome.storage.local.remove(keys.shift());
  }
  return id;
}

async function openViewer(id) {
  await chrome.tabs.create({ url: chrome.runtime.getURL(`viewer.html?id=${id}`) });
}

async function doVisible() {
  const tab = await getActiveTab();
  const dataUrl = await captureVisible(tab.windowId);
  const blob = await (await fetch(dataUrl)).blob();
  const bmp = await createImageBitmap(blob);
  const id = await saveShot(dataUrl, bmp.width, bmp.height);
  bmp.close();
  await openViewer(id);
}

async function doFull() {
  const tab = await getActiveTab();
  if (!tab.url || /^(chrome|edge|about|devtools|view-source|chrome-extension):/i.test(tab.url)) {
    throw new Error("This page cannot be captured");
  }
  await ensureContentScript(tab.id);
  const meta = await sendToTab(tab.id, { type: "PREPARE" });
  const vh = Math.max(50, meta.viewportHeight);
  const positions = [];
  for (let y = 0; y < meta.scrollHeight; y += vh) positions.push(y);
  const lastPos = Math.max(0, meta.scrollHeight - meta.viewportHeight);
  if (!positions.length) positions.push(0);
  if (positions[positions.length - 1] !== lastPos) positions.push(lastPos);

  await sendToTab(tab.id, { type: "SHOW_OVERLAY" }).catch(() => {});
  const slices = [];
  try {
    for (let i = 0; i < positions.length; i++) {
      const y = positions[i];
      const r = await sendToTab(tab.id, { type: "SCROLL", y });
      await sleep(650);
      sendToTab(tab.id, {
        type: "SET_PROGRESS",
        text: `Capturing full page\u2026 ${i + 1}/${positions.length}`,
      }).catch(() => {});
      const dataUrl = await captureVisibleWithRetry(tab.windowId);
      slices.push({ y: r && typeof r.actual === "number" ? r.actual : y, dataUrl });
    }
  } finally {
    await sendToTab(tab.id, { type: "RESTORE" }).catch(() => {});
  }

  slices.sort((a, b) => a.y - b.y);
  const deduped = slices.filter((s, i) => i === 0 || s.y !== slices[i - 1].y);
  const blob = await stitch(deduped, meta.dpr, meta.viewportWidth, meta.scrollHeight);
  const dataUrl = await blobToDataUrl(blob);
  const bmp = await createImageBitmap(blob);
  const id = await saveShot(dataUrl, bmp.width, bmp.height);
  bmp.close();
  await openViewer(id);
}

function flashBadge(text) {
  chrome.action.setBadgeText({ text });
  setTimeout(() => chrome.action.setBadgeText({ text: "" }), 2500);
}

async function run(kind) {
  if (kind !== "full" && kind !== "visible") throw new Error("Unknown request");
  if (busy) throw new Error("A capture is already in progress");
  busy = true;
  try {
    if (kind === "full") await doFull();
    else await doVisible();
  } catch (e) {
    flashBadge("!");
    throw e;
  } finally {
    busy = false;
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  run(msg && msg.type === "CAPTURE_FULL" ? "full" : "visible")
    .then(() => sendResponse({ ok: true }))
    .catch((e) => sendResponse({ ok: false, error: e.message }));
  return true;
});

chrome.commands.onCommand.addListener((command) => {
  run(command === "capture-full" ? "full" : command === "capture-visible" ? "visible" : null).catch(
    () => {}
  );
});
