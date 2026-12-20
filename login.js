/* ===== RESearch accounts (Supabase + Google login) =====
   Fill these two values from your Supabase project (Settings -> API).
   Use the anon public key only. Never put the service_role key here. */
const SUPA_URL = ((window.RS_CONFIG||{}).supabaseUrl)||"https://YOUR-PROJECT-REF.supabase.co";
const SUPA_KEY = ((window.RS_CONFIG||{}).supabaseAnonKey)||"YOUR-ANON-PUBLIC-KEY";
const SYNC_KEYS = ["rs_bm", "rs_recent", "rs_prefs"];
/* Google Sign-In (Gmail) without a backend. Create a "Web application" OAuth Client ID in
   Google Cloud and add your site URL under "Authorized JavaScript origins". */
const GOOGLE_CLIENT_ID = ((window.RS_CONFIG||{}).googleClientId)||"YOUR-CLIENT-ID.apps.googleusercontent.com";
const GIS_SRC = "https://accounts.google.com/gsi/client";
const USER_KEY = "rs_user";

let sb = null, me = null, syncTimer = null;

function gisConfigured() { return !!GOOGLE_CLIENT_ID && !GOOGLE_CLIENT_ID.includes("YOUR-CLIENT-ID"); }
function decodeJwt(token) {
  const p = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  return JSON.parse(decodeURIComponent(atob(p).split("").map(c => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join("")));
}
function authRedirectUrl() {
  let path = location.pathname.replace(/\/index\.html$/, "/");
  if (!path.endsWith("/")) path += "/";
  return location.origin + path;
}
function clearOAuthTransient() {
  // Clear GIS nonce/state and any Supabase PKCE verifier left by a failed,
  // cancelled or completed OAuth round-trip. Never clear the saved session.
  try { sessionStorage.removeItem("rs_gis_nonce"); sessionStorage.removeItem("rs_oauth_state"); } catch (e) {}
  try {
    Object.keys(localStorage)
      .filter(k => k.includes("code-verifier") || k.endsWith("-pkce-code-verifier"))
      .forEach(k => localStorage.removeItem(k));
  } catch (e) {}
}
function showAuthUrlError() {
  const q = new URLSearchParams(location.search);
  const h = new URLSearchParams(location.hash.replace(/^#/, ""));
  const error = q.get("error") || h.get("error");
  if (!error) return false;
  clearOAuthTransient();
  const detail = q.get("error_description") || h.get("error_description") || error;
  const msg = error === "access_denied" ? "Login was cancelled. Please try again." : "Login failed: " + detail;
  if (typeof openM === "function") openM("👤 Login", `<p class="mu" role="alert">${typeof esc==="function"?esc(msg):msg}</p>`);
  else alert(msg);
  q.delete("error"); q.delete("error_description"); q.delete("error_code");
  history.replaceState({}, "", location.pathname + (q.toString() ? "?" + q : ""));
  return true;
}
function sessionExpired(u) {
  if (!u || !u.idToken) return true;
  let exp = Number(u.exp || 0);
  if (exp && exp < 1e12) exp *= 1000;
  if (!exp && String(u.idToken).split(".").length === 3) {
    try { exp = Number(decodeJwt(u.idToken).exp || 0) * 1000; } catch (e) { return true; }
  }
  return !!exp && exp <= Date.now() + 30000;
}
function loadLocalUser() {
  try {
    const u = JSON.parse(localStorage.getItem(USER_KEY) || "null");
    if (!u || sessionExpired(u)) { localStorage.removeItem(USER_KEY); return null; }
    return u;
  } catch (e) { return null; }
}
function setLocalUser(u) {
  me = u;
  try {
    if (u) localStorage.setItem(USER_KEY, JSON.stringify(u));
    else localStorage.removeItem(USER_KEY);
  } catch (e) { /* private mode / storage full: keep in-memory session */ }
}
function loadGis(cb, onError) {
  if (window.google?.accounts?.id) return cb();
  const s = document.createElement("script");
  let done = false;
  const fail = () => { if (!done) { done = true; (onError || (() => alert("Google login script load කරන්න බැරි වුණා. Internet connection එක බලන්න.")))(); } };
  s.src = GIS_SRC; s.async = true;
  s.onload = () => { if (!done) { done = true; cb(); } };
  s.onerror = fail;
  setTimeout(fail, 10000);
  document.head.appendChild(s);
}
function onGisCredential(resp) {
  try {
    if (!resp || !resp.credential) throw new Error("Google did not return a credential. Login may have been cancelled.");
    const p = decodeJwt(resp.credential);
    if (p.aud !== GOOGLE_CLIENT_ID) throw new Error("Google token audience mismatch.");
    const expectedNonce = (() => { try { return sessionStorage.getItem("rs_gis_nonce"); } catch (e) { return null; } })();
    if (expectedNonce && p.nonce !== expectedNonce) throw new Error("Google login state (nonce) mismatch. Please try again.");
    if (!p.exp || p.exp * 1000 <= Date.now()) throw new Error("Google token has expired. Please log in again.");
    setLocalUser({ id: p.sub, email: p.email, idToken: resp.credential, exp: p.exp * 1000, user_metadata: { full_name: p.name, avatar_url: p.picture } });
    if (typeof closeM === "function") closeM();
    refreshAccountUI();
  } catch (e) { alert((typeof tx==="function"?tx("login_fail"):"Login failed")+": " + e.message); }
  finally { clearOAuthTransient(); }
}
function loginGis() {
  if (!gisConfigured()) return (window.RS_DEBUG ? showGoogleSetupGuide() : (typeof openM==="function" ? openM("👤 Login","<p class=\"mu\">Login දැනට ලබාගත නොහැකියි. පසුව නැවත උත්සාහ කරන්න.</p>") : alert("Login is not available right now.")));
  openM("👤 Login", `<p class="mu">Gmail account එකෙන් login වෙන්න:</p><div id="gisBtn" style="display:flex;justify-content:center;margin-top:12px"></div>`);
  const nonce = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2));
  try { sessionStorage.setItem("rs_gis_nonce", nonce); } catch (e) {}
  loadGis(() => {
    google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: onGisCredential, auto_select: false, cancel_on_tap_outside: true, nonce });
    const holder = document.getElementById("gisBtn");
    google.accounts.id.renderButton(holder, { theme: "outline", size: "large", text: "continue_with", width: 260 });
    // If Google did not draw its button, explain why instead of showing an empty box.
    setTimeout(() => {
      if (holder && holder.childElementCount === 0) {
        holder.innerHTML = '<p class="mu" role="alert" style="font-size:13px;line-height:1.6;text-align:center">Google login button එක load වුණේ නැහැ.<br>1) Google Cloud එකේ Authorized JavaScript origins වලට <b>https://rawanasearch.github.io</b> එකතු කරලා තියෙනවාද බලන්න.<br>2) Ad blocker එක disable කරලා නැවත උත්සාහ කරන්න.<br>3) Ctrl+Shift+R දාන්න.</p>';
      }
    }, 3000);
  }, () => alert("Google login load වුණේ නැහැ. Internet / ad blocker එක බලලා නැවත උත්සාහ කරන්න."));
}

