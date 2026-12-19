const promptInput = document.getElementById("prompt");
const studioPrompt = new URLSearchParams(window.location.search).get("pdPrompt");
if (studioPrompt && promptInput) promptInput.value = studioPrompt.slice(0, 700);
const styleSelect = document.getElementById("style");
const sizeSelect = document.getElementById("size");
const wallpaperMood = document.getElementById("wallpaperMood");
const wallpaperComposition = document.getElementById("wallpaperComposition");
const generateButton = document.getElementById("generate");
const resultImage = document.getElementById("resultImage");
const emptyPreview = document.getElementById("emptyPreview");
const emptyTitle = document.getElementById("emptyTitle");
const emptyHint = document.getElementById("emptyHint");
const loadingOverlay = document.getElementById("loadingOverlay");
const loadingText = document.getElementById("loadingText");
const statusBox = document.getElementById("status");
const downloadButton = document.getElementById("download");
const newTabButton = document.getElementById("newTab");
const studioGrid = document.getElementById("studioGrid");
const wallpaperTab = document.getElementById("wallpaperTab");
const logoTab = document.getElementById("logoTab");
const adTab = document.getElementById("adTab");
const wallpaperOptions = document.getElementById("wallpaperOptions");
const logoOptions = document.getElementById("logoOptions");
const adOptions = document.getElementById("adOptions");
const panelTitle = document.getElementById("panelTitle");
const modeTabs = [wallpaperTab, logoTab, adTab];

// The API key stays in the Cloudflare Worker secret; the browser calls only this endpoint.
const IMAGE_API_URL = "https://hello-world-curly-water-4b09.ribbaobrien.workers.dev/generate";

let activeMode = "wallpaper";
let currentImageUrl = null;
let currentObjectUrl = null;

const dimensions = {
  phone: "1024x1536",
  tablet: "1024x1536",
  desktop: "1536x1024",
  square: "1024x1024"
};

document.querySelectorAll(".chip[data-prompt]").forEach((chip) => {
  chip.addEventListener("click", () => {
    promptInput.value = chip.dataset.prompt;
    promptInput.focus();
  });
});

document.getElementById("polishWallpaperPrompt")?.addEventListener("click", () => {
  const original = promptInput.value.trim().replace(/\s+/g, " ").replace(/[.!?]*$/, "");
  if (!original) {
    setStatus("Write your wallpaper idea first, then ask the Prompt Assistant to improve it.", true);
    promptInput.focus();
    return;
  }

  // Guided prompt assistance runs in the browser: no extra API request or charge.
  const style = styleSelect.selectedOptions[0]?.textContent.trim() || "Digital art";
  const mood = wallpaperMood.selectedOptions[0]?.textContent.trim() || "Calm and peaceful";
  const composition = wallpaperComposition.value;
  const format = sizeSelect.selectedOptions[0]?.textContent.trim() || "Phone · Portrait";
  const guidance = [
    "Visual style: " + style,
    "Mood: " + mood,
    "Composition: " + composition,
    "Format: " + format,
    "Use a clear focal subject, intentional lighting, balanced detail and a clean, polished finish."
  ];
  const additions = guidance.filter((part) => !original.toLowerCase().includes(part.toLowerCase()));
  // Keep the user's original idea intact and add only complete guidance
  // sentences that fit the Worker-supported prompt limit.
  let polished = original.slice(0, 700);
  for (const part of additions) {
    const candidate = polished ? polished + ". " + part : part;
    if (candidate.length > 700) continue;
    polished = candidate;
  }
  promptInput.value = polished;
  const hint = document.getElementById("wallpaperPromptHint");
  hint.textContent = "Prompt Assistant added your selected style, mood, composition and format. Review the prompt before generating.";
  setStatus("Your prompt has been improved locally. No extra AI request was made.");
  promptInput.focus();
});

function setStatus(message, isError = false) {
  statusBox.textContent = message;
  statusBox.classList.toggle("error", isError);
}

function clearPreview() {
  if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
  currentObjectUrl = null;
  currentImageUrl = null;
  resultImage.removeAttribute("src");
  resultImage.hidden = true;
  emptyPreview.hidden = false;
  downloadButton.disabled = true;
  newTabButton.disabled = true;
}

