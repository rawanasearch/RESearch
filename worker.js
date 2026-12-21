/**
 * RESearch (Rawana AI) & Video Backend - Cloudflare Worker
 * 
 * Supports:
 *  1. Google Gemini API (GEMINI_API_KEY) - recommended & free tier available
 *  2. YouTube Data API v3 (YOUTUBE_API_KEY) - for server-side video search
 *  3. Brave Search API (BRAVE_API_KEY) - for live web and video context
 *  4. Cloudflare Workers AI (env.AI) - 100% free fallback model
 * 
 * Environment Variables (Set in Cloudflare Dashboard -> Worker -> Settings -> Variables):
 *  - GEMINI_API_KEY   (Get free from https://aistudio.google.com/)
 *  - GEMINI_MODEL     (Optional: defaults to gemini-2.0-flash)
 *  - YOUTUBE_API_KEY  (Optional: Google Cloud Console)
 *  - BRAVE_API_KEY    (Optional: https://brave.com/search/api/)
 */


/* ---- Free fallbacks (no API key needed) ---- */
const UA = "RESearch/1.0 (https://research.lk; contact@research.lk)";

// Upstream fetch with a timeout, so one slow provider cannot hold up the whole search.
async function fetchT(url, opts = {}, ms = 4000) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try { return await fetch(url, { ...opts, signal: c.signal }); }
  finally { clearTimeout(t); }
}
async function ddgWeb(q) {
  try {
    const r = await fetchT(`https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_html=1&skip_disambig=1`, { headers: { "User-Agent": UA } });
    if (!r.ok) return [];
    const d = await r.json();
    const out = [];
    if (d.AbstractURL && d.AbstractText) {
      out.push({ title: d.Heading || q, url: d.AbstractURL, snippet: d.AbstractText, source: d.AbstractSource || "" });
    }
    const walk = (arr) => {
      for (const t of arr || []) {
        if (t.Topics) walk(t.Topics);
        else if (t.FirstURL && t.Text) {
          let host = ""; try { host = new URL(t.FirstURL).hostname.replace(/^www\./, ""); } catch (e) {}
          out.push({ title: t.Text.split(" - ")[0], url: t.FirstURL, snippet: t.Text, source: host });
        }
      }
    };
    walk(d.RelatedTopics);
    return out.slice(0, 10);
  } catch (e) { return []; }
}


async function wikiSearch(q, lang) {
  try {
    const r = await fetchT(`https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=6&format=json&origin=*`, { headers: { "User-Agent": UA } });
    if (!r.ok) return [];
    const d = await r.json();
    return (d.query?.search || []).map((s) => ({
      title: s.title,
      url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(s.title.replace(/ /g, "_"))}`,
      snippet: (s.snippet || "").replace(/<[^>]*>/g, ""),
      source: `${lang}.wikipedia.org`,
    }));
  } catch (e) { return []; }
}



/* Self-hosted SearXNG (needs SEARXNG_URL secret, JSON format enabled) */
async function searxng(q, env) {
  if (!env.SEARXNG_URL) return [];
  try {
    const r = await fetchT(`${env.SEARXNG_URL.replace(/\/$/, "")}/search?q=${encodeURIComponent(q)}&format=json&language=en`, { headers: { "User-Agent": UA, "Accept": "application/json" } });
    if (!r.ok) return [];
    const d = await r.json();
    return (d.results || []).map((x) => {
      let host = ""; try { host = new URL(x.url).hostname.replace(/^www\./, ""); } catch (e) {}
      return { title: x.title || "", url: x.url || "", snippet: (x.content || "").replace(/<[^>]*>/g, ""), source: host };
    }).filter((x) => x.url).slice(0, 15);
  } catch (e) { return []; }
}


/* Keyless research + Q&A sources */
function decodeEnt(s) {
  return (s || "").replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, "&").replace(/<[^>]*>/g, "").trim();
}
async function arxivPapers(q) {
  try {
    const r = await fetchT(`https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(q)}&start=0&max_results=8&sortBy=relevance`, { headers: { "User-Agent": UA } });
    if (!r.ok) return [];
    const xml = await r.text();
    return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => {
      const b = m[1];
      const pick = (t) => { const x = b.match(new RegExp("<" + t + "[^>]*>([\\s\\S]*?)</" + t + ">")); return x ? decodeEnt(x[1]) : ""; };
      const authors = [...b.matchAll(/<author>\s*<name>([\s\S]*?)<\/name>/g)].slice(0, 3).map((x) => decodeEnt(x[1])).join(", ");
      return { title: pick("title"), url: pick("id"), snippet: pick("summary").slice(0, 300), source: "arXiv" + (authors ? " · " + authors : "") };
    }).filter((x) => x.url);
  } catch (e) { return []; }
}
async function stackQa(q) {
  try {
    const r = await fetchT(`https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&q=${encodeURIComponent(q)}&site=stackoverflow&pagesize=8`, { headers: { "User-Agent": UA, "Accept-Encoding": "identity" } });
    if (!r.ok) return [];
    const d = await r.json();
    return (d.items || []).map((i) => ({
      title: decodeEnt(i.title),
      url: i.link || "",
      snippet: `${i.is_answered ? "✅ answered" : "unanswered"} · score ${i.score ?? 0}`,
      source: "stackoverflow.com",
    })).filter((x) => x.url);
  } catch (e) { return []; }
}


/* More keyless sources: OpenAlex + Crossref (papers), Open-Meteo (weather), Nominatim (places) */
const CONTACT = "contact@research.lk";
async function openAlex(q) {
  try {
    const r = await fetchT(`https://api.openalex.org/works?search=${encodeURIComponent(q)}&per_page=8&mailto=${encodeURIComponent(CONTACT)}`, { headers: { "User-Agent": UA } });
    if (!r.ok) return [];
    const d = await r.json();
    return (d.results || []).map((x) => ({
      title: x.display_name || "",
      url: x.doi || x.id || "",
      snippet: `${x.publication_year || ""} · ${x.primary_location?.source?.display_name || ""}`.trim(),
      source: "OpenAlex" + (x.authorships?.[0]?.author?.display_name ? " · " + x.authorships[0].author.display_name : ""),
    })).filter((x) => x.url && x.title);
  } catch (e) { return []; }
}
async function crossref(q) {
  try {
    const r = await fetchT(`https://api.crossref.org/works?query=${encodeURIComponent(q)}&rows=6&mailto=${encodeURIComponent(CONTACT)}`, { headers: { "User-Agent": UA } });
    if (!r.ok) return [];
    const d = await r.json();
    return (d.message?.items || []).map((x) => ({
      title: decodeEnt((x.title || [])[0] || ""),
      url: x.URL || (x.DOI ? "https://doi.org/" + x.DOI : ""),
      snippet: `${x.issued?.["date-parts"]?.[0]?.[0] || ""} · ${(x["container-title"] || [])[0] || ""}`.trim(),
      source: "Crossref",
    })).filter((x) => x.url && x.title);
  } catch (e) { return []; }
}
async function allPapers(q) {
  const [ax, oa, cr] = (await Promise.allSettled([arxivPapers(q), openAlex(q), crossref(q)])).map((r) => (r.status === "fulfilled" && Array.isArray(r.value) ? r.value : []));
  const seen = new Set(), out = [];
  for (const x of [...ax, ...oa, ...cr]) {
    const key = x.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 80);
    if (!key || seen.has(key)) continue;
    seen.add(key); out.push(x);
  }
  return out.slice(0, 12);
}
async function weatherFor(lat, lon) {
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`;
  try { const r = await fetchT(u, { headers: { "User-Agent": UA } }); return r.ok ? await r.json() : null; } catch (e) { return null; }
}
async function placesSearch(q) {
  try {
    const r = await fetchT(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=8`, { headers: { "User-Agent": UA, "Accept-Language": "en" } });
    if (!r.ok) return [];
    const d = await r.json();
    return d.map((p) => ({ title: (p.display_name || "").split(",")[0], url: `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=15/${p.lat}/${p.lon}`, snippet: p.display_name || "", source: p.type || "place", lat: +p.lat, lon: +p.lon }));
  } catch (e) { return []; }
}


/* Short vertical videos */
async function youtubeShorts(q, env) {
  if (!env.YOUTUBE_API_KEY) return [];
  try {
    const r = await fetchT(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoDuration=short&order=relevance&maxResults=12&q=${encodeURIComponent(q)}&key=${encodeURIComponent(env.YOUTUBE_API_KEY)}`, { headers: { "User-Agent": UA } });
    if (!r.ok) return [];
    const d = await r.json();
    return (d.items || []).map((i) => {
      const id = i.id?.videoId;
      const sn = i.snippet || {};
      return { id, title: decodeEnt(sn.title || ""), channel: sn.channelTitle || "", thumb: sn.thumbnails?.high?.url || sn.thumbnails?.medium?.url || "", url: id ? `https://www.youtube.com/shorts/${id}` : "", published: sn.publishedAt || "" };
    }).filter((x) => x.url);
  } catch (e) { return []; }
}
/* TikTok: public oEmbed (no key). Works for a given video link only, TikTok has no open search/feed API. */
async function tiktokOembed(videoUrl) {
  let host = ""; try { host = new URL(videoUrl).hostname; } catch (e) { return null; }
  if (!/(^|\.)tiktok\.com$/.test(host)) return null;
  try {
    const r = await fetchT(`https://www.tiktok.com/oembed?url=${encodeURIComponent(videoUrl)}`, { headers: { "User-Agent": UA } });
    if (!r.ok) return null;
    const d = await r.json();
    return { title: d.title || "", author: d.author_name || "", thumb: d.thumbnail_url || "", url: videoUrl };
  } catch (e) { return null; }
}


/* Google Safe Browsing (free API key, Secret GOOGLE_SAFE_BROWSING_KEY) */
async function safeBrowsing(urls, env) {
  if (!env.GOOGLE_SAFE_BROWSING_KEY || !urls.length) return [];
  const flagged = [];
  const cacheKey = (u) => "sb:" + u.slice(0, 480);
  // 1) answers already cached in KV (24 hours)
  let unknown = urls;
  if (env.RS_KV) {
    unknown = [];
    for (const u of urls) {
      const v = await env.RS_KV.get(cacheKey(u));
      if (v === "1") flagged.push(u); else if (v !== "0") unknown.push(u);
    }
  }
  if (!unknown.length) return flagged;
  // 2) ask Google only for the unknown ones
  try {
    const r = await fetchT(`https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(env.GOOGLE_SAFE_BROWSING_KEY)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": UA },
      body: JSON.stringify({
        client: { clientId: "researchapp", clientVersion: "1.0" },
        threatInfo: {
          threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
          platformTypes: ["ANY_PLATFORM"],
          threatEntryTypes: ["URL"],
          threatEntries: unknown.map((u) => ({ url: u })),
        },
      }),
    });
    if (!r.ok) return flagged;
    const d = await r.json();
    const bad = new Set((d.matches || []).map((m) => m.threat?.url).filter(Boolean));
    for (const u of unknown) {
      const isBad = bad.has(u);
      if (isBad) flagged.push(u);
      if (env.RS_KV) await env.RS_KV.put(cacheKey(u), isBad ? "1" : "0", { expirationTtl: 86400 });
    }
  } catch (e) { /* network issue: return what we already know */ }
  return flagged;
}

/* Runs all free web sources in parallel, merges and removes duplicate URLs */
async function freeWeb(q, env) {
  // SearXNG is queried once by searchEntireWeb(); it is not repeated here.
  const settled = await Promise.allSettled([wikiSearch(q, "en"), wikiSearch(q, "si"), ddgWeb(q)]);
  const [wEn, wSi, ddg] = settled.map((r) => (r.status === "fulfilled" && Array.isArray(r.value) ? r.value : []));
  const seen = new Set(), out = [];
  for (const x of [...wEn, ...ddg, ...wSi]) {
    const key = (x.url || "").replace(/\/$/, "");
    if (!key || seen.has(key)) continue;
    seen.add(key); out.push(x);
  }
  return out.slice(0, 12);
}

async function commonsImages(q) {
  try {
    const u = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url&iiurlwidth=400&format=json&origin=*`;
    const r = await fetchT(u, { headers: { "User-Agent": UA } });
    if (!r.ok) return [];
    const d = await r.json();
    return Object.values(d.query?.pages || {}).map((p) => {
      const ii = p.imageinfo?.[0];
      if (!ii) return null;
      return { title: p.title.replace(/^File:/, "").replace(/\.[a-z]+$/i, ""), url: ii.descriptionurl, thumb: ii.thumburl || ii.url };
    }).filter(Boolean);
  } catch (e) { return []; }
}

async function googleNewsRss(q) {
  try {
    const r = await fetchT(`https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en&gl=LK&ceid=LK:en`, { headers: { "User-Agent": UA } });
    if (!r.ok) return [];
    const xml = await r.text();
    const pick = (b, tag) => {
      const m = b.match(new RegExp("<" + tag + "[^>]*>([\\s\\S]*?)</" + tag + ">"));
      return m ? m[1].replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/<[^>]*>/g, "").trim() : "";
    };
    return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 15).map((m) => {
      const b = m[1];
      const src = b.match(/<source[^>]*>([\s\S]*?)<\/source>/);
      return { title: pick(b, "title"), url: pick(b, "link"), snippet: pick(b, "description"), source: src ? src[1].trim() : "", age: pick(b, "pubDate") };
    }).filter((x) => x.url);
  } catch (e) { return []; }
}