/* Speed: Supabase JS (~100KB+) used to load synchronously on every visit even
   with placeholder config. Load it lazily, only when a real project is set. */
let sbLoad = null;
function supaConfigured() { return !!SUPA_URL && !SUPA_URL.includes("YOUR-PROJECT-REF") && !!SUPA_KEY && !SUPA_KEY.includes("YOUR-ANON"); }
function loadSupabase() {
  if (window.supabase || !supaConfigured()) return Promise.resolve(window.supabase || null);
  if (sbLoad) return sbLoad;
  sbLoad = new Promise(res => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
    s.async = true;
    s.onload = () => res(window.supabase || null);
    s.onerror = () => res(null);
    document.head.appendChild(s);
  });
  return sbLoad;
}
async function sbClientAsync() { await loadSupabase(); return sbClient(); }

function sbClient() {
  if (sb) return sb;
  if (!window.supabase || SUPA_URL.includes("YOUR-PROJECT-REF")) return null;
  sb = window.supabase.createClient(SUPA_URL, SUPA_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
  });
  return sb;
}

async function initAuth() {
  showAuthUrlError();
  const c = await sbClientAsync();
  if (!c) {
    me = loadLocalUser();
    refreshAccountUI();
    return;
  }
  c.auth.onAuthStateChange((_event, session) => {
    if (session?.user) me = session.user;
    else if (!loadLocalUser()) me = null;
    if (me) pullAndMerge();
    refreshAccountUI();
  });
  const { data, error } = await c.auth.getSession();
  if (error) rsLog("Supabase session restore failed", error);
  me = data.session?.user || loadLocalUser();
  if (me) pullAndMerge();
  refreshAccountUI();
}