function setMode(mode) {
  activeMode = mode;
  const isLogo = mode === "logo";
  const isAd = mode === "ad";
  wallpaperTab.setAttribute("aria-selected", String(!isLogo && !isAd));
  logoTab.setAttribute("aria-selected", String(isLogo));
  adTab.setAttribute("aria-selected", String(isAd));
  wallpaperOptions.hidden = isLogo || isAd;
  logoOptions.hidden = !isLogo;
  adOptions.hidden = !isAd;
  studioGrid.classList.toggle("logo-mode", isLogo || isAd);
  panelTitle.textContent = isLogo ? "Design your business logo" : isAd ? "Create a marketing campaign visual" : "Describe your dream";
  const action = isLogo ? "logo" : isAd ? "marketing creative" : "wallpaper";
  generateButton.innerHTML = '<span>✦</span> Generate my ' + action + ' <span class="arrow">→</span>';
  emptyTitle.innerHTML = isLogo ? "Your new brand<br>starts here." : isAd ? "Your next campaign<br>starts here." : "Your next favourite<br>wallpaper starts here.";
  emptyHint.textContent = isLogo ? "Add your details and create a logo idea" : isAd ? "Describe your offer and create a campaign visual" : "Write a prompt and hit generate";
  resultImage.alt = isLogo ? "Your generated business logo" : isAd ? "Your generated marketing creative" : "Your generated AI wallpaper";
  loadingText.textContent = isLogo ? "Designing your logo…" : isAd ? "Creating your campaign visual…" : "Dreaming up your wallpaper…";
  downloadButton.textContent = isLogo ? "↓ Download logo" : isAd ? "↓ Download campaign visual" : "↓ Download wallpaper";
  setStatus(isLogo ? "Choose your business details, then create a logo." : isAd ? "Add your campaign details, then create a marketing visual." : "");
  clearPreview();
}

modeTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    if (generateButton.disabled) return;
    setMode(tab === logoTab ? "logo" : tab === adTab ? "ad" : "wallpaper");
  });
});

function setLoading(isLoading) {
  generateButton.disabled = isLoading;
  modeTabs.forEach((tab) => { tab.disabled = isLoading; });
  const action = activeMode === "logo" ? "logo" : activeMode === "ad" ? "marketing creative" : "wallpaper";
  generateButton.innerHTML = isLoading
    ? `<span>✦</span> Creating your ${action}…`
    : `<span>✦</span> Generate my ${action} <span class="arrow">→</span>`;
  loadingText.textContent = activeMode === "logo" ? "Designing your logo…" : activeMode === "ad" ? "Creating your campaign visual…" : "Dreaming up your wallpaper…";
  loadingOverlay.hidden = !isLoading;
}

function buildLogoPrompt() {
  const name = document.getElementById("businessName").value.trim();
  const tagline = document.getElementById("tagline").value.trim();
  const industry = document.getElementById("industry").value;
  const logoStyle = document.getElementById("logoStyle").value;
  const colors = document.getElementById("logoColors").value;
  const taglineText = tagline ? `Include the tagline exactly as “${tagline}”.` : "Do not add a tagline.";
  return `Design a polished, original business logo for “${name}” in the ${industry} industry. Show the business name exactly as “${name}”. ${taglineText} Use a ${logoStyle} design style and ${colors}. Create a simple memorable symbol paired with the name, with clear readable lettering and a balanced layout. Flat graphic design, centered on a plain white background. Logo only: no mockup, no extra words, no watermark.`;
}

function buildAdPrompt() {
  const name = document.getElementById("adBusinessName").value.trim();
  const product = document.getElementById("adProduct").value.trim();
  const audience = document.getElementById("adAudience").value.trim();
  const offer = document.getElementById("adOffer").value.trim();
  const platform = document.getElementById("adPlatform").value;
  const visualStyle = document.getElementById("adVisualStyle").value;
  return `Create a polished advertising campaign visual for the brand “${name}”. Feature: ${product}. Target audience: ${audience || "general customers"}. Campaign message: ${offer || "discover the product"}. Format: ${platform}. Art direction: ${visualStyle}. Make the product or service the clear visual focus, with strong hierarchy, attractive composition, professional lighting, and a cohesive brand feel. Do not invent prices, claims, contact details, or guarantees. Avoid tiny or garbled lettering; leave clean space where accurate copy can be added later. No watermark.`;
}