/* ---------- Public API (v1) ---------- */
const QUOTA_PENDING = new Map(); // per-isolate, unflushed quota hits
const JSON_HEADERS = { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
const jsonErr = (status, message) => new Response(JSON.stringify({ error: message }), { status, headers: JSON_HEADERS });

async function apiSearch(request, env, url, ctx) {
  if (request.method !== "GET") return jsonErr(405, "Use GET /v1/search?q=...");

  // 1) API key check. API_KEYS is a Secret: comma-separated list of keys you issued.
  const key = (request.headers.get("x-api-key") || new URL(request.url).searchParams.get("key") || "").trim();
  const allowed = (env.API_KEYS || "").split(",").map((k) => k.trim()).filter(Boolean);
  if (!key || !allowed.includes(key)) return jsonErr(401, "Missing or invalid API key");

  // 2) Input checks
  const q = (new URL(request.url).searchParams.get("q") || "").trim();
  if (!q) return jsonErr(400, "Parameter q is required");
  if (q.length > 200) return jsonErr(400, "Query too long (max 200 characters)");
  const count = Math.min(Math.max(parseInt(new URL(request.url).searchParams.get("count") || "10", 10) || 10, 1), 20);

  // 3) Daily quota per key (needs the RS_KV binding; skipped if not bound)
  const dailyLimit = parseInt(env.DAILY_LIMIT || "1000", 10) || 1000;
  let used = 0;
  const day = new Date().toISOString().slice(0, 10);
  const quotaKey = `quota:${key}:${day}`;
  if (env.RS_KV && env.DAILY_LIMIT) {
    // Reads are cheap; writes are batched (one KV put per 20 requests per isolate) to save KV write quota.
    const pending = (QUOTA_PENDING.get(quotaKey) || 0) + 1;
    QUOTA_PENDING.set(quotaKey, pending);
    used = parseInt((await env.RS_KV.get(quotaKey)) || "0", 10) || 0;
    if (used + pending > dailyLimit) return jsonErr(429, "Daily limit reached");
    if (pending >= 20) {
      QUOTA_PENDING.set(quotaKey, 0);
      const job = env.RS_KV.put(quotaKey, String(used + pending), { expirationTtl: 172800 }).catch(() => {});
      if (ctx?.waitUntil) ctx.waitUntil(job); else await job;
    }
  }

  // 4) One web search per request: Brave, then SearXNG inside searchEntireWeb.
  //    Free sources (Wikipedia, DuckDuckGo) only when that returns nothing.
  const web = await searchEntireWeb(q, env, ctx);
  let results = web.results.map((r) => ({ title: r.title, url: r.url, snippet: r.snippet, source: r.source }));
  if (!results.length && !entityOfQuery(q)) results = (await freeWeb(q, env)).filter((r) => isRelevant(r, q));

  return new Response(JSON.stringify({
    version: "v1",
    query: q,
    count: Math.min(results.length, count),
    results: results.slice(0, count),
    quota: (env.RS_KV && env.DAILY_LIMIT) ? { used: used + 1, limit: dailyLimit, resets: "daily 00:00 UTC" } : undefined,
  }), { headers: JSON_HEADERS });
}


/* Per-IP search limiter, per isolate (no KV writes). Edge WAF rate limiting is the hard limit. */
const SEARCH_WINDOWS = new Map();
function searchRateLimited(request, env) {
  const limit = parseInt(env.SEARCH_RATE_PER_MIN || "60", 10) || 60;
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const now = Date.now();
  let w = SEARCH_WINDOWS.get(ip);
  if (!w || now >= w.resetAt) { w = { n: 0, resetAt: now + 60000 }; SEARCH_WINDOWS.set(ip, w); }
  w.n++;
  if (SEARCH_WINDOWS.size > 5000) { for (const [k, v] of SEARCH_WINDOWS) if (now >= v.resetAt) SEARCH_WINDOWS.delete(k); }
  return w.n > limit ? Math.max(1, Math.ceil((w.resetAt - now) / 1000)) : 0;
}

/* Abuse protection (optional):
   RS_KV binding -> per-IP limit of RATE_PER_MIN requests per minute (default 30).
   ALLOWED_ORIGINS secret -> comma list of your site origins; AI and POST calls from other sites get 403. */
const RATE_WINDOWS = new Map();
function rateLimited(request, env) {
  // Opt-in (RATE_PER_MIN). Per isolate, no KV writes. Use WAF rate limiting for a hard global limit.
  if (!env.RATE_PER_MIN) return false;
  const limit = parseInt(env.RATE_PER_MIN || "30", 10) || 30;
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const now = Date.now();
  let w = RATE_WINDOWS.get(ip);
  if (!w || now >= w.resetAt) { w = { n: 0, resetAt: now + 60000 }; RATE_WINDOWS.set(ip, w); }
  w.n++;
  if (RATE_WINDOWS.size > 5000) { for (const [k, v] of RATE_WINDOWS) if (now >= v.resetAt) RATE_WINDOWS.delete(k); }
  return w.n > limit;
}
function allowedOrigins(env) {
  return (env.ALLOWED_ORIGINS || "").split(",").map((s) => {
    const v = s.trim();
    if (!v) return "";
    try { return new URL(v).origin; } catch { return v.replace(/\/+$/, ""); }
  }).filter(Boolean);
}
function originBlocked(request, url, env) {
  const list = allowedOrigins(env);
  if (!list.length) return false;
  const origin = request.headers.get("Origin");
  if (!origin) return false; // server-to-server or same-origin tools without Origin header
  const sensitive = ["POST", "PUT", "PATCH", "DELETE"].includes(request.method) || url.searchParams.get("type") === "ai";
  return sensitive && !list.includes(origin);
}

/* ===== RESearch Posts + Moderation (server side) =====
   Put these routes in the same Worker. Needs a KV namespace bound as POSTS_KV.
   Secrets / variables:
   - ADMIN_TOKEN   (Secret)  long random text, used only by you for admin actions
   - BANNED_WORDS  (Text)    comma list, lowercase, e.g. "word1,word2"
   - HIDE_AFTER    (Text)    reports before a post is hidden (default 2)
   - REVIEW_FIRST  (Text)    a new author's first N posts need approval (default 3)
   NOTE: author identity is taken from the x-user-id header. Add Google token
   verification before launch (see MODERATION.md). */

const PJSON = { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization, x-api-key, x-user-id, x-id-token, x-admin-token", "Vary": "Origin" };
const pj = (status, body) => new Response(JSON.stringify(body), { status, headers: PJSON });
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);


/* Admin token: stored as a salted SHA-256 hash in KV once changed from the panel.
   Until then the ADMIN_TOKEN Secret is used. */
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function adminOk(request, env, kv) {
  const given = (request.headers.get("x-admin-token") || "").toString();
  if (!given) return false;
  const saved = kv ? await getJson(kv, "admin:hash", null) : null;
  if (saved && saved.salt && saved.hash) {
    return (await sha256Hex(saved.salt + ":" + given)) === saved.hash;
  }
  return !!env.ADMIN_TOKEN && given === env.ADMIN_TOKEN;
}

/* Audit log: who did what in the admin panel (last 500 entries) */
async function audit(kv, action, detail) {
  if (!kv) return;
  const log = await getJson(kv, "audit", []);
  log.push({ at: new Date().toISOString(), action, detail: String(detail || "").slice(0, 200) });
  await kv.put("audit", JSON.stringify(log.slice(-500)));
}

async function getJson(kv, key, fallback) {
  const v = await kv.get(key);
  if (!v) return fallback;
  try { return JSON.parse(v); } catch (e) { return fallback; }
}

/* Verify the Google ID token sent by the app. Returns the verified Google user id (sub), or null. Needs the GOOGLE_CLIENT_ID variable. */
async function verifiedUid(request, env) {
  const tok = (request.headers.get("x-id-token") || "").trim();
  if (tok.startsWith("rs1.")) return sessionUid(tok, env);   // our own username/password session
  if (!tok || !env.GOOGLE_CLIENT_ID) return null;
  try {
    const r = await fetchT(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(tok)}`, {}, 5000);
    if (!r.ok) return null;
    const d = await r.json();
    if (d.aud !== env.GOOGLE_CLIENT_ID) return null;
    if (!["accounts.google.com", "https://accounts.google.com"].includes(d.iss)) return null;
    if (d.email_verified === false || d.email_verified === "false") return null;
    if (!d.exp || Number(d.exp) * 1000 < Date.now()) return null;
    return d.sub || null;
  } catch (e) { return null; }
}




/* ---------- BANK manual payout (athin gewana) ----------
   Bank details + payout requests server eke (POSTS_KV) save wenawa.
   Admin (x-admin-token) list eka balala bank app eken athin gewala Paid mark karanawa.
   Notify: BANK_NOTIFY_EMAIL var eka (hidden, public code/UI eke na) + RESEND_API_KEY
   thiyanawanam email yanawa; nathnam robot command ekak save wenawa BANK robots lata
   Madusara ta danwanna. Account numbers admin + owner witharai. */
export function cleanBankDetails(body) {
  const name = String((body && body.name) || "").trim().slice(0, 80);
  const bank = String((body && body.bank) || "").trim().slice(0, 60);
  const branch = String((body && body.branch) || "").trim().slice(0, 60);
  const account = String((body && body.account) || "").replace(/[\s-]/g, "");
  if (name.length < 3 || !bank) return null;
  if (!/^\d{5,20}$/.test(account)) return null;
  return { name, bank, branch, account };
}
export function maskAccount(account) {
  const a = String(account || "");
  return a.length > 4 ? "•••" + a.slice(-4) : "•••";
}
/* RS_BANK_FIX7: payout amount eka client eken forge karanna ba — server eke
   followers count eken entitlement eka verify karanawa (1,000 followers =
   Rs.1,000, Pending+Paid payout adu karala). Admin athin gewanna kalinuth
   meka thama server truth eka. */
export function bankEntitlement(followers, payouts, uid) {
  const f = Math.max(0, Math.floor(+followers) || 0);
  const earnedRs = Math.floor(f / 1000) * 1000;
  const requestedRs = (Array.isArray(payouts) ? payouts : [])
    .filter((p) => p && p.uid === uid && (p.status === "Pending" || p.status === "Paid"))
    .reduce((s, p) => s + Math.max(0, Math.floor(+p.amount) || 0), 0);
  return { followers: f, earnedRs, requestedRs, availableRs: Math.max(0, earnedRs - requestedRs) };
}
async function bankEntitlementFor(kv, su, payouts) {
  try {
    /* RS_BANK_FOLLOWERS_ACC10: BANK must count the SAME followers the
       profile shows. Resolving by username alone missed the uid list
       whenever the auth:user lookup missed/staled (KV eventual
       consistency), so entitlement read fewer followers than the
       profile and Rs.1,000 milestones/payouts were blocked. The
       session itself proves uid+username are one person: union both
       alias sets and de-dupe in followReadFollowers. */
    const byName = await followResolveOwner(kv, su.username || su.uid);
    const byUid = su.uid ? await followResolveOwner(kv, su.uid) : byName;
    const resolved = {
      canonical: su.uid || byName.canonical,
      username: (su.username || byName.username || "").toLowerCase(),
      aliases: [...new Set([...byName.aliases, ...byUid.aliases,
        su.uid, su.username && String(su.username).toLowerCase()].filter(Boolean))],
    };
    const list = await followReadFollowers(kv, resolved);
    return bankEntitlement(list.length, payouts, su.uid);
  } catch (e) { return bankEntitlement(0, payouts, su.uid); }
}
async function sessionUser(request, env) {
  const uid = await verifiedUid(request, env);
  if (!uid) return null;
  let username = "";
  const tok = (request.headers.get("x-id-token") || "").trim();
  if (tok.startsWith("rs1.") && env.POSTS_KV) {
    const s = await env.POSTS_KV.get("auth:sess:" + (await authSha256(tok)), "json").catch(() => null);
    if (s) username = s.username || "";
  }
  return { uid, username };
}
async function bankNotify(env, payout) {
  // Returns "sent" | "queued". Notify address eka var ekakin witharai — code/UI eke pennanne na.
  const to = String(env.BANK_NOTIFY_EMAIL || "").trim();
  if (to && env.RESEND_API_KEY) {
    try {
      const r = await fetchT("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + env.RESEND_API_KEY },
        body: JSON.stringify({
          from: env.BANK_NOTIFY_FROM || "RESearch BANK <onboarding@resend.dev>",
          to: [to],
          subject: "🏦 BANK payout request: Rs. " + payout.amount.toLocaleString() + " — @" + (payout.username || payout.uid),
          text: "RESearch BANK manual payout request\n\nUser: @" + (payout.username || "") + " (" + payout.uid + ")\nGewanna ona gana: Rs. " + payout.amount.toLocaleString() + "\nBank: " + payout.details.bank + "\nBranch: " + (payout.details.branch || "-") + "\nAccount name: " + payout.details.name + "\nAccount number: " + payout.details.account + "\nDate: " + payout.at + "\n\nBank app eken athin gewala, RESearch BANK admin panel eken Paid mark karanna.",
        }),
      }, 8000);
      if (r.ok) return "sent";
    } catch (e) {}
  }
  // Email service nathnam BANK robots lata command ekak: Madusara ta danwanna (account number eka command eke na).
  try {
    const list = await loadRobotCommands(env);
    list.unshift({ id: newId(), robot: "bank", command: "BANK payout request ekak awa: Rs. " + payout.amount.toLocaleString() + " @" + (payout.username || payout.uid) + " — bank details admin panel eke balala Madusara ta danwanna, athin gewanna ona.", status: "pending", at: new Date().toISOString(), via: "bank-payout" });
    await saveRobotCommands(env, list);
  } catch (e) {}
  return "queued";
}
async function handleBank(request, env, url) {
  const kv = env.POSTS_KV;
  if (!kv) return pj(503, { error: "BANK storage is not connected" });
  const path = url.pathname;
  const isAdminPath = path.startsWith("/bank/admin/");
  if (isAdminPath) {
    const su = await sessionUser(request, env);
    const adminUsers = String(env.BANK_ADMIN_USERS || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
    const ok = (await adminOk(request, env, kv)) || (su && su.username && adminUsers.includes(su.username.toLowerCase()));
    if (!ok) return pj(401, { error: "Admin witharai" });
    const payouts = (await kv.get("bank:payouts", "json")) || [];
    if (path === "/bank/admin/payouts" && request.method === "GET") {
      return pj(200, { payouts: payouts.slice(0, 100) });
    }
    if (path === "/bank/admin/paid" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      const p = payouts.find((x) => x.id === body.id);
      if (!p) return pj(404, { error: "Payout eka na" });
      p.status = "Paid"; p.paidAt = new Date().toISOString();
      await kv.put("bank:payouts", JSON.stringify(payouts.slice(0, 200)));
      await audit(kv, "bank-payout-paid", p.id + " Rs." + p.amount + " @" + (p.username || p.uid));
      return pj(200, { ok: true, payout: p });
    }
    return pj(404, { error: "Not found" });
  }
  const su = await sessionUser(request, env);
  if (!su) return pj(401, { error: "Login required — BANK payout walata login wenna ona" });
  if (path === "/bank/me" && request.method === "GET") {
    const details = await kv.get("bank:details:" + su.uid, "json");
    const allPayouts = (await kv.get("bank:payouts", "json")) || [];
    const payouts = allPayouts.filter((p) => p.uid === su.uid).slice(0, 20)
      .map((p) => ({ id: p.id, amount: p.amount, status: p.status, at: p.at, paidAt: p.paidAt || null, bank: p.details.bank, accountMasked: maskAccount(p.details.account) }));
    const entitlement = await bankEntitlementFor(kv, su, allPayouts);
    return pj(200, { username: su.username, details: details ? { name: details.name, bank: details.bank, branch: details.branch, accountMasked: maskAccount(details.account) } : null, payouts, entitlement });
  }
  if (path === "/bank/details" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const details = cleanBankDetails(body);
    if (!details) return pj(400, { error: "Nama, bank ekai hari account number ekai (digits 5-20) danna. Card number/CVV/PIN danna epa." });
    await kv.put("bank:details:" + su.uid, JSON.stringify({ ...details, uid: su.uid, username: su.username, at: new Date().toISOString() }));
    return pj(200, { ok: true, details: { name: details.name, bank: details.bank, branch: details.branch, accountMasked: maskAccount(details.account) } });
  }
  if (path === "/bank/details" && request.method === "DELETE") {
    await kv.delete("bank:details:" + su.uid);
    return pj(200, { ok: true });
  }
  if (path === "/bank/payout" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const amount = Math.floor(+body.amount || 0);
    if (amount < 1000 || amount > 100000) return pj(400, { error: "Payout gana Rs. 1,000 - 100,000 athara wenna ona" });
    const details = await kv.get("bank:details:" + su.uid, "json");
    if (!details) return pj(400, { error: "Mulinma bank account details add karanna" });
    const payouts = (await kv.get("bank:payouts", "json")) || [];
    if (payouts.some((p) => p.uid === su.uid && p.status === "Pending")) return pj(409, { error: "Oyata Pending payout request ekak thiyanawa. Eka Paid unama aluth ekak danna puluwan." });
    if (amount % 1000 !== 0) return pj(400, { error: "Payout gana Rs. 1,000 gane wenna ona (1,000 followers = Rs. 1,000)." });
    const entitlement = await bankEntitlementFor(kv, su, payouts);
    if (amount > entitlement.availableRs) return pj(403, { error: "Server verify: oyage followers " + entitlement.followers.toLocaleString() + " — earn karala thiyenne Rs. " + entitlement.earnedRs.toLocaleString() + ", payout karanna puluwan Rs. " + entitlement.availableRs.toLocaleString() + " witharai. Followers 1,000k gane Rs. 1,000 labenawa.", entitlement });
    const payout = { id: newId(), uid: su.uid, username: su.username, amount, status: "Pending", at: new Date().toISOString(), followers: entitlement.followers, earnedRs: entitlement.earnedRs, availableBeforeRs: entitlement.availableRs, details: { name: details.name, bank: details.bank, branch: details.branch, account: details.account } };
    payout.notify = await bankNotify(env, payout);
    payouts.unshift(payout);
    await kv.put("bank:payouts", JSON.stringify(payouts.slice(0, 200)));
    return pj(201, { ok: true, payout: { id: payout.id, amount, status: payout.status, at: payout.at } });
  }
  return pj(404, { error: "Not found" });
}

/* ---------- Username + password accounts ---------- */
const AUTH_ITER = 100000;          // PBKDF2 iterations (see README: needs a paid Workers plan for CPU time)
const AUTH_SESSION_S = 60 * 60 * 24 * 30;
const AUTH_RATE = new Map();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function authSha256(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function pbkdf2(password, salt, iter) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, key, 256);
}
function sameBytes(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
async function sessionUid(token, env) {
  if (!env.POSTS_KV) return null;
  const s = await env.POSTS_KV.get("auth:sess:" + (await authSha256(token)), "json");
  if (!s || !s.uid || Date.now() > s.exp) return null;
  return s.uid;
}
async function issueSession(env, uid, username) {
  const raw = new Uint8Array(32);
  crypto.getRandomValues(raw);
  const token = "rs1." + b64(raw).replace(/[+/=]/g, (c) => ({ "+": "-", "/": "_", "=": "" }[c]));
  const exp = Date.now() + AUTH_SESSION_S * 1000;
  await env.POSTS_KV.put("auth:sess:" + (await authSha256(token)), JSON.stringify({ uid, username, exp }), { expirationTtl: AUTH_SESSION_S });
  return { token, exp };
}
async function handleAuth(request, env, url) {
  const kv = env.POSTS_KV;
  if (!kv) return pj(503, { error: "Accounts are not connected yet" });
  const path = url.pathname;

  if (request.method === "GET" && path === "/auth/me") {
    const uid = await verifiedUid(request, env);
    if (!uid) return pj(401, { error: "Not logged in" });
    const tok = (request.headers.get("x-id-token") || "").trim();
    const s = await kv.get("auth:sess:" + (await authSha256(tok)), "json");
    return pj(200, { uid, username: s ? s.username : "" });
  }

  if (request.method === "POST" && path === "/auth/logout") {
    const tok = (request.headers.get("x-id-token") || "").trim();
    if (tok.startsWith("rs1.")) await kv.delete("auth:sess:" + (await authSha256(tok)));
    return pj(200, { status: "logged out" });
  }

  if (request.method !== "POST" || (path !== "/auth/register" && path !== "/auth/login")) {
    return pj(404, { error: "Not found" });
  }

  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const now = Date.now();
  let win = AUTH_RATE.get(ip);
  if (!win || now >= win.resetAt) { win = { n: 0, resetAt: now + 60000 }; AUTH_RATE.set(ip, win); }
  win.n++;
  if (win.n > 10) return pj(429, { error: "Too many attempts. Wait a minute." });

  let body = null;
  try { body = await request.json(); } catch { return pj(400, { error: "Send JSON" }); }
  const username = String((body && body.username) || "").trim().toLowerCase();
  const password = String((body && body.password) || "");
  if (!/^[a-z0-9_]{3,20}$/.test(username)) return pj(400, { error: "Username: 3-20 letters, numbers or _" });
  if (password.length < 8 || password.length > 200) return pj(400, { error: "Password: 8 to 200 characters" });

  const key = "auth:user:" + username;
  const existing = await kv.get(key, "json");

  if (path === "/auth/register") {
    if (existing) return pj(409, { error: "This username is taken" });
    const salt = new Uint8Array(16);
    crypto.getRandomValues(salt);
    const hash = new Uint8Array(await pbkdf2(password, salt, AUTH_ITER));
    const uidRaw = new Uint8Array(12);
    crypto.getRandomValues(uidRaw);
    const uid = "u_" + [...uidRaw].map((b) => b.toString(16).padStart(2, "0")).join("");
    await kv.put(key, JSON.stringify({ uid, username, salt: b64(salt), hash: b64(hash), iter: AUTH_ITER, created: now }));
    const s = await issueSession(env, uid, username);
    return pj(201, { uid, username, token: s.token, exp: s.exp });
  }

  // login
  if (!existing) return pj(401, { error: "Wrong username or password" });
  const check = new Uint8Array(await pbkdf2(password, unb64(existing.salt), existing.iter || AUTH_ITER));
  if (!sameBytes(check, unb64(existing.hash))) return pj(401, { error: "Wrong username or password" });
  const s = await issueSession(env, existing.uid, username);
  return pj(200, { uid: existing.uid, username, token: s.token, exp: s.exp });
}


/* ===== RS_SHORTS_PROFILE1 (Madusara 2026-12-21 19:37): Shorts profile pic
   cloud copy. Owner POST /my/profile (x-id-token, own profile witharai),
   GET /my/profile restore after username login, GET /profile?owner= public
   pic/name/bio anith users lata. Avatar dataURL size-capped (free guard). */
export function cleanProfile(body) {
  const name = String((body && body.name) || "").trim().slice(0, 60);
  const bio = String((body && body.bio) || "").trim().slice(0, 200);
  let avatar = String((body && body.avatar) || "");
  if (body && body.removeAvatar) avatar = "";
  if (avatar) {
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar)) return null;
    if (avatar.length > 200000) return null;
  }
  return { name, bio, avatar };
}
async function handleProfile(request, env, url) {
  const kv = env.POSTS_KV;
  if (!kv) return pj(503, { error: "Profile storage is not connected" });
  if (url.pathname === "/profile" && request.method === "GET") {
    const owner = String(url.searchParams.get("owner") || "").trim().replace(/^@/, "");
    if (!owner) return pj(400, { error: "owner ona" });
    let uid = owner;
    const mapped = await kv.get("profile-name:" + owner.toLowerCase()).catch(() => null);
    if (mapped) uid = mapped;
    const p = await kv.get("profile:" + uid, "json").catch(() => null);
    if (!p) return pj(200, { profile: null });
    return pj(200, { profile: { username: p.username || "", name: p.name || "", bio: p.bio || "", avatar: p.avatar || "" } });
  }
  const su = await sessionUser(request, env);
  if (!su) return pj(401, { error: "Login required" });
  if (url.pathname === "/my/profile" && request.method === "GET") {
    const p = await kv.get("profile:" + su.uid, "json").catch(() => null);
    return pj(200, { profile: p ? { username: p.username || su.username || "", name: p.name || "", bio: p.bio || "", avatar: p.avatar || "" } : null });
  }
  if (url.pathname === "/my/profile" && request.method === "POST") {
    const raw = await request.text();
    if (raw.length > 260000) return pj(413, { error: "Profile pic eka loku wadi." });
    let body = null;
    try { body = JSON.parse(raw); } catch { return pj(400, { error: "Send JSON" }); }
    const clean = cleanProfile(body);
    if (!clean) return pj(400, { error: "Profile pic eka hari na (jpg/png/webp, podi pic ekak danna)." });
    const prev = (await kv.get("profile:" + su.uid, "json").catch(() => null)) || {};
    const rec = { uid: su.uid, username: su.username || prev.username || "",
      name: clean.name, bio: clean.bio,
      avatar: body && body.removeAvatar ? "" : (clean.avatar || prev.avatar || ""),
      at: new Date().toISOString() };
    await kv.put("profile:" + su.uid, JSON.stringify(rec));
    if (rec.username) await kv.put("profile-name:" + rec.username.toLowerCase(), su.uid);
    return pj(200, { status: "saved", profile: { username: rec.username, name: rec.name, bio: rec.bio, avatar: rec.avatar } });
  }
  return pj(404, { error: "Not found" });
}

/* ---------- Per-user data and uploads (login required) ---------- */
const MY_DATA_MAX = 300 * 1024;
const MY_RATE = new Map();
async function handleMy(request, env, url) {
  const kv = env.POSTS_KV;
  if (!kv) return pj(503, { error: "User storage is not connected" });
  const uid = await verifiedUid(request, env);
  if (!uid) return pj(401, { error: "Login required" });
  const path = url.pathname;

  // Save or load this user's app data (travel plans, saved shorts, settings)
  if (path === "/my/data" && request.method === "GET") {
    const data = (await kv.get(`udata:${uid}`, "json")) || {};
    return pj(200, { data });
  }
  if (path === "/my/data" && request.method === "PUT") {
    const raw = await request.text();
    if (raw.length > MY_DATA_MAX) return pj(413, { error: "Data is too large" });
    let body = null;
    try { body = JSON.parse(raw); } catch { return pj(400, { error: "Send JSON" }); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return pj(400, { error: "Send a JSON object" });
    await kv.put(`udata:${uid}`, JSON.stringify(body));
    return pj(200, { status: "saved" });
  }

  // Upload a photo or video owned by this user (approved immediately when SHORTS_AUTO_APPROVE=1, else pending admin approval)
  if (path === "/my/upload" && request.method === "POST") {
    const bucket = env.SHORTS_BUCKET;
    if (!bucket) return pj(503, { error: "Uploads are not connected yet" });
    const now = Date.now();
    let win = MY_RATE.get(uid);
    if (!win || now >= win.resetAt) { win = { n: 0, resetAt: now + 60000 }; MY_RATE.set(uid, win); }
    win.n++;
    if (win.n > 5) return pj(429, { error: "Too many uploads. Try again in a minute." });
    const ctype = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    const ext = SHORTS_MEDIA_TYPES[ctype];
    if (!ext) return pj(415, { error: "Only mp4, webm, jpg, png or webp files" });
    const maxBytes = (parseInt(env.SHORTS_MAX_MB || "50", 10) || 50) * 1024 * 1024;
    const body = await request.arrayBuffer();
    if (body.byteLength === 0) return pj(400, { error: "Empty file" });
    if (body.byteLength > maxBytes) return pj(413, { error: "File is too large" });
    let caption = "";
    try { caption = decodeURIComponent(request.headers.get("x-caption") || "").trim().slice(0, 300); } catch { caption = ""; }
    const wantKey = `user/${uid}/${now.toString(36)}${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const stored = await shortsStoreUpload(kv, env, bucket, body, ctype, wantKey);
    if (stored.full) return pj(507, { error: SHORTS_FULL_MSG, code: "storage_full" });
    const key = stored.key;
    const item = {
      p: "up", id: key, key, src: `/shorts/media/${key}`, owner: uid,
      kind: ctype.startsWith("video/") ? "video" : "image", type: ctype, at: now, caption, title: caption,
    };
    const status = await shortsPublish(kv, env, item);
    const mine = (await kv.get(`uploads:${uid}`, "json")) || [];
    await kv.put(`uploads:${uid}`, JSON.stringify([{ key, kind: item.kind, at: now, status }, ...mine].slice(0, 200)));
    return pj(201, { status, key, deduped: !!stored.deduped });
  }

  // This user's uploads and their status
  if (path === "/my/uploads" && request.method === "GET") {
    const mine = (await kv.get(`uploads:${uid}`, "json")) || [];
    const approved = await shortsRead(kv, SHORTS_APPROVED);
    const rejectedOrPending = await shortsRead(kv, SHORTS_PENDING);
    const items = mine.map((u) => ({
      ...u,
      status: approved.some((x) => x.key === u.key) ? "approved" : rejectedOrPending.some((x) => x.key === u.key) ? "pending" : "rejected",
    }));
    return pj(200, { items });
  }

  return pj(404, { error: "Not found" });
}


/* ---------- Follow creators (login required, x-id-token) ---------- */
/* BANK followers-count accuracy (robot 2): a creator is ONE identity.
   Shorts videos carry owner=<uid>, while BANK/profile code may ask by
   username ("madusara"), "@Madusara" or uid. Those used to be separate
   followers:<name> lists, so the count split (live: uid=1, username=0)
   and Rs.1,000-per-1,000-followers earnings would read 0. Now every
   alias resolves to the canonical uid, legacy alias lists are merged
   and de-duplicated, self/duplicate/non-string entries never count,
   follow/unfollow always reconciles both sides (repairing a partial
   earlier write), and the old 5,000 cap no longer truncates the count. */
const FOLLOWS_MAX = 500;
const FOLLOWERS_MAX = 100000;
const followCleanOwner = (raw) => {
  const s = String(raw || "").trim().replace(/^[@\s]+/, "").replace(/\s+/g, " ").trim(); // ACC10: "@@name"/"@ name" = same creator
  /* RS_BANK_FOLLOWERS_ACC11: a handle/uid copied with sentence or share
     dots ("amindamadusara93.", "@name..", "u_<hex>.") read count 0 live
     while the bare form read 2, so BANK/profile asking that way showed
     0 followers / Rs.0. Usernames/uids never contain dots, so strip
     leading/trailing dots only when the bare form is a username/uid;
     display names with real dots stay untouched. */
  const bare = s.replace(/^\.+|\.+$/g, "");
  if (/^(u_[0-9a-f]+|[a-z0-9_]{3,20})$/i.test(bare)) return bare;
  /* RS_BANK_FOLLOWERS_ACC12: handle/uid copied with surrounding sentence
     punctuation ("(@name)", "\"name\"", "name,", "name!") returned HTTP 400
     live while the bare form read count 2. Usernames/uids contain none of
     these characters, so strip leading/trailing punctuation only when the
     bare form is a username/uid; display names stay untouched. */
  const bare2 = s.replace(/^[\s@.,;:!?()\[\]{}<>"'`]+|[\s@.,;:!?()\[\]{}<>"'`]+$/g, "");
  return /^(u_[0-9a-f]+|[a-z0-9_]{3,20})$/i.test(bare2) ? bare2 : s;
};
const followOwnerValid = (owner) => /^[\p{L}\p{N} _.\-]{1,80}$/u.test(owner);
async function followResolveOwner(kv, raw) {
  const owner = followCleanOwner(raw);
  const aliases = new Set([owner]);
  let canonical = owner;
  let username = "";
  if (/^u_[0-9a-f]+$/i.test(owner)) {
    /* RS_BANK_FOLLOWERS_ACC9: a uid owner is case-insensitive too.
       Live 2026-12-21: /followers?owner=U_<hex> returned count 0 while
       the same uid lower-case returned 2, because the uppercase form
       missed auth:uid:<uid> and followers:<uid> entirely — BANK/profile
       asking with a differently-cased uid would read 0 followers and
       Rs.0 milestones. Canonicalise to the lower-case uid and merge
       both alias lists (a legacy uppercase list must not split). */
    canonical = owner.toLowerCase();
    aliases.add(canonical);
    const mapped = await kv.get("auth:uid:" + canonical, "json").catch(() => null);
    if (mapped && mapped.username) {
      username = String(mapped.username).toLowerCase();
      aliases.add(username);
    }
  } else if (/^[a-z0-9_]{3,20}$/i.test(owner)) {
    const lower = owner.toLowerCase();
    aliases.add(lower);
    const rec = await kv.get("auth:user:" + lower, "json").catch(() => null);
    if (rec && rec.uid) {
      canonical = String(rec.uid);
      username = lower;
      aliases.add(canonical);
      aliases.add(username);
    } else {
      canonical = lower; // unregistered channel/handle: case must not split it
    }
  } else {
    // uid (or display name): recover the username alias if a previous
    // username lookup/follow recorded the reverse index.
    const mapped = await kv.get("auth:uid:" + owner, "json").catch(() => null);
    if (mapped && mapped.username) {
      username = String(mapped.username).toLowerCase();
      aliases.add(username);
    }
  }
  if (username && canonical) {
    // Best-effort reverse index so uid lookups merge the username list too.
    try { await kv.put("auth:uid:" + canonical, JSON.stringify({ username })); } catch (e) {}
  }
  return { owner, canonical, username, aliases: [...aliases].filter(Boolean) };
}
async function followReadFollowers(kv, resolved) {
  /* RS_BANK_FOLLOWERS_ACC8: a follower is ONE identity too. Legacy lists
     can hold the same person as "bob", "@Bob", "BOB" and "u_bob..." —
     case-sensitive dedupe counted them up to 4x (inflating the count and
     Rs.1,000 milestones), and unfollow only removed the uid form, so the
     legacy forms kept counting after unfollow. Canonicalise every entry
     (username -> uid via auth:user, uid lower-cased, @ stripped) before
     dedupe/self-check; modern uid entries need no extra KV read. */
  const seen = new Set();
  const out = [];
  const cache = new Map();
  const canon = async (raw) => {
    let id = raw.trim().replace(/^[@\s]+/, "").trim(); // ACC10: "@@bob" = bob
    const bareId = id.replace(/^\.+|\.+$/g, ""); // ACC11: "bob."/"u_<hex>." = same follower, not a second person
    if (/^(u_[0-9a-f]+|[a-z0-9_]{3,20})$/i.test(bareId)) id = bareId;
    const bareId2 = id.replace(/^[\s@.,;:!?()\[\]{}<>"'`]+|[\s@.,;:!?()\[\]{}<>"'`]+$/g, ""); // ACC12: "(bob)"/"bob," = same follower
    if (/^(u_[0-9a-f]+|[a-z0-9_]{3,20})$/i.test(bareId2)) id = bareId2;
    if (!id) return "";
    if (/^u_[0-9a-f]+$/i.test(id)) return id.toLowerCase();
    const lower = id.toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(lower)) return lower;
    if (!cache.has(lower)) {
      const rec = await kv.get("auth:user:" + lower, "json").catch(() => null);
      cache.set(lower, rec && rec.uid ? String(rec.uid).toLowerCase() : lower);
    }
    return cache.get(lower);
  };
  for (const alias of resolved.aliases) {
    const v = await kv.get(`followers:${alias}`, "json").catch(() => null);
    if (!Array.isArray(v)) continue;
    for (const x of v) {
      if (typeof x !== "string") continue;
      const id = await canon(x);
      if (!id || seen.has(id)) continue;
      if (id === String(resolved.canonical).toLowerCase() || (resolved.username && id === resolved.username)) continue; // self never counts
      seen.add(id);
      out.push(id);
    }
  }
  return out.slice(0, FOLLOWERS_MAX);
}
async function handleFollow(request, env, url) {
  const kv = env.POSTS_KV;
  if (!kv) return pj(503, { error: "User storage is not connected" });
  if (request.method === "GET" && url.pathname === "/followers") {
    const raw = followCleanOwner(url.searchParams.get("owner"));
    if (!followOwnerValid(raw)) return pj(400, { error: "Invalid owner" });
    const resolved = await followResolveOwner(kv, raw);
    const followers = await followReadFollowers(kv, resolved);
    return pj(200, { owner: resolved.canonical, username: resolved.username || undefined, count: followers.length, exact: true });
  }
  const uid = await verifiedUid(request, env);
  if (!uid) return pj(401, { error: "Login required" });
  let username = "";
  const tok = (request.headers.get("x-id-token") || "").trim();
  if (tok.startsWith("rs1.")) {
    const sess = await kv.get("auth:sess:" + (await authSha256(tok)), "json");
    username = (sess && sess.username) || "";
    if (username) { try { await kv.put("auth:uid:" + uid, JSON.stringify({ username: String(username).toLowerCase() })); } catch (e) {} }
  }
  const key = `follows:${uid}`;
  const read = async () => {
    const v = await kv.get(key, "json");
    const list = Array.isArray(v) ? v.filter((x) => typeof x === "string" && x.trim()) : [];
    const seen = new Set();
    return list.filter((x) => { const k = x.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  };
  if (request.method === "GET" && url.pathname === "/follows") {
    return pj(200, { follows: await read() });
  }
  if (request.method === "POST" && url.pathname === "/follow") {
    let body = null;
    try { body = await request.json(); } catch { return pj(400, { error: "Send JSON: {owner}" }); }
    const raw = followCleanOwner(body && body.owner);
    if (!followOwnerValid(raw)) return pj(400, { error: "Invalid owner" });
    const resolved = await followResolveOwner(kv, raw);
    if (resolved.canonical === uid || (username && resolved.username === String(username).toLowerCase()) ||
        (username && raw.toLowerCase() === String(username).toLowerCase())) {
      return pj(400, { error: "You cannot follow yourself" });
    }
    const aliasKeys = new Set(resolved.aliases.map((a) => a.toLowerCase()));
    const isAlias = (x) => aliasKeys.has(String(x).toLowerCase());
    const list = await read();
    const has = list.some(isAlias);
    const want = typeof (body && body.following) === "boolean" ? body.following : !has;
    if (want && !has && list.length >= FOLLOWS_MAX) return pj(400, { error: "Follow limit reached" });
    const next = want
      ? [resolved.canonical, ...list.filter((x) => !isAlias(x))].slice(0, FOLLOWS_MAX)
      : list.filter((x) => !isAlias(x));
    // Always reconcile BOTH sides, even when this side already looks
    // right: a partial earlier write must not leave the count stale.
    const followers = await followReadFollowers(kv, resolved);
    const fnext = (want ? [...new Set([uid, ...followers])] : followers.filter((x) => x !== uid)).slice(0, FOLLOWERS_MAX);
    await kv.put(key, JSON.stringify(next));
    await kv.put(`followers:${resolved.canonical}`, JSON.stringify(fnext));
    for (const alias of resolved.aliases) {
      if (alias !== resolved.canonical) {
        try { await kv.put(`followers:${alias}`, "[]"); } catch (e) {} // merged above; never double-count
      }
    }
    return pj(200, { owner: resolved.canonical, username: resolved.username || undefined, following: want, follows: next, followersCount: fnext.length, exact: true });
  }
  return pj(404, { error: "Not found" });
}


/* ---------- Messages (login required, participants only) ---------- */
const MSG_RATE = new Map();
async function handleMessages(request, env, url) {
  const kv = env.POSTS_KV;
  if (!kv) return pj(503, { error: "Messages are not connected" });
  const uid = await verifiedUid(request, env);
  if (!uid) return pj(401, { error: "Login required" });
  let username = "";
  const tok = (request.headers.get("x-id-token") || "").trim();
  if (tok.startsWith("rs1.")) {
    const sess = await kv.get("auth:sess:" + (await authSha256(tok)), "json");
    username = (sess && sess.username) || "";
  }
  const myName = username || uid;
  // Resolve a recipient given as username or uid to a uid.
  const resolve = async (raw) => {
    const to = String(raw || "").trim().replace(/^@/, "");
    if (!/^[\p{L}\p{N} _.\-]{1,80}$/u.test(to)) return null;
    if (/^[a-z0-9_]{3,20}$/.test(to.toLowerCase())) {
      const rec = await kv.get("auth:user:" + to.toLowerCase(), "json");
      if (rec && rec.uid) return { uid: rec.uid, name: to.toLowerCase() };
    }
    return { uid: to, name: to };
  };
  const threadKey = (other) => "msgs:" + [uid, other].sort().join(":");
  const readThread = async (other) => {
    const v = await kv.get(threadKey(other), "json");
    return Array.isArray(v) ? v : [];
  };
  const readInbox = async (who) => {
    const v = await kv.get("inbox:" + who, "json");
    return Array.isArray(v) ? v : [];
  };
  const touchInbox = async (who, entry) => {
    const list = (await readInbox(who)).filter((t) => t.with !== entry.with);
    await kv.put("inbox:" + who, JSON.stringify([entry, ...list].slice(0, 100)));
  };

  if (request.method === "GET" && url.pathname === "/inbox") {
    return pj(200, { threads: await readInbox(uid) });
  }
  if (request.method === "GET" && url.pathname === "/messages") {
    const other = await resolve(url.searchParams.get("with"));
    if (!other) return pj(400, { error: "Invalid user" });
    if (other.uid === uid) return pj(400, { error: "You cannot message yourself" });
    const messages = await readThread(other.uid);
    // Mark read in my inbox index.
    const inbox = await readInbox(uid);
    const hit = inbox.find((t) => t.with === other.uid);
    if (hit && hit.unread) { hit.unread = 0; await kv.put("inbox:" + uid, JSON.stringify(inbox)); }
    return pj(200, { with: other.uid, name: other.name, messages });
  }
  if (request.method === "POST" && url.pathname === "/messages") {
    const now = Date.now();
    let win = MSG_RATE.get(uid);
    if (!win || now >= win.resetAt) { win = { n: 0, resetAt: now + 60000 }; MSG_RATE.set(uid, win); }
    win.n++;
    if (win.n > 30) return pj(429, { error: "Too many messages. Try again in a minute." });
    let body = null;
    try { body = await request.json(); } catch { return pj(400, { error: "Send JSON: {to, text}" }); }
    const other = await resolve(body && body.to);
    if (!other) return pj(400, { error: "Invalid user" });
    if (other.uid === uid) return pj(400, { error: "You cannot message yourself" });
    const text = String((body && body.text) || "").trim().slice(0, 1000);
    if (!text) return pj(400, { error: "Message text required" });
    const msg = { id: now.toString(36) + Math.random().toString(36).slice(2, 8), from: uid, fromName: myName, text, at: now };
    const messages = [...(await readThread(other.uid)), msg].slice(-500);
    await kv.put(threadKey(other.uid), JSON.stringify(messages));
    const mine = (await readInbox(uid)).find((t) => t.with === other.uid);
    await touchInbox(uid, { with: other.uid, name: other.name, last: text.slice(0, 120), at: now, unread: 0 });
    const theirs = (await readInbox(other.uid)).find((t) => t.with === uid);
    await touchInbox(other.uid, { with: uid, name: myName, last: text.slice(0, 120), at: now, unread: ((theirs && theirs.unread) || 0) + 1 });
    return pj(201, { message: msg, messages });
  }
  return pj(404, { error: "Not found" });
}

/* ---------- Shorts comments (shared across users, KV comments:<videoKey>) ---------- */
const COMMENTS_RATE = new Map();
async function handleShortsComments(request, env, url) {
  const kv = env.POSTS_KV;
  if (!kv) return pj(503, { error: "Comments are not connected" });
  const cleanKey = (k) => String(k || "").trim().slice(0, 200);
  const validKey = (k) => /^[A-Za-z0-9:_\/.\-]{1,200}$/.test(k);
  const read = async (k) => {
    const v = await kv.get(`comments:${k}`, "json");
    return Array.isArray(v) ? v : [];
  };
  if (request.method === "GET" && url.pathname === "/shorts/comments") {
    const key = cleanKey(url.searchParams.get("key"));
    if (!validKey(key)) return pj(400, { error: "Invalid key" });
    return pj(200, { comments: await read(key) });
  }
  if (request.method === "POST" && url.pathname === "/shorts/comments") {
    const ip = request.headers.get("cf-connecting-ip") || "unknown";
    const now = Date.now();
    let win = COMMENTS_RATE.get(ip);
    if (!win || now >= win.resetAt) { win = { n: 0, resetAt: now + 60000 }; COMMENTS_RATE.set(ip, win); }
    win.n++;
    if (win.n > 20) return pj(429, { error: "Too many comments. Try again in a minute." });
    let body = null;
    try { body = await request.json(); } catch { return pj(400, { error: "Send JSON" }); }
    const key = cleanKey(body && body.key);
    const text = String((body && body.text) || "").trim().slice(0, 300);
    if (!validKey(key) || !text) return pj(400, { error: "key and text required" });
    let name = String((body && body.name) || "").trim().replace(/^@/, "").slice(0, 40);
    const uid = await verifiedUid(request, env);
    if (uid) {
      const tok = (request.headers.get("x-id-token") || "").trim();
      if (tok.startsWith("rs1.")) {
        const sess = await kv.get("auth:sess:" + (await authSha256(tok)), "json");
        if (sess && sess.username) name = sess.username;
      }
      if (!name) name = uid;
    }
    if (!/^[\p{L}\p{N} _.\-]{1,40}$/u.test(name)) name = "guest";
    const parent = cleanKey(body && body.parent) || null;
    const comment = {
      id: now.toString(36) + Math.random().toString(36).slice(2, 8),
      key, name, text, parent, likes: 0, at: now,
    };
    const list = await read(key);
    const next = [...list, comment].slice(-200);
    await kv.put(`comments:${key}`, JSON.stringify(next));
    return pj(201, { comment, comments: next });
  }
  if (request.method === "POST" && url.pathname === "/shorts/comments/like") {
    let body = null;
    try { body = await request.json(); } catch { return pj(400, { error: "Send JSON" }); }
    const key = cleanKey(body && body.key);
    const id = cleanKey(body && body.id);
    if (!validKey(key) || !id) return pj(400, { error: "key and id required" });
    const list = await read(key);
    const hit = list.find((c) => c.id === id);
    if (!hit) return pj(404, { error: "Comment not found" });
    hit.likes = (hit.likes || 0) + 1;
    await kv.put(`comments:${key}`, JSON.stringify(list));
    return pj(200, { id, likes: hit.likes });
  }
  return pj(404, { error: "Not found" });
}

/* ---------- Shared shorts (uses POSTS_KV, key prefix "shorts:") ---------- */
const SHORTS_APPROVED = "shorts:approved";
const SHORTS_PENDING = "shorts:pending";
const SHORTS_RATE = new Map();
const SHORTS_UP_RATE = new Map();
const SHORTS_MEDIA_TYPES = { "video/mp4": "mp4", "video/webm": "webm", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/* RS_FREE_STORAGE1 (Madusara 2026-12-21): Shorts videos save wenne Cloudflare R2
   (research-shorts) eke. R2 free tier eka 10GB; bill ekak enne nathuwa inna
   upload guard ekak danawa: usage eka 9GB (SHORTS_FREE_LIMIT_GB) langa weddi
   aluth upload nawaththala clear message ekak pennanawa. Ekama file eka
   deparak upload unoth SHA-256 dedupe karala ekama copy eka thiyagannawa,
   storage aparade yanne na. Usage eka bucket list eken manala KV eke
   winadi 10k cache karanawa. */
const SHORTS_STORAGE_KEY = "shorts:storage-usage";
function shortsFreeLimitBytes(env) {
  const b = parseInt(env.SHORTS_FREE_LIMIT_BYTES || "0", 10);
  if (b > 0) return b;
  const gb = parseFloat(env.SHORTS_FREE_LIMIT_GB || "9");
  return Math.floor((gb > 0 ? gb : 9) * 1024 * 1024 * 1024);
}
async function shortsStorageUsage(kv, bucket, force) {
  if (!force) {
    try {
      const c = await kv.get(SHORTS_STORAGE_KEY, "json");
      if (c && typeof c.bytes === "number" && Date.now() - (c.at || 0) < 600000) return c;
    } catch {}
  }
  let bytes = 0, objects = 0, cursor;
  do {
    const page = await bucket.list({ limit: 1000, cursor });
    for (const o of page.objects || []) { bytes += o.size || 0; objects++; }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  const u = { bytes, objects, at: Date.now() };
  try { await kv.put(SHORTS_STORAGE_KEY, JSON.stringify(u)); } catch {}
  return u;
}
// Store an upload under the free-tier guard. Returns {key, deduped} or
// {full:true, usage, limit} when storing it would pass the free limit.
async function shortsStoreUpload(kv, env, bucket, body, ctype, key) {
  const digest = await crypto.subtle.digest("SHA-256", body);
  const hash = [...new Uint8Array(digest)].map((x) => x.toString(16).padStart(2, "0")).join("");
  try {
    const seen = await kv.get(`shorts:hash:${hash}`, "json");
    if (seen && seen.key) {
      const head = await bucket.head(seen.key).catch(() => null);
      if (head) return { key: seen.key, deduped: true };
    }
  } catch {}
  const limit = shortsFreeLimitBytes(env);
  const usage = await shortsStorageUsage(kv, bucket, false);
  if (usage.bytes + body.byteLength > limit) return { full: true, usage, limit };
  await bucket.put(key, body, { httpMetadata: { contentType: ctype } });
  try { await kv.put(`shorts:hash:${hash}`, JSON.stringify({ key, size: body.byteLength, at: Date.now() })); } catch {}
  try {
    await kv.put(SHORTS_STORAGE_KEY, JSON.stringify({ bytes: usage.bytes + body.byteLength, objects: (usage.objects || 0) + 1, at: Date.now() }));
  } catch {}
  return { key, deduped: false };
}
const SHORTS_FULL_MSG = "Storage full: free space iwara yi, dan upload karanna ba. Admin ta kiyanna (bill ekak enne nathuwa nawaththala thiyenne).";


function shortsParse(raw) {
  const u = String(raw || "").trim().slice(0, 300);
  let m = u.match(/(?:youtube\.com\/shorts\/|youtu\.be\/|youtube\.com\/watch\?(?:[^#]*&)?v=)([A-Za-z0-9_-]{6,20})/);
  if (m) return { p: "yt", id: m[1], key: `yt:${m[1]}` };
  m = u.match(/tiktok\.com\/(?:@[^/\s]+\/video\/|embed\/v2\/|share\/video\/)(\d{8,25})/);
  if (m) return { p: "tt", id: m[1], key: `tt:${m[1]}` };
  return null;
}

async function shortsRead(kv, key) {
  try {
    const v = await kv.get(key, "json");
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}

// Parse a single-range "Range: bytes=..." header against a known object size.
// Returns null when the header is absent/malformed/multi-range (Range is then
// ignored and the full object served, as RFC 9110 allows), "unsatisfiable"
// when no byte of the object matches, or { start, end } (inclusive) otherwise.
function shortsRangeForSize(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(header || "").trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  if (size <= 0) return "unsatisfiable";
  if (m[1] === "") {
    // Suffix range: last N bytes.
    const n = parseInt(m[2], 10);
    if (n <= 0) return "unsatisfiable";
    return { start: Math.max(0, size - n), end: size - 1 };
  }
  const start = parseInt(m[1], 10);
  if (start >= size) return "unsatisfiable";
  const end = m[2] === "" ? size - 1 : Math.min(parseInt(m[2], 10), size - 1);
  if (end < start) return "unsatisfiable";
  return { start, end };
}

// Publish an uploaded short: straight to the approved list (visible to everyone)
// when SHORTS_AUTO_APPROVE=1, otherwise to the pending list for admin approval.
async function shortsPublish(kv, env, item) {
  if (env.SHORTS_AUTO_APPROVE === "1") {
    const approved = await shortsRead(kv, SHORTS_APPROVED);
    if (!approved.some((x) => x.key === item.key)) {
      await kv.put(SHORTS_APPROVED, JSON.stringify([item, ...approved].slice(0, 500)));
    }
    return "approved";
  }
  const pending = await shortsRead(kv, SHORTS_PENDING);
  await kv.put(SHORTS_PENDING, JSON.stringify([item, ...pending].slice(0, 300)));
  return "pending";
}

/* RS_DRIVE1 (Madusara 2026-12-21): Gmail Drive upload. Video eka user ge
   OWN Google Drive eke save wenawa (Madusara ge R2 eke newei), e nisa
   storage free. Browser eka direct Google Drive API ekata upload karala
   anyone-with-link reader permission danawa; Worker ekata enne metadata
   witharai. Google access token eka register welawata witharak verify
   karanna Worker ekata enawa — log/save karanne na. Playback ekata
   public Drive file eka /shorts/drive/<id> haraha range-stream karanawa. */
export const DRIVE_FILE_ID_RE = /^[A-Za-z0-9_-]{10,100}$/;
export function driveFileIdValid(id) { return DRIVE_FILE_ID_RE.test(String(id || "")); }
export function driveDownloadUrl(id) {
  return `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download&confirm=t`;
}
export function cleanDriveRegister(body, maxBytes) {
  const fileId = String((body && body.fileId) || "").trim();
  const type = String((body && body.type) || "").split(";")[0].trim().toLowerCase();
  const size = Number(body && body.size) || 0;
  if (!driveFileIdValid(fileId)) return null;
  if (!SHORTS_MEDIA_TYPES[type]) return null;
  if (!(size > 0) || size > maxBytes) return null;
  return {
    fileId, type, size,
    kind: type.startsWith("video/") ? "video" : "image",
    caption: String((body && body.caption) || "").trim().slice(0, 300),
    channel: String((body && body.channel) || "").trim().replace(/\s+/g, " ").slice(0, 60),
  };
}
const DRIVE_RATE = new Map();
// Verify the Google access token (drive.file scope, our client) and return
// {sub,name} or null. Token is used for this check + one metadata read only.
async function verifyGoogleDriveToken(request, env) {
  const m = /^Bearer\s+(.+)$/i.exec(request.headers.get("authorization") || "");
  const tok = m ? m[1].trim() : "";
  if (!tok || tok.length > 500 || !env.GOOGLE_CLIENT_ID) return null;
  try {
    const r = await fetchT(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(tok)}`, {}, 6000);
    if (!r.ok) return null;
    const d = await r.json();
    if ((d.audience || d.azp) !== env.GOOGLE_CLIENT_ID) return null;
    if (!String(d.scope || "").split(/\s+/).includes("https://www.googleapis.com/auth/drive.file")) return null;
    if (!(Number(d.expires_in) > 0)) return null;
    const u = await fetchT("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: "Bearer " + tok } }, 6000);
    if (!u.ok) return null;
    const p = await u.json();
    if (!p.sub) return null;
    return { sub: String(p.sub), name: String(p.name || "").slice(0, 60), token: tok };
  } catch { return null; }
}

async function handleShorts(request, env, url) {
  const kv = env.POSTS_KV;
  if (!kv) return pj(503, { error: "Shared shorts storage is not connected" });
  const path = url.pathname;

  // Public: approved shorts only
  if (request.method === "GET" && path === "/shorts") {
    const items = await shortsRead(kv, SHORTS_APPROVED);
    return new Response(JSON.stringify({ items }), {
      status: 200,
      headers: { ...PJSON, "Cache-Control": "public, max-age=60" },
    });
  }

  // Public submit: validated, rate limited per IP, stored as pending (or approved if SHORTS_AUTO_APPROVE=1)
  if (request.method === "POST" && path === "/shorts/submit") {
    const ip = request.headers.get("cf-connecting-ip") || "unknown";
    const now = Date.now();
    let win = SHORTS_RATE.get(ip);
    if (!win || now >= win.resetAt) { win = { n: 0, resetAt: now + 60000 }; SHORTS_RATE.set(ip, win); }
    win.n++;
    if (win.n > 5) return pj(429, { error: "Too many submissions. Try again in a minute." });

    let body = null;
    try { body = await request.json(); } catch { return pj(400, { error: "Send JSON: {url}" }); }
    const it = shortsParse(body && body.url);
    if (!it) return pj(400, { error: "Use a YouTube Shorts or tiktok.com/@user/video/... link" });

    const approved = await shortsRead(kv, SHORTS_APPROVED);
    if (approved.some((x) => x.key === it.key)) return pj(200, { status: "exists" });
    const pending = await shortsRead(kv, SHORTS_PENDING);
    if (pending.some((x) => x.key === it.key)) return pj(200, { status: "pending" });

    const item = { ...it, at: now };
    if (env.SHORTS_AUTO_APPROVE === "1") {
      await kv.put(SHORTS_APPROVED, JSON.stringify([item, ...approved].slice(0, 500)));
      return pj(201, { status: "approved" });
    }
    await kv.put(SHORTS_PENDING, JSON.stringify([item, ...pending].slice(0, 300)));
    return pj(201, { status: "pending" });
  }

  // Public media (approved uploads only, served from R2 with Range support)
  if ((request.method === "GET" || request.method === "HEAD") && path.startsWith("/shorts/media/")) {
    const bucket = env.SHORTS_BUCKET;
    const key = decodeURIComponent(path.slice("/shorts/media/".length));
    if (!bucket || !(key.startsWith("up/") || key.startsWith("user/")) || key.includes("..")) return new Response("Not found", { status: 404 });
    const approved = await shortsRead(kv, SHORTS_APPROVED);
    if (!approved.some((x) => x.key === key)) return new Response("Not found", { status: 404 });

    const rangeHeader = request.headers.get("range");
    // Only a single well-formed byte range is honoured; anything else
    // (malformed, multi-range) is ignored and the full object is served.
    const wantsRange = !!rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader.trim()) && rangeHeader.trim() !== "bytes=-";

    const mediaHeaders = (obj) => {
      const headers = new Headers();
      obj.writeHttpMetadata(headers);
      headers.set("etag", obj.httpEtag);
      headers.set("Accept-Ranges", "bytes");
      // Versioned media URLs (?mv=, v167) are immutable cache keys: cache
      // hard. Unversioned URLs must revalidate so a bad cached response
      // (the pre-PR#12 invalid 206) can never stick for a day again.
      const versioned = new URL(request.url).searchParams.has("mv");
      headers.set("Cache-Control", versioned ? "public, max-age=31536000, immutable" : "public, max-age=0, must-revalidate");
      headers.set("Access-Control-Allow-Origin", "*");
      return headers;
    };
    const rangeNotSatisfiable = (size) => new Response("Range not satisfiable", {
      status: 416,
      headers: {
        "Content-Range": `bytes */${size}`,
        "Accept-Ranges": "bytes",
        "Access-Control-Allow-Origin": "*",
      },
    });

    if (request.method === "HEAD") {
      const obj = await bucket.head(key);
      if (!obj) return new Response("Not found", { status: 404 });
      const headers = mediaHeaders(obj);
      const range = wantsRange ? shortsRangeForSize(rangeHeader, obj.size) : null;
      if (range === "unsatisfiable") return rangeNotSatisfiable(obj.size);
      if (range) {
        headers.set("Content-Range", `bytes ${range.start}-${range.end}/${obj.size}`);
        headers.set("Content-Length", String(range.end - range.start + 1));
        return new Response(null, { status: 206, headers });
      }
      headers.set("Content-Length", String(obj.size));
      return new Response(null, { status: 200, headers });
    }

    let obj;
    try {
      // Pass the range option ONLY when the client actually sent a Range
      // header: R2 reports obj.range even for a full-object read, and
      // answering 206 without Content-Range makes browsers reject the media.
      obj = wantsRange
        ? await bucket.get(key, { range: request.headers })
        : await bucket.get(key);
    } catch (e) {
      // R2 throws (error 10039) instead of returning a 416 for a range that
      // matches no byte of the object.
      if (!wantsRange || !String(e && e.message || e).includes("10039")) throw e;
      const head = await bucket.head(key);
      if (!head) return new Response("Not found", { status: 404 });
      return rangeNotSatisfiable(head.size);
    }
    if (!obj) return new Response("Not found", { status: 404 });
    const headers = mediaHeaders(obj);
    const r = wantsRange && obj.range && Number.isFinite(obj.range.offset) && Number.isFinite(obj.range.length)
      ? obj.range
      : null;
    if (r && r.length > 0) {
      const start = r.offset;
      const end = Math.min(start + r.length - 1, obj.size - 1);
      headers.set("Content-Range", `bytes ${start}-${end}/${obj.size}`);
      headers.set("Content-Length", String(end - start + 1));
      return new Response(obj.body, { status: 206, headers });
    }
    headers.set("Content-Length", String(obj.size));
    return new Response(obj.body, { status: 200, headers });
  }

  // Public upload: video or photo, stored in R2 (approved immediately when SHORTS_AUTO_APPROVE=1, else pending admin approval)
  if (request.method === "POST" && path === "/shorts/upload") {
    const bucket = env.SHORTS_BUCKET;
    if (!bucket) return pj(503, { error: "Uploads are not connected yet" });
    const ip = request.headers.get("cf-connecting-ip") || "unknown";
    const now = Date.now();
    let win = SHORTS_UP_RATE.get(ip);
    if (!win || now >= win.resetAt) { win = { n: 0, resetAt: now + 60000 }; SHORTS_UP_RATE.set(ip, win); }
    win.n++;
    if (win.n > 3) return pj(429, { error: "Too many uploads. Try again in a minute." });

    const ctype = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    const ext = SHORTS_MEDIA_TYPES[ctype];
    if (!ext) return pj(415, { error: "Only mp4, webm, jpg, png or webp files" });
    const maxBytes = (parseInt(env.SHORTS_MAX_MB || "50", 10) || 50) * 1024 * 1024;
    const declared = parseInt(request.headers.get("content-length") || "0", 10);
    if (declared > maxBytes) return pj(413, { error: "File is too large" });
    const body = await request.arrayBuffer();
    if (body.byteLength === 0) return pj(400, { error: "Empty file" });
    if (body.byteLength > maxBytes) return pj(413, { error: "File is too large" });

    let caption = "";
    try { caption = decodeURIComponent(request.headers.get("x-caption") || "").trim().slice(0, 300); } catch { caption = ""; }
    const rand = Math.random().toString(36).slice(2, 10);
    const wantKey = `up/${now.toString(36)}${rand}.${ext}`;
    const stored = await shortsStoreUpload(kv, env, bucket, body, ctype, wantKey);
    if (stored.full) return pj(507, { error: SHORTS_FULL_MSG, code: "storage_full" });
    const key = stored.key;
    const item = {
      p: "up", id: key, key, src: `/shorts/media/${key}`,
      kind: ctype.startsWith("video/") ? "video" : "image", type: ctype, at: now, caption, title: caption,
    };
    const status = await shortsPublish(kv, env, item);
    return pj(201, { status, key, deduped: !!stored.deduped });
  }

  // Public: free storage usage (R2 free tier guard, RS_FREE_STORAGE1)
  if (request.method === "GET" && path === "/shorts/storage") {
    const bucket = env.SHORTS_BUCKET;
    if (!bucket) return pj(503, { error: "Uploads are not connected yet" });
    const usage = await shortsStorageUsage(kv, bucket, false);
    const limit = shortsFreeLimitBytes(env);
    const gb = (n) => Math.round(n / 1073741824 * 100) / 100;
    return pj(200, { usedBytes: usage.bytes, usedGB: gb(usage.bytes), limitGB: gb(limit), freeGB: gb(Math.max(0, limit - usage.bytes)), objects: usage.objects || 0, full: usage.bytes >= limit });
  }

  // Gmail Drive upload: register a file the user uploaded to THEIR OWN
  // Drive (browser -> Google direct). We verify the Google token + file
  // metadata, then publish the link so it appears in the feed at once.
  if (request.method === "POST" && path === "/shorts/drive/register") {
    const who = await verifyGoogleDriveToken(request, env);
    if (!who) return pj(401, { error: "Google login eka verify karanna ba. Aye Gmail eken login wela try karanna." });
    const now = Date.now();
    let win = DRIVE_RATE.get(who.sub);
    if (!win || now >= win.resetAt) { win = { n: 0, resetAt: now + 60000 }; DRIVE_RATE.set(who.sub, win); }
    win.n++;
    if (win.n > 5) return pj(429, { error: "Too many uploads. Try again in a minute." });
    let body = null;
    try { body = await request.json(); } catch { return pj(400, { error: "Send JSON" }); }
    const maxBytes = (parseInt(env.SHORTS_MAX_MB || "50", 10) || 50) * 1024 * 1024;
    const clean = cleanDriveRegister(body, maxBytes);
    if (!clean) return pj(400, { error: "Drive file details hari na (mp4/webm/jpg/png/webp, 50MB athule)." });
    // Metadata read with the user's token proves the app can see the file
    // it just created in their Drive; mime/size from Google win.
    try {
      const mr = await fetchT(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(clean.fileId)}?fields=id,name,mimeType,size,trashed`,
        { headers: { Authorization: "Bearer " + who.token } }, 8000);
      if (!mr.ok) return pj(400, { error: "Drive file eka hoyaganna ba. Aye upload karanna." });
      const meta = await mr.json();
      if (meta.trashed) return pj(400, { error: "Drive file eka delete karala." });
      if (!SHORTS_MEDIA_TYPES[String(meta.mimeType || "").toLowerCase()]) return pj(415, { error: "Only mp4, webm, jpg, png or webp files" });
      clean.type = String(meta.mimeType).toLowerCase();
      clean.kind = clean.type.startsWith("video/") ? "video" : "image";
      if (Number(meta.size) > 0) clean.size = Number(meta.size);
      if (clean.size > maxBytes) return pj(413, { error: "File is too large" });
    } catch { return pj(502, { error: "Google Drive check karanna ba. Tikakin try karanna." }); }
    const key = `drive/${clean.fileId}`;
    const item = {
      p: "up", id: key, key, src: `/shorts/drive/${clean.fileId}`,
      owner: "g_" + who.sub, channel: clean.channel || who.name || "",
      kind: clean.kind, type: clean.type, size: clean.size, at: now,
      caption: clean.caption, title: clean.caption, storage: "drive",
    };
    const status = await shortsPublish(kv, env, item);
    return pj(201, { status, key, storage: "drive" });
  }

  // Public Drive playback: stream an approved public Drive file with Range
  // support so <video> seeking works. Only files registered above (in the
  // approved list) are proxied — never an arbitrary Drive id.
  if ((request.method === "GET" || request.method === "HEAD") && path.startsWith("/shorts/drive/")) {
    const fileId = decodeURIComponent(path.slice("/shorts/drive/".length));
    if (!driveFileIdValid(fileId)) return new Response("Not found", { status: 404 });
    const approved = await shortsRead(kv, SHORTS_APPROVED);
    const hit = approved.find((x) => x.key === `drive/${fileId}`);
    if (!hit) return new Response("Not found", { status: 404 });
    const range = request.headers.get("range");
    const wantsRange = !!range && /^bytes=\d*-\d*$/.test(range.trim()) && range.trim() !== "bytes=-";
    let up;
    try {
      up = await fetch(driveDownloadUrl(fileId), {
        method: request.method,
        headers: { "User-Agent": UA, ...(wantsRange ? { Range: range.trim() } : {}) },
        redirect: "follow",
      });
    } catch { return new Response("Drive file unavailable", { status: 502 }); }
    const upType = (up.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    // HTML back = private/deleted/scan page, not media.
    if (!up.ok && up.status !== 206) return new Response("Drive file unavailable", { status: 502 });
    if (upType === "text/html") return new Response("Drive file unavailable", { status: 502 });
    const headers = new Headers();
    headers.set("Content-Type", hit.type || upType || "application/octet-stream");
    headers.set("Accept-Ranges", "bytes");
    headers.set("Content-Disposition", "inline");
    headers.set("Cache-Control", "public, max-age=300");
    headers.set("Access-Control-Allow-Origin", "*");
    for (const h of ["content-length", "content-range", "etag", "last-modified"]) {
      const v = up.headers.get(h);
      if (v) headers.set(h, v);
    }
    return new Response(request.method === "HEAD" ? null : up.body, { status: up.status === 206 ? 206 : 200, headers });
  }

  // Admin only
  if (!(await adminOk(request, env, kv))) return pj(401, { error: "Admin token required" });

  if (request.method === "GET" && path === "/shorts/pending") {
    return pj(200, { items: await shortsRead(kv, SHORTS_PENDING) });
  }

  if (request.method === "POST" && (path === "/shorts/approve" || path === "/shorts/reject")) {
    let body = null;
    try { body = await request.json(); } catch { return pj(400, { error: "Send JSON: {key}" }); }
    const key = String(body && body.key || "");
    const pending = await shortsRead(kv, SHORTS_PENDING);
    const hit = pending.find((x) => x.key === key);
    if (!hit) return pj(404, { error: "Not in pending list" });
    await kv.put(SHORTS_PENDING, JSON.stringify(pending.filter((x) => x.key !== key)));
    if (path === "/shorts/approve") {
      const approved = await shortsRead(kv, SHORTS_APPROVED);
      if (!approved.some((x) => x.key === key)) {
        await kv.put(SHORTS_APPROVED, JSON.stringify([hit, ...approved].slice(0, 500)));
      }
      return pj(200, { status: "approved" });
    }
    return pj(200, { status: "rejected" });
  }

  return pj(404, { error: "Not found" });
}

async function handlePosts(request, env) {
  const url = new URL(request.url);
  const kv = env.POSTS_KV;
  if (!kv) return pj(503, { error: "Posts storage not connected" });
  const method = request.method;

  // Public: list published posts that are not hidden
  if (url.pathname === "/posts" && method === "GET") {
    const list = await getJson(kv, "posts", []);
    const visible = list
      .filter((p) => p.status === "published" && !p.hidden)
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (a.time < b.time ? 1 : -1))
      .slice(0, 50);
    return pj(200, { posts: visible.map(({ id, text, time, author, reports, pinned, mediaUrl, mediaType }) => ({
      id, text, time, pinned: !!pinned, author: author ? author.slice(0, 4) + "…" : "", reports: reports || 0,
      mediaUrl: mediaUrl || "", mediaType: mediaType || "",
    })) });
  }

  // Public: where to pay (admin can change it from the control panel; env values are the default)
  if (url.pathname === "/payment-info" && method === "GET") {
    const saved = await getJson(kv, "payinfo", null);
    const info = saved || { bankName: env.PAY_BANK || "", accountName: env.PAY_ACCOUNT_NAME || "", accountNo: env.PAY_ACCOUNT_NO || "", ezcash: env.PAY_EZCASH || "" };
    return pj(200, { ...info, price: env.SUB_PRICE_LKR || "800" });
  }

  // Public: a user says "I have paid" (manual bank / mobile wallet payment). Admin verifies and grants.
  if (url.pathname === "/subscribe/request" && method === "POST") {
    const uid = (await verifiedUid(request, env)) || "";
    if (!uid) return pj(401, { error: "Login required" });
    const body = await request.json().catch(() => null);
    const ref = (body?.ref || "").toString().trim().slice(0, 120);
    if (!ref) return pj(400, { error: "Payment reference is required" });
    const receipt = (body?.receipt || "").toString();
    if (!receipt) return pj(400, { error: "Upload the payment receipt (image)" });
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(receipt)) return pj(400, { error: "Receipt must be a JPG, PNG or WEBP image" });
    if (receipt.length > 2000000) return pj(413, { error: "Receipt image is too large (max about 1.5 MB)" });
    const reqs = await getJson(kv, "subreq", []);
    if (reqs.some((r) => r.userId === uid && r.status === "pending")) return pj(409, { error: "A request is already pending" });
    const rid = newId();
    await kv.put("receipt:" + rid, receipt, { expirationTtl: 60 * 60 * 24 * 60 });
    reqs.push({ id: rid, userId: uid, ref, at: new Date().toISOString(), status: "pending", hasReceipt: true });
    await kv.put("subreq", JSON.stringify(reqs.slice(-500)));
    return pj(201, { ok: true });
  }

  // Public: subscription status of a user
  if (url.pathname === "/me/subscription" && method === "GET") {
    const uid = (await verifiedUid(request, env)) || "";
    const sub = uid ? await getJson(kv, "sub:" + uid, null) : null;
    return pj(200, { active: !!(sub && sub.expiresAt > Date.now()), expiresAt: sub?.expiresAt || null, price: env.SUB_PRICE_LKR || "800" });
  }

  // Public: create a post (checked and held for review when needed)
  if (url.pathname === "/posts" && method === "POST") {
    const author = (await verifiedUid(request, env)) || "";
    if (!author) return pj(401, { error: "Login required" });
    if ((env.REQUIRE_SUB || "true") !== "false") {
      const sub = await getJson(kv, "sub:" + author, null);
      if (!sub || !(sub.expiresAt > Date.now())) return pj(402, { error: "Subscription required", price: env.SUB_PRICE_LKR || "800" });
    }
    const body = await request.json().catch(() => null);
    const text = (body?.text || "").trim();
    if (!text || text.length > 500) return pj(400, { error: "Text is required (max 500 characters)" });
    const banned = (env.BANNED_WORDS || "").split(",").map((w) => w.trim().toLowerCase()).filter(Boolean);
    if (banned.some((w) => text.toLowerCase().includes(w))) return pj(422, { error: "Post contains a banned word" });

    const rf = parseInt(env.REVIEW_FIRST ?? "3", 10);
    const reviewFirst = Number.isFinite(rf) ? rf : 3;
    const counts = await getJson(kv, "authors", {});
    const n = counts[author] || 0;
    counts[author] = n + 1;
    await kv.put("authors", JSON.stringify(counts));
    const status = (n < reviewFirst || env.REVIEW_ALL === "true") ? "pending" : "published";

    const list = await getJson(kv, "posts", []);
    let mediaUrl = "", mediaType = "";
    if (body?.mediaUrl) {
      let mu; try { mu = new URL(String(body.mediaUrl)); } catch (e) { return pj(400, { error: "mediaUrl is not a valid link" }); }
      const hosts = (env.MEDIA_HOSTS || "").split(",").map((h) => h.trim()).filter(Boolean);
      if (mu.protocol !== "https:" || (hosts.length && !hosts.includes(mu.hostname))) return pj(400, { error: "mediaUrl must be an https link from an allowed host" });
      mediaUrl = mu.toString();
      mediaType = body?.mediaType === "video" ? "video" : "image";
    }
    const post = { id: newId(), text, author, time: new Date().toISOString(), status, hidden: false, reports: 0, pinned: false, mediaUrl, mediaType };
    list.push(post);
    await kv.put("posts", JSON.stringify(list.slice(-2000)));
    if (status === "pending") await queueAdd(kv, post.id, "new author: first posts review");
    return pj(201, { ok: true, id: post.id, status });
  }

  // Public: report a post. Hidden automatically at the threshold.
  // Link reports from result cards (stored for admin review, deduped by URL)
  if (url.pathname === "/report/link" && method === "POST") {
    const body = await request.json().catch(() => null);
    const link = typeof body?.u === "string" ? body.u.trim() : "";
    if (!/^https?:\/\//i.test(link) || link.length > 2000) return pj(400, { error: "valid u (http/https URL) is required" });
    const list = await getJson(kv, "link_reports", []);
    const hit = list.find((x) => x.u === link);
    if (hit) hit.count = (hit.count || 1) + 1;
    else list.unshift({ u: link, t: String(body?.t || "").slice(0, 200), count: 1, at: Date.now() });
    await kv.put("link_reports", JSON.stringify(list.slice(0, 500)));
    return pj(200, { ok: true });
  }

  if (url.pathname === "/report" && method === "POST") {
    const body = await request.json().catch(() => null);
    const id = body?.id;
    if (!id) return pj(400, { error: "id is required" });
    const ha = parseInt(env.HIDE_AFTER ?? "2", 10);
    const hideAfter = Number.isFinite(ha) && ha > 0 ? ha : 2;
    const list = await getJson(kv, "posts", []);
    const p = list.find((x) => x.id === id);
    if (!p) return pj(404, { error: "Not found" });
    p.reports = (p.reports || 0) + 1;
    if (p.reports >= hideAfter && !p.hidden) {
      p.hidden = true;
      await queueAdd(kv, p.id, `hidden after ${p.reports} reports`);
    }
    await kv.put("posts", JSON.stringify(list));
    return pj(200, { ok: true, reports: p.reports, hidden: p.hidden });
  }

  // Admin (token required): review queue and actions
  if (url.pathname.startsWith("/admin")) {
    if (!(await adminOk(request, env, kv))) return pj(401, { error: "Unauthorized" });

    /* Change the admin token from the control panel (needs the current token) */
    if (url.pathname === "/admin/change-token" && method === "POST") {
      const body = await request.json().catch(() => null);
      const next = (body?.newToken || "").toString();
      if (next.length < 12) return pj(400, { error: "New token must be at least 12 characters" });
      if (next.length > 200) return pj(400, { error: "New token is too long" });
      if (!kv) return pj(503, { error: "POSTS_KV binding is needed to store the new token" });
      const salt = newId() + newId();
      await kv.put("admin:hash", JSON.stringify({ salt, hash: await sha256Hex(salt + ":" + next), changedAt: new Date().toISOString() }));
      await audit(kv, "change-admin-token", "token changed");
      return pj(200, { ok: true });
    }
    if (url.pathname === "/admin/receipt" && method === "GET") {
      const id = url.searchParams.get("id") || "";
      const img = id ? await kv.get("receipt:" + id) : null;
      if (!img) return pj(404, { error: "Receipt not found" });
      return pj(200, { image: img });
    }
    if (url.pathname === "/admin/payment-info" && method === "POST") {
      const body = await request.json().catch(() => null);
      const clean = (v) => (v || "").toString().trim().slice(0, 120);
      const info = { bankName: clean(body?.bankName), accountName: clean(body?.accountName), accountNo: clean(body?.accountNo), ezcash: clean(body?.ezcash) };
      await kv.put("payinfo", JSON.stringify(info));
      return pj(200, { ok: true });
    }
    if (url.pathname === "/admin/audit" && method === "GET") {
      return pj(200, { audit: (await getJson(kv, "audit", [])).slice(-200).reverse() });
    }
    if (url.pathname === "/admin/posts" && method === "GET") {
      const list = (await getJson(kv, "posts", [])).slice(-300).reverse();
      return pj(200, { posts: list });
    }
    if (url.pathname === "/admin/subscription-requests/reject" && method === "POST") {
      const body = await request.json().catch(() => null);
      const reqs = (await getJson(kv, "subreq", [])).map((r) => (r.id === body?.id && r.status === "pending" ? { ...r, status: "rejected" } : r));
      await kv.put("subreq", JSON.stringify(reqs));
      return pj(200, { ok: true });
    }
    if (url.pathname === "/admin/subscription-requests" && method === "GET") {
      return pj(200, { requests: (await getJson(kv, "subreq", [])).filter((r) => r.status === "pending") });
    }
    if (url.pathname === "/admin/subscription" && method === "POST") {
      const body = await request.json().catch(() => null);
      const uid = (body?.userId || "").trim();
      const days = Math.min(Math.max(parseInt(body?.days || "30", 10) || 30, 1), 400);
      if (!uid) return pj(400, { error: "userId is required" });
      const base = Math.max(Date.now(), (await getJson(kv, "sub:" + uid, { expiresAt: 0 })).expiresAt || 0);
      const expiresAt = base + days * 86400000;
      await kv.put("sub:" + uid, JSON.stringify({ expiresAt }));
      await audit(kv, "grant-subscription", uid + " +" + days + "d");
      const reqs = (await getJson(kv, "subreq", [])).map((r) => (r.userId === uid && r.status === "pending" ? { ...r, status: "approved" } : r));
      await kv.put("subreq", JSON.stringify(reqs));
      return pj(200, { ok: true, expiresAt });
    }
    if (url.pathname === "/admin/queue" && method === "GET") {
      return pj(200, { queue: await getJson(kv, "queue", []) });
    }
    if (url.pathname === "/admin/action" && method === "POST") {
      const body = await request.json().catch(() => null);
      const { id, action } = body || {};
      const list = await getJson(kv, "posts", []);
      const p = list.find((x) => x.id === id);
      if (!p) return pj(404, { error: "Not found" });
      if (action === "approve") { p.status = "published"; p.hidden = false; }
      else if (action === "restore") { p.hidden = false; }
      else if (action === "remove") { p.status = "removed"; p.hidden = true; }
      else if (action === "pin") { p.pinned = true; }
      else if (action === "unpin") { p.pinned = false; }
      else return pj(400, { error: "action must be approve, restore, remove, pin or unpin" });
      await kv.put("posts", JSON.stringify(list));
      await queueRemove(kv, id);
      await audit(kv, action, id);
      return pj(200, { ok: true, status: p.status, hidden: p.hidden });
    }
  }
  return pj(404, { error: "Not found" });
}

async function queueAdd(kv, id, reason) {
  const q = await getJson(kv, "queue", []);
  if (!q.some((x) => x.id === id)) q.push({ id, reason, at: new Date().toISOString() });
  await kv.put("queue", JSON.stringify(q.slice(-500)));
}
async function queueRemove(kv, id) {
  const q = (await getJson(kv, "queue", [])).filter((x) => x.id !== id);
  await kv.put("queue", JSON.stringify(q));
}


/* ===== In-app reader: open search results inside RESearch (SSRF-guarded fetch + extract) ===== */
export function readerUrlAllowed(raw) {
  let u; try { u = new URL(raw); } catch { return null; }
  if (!["http:", "https:"].includes(u.protocol)) return null;
  if (u.username || u.password) return null;
  if (u.port && !["80", "443"].includes(u.port)) return null;
  const h = u.hostname.toLowerCase().replace(/\.$/, "");
  if (!h || h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal") || h === "metadata.google.internal") return null;
  const ip4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ip4) {
    const [a, b] = [+ip4[1], +ip4[2]];
    if (a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224) return null;
  }
  if (h.includes(":")) { // IPv6 literal: only allow clearly public (not loopback/link-local/ULA)
    if (/^::1$|^fe[89ab]|^f[cd]/i.test(h)) return null;
  }
  if (!h.includes(".") && !ip4) return null;
  return u;
}
export function extractReadable(html, baseUrl) {
  const abs = (href) => { try { return new URL(decodeEnt(href || ""), baseUrl).toString(); } catch { return ""; } };
  let doc = String(html || "").slice(0, 1500000);
  const title = decodeEnt((doc.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "");
  const meta = (name) => decodeEnt((doc.match(new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]+content=["']([^"']*)["']`, "i")) || doc.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:name|property)=["']${name}["']`, "i")) || [])[1] || "");
  const description = meta("description") || meta("og:description");
  const image = abs(meta("og:image"));
  const fullDoc = doc; // nav/header links + img alt: crawler discovery needs them
  doc = doc.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<(nav|header|footer|aside|form|noscript|svg|iframe|table)[\s\S]*?<\/\1>/gi, " ");
  const candidates = [...doc.matchAll(/<article[\s\S]*?<\/article>/gi), ...doc.matchAll(/<main[\s\S]*?<\/main>/gi)].map((m) => m[0]);
  const longest = candidates.sort((a, b) => b.length - a.length)[0];
  const main = longest && longest.length > 2000 ? longest : ((doc.match(/<body[\s\S]*?<\/body>/i) || [doc])[0]);
  const blocks = [], seen = new Set();
  const marked = main
    .replace(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi, "\n\u0001IMG:$1\n")
    .replace(/<(h1|h2|h3|p|li|blockquote)[^>]*>/gi, "\n\u0001$1:")
    .replace(/<\/(h1|h2|h3|p|li|blockquote)>/gi, "\n");
  for (const part of marked.split("\n")) {
    if (blocks.length >= 120) break;
    const m = part.match(/^\u0001(IMG|h1|h2|h3|p|li|blockquote):([\s\S]*)$/);
    if (!m) continue;
    if (m[1] === "IMG") { const src = abs(m[2].trim()); if (/^https?:/i.test(src) && !/\.svg($|\?)/i.test(src) && !seen.has(src)) { seen.add(src); blocks.push({ t: "img", src }); } continue; }
    const text = decodeEnt(m[2]);
    if (m[1] === "li" && (text.length > 300 || blocks.filter((b) => b.t === "li").length >= 25)) continue;
    if (text.length < (m[1] === "p" ? 40 : 3) || seen.has(text)) continue;
    seen.add(text);
    blocks.push({ t: m[1].startsWith("h") ? "h" : m[1] === "li" ? "li" : "p", text: text.slice(0, 2000) });
  }
  const links = [], lseen = new Set();
  for (const m of fullDoc.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const url = abs(m[1]), text = decodeEnt(m[2].replace(/<[^>]+>/g, " "));
    if (!/^https?:/i.test(url) || lseen.has(url) || url === baseUrl) continue;
    if (text.length < 3 && !/\.(pdf|docx?|xlsx?|pptx?|odt|txt)($|\?)/i.test(url)) continue;
    const rel = ((m[0].match(/\brel=["']([^"']+)["']/i) || [])[1] || "").toLowerCase();
    lseen.add(url); links.push({ text: text.slice(0, 120), url, rel });
    if (links.length >= 60) break;
  }
  const images = [], iseen = new Set();
  for (const m of fullDoc.matchAll(/<img[^>]+>/gi)) {
    const tag = m[0];
    const src = abs((tag.match(/\bsrc=["']([^"']+)["']/i) || [])[1] || "");
    const alt = decodeEnt((tag.match(/\balt=["']([^"']*)["']/i) || [])[1] || "");
    if (!/^https?:/i.test(src) || iseen.has(src) || /\.svg($|\?)/i.test(src)) continue;
    if (/logo|icon|favicon|sprite|pixel|tracking/i.test(src) && alt.length < 8) continue;
    iseen.add(src); images.push({ src, alt: alt.slice(0, 160) });
    if (images.length >= 12) break;
  }
  return { title: title || baseUrl, description, image, blocks, links, images };
}
async function fetchReadable(u, ua) {
  for (let hop = 0; hop <= 4; hop++) {
    const r = await fetchT(u.toString(), { redirect: "manual", headers: { "User-Agent": ua, "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "en-LK,en;q=0.9,si;q=0.8", "Cache-Control": "no-cache" } }, 9000);
    if ([301,302,303,307,308].includes(r.status)) {
      const loc = r.headers.get("location"); if (!loc) break;
      u = readerUrlAllowed(new URL(loc, u).toString());
      if (!u) return { error: "Redirect blocked for safety.", status: 400 };
      continue;
    }
    if (!r.ok) return { error: `Site returned HTTP ${r.status}.`, status: 502, httpStatus: r.status };
    const ct = r.headers.get("content-type") || "";
    if (/image\//i.test(ct)) return { title: u.hostname, description: "", image: u.toString(), blocks: [{ t: "img", src: u.toString() }], links: [], images: [{ src: u.toString(), alt: "" }], url: u.toString(), site: u.hostname.replace(/^www\./, "") };
    if (!/text\/html|application\/xhtml|text\/plain/i.test(ct)) return { error: "This link is not a readable web page.", status: 415 };
    const html = (await r.text()).slice(0, 1500000);
    const data = extractReadable(html, u.toString());
    if (!data.blocks.length && data.description) data.blocks = [{ t: "p", text: data.description }];
    if (!data.blocks.length && data.image) data.blocks = [{ t: "img", src: data.image }];
    if (!data.blocks.length) return { error: "Page has no readable text (JavaScript app).", status: 502, empty: true, title: data.title, description: data.description, image: data.image, links: data.links };
    return { ...data, url: u.toString(), site: u.hostname.replace(/^www\./, "") };
  }
  return { error: "Too many redirects.", status: 502 };
}
async function indexedFallback(env, u) {
  if (!env) return null;
  try {
    if (env.DB) {
      const host = u.hostname.replace(/^www\./, "");
      const row = await env.DB.prepare("SELECT url,title,desc,snippet,image FROM pages WHERE url=? OR host=? OR host=? ORDER BY (url=?) DESC, at DESC LIMIT 1").bind(u.toString(), host, "www." + host, u.toString()).first().catch(() => null);
      if (row && (row.snippet || row.desc || row.title)) return { title: row.title || host, description: row.desc || "", image: row.image || "", blocks: [{ t: "p", text: row.snippet || row.desc || row.title }], links: [], url: u.toString(), site: host, fallback: "indexed", note: "Me page eka site eken kelinma ganna bari una. RESearch index eke save wela thiyana wisthara pennanawa." };
    }
  } catch {}
  return null;
}
async function readPage(rawUrl, env) {
  const start = readerUrlAllowed(rawUrl);
  if (!start) return { error: "This link cannot be opened in the reader.", status: 400 };
  const variants = [start];
  const altHost = start.hostname.startsWith("www.") ? start.hostname.slice(4) : "www." + start.hostname;
  variants.push(new URL(start.toString().replace(start.hostname, altHost)));
  if (start.protocol === "https:") { const h = new URL(start); h.protocol = "http:"; variants.push(h); }
  const uas = ["Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1", "Mozilla/5.0 (compatible; RESearchReader/1.0; +https://rawanasearch.github.io/RESearch/)"];
  let last = null;
  for (const v of variants) for (const ua of uas) {
    try { const d = await fetchReadable(new URL(v), ua); if (!d.error) return d; last = d; if (d.status === 400) return d; } catch (e) { last = { error: "Site eka load karanna bari una.", status: 502 }; }
  }
  const idx = await indexedFallback(env, start);
  if (idx) return idx;
  // Parent/homepage fallback: never a dead end for a moved/blocked deep page.
  const home = new URL("/", start);
  if (home.toString() !== start.toString()) {
    try { const d = await fetchReadable(home, uas[0]); if (!d.error) return { ...d, url: start.toString(), fallback: "home", note: "Illapu page eka site eken ganna bari una (block/move wela). Site eke home page eka pennanawa." }; } catch {}
  }
  return { ...(last || { error: "Site eka load karanna bari una.", status: 502 }), url: start.toString(), site: start.hostname.replace(/^www\./, ""), embed: start.toString() };
}
/* Full original site inside RESearch: proxy HTML (SSRF-guarded), strip frame
   blockers, base-tag relative assets, keep link clicks inside via /site. */
export function siteHtml(html, finalUrl, proxyBase) {
  let doc = String(html || "").slice(0, 2500000);
  doc = doc.replace(/<meta[^>]+http-equiv=["']?(?:content-security-policy|x-frame-options)["']?[^>]*>/gi, "");
  const base = `<base href="${finalUrl.replace(/"/g, "%22")}">`;
  const hook = `<script>(function(){function send(m){try{parent.postMessage({rsSite:m},"*")}catch(e){}}send("loaded");document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(!a)return;var u;try{u=new URL(a.getAttribute("href"),document.baseURI)}catch(x){return}if(!/^https?:$/.test(u.protocol))return;e.preventDefault();location.href="${proxyBase}/site?url="+encodeURIComponent(u.href);},true);})();</` + `script>`;
  if (/<head[^>]*>/i.test(doc)) doc = doc.replace(/<head[^>]*>/i, (m) => m + base);
  else doc = base + doc;
  if (/<\/body>/i.test(doc)) doc = doc.replace(/<\/body>/i, hook + "</body>");
  else doc += hook;
  return doc;
}
async function sitePage(rawUrl, proxyBase) {
  let u = readerUrlAllowed(rawUrl);
  if (!u) return new Response("This link cannot be opened inside RESearch.", { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
  for (let hop = 0; hop <= 4; hop++) {
    let r;
    try { r = await fetchT(u.toString(), { redirect: "manual", headers: { "User-Agent": ua, "Accept": "text/html,application/xhtml+xml,*/*;q=0.8", "Accept-Language": "en-LK,en;q=0.9,si;q=0.8" } }, 12000); }
    catch { break; }
    if ([301,302,303,307,308].includes(r.status)) {
      const loc = r.headers.get("location"); if (!loc) break;
      u = readerUrlAllowed(new URL(loc, u).toString());
      if (!u) break;
      continue;
    }
    const ct = r.headers.get("content-type") || "";
    if (r.ok && /text\/html|application\/xhtml/i.test(ct)) {
      const html = siteHtml(await r.text(), u.toString(), proxyBase);
      return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300", "Access-Control-Allow-Origin": "*" } });
    }
    break;
  }
  const err = `<!doctype html><meta charset=utf-8><body style="font-family:system-ui;padding:24px"><h2>Site eka athulen pennanna bari una</h2><p>Reader button eka obala balanna.</p><script>parent.postMessage({rsSite:"error"},"*")</` + `script></body>`;
  return new Response(err, { status: 502, headers: { "Content-Type": "text/html; charset=utf-8", "Access-Control-Allow-Origin": "*" } });
}
/* Autocomplete, Google-style: predictions reflect real searches, weighed by
   language, location (Sri Lanka), trending interest and past searches (the
   client puts history first). Sources are asked for LK-localised lists and
   merged by a deterministic score -- source agreement + position + prefix
   match + a small LK bonus -- instead of whichever fetch finished first. */
export function suggestLang(q) {
  const s = String(q || "");
  if (/[\u0D80-\u0DFF]/.test(s)) return "si"; // Sinhala script
  if (/[\u0B80-\u0BFF]/.test(s)) return "ta"; // Tamil script
  return "en";
}
const SINGLISH_WORDS = new Set(["eka","eke","ekak","mata","ona","balanna","kohomada","ada","heta","meka","ewa","karanna","karanne","ganna","yanna","enna","kiyanna","hadanna","mokakda","kauda","koheda","kochchara","ganne","thiyana","thiyena","hoyanna","ahanna","liyanna","kiyawanna","sindu","katha","puwath","hondai","neda","nathnam","balanna","denna","wenne","wenna","thiyanawa","innawa","giya","awa","kiwwa","karala","balala","ahala"]);
const SUGGEST_VARIANTS = { balana: "balanna", balane: "balanna", balann: "balanna", puvath: "puwath", kohomd: "kohomada", mokkd: "mokakda", karane: "karanne", epadi: "eppadi", sethigal: "seithigal", seithikal: "seithigal", parpathu: "parppathu", vilayatu: "vilayattu", inru: "indru" };
export function suggestVariantFix(q) {
  return String(q || "").trim().toLowerCase().replace(/\s+/g, " ")
    .split(" ").map((tok) => SUGGEST_VARIANTS[tok] || tok).join(" ");
}
export function isSinglish(q) {
  return suggestVariantFix(q).split(/[^a-z]+/).some((w) => SINGLISH_WORDS.has(w));
}
export function singlishCore(q) {
  const drop = new Set(["balanna","eka","eke","ekak","mata","ona","kohomada","karanna","kiyanna"]);
  return String(q || "").toLowerCase().trim().split(/\s+/).filter((w) => !drop.has(w)).join(" ");
}
export function singlishSuggestions(q) {
  const query = suggestVariantFix(q);
  if (!query || !isSinglish(query)) return [];
  if (["eka","eke","ekak"].includes(query))
    return ["ada news eka","cricket score eka","a level results eka balanna","gold price eka sri lanka","colombo weather eka"];
  const core = singlishCore(query), out = [];
  const push = (s) => { s = String(s || "").trim(); if (s && s !== query && !out.includes(s)) out.push(s); };
  if (/^ada\b/.test(query)) {
    if (/news|puwath/.test(query)) { push(query + " sinhala"); push("ada derana sinhala news"); push("ada hiru sinhala news"); push(query + " sri lanka"); }
    else { push("ada derana news"); push("ada hiru news"); push("ada sri lanka news"); push("ada cricket score"); push("ada gold price sri lanka"); }
  }
  if (/results|exam|a level|o level|a\/l|o\/l|scholarship/.test(query)) {
    push(query + " online"); if (core) { push(core + " sri lanka"); push(core + " doenets.lk"); }
  }
  if (/cricket|score/.test(query)) { push(query + " live"); push("sri lanka cricket live score eka"); if (core) push(core + " sri lanka"); }
  if (/sindu|song|lyrics/.test(query)) { push(query + " lyrics"); push(query + " sinhala"); push(query + " youtube"); }
  if (query === "mata ona") { push("mata ona deyak"); push("mata ona deyak lyrics"); }
  if (core && core !== query) push(core + " sri lanka");
  if (!/kohomada/.test(query) && !/sri lanka|sinhala/.test(query)) { push(query + " sri lanka"); push(query + " sinhala"); }
  return out.slice(0, 6);
}
/* Romanised Tamil (Tanglish): Sri Lankan Tamil users type "indru seithigal",
   "results eppadi parppathu" -- read as English/Indian Tamil that gave Sun TV
   India news and song junk. Same treatment as Singlish: curated LK Tamil
   completions (Thinakaran/Virakesari/Tamilwin/doenets) + LK ranking bonus. */
const TANGLISH_WORDS = new Set(["indru","inru","seithigal","seithi","seithikal","eppadi","eppo","enga","enna","yaar","vendum","vendam","parppathu","paarunga","sollunga","theriyum","ippo","ippodhu","naalai","netru","nethu","paadal","vilayattu","mazhai","ilankai","thamil","thamizh","seivathu","seiya","poga","varum","irukku","illai","aagum","mudiyum","kidaikkum","vaangalam","saapidu","veedu","oor","payanam"]);
export function isTanglish(q) {
  return suggestVariantFix(q).split(/[^a-z]+/).some((w) => TANGLISH_WORDS.has(w));
}
export function tanglishCore(q) {
  const drop = new Set(["eppadi","parppathu","paarunga","sollunga","vendum","enna"]);
  return String(q || "").toLowerCase().trim().split(/\s+/).filter((w) => !drop.has(w)).join(" ");
}
export function tanglishSuggestions(q) {
  const query = suggestVariantFix(q);
  if (!query || !isTanglish(query)) return [];
  if (query === "eppadi")
    return ["o/l results eppadi parppathu","a/l results eppadi parppathu","indru seithigal eppadi paarppathu","online eppadi seivathu sri lanka"];
  const core = tanglishCore(query), out = [];
  const push = (s) => { s = String(s || "").trim(); if (s && s !== query && !out.includes(s)) out.push(s); };
  if (/seithi|news/.test(query)) {
    push(query + " sri lanka tamil"); push("thinakaran seithigal"); push("virakesari seithigal");
    push("tamilwin seithigal"); push(query + " ilankai");
  }
  if (/results|exam|a level|o level|a\/l|o\/l|scholarship/.test(query)) {
    push(query + " online"); if (core) { push(core + " sri lanka"); push(core + " doenets.lk"); }
  }
  if (/vilayattu|cricket|score/.test(query)) { push(query + " live score"); push("sri lanka cricket live score"); }
  if (/paadal|song|lyrics/.test(query)) { push(query + " lyrics"); push(query + " tamil"); push(query + " youtube"); }
  if (/mazhai|weather|vaanilai/.test(query)) { push("colombo mazhai indru"); push(query + " sri lanka"); }
  if (core && core !== query) push(core + " sri lanka");
  if (!/sri lanka|ilankai|tamil/.test(query)) { push(query + " sri lanka"); push(query + " tamil"); }
  return out.slice(0, 6);
}
export function lkExamSuggestions(q) {
  const query = String(q || "").trim().toLowerCase().replace(/\s+/g, " ");
  const m = query.match(/^(a level|o level|a\/l|o\/l|scholarship)(\s+results?)?$/);
  if (!m) return [];
  const base = m[1] + " results";
  return [base + " sri lanka", base + " doenets.lk", base + " online sri lanka", base + " release date sri lanka"];
}
/* LK teacher brands typed as one token: "rwphysics" led with bare "physics"
   2nd and "echem" with echemistry/ecchymosis above echem.lk. Google predicts
   the brand the user typed (navigational), so curated brand rows lead and
   rankSuggestions drops rows that are not that brand. */
const BRAND_SUGGESTIONS = {
  rwphysics: ["rwphysics.com", "rw physics classes", "rw physics youtube", "rw physics facebook"],
  echem: ["echem.lk", "echem lk login", "amila dasanayake chemistry", "echem lk classes"],
};
export function brandSuggestions(q) {
  const query = String(q || "").trim().toLowerCase();
  if (BRAND_SUGGESTIONS[query]) return [...BRAND_SUGGESTIONS[query]];
  if (query.length >= 5) for (const b of Object.keys(BRAND_SUGGESTIONS))
    if (b.startsWith(query)) return [...BRAND_SUGGESTIONS[b]];
  return [];
}
export function isBrandQuery(q) { return !!BRAND_SUGGESTIONS[String(q || "").trim().toLowerCase()]; }
/* LK utility intent typed without a place ("electricity bill chek") predicted
   KSA/Oman/Pakistan rows. Location: the Sri Lankan service is the prediction. */
export function lkUtilitySuggestions(q) {
  const query = suggestVariantFix(q);
  if (/electricity bill|විදුලි බිල/.test(query)) return ["electricity bill check online sri lanka", "ceb electricity bill check", "electricity bill check sri lanka"];
  if (/water bill/.test(query)) return ["water bill check online sri lanka", "waterboard bill check sri lanka"];
  if (/train timetable|train time table|දුම්රිය කාලසටහන/.test(query) && !/sri lanka|colombo|kandy|galle|jaffna/.test(query))
    return ["train timetable sri lanka", "railway timetable sri lanka"];
  if (/lotter/.test(query) && !/sri lanka/.test(query)) return ["lottery results sri lanka", "nlb lottery results", "dlb lottery results"];
  return [];
}
const WORD_COMPLETIONS = [["cric", "cricket"], ["weath", "weather"], ["resul", "results"], ["schol", "scholarship"], ["phys", "physics"], ["chem", "chemistry"], ["biol", "biology"], ["tuition", "tuition"], ["univer", "university"], ["sinhal", "sinhala"], ["colomb", "colombo"], ["exam", "exam"], ["gold", "gold"], ["news", "news"]];
export function wordCompletionSuggestions(q) {
  const query = suggestVariantFix(q);
  const toks = query.split(" ");
  const last = toks[toks.length - 1] || "";
  if (last.length < 3) return [];
  const hit = WORD_COMPLETIONS.find(([pre, full]) => last !== full && full.startsWith(last) && last.length >= Math.min(4, pre.length));
  if (!hit) return [];
  const done = [...toks.slice(0, -1), hit[1]].join(" ");
  const out = [done];
  if (hit[1] === "cricket") out.push(done + " live score", done + " live");
  if (hit[1] === "results" || hit[1] === "weather" || hit[1] === "scholarship") out.push(done + " sri lanka");
  if (hit[1] === "physics" || hit[1] === "chemistry" || hit[1] === "biology") out.push(done + " classes sri lanka");
  return out;
}
export function rankSuggestions(q, lists) {
  const query = String(q || "").trim().toLowerCase();
  const qLang = suggestLang(query);
  const sing = isSinglish(query);
  const tang = isTanglish(query);
  const scores = new Map();
  (lists || []).forEach((list, li) => {
    const weight = [4, 3, 3, 2][li] ?? 1; // Singlish curated, DDG-LK, Bing, Google
    (list || []).forEach((x, i) => {
      const t = String(x || "").trim().toLowerCase().replace(/\s+/g, " ");
      if (!t || t === query || t.length > 80 || /^https?:\/\//.test(t)) return;
      // Source junk Google would not predict: "ada newspaper ada ok" /
      // "ada newsletter" / "ada news crypto" for "ada news" (ADA is also a
      // crypto ticker). Drop only when the user did not type that word.
      if (/\bada ok\b/.test(t) && !/\bada ok\b/.test(query)) return;
      if (/\bnewsletter\b/.test(t) && !/\bnewsletter\b/.test(query)) return;
      if (/\bcrypto\b/.test(t) && /\b(news|puwath|seithi|seithigal)\b/.test(query) && !/\bcrypto\b/.test(query)) return;
      // "ada newsday resort and spa" / "ada newday resort hotel" for "ada
      // news": Newsday is a US paper, the resort is in Turkey -- neither is
      // the Sri Lankan news the user typed. Drop unless typed.
      if (/\b(newsday|newday)\b/.test(t) && !/\b(newsday|newday)\b/.test(query)) return;
      if (/\b(resort|spa|hotel)\b/.test(t) && /\b(news|puwath|seithi|seithigal)\b/.test(query) && !/\b(resort|spa|hotel)\b/.test(query)) return;
      let s = weight / (i + 1);
      if (query && t.startsWith(query)) s += 1.5;               // true completion of what was typed
      else if (query && t.split(" ").some((w) => w.startsWith(query.split(" ").pop()))) s += 0.4;
      // Keep the words typed: a prediction that drops a typed content word
      // ("a level sri lanka" for "a level results balanna") ranks below true
      // completions. Singlish/Tanglish filler words are exempt.
      if (query) for (const tok of query.split(" "))
        if (tok.length > 2 && !SINGLISH_WORDS.has(tok) && !TANGLISH_WORDS.has(tok) && !t.split(/[^a-z0-9]+/).some((x) => x.startsWith(tok) || tok.startsWith(x))) s -= 2.0;
      if (/sri lanka|colombo|\.lk\b/.test(t)) s += 1.0;        // location signal
      if (/\b(plans|carrier|verizon|t-mobile|at&t)\b/.test(t) && !/\b(plans|carrier)\b/.test(query)) s -= 2.5; // US carrier junk, not LK
      // LK exam intent: "a level result" led with UK "results day 2026"
      // rows, Sri Lanka rows 5th. Location weighs exam predictions too.
      if (/\b(a level|o level|a\/l|o\/l|scholarship)\b/.test(query)) {
        if (/sri lanka|doenets/.test(t)) s += 1.5;
        if (/\bresults day\b/.test(t) && !/sri lanka/.test(t)) s -= 1.5; // UK results day
      }
      // Teacher/domain token: "rwphysics" -> "physics" drops the typed
      // prefix; "rw physical therapy" is a US clinic chain, not RW Physics.
      if (query && !query.includes(" ") && !t.includes(" ") && t !== query && query.endsWith(t)) s -= 3.5;
      if (query && !query.includes(" ") && t.replace(/[^a-z0-9]/g, "").startsWith(query)) s += 2.0; // keeps whole typed token (rwphysics.com, rw physics)
      if (/\b(physical therapy|physiotherapy|physiotherapist)\b/.test(t) && !/therap|physio/.test(query)) s -= 1.5;
      // Exact LK brand: keep only that brand / its teacher, drop lookalike
      // words ("echemistry", "ecchymosis", bare "physics" for rwphysics).
      if (isBrandQuery(query)) {
        const spaced = query === "rwphysics" ? "rw physics" : "\u0000";
        const keep = new RegExp("(^|\\s)" + query + "(\\s|\\.|$|portal|login)").test(t)
          || t.includes(spaced) || /roshan wickramaarachchi|amila dasanayake/.test(t);
        if (!keep) return;
        if (/\.lk\b|\.com\b/.test(t)) s += 2.0;
      }
      // Foreign place the user did not type ("electricity bill check ksa",
      // "physics teacher sg"): location weighs predictions to Sri Lanka.
      if (/\b(ksa|oman|pakistan|fesco|lesco|mepco|india|chennai|singapore|sg|dubai|qatar|kuwait|bangladesh|nepal|malaysia|uk|usa)\b/.test(t)
          && !/\b(ksa|oman|pakistan|india|chennai|singapore|sg|dubai|qatar|kuwait|bangladesh|nepal|malaysia|uk|usa)\b/.test(query)) s -= 3.0;
      // "amila dasanayake phys" -> physics, not "physical classes".
      if (/\b(phys|physic)$/.test(query) && /\bphysical\b/.test(t)) s -= 3.0;
      if (/\bteacher/.test(query) && /sri lanka/.test(t)) s += 1.0;
      if (qLang !== "en") s += suggestLang(t) === qLang ? 1.0 : -0.5; // answer in the language typed
      if (sing) s += (isSinglish(t) || /sri lanka|colombo|\.lk\b|sinhala|derana|hiru/.test(t)) ? 1.0 : -0.8; // Singlish typed -> Singlish/LK predictions, not foreign junk
      if (tang) s += /sun tv|india|chennai|tamil nadu/.test(t) ? -1.2 : (isTanglish(t) || /sri lanka|colombo|\.lk\b|tamil|thinakaran|virakesari|tamilwin|doenets/.test(t)) ? 1.0 : -0.8; // Tanglish typed -> LK Tamil predictions, not Indian channels
      const prev = scores.get(t);
      scores.set(t, prev ? prev + s + 1.2 : s);                 // agreement across sources
    });
  });
  return [...scores.entries()].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length).map(([t]) => t);
}
/* Empty-box trending, LK-weighted: the LK Trends feed still leads with
   foreign football/reality rows ("arsenal vs man utd", "bigg boss tamil")
   above Sri Lankan ones. Google weighs location, so Sinhala/Tamil-script
   and LK rows rise first; nothing is dropped, order only. */
export function rankTrending(list) {
  const lk = /sri lanka|colombo|kandy|galle|jaffna|\.lk\b|derana|hiru|doenets|lkr|rupee|a\/l|o\/l|sl w|sl vs|sinhala|tamilwin|virakesari|thinakaran/;
  const foreign = /arsenal|man utd|manchester|liverpool|chelsea|al-nassr|al hilal|bigg boss|premier league|la liga|nba|nfl|real madrid|barcelona|avengers|marvel|doomsday/;
  return (list || []).map((t, i) => {
    const s = String(t || "").toLowerCase();
    let score = -i * 0.01; // keep feed order within a band
    if (/[\u0D80-\u0DFF\u0B80-\u0BFF]/.test(s)) score += 3;
    if (lk.test(s)) score += 2;
    if (foreign.test(s)) score -= 2;
    if (/\bvs\b/.test(s) && !lk.test(s) && !/[\u0D80-\u0DFF\u0B80-\u0BFF]/.test(s)) score -= 1.5; // foreign fixture, not LK
    return { t, score };
  }).sort((a, b) => b.score - a.score).map((x) => x.t);
}
/* The LK Trends feed can still be foreign-heavy (live: arsenal, al-nassr,
   nz vs aus, a South African cricketer in the top 8, only 3 LK rows).
   Google's empty box is location-first, so guarantee at least 4 Sri Lankan
   rows in the top 8 with evergreen LK searches; real feed rows keep order. */
const LK_TRENDING_FILL = ["sri lanka cricket live score", "ada derana news", "a level results sri lanka", "gold price sri lanka", "weather colombo", "usd to lkr"];
export function lkTrendingFill(list) {
  const ranked = rankTrending(list || []);
  const isLk = (t) => /[\u0D80-\u0DFF\u0B80-\u0BFF]/.test(t)
    || /sri lanka|colombo|kandy|galle|jaffna|\.lk\b|derana|hiru|doenets|lkr|rupee|a\/l|o\/l|sl w|sl vs|sinhala|tamilwin|virakesari|thinakaran/.test(t);
  const top = ranked.slice(0, 8);
  if (top.filter(isLk).length >= 4) return top;
  const lkRows = ranked.filter(isLk);
  const rest = ranked.filter((t) => !isLk(t));
  const out = [...lkRows];
  for (const f of LK_TRENDING_FILL) { if (out.length >= 4) break; if (!out.includes(f)) out.push(f); }
  for (const t of rest) { if (out.length >= 8) break; out.push(t); }
  return out.slice(0, 8);
}
export function parseTrendingRss(xml) {
  const out = [], seen = new Set();
  for (const m of String(xml || "").matchAll(/<item>[\s\S]*?<title>(?:<!\[CDATA\[)?([^<\]]+)/g)) {
    const t = m[1].replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').trim().toLowerCase();
    if (t && !seen.has(t)) { seen.add(t); out.push(t); }
  }
  return out;
}
let trendingCache = { at: 0, list: [] };
async function trendingFor() {
  // Zero-query state, like Google: tapping the empty box shows what Sri Lanka
  // is searching now (Google Trends LK RSS), cached 30 min per isolate.
  if (Date.now() - trendingCache.at < 1800000 && trendingCache.list.length) return trendingCache.list;
  try {
    const r = await fetchT("https://trends.google.com/trending/rss?geo=LK", { headers: { "User-Agent": UA } }, 3000);
    if (r.ok) {
      const list = lkTrendingFill(parseTrendingRss(await r.text()).slice(0, 20));
      if (list.length) { trendingCache = { at: Date.now(), list }; return list; }
    }
  } catch {}
  return trendingCache.list.length ? trendingCache.list
    : ["sri lanka cricket", "sri lanka news today", "weather colombo", "gold price sri lanka", "usd to lkr", "al results sri lanka"];
}
async function suggestFor(q) {
  q = suggestVariantFix(q);
  if (!q) return trendingFor();
  const grab = (url) => fetchT(url, { headers: { "User-Agent": UA } }, 2500)
    .then(async (r) => { if (!r.ok) return []; const d = await r.json(); return d?.[1] || []; }).catch(() => []);
  // DuckDuckGo kl=lk-en and Google gl=lk return Sri-Lanka-localised
  // predictions keyless (verified: "best phone" -> "best phone in sri lanka",
  // "best phone mart negombo"); Bing has no working LK market param here.
  const jobs = [
    grab(`https://duckduckgo.com/ac/?q=${encodeURIComponent(q)}&type=list&kl=lk-en`),
    grab(`https://api.bing.com/osjson.aspx?query=${encodeURIComponent(q)}`),
    grab(`https://suggestqueries.google.com/complete/search?client=firefox&hl=${suggestLang(q)}&gl=lk&q=${encodeURIComponent(q)}`),
  ];
  // Location signal the datacenter IP cannot give: for local/commercial
  // intent ("best phone", "gold price") also ask for the Sri Lanka form of
  // the query, the way Google localises predictions to where you are.
  if (!/sri lanka|colombo|\.lk\b/i.test(q) &&
      /\b(best|price|buy|shop|shops|near|under|cheap|deal|deals|offer|jobs|hotel|restaurant|weather|news|results|exam|course|classes|tuition|rent|salary)\b/i.test(q)) {
    const first = q.toLowerCase().split(/\s+/)[0];
    jobs.push(grab(`https://duckduckgo.com/ac/?q=${encodeURIComponent(q + " sri lanka")}&type=list&kl=lk-en`)
      .then((l) => l.filter((x) => String(x).toLowerCase().startsWith(first))));
  }
  if (isSinglish(q) || isTanglish(q)) {
    const core = isSinglish(q) ? singlishCore(q) : tanglishCore(q);
    if (core && core !== q.toLowerCase()) {
      const first = core.split(/\s+/)[0];
      jobs.push(grab(`https://duckduckgo.com/ac/?q=${encodeURIComponent(core + " sri lanka")}&type=list&kl=lk-en`)
        .then((l) => l.filter((x) => String(x).toLowerCase().startsWith(first))));
    }
  }
  const lists = [[...brandSuggestions(q), ...lkUtilitySuggestions(q), ...wordCompletionSuggestions(q), ...singlishSuggestions(q), ...tanglishSuggestions(q), ...lkExamSuggestions(q)], ...(await Promise.all(jobs))];
  const out = rankSuggestions(q, lists);
  if (out.length < 4) for (const t of relatedFor(q)) if (!out.includes(t.toLowerCase())) out.push(t.toLowerCase());
  return out.slice(0, 8);
}


/* ===== RESearchBot: our own crawler + index (like Googlebot, max free-tier scale) =====
   Two backends, same code path:
   - D1 (env.DB, preferred): pages/postings/queue tables. Free tier ~100k rows
     written/day is the real ceiling (not robots per run). 25 robots/run every
     6 min = 240 runs/day x 25 = ~6,000 pages/day, the same throughput as ~33
     robots every 8 min, for free: terms/page 12, meta docs 4/run, authority
     updates 20/run and a pagesToday self-throttle (d1GuardPerRun) keep D1
     rows under the 100k/day free ceiling even at the higher cadence. Workers free subrequests (50/invocation) still fit
     (~25 page fetches + robots/sitemaps); cron invocations are negligible
     against the 100k requests/day free allowance. More parallel robots in one
     run, Queues, or a GitHub Actions crawler would all still hit the same D1
     100k rows/day wall, so run frequency is the free lever.
   - KV fallback (POSTS_KV): postings are sharded into 16 idxs:<n> keys and a
     whole run's index is flushed once per shard, so a 20-page run costs
     ~20 page writes + <=16 shard writes + queue/stats ~= 40 writes (was ~21
     writes PER PAGE). KV runs are throttled to every ~2h (cron is 6 min)
     to stay far under the ~1,000 KV writes/day shared with posts/messages:
     ~240 pages/day. Legacy idx:<term> keys are still read by search.
   There are not "a million robots": CRAWL_CONCURRENCY parallel fetchers
   (default 25) inside one Worker invocation, per-host politeness preserved. */
const BOT_UA = "RESearchBot/1.0 (+https://rawanasearch.github.io/RESearch/)";
const CRAWL_SEEDS = [
  // Government / public services
  "https://www.gov.lk/", "https://www.srilanka.travel/", "https://www.doenets.lk/",
  "https://www.railway.gov.lk/", "https://www.meteo.gov.lk/", "https://www.eta.gov.lk/",
  "https://www.immigration.gov.lk/", "https://www.sltb.gov.lk/", "https://www.mfa.gov.lk/",
  "https://www.parliament.lk/", "https://www.cbsl.gov.lk/", "https://www.customs.gov.lk/",
  "https://www.ird.gov.lk/", "https://www.health.gov.lk/", "https://www.education.gov.lk/",
  "https://www.rda.gov.lk/", "https://www.waterboard.lk/", "https://www.ceb.lk/",
  "https://www.police.lk/", "https://www.dmt.gov.lk/", "https://www.land.gov.lk/",
  // News
  "https://www.adaderana.lk/", "https://www.dailymirror.lk/", "https://www.newsfirst.lk/",
  "https://www.hirunews.lk/", "https://www.theisland.lk/", "https://www.ft.lk/",
  "https://www.sundaytimes.lk/", "https://www.lankadeepa.lk/", "https://www.dinamina.lk/",
  "https://www.dailynews.lk/", "https://www.newswire.lk/", "https://economynext.com/",
  "https://www.bbc.com/sinhala", "https://www.bbc.com/tamil",
  // Sport / reference
  "https://www.srilankacricket.lk/", "https://si.wikipedia.org/wiki/ශ්‍රී_ලංකාව",
  "https://en.wikipedia.org/wiki/Sri_Lanka", "https://ta.wikipedia.org/wiki/இலங்கை",
  // Universities / education
  "https://www.pdn.ac.lk/", "https://www.cmb.ac.lk/", "https://www.mrt.ac.lk/",
  "https://www.sjp.ac.lk/", "https://www.kln.ac.lk/", "https://www.ruh.ac.lk/",
  "https://www.jfn.ac.lk/", "https://www.ou.ac.lk/", "https://www.ugc.ac.lk/",
  // Jobs / shopping / classifieds / travel
  "https://www.topjobs.lk/", "https://ikman.lk/", "https://www.daraz.lk/",
  "https://www.singer.lk/", "https://www.abans.com/", "https://www.softlogic.lk/",
  "https://www.keellssuper.com/", "https://www.srilankan.com/", "https://www.airport.lk/",
  // Banks / telcos / utilities
  "https://www.boc.lk/", "https://www.peoplesbank.lk/", "https://www.nsb.lk/",
  "https://www.dialog.lk/", "https://www.mobitel.lk/", "https://www.slt.lk/",
  "https://www.hutch.lk/", "https://www.airtel.lk/",
  // More universities / education
  "https://www.wayamba.ac.lk/", "https://www.sab.ac.lk/", "https://www.rjt.ac.lk/",
  "https://www.esn.ac.lk/", "https://www.seu.ac.lk/", "https://www.nie.lk/",
  "https://e-thaksalawa.moe.gov.lk/",
  // Tourism / sport / classifieds
  "https://www.sltda.gov.lk/", "https://www.olympic.lk/", "https://www.riyasewana.com/",
  "https://www.patpat.lk/", "https://www.wow.lk/",
  "https://www.nlb.lk/", "https://www.dlb.lk/", "https://goldpricetoday.lk/",
  // LK institutions added 2026-12-21 (crawl robot 2, HTTP-200 verified):
  // finance, more universities, official services, Sinhala/Tamil news, daily life
  "https://www.cse.lk/", "https://www.sec.gov.lk/", "https://www.hnb.lk/",
  "https://www.sampath.lk/", "https://www.amanabank.lk/",
  "https://www.vau.ac.lk/", "https://gwu.ac.lk/", "https://www.sliit.lk/",
  "https://www.nsbm.ac.lk/",
  "https://elections.gov.lk/", "https://www.rgd.gov.lk/", "https://www.trc.gov.lk/",
  "https://www.ntc.gov.lk/", "https://www.slpa.lk/", "https://www.nmra.gov.lk/",
  "https://www.divaina.lk/", "https://www.virakesari.lk/", "https://www.tamilmirror.lk/",
  "https://xpress.jobs/", "https://pickme.lk/", "https://www.kapruka.com/",
  "https://www.autolanka.com/", "https://www.hitad.lk/", "https://www.glomark.lk/",
  // lk-institution-seeds-v3 (crawl robot 2, verified 2026-12-21): Tamil news
  // (ta pages were 12/980), missing banks/universities/official services
  "https://www.thinakaran.lk/", "https://www.tamilwin.com/",
  "https://www.combank.lk/", "https://www.dfcc.lk/", "https://www.seylan.lk/",
  "https://www.uwu.ac.lk/", "https://www.ocu.ac.lk/",
  "https://www.drp.gov.lk/", "https://www.labourdept.gov.lk/",
  "https://www.supremecourt.lk/",
];
/* Bump when CRAWL_SEEDS / LK_TEACHER_SEEDS grow: runCrawl re-queues seeds at
   once on a version change instead of waiting for the daily lastSeed timer,
   so a newly added Sri Lankan site enters the frontier on the next run. */
export const CRAWL_SEED_VERSION = 7; /* lk-discovery-cc-fresh: seed dedupe + teacher-seeds-v6 requeue (crawl2) */
/* Guruwarunge (teachers'/tutors') sites — many are NOT .lk (e.g. RWphysics.com),
   so they are seeded + discovered explicitly, not only via *.lk. */
export const LK_TEACHER_SEEDS = [
  "https://rwphysics.com/", "https://echem.lk/", "https://www.mytutor.lk/", "https://edumix.lk/institutes",
  "https://www.vertexaca.lk/",
  // Verified LK education / past-paper / notes sites (2026-12-20)
  "https://notes.lk/", "https://govdoc.lk/", "https://www.advancedlevel.lk/",
  "https://studybank.lk/", "https://pastpaper.com.lk/", "https://pastpapers.club/",
  "https://hiroshmendis.com/", "https://academy.idasara.org/", "https://ap.lk/",
  // teacher-seeds-v3: curated subject-teacher sites (restore, SERP21)
  "https://www.rchem.lk/", "https://aimaths.lk/", "https://panthi.lk/", "https://esiphala.lk/",
  "https://mackenzieenglish.lk/", "https://rainbowenglish.lk/", "https://ictworld.lk/",
  "https://hitict.com/", "https://ictcampus.lk/", "https://tharindukrishantha.lk/",
  // teacher-seeds-v4: commerce/arts teacher sites, verified live 2026-12-21
  "https://mrbs.lk/", "https://epasala.org/", "https://sisunet.lk/courses/",
  // teacher-seeds-v5: accounting teacher, verified live 2026-12-21
  "https://faizanjiffry.lk/", "https://econlanka.com/",
  // teacher-seeds-v6: A/L platform (geography/history/agriculture), verified live 2026-12-21, robots search=yes
  "https://www.pixeliskole.lk/al-classes",
];
export const LK_TEACHER_HOSTS = ["rwphysics.com", "echem.lk", "mytutor.lk", "edumix.lk", "vertexaca.lk",
  "notes.lk", "govdoc.lk", "advancedlevel.lk", "studybank.lk", "pastpaper.com.lk",
  "pastpapers.club", "hiroshmendis.com", "academy.idasara.org", "ap.lk",
  "rchem.lk", "aimaths.lk", "panthi.lk", "esiphala.lk", "mackenzieenglish.lk",
  "rainbowenglish.lk", "ictworld.lk", "hitict.com", "ictcampus.lk", "tharindukrishantha.lk",
  "mrbs.lk", "epasala.org", "sisunet.lk", "faizanjiffry.lk", "econlanka.com", "pixeliskole.lk"];
export const LK_TEACHER_QUERIES = [
  "Sri Lanka A/L physics tuition teacher website", "Sri Lanka A/L chemistry tuition classes website",
  "Sri Lanka combined maths tuition teacher website", "Sri Lanka A/L biology tuition classes website",
  "Sri Lanka O/L maths science tuition teacher website", "Sri Lanka English tuition classes website",
  "Sri Lanka A/L ICT tuition teacher website", "Sri Lanka tuition institute classes website",
  "Sri Lanka A/L economics business studies tuition teacher website",
];
export function isLkHost(host) { return /\.lk$/i.test(String(host || "")); }
export function isTeacherHost(host) {
  const h = String(host || "").replace(/^www\./, "").toLowerCase();
  return LK_TEACHER_HOSTS.some((t) => h === t || h.endsWith("." + t));
}
/* Madusara 2026-12-20: "ape index eke mulinma lankawata adala siyalu
   web bitu ganna" — Sri Lanka first, ALL of it. LK-relevant = .lk,
   teacher sites, and the known Sri Lankan sites that live on foreign
   domains (tourism, EconomyNext, Abans/Keells/SriLankan, Sinhala/Tamil
   Wikipedia + BBC Sinhala/Tamil). Everything else is foreign and waits
   behind every LK page in the frontier. */
export const LK_RELEVANT_HOSTS = ["srilanka.travel", "economynext.com", "abans.com",
  "keellssuper.com", "srilankan.com", "riyasewana.com", "si.wikipedia.org", "ta.wikipedia.org",
  "kapruka.com", "autolanka.com", "xpress.jobs", "tamilwin.com"]; /* lk-seeds-v3 */
export function isLkRelevantUrl(urlOrHost) {
  let h = String(urlOrHost || "").toLowerCase(), path = "";
  try { if (h.includes("://")) { const u = new URL(h); h = u.hostname; path = u.pathname; } } catch {}
  h = h.replace(/^www\./, "");
  if (isLkHost(h) || isTeacherHost(h)) return true;
  if (LK_RELEVANT_HOSTS.some((t) => h === t || h.endsWith("." + t))) return true;
  if (h === "bbc.com" && /^\/(sinhala|tamil)(\/|$)/.test(path)) return true;
  return false;
}
/* Crawl budget is per SITE (Google hostload): www.example.lk and
   example.lk are one host for politeness, pause and batch caps, even
   though both URLs may exist. Counting them separately let one site
   take 6 of 25 robot slots and dodged a 429 host-pause via the twin. */
export function hostKey(hostOrUrl) {
  let h = String(hostOrUrl || "").toLowerCase();
  try { if (h.includes("://")) h = new URL(h).hostname; } catch {}
  return h.replace(/^www\./, "");
}
/* Thin page (Google: crawled, not indexed): a non-home page with almost
   no real body text is a listing shell / JS stub, not a document. Its
   links still get followed for discovery, but it earns no index slot
   (and a stale indexed copy is dropped). Homepages and structured
   (JSON-LD/OG) pages are exempt: many LK homepages are JS-heavy. */
export function isThinPage({ url = "", text = "", structured = false } = {}) {
  let path = "/"; try { path = new URL(url).pathname || "/"; } catch {}
  if (path === "/" || structured) return false;
  return String(text || "").replace(/\s+/g, " ").trim().length < 120;
}
/* Queue budget per SITE (Google crawl prioritisation): one foreign host
   (en.wikipedia.org had 140 queued) must not fill the frontier while LK /
   teacher pages wait, and URLs queued before a crawlable rule existed
   (tag/author archives, internal search) or as www+apex twins are dead
   weight. Teacher sites get the deepest queue, .lk next, foreign least.
   Explicit demand (submit/search/seed/teacher/recrawl) is never capped. */
export function queueHostCap(hostOrUrl) {
  const h = hostKey(hostOrUrl);
  return isTeacherHost(h) ? 150 : isLkHost(h) ? 100 : isLkRelevantUrl(h) ? 60 : 15;
}
const QUEUE_CAP_EXEMPT = new Set(["submit", "seed", "teacher", "recrawl"]);
/* Search demand is real demand only for the sites RESearch exists for:
   every search enqueues its top results, so a blanket search exemption
   let one foreign host (en.wikipedia.org, 100 queued vs its 40 cap)
   refill the frontier forever through searches alone. LK/teacher
   search results stay exempt; foreign ones obey the host cap (an
   already-queued URL still gets its priority upgrade). */
export function queueCapExempt(src, url) {
  if (QUEUE_CAP_EXEMPT.has(src)) return true;
  if (src !== "search") return false;
  return isLkRelevantUrl(url);
}
/* Frontier expiry (Google crawl demand: perceived inventory): a URL
   that sat queued 30+ days at low priority is inventory junk, not
   demand — it inflates the queue and, via host caps, blocks fresher
   URLs from the same site. Explicit/high-priority demand never expires. */
export const QUEUE_STALE_MS = 30 * 86400000;
export function pruneQueueItems(queue, now = Date.now()) {
  const pri = (it) => it.pri ?? crawlPriority(it.url, it.depth || 0, it.src || "link");
  const drop = [], seenPath = new Map();
  let keep = [];
  for (const it of queue || []) {
    if (!crawlableUrl(it.url)) { drop.push(it.url); continue; } // queued before the rule
    if (it.at > 0 && now - it.at > QUEUE_STALE_MS && pri(it) < 70 && !queueCapExempt(it.src, it.url)) {
      drop.push(it.url); continue; // stale low-priority frontier entry
    }
    let key = it.url;
    try { const u = new URL(it.url); key = hostKey(u.hostname) + u.pathname + u.search; } catch {}
    const prev = seenPath.get(key);
    if (prev) { // www+apex twin: keep higher priority, then the apex URL
      const winner = pri(it) > pri(prev) || (pri(it) === pri(prev) && it.url.length < prev.url.length) ? it : prev;
      drop.push((winner === it ? prev : it).url);
      seenPath.set(key, winner);
      continue;
    }
    seenPath.set(key, it);
  }
  keep = [...seenPath.values()];
  const byHost = new Map();
  for (const it of keep) {
    if (queueCapExempt(it.src, it.url)) continue;
    const h = hostKey(it.url);
    if (!byHost.has(h)) byHost.set(h, []);
    byHost.get(h).push(it);
  }
  const capped = new Set();
  for (const [h, items] of byHost) {
    const cap = queueHostCap(h);
    if (items.length <= cap) continue;
    items.sort((a, b) => pri(b) - pri(a) || (a.at || 0) - (b.at || 0));
    for (const it of items.slice(cap)) { capped.add(it.url); drop.push(it.url); }
  }
  return { keep: keep.filter((it) => !capped.has(it.url)), drop };
}
/* URL canonicalisation, Google-style: tracking, session, sort/filter
   (faceted navigation), print/AMP and share parameters do not change the
   page's content, so those variants must collapse to ONE canonical URL
   instead of each eating crawl budget + an index slot as a "duplicate".
   Content parameters (id, page, lang, cat, p...) are kept, and the rest
   are sorted so ?b=1&a=2 and ?a=2&b=1 are the same URL. /amp and a bare
   /index.html|php are the same document as the clean path. */
const DROP_CRAWL_PARAMS = /^(utm_.*|fbclid|gclid|gbraid|wbraid|dclid|msclkid|twclid|li_fat_id|igshid|mc_cid|mc_eid|_ga|_gl|yclid|srsltid|gad_source|vero_.*|wickedid|ref|referrer|session.*|sid|phpsessid|jsessionid|sort|order|orderby|order_by|direction|per_page|filter.*|facet.*|min_price|max_price|rating_filter|replytocom|add-to-cart|removed_item|amp|output|print|share|shared)$/i;
export function normalizeCrawlUrl(raw) {
  const u = readerUrlAllowed(raw);
  if (!u) return null;
  u.hash = "";
  for (const k of [...u.searchParams.keys()])
    if (DROP_CRAWL_PARAMS.test(k)) u.searchParams.delete(k);
  // Pagination page 1 is the base document (?page=1 / ?paged=1 duplicate
  // the clean URL), and Blogger ?m=1/?m=0 is the mobile shell of the
  // same post (many LK teacher blogs share ?m=1 links) — collapse both
  // to the canonical URL instead of queueing/indexing a duplicate or
  // rejecting the only link to the page (pagination-param-canonical).
  for (const k of ["page", "paged"])
    if (u.searchParams.get(k) === "1") u.searchParams.delete(k);
  if (/(^|\.)blogspot\.[a-z]{2,}(\.[a-z]{2})?$/i.test(u.hostname)
      && /^[01]$/.test(u.searchParams.get("m") || ""))
    u.searchParams.delete("m");
  u.searchParams.sort();
  if (u.pathname.length > 1) u.pathname = u.pathname.replace(/\/+$/, "");
  u.pathname = u.pathname.replace(/\/amp$/i, "") || "/";
  if (!u.search) u.pathname = u.pathname.replace(/\/index\.(html?|php|aspx?)$/i, "") || "/";
  return u.toString();
}
export const FILE_KINDS = { pdf: "pdf", doc: "doc", docx: "doc", xls: "sheet", xlsx: "sheet",
  ppt: "slides", pptx: "slides", odt: "doc", ods: "sheet", odp: "slides", rtf: "doc", txt: "text", csv: "sheet" };
export function fileKind(raw) {
  try { const m = new URL(raw).pathname.match(/\.([a-z0-9]+)$/i);
    return m ? (FILE_KINDS[m[1].toLowerCase()] || null) : null; } catch { return null; }
}
export function imageKind(raw) {
  try { return /\.(jpe?g|png|webp|gif|avif)$/i.test(new URL(raw).pathname); } catch { return false; }
}
export function fileTitle(raw) {
  try { return decodeURIComponent(new URL(raw).pathname.split("/").pop() || "")
    .replace(/\.[a-z0-9]+$/i, "").replace(/[-_+.]+/g, " ").replace(/\s+/g, " ").trim(); } catch { return ""; }
}
export function crawlableUrl(raw) {
  const norm = normalizeCrawlUrl(raw);
  if (!norm) return null;
  const u = new URL(norm);
  // Documents (pdf/doc/sheet/slides/text) ARE indexable metadata; media,
  // archives and assets are not queued (images are indexed from page alt/og).
  if (/\.(zip|rar|7z|apk|exe|dmg|mp3|mp4|mov|avi|mkv|jpg|jpeg|png|gif|webp|avif|svg|css|js|json|xml|ico|woff2?)$/i.test(u.pathname)) return null;
  if (/\/(login|logout|signin|signup|register|cart|checkout|admin|wp-admin|wp-login|account|profile\/edit|search)(\/|$|\?)/i.test(u.pathname)) return null;
  // Internal site-search result pages (?s=, ?search=, ?query=, ?keyword=)
  // are infinite thin duplicates — Google does not crawl/index them.
  for (const k of u.searchParams.keys())
    if (/^(s|search|query|keyword|keywords|kw)$/i.test(k)) return null;
  // Thin archive shells (Google crawl waste): tag/author listings and
  // calendar archives re-list the same posts; deep pagination likewise.
  // The posts themselves arrive via sitemap/feed/links. A dated ARTICLE
  // (/2026/12/20/slug) is not an archive and stays crawlable.
  if (/\/(tag|tags|author)\//i.test(u.pathname)) return null;
  // WordPress duplicate shells (crawl robot 5, wp-shell-skip): /feed/,
  // /comments/feed/, /trackback/, /embed/ and comment-page-N re-serve
  // the same post as XML or a stripped copy, and /wp-json/ + ?rest_route=
  // are API JSON, not pages. Google does not index them; each one queued
  // eats frontier budget (LK teacher/news sites are mostly WordPress)
  // and can take an index slot as a garbled duplicate. pruneQueueItems
  // re-checks crawlableUrl, so shells already queued drop on next run.
  // A real article slug merely containing these words (/feed-the-needy,
  // /embedded-systems) does not match: whole final segment only.
  if (/\/(feed|trackback|embed)\/?$/i.test(u.pathname)) return null;
  if (/\/comment-page-\d+\/?$/i.test(u.pathname)) return null;
  if (/\/wp-json(\/|$)/i.test(u.pathname)) return null;
  for (const k of u.searchParams.keys())
    if (/^(feed|rest_route|cpage)$/i.test(k)) return null;
  if (/^\/(19|20)\d\d(\/(0?[1-9]|1[0-2])(\/(0?[1-9]|[12]\d|3[01]))?)?\/?$/.test(u.pathname)) return null;
  const pageNo = (u.pathname.match(/\/page\/(\d+)\/?$/i) || [])[1];
  if (pageNo && parseInt(pageNo, 10) >= 3) return null;
  for (const k of ["paged", "m", "tag", "author"])
    if (u.searchParams.has(k) && (k !== "paged" || parseInt(u.searchParams.get(k), 10) >= 3)) return null;
  // Same deep-pagination rule for the ?page=N form (pagination-param-
  // canonical): /page/3 and ?paged=3 were skipped but ?page=3..N queued
  // forever as thin listing duplicates; page 2 stays for discovery.
  if (u.searchParams.has("page") && parseInt(u.searchParams.get("page"), 10) >= 3) return null;
  if (norm.length > 300) return null;
  return norm;
}
export function parseRobots(text) {
  const groups = []; let cur = null; const sitemaps = [];
  for (const rawLine of String(text || "").split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i); if (!m) continue;
    const key = m[1].toLowerCase(), val = m[2].trim();
    if (key === "sitemap") { sitemaps.push(val); continue; }
    if (key === "user-agent") {
      if (!cur || cur.rules.length || cur.delay) { cur = { agents: [], rules: [], delay: 0 }; groups.push(cur); }
      cur.agents.push(val.toLowerCase()); continue;
    }
    if (!cur) continue;
    if (key === "disallow" && val) cur.rules.push({ allow: false, path: val });
    else if (key === "allow" && val) cur.rules.push({ allow: true, path: val });
    else if (key === "crawl-delay") cur.delay = Math.min(60, parseFloat(val) || 0);
  }
  const mine = groups.find((g) => g.agents.some((a) => a.includes("researchbot")))
    || groups.find((g) => g.agents.includes("*")) || { rules: [], delay: 0 };
  return { rules: mine.rules, delay: mine.delay || 0, sitemaps };
}
export function robotsAllowed(rules, path) {
  let best = null;
  for (const r of rules || []) {
    const pat = "^" + r.path.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$");
    if (new RegExp(pat).test(path) && (!best || r.path.length > best.path.length)) best = r;
  }
  return best ? best.allow : true;
}
/* Retry-After (RFC 9110), Google-style: on 429/503 the server tells the
   crawler when to come back — delay-seconds or an HTTP-date. Google slows
   the whole hostname and warns errors past 1-2 days can drop URLs, so we
   honour the header clamped to [60s, 48h]; no/invalid header -> 0 and the
   caller falls back to backoff. Never drop the page for a transient
   429/5xx: it stays indexed, we just come back later. */
export function parseRetryAfter(header, now = Date.now()) {
  const v = String(header || "").trim(); if (!v) return 0;
  let ms = 0;
  if (/^\d+$/.test(v)) ms = parseInt(v, 10) * 1000;
  else { const at = Date.parse(v); if (!Number.isFinite(at)) return 0; ms = at - now; }
  if (!(ms > 0)) return 0;
  return Math.min(48 * 3600000, Math.max(60000, ms));
}
export function retryDelayMs(result, tries = 0) {
  if (result?.retryAfterMs > 0) return result.retryAfterMs;
  return ((tries || 0) + 1) * 6 * 3600000; // 6h, 12h, 18h for bare 5xx/network
}
/* Hostname-wide crawl pause, Google-style: 429/503 is an overload signal
   for the WHOLE hostname (not just that URL), so every queued URL on the
   host waits — Retry-After when given, else 1h, then crawl rate recovers
   gradually on the next runs. A lone other-5xx may be one broken page, so
   it only pauses the host when a 2nd URL on it fails the same way in the
   same run ("a significant number" in Google's docs). Paused URLs are not
   fetched and do not burn a retry try. */
export function hostPauseMs(result, sameHostFailures = 1) {
  const st = result?.status || 0;
  if (st === 429 || st === 503) return result.retryAfterMs > 0 ? result.retryAfterMs : 3600000;
  if (st >= 500 && sameHostFailures >= 2) return 3600000;
  // Network/DNS/timeout (no HTTP status, retryable): 2nd same-host
  // connect error pauses the host 1h (network-error-host-pause).
  if (!st && result?.retry && sameHostFailures >= 2) return 3600000;
  return 0;
}
/* Hostload, Google-style: crawl capacity is tuned to how fast the host
   answers, not just to errors. A slow response (>=4s for one page incl.
   robots) means the server is struggling, so remaining URLs on that host
   get extra spacing this run; a very slow page (>=8s) or a 2nd slow page
   pauses the whole hostname for 30 minutes and the budget goes to other
   (mostly LK) hosts instead. The pause expires on its own and the rate
   recovers gradually, like Google raising crawl rate again when the host
   speeds up. Fast hosts are never slowed. */
export function hostloadPauseMs(durationMs, slowCount = 1) {
  const ms = Math.max(0, durationMs || 0);
  if (ms >= 8000) return 1800000;
  if (ms >= 4000 && slowCount >= 2) return 1800000;
  return 0;
}
export function hostloadDelaySec(durationMs) {
  return (durationMs || 0) >= 4000 ? 2 : 0;
}
/* Page-level robots directives, Google-style: <meta name="robots"> (or
   name="researchbot" for us specifically) and the X-Robots-Tag header
   (the only way to noindex a PDF/file). none = noindex+nofollow; when
   directives conflict the most restrictive wins. A noindex page's links
   may still be followed unless nofollow is also set. */
export function parseRobotsDirectives(html = "", header = "") {
  const out = { noindex: false, nofollow: false };
  const apply = (val) => {
    for (const d of String(val || "").toLowerCase().split(/[\s,]+/)) {
      if (d === "noindex" || d === "none") out.noindex = true;
      if (d === "nofollow" || d === "none") out.nofollow = true;
    }
  };
  for (const m of String(html || "").slice(0, 200000).matchAll(/<meta\b[^>]*>/gi)) {
    const name = ((m[0].match(/\bname=["']([^"']+)["']/i) || [])[1] || "").toLowerCase();
    if (name !== "robots" && name !== "researchbot") continue;
    apply((m[0].match(/\bcontent=["']([^"']*)["']/i) || [])[1] || "");
  }
  for (let part of String(header || "").split(",")) {
    part = part.trim();
    const agent = part.match(/^([a-z][a-z0-9_-]*):\s*(.+)$/i);
    if (agent && !/^(noindex|nofollow|none|all|index|follow)$/i.test(agent[1])) {
      if (!/^(researchbot|\*)$/i.test(agent[1])) continue; // addressed to another bot
      part = agent[2];
    }
    apply(part);
  }
  return out;
}
/* Soft 404 (Google Search Central): a 2xx page whose content says the
   page is missing/empty, or a deleted URL redirecting to the homepage.
   Such pages are excluded from Search and waste crawl budget, so we do
   not index them (and drop them if indexed) — but their links may still
   be followed for discovery, like noindex. Conservative on purpose: a
   long real article that merely mentions "not found" stays indexed. */
export function isSoft404({ title = "", description = "", text = "", url = "", redirectedToHome = false } = {}) {
  let path = "/"; try { path = new URL(url).pathname || "/"; } catch {}
  if (redirectedToHome && !/^\/(index\.(html?|php|aspx?))?$/i.test(path)
      && !/^\/(home|en|si|ta|login|signin)\/?$/i.test(path)) return true;
  if (path === "/") return false; // a homepage is never a soft 404 here
  const t = String(title || "").toLowerCase().replace(/\s+/g, " ").trim();
  const body = (String(description || "") + " " + String(text || "")).toLowerCase().replace(/\s+/g, " ").trim();
  const strong = /\b(404|page not found|not found|page (does ?n[o']t|does not) exist|page (is )?no longer (available|exists)|content (is )?no longer available|this page (is )?(unavailable|missing)|product not found|item not found|post not found|article not found)\b/;
  if (strong.test(t) && body.length < 2500) return true;
  const phrase = /\b(page not found|error 404|404 error|page (you('re| are) looking for )?(does ?n[o']t|does not|could ?n[o']t|cannot) (exist|be found)|we (could ?n[o']t|cannot|can't) find (the|this|that) page|the page you requested (was not found|does not exist|is unavailable)|no longer available|no results found|no products? found|your search (returned|produced) no results|nothing (was )?found)\b/;
  return phrase.test(body.slice(0, 1200)) && body.length < 1500;
}
/* Drop a URL from our index (404/410/noindex on recrawl): Google removes
   dead/noindexed pages from results instead of serving them forever. */
export async function removeFromIndex(env, rawUrl) {
  const url = normalizeCrawlUrl(rawUrl) || rawUrl;
  const id = pageId(url);
  if (env.DB) {
    await ensureD1(env);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM postings WHERE page_id = ? OR page_id IN (SELECT id FROM pages WHERE url = ?)").bind(id, url),
      env.DB.prepare("DELETE FROM pages WHERE id = ? OR url = ?").bind(id, url),
    ]);
    return true;
  }
  const kv = env.POSTS_KV; if (!kv) return false;
  const rec = await kv.get("page:" + id, "json").catch(() => null);
  if (!rec) return false;
  if (kv.delete) await kv.delete("page:" + id).catch(() => {});
  const shards = new Map();
  for (const term of rec.terms || []) {
    const sh = idxShard(term);
    if (!shards.has(sh)) shards.set(sh, []);
    shards.get(sh).push(term);
  }
  for (const [sh, terms] of shards) {
    const key = "idxs:" + sh;
    const shard = (await kv.get(key, "json").catch(() => null)) || {};
    for (const term of terms) if (shard[term]) shard[term] = shard[term].filter((x) => x.id !== id);
    await kv.put(key, JSON.stringify(shard)).catch(() => {});
  }
  return true;
}
const robotsCache = new Map(); // per-isolate: parallel fetchers share one robots fetch per host
async function getRobots(env, origin) {
  const host = new URL(origin).hostname;
  if (robotsCache.has(host)) return robotsCache.get(host);
  const job = (async () => {
    const kv = env.POSTS_KV;
    if (kv) { const hit = await kv.get("robots:" + host, "json").catch(() => null); if (hit) return hit; }
    let parsed = { rules: [], delay: 0, sitemaps: [] };
    try {
      const r = await fetchT(origin + "/robots.txt", { headers: { "User-Agent": BOT_UA } }, 6000);
      if (r.ok) parsed = parseRobots((await r.text()).slice(0, 200000));
      // 5xx/network: temporary — retry the page later, do NOT cache a
      // disallow-all for 24h (that silently banned slow LK sites for a day).
      else if (r.status >= 500 || r.status === 429) parsed = { rules: [], delay: 0, sitemaps: [], error: true, status: r.status,
        retryAfterMs: (r.status === 429 || r.status === 503) ? parseRetryAfter(r.headers.get("retry-after")) : 0 };
    } catch { parsed = { rules: [], delay: 0, sitemaps: [], error: true }; }
    if (kv && !parsed.error) await kv.put("robots:" + host, JSON.stringify(parsed), { expirationTtl: 86400 }).catch(() => {});
    return parsed;
  })();
  robotsCache.set(host, job);
  return job;
}
function contentHash(text) { let h = 0x811c9dc5; for (let i = 0; i < text.length; i += 7) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }
export function crawlPriority(url, depth = 0, src = "link") {
  if (src === "submit") return 300; // a person explicitly asked for this site
  let p = { seed: 90, teacher: 88, feed: 78, sitemap: 70, commoncrawl: 65, search: 60, recrawl: 55, read: 50, link: 40, file: 35 }[src] ?? 40;
  if (fileKind(url)) p -= 5; // pages first, documents right behind
  p -= (depth || 0) * 8;
  try {
    const u = new URL(url), h = u.hostname;
    if (isLkRelevantUrl(url)) {
      p += 70; // Sri Lanka tier: every LK page ahead of every foreign page
      if (u.pathname === "/" || u.pathname === "") p += 20; // new site home first (breadth)
      if (/\.(gov|ac)\.lk$/i.test(h)) p += 10;
      if (isTeacherHost(h)) p += 10; // guruwarunge sites
      if (/news|adaderana|hiru|derana|mirror|island|times|ft\.lk|lankadeepa|dinamina/i.test(h)) p += 10; // fresh first
      if (/\/(news|latest|breaking|202\d)\//i.test(u.pathname)) p += 6;
      if (/tuition|past.?paper|classes|courses/i.test(url)) p += 5;
    } else p -= 35; // foreign waits until the LK frontier is drained
  } catch {}
  return p;
}
const d1Ready = new WeakSet();
export async function ensureD1(env) {
  if (!env.DB || d1Ready.has(env.DB)) return !!env.DB;
  const stmts = [
    "CREATE TABLE IF NOT EXISTS pages (id TEXT PRIMARY KEY, url TEXT, title TEXT, desc TEXT, snippet TEXT, host TEXT, hash TEXT, at INTEGER, kind TEXT DEFAULT 'page', image TEXT, content_type TEXT)",
    "CREATE TABLE IF NOT EXISTS postings (term TEXT, page_id TEXT, score INTEGER, PRIMARY KEY (term, page_id))",
    "CREATE INDEX IF NOT EXISTS postings_term ON postings (term, score DESC)",
    "CREATE TABLE IF NOT EXISTS crawl_queue (url TEXT PRIMARY KEY, depth INTEGER, src TEXT, priority INTEGER, at INTEGER, tries INTEGER DEFAULT 0, next_at INTEGER DEFAULT 0)",
    "CREATE INDEX IF NOT EXISTS pages_at ON pages (at)",
    "CREATE INDEX IF NOT EXISTS pages_host ON pages (host)",
    "CREATE INDEX IF NOT EXISTS queue_pri ON crawl_queue (priority DESC, at ASC)",
    "CREATE INDEX IF NOT EXISTS pages_hash ON pages (hash)",
  ];
  for (const s of stmts) await env.DB.prepare(s).run();
  // Additive migrations for the live DB (duplicate-column errors ignored).
  for (const s of [
    "ALTER TABLE pages ADD COLUMN kind TEXT DEFAULT 'page'",
    "ALTER TABLE pages ADD COLUMN image TEXT",
    "ALTER TABLE pages ADD COLUMN content_type TEXT",
    "ALTER TABLE crawl_queue ADD COLUMN tries INTEGER DEFAULT 0",
    "ALTER TABLE crawl_queue ADD COLUMN next_at INTEGER DEFAULT 0",
    "ALTER TABLE crawl_queue ADD COLUMN lastmod_at INTEGER DEFAULT 0",
    "ALTER TABLE pages ADD COLUMN lang TEXT", "ALTER TABLE pages ADD COLUMN published TEXT",
    "ALTER TABLE pages ADD COLUMN structured INTEGER DEFAULT 0",
    "ALTER TABLE pages ADD COLUMN inlinks INTEGER DEFAULT 0",
    "ALTER TABLE pages ADD COLUMN authority REAL DEFAULT 0",
    "ALTER TABLE pages ADD COLUMN changes INTEGER DEFAULT 0",
    "ALTER TABLE pages ADD COLUMN recrawl_h INTEGER DEFAULT 168",
    "ALTER TABLE pages ADD COLUMN next_crawl INTEGER DEFAULT 0",
    "ALTER TABLE pages ADD COLUMN etag TEXT", "ALTER TABLE pages ADD COLUMN lastmod TEXT",
  ]) { try { await env.DB.prepare(s).run(); } catch {} }
  for (const s of [
    "CREATE INDEX IF NOT EXISTS pages_next_crawl ON pages (next_crawl, at)",
    "CREATE INDEX IF NOT EXISTS pages_lang ON pages (lang)",
    // Budget governor: every hot crawl query rides an index, no scans.
    "CREATE INDEX IF NOT EXISTS queue_next_pri ON crawl_queue (next_at, priority DESC, at ASC)",
    "CREATE INDEX IF NOT EXISTS pages_url ON pages (url)",
    "CREATE INDEX IF NOT EXISTS postings_page ON postings (page_id)",
    "CREATE INDEX IF NOT EXISTS pages_kind_next ON pages (kind, next_crawl, at)",
  ]) { try { await env.DB.prepare(s).run(); } catch {} }
  d1Ready.add(env.DB);
  return true;
}
function pageRecord(env, { url, title, description, text, kind = "page", image = "", contentType = "", lang = "", published = "", structured = 0, etag = "", lastmod = "" }) {
  const limit = kind === "page" ? (parseInt(env.CRAWL_TERMS_PER_PAGE || "12", 10) || 12) : 6;
  const terms = termWeights(title, description, text, limit);
  return { id: pageId(url), url, title: (title || url).slice(0, 200), desc: (description || "").slice(0, 300),
    snippet: text.slice(0, 300), host: new URL(url).hostname.replace(/^www\./, ""),
    at: new Date().toISOString(), hash: contentHash(title + "|" + text), terms,
    kind, image: image || null, contentType: contentType || null,
    lang: lang || detectLang(title + " " + text), published: published || null,
    structured: structured ? 1 : 0, etag: etag || null, lastmod: lastmod || null };
}
/* Change-rate recrawl tiers (Google-style freshness, free-tier budget):
   a news homepage changes hourly, a static inner page monthly. The old
   rules forced every unchanged/304 page to >=24h (news home included)
   and every changed non-news page to >=24h, while the recrawl query's
   OR at<24h clause re-queued static pages daily anyway — budget burned
   on pages that never change, news homes starved. Tiers: floor = fastest
   recrawl when changing, cap = slowest when unchanged, fresh = first
   interval for a new page. */
export function recrawlTier(url) {
  let host = "", path = "/";
  try { const u = new URL(url); host = u.hostname; path = u.pathname || "/"; } catch {}
  const newsy = /news|adaderana|hiru|derana|mirror|times|newswire|lankadeepa|dinamina|island/i.test(host);
  const home = path === "/" || path === "";
  const fastPath = /\/(news|latest|breaking|live|today)(\/|$)/i.test(path);
  if (newsy && (home || fastPath)) return { floor: 6, cap: 48, fresh: 12 };
  if (home) return { floor: 12, cap: 168, fresh: 24 };
  if (newsy || fastPath) return { floor: 12, cap: 96, fresh: 24 };
  return { floor: 24, cap: 720, fresh: 168 };
}
export function recrawlHours(url, prevH, changed, isNew = false) {
  const t = recrawlTier(url), prev = Math.max(1, parseInt(prevH, 10) || 168);
  if (isNew) return t.fresh;
  return changed ? Math.max(t.floor, Math.floor(prev / 2))
                 : Math.min(t.cap, Math.max(t.floor, prev * 2));
}
/* Batch-index many pages at once: the write-cost win. Returns per-doc results. */
export async function indexPages(env, docs) {
  const seenIds = new Set();
  const recs = docs.map((d) => pageRecord(env, d)).filter((r) => !seenIds.has(r.id) && seenIds.add(r.id));
  // Duplicate-content cluster (Google canonicalisation): two URLs on one
  // host serving identical title+body are ONE document. Index the first
  // (shortest URL wins across batches, below); the copy gets no slot.
  const dupOf = new Map(), hashWinner = new Map();
  for (const r of recs) {
    if (r.kind !== "page") continue;
    const key = r.host + "|" + r.hash, w = hashWinner.get(key);
    if (!w || r.url.length < w.url.length) hashWinner.set(key, r);
  }
  for (const r of recs) {
    if (r.kind !== "page") continue;
    const w = hashWinner.get(r.host + "|" + r.hash);
    if (w && w.id !== r.id) dupOf.set(r.id, w.url);
  }
  const live = recs.filter((r) => !dupOf.has(r.id));
  const finish = (outLive) => { const byId = new Map(live.map((r, i) => [r.id, outLive[i]]));
    return recs.map((r) => dupOf.has(r.id)
      ? { indexed: false, reason: "duplicate", id: r.id, kind: r.kind, duplicateOf: dupOf.get(r.id) }
      : byId.get(r.id)); };
  if (env.DB) {
    await ensureD1(env);
    const ids = live.map((r) => r.id);
    const existing = new Map();
    if (ids.length) {
      const { results } = await env.DB.prepare(
        `SELECT id, hash, recrawl_h, changes FROM pages WHERE id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all();
      for (const r of results || []) existing.set(r.id, r);
    }
    // Already-indexed copies of this content under another URL (same host).
    const hashCopies = new Map();
    const pageHashes = [...new Set(live.filter((r) => r.kind === "page").map((r) => r.hash))];
    if (pageHashes.length) {
      const { results } = await env.DB.prepare(
        `SELECT id, url, host, hash FROM pages WHERE kind = 'page' AND hash IN (${pageHashes.map(() => "?").join(",")})`)
        .bind(...pageHashes).all().catch(() => ({ results: [] }));
      for (const r of results || []) hashCopies.set(r.host + "|" + r.hash, r);
    }
    const stmts = [], out = [];
    const nowMs = Date.now();
    for (const r of live) {
      const ex = existing.get(r.id);
      // recrawl tier from URL (news home / home / news inner / static)
      if (ex && ex.hash === r.hash) {
        // Unchanged: back off x2 within the tier cap (news home 48h,
        // static inner 30d) so budget goes to pages that change.
        if (r.kind === "page") { const h = recrawlHours(r.url, ex.recrawl_h, false);
          stmts.push(env.DB.prepare("UPDATE pages SET at = ?, recrawl_h = ?, next_crawl = ?, etag = COALESCE(?, etag), lastmod = COALESCE(?, lastmod), lang = COALESCE(NULLIF(lang, ''), ?) WHERE id = ?")
            .bind(nowMs, h, nowMs + h * 3600000, r.etag, r.lastmod, r.lang, r.id)); }
        out.push({ indexed: false, reason: "unchanged", id: r.id, kind: r.kind }); continue;
      }
      const copy = r.kind === "page" ? hashCopies.get(r.host + "|" + r.hash) : null;
      if (copy && copy.id !== r.id) {
        if (r.url.length < copy.url.length) {
          // Cleaner/shorter URL is the canonical: drop the old copy.
          stmts.push(env.DB.prepare("DELETE FROM postings WHERE page_id = ?").bind(copy.id));
          stmts.push(env.DB.prepare("DELETE FROM pages WHERE id = ?").bind(copy.id));
          hashCopies.set(r.host + "|" + r.hash, { id: r.id, url: r.url, host: r.host, hash: r.hash });
        } else {
          if (ex) { // this URL changed INTO a duplicate: remove its old entry
            stmts.push(env.DB.prepare("DELETE FROM postings WHERE page_id = ?").bind(r.id));
            stmts.push(env.DB.prepare("DELETE FROM pages WHERE id = ?").bind(r.id));
          }
          out.push({ indexed: false, reason: "duplicate", id: r.id, kind: r.kind, duplicateOf: copy.url });
          continue;
        }
      }
      // Changed: halve interval to the tier floor; new: tier fresh.
      const h = recrawlHours(r.url, ex?.recrawl_h, true, !ex);
      stmts.push(env.DB.prepare("INSERT INTO pages (id,url,title,desc,snippet,host,hash,at,kind,image,content_type,lang,published,structured,changes,recrawl_h,next_crawl,etag,lastmod) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET url=excluded.url,title=excluded.title,desc=excluded.desc,snippet=excluded.snippet,host=excluded.host,hash=excluded.hash,at=excluded.at,kind=excluded.kind,image=excluded.image,content_type=excluded.content_type,lang=excluded.lang,published=excluded.published,structured=excluded.structured,changes=COALESCE(pages.changes,0)+1,recrawl_h=excluded.recrawl_h,next_crawl=excluded.next_crawl,etag=CASE WHEN excluded.kind='page' THEN excluded.etag ELSE COALESCE(excluded.etag,pages.etag) END,lastmod=CASE WHEN excluded.kind='page' THEN excluded.lastmod ELSE COALESCE(excluded.lastmod,pages.lastmod) END")
        .bind(r.id, r.url, r.title, r.desc, r.snippet, r.host, r.hash, Date.parse(r.at), r.kind, r.image, r.contentType, r.lang, r.published, r.structured, ex ? 1 : 0, h, nowMs + h * 3600000, r.etag, r.lastmod));
      stmts.push(env.DB.prepare("DELETE FROM postings WHERE page_id = ?").bind(r.id));
      for (const [term, score] of r.terms)
        stmts.push(env.DB.prepare("INSERT OR REPLACE INTO postings (term,page_id,score) VALUES (?,?,?)").bind(term, r.id, score));
      out.push({ indexed: true, id: r.id, terms: r.terms.length, isNew: !ex, kind: r.kind });
    }
    if (stmts.length) await env.DB.batch(stmts);
    return finish(out);
  }
  const kv = env.POSTS_KV; if (!kv) return finish(live.map(() => ({ indexed: false, reason: "no kv" })));
  const existing = await Promise.all(live.map((r) => kv.get("page:" + r.id, "json").catch(() => null)));
  const out = [], shardTerms = new Map(); // shard -> Map(term -> [{id,s}])
  await Promise.all(live.map(async (r, i) => {
    if (existing[i] && existing[i].hash === r.hash) {
      if (!existing[i].lang && r.lang)
        await kv.put("page:" + r.id, JSON.stringify({ ...existing[i], lang: r.lang }));
      out[i] = { indexed: false, reason: "unchanged", id: r.id }; return; }
    await kv.put("page:" + r.id, JSON.stringify({ ...r, terms: r.terms.map(([t]) => t) }));
    for (const [term, score] of r.terms) {
      const sh = idxShard(term);
      if (!shardTerms.has(sh)) shardTerms.set(sh, new Map());
      const m = shardTerms.get(sh);
      if (!m.has(term)) m.set(term, []);
      m.get(term).push({ id: r.id, s: score });
    }
    out[i] = { indexed: true, id: r.id, terms: r.terms.length, isNew: !existing[i] };
  }));
  await Promise.all([...shardTerms.entries()].map(async ([sh, m]) => {
    const key = "idxs:" + sh;
    const shard = (await kv.get(key, "json").catch(() => null)) || {};
    for (const [term, adds] of m) {
      const ids = new Set(adds.map((a) => a.id));
      shard[term] = [...(shard[term] || []).filter((p) => !ids.has(p.id)), ...adds]
        .sort((a, b) => b.s - a.s).slice(0, 50);
    }
    await kv.put(key, JSON.stringify(shard));
  }));
  return finish(out);
}
export async function indexPage(env, doc) { return (await indexPages(env, [doc]))[0]; }
export const FRONTIER_WINDOW = 300;
export const FRONTIER_MIN_HOSTS = 30;
export const FRONTIER_MAX_WINDOW = 1200;
export function frontierHostCount(queue) {
  return new Set((queue || []).map((it) => hostKey(it.url))).size;
}
async function loadQueue(env) {
  if (env.DB) {
    await ensureD1(env);
    const now = Date.now(), out = [], seen = new Set();
    for (let offset = 0; offset < FRONTIER_MAX_WINDOW; offset += FRONTIER_WINDOW) {
      const { results } = await env.DB.prepare(
        "SELECT url, depth, src, priority, at, tries, lastmod_at FROM crawl_queue WHERE COALESCE(next_at,0) <= ? ORDER BY priority DESC, at ASC LIMIT ? OFFSET ?")
        .bind(now, FRONTIER_WINDOW, offset).all();
      let added = 0;
      for (const r of results || []) {
        if (seen.has(r.url)) continue;
        seen.add(r.url); added++;
        out.push({ url: r.url, depth: r.depth, src: r.src, pri: r.priority, at: r.at, tries: r.tries || 0, lastmodAt: r.lastmod_at || 0 });
      }
      // Stop when the window is host-diverse enough for a full batch,
      // the queue is drained, or a page added nothing new.
      if (frontierHostCount(out) >= FRONTIER_MIN_HOSTS) break;
      if (!results || results.length < FRONTIER_WINDOW || !added) break;
    }
    return out;
  }
  const q = (env.POSTS_KV && await env.POSTS_KV.get("crawl:queue", "json").catch(() => null)) || [];
  return q.filter((x) => !x.nextAt || x.nextAt <= Date.now())
    .sort((a, b) => (b.pri ?? crawlPriority(b.url, b.depth, b.src)) - (a.pri ?? crawlPriority(a.url, a.depth, a.src)) || (a.at || 0) - (b.at || 0));
}
/* Google uses sitemap <lastmod> only as a crawl-scheduling signal, and
   only while it is consistently accurate: a sitemap stamping every URL
   with the build date teaches Google to ignore it. Same here: fresh
   lastmod earns a decaying queue boost, a uniform build-stamp earns 0. */
/* sitemap-lastmod-tz-sort (crawl4): <lastmod> ordering must compare
   instants, not strings. LK sites stamp +05:30 while others stamp Z, so
   "2026-12-21T20:00+05:30" (14:30Z) string-sorts AFTER the fresher
   "2026-12-21T15:00Z" and the truly newest URLs fell off the cap.
   Every lastmod sort/dedupe/trust bucket now goes through epoch ms. */
export function lastmodMs(v) {
  if (typeof v === "number") return Number.isFinite(v) && v > 0 ? v : 0;
  const t = Date.parse(String(v || "").trim());
  return Number.isFinite(t) && t > 0 ? t : 0;
}
export function sitemapLastmodBoost(lastmod, nowMs = Date.now()) {
  const t = lastmodMs(lastmod);
  if (!Number.isFinite(t) || t <= 0) return 0;
  const age = nowMs - t;
  if (age < -36 * 3600000) return 0; // future-dated: not verifiable, ignore
  if (age <= 86400000) return 18;
  if (age <= 7 * 86400000) return 12;
  if (age <= 30 * 86400000) return 6;
  if (age <= 90 * 86400000) return 2;
  return 0;
}
export function sitemapLastmodTrust(entries) {
  const dated = (entries || []).filter((e) => e && e.lastmod);
  if (dated.length < 10) return entries;
  const byDay = new Map();
  for (const e of dated) {
    const ms = lastmodMs(e.lastmod);
    const day = ms ? new Date(ms).toISOString().slice(0, 10) : String(e.lastmod).slice(0, 10);
    byDay.set(day, (byDay.get(day) || 0) + 1);
  }
  const top = Math.max(...byDay.values());
  if (top / dated.length < 0.9) return entries;
  return entries.map((e) => ({ ...e, lastmod: "" })); // build-stamp: distrust all
}
export async function enqueueUrls(env, urls, depth = 0, src = "link") {
  const items = [];
  const seen = new Set();
  for (const raw of urls) {
    const anchor = typeof raw === "object" && raw ? String(raw.anchor || "") : "";
    const url = crawlableUrl(typeof raw === "object" && raw ? raw.url : raw);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    let pri = crawlPriority(url, depth, src);
    if (/tuition|past paper|classes|news|latest|results|exam/i.test(anchor)) pri += 6; // anchor text signal
    const lmRaw = typeof raw === "object" && raw ? raw.lastmod : "";
    const lmAt = lmRaw ? Date.parse(String(lmRaw)) : 0;
    const lastmodAt = Number.isFinite(lmAt) && sitemapLastmodBoost(lmAt) > 0 ? lmAt : 0;
    if (lastmodAt) pri += sitemapLastmodBoost(lastmodAt);
    items.push({ url, depth, src, pri, at: Date.now(), lastmodAt });
  }
  if (!items.length) return 0;
  // Per-host queue cap: do not refill a host already at its budget
  // (already-queued URLs still pass for the priority-upgrade path).
  if (!QUEUE_CAP_EXEMPT.has(src)) { // search included: foreign hosts capped per item below
    const hosts = [...new Set(items.map((it) => hostKey(it.url)))];
    let queuedUrls = [];
    if (env.DB) {
      await ensureD1(env);
      const pats = hosts.flatMap((h) => ["https://" + h + "/%", "https://www." + h + "/%",
        "http://" + h + "/%", "http://www." + h + "/%"]);
      const { results } = await env.DB.prepare(
        `SELECT url FROM crawl_queue WHERE ${pats.map(() => "url LIKE ?").join(" OR ")} LIMIT 2000`)
        .bind(...pats).all().catch(() => ({ results: [] }));
      queuedUrls = (results || []).map((r) => r.url);
    } else if (env.POSTS_KV) queuedUrls = (await loadQueue(env)).map((q) => q.url);
    const have = new Set(queuedUrls), counts = new Map();
    for (const u of queuedUrls) counts.set(hostKey(u), (counts.get(hostKey(u)) || 0) + 1);
    const room = items.filter((it) => {
      if (have.has(it.url) || queueCapExempt(src, it.url)) return true;
      const h = hostKey(it.url), n = counts.get(h) || 0;
      if (n >= queueHostCap(h)) return false;
      counts.set(h, n + 1); return true;
    });
    items.length = 0; items.push(...room);
    if (!items.length) return 0;
  }
  if (env.DB) {
    await ensureD1(env);
    const res = await env.DB.batch(items.map((it) =>
      env.DB.prepare(`INSERT INTO crawl_queue (url,depth,src,priority,at,lastmod_at) VALUES (?,?,?,?,?,?)
        ON CONFLICT(url) DO UPDATE SET priority=MAX(priority,excluded.priority), depth=MIN(depth,excluded.depth),
          src=CASE WHEN excluded.priority > priority THEN excluded.src ELSE src END,
          lastmod_at=MAX(COALESCE(lastmod_at,0),excluded.lastmod_at), next_at=CASE WHEN COALESCE(crawl_queue.next_at,0) > excluded.at + 86400000 THEN crawl_queue.next_at ELSE 0 END
        WHERE excluded.priority > crawl_queue.priority OR excluded.lastmod_at > COALESCE(crawl_queue.lastmod_at,0)`)
        .bind(it.url, it.depth, it.src, it.pri, it.at, it.lastmodAt || 0)));
    return (res || []).reduce((n, r) => n + (r.meta?.changes || 0), 0);
  }
  const kv = env.POSTS_KV; if (!kv) return 0;
  const queue = await loadQueue(env);
  const have = new Set(queue.map((q) => q.url));
  let added = 0;
  for (const it of items) {
    if (have.has(it.url)) { // priority upgrade (e.g. submit of a queued link)
      const ex = queue.find((q) => q.url === it.url);
      if (ex && (it.pri > (ex.pri ?? 0) || (it.lastmodAt || 0) > (ex.lastmodAt || 0))) {
        if (it.pri > (ex.pri ?? 0)) { ex.pri = it.pri; ex.src = it.src; }
        ex.lastmodAt = Math.max(ex.lastmodAt || 0, it.lastmodAt || 0);
        if (!ex.nextAt || ex.nextAt <= Date.now() + 86400000) ex.nextAt = 0; added++;
      }
      continue;
    }
    if (queue.length >= 5000) continue;
    have.add(it.url); queue.push(it); added++;
  }
  if (added) await kv.put("crawl:queue", JSON.stringify(queue));
  return added;
}
export function parseSitemap(xml, cap = 60) {
  const entries = [];
  for (const m of String(xml || "").matchAll(/<(?:url|sitemap)>([\s\S]*?)<\/(?:url|sitemap)>/gi)) {
    /* sitemap-feed-cdata-fresh (crawl4): CDATA-wrapped loc/lastmod
       must parse, or the freshest sitemap URLs never reach the queue. */
    const loc = (m[1].match(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\s\]]+)\s*(?:\]\]>)?\s*<\/loc>/i) || [])[1];
    if (!loc) continue;
    const lastmod = (m[1].match(/<lastmod>\s*(?:<!\[CDATA\[)?\s*([^<\s\]]+)\s*(?:\]\]>)?\s*<\/lastmod>/i) || [])[1] || "";
    entries.push({ url: decodeEnt(loc), lastmod });
  }
  if (!entries.length) // sitemap index or bare loc list
    for (const m of String(xml || "").matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\s\]]+)\s*(?:\]\]>)?\s*<\/loc>/gi))
      entries.push({ url: decodeEnt(m[1]), lastmod: "" });
  const seen = new Set();
  return entries.filter((e) => !seen.has(e.url) && seen.add(e.url))
    .sort((a, b) => lastmodMs(b.lastmod) - lastmodMs(a.lastmod)).slice(0, cap);
}
async function fetchSitemapText(sm) {
  const r = await fetchT(sm, { headers: { "User-Agent": BOT_UA } }, 5000);
  if (!r.ok) return "";
  if (/\.gz($|\?)/i.test(sm) && typeof DecompressionStream !== "undefined" && r.body) {
    const text = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).text();
    return text.slice(0, 1000000);
  }
  return (await r.text()).slice(0, 1000000);
}
export function pickSitemapUrls(entries, cap = 2) {
  const newsy = (e) => /news|latest|breaking|recent/i.test(typeof e === "string" ? e : e?.url || "");
  return [...(entries || [])]
    .sort((a, b) => (newsy(b) - newsy(a)) || (lastmodMs(b?.lastmod) - lastmodMs(a?.lastmod)))
    .slice(0, cap);
}
/* Well-known freshness endpoints (crawl4): many LK WordPress news/teacher
   sites declare no sitemap in robots.txt and serve no /sitemap.xml, but do
   serve /sitemap_index.xml (Yoast/RankMath) or /wp-sitemap.xml (WP core);
   likewise an undeclared /feed/ is the WP RSS route. Guesses are tried
   ONLY when the declared/primary route yielded nothing, capped, and
   robots.txt disallow for the guessed path is honoured. */
export function sitemapFallbackUrls(origin, robots) {
  return ["/sitemap_index.xml", "/wp-sitemap.xml"]
    .filter((path) => robotsAllowed(robots?.rules || [], path))
    .map((path) => origin + path);
}
export function feedCandidateUrls(origin, declared) {
  const list = [...new Set((declared || []).filter(Boolean))];
  return list.length ? list.slice(0, 2) : [origin + "/feed/"];
}
/* Conditional GET across redirects (freshness + free-tier budget): LK
   sites chain http->https, www->apex and trailing-slash 301s, so sending
   validators only on hop 0 meant the final page was always downloaded in
   full and re-index attempted, even when unchanged (last live run:
   1 notModified of 22). Validators now travel across SAME-SITE hops
   (www/apex twins count as one site) so the final URL can answer 304.
   Cross-host redirects get NO validators: an ETag/Last-Modified minted by
   one server must never 304 another server's different page. */
export function conditionalHeaders(validators, url, origHost) {
  const cond = {};
  if (!validators?.etag && !validators?.lastmod) return cond;
  let host = ""; try { host = new URL(url).hostname; } catch { return cond; }
  if (hostKey(host) !== hostKey(origHost)) return cond;
  if (validators.etag) cond["If-None-Match"] = validators.etag;
  if (validators.lastmod) cond["If-Modified-Since"] = validators.lastmod;
  return cond;
}
async function discoverSitemap(env, origin, robots) {
  // Subrequest budget: max 2 candidates + 2 sub-sitemaps per host, and
  // runCrawl only allows a few hosts per run to spend it. A news
  // sitemap always wins one of those slots (freshest pages first,
  // Google News style); a news sitemap is capped at 30 URLs so the
  // main sitemap's pages keep queue room too.
  const all = [...new Set([...(robots.sitemaps || []), origin + "/sitemap.xml"])];
  const candidates = pickSitemapUrls(all.map((url) => ({ url }))).map((e) => e.url);
  let urls = [], subSitemaps = [];
  for (const sm of candidates) {
    try {
      const xml = await fetchSitemapText(sm); if (!xml) continue;
      const entries = parseSitemap(xml, 200);
      subSitemaps.push(...entries.filter((e) => /sitemap[^/]*\.xml(\.gz)?($|\?)/i.test(e.url)));
      const pageUrls = entries.filter((e) => !/sitemap.*\.xml(\.gz)?($|\?)/i.test(e.url));
      urls.push(...pageUrls.slice(0, /news|latest|breaking|recent/i.test(sm) ? 30 : 60));
      if (urls.length >= 60) break;
    } catch {}
  }
  if (!urls.length && !subSitemaps.length) {
    // Primary route empty: at most 2 well-known guesses, stop at the
    // first that yields entries (subrequest budget stays bounded).
    for (const sm of sitemapFallbackUrls(origin, robots)) {
      try {
        const xml = await fetchSitemapText(sm); if (!xml) continue;
        const entries = parseSitemap(xml, 200);
        if (!entries.length) continue;
        subSitemaps.push(...entries.filter((e) => /sitemap[^/]*\.xml(\.gz)?($|\?)/i.test(e.url)));
        urls.push(...entries.filter((e) => !/sitemap.*\.xml(\.gz)?($|\?)/i.test(e.url)).slice(0, 60));
        break;
      } catch {}
    }
  }
  const seenSub = new Set();
  const kids = pickSitemapUrls(subSitemaps.filter((e) => !seenSub.has(e.url) && seenSub.add(e.url)));
  for (const kid of kids) { // news child first, then freshest lastmod
    if (urls.length >= 60) break;
    try {
      const xml = await fetchSitemapText(kid.url); if (!xml) continue;
      urls.push(...parseSitemap(xml, 60)
        .filter((e) => !/sitemap.*\.xml(\.gz)?($|\?)/i.test(e.url)));
    } catch {}
  }
  const byUrl = new Map();
  for (const e of sitemapLastmodTrust(urls)) {
    const prev = byUrl.get(e.url);
    if (!prev || lastmodMs(e.lastmod) > lastmodMs(prev.lastmod)) byUrl.set(e.url, e);
  }
  return [...byUrl.values()]
    .sort((a, b) => lastmodMs(b.lastmod) - lastmodMs(a.lastmod)).slice(0, 60);
}
/* Common Crawl index: discover *.lk URLs at scale (one rotating page per
   discovery run; host-diverse, max 2 URLs/host, robots still checked at
   crawl time). This is how "all Sri Lankan websites" get found, not by hand. */
export function parseCommonCrawl(text, cap = 300) {
  // Breadth first: ONE url per .lk host (its home/shortest path), so a
  // discovery run finds ~300 different Sri Lankan sites, not deep pages
  // of a few. Their own links/sitemaps expand each site after that.
  const best = new Map();
  for (const line of String(text || "").split("\n")) {
    let rec; try { rec = JSON.parse(line); } catch { continue; }
    const url = crawlableUrl(rec.url || "");
    if (!url) continue;
    const host = hostKey(url);
    if (!isLkHost(host)) continue;
    let path = "/"; try { path = new URL(url).pathname || "/"; } catch {}
    const prev = best.get(host);
    if (!prev || path.length < prev.path.length) best.set(host, { url, path });
  }
  return [...best.values()].map((x) => x.url).slice(0, cap);
}
/* lk-discovery-cc-fresh (crawl robot 2, 2026-12-21): discovery was pinned
   to CC-MAIN-2025-30 (July 2025) while Common Crawl publishes a new index
   monthly (Dec 2026 = CC-MAIN-2026-51), so every Sri Lankan site created
   since mid-2025 was invisible to *.lk discovery. Read collinfo.json
   (1 subrequest per 3h discovery run) and walk the newest index page by
   page; an empty page moves to the next-newest index. Fallback list is
   the newest verified indexes if collinfo is unreachable. */
export const CC_FALLBACK_INDEXES = ["CC-MAIN-2026-51", "CC-MAIN-2026-47", "CC-MAIN-2026-43"];
export function parseCcCollections(data, cap = 3) {
  let list = data;
  if (typeof data === "string") { try { list = JSON.parse(data); } catch { list = null; } }
  const ids = (Array.isArray(list) ? list : [])
    .map((c) => String((c && c.id) || ""))
    .filter((id) => /^CC-MAIN-\d{4}-\d{2}$/.test(id))
    .slice(0, cap);
  return ids.length ? ids : [...CC_FALLBACK_INDEXES];
}
export function ccIndexUrl(id, page) {
  return "https://index.commoncrawl.org/" + id + "-index?url=*.lk&output=json"
    + "&filter=status:200&filter=mime:text/html&page=" + (page || 0);
}
export function nextCcCursor(stats, indexes, hadUrls) {
  const idx = ((stats && stats.ccIdx) || 0) % indexes.length;
  const page = (stats && stats.ccPage) || 0;
  return hadUrls ? { ccIdx: idx, ccPage: page + 1, ccIndex: indexes[idx] }
    : { ccIdx: (idx + 1) % indexes.length, ccPage: 0, ccIndex: indexes[idx] };
}
async function discoverLkSites(env, stats) {
  let queued = 0;
  try { // Common Crawl *.lk from the newest index, rotating page
    let indexes = [...CC_FALLBACK_INDEXES];
    try {
      const ci = await fetchT("https://index.commoncrawl.org/collinfo.json",
        { headers: { "User-Agent": BOT_UA } }, 8000);
      if (ci.ok) indexes = parseCcCollections(await ci.text());
    } catch {}
    const idx = (stats.ccIdx || 0) % indexes.length;
    const page = stats.ccPage || 0;
    const r = await fetchT(ccIndexUrl(indexes[idx], page),
      { headers: { "User-Agent": BOT_UA } }, 8000);
    if (r.ok) {
      const urls = parseCommonCrawl((await r.text()).slice(0, 2000000));
      if (urls.length) queued += await enqueueUrls(env, urls, 1, "commoncrawl");
      Object.assign(stats, nextCcCursor(stats, indexes, urls.length > 0));
    }
  } catch {}
  try { // Teacher/tutor discovery: one rotating search query per run
    const idx = stats.teacherIdx || 0;
    const items = await fetchBingWeb(LK_TEACHER_QUERIES[idx % LK_TEACHER_QUERIES.length], 1);
    stats.teacherIdx = idx + 1;
    const homes = [];
    for (const it of items || []) {
      try {
        const h = new URL(it.url).hostname.replace(/^www\./, "");
        if (/facebook|youtube|instagram|tiktok|linkedin|twitter|x\.com|google|bing/i.test(h)) continue;
        homes.push("https://" + h + "/");
      } catch {}
    }
    if (homes.length) queued += await enqueueUrls(env, homes, 0, "teacher");
  } catch {}
  stats.lastDiscovery = new Date().toISOString();
  return queued;
}
/* Host-diverse batch: first pass 1 page/host (many different LK sites),
   then fill up to the politeness cap of 3/host. */
const REFRESH_SRCS = new Set(["recrawl", "seed", "teacher"]);
export function recrawlQuota(perRun) {
  return Math.max(2, Math.ceil((perRun || 0) * 0.3));
}
export function selectBatch(queue, perRun, pausedHosts = null) {
  // Recompute priority at selection time: rows queued under old rules
  // (foreign seed/search ahead of LK links) sink immediately, no DB
  // migration needed. Stable sort keeps FIFO inside equal priority.
  const eff = (it) => crawlPriority(it.url, it.depth || 0, it.src || "link")
    + sitemapLastmodBoost(it.lastmodAt || 0);
  queue = [...(queue || [])].sort((a, b) => eff(b) - eff(a) || (a.at || 0) - (b.at || 0));
  const batch = [], perHost = new Map(), taken = new Set();
  const paused = pausedHosts ? new Set([...pausedHosts].map(hostKey)) : null;
  // Discovery quota (crawl1, discovery-quota-batch): recrawl + the daily
  // seed/teacher requeue carry the highest priorities, so refresh filled
  // 16/22 slots and indexed 0 new pages while 4319 URLs waited. Known
  // pages get at most 30% of a batch while discovery work exists; the
  // final pass backfills with refresh so no slot is ever wasted.
  const quota = recrawlQuota(perRun);
  let refreshTaken = 0;
  for (const [cap, capped] of [[1, true], [3, true], [3, false]]) {
    for (const item of queue) {
      if (batch.length >= perRun) return batch;
      if (taken.has(item.url)) continue;
      const host = hostKey(item.url); // www + apex share one budget
      if (paused?.has(host)) continue; // host paused (429/503): spend budget elsewhere
      if ((perHost.get(host) || 0) >= cap) continue;
      const refresh = REFRESH_SRCS.has(item.src || "link");
      if (capped && refresh && refreshTaken >= quota) continue;
      if (refresh) refreshTaken++;
      perHost.set(host, (perHost.get(host) || 0) + 1);
      taken.add(item.url); batch.push(item);
    }
  }
  return batch;
}

/* Structured data Google reads: JSON-LD, canonical, hreflang, RSS feeds,
   OpenGraph article dates, html lang. Pure parse, no extra fetches. */
export function detectLang(text, htmlLang = "") {
  // Index quality (crawl robot 5, lang-ratio-quality): a script must be a
  // real share of the page, not just present. An English article with a
  // Sinhala/Tamil nav or footer (>20 script chars) was labelled si/ta,
  // which poisons the languages stats and language-aware ranking. Google
  // detects language by proportion: si/ta wins at >=15% of letters, or
  // >=5% when the page itself declares that html lang. A genuine si/ta
  // page with English nav/ads still passes easily (body dominates).
  const t = String(text || "");
  const si = (t.match(/[\u0D80-\u0DFF]/g) || []).length;
  const ta = (t.match(/[\u0B80-\u0BFF]/g) || []).length;
  const en = (t.match(/[A-Za-z]/g) || []).length;
  const hl = String(htmlLang || "").toLowerCase().slice(0, 2);
  const share = (n) => n / Math.max(1, n + en);
  const wins = (n, code) => n > 20 && (share(n) >= 0.15 || (hl === code && share(n) >= 0.05));
  if (wins(si, "si") && si >= ta) return "si";
  if (wins(ta, "ta")) return "ta";
  if (["si", "ta"].includes(hl) && en < 200) return hl;
  return en > 20 ? "en" : (hl || "en");
}
export function extractStructured(html, baseUrl) {
  const doc = String(html || "").slice(0, 1500000);
  const abs = (h) => { try { return new URL(decodeEnt(h || ""), baseUrl).toString(); } catch { return ""; } };
  const linkRel = (rel) => { const m = doc.match(new RegExp(`<link[^>]+rel=["'][^"']*${rel}[^"']*["'][^>]*>`, "i"));
    return m ? abs((m[0].match(/href=["']([^"']+)["']/i) || [])[1]) : ""; };
  const canonical = linkRel("canonical");
  const alternates = [...doc.matchAll(/<link[^>]+rel=["'][^"']*alternate[^"']*["'][^>]*>/gi)].map((m) => ({
    hreflang: ((m[0].match(/hreflang=["']([^"']+)["']/i) || [])[1] || "").toLowerCase(),
    type: ((m[0].match(/type=["']([^"']+)["']/i) || [])[1] || "").toLowerCase(),
    href: abs((m[0].match(/href=["']([^"']+)["']/i) || [])[1]) })).filter((a) => a.href);
  const feeds = alternates.filter((a) => /rss|atom/.test(a.type)).map((a) => a.href);
  const hreflangs = alternates.filter((a) => a.hreflang && a.hreflang !== "x-default").map((a) => a.href);
  // Index quality (crawl robot 5, lang-backfill-locale): html lang in
  // spaced/xml:lang forms, else og:locale (si_LK/ta_LK) or the
  // content-language meta many LK themes emit instead of <html lang>.
  let htmlLang = ((doc.match(/<html[^>]+(?:xml:)?lang\s*=\s*["']([^"']+)["']/i) || [])[1] || "").toLowerCase();
  const meta = (name) => decodeEnt((doc.match(new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]+content=["']([^"']*)["']`, "i"))
    || doc.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:name|property)=["']${name}["']`, "i")) || [])[1] || "");
  // Index quality (crawl robot 5): read EVERY JSON-LD entity (arrays and
  // @graph included), not just the first headline. FAQ Q&A, Product
  // price/availability, Course provider, Event/Video/Job and breadcrumb
  // names are indexable text Google uses; og:site_name/keywords alone are
  // NOT structured data, so they no longer exempt thin pages from the
  // thin-page skip or inflate structuredPages in /crawl/stats.
  const entities = [];
  const collect = (j, depth = 0) => {
    if (!j || depth > 3) return;
    if (Array.isArray(j)) { for (const x of j) collect(x, depth + 1); return; }
    if (typeof j !== "object") return;
    if (Array.isArray(j["@graph"])) for (const g of j["@graph"]) collect(g, depth + 1);
    if (j["@type"]) entities.push(j);
  };
  for (const m of doc.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { collect(JSON.parse(m[1].trim())); } catch {}
  }
  const ld = entities.find((e) => /Article|News|Product|Course|Event|Video|Job|Organization|WebPage/i.test(String(e["@type"] || "")) && (e.headline || e.name))
    || entities.find((e) => e.headline || e.name) || entities[0] || {};
  const nameOf = (v) => typeof v === "string" ? v : (v?.name || (Array.isArray(v) ? nameOf(v[0]) : "") || "");
  const clean = (v) => decodeEnt(String(v || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  if (!htmlLang) htmlLang = (meta("og:locale")
    || ((doc.match(/<meta[^>]+http-equiv=["']content-language["'][^>]+content=["']([^"']*)["']/i)
      || doc.match(/<meta[^>]+content=["']([^"']*)["'][^>]+http-equiv=["']content-language["']/i) || [])[1] || ""))
    .toLowerCase().replace("_", "-");
  const author = nameOf(ld.author) || nameOf(entities.find((e) => e.author)?.author);
  const published = ld.datePublished || entities.find((e) => e.datePublished)?.datePublished
    || meta("article:published_time") || meta("date") || "";
  const parts = [];
  const push = (v) => { const s = clean(v); if (s.length > 2 && !parts.includes(s)) parts.push(s); };
  for (const e of entities.slice(0, 12)) {
    push(e.headline); push(e.name); push(e.description); push(nameOf(e.author));
    push(Array.isArray(e["@type"]) ? e["@type"][0] : e["@type"]);
    push(nameOf(e.brand)); push(nameOf(e.provider)); push(nameOf(e.location));
    push(e.location?.address?.addressLocality); push(e.employmentType);
    push(e.startDate); push(e.uploadDate); push(e.duration);
    const offers = Array.isArray(e.offers) ? e.offers : (e.offers ? [e.offers] : []);
    for (const o of offers.slice(0, 3)) {
      const price = o?.price ?? o?.priceSpecification?.price;
      if (price != null && price !== "") push(String(price) + " " + (o.priceCurrency || o.priceSpecification?.priceCurrency || ""));
      if (o?.availability) push(String(o.availability).split("/").pop());
    }
    if (e.aggregateRating?.ratingValue) push("rating " + e.aggregateRating.ratingValue);
    const faq = Array.isArray(e.mainEntity) ? e.mainEntity : (e.mainEntity ? [e.mainEntity] : []);
    for (const q of faq.slice(0, 5)) { push(q?.name); push(q?.acceptedAnswer?.text); }
    const crumbs = Array.isArray(e.itemListElement) ? e.itemListElement : [];
    for (const c of crumbs.slice(0, 8)) push(c?.name || c?.item?.name);
  }
  // Index quality (crawl robot 5, microdata-structured): Google reads
  // schema.org microdata (itemscope/itemprop) exactly like JSON-LD, but
  // only JSON-LD was extracted, so microdata-only LK shop/course/event
  // pages lost their name/price/date text and never counted in
  // structuredPages. Parse allowlisted itemprops only when a real
  // itemtype is declared; itemprop alone (nav/breadcrumb junk) and
  // og:/keywords alone still do not count as structured data.
  const mdTypes = [...doc.matchAll(/itemtype=["']https?:\/\/schema\.org\/([A-Za-z]+)["']/gi)].map((m) => m[1]);
  let mdName = "", mdPrice = "", mdCurrency = "", mdPublished = "", mdAuthor = "";
  if (mdTypes.length) {
    const MD_PROPS = new Set(["name", "headline", "description", "author", "datePublished",
      "startDate", "location", "price", "priceCurrency", "availability", "ratingValue",
      "employmentType", "brand", "provider"]);
    let mdCount = 0;
    for (const m of doc.matchAll(/<[a-z][a-z0-9]*\b[^>]*\bitemprop=["']([^"']+)["'][^>]*>([^<]{0,200})/gi)) {
      if (mdCount >= 24) break;
      const prop = m[1].trim();
      if (!MD_PROPS.has(prop)) continue;
      const tag = m[0].slice(0, m[0].indexOf(">") + 1);
      const attr = (n) => decodeEnt((tag.match(new RegExp(n + "=[\"']([^\"']*)[\"']", "i")) || [])[1] || "");
      const val = clean(attr("content") || attr("datetime")
        || (prop === "availability" ? attr("href") : "") || m[2] || "");
      if (!val) continue;
      mdCount++;
      if ((prop === "name" || prop === "headline") && !mdName) mdName = val;
      else if (prop === "price") mdPrice = val;
      else if (prop === "priceCurrency") mdCurrency = val;
      else if (prop === "datePublished" && !mdPublished) mdPublished = val;
      else if (prop === "author" && !mdAuthor) mdAuthor = val;
      else if (prop === "availability") push(val.split("/").pop());
      else if (prop === "ratingValue") push("rating " + val);
      else push(val);
    }
    if (mdName) push(mdName);
    if (mdPrice) push(mdPrice + " " + mdCurrency);
    push(mdTypes[0]);
  }
  push(meta("og:site_name")); push(meta("keywords"));
  const structured = entities.some((e) => e["@type"] && (e.headline || e.name || e.mainEntity || e.itemListElement || e.offers))
    || (mdTypes.length > 0 && !!mdName);
  return { canonical, feeds, hreflangs, htmlLang, published: String(published || mdPublished).slice(0, 40),
    type: String((Array.isArray(ld["@type"]) ? ld["@type"][0] : ld["@type"]) || mdTypes[0] || meta("og:type") || ""), author: String(author || mdAuthor || "").slice(0, 80),
    structured, text: parts.join(" ").slice(0, 1200) };
}
export function parseFeed(xml, cap = 30) {
  const out = [];
  for (const m of String(xml || "").matchAll(/<(?:item|entry)>([\s\S]*?)<\/(?:item|entry)>/gi)) {
    const b = m[1];
    // Atom entries carry several <link>s: rel=self is the feed itself,
    // rel=alternate (or no rel) is the article. RSS links may be CDATA,
    // and some feeds only give a permalink guid.
    const links = [...b.matchAll(/<link\b[^>]*>/gi)].map((x) => ({
      href: (x[0].match(/href=["']([^"']+)["']/i) || [])[1] || "",
      rel: ((x[0].match(/rel=["']([^"']+)["']/i) || [])[1] || "").toLowerCase() }));
    const link = (links.find((l) => l.href && (!l.rel || l.rel === "alternate")) || {}).href
      || (b.match(/<link>(?:<!\[CDATA\[)?\s*([^<\s\]]+)\s*(?:\]\]>)?<\/link>/i) || [])[1]
      || (b.match(/<guid[^>]*isPermaLink=["']true["'][^>]*>(?:<!\[CDATA\[)?\s*(https?:[^<\s\]]+)/i) || [])[1];
    if (!link) continue;
    const date = (b.match(/<(pubDate|published|updated|dc:date|date)>\s*(?:<!\[CDATA\[)?\s*([^<\]]+?)\s*(?:\]\]>)?\s*<\/\1>/i) || [])[2] || "";
    out.push({ url: decodeEnt(link.trim()), at: Date.parse(date) || 0 });
  }
  const seen = new Set();
  return out.filter((e) => !seen.has(e.url) && seen.add(e.url)).sort((a, b) => b.at - a.at).slice(0, cap);
}
async function discoverFeed(feedUrls) {
  for (const f of (feedUrls || []).slice(0, 2)) {
    try { const r = await fetchT(f, { headers: { "User-Agent": BOT_UA } }, 5000);
      if (r.ok) { const items = parseFeed((await r.text()).slice(0, 500000));
        if (items.length) return items.map((i) => ({ url: i.url, lastmod: i.at ? new Date(i.at).toISOString() : "" })); } } catch {}
  }
  return [];
}
function metaDocsFor(data, pageUrl, pageTitle) {
  // File + image metadata from the page itself: searchable in D1 without
  // downloading the files. Files are also queued for a HEAD verification.
  const docs = [], fileUrls = [];
  let pageHost = ""; try { pageHost = new URL(pageUrl).hostname; } catch {}
  const lkPage = isLkHost(pageHost) || isTeacherHost(pageHost);
  for (const l of data.links || []) {
    if (docs.length >= 8) break;
    const kind = fileKind(l.url); if (!kind) continue;
    const url = crawlableUrl(l.url); if (!url) continue;
    const title = (l.text && l.text.length >= 3 ? l.text : fileTitle(url)) || url;
    docs.push({ url, title, kind, description: `${kind.toUpperCase()} file on ${pageHost}`,
      text: `${title} ${fileTitle(url)} ${pageTitle || ""}`.slice(0, 500) });
    fileUrls.push(url);
  }
  const imgs = [...(data.image ? [{ src: data.image, alt: pageTitle || "" }] : []), ...(data.images || [])];
  const seenImg = new Set();
  for (const im of imgs) {
    if (docs.length >= 14) break;
    if (!imageKind(im.src) || seenImg.has(im.src)) continue;
    let ih = ""; try { ih = new URL(im.src).hostname; } catch { continue; }
    if (!lkPage && ih !== pageHost) continue; // CDN images only for LK/teacher pages
    seenImg.add(im.src);
    const title = (im.alt && im.alt.length >= 3 ? im.alt : fileTitle(im.src)) || pageTitle || im.src;
    docs.push({ url: im.src, title, kind: "image", image: im.src,
      description: `Image on ${pageHost}`, text: `${title} ${fileTitle(im.src)} ${pageTitle || ""}`.slice(0, 500) });
  }
  return { docs, fileUrls };
}
export async function crawlOne(env, item, opts = {}) {
  let u = new URL(item.url);
  const origUrl = item.url, origHost = u.hostname; let hops = 0;
  const robots = await getRobots(env, u.origin);
  if (robots.error) return { url: item.url, skipped: "robots-unavailable", retry: true, status: robots.status || 0, retryAfterMs: robots.retryAfterMs || 0 };
  if (!robotsAllowed(robots.rules, u.pathname + u.search)) return { url: item.url, skipped: "robots" };
  const kind = fileKind(u.toString());
  if (kind) { // document: HEAD metadata only, never download the body
    const cond = conditionalHeaders(opts.validators, u.toString(), origHost);
    let r = await fetchT(u.toString(), { method: "HEAD", redirect: "follow", headers: { "User-Agent": BOT_UA, ...cond } }, 8000);
    if (r.status === 405 || r.status === 501)
      r = await fetchT(u.toString(), { redirect: "follow", headers: { "User-Agent": BOT_UA, Range: "bytes=0-0", ...cond } }, 8000);
    if (r.status === 304) return { url: item.url, skipped: "not-modified", notModified: true, delay: robots.delay, depth: item.depth || 0 };
    if (r.status === 429 || r.status >= 500) return { url: item.url, skipped: "http " + r.status, retry: true, status: r.status,
      retryAfterMs: (r.status === 429 || r.status === 503) ? parseRetryAfter(r.headers.get("retry-after")) : 0 };
    if (r.status === 404 || r.status === 410) return { url: item.url, skipped: "http " + r.status, remove: true, delay: robots.delay, depth: item.depth || 0 };
    if (!r.ok && r.status !== 206) return { url: item.url, skipped: "http " + r.status };
    if (parseRobotsDirectives("", r.headers.get("x-robots-tag") || "").noindex)
      return { url: item.url, skipped: "noindex", remove: true, delay: robots.delay, depth: item.depth || 0 };
    const size = parseInt(r.headers.get("content-length") || "0", 10) || 0;
    const title = fileTitle(u.toString()) || u.toString();
    const doc = { url: u.toString(), title, kind,
      etag: r.headers.get("etag") || "", lastmod: r.headers.get("last-modified") || "",
      contentType: r.headers.get("content-type") || "",
      description: `${kind.toUpperCase()} file${size ? " • " + Math.round(size / 1024) + " KB" : ""} • ${u.hostname}`,
      text: `${title} ${u.hostname}` };
    if (opts.deferIndex) return { url: doc.url, doc, links: [], sitemapUrls: [], metaDocs: [], fileUrls: [], delay: robots.delay, depth: item.depth || 0 };
    const res = await indexPage(env, doc);
    return { url: doc.url, ...res, queued: 0, delay: robots.delay };
  }
  const visited = new Set([u.toString()]);
  // Googlebot follows up to 10 redirect hops; LK sites commonly chain
  // http->https + www + trailing-slash + language (4 hops), so the old
  // 3-hop cap dropped real pages as redirectError (5/25 in one run).
  // 5 hops balances that against the free subrequest budget.
  let permanentRedirect = false;
  for (let hop = 0; hop <= 5; hop++) {
    const cond = conditionalHeaders(opts.validators, u.toString(), origHost);
    const r = await fetchT(u.toString(), { redirect: "manual", headers: { "User-Agent": BOT_UA, "Accept": "text/html,application/xhtml+xml", ...cond } }, 8000);
    if (r.status === 304) return { url: item.url, skipped: "not-modified", notModified: true, delay: robots.delay, depth: item.depth || 0 };
    if ([301, 302, 303, 307, 308].includes(r.status)) {
      const loc = r.headers.get("location");
      if (!loc) return { url: item.url, skipped: "redirect", redirectHops: hops };
      // Follow the RAW target: our canonical strips trailing slash /
      // index.php (/about/ -> /about), but the server 301s /about ->
      // /about/; normalising the target made that a false "loop" and the
      // page was removed + parked 7 days (6/19 of a live run). Loop =
      // the same raw URL fetched twice; park canonical forms.
      const rawNext = new URL(loc, u).toString();
      if (!crawlableUrl(rawNext)) return { url: item.url, skipped: "redirect-blocked", redirectHops: hops };
      if (visited.has(rawNext)) return { url: item.url, skipped: "redirect-loop", redirectHops: hops, remove: true,
        loopUrls: [...new Set([...visited].map((x) => normalizeCrawlUrl(x) || x))] };
      if (r.status === 301 || r.status === 308) permanentRedirect = true;
      visited.add(rawNext); hops++;
      u = new URL(rawNext);
      // Google checks robots.txt for the redirect target too, not only
      // the original URL (a redirect must not smuggle us into /private/).
      const rNext = await getRobots(env, u.origin);
      if (rNext.error) return { url: item.url, skipped: "robots-unavailable", retry: true, status: rNext.status || 0, retryAfterMs: rNext.retryAfterMs || 0 };
      if (!robotsAllowed(rNext.rules, u.pathname + u.search)) return { url: item.url, skipped: "robots-redirect", redirectHops: hops };
      if (fileKind(u.toString())) return crawlOne(env, { ...item, url: u.toString() }, opts);
      continue;
    }
    if (r.status === 429 || r.status >= 500) return { url: item.url, skipped: "http " + r.status, retry: true, status: r.status,
      retryAfterMs: (r.status === 429 || r.status === 503) ? parseRetryAfter(r.headers.get("retry-after")) : 0 };
    if (r.status === 404 || r.status === 410) return { url: item.url, skipped: "http " + r.status, remove: true, delay: robots.delay, depth: item.depth || 0 };
    if (!r.ok) return { url: item.url, skipped: "http " + r.status };
    const ct = r.headers.get("content-type") || "";
    if (/application\/pdf|application\/msword|officedocument|application\/rtf/i.test(ct)) {
      if (parseRobotsDirectives("", r.headers.get("x-robots-tag") || "").noindex)
        return { url: item.url, skipped: "noindex", remove: true, delay: robots.delay, depth: item.depth || 0 };
      const title = fileTitle(u.toString()) || u.hostname;
      const doc = { url: u.toString(), title, kind: "pdf", contentType: ct,
        etag: r.headers.get("etag") || "", lastmod: r.headers.get("last-modified") || "",
        description: `Document • ${u.hostname}`, text: `${title} ${u.hostname}` };
      if (opts.deferIndex) return { url: doc.url, doc, links: [], sitemapUrls: [], metaDocs: [], fileUrls: [], delay: robots.delay, depth: item.depth || 0 };
      const res = await indexPage(env, doc);
      return { url: doc.url, ...res, queued: 0, delay: robots.delay };
    }
    if (!/text\/html|application\/xhtml/i.test(ct)) return { url: item.url, skipped: "not html" };
    const html = (await r.text()).slice(0, 1500000);
    const directives = parseRobotsDirectives(html, r.headers.get("x-robots-tag") || "");
    const data = extractReadable(html, u.toString());
    // rel=nofollow/sponsored/ugc links are not followed for discovery or
    // authority (Google treats them as hints; we keep crawl budget clean).
    const followable = (data.links || []).filter((l) => !/\b(nofollow|sponsored|ugc)\b/i.test(l.rel || ""));
    if (directives.noindex) {
      // Not indexed (and removed if it was), but its links may still be
      // followed unless nofollow — that is how noindex pages work.
      const links = directives.nofollow || (item.depth || 0) >= 3 ? []
        : followable.filter((l) => { try { const h = new URL(l.url).hostname;
            return h === u.hostname || isLkHost(h) || isTeacherHost(h); } catch { return false; } })
          .slice(0, 15).map((l) => ({ url: l.url, anchor: l.text || "" }));
      if (!opts.deferIndex) await removeFromIndex(env, u.toString()).catch(() => {});
      return { url: item.url, skipped: "noindex", remove: true, links,
        outlinks: directives.nofollow ? [] : followable.map((l) => l.url),
        sitemapUrls: [], feedUrls: [], metaDocs: [], fileUrls: [], delay: robots.delay, depth: item.depth || 0 };
    }
    const bodyText = data.blocks.filter((b) => b.text).map((b) => b.text).join(" ");
    if (isSoft404({ title: data.title, description: data.description, text: bodyText, url: origUrl,
        redirectedToHome: hops > 0 && u.hostname === origHost && (u.pathname === "/" || u.pathname === "") })) {
      const links = directives.nofollow || (item.depth || 0) >= 3 ? []
        : followable.filter((l) => { try { const h = new URL(l.url).hostname;
            return h === u.hostname || isLkHost(h) || isTeacherHost(h); } catch { return false; } })
          .slice(0, 15).map((l) => ({ url: l.url, anchor: l.text || "" }));
      if (!opts.deferIndex) { await removeFromIndex(env, origUrl).catch(() => {});
        if (u.toString() !== origUrl) await removeFromIndex(env, u.toString()).catch(() => {}); }
      return { url: origUrl, skipped: "soft-404", remove: true, removeUrl: u.toString(), links,
        outlinks: directives.nofollow ? [] : followable.map((l) => l.url),
        sitemapUrls: [], feedUrls: [], metaDocs: [], fileUrls: [], delay: robots.delay, depth: item.depth || 0 };
    }
    const st = extractStructured(html, u.toString());
    // Fetch raw (server's slash form), index canonical: /about/ fetched
    // after a 301 is the same document as queued /about, one index slot.
    let docUrl = normalizeCrawlUrl(u.toString()) || u.toString();
    if (st.canonical && st.canonical !== docUrl) { const c = crawlableUrl(st.canonical);
      // Canonical is a hint, not an order (canonical-hint-guard): accept
      // only a same-site target (www/apex twin ok). A cross-host .lk
      // canonical would let one site overwrite another site's index doc
      // with its own content, unverified. And a homepage canonical on
      // an inner page is the classic broken-theme stamp: trusting it
      // made every inner page overwrite the homepage doc and never earn
      // its own slot. Slug-change canonicals on the same site still win.
      if (c && hostKey(c) === hostKey(u.hostname)
          && !(new URL(c).pathname === "/" && u.pathname !== "/" && u.pathname !== ""))
        docUrl = c; }
    let text = data.blocks.filter((b) => b.text).map((b) => b.text).join(" ").slice(0, 20000);
    // JS-heavy homepages: index title/description/nav text instead of
    // dropping the site entirely (many LK homepages are like this).
    if (text.length < 80)
      text = [data.title, data.description, ...(data.links || []).map((l) => l.text)].join(" ").slice(0, 2000);
    const links = (item.depth || 0) < 3 && !directives.nofollow
      ? [...followable, ...st.hreflangs.map((href) => ({ url: href, text: "" }))]
        .filter((l) => { try { const h = new URL(l.url).hostname;
          return h === u.hostname || isLkHost(h) || isTeacherHost(h); } catch { return false; } })
        .sort((a, b) => crawlPriority(b.url, 1, "link") - crawlPriority(a.url, 1, "link")).slice(0, 15)
        .map((l) => ({ url: l.url, anchor: l.text || "" }))
      : [];
    const outlinks = directives.nofollow ? [] : followable.map((l) => l.url); // link-graph authority input
    const isHome = u.pathname === "/" || u.pathname === "";
    const wantSitemap = (isHome || (item.depth || 0) === 0) && !fileKind(u.toString())
      && (!opts.sitemapBudget || opts.sitemapBudget.left > 0);
    if (wantSitemap && opts.sitemapBudget) opts.sitemapBudget.left--;
    const sitemapUrls = wantSitemap ? await discoverSitemap(env, u.origin, robots) : [];
    let feedUrls = [];
    const feedCands = feedCandidateUrls(u.origin, st.feeds)
      .filter((f) => { try { const fu = new URL(f); return fu.origin !== u.origin || robotsAllowed(robots.rules, fu.pathname); } catch { return false; } });
    if (isHome && !directives.nofollow && feedCands.length && (!opts.feedBudget || opts.feedBudget.left > 0)) {
      if (opts.feedBudget) opts.feedBudget.left--;
      feedUrls = await discoverFeed(feedCands); // RSS/Atom: freshest posts first
    }
    const { docs: metaDocs, fileUrls: allFileUrls } = metaDocsFor(data, u.toString(), data.title);
    const fileUrls = directives.nofollow ? [] : allFileUrls;
    if (st.text) text = (st.text + " " + text).slice(0, 20000); // JSON-LD/OG terms indexed
    if (isThinPage({ url: u.toString(), text: bodyText, structured: st.structured })) {
      // Thin shell: follow its links, but no index slot; drop stale copy.
      if (!opts.deferIndex) await removeFromIndex(env, docUrl).catch(() => {});
      return { url: item.url, skipped: "thin", remove: true, removeUrl: docUrl,
        links, sitemapUrls, feedUrls, metaDocs, fileUrls, outlinks, depth: item.depth || 0 };
    }
    if (text.length < 40)
      return { url: item.url, skipped: "too little text", links, sitemapUrls, feedUrls, metaDocs, fileUrls, outlinks, depth: item.depth || 0 };
    const doc = { url: docUrl, title: data.title, description: data.description, text,
      kind: "page", image: data.image || "", contentType: "text/html",
      lang: detectLang(text, st.htmlLang), published: st.published, structured: st.structured ? 1 : 0,
      etag: r.headers.get("etag") || "", lastmod: r.headers.get("last-modified") || "" };
    if (opts.deferIndex) return { url: doc.url, doc, links, sitemapUrls, feedUrls, metaDocs, fileUrls, outlinks, delay: robots.delay, depth: item.depth || 0,
      redirectHops: hops, permanentRedirect, redirectFrom: hops > 0 ? origUrl : "" };
    const res = await indexPage(env, doc);
    if (metaDocs.length) await indexPages(env, metaDocs).catch(() => {});
    let queued = await enqueueUrls(env, links, (item.depth || 0) + 1, "link");
    queued += await enqueueUrls(env, sitemapUrls, 1, "sitemap");
    queued += await enqueueUrls(env, feedUrls, 1, "feed");
    queued += await enqueueUrls(env, fileUrls, (item.depth || 0) + 1, "file");
    return { url: doc.url, ...res, queued, delay: robots.delay, redirectHops: hops, permanentRedirect, redirectFrom: hops > 0 ? origUrl : "" };
  }
  return { url: item.url, skipped: "too many redirects", redirectHops: hops,
    permanentRedirect, redirectFrom: origUrl,
    links: u.toString() !== origUrl ? [{ url: u.toString(), anchor: "" }] : [], depth: item.depth || 0 };
}

/* Google Crawl Stats report, RESearchBot edition: per-run requests,
   average response time, responses grouped by type (200 / 304 / 404 /
   4xx / 5xx+429 / robots-blocked / fetch error), crawl purpose
   (discovery vs refresh) and slow hosts. Pure + stored inside the
   crawl:stats KV blob already written each run: no extra KV/D1 writes,
   so a broken/slow/robots-blocking host is visible in /crawl/stats
   instead of silently eating the 6,000/day budget. */
export function summarizeCrawlRun(batch, results, extra = {}) {
  const byResponse = { ok: 0, notModified: 0, notFound: 0, clientError: 0,
    serverError: 0, robotsBlocked: 0, robotsUnavailable: 0, fetchError: 0,
    redirectError: 0, hostPaused: 0 };
  const purpose = { discovery: 0, refresh: 0 };
  const redirects = { followed: 0, chains: 0, permanent: 0, maxHops: 0,
    reasons: { loop: 0, blocked: 0, tooMany: 0, noLocation: 0 } };
  const redirectHosts = new Map();
  const slow = new Map();
  let fetched = 0, fetchMsTotal = 0, fetchMsMax = 0, lkFetched = 0, teacherFetched = 0;
  (results || []).forEach((r, i) => {
    if (!r) return;
    const item = (batch || [])[i] || {};
    if (item.src === "recrawl" || r.notModified || r.reason === "unchanged") purpose.refresh++;
    else purpose.discovery++;
    if (r.hostPaused) { byResponse.hostPaused++; return; }
    fetched++;
    const ms = Math.max(0, r.fetchMs || 0);
    fetchMsTotal += ms; fetchMsMax = Math.max(fetchMsMax, ms);
    const host = hostKey(r.url || item.url || "");
    if (isLkHost(host)) lkFetched++;
    if (isTeacherHost(host)) teacherFetched++;
    if (ms >= 4000 && host) slow.set(host, Math.max(slow.get(host) || 0, ms));
    const skipped = String(r.skipped || "");
    const rh = Math.max(0, r.redirectHops || 0);
    if (rh > 0) { redirects.followed += rh; if (rh >= 2) redirects.chains++;
      redirects.maxHops = Math.max(redirects.maxHops, rh);
      if (r.permanentRedirect) redirects.permanent++; }
    if (skipped === "redirect-loop") redirects.reasons.loop++;
    else if (skipped === "redirect-blocked") redirects.reasons.blocked++;
    else if (skipped === "too many redirects") redirects.reasons.tooMany++;
    else if (skipped === "redirect") redirects.reasons.noLocation++;
    if (rh > 0 || skipped.startsWith("redirect") || skipped === "too many redirects") {
      if (host) redirectHosts.set(host, (redirectHosts.get(host) || 0) + 1); }
    const http = /^http (\d+)$/.exec(skipped);
    if (r.notModified) byResponse.notModified++;
    else if (skipped === "robots" || skipped === "robots-redirect") byResponse.robotsBlocked++;
    else if (skipped === "robots-unavailable") byResponse.robotsUnavailable++;
    else if (skipped.startsWith("error")) byResponse.fetchError++;
    else if (skipped.startsWith("redirect") || skipped === "too many redirects") byResponse.redirectError++;
    else if (http) { const c = +http[1];
      if (c === 404 || c === 410) byResponse.notFound++;
      else if (c === 429 || c >= 500) byResponse.serverError++;
      else byResponse.clientError++; }
    else if (r.status === 429 || r.status >= 500) byResponse.serverError++;
    else byResponse.ok++;
  });
  return { at: new Date().toISOString(), batch: (results || []).length, fetched,
    avgFetchMs: fetched ? Math.round(fetchMsTotal / fetched) : 0, maxFetchMs: fetchMsMax,
    byResponse, purpose, lkFetched, teacherFetched,
    slowHosts: [...slow.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([host, ms]) => ({ host, ms })),
    redirects,
    redirectHosts: [...redirectHosts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([host, count]) => ({ host, count })),
    indexed: extra.indexed || 0, newPages: extra.newPages || 0,
    metaIndexed: extra.metaIndexed || 0, removed: extra.removed || 0, loopParked: extra.loopParked || 0,
    retried: extra.retried || 0, queued: extra.queued || 0,
    hostPauses: extra.hostPauses || 0 };
}
/* D1 free-tier circuit breaker (crawl run 14): live 2026-12-20 the daily
   row-read limit was hit and every 6-min cron then threw inside
   loadQueue (uncaught), so lastRun froze and each run re-burned D1
   reads failing the same way until UTC midnight. Once the limit error
   is seen, park crawl+stats D1 reads in KV until the daily reset;
   search/Shorts (curated/web/KV) keep working, no paid upgrade. */
export function isD1LimitError(e) {
  return /row (read|write) limit|free tier daily/i.test(String(e?.message || e || ""));
}
export function d1LimitResetMs(now = Date.now()) {
  const d = new Date(now);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
}
async function d1LimitUntil(env) {
  if (!env.DB || !env.POSTS_KV) return 0;
  const v = await env.POSTS_KV.get("crawl:d1LimitUntil", "json").catch(() => null);
  const until = Number(v?.until || v || 0);
  return until > Date.now() ? until : 0;
}
async function markD1Limit(env) {
  const until = d1LimitResetMs();
  if (env.POSTS_KV) await env.POSTS_KV.put("crawl:d1LimitUntil",
    JSON.stringify({ until })).catch(() => {});
  return until;
}
/* Queue health (crawl robot 5, queue-top-hosts-sample): queueTopHosts was
   hardcoded [] (full GROUP BY host scan dropped for D1 read budget), so a
   single host flooding the frontier was invisible. Sample only the next
   300 frontier rows via the queue_pri index (stats are KV-cached 30 min,
   so ~300 reads per recompute) and count hosts in JS, www/apex collapsed.
   queueTopHostsSampled names the sample size so counts are never read as
   whole-queue totals. */
export function queueHostSample(rows, top = 5) {
  const counts = new Map();
  for (const r of rows || []) {
    const h = hostKey(r?.url || r?.host || "");
    if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(h)) counts.set(h, (counts.get(h) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, top).map(([host, queued]) => ({ host, queued }));
}
let crawlStatsCache = { db: null, at: 0, value: null };
export async function crawlStats(env) {
  if (env.DB && crawlStatsCache.db === env.DB && crawlStatsCache.value
      && Date.now() - crawlStatsCache.at < 120000)
    return { ...crawlStatsCache.value, statsCachedAt: new Date(crawlStatsCache.at).toISOString() };
  const kv = env.POSTS_KV;
  const stats = (kv && await kv.get("crawl:stats", "json").catch(() => null)) || { pages: 0, runs: 0 };
  const limitUntil = await d1LimitUntil(env);
  const budget = env.DB
    ? crawlBudgetPlan(Date.now(), await loadCrawlBudget(env),
        parseInt(env.CRAWL_PAGES_PER_RUN || "25", 10) || 25) : null;
  if (kv && env.DB) {
    const cached = await kv.get("crawl:statsCache", "json").catch(() => null);
    if (cached?.data && (budget?.mode === "pause" || limitUntil
        || Date.now() - (cached.at || 0) < (cached.ttl || 1800000))) {
      const today = new Date().toISOString().slice(0, 10);
      return { ...cached.data, budget, pagesPerDay: budget.pagesPerDay,
        pages: Math.max(cached.data.pages || 0, stats.pages || 0),
        runs: stats.runs || cached.data.runs || 0, lastRun: stats.lastRun || cached.data.lastRun,
        pagesToday: stats.day === today ? (stats.pagesToday || 0) : (cached.data.pagesToday || 0),
        queuePruned: stats.queuePruned || cached.data.queuePruned || 0,
        lastRunStats: stats.lastRunStats || cached.data.lastRunStats,
        d1LimitUntil: limitUntil ? new Date(limitUntil).toISOString() : (cached.data.d1LimitUntil || null),
        statsCachedAt: new Date(cached.at).toISOString() };
    }
  }
  let pages = stats.pages || 0, queueSize = 0, lkPages = null, lkDomains = null, teacherPages = null, teacherDomains = null;
  let filePages = null, imagePages = null, domains = null, stalePages = null;
  const statsErrors = [];
  if (limitUntil) statsErrors.push("d1-read-limit until " + new Date(limitUntil).toISOString());
  if (env.DB && !limitUntil) {
    // Fault isolation (crawl run 13): live stats went all-null/queue=0
    // because ONE aggregate threw inside a single try and every field
    // assigned at the end was lost. Each count now lands immediately
    // and a failing query names itself in statsErrors instead.
    const one = async (name, sql, args = []) => {
      try { return await env.DB.prepare(sql).bind(...args).first(); }
      catch (e) { statsErrors.push(name + ": " + String(e?.message || e).slice(0, 90));
        if (isD1LimitError(e)) await markD1Limit(env); return null; } };
    try {
      await ensureD1(env);
      // D1 read budget (run 13b): free tier daily row-read limit was
      // exceeded live, pausing crawl+index reads. One combined scan
      // per table instead of ~12, no full queue GROUP BY host scans.
      const tLike = LK_TEACHER_HOSTS.map(() => "host LIKE ?").join(" OR ");
      const tArgs = LK_TEACHER_HOSTS.map((h) => "%" + h);
      const agg = await one("pagesAgg",
        `SELECT COUNT(*) AS pages, SUM(host LIKE '%.lk') AS lkPages,
          COUNT(DISTINCT CASE WHEN host LIKE '%.lk' THEN host END) AS lkDomains,
          SUM(${tLike}) AS teacherPages,
          COUNT(DISTINCT CASE WHEN ${tLike} THEN host END) AS teacherDomains,
          COUNT(DISTINCT host) AS domains,
          SUM(kind='image') AS imagePages,
          SUM(kind IS NOT NULL AND kind NOT IN ('page','image')) AS filePages,
          SUM(structured=1) AS structuredPages,
          SUM(COALESCE(kind,'page')='page' AND COALESCE(next_crawl,0) <= ?) AS dueRecrawl,
          SUM(COALESCE(kind,'page')='page' AND at < ?) AS stalePages
         FROM pages`, [...tArgs, ...tArgs, Date.now(), Date.now() - 7 * 86400000]);
      if (agg) { pages = agg.pages ?? pages; lkPages = agg.lkPages ?? null;
        lkDomains = agg.lkDomains ?? null; teacherPages = agg.teacherPages ?? null;
        teacherDomains = agg.teacherDomains ?? null; domains = agg.domains ?? null;
        imagePages = agg.imagePages || 0; filePages = agg.filePages || 0;
        var structuredPages = agg.structuredPages ?? null;
        var dueRecrawl = agg.dueRecrawl ?? null; stalePages = agg.stalePages ?? null; }
      const qAgg = await one("queueAgg",
        "SELECT COUNT(*) AS n, SUM(url LIKE '%://%.lk/%' OR url LIKE '%://%.lk') AS lk FROM crawl_queue");
      if (qAgg) queueSize = qAgg.n ?? 0;
      var lkQueue = qAgg?.lk ?? null, lkQueueDomains = null,
        foreignQueue = lkQueue == null ? null : Math.max(0, queueSize - lkQueue);
      var qSample = ((await env.DB.prepare(
        "SELECT url FROM crawl_queue ORDER BY priority DESC, at ASC LIMIT 300")
        .all().catch(() => ({ results: [] }))).results || []);
      var queueTopHosts = queueHostSample(qSample), queueTopHostsSampled = qSample.length;
      var langRows = (await env.DB.prepare("SELECT lang, COUNT(*) AS n FROM pages GROUP BY lang").all().catch(() => ({ results: [] }))).results || [];
      var topHosts = ((await env.DB.prepare("SELECT host, COUNT(*) AS n, ROUND(SUM(authority),1) AS a FROM pages GROUP BY host ORDER BY a DESC, n DESC LIMIT 5").all().catch(() => ({ results: [] }))).results || [])
        .map((r) => ({ host: r.host, pages: r.n, authority: r.a || 0 }));
      var queueStale = (await env.DB.prepare(
        "SELECT COUNT(*) AS n, (SELECT MIN(at) FROM crawl_queue WHERE at > 0) AS oldest FROM crawl_queue WHERE at > 0 AND at < ? AND priority < 70 AND src NOT IN ('submit','seed','teacher','recrawl')")
        .bind(Date.now() - QUEUE_STALE_MS).first().catch(() => null)) || null;
    } catch (e) { statsErrors.push("stats: " + String(e?.message || e).slice(0, 90));
      if (isD1LimitError(e)) await markD1Limit(env); }
  } else if (!env.DB) queueSize = (await loadQueue(env)).length;
  const today = new Date().toISOString().slice(0, 10);
  let pausedHosts = [];
  if (kv) { const saved = (await kv.get("crawl:hostPause", "json").catch(() => null)) || {};
    pausedHosts = Object.entries(saved).filter(([, u]) => u > Date.now())
      .sort((a, b) => b[1] - a[1]).slice(0, 10)
      .map(([host, until]) => ({ host, until: new Date(until).toISOString() })); }
  const out = { bot: "RESearchBot/1.0", backend: env.DB ? "d1" : "kv", pages, runs: stats.runs || 0,
    lastRun: stats.lastRun || null, queueSize,
    pagesToday: stats.day === today ? (stats.pagesToday || 0) : 0,
    budget,
    pagesPerDay: budget ? budget.pagesPerDay : 240, // governor-paced, cron */6
    robots: Math.min(25, parseInt(env.CRAWL_CONCURRENCY || "25", 10) || 25),
    lkPages, lkDomains, teacherPages, teacherDomains,
    teacherSeeds: LK_TEACHER_SEEDS.length, seeds: CRAWL_SEEDS.length,
    filePages, imagePages, domains, stalePages,
    languages: Object.fromEntries((typeof langRows !== "undefined" ? langRows : []).map((r) => [r.lang || "?", r.n])),
    structuredPages: typeof structuredPages !== "undefined" ? structuredPages : null,
    dueRecrawl: typeof dueRecrawl !== "undefined" ? dueRecrawl : null,
    topHosts: typeof topHosts !== "undefined" ? topHosts : [],
    queueTopHosts: typeof queueTopHosts !== "undefined" ? queueTopHosts : [],
    queueTopHostsSampled: typeof queueTopHostsSampled !== "undefined" ? queueTopHostsSampled : 0, queuePruned: stats.queuePruned || 0,
    lkQueue: typeof lkQueue !== "undefined" ? lkQueue : null,
    lkQueueDomains: typeof lkQueueDomains !== "undefined" ? lkQueueDomains : null,
    foreignQueue: typeof foreignQueue !== "undefined" ? foreignQueue : null,
    queueStale: typeof queueStale !== "undefined" && queueStale ? (queueStale.n || 0) : null,
    queueOldestDays: typeof queueStale !== "undefined" && queueStale?.oldest
      ? Math.floor((Date.now() - queueStale.oldest) / 86400000) : null,
    abilities: ["json-ld", "canonical", "hreflang", "rss-feed", "lang-si-ta-en","lang-ratio-quality", "link-authority", "change-rate-recrawl", "conditional-get", "anchor-priority", "robots-directives", "x-robots-tag", "rel-nofollow", "index-removal-404-noindex", "retry-after-429-503", "host-pause-429-503", "soft-404", "url-canonical-variants", "duplicate-cluster", "host-budget-www-apex", "thin-archive-skip", "thin-page-noindex", "queue-budget-prune", "search-demand-cap", "queue-stale-expiry", "lk-first-frontier", "lk-discovery-3h-breadth", "sitemap-lastmod-priority", "cron-6min-6000-day", "d1-write-guard", "hostload-adaptive", "crawl-stats-report", "redirect-chain-flatten", "redirect-loop-park", "redirect-trailing-slash-follow", "stats-fault-isolation", "d1-read-budget", "feed-pubdate-news-sitemap-fresh", "json-ld-entity-quality", "stats-kv-cache", "d1-limit-circuit-breaker", "d1-budget-governor", "lk-institution-seeds-v2", "recrawl-change-rate-fresh", "lk-institution-seeds-v3", "teacher-seeds-v4", "canonical-hint-guard", "teacher-seeds-v5", "sitemap-feed-wellknown-fresh", "discovery-quota-batch", "queue-top-hosts-sample", "frontier-window-host-diversity", "microdata-structured", "teacher-seeds-v6", "wp-shell-skip", "network-error-host-pause", "lk-discovery-cc-fresh", "conditional-get-redirect-fresh", "lang-backfill-locale", "sitemap-lastmod-tz-sort", "sitemap-feed-cdata-fresh", "pagination-param-canonical"],
    statsErrors, d1LimitUntil: limitUntil ? new Date(limitUntil).toISOString() : null,
    lastRunStats: stats.lastRunStats || null, pausedHosts,
    lastDiscovery: stats.lastDiscovery || null, lastSeed: stats.lastSeed || null,
    ccIndex: stats.ccIndex || null, ccPage: stats.ccPage || 0,
    seedVersion: stats.seedVersion || null };
  if (env.DB && !statsErrors.length) crawlStatsCache = { db: env.DB, at: Date.now(), value: out };
  if (kv && env.DB) await kv.put("crawl:statsCache", JSON.stringify(
    { at: Date.now(), ttl: statsErrors.length ? 600000 : 1800000, data: out })).catch(() => {});
  return out;
}
/* ---------- JAVES Robots command center ---------- */
export const ROBOT_LIST = [
  { id:"crawl", name:"Crawl robots 25", desc:"Winadi 6n 6ta web pages index karanawa (6000/day)", every:"6m" },
  { id:"study", name:"Google study robots 10", desc:"Winadi 15n 15ta RESearch Google wage hadanawa", every:"15m" },
  { id:"travel", name:"Travel tab robot", desc:"Winadi 15n 15ta Travel tab eka hadanawa", every:"15m" },
  { id:"javes", name:"JAVES agents 12", desc:"JAVES + Tony agents", every:"chat" },
  { id:"bank1", name:"BANK Shorts robot 1", desc:"Winadi 15n 15ta BANK monetization balanawa", every:"15m" },
  { id:"bank2", name:"BANK Shorts robot 2", desc:"Winadi 15n 15ta Shorts followers gana balanawa", every:"15m" },
  { id:"bank3", name:"BANK Shorts robot 3", desc:"Winadi 15n 15ta Visa payout safety balanawa", every:"15m" },
  { id:"bank4", name:"BANK Shorts robot 4", desc:"Winadi 15n 15ta creator earnings hadanawa", every:"15m" },
  { id:"bank5", name:"BANK Shorts robot 5", desc:"Winadi 15n 15ta BANK+Shorts wada check karala danwanawa", every:"15m" },
  { id:"javesdev", name:"JAVES development robot", desc:"Winadi 15n 15ta JAVES hakiyawan hadanawa", every:"15m" },
  { id:"stark", name:"STARK development robot", desc:"Winadi 15n 15ta STARK AI assistant hadanawa", every:"15m" },
];
export function cleanRobotCommand(robot, command){
  const alias={bank:"bank1",shorts:"bank2",javes:"javesdev"};
  let r=String(robot||"crawl").toLowerCase().trim(); r=alias[r]||r;
  const c=String(command||"").replace(/\s+/g," ").trim().slice(0,500);
  if(!ROBOT_LIST.some(x=>x.id===r)) return null;
  if(c.length<3) return null;
  if(/(password|secret|token|api[_ -]?key)\s*[:=]/i.test(c)) return null;
  return {robot:r, command:c};
}
/* javesdev5: pending robot command ekak id/prefix eken cancel karanna */
export function cancelRobotCommand(list, id){
  const key=String(id||"").trim().toLowerCase();
  if(key.length<4||!Array.isArray(list)) return {list:Array.isArray(list)?list:[],removed:null};
  const idx=list.findIndex(x=>String((x&&x.id)||"").toLowerCase()===key||String((x&&x.id)||"").toLowerCase().startsWith(key));
  if(idx<0) return {list,removed:null};
  return {list:list.filter((_,i)=>i!==idx),removed:list[idx]};
}
async function loadRobotCommands(env){
  if(!env.POSTS_KV) return [];
  const v=await env.POSTS_KV.get("javes:commands","json").catch(()=>null);
  return Array.isArray(v)?v:[];
}
async function saveRobotCommands(env,list){
  if(env.POSTS_KV) await env.POSTS_KV.put("javes:commands",JSON.stringify(list.slice(0,100)));
}
/* D1 write guard: at 6-min cron the ceiling is D1 rows/day (100k free),
   not robots. If today already indexed a lot, shrink this run's batch
   so a busy day self-throttles instead of hitting the D1 wall. */
export function d1GuardPerRun(perRun, pagesToday) {
  const n = Math.max(1, parseInt(perRun, 10) || 25);
  const today = Math.max(0, parseInt(pagesToday, 10) || 0);
  if (today >= 5500) return Math.min(n, 5);
  if (today >= 4000) return Math.min(n, 10);
  return n;
}
/* D1 budget governor (Madusara 2026-12-21: crawl robots must work on
   their own without hitting the free limit). Free D1: 5M rows read/day,
   100k rows written/day, reset 00:00 UTC (05:30 Asia/Colombo). Crawl
   may spend only 60% of reads + 70% of writes; the rest is reserved
   for user search. Usage is tracked in KV (crawl:budget, one write per
   run) and paced evenly over the remaining 6-min runs of the UTC day,
   so the crawler slows down instead of dying at the wall, pauses
   safely if the budget is spent, and auto-resumes after reset.
   No paid upgrade, no bill: the governor never lets crawl cross its
   share, and search keeps its reserve. */
export const D1_FREE = { readsPerDay: 5000000, writesPerDay: 100000,
  crawlReadShare: 0.6, crawlWriteShare: 0.7, runMinutes: 6 };
const BUDGET_READ_PER_PAGE = 450, BUDGET_WRITE_PER_PAGE = 22;
export function crawlBudgetPlan(nowMs = Date.now(), used = {}, basePerRun = 25) {
  const now = new Date(nowMs);
  const day = now.toISOString().slice(0, 10);
  const resetMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const runsLeft = Math.max(1, Math.ceil((resetMs - nowMs) / (D1_FREE.runMinutes * 60000)));
  const readBudget = Math.floor(D1_FREE.readsPerDay * D1_FREE.crawlReadShare);
  const writeBudget = Math.floor(D1_FREE.writesPerDay * D1_FREE.crawlWriteShare);
  const readsUsed = used.day === day ? Math.max(0, used.reads || 0) : 0;
  const writesUsed = used.day === day ? Math.max(0, used.writes || 0) : 0;
  const readLeft = Math.max(0, readBudget - readsUsed);
  const writeLeft = Math.max(0, writeBudget - writesUsed);
  const pausedUntil = used.day === day ? (used.pausedUntil || 0) : 0;
  const base = Math.max(1, parseInt(basePerRun, 10) || 25);
  const byRead = Math.floor((readLeft / runsLeft) / BUDGET_READ_PER_PAGE);
  const byWrite = Math.floor((writeLeft / runsLeft) / BUDGET_WRITE_PER_PAGE);
  let perRun = Math.min(base, byRead, byWrite);
  let mode = "normal";
  if (pausedUntil > nowMs || readLeft <= 0 || writeLeft <= 0) { mode = "pause"; perRun = 0; }
  else if (perRun < base) mode = "slow";
  if (mode !== "pause") perRun = Math.max(1, perRun);
  return { day, resetAt: new Date(resetMs).toISOString(), runsLeft,
    readBudget, writeBudget, readsUsed, writesUsed, readLeft, writeLeft,
    searchReserveReads: D1_FREE.readsPerDay - readBudget,
    searchReserveWrites: D1_FREE.writesPerDay - writeBudget,
    perRun, mode, termsPerPage: mode === "slow" ? 8 : 12,
    metaPerRun: mode === "slow" ? 2 : 4,
    pagesPerDay: perRun * 240,
    pausedUntil: pausedUntil > nowMs ? new Date(pausedUntil).toISOString() : null };
}
export function estimateCrawlRunCost({ queueLoaded = 0, batch = 0, indexed = 0,
    queued = 0, metaIndexed = 0, termsPerPage = 12 } = {}) {
  // Conservative row estimates: queue scan + validators/existing/hash
  // lookups + enqueue host-cap prefix scans on the read side; page row
  // + postings + queue delete/enqueue + authority touches on writes.
  const reads = Math.round(queueLoaded + batch * 60 + queued * 8 + 400);
  const writes = Math.round(indexed * (2 + termsPerPage) + metaIndexed * 8
    + batch + queued + Math.min(20, batch));
  return { reads, writes };
}
async function loadCrawlBudget(env) {
  const kv = env.POSTS_KV; if (!kv) return {};
  return (await kv.get("crawl:budget", "json").catch(() => null)) || {};
}
async function saveCrawlBudget(env, budget) {
  if (env.POSTS_KV) await env.POSTS_KV.put("crawl:budget", JSON.stringify(budget)).catch(() => {});
}
export async function runCrawl(env, opts = {}) {
  const kv = env.POSTS_KV;
  if (!kv && !env.DB) return { error: "POSTS_KV not bound" };
  const stats = (kv && await kv.get("crawl:stats", "json").catch(() => null)) || { pages: 0, runs: 0 };
  // KV write budget: cron fires every 6 min, KV mode crawls every ~2h.
  if (!env.DB && !opts.pages && !opts.force && stats.lastRun && Date.now() - Date.parse(stats.lastRun) < 110 * 60000)
    return { ...stats, skipped: "kv-throttle", queueSize: (await loadQueue(env)).length };
  if (env.DB && !opts.force) {
    const limitUntil = await d1LimitUntil(env);
    if (limitUntil) return { ...stats, skipped: "d1-read-limit",
      d1LimitUntil: new Date(limitUntil).toISOString(), queueSize: null };
  }
  let perRun = opts.pages || parseInt(env.CRAWL_PAGES_PER_RUN || (env.DB ? "25" : "20"), 10) || 20;
  if (env.DB && !opts.pages)
    perRun = d1GuardPerRun(perRun, stats.day === new Date().toISOString().slice(0, 10) ? stats.pagesToday : 0);
  const budgetUsed = env.DB ? await loadCrawlBudget(env) : {};
  const budgetPlan = env.DB ? crawlBudgetPlan(Date.now(), budgetUsed, perRun) : null;
  if (budgetPlan && budgetPlan.mode === "pause" && !opts.force)
    return { ...stats, skipped: "budget-pause", budget: budgetPlan, queueSize: null };
  if (budgetPlan && !opts.pages) perRun = Math.max(1, budgetPlan.perRun);
  let queue;
  try { queue = await loadQueue(env); }
  catch (e) {
    if (!isD1LimitError(e)) throw e;
    const until = await markD1Limit(env);
    return { ...stats, skipped: "d1-read-limit",
      d1LimitUntil: new Date(until).toISOString(), queueSize: null };
  }
  const queueLoaded = queue.length;
  // Seeds/teachers re-queued weekly (or when starved), not only when the
  // queue is empty — otherwise crawled seeds never come back.
  if (queue.length < perRun || !stats.lastSeed || Date.now() - Date.parse(stats.lastSeed) > 86400000
      || stats.seedVersion !== CRAWL_SEED_VERSION) {
    await enqueueUrls(env, CRAWL_SEEDS, 0, "seed");
    await enqueueUrls(env, LK_TEACHER_SEEDS, 0, "teacher");
    stats.lastSeed = new Date().toISOString();
    stats.seedVersion = CRAWL_SEED_VERSION;
    queue = await loadQueue(env);
  }
  if (env.DB) { // recrawl stale pages EVERY run (was: only when queue empty,
    // i.e. never). ~5/run = 240/day reserved for freshness.
    try {
      await ensureD1(env);
      const { results } = await env.DB.prepare(
        "SELECT url FROM pages WHERE COALESCE(kind,'page')='page' AND ((COALESCE(next_crawl,0) > 0 AND next_crawl <= ?) OR (COALESCE(next_crawl,0) = 0 AND at < ?)) ORDER BY (host LIKE '%.lk') DESC, CASE WHEN COALESCE(next_crawl,0) > 0 THEN next_crawl ELSE at + 86400000 END ASC, at ASC LIMIT 5")
        .bind(Date.now(), Date.now() - 86400000).all();
      if (results?.length) { await enqueueUrls(env, results.map((r) => r.url), 1, "recrawl"); queue = await loadQueue(env); }
      if (queue.length > 6000) // prune lowest-priority tail, keep queue bounded
        await env.DB.prepare(`DELETE FROM crawl_queue WHERE url IN
          (SELECT url FROM crawl_queue ORDER BY priority ASC, at DESC LIMIT 1000)`).run().catch(() => {});
    } catch {}
  }
  // Widen LK coverage: Common Crawl *.lk + teacher discovery every 3h
  // (was 12h) while the queue is not already huge — all-LK breadth is
  // the index's first job, and one discovery fetch is cheap.
  if (queue.length < 5000 && (!stats.lastDiscovery || Date.now() - Date.parse(stats.lastDiscovery) > 3 * 3600000)) {
    await discoverLkSites(env, stats).catch(() => 0);
    queue = await loadQueue(env);
  }
  // Host pauses survive across runs (KV crawl:hostPause {host: untilMs});
  // expired entries pruned, paused hosts skipped so budget goes elsewhere.
  const hostPause = new Map();
  if (kv) { const saved = (await kv.get("crawl:hostPause", "json").catch(() => null)) || {};
    for (const [h, until] of Object.entries(saved)) if (until > Date.now())
      hostPause.set(hostKey(h), Math.max(until, hostPause.get(hostKey(h)) || 0)); }
  // Frontier hygiene once per run (queue already loaded, no extra reads):
  // drop non-crawlable leftovers, www/apex twins and over-budget hosts.
  const pruned = pruneQueueItems(queue);
  if (pruned.drop.length) {
    queue = pruned.keep;
    stats.queuePruned = (stats.queuePruned || 0) + pruned.drop.length;
    if (env.DB) await env.DB.batch(pruned.drop.slice(0, 300).map((u) =>
      env.DB.prepare("DELETE FROM crawl_queue WHERE url = ?").bind(u))).catch(() => {});
    else if (kv) await kv.put("crawl:queue", JSON.stringify(queue)).catch(() => {});
  }
  const batch = selectBatch(queue, perRun, new Set(hostPause.keys()));
  // Parallel fetchers, one in-flight request per host, crawl-delay honoured.
  const concurrency = Math.min(25, Math.max(1, parseInt(env.CRAWL_CONCURRENCY || "25", 10) || 25));
  const results = new Array(batch.length);
  const hostBusy = new Set(), hostLast = new Map(), hostDelay = new Map(), hostFailures = new Map(), hostSlow = new Map();
  let newHostPauses = 0;
  const sitemapBudget = { left: 3 }; // protect the 50-subrequest free limit
  const feedBudget = { left: 2 };
  const validators = new Map(); // conditional GET: 304 = no download, no reindex
  if (env.DB && batch.length) { try { await ensureD1(env);
    const { results } = await env.DB.prepare(
      `SELECT url, etag, lastmod FROM pages WHERE url IN (${batch.map(() => "?").join(",")}) AND (etag IS NOT NULL OR lastmod IS NOT NULL)`)
      .bind(...batch.map((b) => b.url)).all();
    for (const r of results || []) validators.set(r.url, { etag: r.etag, lastmod: r.lastmod });
  } catch {} }
  let next = 0;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function worker() {
    while (next < batch.length) {
      const i = next++, item = batch[i], host = hostKey(item.url); // www+apex: one in-flight, one pause
      while (hostBusy.has(host)) await sleep(15);
      hostBusy.add(host);
      try {
        const pausedUntil = hostPause.get(host) || 0;
        if (pausedUntil > Date.now()) {
          // Host said slow down earlier this run: do not fetch, do not burn a try.
          results[i] = { url: item.url, skipped: "host-paused", retry: true, hostPaused: true,
            retryAfterMs: pausedUntil - Date.now() };
        } else {
          const delay = Math.min(5, hostDelay.get(host) || 0);
          const since = Date.now() - (hostLast.get(host) || 0);
          if (delay && since < delay * 1000) await sleep(delay * 1000 - since);
          const fetchStart = Date.now();
          results[i] = await crawlOne(env, item, { deferIndex: true, sitemapBudget, feedBudget, validators: validators.get(item.url) });
          const fetchMs = Date.now() - fetchStart;
          results[i].fetchMs = fetchMs;
          if (results[i].delay) hostDelay.set(host, results[i].delay);
          const slowDelay = hostloadDelaySec(fetchMs);
          if (slowDelay) {
            const slow = (hostSlow.get(host) || 0) + 1; hostSlow.set(host, slow);
            hostDelay.set(host, Math.max(hostDelay.get(host) || 0, slowDelay));
            const slowPause = hostloadPauseMs(fetchMs, slow);
            if (slowPause > 0 && (hostPause.get(host) || 0) < Date.now() + slowPause) {
              hostPause.set(host, Date.now() + slowPause); newHostPauses++;
            }
          }
          if (results[i].status >= 500 || results[i].status === 429 || (results[i].retry && !results[i].status)) {
            const fails = (hostFailures.get(host) || 0) + 1; hostFailures.set(host, fails);
            const pauseMs = hostPauseMs(results[i], fails);
            if (pauseMs > 0) { hostPause.set(host, Date.now() + pauseMs); newHostPauses++; }
          }
        }
      } catch (e) { results[i] = { url: item.url, skipped: "error " + (e?.name || ""), retry: true }; }
      hostLast.set(host, Date.now());
      hostBusy.delete(host);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, batch.length) }, worker));
  // One batched index flush + one batched enqueue for the whole run.
  // Dead (404/410) and newly-noindexed pages leave the index, like Google.
  const removals = results.filter((r) => r.remove);
  for (const r of removals) { await removeFromIndex(env, r.url).catch(() => {});
    if (r.removeUrl && r.removeUrl !== r.url) await removeFromIndex(env, r.removeUrl).catch(() => {}); }
  // Permanent (301/308) redirect = canonical signal (Google): the old URL
  // leaves the index so only the final URL ranks, no duplicate pair.
  for (const r of results)
    if (r.doc && r.permanentRedirect && r.redirectFrom && r.redirectFrom !== r.doc.url)
      await removeFromIndex(env, r.redirectFrom).catch(() => {});
  const docs = results.filter((r) => r.doc);
  const indexEnv = budgetPlan
    ? { ...env, CRAWL_TERMS_PER_PAGE: String(budgetPlan.termsPerPage) } : env;
  const indexed = docs.length ? await indexPages(indexEnv, docs.map((r) => r.doc)) : [];
  docs.forEach((r, i) => Object.assign(r, indexed[i]));
  // File/image metadata: files first, capped 4/run (D1 write budget, 6-min cron).
  const metaDocs = results.flatMap((r) => r.metaDocs || [])
    .sort((a, b) => (a.kind === "image") - (b.kind === "image"))
    .slice(0, budgetPlan ? budgetPlan.metaPerRun : 4);
  const metaIndexed = metaDocs.length ? await indexPages(env, metaDocs).catch(() => []) : [];
  const metaNew = metaIndexed.filter((r) => r.indexed && r.isNew).length;
  // Link-graph authority (PageRank-lite): inlinks from this run's pages,
  // authority = log1p(inlinks); cross-host links count double.
  if (env.DB) { try {
    const inCount = new Map();
    for (const r of results) { let srcHost = ""; try { srcHost = new URL(r.url).hostname; } catch {}
      for (const l of new Set(r.outlinks || [])) { const c = crawlableUrl(l); if (!c || c === r.url) continue;
        let wgt = 1; try { if (new URL(c).hostname !== srcHost) wgt = 2; } catch {}
        inCount.set(c, Math.min(10, (inCount.get(c) || 0) + wgt)); } }
    const top = [...inCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20);
    if (top.length) await env.DB.batch(top.map(([u, n]) =>
      env.DB.prepare("UPDATE pages SET inlinks = COALESCE(inlinks,0) + ?, authority = LN(1 + COALESCE(inlinks,0) + ?) WHERE url = ?").bind(n, n, u)));
    // 304 not-modified: touch + back off like unchanged, tier floor/cap
    // per URL (news home 6-48h, static inner up to 30d — not flat 24h+).
    const nm = results.filter((r) => r.notModified).map((r) => r.url);
    if (nm.length) await env.DB.batch(nm.map((u) => { const t = recrawlTier(u), now = Date.now();
      return env.DB.prepare("UPDATE pages SET at = ?, recrawl_h = MIN(?, MAX(?, COALESCE(recrawl_h,168)*2)), next_crawl = ? + MIN(?, MAX(?, COALESCE(recrawl_h,168)*2))*3600000 WHERE url = ?")
        .bind(now, t.cap, t.floor, now, t.cap, t.floor, u); }));
  } catch {} }
  // Transient failures retry with backoff (max 3 tries); permanent skips drop.
  const retryItems = batch.filter((b, i) => results[i]?.retry && ((b.tries || 0) < 3 || results[i].hostPaused));
  const resultOf = new Map(batch.map((b, i) => [b.url, results[i]]));
  const retryAt = new Map(retryItems.map((b) => [b.url,
    Date.now() + retryDelayMs(results[batch.indexOf(b)], b.tries || 0)]));
  const retryUrls = new Set(retryItems.map((b) => b.url));
  const doneUrls = batch.map((b) => b.url).filter((u) => !retryUrls.has(u));
  if (env.DB) {
    const stmts = doneUrls.map((u) => env.DB.prepare("DELETE FROM crawl_queue WHERE url = ?").bind(u));
    for (const b of retryItems)
      stmts.push(resultOf.get(b.url)?.hostPaused
        ? env.DB.prepare("UPDATE crawl_queue SET next_at = ? WHERE url = ?").bind(retryAt.get(b.url), b.url)
        : env.DB.prepare("UPDATE crawl_queue SET tries = COALESCE(tries,0)+1, next_at = ? WHERE url = ?")
          .bind(retryAt.get(b.url), b.url));
    if (stmts.length) await env.DB.batch(stmts);
  } else if (kv) {
    const all = (await kv.get("crawl:queue", "json").catch(() => null)) || [];
    const rest = all.filter((q) => !doneUrls.includes(q.url)).map((q) =>
      retryUrls.has(q.url) ? { ...q, tries: resultOf.get(q.url)?.hostPaused ? (q.tries || 0) : (q.tries || 0) + 1, nextAt: retryAt.get(q.url) } : q);
    await kv.put("crawl:queue", JSON.stringify(rest.slice(0, 5000)));
  }
  // Redirect loops are the top crawl waste (4/25 in run 12): park every
  // URL in the loop for 7 days so links/sitemaps cannot re-queue it
  // tomorrow and burn the budget again. enqueueUrls preserves a far
  // next_at, so only the park expiry (or a manual submit after it)
  // brings the URL back. Google likewise drops loop URLs from index.
  const loopUrls = [...new Set(results.flatMap((r) => r.loopUrls || []))];
  let loopParked = 0;
  if (loopUrls.length) {
    const parkUntil = Date.now() + 7 * 86400000;
    if (env.DB) { try { await ensureD1(env);
      await env.DB.batch(loopUrls.map((u) => env.DB.prepare(
        "INSERT INTO crawl_queue (url,depth,src,priority,at,next_at) VALUES (?,1,'redirect-loop',1,?,?) ON CONFLICT(url) DO UPDATE SET next_at=excluded.next_at, src='redirect-loop'")
        .bind(u, Date.now(), parkUntil)));
      loopParked = loopUrls.length; } catch {} }
    else if (kv) { const all = (await kv.get("crawl:queue", "json").catch(() => null)) || [];
      for (const u of loopUrls) { const ex = all.find((q) => q.url === u);
        if (ex) { ex.nextAt = parkUntil; ex.src = "redirect-loop"; }
        else all.push({ url: u, depth: 1, src: "redirect-loop", pri: 1, at: Date.now(), nextAt: parkUntil }); }
      await kv.put("crawl:queue", JSON.stringify(all.slice(0, 5000)));
      loopParked = loopUrls.length; }
  }
  let queued = 0;
  { // one enqueue per type/depth for the whole run: enqueueUrls does a
    // host-cap queue scan, so 25 results x 4 calls burned D1 reads.
    const byDepth = new Map(), sitemaps = [], feeds = [], files = [];
    for (const r of results) {
      if (r.links?.length) { const d = (r.depth || 0) + 1;
        byDepth.set(d, [...(byDepth.get(d) || []), ...r.links]); }
      if (r.sitemapUrls?.length) sitemaps.push(...r.sitemapUrls);
      if (r.feedUrls?.length) feeds.push(...r.feedUrls);
      if (r.fileUrls?.length) files.push(...r.fileUrls);
    }
    for (const [d, links] of byDepth) // governor: cap enqueue writes per run
      queued += await enqueueUrls(env, links.slice(0, 150), d, "link");
    if (sitemaps.length) queued += await enqueueUrls(env, sitemaps, 1, "sitemap");
    if (feeds.length) queued += await enqueueUrls(env, feeds, 1, "feed");
    if (files.length) queued += await enqueueUrls(env, files, 2, "file");
  }
  const ok = results.filter((r) => r.indexed);
  const today = new Date().toISOString().slice(0, 10);
  if (stats.day !== today) { stats.day = today; stats.pagesToday = 0; }
  stats.pages += ok.filter((r) => r.isNew).length + metaNew;
  stats.pagesToday = (stats.pagesToday || 0) + ok.length;
  stats.runs += 1; stats.lastRun = new Date().toISOString();
  stats.lastResults = results.map((r) => r.url + (r.indexed ? " ✓" : " (" + (r.skipped || r.reason || "?") + ")")).slice(0, 10);
  stats.lastRunStats = summarizeCrawlRun(batch, results, { indexed: ok.length,
    newPages: ok.filter((r) => r.isNew).length + metaNew,
    metaIndexed: metaIndexed.filter((r) => r.indexed).length,
    removed: removals.length, loopParked, retried: retryItems.length, queued,
    hostPauses: hostPause.size });
  if (kv && newHostPauses) await kv.put("crawl:hostPause",
    JSON.stringify(Object.fromEntries([...hostPause].filter(([, u]) => u > Date.now())))).catch(() => {});
  if (kv) await kv.put("crawl:stats", JSON.stringify(stats));
  let budget = budgetPlan;
  if (env.DB && budgetPlan) {
    const cost = estimateCrawlRunCost({ queueLoaded, batch: batch.length,
      indexed: ok.length, queued, metaIndexed: metaIndexed.filter((r) => r.indexed).length,
      termsPerPage: budgetPlan.termsPerPage });
    const used = { day: budgetPlan.day,
      reads: budgetPlan.readsUsed + cost.reads,
      writes: budgetPlan.writesUsed + cost.writes };
    await saveCrawlBudget(env, used);
    budget = crawlBudgetPlan(Date.now(), used, perRun);
  }
  const after = await crawlStats(env).catch(() => ({}));
  return { ...stats, ...after, budget, crawled: results.length, indexed: ok.length,
    metaIndexed: metaIndexed.filter((r) => r.indexed).length, retried: retryItems.length, queued, concurrency,
    removed: removals.length, hostPauses: hostPause.size, hostPausedUrls: results.filter((r) => r.hostPaused).length };
}
let opportunisticCount = 0, opportunisticWindow = 0, lastSearchEnqueue = 0;
async function opportunisticIndex(env, data) {
  // Pages a user actually opened in the reader join the index (capped writes).
  const now = Date.now();
  if (now - opportunisticWindow > 3600000) { opportunisticWindow = now; opportunisticCount = 0; }
  if (opportunisticCount >= (env.DB ? 30 : 3) || !data?.url) return;
  if (env.DB) { // governor pause: reader indexing must not burn the reserve
    const plan = crawlBudgetPlan(Date.now(), await loadCrawlBudget(env), 25);
    if (plan.mode === "pause") return;
  }
  const text = (data.blocks || []).filter((b) => b.text).map((b) => b.text).join(" ").slice(0, 20000);
  if (text.length < 80) return;
  opportunisticCount++;
  await indexPage(env, { url: normalizeCrawlUrl(data.url) || data.url, title: data.title, description: data.description, text }).catch(() => {});
}

import { searchEntireWeb, applyOperators, fetchBingWeb, fetchBingImages, fetchBingVideos, fetchYouTubeVideos, fetchNews, fetchImages, relatedFor, pageId, termWeights, idxShard, isRelevant, domainOfQuery, entityOfQuery, relevantOnly, normalizeQuery, overviewSources, fanOutQueries, isSensitiveQuery, extractiveOverview, validCitations, overviewFollowups, reconcileCitedSources, curatedFoodResults, isRankingJunk, overviewPassage, overviewFacetMissing } from "./searchEntireWeb.js";
import { kbSearch } from "./kb.js";

export default {
  /* RESearchBot crawl run (Cron Trigger, see wrangler.jsonc). */
  async scheduled(event, env, ctx) { ctx.waitUntil(runCrawl(env).catch(() => {})); },
  /* Cache successful GET searches for 10 minutes (per data center). Logged-in or admin requests are never cached. */
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const cacheable =
      request.method === "GET" &&
      url.pathname === "/" &&
      url.searchParams.get("q") &&
      !request.headers.get("x-user-id") &&
      !request.headers.get("x-id-token") &&
      !request.headers.get("x-admin-token") &&
      !request.headers.get("authorization");
    if (!cacheable || !caches || !caches.default) return this.handle(request, env, ctx);
    const cache = caches.default;
    const key = new Request(url.toString(), { method: "GET" });
    const hit = await cache.match(key);
    if (hit) return hit;
    const res = await this.handle(request, env, ctx);
    if (res.status !== 200) return res;
    const body = await res.arrayBuffer();
    const headers = new Headers(res.headers);
    headers.set("Cache-Control", "public, max-age=600");
    const out = new Response(body, { status: 200, headers });
    const put = cache.put(key, out.clone());
    if (ctx && ctx.waitUntil) ctx.waitUntil(put); else await put;
    return out;
  },

  async handle(request, env, ctx) {
    // Handle CORS preflight
    if (request.method === "OPTIONS") {
      const origin = request.headers.get("Origin") || "";
      const list = allowedOrigins(env);
      const reqMethod = (request.headers.get("Access-Control-Request-Method") || "").toUpperCase();
      if (origin && list.length && ["POST", "PUT", "PATCH", "DELETE"].includes(reqMethod) && !list.includes(origin)) {
        return new Response(JSON.stringify({ error: "This origin is not allowed." }), { status: 403, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Vary": "Origin" } });
      }
      const corsOrigin = origin && (!list.length || list.includes(origin)) ? origin : "*";
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": corsOrigin,
          // Auth uses the x-id-token header, not cookies, so the app sends
          // credentials: "omit". Allow-Credentials is only sent with an exact
          // (non-*) origin; if a session cookie is ever added it must be
          // HttpOnly; Secure; SameSite=None; Path=/ for this cross-site setup.
          ...(corsOrigin !== "*" ? { "Access-Control-Allow-Credentials": "true" } : {}),
          "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization, x-api-key, x-user-id, x-id-token, x-admin-token",
          "Access-Control-Max-Age": "86400",
          "Vary": "Origin, Access-Control-Request-Headers, Access-Control-Request-Method",
        },
      });
    }

    const reqUrl = new URL(request.url);
    if (rateLimited(request, env)) {
      return new Response(JSON.stringify({ error: "Too many requests. Please wait a minute and try again." }), {
        status: 429, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Retry-After": "60" },
      });
    }
    const isSearchRoute = reqUrl.pathname === "/v1/search" || reqUrl.pathname === "/search" || reqUrl.pathname === "/api/search"
      || (request.method === "GET" && reqUrl.searchParams.get("type") === "web");
    const searchRetry = isSearchRoute ? searchRateLimited(request, env) : 0;
    if (searchRetry) {
      return new Response(JSON.stringify({ error: "Too many search requests. Try again shortly.", retryAfter: searchRetry }), {
        status: 429, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Retry-After": String(searchRetry) },
      });
    }
    if (originBlocked(request, reqUrl, env)) {
      return new Response(JSON.stringify({ error: "This origin is not allowed." }), {
        status: 403, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    }
    if (reqUrl.pathname === "/crawl/stats" && request.method === "GET") {
      return new Response(JSON.stringify(await crawlStats(env)),
        { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" } });
    }
    if (reqUrl.pathname === "/crawl/submit" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      const url = crawlableUrl(body.url || "");
      if (!url) return new Response(JSON.stringify({ error: "That URL cannot be crawled (public http/https page or document needed)." }),
        { status: 400, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
      const added = await enqueueUrls(env, [url], 0, "submit");
      return new Response(JSON.stringify({ ok: true, queued: added > 0, url }),
        { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    }

    if (reqUrl.pathname === "/robots" && request.method === "GET") {
      const stats = await crawlStats(env);
      const commands = await loadRobotCommands(env);
      return new Response(JSON.stringify({ ok:true, robots:ROBOT_LIST, stats, commands:commands.slice(0,20) }),
        { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" } });
    }
    if (reqUrl.pathname === "/robots/commands" && request.method === "GET") {
      return new Response(JSON.stringify({ ok:true, commands:(await loadRobotCommands(env)).slice(0,50) }),
        { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" } });
    }
    if (reqUrl.pathname === "/robots/command/cancel" && request.method === "POST") {
      /* javesdev5: JAVES "command N cancel" — pending list eken ain karanawa */
      const body = await request.json().catch(() => ({}));
      if (String(body.id||"").trim().length < 4) return new Response(JSON.stringify({ ok:false, error: "Command id eka hari na." }),
        { status: 400, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
      const cur = await loadRobotCommands(env);
      const out = cancelRobotCommand(cur, body.id);
      if (!out.removed) return new Response(JSON.stringify({ ok:false, error: "E command eka pending list eke na.", remaining: cur.length }),
        { status: 404, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
      await saveRobotCommands(env, out.list);
      return new Response(JSON.stringify({ ok:true, cancelled: out.removed, remaining: out.list.length }),
        { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    }
    if (reqUrl.pathname === "/robots/command" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      const clean = cleanRobotCommand(body.robot, body.command);
      if (!clean) return new Response(JSON.stringify({ error: "Robot ho command eka hari na. Password/token danna epa." }),
        { status: 400, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
      const item = { id: Date.now().toString(36)+Math.random().toString(36).slice(2,7), ...clean, status:"pending", at:new Date().toISOString(), via:"javes" };
      const m = clean.command.match(/https?:\/\/[^\s]+/i);
      if (m) { const u=crawlableUrl(m[0]); if(u){ const added=await enqueueUrls(env,[u],0,"submit"); item.status=added>0?"queued-crawl":"pending"; item.url=u; } }
      const list = await loadRobotCommands(env); list.unshift(item); await saveRobotCommands(env,list);
      return new Response(JSON.stringify({ ok:true, command:item }),
        { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    }
    if (reqUrl.pathname === "/site" && request.method === "GET") {
      return sitePage(reqUrl.searchParams.get("url") || reqUrl.searchParams.get("q") || "", reqUrl.origin);
    }
    if (reqUrl.pathname === "/read" || reqUrl.searchParams.get("type") === "read") {
      const data = await readPage(reqUrl.searchParams.get("url") || "", env);
      if (!data.error && ctx?.waitUntil) ctx.waitUntil(opportunisticIndex(env, data));
      return new Response(JSON.stringify(data), { status: data.error ? (data.status || 502) : 200, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=600" } });
    }
    if (reqUrl.searchParams.get("type") === "suggest") {
      const sq = (reqUrl.searchParams.get("q") || "").slice(0, 100);
      const suggestions = await suggestFor(sq);
      return new Response(JSON.stringify({ suggestions, trending: !sq.trim() }), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=60" } });
    }

    /* Username + password accounts (no Google needed). Tokens are sent in x-id-token. */
    if (reqUrl.pathname.startsWith("/auth/")) {
      return handleAuth(request, env, reqUrl);
    }

    /* Per-user data and uploads. Every call needs a verified Google login (x-id-token). */
    if (reqUrl.pathname === "/profile" || reqUrl.pathname === "/my/profile") {
      return handleProfile(request, env, reqUrl);
    }
    if (reqUrl.pathname.startsWith("/my/")) {
      return handleMy(request, env, reqUrl);
    }

    /* BANK manual payout (login required, admin list athin gewanna) */
    if (reqUrl.pathname.startsWith("/bank/")) {
      return handleBank(request, env, reqUrl);
    }

    /* Follow creators (login required) */
    if (reqUrl.pathname === "/follow" || reqUrl.pathname === "/follows" || reqUrl.pathname === "/followers") {
      return handleFollow(request, env, reqUrl);
    }

    /* Messages (login required) */
    if (reqUrl.pathname === "/messages" || reqUrl.pathname === "/inbox") {
      return handleMessages(request, env, reqUrl);
    }

    /* Shorts comments (shared) */
    if (reqUrl.pathname.startsWith("/shorts/comments")) {
      return handleShortsComments(request, env, reqUrl);
    }

    /* Shared shorts: anyone can submit, auto-approved when SHORTS_AUTO_APPROVE=1 */
    if (reqUrl.pathname.startsWith("/shorts")) {
      return handleShorts(request, env, reqUrl);
    }

    /* Posts + moderation routes (need the POSTS_KV binding) */
    if (reqUrl.pathname.startsWith("/posts") || reqUrl.pathname.startsWith("/report") || reqUrl.pathname.startsWith("/admin") || reqUrl.pathname.startsWith("/me/") || reqUrl.pathname.startsWith("/subscribe/") || reqUrl.pathname === "/payment-info") {
      return handlePosts(request, env);
    }

    /* Public API: GET /v1/search?q=...  (header: x-api-key) */
    if (reqUrl.pathname === "/v1/search") {
      return apiSearch(request, env, reqUrl, ctx);
    }

    if (request.method !== "POST" && request.method !== "GET") {
      return new Response(JSON.stringify({ error: "Only GET or POST requests accepted" }), {
        status: 405,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    }

    try {
      let query = "";
      let aiContext = "";
      let targetLang = "auto";
      let type = "ai";
      let country = "all";
      let safe = "moderate";

      if (request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        query = body.query || "";
        aiContext = String(body.context || "").slice(0, 900);
        targetLang = body.targetLang || "auto";
        type = body.type || "ai";
      } else {
        const url = new URL(request.url);
        query = new URL(request.url).searchParams.get("q") || "";
        targetLang = new URL(request.url).searchParams.get("lang") || "auto";
        type = new URL(request.url).searchParams.get("type") || "ai";
        const rawC = (new URL(request.url).searchParams.get("country") || "all").toLowerCase();
        country = /^[a-z]{2}$/.test(rawC) ? rawC : "all";
        const rawS = (new URL(request.url).searchParams.get("safe") || "moderate").toLowerCase();
        safe = ["off", "moderate", "strict"].includes(rawS) ? rawS : "moderate";
      }

      if ((!query || typeof query !== "string") && !["safety", "weather", "tiktok"].includes(type)) {
        return new Response(JSON.stringify({ error: "Query is required" }), {
          status: 400,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        });
      }

      // Handler for Video Search
      if (type === "video" || type === "videos") {
        let videos = [];
        if (env.YOUTUBE_API_KEY) {
          try {
            const ytUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&maxResults=15&key=${env.YOUTUBE_API_KEY}`;
            const ytRes = await fetchT(ytUrl);
            if (ytRes.ok) {
              const ytData = await ytRes.json();
              videos = (ytData.items || []).map((i) => ({
                id: i.id?.videoId || i.id,
                title: i.snippet?.title,
                url: `https://www.youtube.com/watch?v=${i.id?.videoId || i.id}`,
                snippet: i.snippet?.description,
                channel: i.snippet?.channelTitle,
                date: i.snippet?.publishedAt,
                duration: "3:45",
                thumb: i.snippet?.thumbnails?.medium?.url || `https://i.ytimg.com/vi/${i.id?.videoId}/hqdefault.jpg`,
              }));
            }
          } catch (e) {
            console.error("YouTube API error:", e);
          }
        }
        videos = relevantOnly(videos, query);
        if (!videos.length) videos = await fetchYouTubeVideos(query);
        return new Response(JSON.stringify({ videos }), {
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        });
      }

      // Handler for plain web results (fast, no AI call): ?type=web&q=...
      if (type === "images") {
        let results = [];
        if (env.BRAVE_API_KEY) {
          try {
            const br = await fetchT(
              `https://api.search.brave.com/res/v1/images/search?q=${encodeURIComponent(query)}&count=12&safesearch=${safe === "off" ? "off" : "strict"}`,
              { headers: { "Accept": "application/json", "X-Subscription-Token": env.BRAVE_API_KEY } }
            );
            if (br.ok) {
              const bd = await br.json();
              results = (bd.results || []).map((r) => ({
                title: (r.title || "").replace(/<[^>]*>/g, ""),
                url: r.url || r.source || "",
                thumb: r.thumbnail?.src || r.properties?.url || "",
                w: r.properties?.width || 0,
                h: r.properties?.height || 0,
              })).filter((x) => x.thumb && x.url);
            }
          } catch (e) {
            console.error("Brave images error:", e);
          }
        }
                if (!results.length) results = await fetchImages(query);
        if (!results.length) results = relevantOnly(await commonsImages(query), query);
        return new Response(JSON.stringify({ results }), {
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" },
        });
      }

      if (type === "news") {
        let results = [];
        if (env.BRAVE_API_KEY) {
          try {
            const br = await fetchT(
              `https://api.search.brave.com/res/v1/news/search?q=${encodeURIComponent(query)}&count=15&safesearch=${safe === "off" ? "off" : "strict"}`,
              { headers: { "Accept": "application/json", "X-Subscription-Token": env.BRAVE_API_KEY } }
            );
            if (br.ok) {
              const bd = await br.json();
              results = (bd.results || []).map((r) => ({
                title: (r.title || "").replace(/<[^>]*>/g, ""),
                url: r.url || "",
                snippet: (r.description || "").replace(/<[^>]*>/g, ""),
                source: r.meta_url?.hostname || "",
                age: r.age || "",
                thumb: r.thumbnail?.src || "",
              })).filter((x) => x.url);
            }
          } catch (e) {
            console.error("Brave news error:", e);
          }
        }
                if (!results.length) results = await fetchNews(query);
        return new Response(JSON.stringify({ results }), {
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" },
        });
      }

      if (type === "weather") {
        const lat = parseFloat(new URL(request.url).searchParams.get("lat")), lon = parseFloat(new URL(request.url).searchParams.get("lon"));
        const data = (Number.isFinite(lat) && Number.isFinite(lon)) ? await weatherFor(lat, lon) : null;
        return new Response(JSON.stringify({ weather: data }), {
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=900" },
        });
      }
      if (type === "places") {
        const results = await placesSearch(query);
        return new Response(JSON.stringify({ results }), {
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=3600" },
        });
      }
      if (type === "shorts") {
        const results = await youtubeShorts(query, env);
        return new Response(JSON.stringify({ results }), {
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" },
        });
      }
      if (type === "tiktok") {
        const item = await tiktokOembed(new URL(request.url).searchParams.get("url") || "");
        return new Response(JSON.stringify({ item }), {
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=3600" },
        });
      }
      if (type === "safety") {
        const urls = (new URL(request.url).searchParams.get("urls") || "").split(",").map((s) => s.trim()).filter((s) => /^https?:\/\//.test(s)).slice(0, 10);
        const flagged = await safeBrowsing(urls, env);
        return new Response(JSON.stringify({ flagged }), {
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=900" },
        });
      }
      if (type === "papers" || type === "qa") {
        const results = type === "papers" ? await allPapers(query) : await stackQa(query);
        return new Response(JSON.stringify({ results }), {
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=600" },
        });
      }

      if (type === "web") {
        const page = Math.min(10, Math.max(1, parseInt(new URL(request.url).searchParams.get("page") || "1", 10) || 1));
        const exact = new URL(request.url).searchParams.get("exact") === "1";
        const web = await searchEntireWeb(query, env, ctx, page, { exact });
        const effQuery = web.correction?.corrected || query;
        let results = web.results.map((r) => ({ title: r.title, url: r.url, snippet: r.snippet, source: r.source, date: r.date || "", thumb: r.thumb || undefined, sitelinks: r.sitelinks || undefined }));
        if (page === 1 && results.length < 5 && !entityOfQuery(effQuery)) {
          // Extra free sources must pass the same strict relevance gate —
          // unfiltered, this is where Microsoft/Crossref junk leaked in.
          const extra = applyOperators((await freeWeb(effQuery, env)).filter((r) => isRelevant(r, effQuery) && !isRankingJunk(r, effQuery)), effQuery); /* ranking9b */ // operators filter extras too (site: leak)
          const seen = new Set(results.map((r) => r.url.replace(/\/$/, "")));
          results = [...results, ...extra.filter((r) => !seen.has((r.url || "").replace(/\/$/, "")))];
        }
        if (page === 1 && ctx?.waitUntil && Date.now() - lastSearchEnqueue > 300000) {
          lastSearchEnqueue = Date.now();
          ctx.waitUntil(enqueueUrls(env, results.slice(0, 10).map((r) => r.url), 1, "search").catch(() => {}));
        }
        return new Response(JSON.stringify({ results, page, hasMore: !!web.hasMore, summary: web.summary || null, entity: web.entity || null, correction: web.correction || null, related: web.related || relatedFor(effQuery) }), {
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" },
        });
      }

      // AI Overview, Google-style: start from RESearch's own ranked
      // results, fan out to related searches when coverage is thin,
      // write only from those pages, cite [n] per claim, and show
      // diverse source cards. No Brave/Gemini key is required: with no
      // model the overview is extractive (sourced bullets), never
      // invented. Sensitive topics need at least 2 sources.
      const searchQ = aiContext ? `${aiContext.split("\n")[0].replace(/^Previous question:\s*/i, "")} ${query}`.slice(0, 300) : query;
      let web = await searchEntireWeb(searchQ, env, ctx, 1).catch(() => ({ results: [] }));
      let pool = [...(web.results || [])];
      if (web.summary?.url && web.summary?.text)
        pool.unshift({ title: web.summary.title, url: web.summary.url, snippet: web.summary.text, source: web.summary.source });
      pool = [...pool, ...curatedFoodResults(searchQ)]; // kiribath etc: recipe sources when pool is thin
      let sources = overviewSources(pool, 6, searchQ);
      if (sources.length < 4) {
        const fan = fanOutQueries(searchQ);
        if (fan.length) {
          const extra = await Promise.all(fan.map((fq) =>
            searchEntireWeb(fq, env, ctx, 1).then((d) => d.results || []).catch(() => [])));
          pool = [...pool, ...extra.flat()];
          sources = overviewSources(pool, 6, searchQ);
        }
      }
      // Passage grounding: snippet heads truncate before the actual
      // warning-sign list / recipe method / process sentences. When
      // the asked facet is missing from snippets (or coverage is
      // thin), read the top source pages (SSRF-guarded reader) and
      // ground on the passage that answers it, like Google does.
      const facetMissing = overviewFacetMissing(sources, query);
      if (sources.length && (facetMissing || sources.length < 3)) {
        await Promise.all(sources.slice(0, facetMissing ? 3 : 2).map(async (src) => {
          try {
            const page = await fetchReadable(new URL(src.url),
              "Mozilla/5.0 (compatible; RESearchReader/1.0; +https://rawanasearch.github.io/RESearch/)");
            const text = (page.blocks || []).map((b) => b.text || "").join(" ");
            const passage = overviewPassage(text, query);
            if (passage && !src.snippet.includes(passage.slice(0, 60)))
              src.snippet = `${passage} ${src.snippet}`.slice(0, 900);
          } catch {}
        }));
      }
      const kbHits = kbSearch(query, 3);
      const sensitive = isSensitiveQuery(query);
      const followups = overviewFollowups(query); // AI Mode questions, not related searches
      const disclaimer = sensitive
        ? "Health/money/legal topic ekak — sources check karala, professional advice ganna. AI overview eka weradi wenna puluwan."
        : "AI overview — sources check karanna, weradi thiyenna puluwan.";
      const reply = (answer, mode) => {
        // Show only sources the answer actually cites, renumbered [n].
        const rec = reconcileCitedSources(answer, sources);
        return new Response(JSON.stringify({
          answer: rec.answer, results: rec.sources, sources: rec.sources, followups, disclaimer,
          grounded: rec.sources.length > 0, mode,
        }), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
      };

      if (!sources.length && !kbHits.length)
        return reply(targetLang === "si"
          ? "Me gana wishwasa karanna puluwan sources hambune na. Wena wachana walin search karala balanna."
          : "No reliable sources found for this yet. Try different search words.", "none");
      if (sensitive && sources.length < 2 && !kbHits.length)
        return reply(extractiveOverview(sources, 4, query) ||
          "Sources madi nisa AI overview ekak denne na. Pahatha source eka balanna.", "extractive");

      const webContext = [
        ...(kbHits.length ? ["Local knowledge (RESearch data):\n" + kbHits.map((d, i) => `[K${i + 1}] ${d.title}\n${d.text}`).join("\n\n")] : []),
        ...sources.map((x) => `[${x.n}] ${x.title} (${x.host})\n${x.snippet}\nLink: ${x.url}`),
      ].join("\n\n");
      let answer = "";
      const langPrompt = targetLang === "si"
        ? "Respond in fluent, clear, natural Sinhala (සිංහල)."
        : targetLang === "ta" ? "Respond in fluent Tamil."
        : targetLang === "en" ? "Respond in English."
        : "Respond in the same language as the user query.";
      const systemPrompt = `You are RESearch AI Overview. Answer ONLY from the numbered sources below. Every bullet or claim must end with its source citation like [1]. Never invent numbers, dates, prices or names that are not in the sources. If sources disagree, say so. If the sources do not answer the question, say that plainly. Keep it short: a 1-2 sentence lead, then up to 4 bullets. ${langPrompt}`;
      const userPrompt = `${aiContext ? aiContext + "\n\n" : ""}Sources:\n${webContext}\n\nQuestion: ${query}`;
      if (env.GEMINI_API_KEY) {
        try {
          const model = env.GEMINI_MODEL || "gemini-2.0-flash";
          const gRes = await fetchT(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
            body: JSON.stringify({ contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
              generationConfig: { temperature: 0.3, maxOutputTokens: 700 } }),
          });
          if (gRes.ok) {
            const gData = await gRes.json();
            answer = gData.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
          }
        } catch (e) {}
      } else if (env.AI) {
        try {
          const aiRes = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
            messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
          });
          answer = aiRes?.response?.trim() || "";
        } catch (e) {}
      }
      // Grounding check (Google's corroboration step): an answer with no
      // valid citation into the shown sources is not shown as AI text.
      if (answer && sources.length && !validCitations(answer, sources.length).length) answer = "";
      if (answer) return reply(answer, "ai");
      const extractive = extractiveOverview(sources, 4, query);
      if (extractive) return reply(extractive, "extractive");
      if (kbHits.length) return reply(kbHits.map((d) => `• ${d.text}`).join("\n"), "extractive");
      return reply("Top web search results found below:", "none");
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    }
  },
};
