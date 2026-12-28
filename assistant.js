(() => {
  const API_URL = "https://hello-world-curly-water-4b09.ribbaobrien.workers.dev/assistant";
  const launcher = document.getElementById("pdAssistantLauncher");
  const panel = document.getElementById("pdAssistantPanel");
  const close = document.getElementById("pdAssistantClose");
  const form = document.getElementById("pdAssistantForm");
  const input = document.getElementById("pdAssistantInput");
  const send = document.getElementById("pdAssistantSend");
  const messages = document.getElementById("pdAssistantMessages");
  const status = document.getElementById("pdAssistantStatus");
  if (!launcher || !panel || !form || !input || !messages) return;
  const history = [];
  let busy = false;

  function setOpen(open) {
    panel.hidden = !open;
    launcher.setAttribute("aria-expanded", String(open));
    if (open) input.focus();
    else launcher.focus();
  }
  function getRequestHistory() {
    const recent = history.slice(-8);
    let totalCharacters = recent.reduce((total, item) => total + item.content.length, 0);
    // Match the Worker’s 12,000-character aggregate history limit. Remove
    // complete oldest turns so long conversations remain usable without
    // sending oversized requests.
    while (recent.length > 1 && totalCharacters > 12000) {
      const removed = recent.splice(0, Math.min(2, recent.length));
      totalCharacters -= removed.reduce((total, item) => total + item.content.length, 0);
    }
    return recent;
  }

  function addMessage(role, content) {
    const node = document.createElement("article");
    node.className = "pd-assistant-message " + role;
    node.textContent = content;
    messages.appendChild(node);
    messages.scrollTop = messages.scrollHeight;
  }
  launcher.addEventListener("click", () => setOpen(panel.hidden));
  close?.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !panel.hidden) setOpen(false);
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message || busy) return;
    const token = window.pixelDreamTurnstile?.getToken("assistantChallenge");
    if (!token) {
      status.textContent = "Complete the Cloudflare security check above before sending.";
      status.classList.add("error");
      return;
    }
    busy = true;
    send.disabled = true;
    input.disabled = true;
    status.textContent = "Pixel Dream Assistant is thinking…";
    status.classList.remove("error");
    addMessage("user",message);
    input.value = "";
    try {
      const response = await fetch(API_URL,{
        method:"POST",
        headers:{"Content-Type":"application/json","Accept":"application/json"},
        body:JSON.stringify({message,history:getRequestHistory(),workspaceId:(document.querySelector('.workspace-tab[aria-selected="true"]')?.getAttribute("aria-controls") || "createWorkspace"),turnstileToken:token})
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The assistant is unavailable. Please try again.");
      const reply = typeof result.reply === "string" ? result.reply : "";
      if (!reply) throw new Error("The assistant returned an empty reply. Please try again.");
      addMessage("assistant",reply);
      history.push({role:"user",content:message},{role:"assistant",content:reply});
      while (history.length > 8) history.shift();
      status.textContent = "Helpful answers from Pixel Dream AI. Please verify important information.";
    } catch (error) {
      addMessage("assistant",error.message || "Something went wrong. Please try again.");
      status.textContent = "Message not completed. Check your connection and security check, then try again.";
      status.classList.add("error");
    } finally {
      window.pixelDreamTurnstile?.reset("assistantChallenge");
      busy = false;
      send.disabled = false;
      input.disabled = false;
      input.focus();
    }
  });
})();