generateButton.addEventListener("click", async () => {
  let fullPrompt;
  let imageSize;

  if (activeMode === "logo") {
    const name = document.getElementById("businessName").value.trim();
    if (!name) {
      setStatus("Enter your business name to create a logo.", true);
      document.getElementById("businessName").focus();
      return;
    }
    fullPrompt = buildLogoPrompt();
    imageSize = "1024x1024";
  } else if (activeMode === "ad") {
    const name = document.getElementById("adBusinessName").value.trim();
    const product = document.getElementById("adProduct").value.trim();
    if (!name || !product) {
      setStatus("Enter your brand name and product or service to create a campaign visual.", true);
      (!name ? document.getElementById("adBusinessName") : document.getElementById("adProduct")).focus();
      return;
    }
    fullPrompt = buildAdPrompt();
    const format = document.getElementById("adPlatform").value;
    imageSize = format.includes("2:3") ? "1024x1536" : format.includes("16:9") ? "1536x1024" : "1024x1024";
  } else {
    const prompt = promptInput.value.trim();
    if (!prompt) {
      setStatus("Add a description of the wallpaper you want.", true);
      promptInput.focus();
      return;
    }
    const mood = wallpaperMood?.value || "balanced and atmospheric";
    const composition = wallpaperComposition?.value || "balanced wallpaper composition";
    const screen = sizeSelect.value === "desktop" ? "landscape desktop wallpaper" : sizeSelect.value === "square" ? "square wallpaper" : sizeSelect.value === "tablet" ? "portrait tablet wallpaper" : "portrait phone wallpaper";
    fullPrompt = `${prompt.slice(0, 430)}, ${styleSelect.value}, ${mood} mood, ${composition}, designed as a ${screen}, high quality, no text, no watermark`;
    imageSize = dimensions[sizeSelect.value];
  }

  const turnstileToken = window.pixelDreamTurnstile?.getToken("imageChallenge");
  if (!turnstileToken) {
    setStatus(
      window.turnstile
        ? "Complete the Cloudflare security check above. If it stays on “Verifying…”, check your connection and reload the page."
        : "The Cloudflare security check is still loading. Wait a moment, then try again.",
      true
    );
    return;
  }

  setLoading(true);
  setStatus("Connecting to the AI image generator…");

  try {
    const response = await fetch(IMAGE_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: fullPrompt,
        size: imageSize,
        turnstileToken
      })
    });

    if (!response.ok) {
      const details = await response.text().catch(() => "");
      throw new Error(details || `Image generation failed (${response.status}).`);
    }

    const blob = await response.blob();
    if (!blob.type.startsWith("image/")) {
      throw new Error("The image service returned an unexpected response.");
    }
    if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = URL.createObjectURL(blob);
    currentImageUrl = currentObjectUrl;
    window.pixelDreamStudio?.saveCreation({blob, prompt:fullPrompt, mode:activeMode, size:imageSize});
    resultImage.src = currentObjectUrl;
    resultImage.hidden = false;
    emptyPreview.hidden = true;
    downloadButton.disabled = false;
    newTabButton.disabled = false;
    setStatus(activeMode === "logo" ? "Your logo idea is ready. Download it to keep it! ✨" : activeMode === "ad" ? "Your campaign visual is ready. Review the image and any lettering before publishing. ✨" : "Your wallpaper is ready. Enjoy your new screen! ✨");
  } catch (error) {
    setStatus(error.message || "Something went wrong. Please try again.", true);
  } finally {
    window.pixelDreamTurnstile?.reset("imageChallenge");
    setLoading(false);
  }
});

