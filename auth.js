(() => {
  const config = window.PIXEL_DREAM_AUTH_CONFIG || {};
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.supabaseUrl || "") &&
    typeof config.supabaseAnonKey === "string" && config.supabaseAnonKey.length > 20 &&
    !config.supabaseAnonKey.includes("YOUR_");
  let client = null, currentUser = null, modal, status, accountButton;

  function setStatus(message, error) {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("error", Boolean(error));
  }

  function buildUI() {
    accountButton = document.createElement("button");
    accountButton.className = "pd-auth-button";
    accountButton.type = "button";
    accountButton.textContent = "Sign in";
    accountButton.addEventListener("click", openModal);
    document.querySelector(".topbar")?.appendChild(accountButton);

    modal = document.createElement("div");
    modal.className = "pd-auth-modal";
    modal.hidden = true;
    modal.innerHTML = '<section class="pd-auth-card" role="dialog" aria-modal="true" aria-labelledby="pdAuthTitle"><button class="pd-auth-close" type="button" aria-label="Close">×</button><h2 id="pdAuthTitle">Your Pixel Dream account</h2><p id="pdAuthIntro">Create an account to save your AI creations and access them later.</p><form id="pdAuthForm"><label for="pdAuthEmail">EMAIL ADDRESS</label><input id="pdAuthEmail" type="email" autocomplete="email" required maxlength="254" placeholder="you@example.com"><label for="pdAuthPassword">PASSWORD</label><input id="pdAuthPassword" type="password" autocomplete="current-password" minlength="8" required placeholder="At least 8 characters"><div class="pd-auth-actions"><button class="primary" type="submit" id="pdAuthSubmit">Sign in</button><button type="button" id="pdAuthSignup">Create account</button></div></form><div class="pd-auth-actions"><button type="button" id="pdAuthReset">Forgot password?</button><button type="button" id="pdAuthLogout" hidden>Sign out</button></div><p id="pdAuthStatus" class="pd-auth-status" role="status" aria-live="polite"></p><div id="pdAuthHistory" class="pd-auth-history" hidden><strong>Saved creations</strong><div id="pdAuthHistoryList"></div></div></section>';
    document.body.appendChild(modal);
    status = modal.querySelector("#pdAuthStatus");
    modal.querySelector(".pd-auth-close").addEventListener("click", closeModal);
    modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });
    modal.querySelector("#pdAuthForm").addEventListener("submit", signIn);
    modal.querySelector("#pdAuthSignup").addEventListener("click", signUp);
    modal.querySelector("#pdAuthReset").addEventListener("click", resetPassword);
    modal.querySelector("#pdAuthLogout").addEventListener("click", signOut);
  }

  function openModal() { modal.hidden = false; renderAccount(); modal.querySelector("#pdAuthEmail").focus(); }
  function closeModal() { modal.hidden = true; }

  function renderAccount() {
    const signedIn = Boolean(currentUser);
    accountButton.textContent = signedIn ? (currentUser.email || "My account") : "Sign in";
    modal.querySelector("#pdAuthIntro").textContent = signedIn
      ? "You are signed in. Your generated images can be saved privately to this account."
      : "Create an account to save your AI creations and access them later.";
    modal.querySelector("#pdAuthForm").hidden = signedIn;
    modal.querySelector("#pdAuthSignup").hidden = signedIn;
    modal.querySelector("#pdAuthReset").hidden = signedIn;
    modal.querySelector("#pdAuthLogout").hidden = !signedIn;
    modal.querySelector("#pdAuthHistory").hidden = !signedIn;
    if (signedIn) loadHistory();
  }

  async function signIn(event) {
    event.preventDefault();
    setStatus("Signing in…");
    const result = await client.auth.signInWithPassword({
      email: modal.querySelector("#pdAuthEmail").value.trim(),
      password: modal.querySelector("#pdAuthPassword").value
    });
    setStatus(result.error ? result.error.message : "Signed in successfully.", result.error);
  }

  async function signUp() {
    const email = modal.querySelector("#pdAuthEmail").value.trim();
    const password = modal.querySelector("#pdAuthPassword").value;
    if (!email || password.length < 8) return setStatus("Enter a valid email and a password of at least 8 characters.", true);
    setStatus("Creating your account…");
    const result = await client.auth.signUp({
      email, password,
      options: { emailRedirectTo: window.location.origin + window.location.pathname }
    });
    setStatus(result.error ? result.error.message : "Check your email for the verification link before signing in.", result.error);
  }

  async function resetPassword() {
    const email = modal.querySelector("#pdAuthEmail").value.trim();
    if (!email) return setStatus("Enter your email address first.", true);
    const result = await client.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + window.location.pathname
    });
    setStatus(result.error ? result.error.message : "If that account exists, a password-reset email is on its way.", result.error);
  }

  async function signOut() {
    const result = await client.auth.signOut();
    setStatus(result.error ? result.error.message : "You have signed out.", result.error);
  }

  async function loadHistory() {
    const list = modal.querySelector("#pdAuthHistoryList");
    list.textContent = "Loading…";
    const result = await client.from("generated_images").select("id,prompt,mode,storage_path,created_at").order("created_at", { ascending: false }).limit(20);
    if (result.error) { list.textContent = "Could not load saved creations. Check the setup guide."; return; }
    list.replaceChildren();
    if (!result.data.length) { list.textContent = "No saved creations yet. Generate an image while signed in."; return; }
    for (const item of result.data) {
      const signed = await client.storage.from("pixel-dream-images").createSignedUrl(item.storage_path, 300);
      const row = document.createElement("div"), link = document.createElement("a");
      link.textContent = (item.mode === "logo" ? "Logo · " : "Wallpaper · ") + item.prompt.slice(0, 65);
      if (!signed.error) { link.href = signed.data.signedUrl; link.target = "_blank"; link.rel = "noreferrer"; }
      else link.textContent += " (preview unavailable)";
      row.appendChild(link); list.appendChild(row);
    }
  }

  async function saveCreation(blob, prompt, mode) {
    if (!client || !currentUser) return false;
    const path = currentUser.id + "/" + crypto.randomUUID() + ".png";
    const upload = await client.storage.from("pixel-dream-images").upload(path, blob, { contentType: "image/png", upsert: false });
    if (upload.error) throw upload.error;
    const insert = await client.from("generated_images").insert({
      user_id: currentUser.id, prompt: prompt.slice(0, 1200), mode, storage_path: path
    });
    if (insert.error) {
      await client.storage.from("pixel-dream-images").remove([path]);
      throw insert.error;
    }
    if (!modal.hidden) loadHistory();
    return true;
  }

  async function init() {
    buildUI();
    if (!configured || !window.supabase?.createClient) {
      accountButton.disabled = true;
      accountButton.textContent = "Accounts setup needed";
      accountButton.title = "Complete the Supabase setup described in AUTH_SETUP.md";
      return;
    }
    client = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    const session = await client.auth.getSession();
    currentUser = session.data.session?.user || null;
    renderAccount();
    client.auth.onAuthStateChange((_event, value) => {
      currentUser = value?.user || null;
      renderAccount();
    });
  }

  window.pixelDreamAuth = {
    getAccessToken: async () => {
      if (!client || !currentUser) return "";
      const result = await client.auth.getSession();
      return result.data.session?.access_token || "";
    },
    isSignedIn: () => Boolean(currentUser),
    saveCreation,
    open: openModal
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();