async function loginGoogle() {
  const c = await sbClientAsync();
  if (!c) return loginGis();
  try {
    const { error } = await c.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: authRedirectUrl(), queryParams: { prompt: "select_account" } }
    });
    if (error) alert((typeof tx==="function"?tx("login_err"):"Login error")+": " + error.message);
  } catch (e) {
    alert((typeof tx==="function"?tx("login_err"):"Login error")+": " + e.message);
  }
}

async function logout() {
  try { await sbClient()?.auth.signOut(); } catch (e) { rsLog("Sign out failed", e); }
  try { window.google?.accounts?.id?.disableAutoSelect(); window.google?.accounts?.id?.cancel(); } catch (e) {}
  setLocalUser(null);
  refreshAccountUI();
}

function mergeBy(local, remote, key) {
  const m = new Map();
  [...remote, ...local].forEach(x => m.set(x[key], x));
  return [...m.values()];
}

async function pullAndMerge() {
  const c = sbClient();
  if (!c || !me) return;
  const { data, error } = await c.from("user_data").select("key,value").eq("user_id", me.id);
  if (error) { rsLog("Sync pull failed", error); return; }
  const remote = Object.fromEntries((data || []).map(r => [r.key, r.value]));

  const lb = JSON.parse(localStorage.getItem("rs_bm") || "[]");
  localStorage.setItem("rs_bm", JSON.stringify(mergeBy(lb, remote.rs_bm || [], "u").slice(0, 200)));

  const lr = JSON.parse(localStorage.getItem("rs_recent") || "[]");
  const merged = mergeBy(lr, remote.rs_recent || [], "q").sort((a, b) => b.t - a.t).slice(0, 30);
  localStorage.setItem("rs_recent", JSON.stringify(merged));

  if (remote.rs_prefs) {
    const lp = JSON.parse(localStorage.getItem("rs_prefs") || "{}");
    localStorage.setItem("rs_prefs", JSON.stringify({ ...lp, ...remote.rs_prefs }));
  }
  await pushAll();
  if (typeof renderRecent === "function") renderRecent();
  if (typeof applyPrefs === "function") applyPrefs();
}

async function pushAll() {
  const c = sbClient();
  if (!c || !me) return;
  const rows = SYNC_KEYS.map(k => ({
    user_id: me.id,
    key: k,
    value: JSON.parse(localStorage.getItem(k) || "null"),
    updated_at: new Date().toISOString()
  }));
  const { error } = await c.from("user_data").upsert(rows, { onConflict: "user_id,key" });
  if (error) rsLog("Sync push failed", error);
}

/* Called by RS.set() whenever a synced key changes */
function scheduleSync(k) {
  if (!me || !SYNC_KEYS.includes(k)) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(pushAll, 800);
}

/* Settings → Account section */
function accountSection() {
  const configured = supaConfigured() || gisConfigured();
  let body;
  if (!configured) body = `<p class="mu">Login config තවම දාලා නැහැ (login.js).</p>`;
  else if (me) body = `<div class="set-row"><span>${esc(me.email || "Signed in")}</span><button class="btn" id="aOut">Log out</button></div>
     <button class="btn" id="aSync" style="margin-top:8px">Sync now</button>`;
  else body = `<button class="btn pri" id="aGoogle">🔵 Continue with Google</button>`;
  return `<div class="set-sec"><div class="set-h">👤 Account</div>${body}</div>`;
}

function attachAccount() {
  const g = document.getElementById("aGoogle"), o = document.getElementById("aOut"), s = document.getElementById("aSync");
  if (g) g.onclick = loginGoogle;
  if (o) o.onclick = logout;
  if (s) s.onclick = async () => { await pullAndMerge(); alert("Sync කරා ✓"); };
}

