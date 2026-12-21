(() => {
  "use strict";
  const DB_NAME = "pixel-dream-video-library";
  const STORE = "videos";
  const MAX_BYTES = 100 * 1024 * 1024;
  const fileInput = document.getElementById("videoFile");
  const preview = document.getElementById("videoPreview");
  const previewEmpty = document.getElementById("videoPreviewEmpty");
  const status = document.getElementById("videoStatus");
  const saveButton = document.getElementById("saveVideo");
  const gallery = document.getElementById("videoGallery");
  const searchInput = document.getElementById("videoSearch");
  const sortSelect = document.getElementById("videoSort");
  const libraryCount = document.getElementById("videoLibraryCount");
  const storageUsage = document.getElementById("videoStorageUsage");
  const homepageToggle = document.getElementById("homepageVideoToggle");
  const backdrop = document.getElementById("homepageVideoBackdrop");
  const backgroundVideo = document.getElementById("homepageBackgroundVideo");
  let selectedFile = null;
  let selectedUrl = null;
  let backgroundUrl = null;
  const urls = new Set();

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("This browser does not support local video storage."));
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "id" });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Could not open your video library."));
    });
  }
  async function withStore(mode, action) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => { db.close(); resolve(request?.result); };
      tx.onerror = () => { db.close(); reject(tx.error || new Error("Video library operation failed.")); };
      tx.onabort = () => { db.close(); reject(tx.error || new Error("Video library operation was cancelled.")); };
    });
  }
  const getAll = () => withStore("readonly", store => store.getAll());
  const put = item => withStore("readwrite", store => store.put(item));
  const remove = id => withStore("readwrite", store => store.delete(id));
  const createId = () => (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")\n    ? crypto.randomUUID()\n    : "pd-video-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);\n  const safeName = name => String(name || "Pixel Dream video").replace(/[<>\u0000-\u001f]/g, "").slice(0, 90);
  const formatBytes = bytes => { if (!Number.isFinite(bytes) || bytes < 0) return "Size unavailable"; const units = ["B", "KB", "MB", "GB"]; let value = bytes, unit = 0; while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit++; } return `${value.toFixed(unit ? 1 : 0)} ${units[unit]}`; };
  const formatDuration = seconds => { if (!Number.isFinite(seconds) || seconds < 0) return "Duration unavailable"; const total = Math.floor(seconds); const hours = Math.floor(total / 3600); const minutes = Math.floor((total % 3600) / 60); const secs = total % 60; return hours ? `${hours}:${String(minutes).padStart(2,"0")}:${String(secs).padStart(2,"0")}` : `${minutes}:${String(secs).padStart(2,"0")}`; };

  function clearSelectedPreview() {
    if (selectedUrl) URL.revokeObjectURL(selectedUrl);
    selectedUrl = null;
    selectedFile = null;
    preview.pause();
    preview.removeAttribute("src");
    preview.load();
    preview.hidden = true;
    previewEmpty.hidden = false;
    saveButton.disabled = true;
    homepageToggle.disabled = true;
    homepageToggle.checked = false;
    status.textContent = "Select a video to preview it here.";
  }
  fileInput.addEventListener("change", () => {
    clearSelectedPreview();
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const validType = ["video/mp4", "video/webm", "video/ogg"].includes(file.type) || /\.(mp4|webm|ogv)$/i.test(file.name);
    if (!validType) { status.textContent = "Please choose an MP4, WebM, or OGG video."; return; }
    if (file.size > MAX_BYTES) { status.textContent = "This video is larger than 100 MB. Choose a smaller file."; return; }
    if (file.size === 0) { status.textContent = "This video file is empty. Choose another file."; return; }
    selectedFile = file;
    selectedUrl = URL.createObjectURL(file);
    preview.src = selectedUrl;
    preview.hidden = false;
    previewEmpty.hidden = true;
    saveButton.disabled = false;
    homepageToggle.disabled = false;
    const showDetails = () => { status.textContent = `Ready · ${formatBytes(file.size)} · ${formatDuration(preview.duration)}. Preview it, then save it to your private library on this device.`; };
    preview.addEventListener("loadedmetadata", showDetails, { once: true });
    status.textContent = `Video selected · ${formatBytes(file.size)}. Reading video details…`;
  });
  homepageToggle.addEventListener("change", () => {
    if (!selectedUrl) return;
    if (homepageToggle.checked) {
      if (backgroundUrl) URL.revokeObjectURL(backgroundUrl);
      backgroundUrl = URL.createObjectURL(selectedFile);
      backgroundVideo.src = backgroundUrl;
      backdrop.classList.add("is-active");
      backgroundVideo.play().catch(() => { status.textContent = "Tap play on the preview first; this browser blocked background autoplay."; });
    } else {
      backdrop.classList.remove("is-active");
      backgroundVideo.pause();
      backgroundVideo.removeAttribute("src");
      backgroundVideo.load();
      if (backgroundUrl) URL.revokeObjectURL(backgroundUrl);
      backgroundUrl = null;
    }
  });
  saveButton.addEventListener("click", async () => {
    if (!selectedFile) return;
    saveButton.disabled = true;
    try {
      await put({ id: createId(), name: safeName(selectedFile.name), type: selectedFile.type, blob: selectedFile, createdAt: Date.now() });
      status.textContent = "Saved on this device. Your video is not uploaded to a server.";
      await refresh();
    } catch (error) {
      status.textContent = error.message || "Could not save this video. Check available device storage.";
    } finally { saveButton.disabled = false; }
  });

  async function updateStorageUsage(items) {
    if (!storageUsage) return;
    const savedBytes = items.reduce((sum, item) => sum + (item.blob?.size || 0), 0);
    const savedText = formatBytes(savedBytes);
    if (!navigator.storage?.estimate) {
      storageUsage.textContent = `Videos use ${savedText} on this device. Browser storage quota details are unavailable.`;
      return;
    }
    try {
      const estimate = await navigator.storage.estimate();
      const quota = Number.isFinite(estimate.quota) ? estimate.quota : 0;
      const usage = Number.isFinite(estimate.usage) ? estimate.usage : 0;
      const percent = quota > 0 ? Math.min(100, Math.round(usage / quota * 100)) : null;
      storageUsage.textContent = quota
        ? `Your videos: ${savedText} · Browser storage: ${formatBytes(usage)} of ${formatBytes(quota)} used (${percent}%). Other websites and browser data may share this space.`
        : `Your videos use ${savedText} on this device.`;
      storageUsage.classList.toggle("is-storage-warning", percent !== null && percent >= 85);
    } catch {
      storageUsage.textContent = `Your videos use ${savedText} on this device. Storage estimate unavailable.`;
    }
  }

  async function refresh() {
    try {
      const items = await getAll();
      updateStorageUsage(items);
      const query = (searchInput?.value || "").trim().toLowerCase();
      const sort = sortSelect?.value || "newest";
      const filtered = items.filter(item => String(item.name || "").toLowerCase().includes(query));
      filtered.sort((a, b) => {
        if (sort === "oldest") return a.createdAt - b.createdAt;
        if (sort === "name") return String(a.name || "").localeCompare(String(b.name || ""));
        if (sort === "largest") return (b.blob?.size || 0) - (a.blob?.size || 0);
        return b.createdAt - a.createdAt;
      });
      if (libraryCount) libraryCount.textContent = `${filtered.length} of ${items.length} video${items.length === 1 ? "" : "s"} shown · stored on this device`;
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
      gallery.replaceChildren();
      if (!items.length || !filtered.length) {
        const empty = document.createElement("div");
        empty.className = "listing-message";
        empty.textContent = items.length ? "No videos match your search. Try another name." : "No saved videos yet. Choose a video above to get started.";
        gallery.append(empty);
        return;
      }
      filtered.forEach(item => {
        const card = document.createElement("article");
        card.className = "video-card";
        const player = document.createElement("video");
        const url = URL.createObjectURL(item.blob);
        urls.add(url);
        player.src = url;
        player.controls = true;
        player.playsInline = true;
        player.preload = "metadata";
        const body = document.createElement("div");
        body.className = "video-card-body";
        const title = document.createElement("div");
        title.className = "video-card-title";
        title.textContent = item.name;
        const meta = document.createElement("p");
        meta.className = "video-card-meta";
        meta.textContent = `${formatBytes(item.blob?.size || 0)} · Saved ${new Date(item.createdAt).toLocaleDateString()}`;
        const actions = document.createElement("div");
        actions.className = "video-card-actions";
        const download = document.createElement("button");
        download.type = "button";
        download.textContent = "Download";
        download.addEventListener("click", () => {
          const a = document.createElement("a");
          a.href = url;
          a.download = item.name || "pixel-dream-video";
          document.body.append(a); a.click(); a.remove();
        });
        const rename = document.createElement("button");
        rename.type = "button";
        rename.textContent = "Rename";
        rename.addEventListener("click", async () => {
          const nextName = window.prompt("Enter a name for this video:", item.name);
          if (nextName === null) return;
          const cleanName = safeName(nextName.trim());
          if (!cleanName) { status.textContent = "Please enter a video name."; return; }
          try { await put({ ...item, name: cleanName }); await refresh(); status.textContent = "Video renamed."; }
          catch (error) { status.textContent = error.message || "Could not rename this video."; }
        });
        const del = document.createElement("button");
        del.type = "button";
        del.textContent = "Delete";
        del.addEventListener("click", async () => {
          if (!window.confirm("Delete this video from this device?")) return;
          try { await remove(item.id); await refresh(); }
          catch (error) { status.textContent = error.message || "Could not delete this video."; }
        });
        actions.append(download, rename, del);
        body.append(title, meta, actions);
        card.append(player, body);
        gallery.append(card);
      });
    } catch (error) {
      gallery.textContent = error.message || "Video storage is unavailable in this browser.";
    }
  }
  document.getElementById("refreshVideos").addEventListener("click", refresh);
  searchInput?.addEventListener("input", refresh);
  sortSelect?.addEventListener("change", refresh);
  window.addEventListener("beforeunload", () => {
    if (selectedUrl) URL.revokeObjectURL(selectedUrl);
    if (backgroundUrl) URL.revokeObjectURL(backgroundUrl);
    for (const url of urls) URL.revokeObjectURL(url);
  });
  refresh();
})();