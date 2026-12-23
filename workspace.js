(() => {
  "use strict";
  const IMAGE_API_URL = "https://hello-world-curly-water-4b09.ribbaobrien.workers.dev/generate";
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
  const generate = document.getElementById("studioGenerate");
  const status = document.getElementById("studioStatus");
  const image = document.getElementById("workspaceResultImage");
  const empty = document.getElementById("workspaceEmptyPreview");
  const loading = document.getElementById("workspaceLoading");
  const download = document.getElementById("workspaceDownload");
  let currentBlob = null;
  let currentUrl = null;
  const setStatus = (message, error = false) => {
    status.textContent = message;
    status.classList.toggle("error", error);
  };

  document.querySelectorAll("[data-prompt]").forEach((chip) => {
    chip.addEventListener("click", () => {
      prompt.value = chip.dataset.prompt || "";
      prompt.focus();
    });
  });

  async function saveToLibrary(blob, description) {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open("pixel-dream-library", 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains("creations")) {
          const store = database.createObjectStore("creations", { keyPath: "id" });
          store.createIndex("createdAt", "createdAt");
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Could not open your library."));
    });
    await new Promise((resolve, reject) => {
      const tx = db.transaction("creations", "readwrite");
      tx.objectStore("creations").put({
        id: (crypto.randomUUID ? crypto.randomUUID() : "pd-" + Date.now()),
        blob, title: description.slice(0, 90) || "Pixel Dream creation",
        prompt: description, mode: "wallpaper", size: "1024x1536",
        createdAt: Date.now(), favorite: false
      });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error || new Error("Could not save your image."));
    });
    db.close();
  }

  generate?.addEventListener("click", async () => {
    const description = prompt.value.trim();
    if (!description) {
      prompt.focus();
      setStatus("Describe the image you want to create first.", true);
      return;
    }
    const token = window.pixelDreamTurnstile?.getToken("imageChallenge");
    if (!token) {
      setStatus("Complete the Cloudflare security check before generating.", true);
      return;
    }
    generate.disabled = true;
    loading.hidden = false;
    empty.hidden = true;
    setStatus("Connecting securely to Pixel Dream's image generator…");
    try {
      const response = await fetch(IMAGE_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: description.slice(0, 700) + ", high quality, carefully composed, no watermark",
          size: "1024x1536",
          turnstileToken: token
        })
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        throw new Error(detail || "Image generation failed (" + response.status + ").");
      }
      const blob = await response.blob();
      if (!blob.type.startsWith("image/")) throw new Error("The secure image service returned an unexpected response.");
      currentBlob = blob;
      if (currentUrl) URL.revokeObjectURL(currentUrl);
      currentUrl = URL.createObjectURL(blob);
      image.src = currentUrl;
      image.hidden = false;
      download.disabled = false;
      try {
        await saveToLibrary(blob, description);
        document.getElementById("workspaceSaveStatus").textContent = "Saved to My creations on this device.";
        setStatus("Your image is ready and saved to My creations. ✨");
        renderRecentCreations();
      } catch (saveError) {
        document.getElementById("workspaceSaveStatus").textContent = "Image created; library save failed. Download a backup.";
        setStatus("Your image is ready, but local saving failed: " + saveError.message, true);
      }
    } catch (error) {
      empty.hidden = false;
      setStatus(error.message || "Something went wrong. Please try again.", true);
    } finally {
      loading.hidden = true;
      generate.disabled = false;
      window.pixelDreamTurnstile?.reset("imageChallenge");
    }
  });

  download?.addEventListener("click", () => {
    if (!currentBlob) return;
    const url = URL.createObjectURL(currentBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "pixel-dream-creation.png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  async function renderRecentCreations() {
    const gallery = document.getElementById("recentCreations");
    if (!gallery || !("indexedDB" in window)) return;
    const request = indexedDB.open("pixel-dream-library", 1);
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("creations")) { db.close(); return; }
      const read = db.transaction("creations", "readonly").objectStore("creations").getAll();
      read.onsuccess = () => {
        const items = (read.result || []).sort((a,b) => b.createdAt - a.createdAt).slice(0,3);
        gallery.replaceChildren();
        if (!items.length) {
          const emptyCard = document.createElement("div");
          emptyCard.className = "task-empty";
          emptyCard.textContent = "Your saved images from this device will appear here.";
          gallery.append(emptyCard);
          db.close();
          return;
        }
        items.forEach((item) => {
          const card = document.createElement("article");
          card.className = "recent-card";
          const thumb = document.createElement("img");
          thumb.src = URL.createObjectURL(item.blob);
          thumb.alt = item.title || "Saved creation";
          const copy = document.createElement("div");
          const title = document.createElement("strong");
          title.textContent = item.title || "Untitled creation";
          const date = document.createElement("small");
          date.textContent = new Date(item.createdAt).toLocaleDateString();
          copy.append(title, date);
          card.append(thumb, copy);
          gallery.append(card);
        });
        db.close();
      };
      read.onerror = () => db.close();
    };
  }
  renderRecentCreations();
  window.addEventListener("beforeunload", () => { if (currentUrl) URL.revokeObjectURL(currentUrl); });
})();