/* Profile icon: uploaded photo (rs_profile.avatar, shared with Shorts profile)
   wins, then Google photo, else first letter of the username in a circle.
   Main screen shows only the icon, never the full username pill. */
function profilePhoto() {
  try {
    const prof = JSON.parse(localStorage.getItem("rs_profile") || "{}");
    if (prof && typeof prof.avatar === "string" && prof.avatar.startsWith("data:image/")) return prof.avatar;
  } catch (e) {}
  const md = (me && me.user_metadata) || {};
  return md.avatar_url || md.picture || "";
}
function profileName() {
  const md = (me && me.user_metadata) || {};
  return md.full_name || md.name || me?.username || (me?.email || "").split("@")[0] || "Account";
}
function refreshAccountUI() {
  const b = document.getElementById("authB");
  if (b) {
    if (me) {
      const name = profileName();
      const photo = profilePhoto();
      b.classList.add("auth-ava");
      b.innerHTML = photo
        ? `<img src="${typeof esc==="function"?esc(photo):photo}" alt="" referrerpolicy="no-referrer">`
        : `<span class="auth-init">${typeof esc==="function"?esc((name || "?")[0].toUpperCase()):(name || "?")[0].toUpperCase()}</span>`;
      b.title = name;
      b.setAttribute("aria-label", "Profile: " + name);
    } else {
      b.classList.remove("auth-ava");
      b.textContent = "👤 " + (typeof tx === "function" ? tx("login") : "Login");
      b.title = "Login with Google";
      b.setAttribute("aria-label", "Login");
    }
  }
  const t = document.getElementById("mt");
  if (t && t.textContent.includes("Settings") && typeof openSettings === "function") openSettings();
}

/* Top-bar login button: Google login when signed out, Settings → Account when signed in */
/* Profile card: opens under the top-bar button when signed in */
function profileHTML() {
  const name = profileName();
  const av = profilePhoto();
  const hasCustom = av.startsWith("data:image/");
  const pic = av ? `<img src="${esc(av)}" alt="" referrerpolicy="no-referrer">` : `<span class="pf-init">${esc((name || "?")[0].toUpperCase())}</span>`;
  return `<div class="pf-top">${pic}<div class="pf-who"><b>${esc(name)}</b><span>${esc(me.email || "")}</span></div></div>
    <label class="pf-btn" style="cursor:pointer">📷 Profile photo danna<input id="pfPhoto" type="file" accept="image/*" style="display:none"></label>
    ${hasCustom ? `<button class="pf-btn" id="pfPhotoDel">🗑️ Photo eka ain karanna</button>` : ""}
    <button class="pf-btn" id="pfShorts">🎬 Mage Shorts</button>
    <button class="pf-btn" id="pfBank">🏦 BANK</button>
    <button class="pf-btn" id="pfTravel">✈️ Travel</button>
    <button class="pf-btn" id="pfTheme">🎨 Theme</button>
    <button class="pf-btn" id="pfApp">📲 App install</button>
    <button class="pf-btn" id="pfSync">↻ Sync now</button>
    <button class="pf-btn" id="pfSet">⚙️ Settings</button>
    <button class="pf-btn pf-out" id="pfOut">Log out</button>`;
}
function toggleProfile(force) {
  let card = document.getElementById("profile");
  if (!me) return;
  const open = force !== undefined ? force : !card;
  if (!open) { card?.remove(); return; }
  if (!card) {
    card = document.createElement("div");
    card.id = "profile";
    card.className = "profile";
    document.body.appendChild(card);
  }
  card.innerHTML = profileHTML();
  const b = document.getElementById("authB").getBoundingClientRect();
  card.style.top = (b.bottom + 8) + "px";
  card.style.right = Math.max(8, window.innerWidth - b.right) + "px";
  const pfPhoto = document.getElementById("pfPhoto");
  if (pfPhoto) pfPhoto.addEventListener("change", () => {
    const f = pfPhoto.files && pfPhoto.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas"); c.width = c.height = 256;
        const x = c.getContext("2d");
        const sz = Math.min(img.width, img.height);
        x.drawImage(img, (img.width - sz) / 2, (img.height - sz) / 2, sz, sz, 0, 0, 256, 256);
        const prof = JSON.parse(localStorage.getItem("rs_profile") || "{}");
        prof.avatar = c.toDataURL("image/jpeg", 0.85);
        localStorage.setItem("rs_profile", JSON.stringify(prof));
        refreshAccountUI(); toggleProfile(true);
      } catch (e) {}
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f);
  });
  const pfDel = document.getElementById("pfPhotoDel");
  if (pfDel) pfDel.onclick = () => {
    try {
      const prof = JSON.parse(localStorage.getItem("rs_profile") || "{}");
      delete prof.avatar;
      localStorage.setItem("rs_profile", JSON.stringify(prof));
    } catch (e) {}
    refreshAccountUI(); toggleProfile(true);
  };
  const pfGo = (sel) => () => { toggleProfile(false); document.querySelector(sel)?.click(); };
  document.getElementById("pfShorts").onclick = pfGo('[data-bnav="shorts"]');
  document.getElementById("pfBank").onclick = pfGo('[data-bnav="bank"]');
  document.getElementById("pfTravel").onclick = pfGo('[data-bnav="saved"]');
  document.getElementById("pfTheme").onclick = pfGo("#thBtn");
  document.getElementById("pfApp").onclick = pfGo("#inst");
  document.getElementById("pfSync").onclick = async () => { await pullAndMerge(); alert("Sync කරා ✓"); };
  document.getElementById("pfSet").onclick = () => { toggleProfile(false); if (typeof openSettings === "function") openSettings(); };
  document.getElementById("pfOut").onclick = () => { toggleProfile(false); logout(); };
}
document.getElementById("authB")?.addEventListener("click", (e) => {
  e.stopPropagation();
  if (me) toggleProfile();
  else loginGoogle();
});
document.addEventListener("click", (e) => {
  const card = document.getElementById("profile");
  if (card && !card.contains(e.target) && e.target.id !== "authB") toggleProfile(false);
});