downloadButton.addEventListener("click", () => {
  if (!currentImageUrl) return;
  const link = document.createElement("a");
  link.href = currentImageUrl;
  link.download = document.getElementById("personalPhotoInput")?.files?.[0] ? "my-personal-photo-wallpaper." + (document.getElementById("personalPhotoInput").files[0].type.split("/")[1] || "jpg") : activeMode === "logo" ? "pixel-dream-business-logo.png" : activeMode === "ad" ? "pixel-dream-marketing-creative.png" : "pixel-dream-wallpaper.png";
  document.body.appendChild(link);
  link.click();
  link.remove();
});

newTabButton.addEventListener("click", () => {
  if (currentImageUrl) window.open(currentImageUrl, "_blank", "noopener");
});

// Touch-friendly logo drawing studio. Canvas export is local and does not call the AI service.
(() => {
  const canvas=document.getElementById("logoDrawCanvas");
  const color=document.getElementById("logoDrawColor");
  const size=document.getElementById("logoDrawSize");
  const eraser=document.getElementById("logoEraser");
  const status=document.getElementById("logoDrawStatus");
  const save=document.getElementById("logoSaveDrawing");
  if(!canvas||!color||!size||!eraser||!status||!save)return;
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.lineCap="round";ctx.lineJoin="round";
  let drawing=false,erase=false,hasMarks=false,last=null;
  const point=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};};
  const down=e=>{e.preventDefault();drawing=true;last=point(e);canvas.setPointerCapture?.(e.pointerId);ctx.beginPath();ctx.arc(last.x,last.y,Math.max(1,Number(size.value)*canvas.width/canvas.clientWidth/2),0,Math.PI*2);ctx.fillStyle=erase?"#ffffff":color.value;ctx.fill();hasMarks=true;};
  const move=e=>{if(!drawing)return;e.preventDefault();const p=point(e);ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.strokeStyle=erase?"#ffffff":color.value;ctx.lineWidth=Number(size.value)*canvas.width/canvas.clientWidth;ctx.stroke();last=p;hasMarks=true;};
  const up=()=>{drawing=false;last=null;};
  canvas.addEventListener("pointerdown",down);canvas.addEventListener("pointermove",move);canvas.addEventListener("pointerup",up);canvas.addEventListener("pointercancel",up);canvas.addEventListener("lostpointercapture",up);
  eraser.addEventListener("click",()=>{erase=!erase;eraser.setAttribute("aria-pressed",String(erase));eraser.textContent=erase?"Eraser on":"Eraser";});
  document.getElementById("logoClear")?.addEventListener("click",()=>{ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);hasMarks=false;status.textContent="Canvas cleared. Start a fresh logo.";});
  document.getElementById("logoAddText")?.addEventListener("click",()=>{const value=document.getElementById("logoDrawText").value.trim();if(!value){status.textContent="Type a brand name first.";return;}ctx.save();ctx.fillStyle=color.value;ctx.font="bold 76px Arial, sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(value,canvas.width/2,canvas.height/2,canvas.width-100);ctx.restore();hasMarks=true;status.textContent="Text added to your logo. You can keep drawing.";});
  save.addEventListener("click",()=>{if(!hasMarks){status.textContent="Draw something or add text before saving.";return;}canvas.toBlob(blob=>{if(!blob){status.textContent="Could not export the drawing. Please try again.";return;}if(currentObjectUrl)URL.revokeObjectURL(currentObjectUrl);currentObjectUrl=URL.createObjectURL(blob);currentImageUrl=currentObjectUrl;activeMode="logo";resultImage.src=currentObjectUrl;resultImage.alt="Your hand-drawn logo";resultImage.style.objectFit="contain";resultImage.hidden=false;emptyPreview.hidden=true;downloadButton.disabled=false;newTabButton.disabled=false;downloadButton.textContent="↓ Download logo";setStatus("Your hand-drawn logo is ready to download.");status.textContent="Logo saved as a PNG preview. It is also added to My Studio on this device.";window.pixelDreamStudio?.saveCreation({blob,prompt:"Hand-drawn logo",mode:"logo",size:"1200x800"});},"image/png");});
})();

