(() => {
  "use strict";
  const DB_NAME = "pixel-dream-library";
  const STORE = "creations";
  const DRAFTS_KEY = "pixel-dream-marketplace-drafts-v1";
  const form = document.getElementById("marketplaceProductForm");
  if (!form) return;
  const assetSelect = document.getElementById("marketAsset");
  const list = document.getElementById("marketplaceProductList");
  const status = document.getElementById("marketplaceStatus");
  const urls = new Set();
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[char]));
  const setStatus = (message, isError = false) => {
    status.textContent = message;
    status.classList.toggle("error", isError);
  };
  const readCreations = () => new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) return reject(new Error("This browser does not support the saved creation library."));
    const request = indexedDB.open(DB_NAME, 1);
    request.onerror = () => reject(request.error || new Error("Could not open your saved creations."));
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) { db.close(); resolve([]); return; }
      const read = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
      read.onsuccess = () => { db.close(); resolve(read.result || []); };
      read.onerror = () => { db.close(); reject(read.error || new Error("Could not read your saved creations.")); };
    };
  });
  const readDrafts = () => {
    try {
      const value = JSON.parse(localStorage.getItem(DRAFTS_KEY) || "[]");
      return Array.isArray(value) ? value : [];
    } catch { return []; }
  };
  const writeDrafts = (drafts) => localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
  const clearUrls = () => { for (const url of urls) URL.revokeObjectURL(url); urls.clear(); };
  let creations = [];
  async function refresh() {
    clearUrls();
    try {
      creations = await readCreations();
      assetSelect.innerHTML = '<option value="">Choose a saved creation…</option>' +
        creations.slice().sort((a,b) => b.createdAt - a.createdAt).map((item) =>
          '<option value="' + escapeHtml(item.id) + '">' +
          escapeHtml(String(item.title || "Untitled creation").slice(0,80)) + ' · ' +
          escapeHtml(item.mode || "image") + '</option>'
        ).join("");
      if (!creations.length) {
        assetSelect.innerHTML = '<option value="">No saved creations yet — create one in My Studio</option>';
      }
      renderDrafts();
    } catch (error) {
      assetSelect.innerHTML = '<option value="">Saved library unavailable</option>';
      setStatus(error.message || "Could not load saved creations.", true);
    }
  }
  function renderDrafts() {
    clearUrls();
    const drafts = readDrafts();
    if (!drafts.length) {
      list.innerHTML = '<div class="listing-message">No product drafts yet. Select a saved creation and prepare your first product.</div>';
      return;
    }
    list.innerHTML = drafts.slice().sort((a,b) => b.createdAt - a.createdAt).map((draft) => {
      const source = creations.find((item) => item.id === draft.assetId);
      const imageUrl = source?.blob ? URL.createObjectURL(source.blob) : "";
      if (imageUrl) urls.add(imageUrl);
      return '<article class="market-product-card">' +
        (imageUrl ? '<img src="' + imageUrl + '" alt="Private preview of ' + escapeHtml(draft.title) + '">' :
          '<div class="listing-message">Original asset is no longer in this device library.</div>') +
        '<div class="market-product-body"><div class="market-product-title">' + escapeHtml(draft.title) + '</div>' +
        '<div class="market-product-meta">' + escapeHtml(draft.category) + ' · Private draft</div>' +
        '<div class="market-product-price">KSh ' + Number(draft.price).toLocaleString("en-KE") + '</div>' +
        '<p class="market-product-description">' + escapeHtml(draft.description) + '</p>' +
        '<div class="market-product-actions">' +
        '<button type="button" data-download="' + escapeHtml(draft.id) + '">Download PNG</button>' +
        '<button type="button" data-delete="' + escapeHtml(draft.id) + '">Delete</button>' +
        '</div></div></article>';
    }).join("");
  }
  assetSelect.addEventListener("change", () => {
    const source = creations.find((item) => item.id === assetSelect.value);
    if (source && !document.getElementById("marketTitle").value.trim()) {
      document.getElementById("marketTitle").value = String(source.title || "My digital artwork").slice(0,80);
    }
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const source = creations.find((item) => item.id === assetSelect.value);
    const title = document.getElementById("marketTitle").value.trim();
    const category = document.getElementById("marketCategory").value;
    const price = Number(document.getElementById("marketPrice").value);
    const description = document.getElementById("marketDescription").value.trim();
    if (!source) return setStatus("Choose an image from your saved creations first.", true);
    if (!title || title.length > 80 || !description || description.length > 500 ||
        !Number.isSafeInteger(price) || price < 1 || price > 1000000) {
      return setStatus("Enter a title, description and whole-number price from KSh 1 to KSh 1,000,000.", true);
    }
    try {
      const drafts = readDrafts();
      drafts.push({id:crypto.randomUUID(),assetId:source.id,title,category,price,description,createdAt:Date.now()});
      writeDrafts(drafts);
      form.reset();
      setStatus("Product draft saved privately on this device. It has not been published and no payment was taken.");
      renderDrafts();
    } catch {
      setStatus("Could not save this product draft in your browser storage.", true);
    }
  });
  list.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const drafts = readDrafts();
    const draft = drafts.find((item) => item.id === (button.dataset.download || button.dataset.delete));
    if (!draft) return;
    if (button.dataset.delete) {
      if (!confirm("Delete this private product draft? The original saved creation will remain in My Studio.")) return;
      writeDrafts(drafts.filter((item) => item.id !== draft.id));
      renderDrafts();
      setStatus("Product draft deleted. Your original creation is unchanged.");
    } else if (button.dataset.download) {
      const source = creations.find((item) => item.id === draft.assetId);
      if (!source?.blob) return setStatus("The original image is no longer in your saved library.", true);
      const url = URL.createObjectURL(source.blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = (draft.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"") || "pixel-dream-product") + ".png";
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  });
  document.getElementById("refreshMarketProducts").addEventListener("click", refresh);
  document.getElementById("openMarketplaceFromStudio").addEventListener("click", () => {
    document.getElementById("marketplaceWorkspaceTab").click();
  });
  document.getElementById("marketplaceWorkspaceTab").addEventListener("click", refresh);
  document.getElementById("studioWorkspaceTab").addEventListener("click", () => {
    if (!document.getElementById("marketplaceWorkspace").hidden) refresh();
  });
  refresh();
})();