initAuth();

/* In-app guide for the app owner: how to create the Google OAuth Client ID */
function showGoogleSetupGuide() {
  const steps = [
    "console.cloud.google.com වලට යන්න, Google account එකෙන් login වෙන්න.",
    "New project එකක් හදන්න (නම: RESearch).",
    "APIs & Services → OAuth consent screen: User type = External, App name = RESearch, support email දාන්න, Authorized domain = research.lk, Privacy = https://research.lk/privacy.html, Terms = https://research.lk/terms.html.",
    "APIs & Services → Credentials → Create credentials → OAuth client ID, Application type = Web application.",
    "Authorized JavaScript origins: https://rawanasearch.github.io and https://amindamadusara93.github.io (no path, no trailing slash).",
    "Create ගහලා Client ID එක copy කරන්න (xxxxx.apps.googleusercontent.com).",
    "config.js එකේ googleClientId එකට දාන්න, ඊට පස්සේ deploy කරන්න.",
    "Cloudflare Worker එකට Variable එකක් විදියට GOOGLE_CLIENT_ID දාලා redeploy කරන්න (posts සහ subscription verify වෙන්න)."
  ];
  const body = `<p class="mu" style="font-size:13px">මේක app එකේ owner (ඔයා) කරන්න. Users ට දැනට login button එක active වෙන්නේ Client ID දැම්මාට පස්සේ.</p>
    <ol style="margin:8px 0 0 18px;font-size:14px;line-height:1.5">${steps.map(s=>`<li style="margin:6px 0">${s}</li>`).join("")}</ol>
    <p class="mu" style="font-size:12px;margin-top:10px">Client ID එක public දෙයක්, config.js එකට දාන්න safe. Keys/secrets කවදාවත් config.js එකට දාන්න එපා.</p>
    <a class="btn pri" style="display:inline-block;margin-top:8px;text-decoration:none" target="_blank" rel="noopener" href="https://console.cloud.google.com/">Google Cloud Console ↗</a>`;
  if (typeof openM === "function") openM("🔐 Google login setup", body);
  else alert("Google login: config.js → googleClientId");
}
