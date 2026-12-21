(() => {
  const SITE_KEY = "0x4AAAAAAGVnhybMYBNUectZ";
  const configs = [
    ["imageChallenge", "image-generation"],
    ["swapChallenge", "swap-post"],
    ["ideaChallenge", "idea-post"],
    ["assistantChallenge", "assistant-chat"]
  ];
  const tokens = new Map();
  const widgetIds = new Map();

  window.pixelDreamTurnstile = {
    getToken(containerId) {
      return tokens.get(containerId) || "";
    },
    reset(containerId) {
      tokens.delete(containerId);
      const widgetId = widgetIds.get(containerId);
      if (widgetId && window.turnstile) window.turnstile.reset(widgetId);
    }
  };

  window.pixelDreamTurnstileLoaded = () => {
    if (!window.turnstile) return;
    for (const [containerId, action] of configs) {
      const container = document.getElementById(containerId);
      if (!container || widgetIds.has(containerId)) continue;
      const widgetId = window.turnstile.render(container, {
        sitekey: SITE_KEY,
        theme: "dark",
        action,
        callback(token) {
          tokens.set(containerId, token);
          if (containerId === "imageChallenge") {
            const status = document.getElementById("status");
            if (status && /security check/i.test(status.textContent)) {
              status.textContent = "";
              status.classList.remove("error");
            }
          }
        },
        "expired-callback"() {
          tokens.delete(containerId);
          if (containerId === "imageChallenge") {
            const status = document.getElementById("status");
            if (status) {
              status.textContent = "The security check expired. Complete it again before generating.";
              status.classList.add("error");
            }
          }
        },
        "error-callback"() {
          tokens.delete(containerId);
          if (containerId === "imageChallenge") {
            const status = document.getElementById("status");
            if (status) {
              status.textContent = "Cloudflare could not complete the security check. Check your connection or try again.";
              status.classList.add("error");
            }
          }
        },
        "timeout-callback"() {
          tokens.delete(containerId);
          if (containerId === "imageChallenge") {
            const status = document.getElementById("status");
            if (status) {
              status.textContent = "The security check timed out. Please complete it again.";
              status.classList.add("error");
            }
          }
        }
      });
      widgetIds.set(containerId, widgetId);
    }
  };

  if (window.turnstile) window.pixelDreamTurnstileLoaded();
})();
