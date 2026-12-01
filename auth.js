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
    const style = document.createElement("style");
    style.textContent = ".pd-auth-button{border:1px solid #a78bfa77;border-radius:24px;padding:9px 14px;background:#a78bfa1b;color:#e5dcff;font:600 11px 'DM Sans',sans-serif;cursor:pointer}.pd-auth-modal{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;padding:18px;background:#050611d9}.pd-auth-modal[hidden]{display:none}.pd-auth-card{width:min(440px,100%);max-height:90vh;overflow:auto;padding:24px;border:1px solid #ffffff22;border-radius:18px;background:#171629;color:#f6f4ff;box-shadow:0 24px 80px #0009}.pd-auth-card h2{margin:0 0 8px;font:600 22px 'Space Grotesk',sans-serif}.pd-auth-card p{color:#aaa7bd;font-size:12px;line-height:1.5}.pd-auth-card label{display:block;margin:14px 0 7px}.pd-auth-card input{height:44px;padding:0 12px}.pd-auth-actions{display:flex;gap:9px;margin-top:16px}.pd-auth-actions button{flex:1;min-height:42px;border:1px solid #a78bfa66;border-radius:10px;background:#a78bfa20;color:#eee7ff;font:600 11px 'DM Sans',sans-serif;cursor:pointer}.pd-auth-actions button.primary{background:linear-gradient(100deg,#a88af8,#d58bdc);color:#1b1230;border:0}.pd-auth-close{float:right;border:0;background:none;color:#ddd5f6;font-size:22px;cursor:pointer}.pd-auth-status{min-height:18px;color:#c4b5fd;font-size:11px}.pd-auth-status.error{color:#ff9caa}.pd-auth-history{margin-top:20px;border-top:1px solid #ffffff20;padding-top:14px}.pd-auth-history a{display:block;color:#d7caff;font-size:11px;padding:7px 0;overflow-wrap:anywhere}";
    document.head.appendChild(style);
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