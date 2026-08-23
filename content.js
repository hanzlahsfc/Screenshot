(() => {
  if (window.__shotExtLoaded) return;
  window.__shotExtLoaded = true;

  let overlay = null;
  let savedScroll = 0;
  let prevScrollBehavior = "";

  const ensureOverlay = () => {
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.textContent = "Capturing full page\u2026";
      Object.assign(overlay.style, {
        position: "fixed",
        top: "16px",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: "2147483647",
        background: "rgba(15,23,42,.92)",
        color: "#fff",
        padding: "10px 20px",
        borderRadius: "999px",
        font: "600 13px system-ui, sans-serif",
        boxShadow: "0 6px 24px rgba(0,0,0,.35)",
        pointerEvents: "none",
      });
      (document.body || document.documentElement).appendChild(overlay);
    }
  };

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    switch (msg.type) {
      case "PING":
        sendResponse({ ok: true });
        break;
      case "PREPARE":
        savedScroll = window.scrollY;
        prevScrollBehavior = document.documentElement.style.scrollBehavior;
        document.documentElement.style.scrollBehavior = "auto";
        document.querySelectorAll("img[loading='lazy']").forEach((img) => {
          img.loading = "eager";
        });
        window.scrollTo(0, 0);
        sendResponse({
          dpr: window.devicePixelRatio || 1,
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
          scrollWidth: Math.max(document.documentElement.scrollWidth, window.innerWidth),
          scrollHeight: Math.max(
            document.documentElement.scrollHeight,
            document.body ? document.body.scrollHeight : 0,
            window.innerHeight
          ),
        });
        break;
      case "SHOW_OVERLAY":
        ensureOverlay();
        sendResponse({ ok: true });
        break;
      case "SET_PROGRESS":
        if (overlay) overlay.textContent = msg.text;
        sendResponse({ ok: true });
        break;
      case "SCROLL":
        window.scrollTo(0, msg.y);
        sendResponse({ ok: true, actual: window.scrollY });
        break;
      case "RESTORE":
        if (overlay) {
          overlay.remove();
          overlay = null;
        }
        document.documentElement.style.scrollBehavior = prevScrollBehavior;
        window.scrollTo(0, savedScroll);
        sendResponse({ ok: true });
        break;
      default:
        sendResponse({ ok: false });
    }
  });
})();