// Personal photo wallpaper: local-only processing, preview, fit control and download.
(() => {
  const input = document.getElementById("personalPhotoInput");
  const fit = document.getElementById("personalPhotoFit");
  const status = document.getElementById("personalPhotoStatus");
  if (!input || !fit || !status) return;
  input.addEventListener("change", () => {
    const file = input.files && input.files[0];
    if (!file) return;
    if (!["image/jpeg","image/png","image/webp","image/avif"].includes(file.type)) {
      status.textContent = "Choose a JPG, PNG, WebP or AVIF photo.";
      status.classList.add("error"); input.value = ""; return;
    }
    if (file.size > 15 * 1024 * 1024) {
      status.textContent = "That photo is larger than 15 MB. Choose a smaller image.";
      status.classList.add("error"); input.value = ""; return;
    }
    if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = URL.createObjectURL(file);
    currentImageUrl = currentObjectUrl;
    activeMode = "wallpaper";
    resultImage.src = currentObjectUrl;
    resultImage.alt = "Your personal photo wallpaper";
    resultImage.style.objectFit = fit.value;
    resultImage.hidden = false;
    emptyPreview.hidden = true;
    downloadButton.disabled = false;
    newTabButton.disabled = false;
    downloadButton.textContent = "↓ Download my wallpaper";
    status.classList.remove("error");
    status.textContent = "Your photo is ready. Choose how it fits, then download your wallpaper. Your original photo stays on this device.";
    setStatus("Personal photo wallpaper ready. Your photo was not sent to the AI service.");
    window.pixelDreamStudio?.saveCreation({blob:file, prompt:"Personal photo wallpaper", mode:"wallpaper", size:"original"});
  });
  fit.addEventListener("change", () => {
    resultImage.style.objectFit = fit.value;
  });
})();

document.getElementById("phoneClock").textContent = new Intl.DateTimeFormat([], {
  hour: "2-digit", minute: "2-digit", hour12: false
}).format(new Date());
document.querySelector(".phone-date").textContent = new Intl.DateTimeFormat([], {
  weekday: "long", month: "long", day: "numeric"
}).format(new Date());

// Pixel Dream workspace menu: accessible tab navigation and deep links.
(() => {
  const tabs = Array.from(document.querySelectorAll('.workspace-tab[role="tab"][aria-controls]'));
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));
  if (!tabs.length || tabs.some((tab, index) => !panels[index])) return;

  const activateWorkspace = (selectedTab, { focus = false, updateHash = true } = {}) => {
    const selectedIndex = tabs.indexOf(selectedTab);
    if (selectedIndex < 0) return;

    tabs.forEach((tab, index) => {
      const active = index === selectedIndex;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[index].hidden = !active;
    });

    if (updateHash) {
      const panelId = selectedTab.getAttribute("aria-controls");
      const hash = panelId === "createWorkspace" ? "" : "#" + panelId;
      history.replaceState(null, "", location.pathname + location.search + hash);
    }
    if (focus) selectedTab.focus();
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activateWorkspace(tab));
    tab.addEventListener("keydown", (event) => {
      let nextIndex;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;
      else return;
      event.preventDefault();
      activateWorkspace(tabs[nextIndex], { focus: true });
    });
  });

  const requestedPanel = location.hash.slice(1);
  const requestedTab = tabs.find((tab) => tab.getAttribute("aria-controls") === requestedPanel);
  const initialTab = requestedTab || tabs.find((tab) => tab.getAttribute("aria-selected") === "true") || tabs[0];
  activateWorkspace(initialTab, { updateHash: false });
})();


