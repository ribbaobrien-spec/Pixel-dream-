(() => {
  "use strict";
  const button = document.getElementById("mobileMenu");
  const sidebar = document.getElementById("sidebar");
  if (button && sidebar) {
    button.addEventListener("click", () => {
      const open = sidebar.classList.toggle("open");
      button.setAttribute("aria-expanded", String(open));
      button.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    document.addEventListener("click", (event) => {
      if (window.innerWidth <= 720 && sidebar.classList.contains("open") &&
          !sidebar.contains(event.target) && !button.contains(event.target)) {
        sidebar.classList.remove("open");
        button.setAttribute("aria-expanded", "false");
      }
    });
  }

  const prompt = document.getElementById("studioPrompt");
  document.querySelectorAll("[data-prompt]").forEach((chip) => {
    chip.addEventListener("click", () => {
      prompt.value = chip.dataset.prompt || "";
      prompt.focus();
    });
  });
  document.getElementById("studioGenerate")?.addEventListener("click", () => {
    const value = prompt.value.trim();
    if (!value) {
      prompt.focus();
      prompt.setCustomValidity("Describe your image before continuing.");
      prompt.reportValidity();
      prompt.setCustomValidity("");
      return;
    }
    window.location.href = "./index.html?workspace=create&pdPrompt=" + encodeURIComponent(value);
  });

  const gallery = document.getElementById("recentCreations");
  if (!gallery || !("indexedDB" in window)) return;
  const request = indexedDB.open("pixel-dream-library", 1);
  request.onsuccess = () => {
    const db = request.result;
    if (!db.objectStoreNames.contains("creations")) { db.close(); return; }
    const read = db.transaction("creations", "readonly").objectStore("creations").getAll();
    read.onsuccess = () => {
      const items = (read.result || []).sort((a,b) => b.createdAt - a.createdAt).slice(0,3);
      if (!items.length) { db.close(); return; }
      gallery.replaceChildren();
      items.forEach((item) => {
        const card = document.createElement("article");
        card.className = "recent-card";
        const image = document.createElement("img");
        image.src = URL.createObjectURL(item.blob);
        image.alt = item.title || "Saved creation";
        const copy = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = item.title || "Untitled creation";
        const meta = document.createElement("small");
        meta.textContent = new Date(item.createdAt).toLocaleDateString();
        copy.append(title, meta);
        card.append(image, copy);
        gallery.append(card);
      });
      db.close();
    };
    read.onerror = () => db.close();
  };
})();