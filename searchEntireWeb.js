// searchEntireWeb.js - cached, coalesced and circuit-broken web search for the RESearch worker.
// Layers: edge cache (caches.default) -> KV (env.SEARCH_CACHE || env.RS_KV) -> upstream.
// Brave first (country=lk), then SearXNG mirrors. Per-isolate state is best effort, not global.

const BRAVE_TIMEOUT_MS = 4000;
const SEARX_TIMEOUT_MS = 4000;
const GOOD_TTL_S = 3600;        // edge + KV lifetime for non-empty results
const STALE_AFTER_S = 2700;     // after 45 min: serve stale, refresh in the background
const NEG_TTL_S = 15;           // edge-cache transient failures only (KV needs TTL >= 60s)
const BRAVE_BREAKER_MS = 30000; // after a Brave 429, skip Brave for this isolate

const inflight = new Map();     // normalized query -> Promise (singleflight, per isolate)
const breaker = { braveOpenUntil: 0 };

export function normalizeQuery(raw) {
  return String(raw || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s\-:".]/gu, " ")  // keeps Sinhala/Tamil + operators site: "phrase"
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

function normalizeUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  try {
    const u = new URL(rawUrl.trim());
    if (!["http:", "https:"].includes(u.protocol)) return null;
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
}

/* ---- Bing HTML (keyless full-web index; Brave/SearXNG still used when configured) ---- */
const BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
export function decodeEntities(t) {
  return String(t || "")
    .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
}
export function stripTags(t) { return decodeEntities(String(t || "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim(); }
export function decodeBingUrl(href) {
  const h = decodeEntities(href || "");
  try {
    const u = new URL(h, "https://www.bing.com");
    const enc = u.searchParams.get("u");
    if (enc && enc.startsWith("a1")) {
      const b64 = enc.slice(2).replace(/-/g, "+").replace(/_/g, "/");
      const bin = atob(b64 + "=".repeat((4 - b64.length % 4) % 4));
      const real = decodeURIComponent(escape(bin));
      if (/^https?:\/\//i.test(real)) return real;
    }
    return u.toString();
  } catch { return h; }
}
export function parseBingHtml(html) {
  const out = [];
  const blocks = String(html || "").split(/<li class="b_algo"/).slice(1);
  for (const b of blocks) {
    const m = b.match(/<h2[^>]*>\s*<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    if (!m) continue;
    const url = decodeBingUrl(m[1]);
    if (!/^https?:\/\//i.test(url) || /bing\.com\/(search|ck)/i.test(url)) continue;
    const cap = b.match(/<div class="b_caption"[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/) || b.match(/<p class="b_lineclamp[^"]*"[^>]*>([\s\S]*?)<\/p>/);
    const date = (b.match(/<span class="news_dt">([^<]+)<\/span>/) || [])[1] || "";
    out.push({ title: stripTags(m[2]), url, snippet: cap ? stripTags(cap[1]) : "", source: "bing", date: stripTags(date) });
  }
  return out;
}
export function parseBingImages(html) {
  const out = [], seen = new Set();
  for (const m of String(html || "").matchAll(/&quot;purl&quot;:&quot;((?:(?!&quot;)[\s\S])+?)&quot;,&quot;murl&quot;:&quot;((?:(?!&quot;)[\s\S])+?)&quot;,&quot;turl&quot;:&quot;((?:(?!&quot;)[\s\S])+?)&quot;[\s\S]{0,300}?&quot;t&quot;:&quot;((?:(?!&quot;)[\s\S])*?)&quot;/g)) {
    const url = decodeEntities(m[1]), thumb = decodeEntities(m[3]);
    if (!thumb || seen.has(url)) continue; seen.add(url);
    out.push({ title: decodeEntities(m[4]), url, thumb, source: "bing" });
    if (out.length >= 30) break;
  }
  return out;
}
export function parseBingVideos(html) {
  const out = [], seen = new Set();
  for (const m of String(html || "").matchAll(/aria-label="([^"]+?)(?: · Duration:[^"]*)?"[^>]*class="mc_vtvc_link"[\s\S]{0,600}?ourl="([^"]+)"[\s\S]{0,400}?data-src-hq="([^"]+)"/g)) {
    const url = decodeEntities(m[2]);
    if (!/^https?:/i.test(url) || seen.has(url)) continue; seen.add(url);
    out.push({ title: decodeEntities(m[1]), url, thumb: decodeEntities(m[3]), source: "bing" });
    if (out.length >= 20) break;
  }
  return out;
}
async function fetchBing(path, query, page) {
  const u = new URL(`https://www.bing.com${path}`);
  u.searchParams.set("q", query); if (path === "/search") u.searchParams.set("mkt", "en-LK"); // mkt breaks images/videos layouts
  u.searchParams.set("setlang", "en"); u.searchParams.set("count", "20");
  if (page > 1) u.searchParams.set("first", String((page - 1) * 10 + 1));
  const res = await fetch(u.toString(), { headers: { "User-Agent": BROWSER_UA, "Accept-Language": path === "/search" ? "en-LK,en;q=0.9,si;q=0.8" : "en-US,en;q=0.9" }, signal: timeoutSignal(6000) });
  if (!res.ok) throw new Error(`bing HTTP ${res.status}`);
  return res.text();
}
export async function fetchBingWeb(query, page = 1) {
  try { return { items: parseBingHtml(await fetchBing("/search", query, page)), error: null }; }
  catch (e) { return { items: [], error: `bing ${e?.message || e}` }; }
}
/* One RESearch "page" = 4 Bing pages fetched in parallel (~40 results), Google-style.
   page 1 -> Bing first=1,11,21,31; page 2 -> 41,51,61,71; ... */
export const BING_PAGES_PER_BATCH = 4;
export async function fetchBingWebBatch(query, page = 1) {
  const start = (page - 1) * BING_PAGES_PER_BATCH + 1;
  const pages = await Promise.all(Array.from({ length: BING_PAGES_PER_BATCH }, (_, i) => fetchBingWeb(query, start + i)));
  const items = pages.flatMap((p) => p.items);
  const error = items.length ? null : (pages.find((p) => p.error)?.error || null);
  return { items, error };
}
function relevantOnly(items, query) {
  const terms = normalizeQuery(query).split(" ").filter((t) => t.length > 2);
  if (!terms.length) return items;
  const rel = items.filter((x) => terms.some((t) => (x.title || "").toLowerCase().includes(t)));
  return rel.length >= 4 ? rel : [];
}
async function fetchBingMedia(path, parse, query) {
  const pages = await Promise.allSettled([1, 3].map(async (p) => parse(await fetchBing(path, query, p))));
  const seen = new Set(), out = [];
  for (const p of pages) if (p.status === "fulfilled") for (const x of p.value) {
    const k = x.url || x.thumb; if (!k || seen.has(k)) continue; seen.add(k); out.push(x);
  }
  return relevantOnly(out, query);
}
export async function fetchBingImages(query) {
  try { return await fetchBingMedia("/images/search", parseBingImages, query); } catch { return []; }
}
export async function fetchBingVideos(query) {
  try { return await fetchBingMedia("/videos/search", parseBingVideos, query); } catch { return []; }
}
/* Relevance ranking: term coverage in title/snippet, LK/official boost, multi-source consensus. */
export function rankResults(items, query) {
  const terms = [...new Set(normalizeQuery(query).split(" ").filter((t) => t.length > 1))];
  const counts = new Map();
  for (const it of items) { const k = normalizeUrl(it.url); if (k) counts.set(k, (counts.get(k) || 0) + 1); }
  const scored = items.map((it, i) => {
    const title = (it.title || "").toLowerCase(), snip = (it.snippet || "").toLowerCase();
    let score = Math.max(0, 30 - i); // upstream order still matters most
    for (const t of terms) { if (title.includes(t)) score += 12; if (snip.includes(t)) score += 4; }
    if (terms.length && terms.every((t) => title.includes(t))) score += 15;
    try {
      const h = new URL(it.url).hostname;
      if (/\.lk$/i.test(h)) score += 16; // Sri Lankan sites first
      if (/\.(gov|ac)\.lk$/i.test(h)) score += 10;
      if (/(^|\.)(rwphysics\.com|mytutor\.lk|edumix\.lk|vertexaca\.lk)$/i.test(h))
        score += /physics|chemistry|maths|biology|english|tuition|teacher|class|past|guruwaru|a\/l|o\/l/i.test(query) ? 18 : 6;
      if (/wikipedia\.org$/i.test(h)) score += 3;
    } catch {}
    score += ((counts.get(normalizeUrl(it.url)) || 1) - 1) * 10;
    if (it.source === "research-index") score += 12; // RESearch's own crawled index
    return { it, i, score };
  });
  return scored.sort((a, b) => b.score - a.score || a.i - b.i).map((x) => x.it);
}
function dedupeAndRank(items, query = "") {
  const seen = new Set();
  const clean = [];
  for (const item of items) {
    const cleanUrl = normalizeUrl(item?.url);
    if (!cleanUrl || seen.has(cleanUrl)) continue;
    seen.add(cleanUrl);
    clean.push({
      title: (item.title || cleanUrl).trim(),
      url: cleanUrl,
      snippet: (item.snippet || "").trim(),
      source: item.source || "web",
      date: item.date || "",
    });
  }
  return rankResults(clean, query).map((item, idx) => ({ ...item, rank: idx + 1 }));
}

function timeoutSignal(ms) {
  return AbortSignal.timeout(ms);
}

async function fetchBrave(query, env) {
  if (!env.BRAVE_API_KEY) return { items: [], error: "brave missing api key", transient: false };
  if (Date.now() < breaker.braveOpenUntil) return { items: [], error: "brave circuit open", transient: true };

  const endpoint = new URL("https://api.search.brave.com/res/v1/web/search");
  endpoint.searchParams.set("q", query);
  endpoint.searchParams.set("country", "lk");
  endpoint.searchParams.set("count", "10");

  try {
    const res = await fetch(endpoint.toString(), {
      headers: { Accept: "application/json", "X-Subscription-Token": env.BRAVE_API_KEY },
      signal: timeoutSignal(BRAVE_TIMEOUT_MS),
    });
    if (res.status === 429) {
      breaker.braveOpenUntil = Date.now() + BRAVE_BREAKER_MS; // stop wasting 4s per request
      return { items: [], error: "brave HTTP 429", transient: true };
    }
    if (!res.ok) return { items: [], error: `brave HTTP ${res.status}`, transient: res.status >= 500 };
    const data = await res.json();
    const items = (data?.web?.results || []).map((r) => ({
      title: r.title, url: r.url, snippet: r.description, source: "brave",
    }));
    return { items, error: null, transient: false };
  } catch (err) {
    return { items: [], error: `brave ${err?.name || "Error"}`, transient: true };
  }
}

function searxBases(env) {
  const list = (env.SEARXNG_URLS || env.SEARXNG_URL || "")
    .split(",").map((s) => s.trim().replace(/\/+$/, "")).filter(Boolean);
  return list;
}

async function fetchSearxng(query, env) {
  const bases = searxBases(env);
  if (!bases.length) return { items: [], error: "searxng missing url", transient: false };
  const errors = [];
  for (const base of bases) {
    const endpoint = new URL(`${base}/search`);
    endpoint.searchParams.set("q", query);
    endpoint.searchParams.set("format", "json");
    try {
      const res = await fetch(endpoint.toString(), {
        headers: { Accept: "application/json" },
        signal: timeoutSignal(SEARX_TIMEOUT_MS),
      });
      if (!res.ok) { errors.push(`searxng HTTP ${res.status}`); continue; }
      const data = await res.json();
      const items = (data?.results || []).map((r) => ({
        title: r.title, url: r.url, snippet: r.content, source: "searxng",
      }));
      return { items, error: null, transient: false };
    } catch (err) {
      errors.push(`searxng ${err?.name || "Error"}`);
    }
  }
  return { items: [], error: errors.join(" | "), transient: true };
}


/* ---- RESearch's own crawled index (RESearchBot -> POSTS_KV page:/idx: keys) ---- */
const STOP = new Set("the and for with that this from are was were has have had not but you your our their they them then than its it is in on of to a an at by or as be si lk www com http https html php aspx index page home welcome site web online sri lanka".split(" "));
export function idxShard(term) { // KV postings shard (16 keys, flushed once per crawl run)
  let h = 0x811c9dc5; const str = String(term || "");
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h % 16;
}
export function pageId(url) { // FNV-1a, stable across worker + tests
  let h = 0x811c9dc5; const str = String(url || "");
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36) + str.length.toString(36);
}
export function tokenize(text) {
  return String(text || "").normalize("NFKC").toLowerCase().split(/[^\p{L}\p{N}\p{M}]+/u)
    .filter((t) => t.length > 2 && t.length < 40 && !STOP.has(t) && !/^\d+$/.test(t));
}
/* Weighted top terms for a page: title x5, description x3, body x1 (capped per term). */
export function termWeights(title, description, text, limit = 20) {
  const w = new Map();
  const add = (txt, mult, cap) => { const c = new Map();
    for (const t of tokenize(txt)) c.set(t, Math.min(cap, (c.get(t) || 0) + 1));
    for (const [t, n] of c) w.set(t, (w.get(t) || 0) + n * mult); };
  add(title, 5, 3); add(description, 3, 3); add(text, 1, 5);
  return [...w.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
}
async function fetchOwnIndex(query, env) {
  try {
    const siteM = query.match(/site:([a-z0-9.-]+)/i);
    const terms = [...new Set(tokenize(query.replace(/site:[a-z0-9.-]+/gi, " ").replace(/"/g, " ")))].slice(0, 5);
    if (!terms.length) return { items: [] };
    if (env.DB) { // D1 index (RESearchBot scale-up); tables may not exist before first crawl
      const { results } = await env.DB.prepare(
        `SELECT p.title, p.url, p.desc, p.snippet, p.host, p.at, SUM(po.score) AS s
         FROM postings po JOIN pages p ON p.id = po.page_id
         WHERE po.term IN (${terms.map(() => "?").join(",")})
         GROUP BY p.id ORDER BY s DESC LIMIT 30`).bind(...terms).all();
      return { items: (results || [])
        .sort((a, b) => ((b.s || 0) + (/\.lk$/i.test(b.host || "") ? 15 : 0)) - ((a.s || 0) + (/\.lk$/i.test(a.host || "") ? 15 : 0)))
        .slice(0, 20)
        .filter((pg) => !siteM || pg.host.endsWith(siteM[1].toLowerCase()))
        .map((pg) => ({ title: pg.title, url: pg.url, snippet: pg.desc || pg.snippet || "",
          source: "research-index", date: pg.at ? new Date(pg.at).toISOString() : "" })) };
    }
    const kv = env.POSTS_KV || null;
    if (!kv) return { items: [] };
    const scores = new Map();
    const add = (postings) => { for (const post of postings || []) scores.set(post.id, (scores.get(post.id) || 0) + (post.s || 1)); };
    await Promise.all(terms.map(async (t) => {
      const [shardRaw, legacyRaw] = await Promise.all([
        kv.get("idxs:" + idxShard(t)).catch(() => null),
        kv.get("idx:" + t).catch(() => null), // pre-shard index
      ]);
      if (shardRaw) add(JSON.parse(shardRaw)[t]);
      if (legacyRaw) add(JSON.parse(legacyRaw));
    }));
    const top = [...scores.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20);
    const items = [];
    for (const [id] of top) {
      const raw = await kv.get("page:" + id).catch(() => null);
      if (!raw) continue;
      const pg = JSON.parse(raw);
      if (siteM && !pg.host.endsWith(siteM[1].toLowerCase())) continue;
      items.push({ title: pg.title, url: pg.url, snippet: pg.desc || pg.snippet || "", source: "research-index", date: pg.at || "" });
    }
    return { items };
  } catch { return { items: [] }; }
}

// Sri Lanka site index (search_bot.py serve). Optional: set SEARCH_INDEX_URL. Failures are ignored.
async function fetchLocalIndex(query, env) {
  const base = (env.SEARCH_INDEX_URL || "").replace(/\/+$/, "");
  if (!base) return { items: [] };
  try {
    const endpoint = new URL(`${base}/search`);
    endpoint.searchParams.set("q", query);
    endpoint.searchParams.set("limit", "10");
    const res = await fetch(endpoint.toString(), { headers: { Accept: "application/json" }, signal: timeoutSignal(2000) });
    if (!res.ok) return { items: [] };
    const data = await res.json();
    const items = (data?.results || []).map((r) => ({
      title: r.title, url: r.url, snippet: r.snippet, source: "lk-index",
    }));
    return { items };
  } catch {
    return { items: [] };
  }
}

async function runUpstream(query, env, page = 1) {
  const errors = [];
  let transient = true;
  // Local index, Brave (if key) and Bing full-web run in parallel.
  const [own, local, brave, bing] = await Promise.all([page > 1 ? { items: [] } : fetchOwnIndex(query, env), fetchLocalIndex(query, env), fetchBrave(query, env), fetchBingWebBatch(query, page)]);
  if (brave.error) errors.push(brave.error);
  if (bing.error) errors.push(bing.error);
  transient = transient && brave.transient;
  let items = [...own.items, ...local.items, ...brave.items, ...bing.items];
  if (items.length === 0) {
    const sx = await fetchSearxng(query, env);
    if (sx.error) errors.push(sx.error);
    transient = transient && sx.transient;
    items = sx.items;
  }
  const results = dedupeAndRank(items, query);
  return { results, errors, transient: results.length === 0 && transient };
}

function edgeKeyFor(query) {
  return new Request(`https://search.internal/v1/${encodeURIComponent(query)}`);
}

async function edgeGet(query) {
  const edge = globalThis.caches?.default;
  if (!edge) return null;
  try {
    const hit = await edge.match(edgeKeyFor(query));
    return hit ? await hit.json() : null;   // { payload, storedAt }
  } catch { return null; }
}

async function edgePut(query, entry, maxAgeS, ctx) {
  const edge = globalThis.caches?.default;
  if (!edge) return;
  const resp = new Response(JSON.stringify(entry), {
    headers: { "Content-Type": "application/json", "Cache-Control": `max-age=${maxAgeS}` },
  });
  const job = edge.put(edgeKeyFor(query), resp).catch(() => {});
  if (ctx?.waitUntil) ctx.waitUntil(job); else await job;
}

function kvKey(query) {
  return `web_search:v3:lk:${query}`;
}

async function fetchFresh(query, env, ctx, page = 1) {
  const up = await runUpstream(query.replace(/\u0001p\d+$/, ""), env, page);
  const payload = {
    query, page, hasMore: up.results.length >= 20,
    results: up.results,
    cached: false,
    error: up.results.length === 0 ? (up.errors.join(" | ") || "no results") : null,
  };
  const entry = { payload, storedAt: Date.now() };

  if (up.results.length > 0) {
    // Edge is the main store. KV (one write per key per hour, costly on the free tier) is used only
    // for queries that repeat within this isolate, so one-off queries do not burn KV writes.
    const cache = env.SEARCH_CACHE || env.RS_KV || null;
    if (cache && isTrending(query)) {
      const kvJob = cache.put(kvKey(query), JSON.stringify(entry), { expirationTtl: GOOD_TTL_S }).catch(() => {});
      if (ctx?.waitUntil) ctx.waitUntil(kvJob); else await kvJob;
    }
    await edgePut(query, entry, GOOD_TTL_S, ctx);
  } else if (up.transient) {
    // Short negative cache: an upstream outage does not turn into a retry storm.
    await edgePut(query, entry, NEG_TTL_S, ctx);
  }
  return payload;
}

// Per-isolate hit counter (bounded). A query that is asked again becomes "trending".
const seenCount = new Map();
function isTrending(query) {
  const n = (seenCount.get(query) || 0) + 1;
  if (seenCount.size > 5000 && !seenCount.has(query)) seenCount.clear();
  seenCount.set(query, n);
  return n >= 2;
}

function startFresh(query, env, ctx, page = 1) {
  const job = fetchFresh(query, env, ctx, page).finally(() => inflight.delete(query));
  inflight.set(query, job);
  return job;
}

export async function searchEntireWeb(rawQuery, env = {}, ctx = null, page = 1) {
  page = Math.min(10, Math.max(1, parseInt(page, 10) || 1));
  const query = normalizeQuery(rawQuery) + (page > 1 ? `\u0001p${page}` : "");
  if (!query) return { query: "", results: [], cached: false, error: "empty query" };

  // 1) Edge cache: no KV read cost, nearest data center.
  const edgeHit = await edgeGet(query);
  if (edgeHit?.payload) {
    const ageS = (Date.now() - edgeHit.storedAt) / 1000;
    if (ageS > STALE_AFTER_S && edgeHit.payload.results.length > 0 && !inflight.has(query)) {
      // Stale-while-revalidate: answer now, refresh in the background.
      const refresh = startFresh(query, env, ctx, page);
      if (ctx?.waitUntil) ctx.waitUntil(refresh);
      return { ...edgeHit.payload, cached: true, cacheTier: "edge", stale: true };
    }
    return { ...edgeHit.payload, cached: true, cacheTier: "edge" };
  }

  // 2) KV (SEARCH_CACHE or RS_KV).
  const cache = env.SEARCH_CACHE || env.RS_KV || null;
  if (cache) {
    try {
      const raw = await cache.get(kvKey(query));
      if (raw) {
        const entry = JSON.parse(raw);
        if (entry?.payload) {
          await edgePut(query, entry, GOOD_TTL_S, ctx); // warm the edge for the next visitor
          return { ...entry.payload, cached: true, cacheTier: "kv" };
        }
      }
    } catch { /* unreadable KV entry: fall through to upstream */ }
  }

  // 3) Upstream, coalesced: one request per query per isolate.
  if (inflight.has(query)) {
    const shared = await inflight.get(query);
    return { ...shared, cached: false, coalesced: true };
  }
  return startFresh(query, env, ctx, page);
}