// Responsive sidebar drawer for phones and tablets.
(() => {
  const toggle = document.getElementById("menuToggle");
  const backdrop = document.getElementById("sidebarBackdrop");
  const sidebar = document.getElementById("pixelDreamSidebar");
  if (!toggle || !backdrop || !sidebar) return;
  const close = () => {
    document.body.classList.remove("sidebar-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open navigation");
  };
  toggle.addEventListener("click", () => {
    const open = document.body.classList.toggle("sidebar-open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  });
  backdrop.addEventListener("click", close);
  sidebar.querySelectorAll(".workspace-tab").forEach(tab => tab.addEventListener("click", close));
  document.addEventListener("keydown", event => { if (event.key === "Escape") close(); });
})();


// Desktop sidebar collapse control. Mobile continues to use the slide-in drawer.
(() => {
  const button = document.getElementById("sidebarCollapse");
  if (!button) return;
  button.addEventListener("click", () => {
    const collapsed = document.body.classList.toggle("sidebar-collapsed");
    button.setAttribute("aria-expanded", String(!collapsed));
    button.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
    button.title = collapsed ? "Expand sidebar" : "Collapse sidebar";
    const label = button.querySelector(".collapse-label");
    if (label) label.textContent = collapsed ? "Expand menu" : "Collapse menu";
  });
})();


// Sidebar destinations and utility panels.
(() => {
  const sidebar = document.getElementById("pixelDreamSidebar");
  const dialog = document.getElementById("sidebarInfoDialog");
  const title = document.getElementById("sidebarInfoTitle");
  const copy = document.getElementById("sidebarInfoText");
  const closeDrawer = () => {
    document.body.classList.remove("sidebar-open");
    const toggle = document.getElementById("menuToggle");
    if (toggle) { toggle.setAttribute("aria-expanded","false"); toggle.setAttribute("aria-label","Open navigation"); }
  };
  const info = {
    settings: ["Settings","Pixel Dream settings will appear here as account, display and privacy controls are introduced. Your secure image-generation connection remains on the Cloudflare Worker."],
    help: ["Help","Use Create to generate wallpapers, logos and campaign visuals. Company Exchange is for business swap offers. Ideas & Chat is for sharing feedback. My Studio, Video Studio and Marketplace contain your creative workspace tools."],
    about: ["About Pixel Dream","Pixel Dream is an AI creative studio for making visual ideas, exploring business opportunities and building a creative community. Your satisfaction, our honor."]
  };
  sidebar?.querySelectorAll("[data-open-tab]").forEach(button => button.addEventListener("click", () => {
    const target = document.getElementById(button.dataset.openTab);
    if (target) target.click();
    closeDrawer();
  }));
  sidebar?.querySelectorAll("[data-info]").forEach(button => button.addEventListener("click", () => {
    const item = info[button.dataset.info];
    if (!item || !dialog) return;
    title.textContent = item[0]; copy.textContent = item[1]; dialog.hidden = false;
    document.getElementById("sidebarInfoClose")?.focus();
  }));
  const closeInfo = () => { if (dialog) dialog.hidden = true; };
  document.getElementById("sidebarInfoClose")?.addEventListener("click", closeInfo);
  document.getElementById("sidebarInfoDone")?.addEventListener("click", closeInfo);
  dialog?.addEventListener("click", event => { if (event.target === dialog) closeInfo(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeInfo(); });
})();

// Home advertising showcase actions.
(() => {
  const createTab=document.getElementById("createWorkspaceTab");
  const openCreate=(mode) => {
    createTab?.click();
    if(mode==="ad") document.getElementById("adTab")?.click();
    else if(mode==="logo") document.getElementById("logoTab")?.click();
    else document.getElementById("wallpaperTab")?.click();
    window.scrollTo({top:0,behavior:"smooth"});
  };
  document.getElementById("homeCreateButton")?.addEventListener("click",()=>openCreate("wallpaper"));
  document.getElementById("homeExploreButton")?.addEventListener("click",()=>openCreate("wallpaper"));
  document.querySelectorAll("[data-home-mode]").forEach(button=>button.addEventListener("click",()=>openCreate(button.dataset.homeMode)));
})();

// Allow links from the multimodal workspace to open the matching existing Pixel Dream panel.
(() => {
  const requested = new URLSearchParams(window.location.search).get("workspace");
  const tabs = {
    create: "createWorkspaceTab",
    editor: "imageEditorWorkspaceTab",
    library: "studioWorkspaceTab",
    video: "videoWorkspaceTab",
    marketplace: "marketplaceWorkspaceTab"
  };
  const tabId = tabs[requested];
  if (tabId) document.getElementById(tabId)?.click();
})();


// Launch tools from the embedded multimodal dashboard while staying inside the app.
document.querySelectorAll("[data-home-open-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    const tab = document.getElementById(button.dataset.homeOpenTab);
    if (tab) {
      tab.click();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });
});
