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
  // Preserve the uppercase OR / | operator through lowercasing: searchCached
  // normalizes before runUpstream, so "kiribath OR pol sambol" arrived as
  // lowercase "or" and the OR groups never fired live (literal-OR titles).
  return String(raw || "")
    .normalize("NFKC")
    .replace(/\s+(?:OR|\|)\s+/g, " \u0002 ")
    .replace(/\bAROUND\((\d{1,2})\)/g, " zxaround$1zx ")
    .toLowerCase()
    .replace(/\u0002/g, "OR")
    .replace(/zxaround(\d{1,2})zx/g, "AROUND($1)")
    .replace(/[^\p{L}\p{N}\p{M}\u200C\u200D\s\-:".()*]/gu, " ")  // keeps Sinhala/Tamil (ZWJ conjuncts ශ්‍රී/ප්‍ර) + operators + * wildcard
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

/* Google: "The language of your query determines how most results will be
   displayed" (How Search Works). RESearch media ignored this: a Sinhala
   query (අලියා) got setlang=en Bing, en Wikipedia and no LK news feeds,
   so Images/News returned 0. Detect the script typed and ask every
   upstream in that language (si/ta), like autocomplete already does. */
/* queryLang/termMatches are defined once, below with termHit (duplicate
   definitions from parallel whole-file pushes broke module load). */

function normalizeUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  try {
    const u = new URL(rawUrl.trim());
    if (!["http:", "https:"].includes(u.protocol)) return null;
    u.hash = "";
    u.hostname = u.hostname.replace(/^www\./, ""); // www/non-www = same page (Google canonical)
    for (const k of [...u.searchParams.keys()])
      if (/^(utm_|msockid|fbclid|gclid|mc_|ref$|source$|cbrd$|ucbcb$|feature$|si$|igshid$|_branch)/i.test(k)) u.searchParams.delete(k);
    // Same channel, two URLs: youtube.com/@X/featured == youtube.com/@X
    // (live: Sri Lanka Cricket channel listed twice, once ?cbrd=1&ucbcb=1).
    if (/youtube\.com$/i.test(u.hostname)) u.pathname = u.pathname.replace(/\/(featured|videos|shorts|streams|playlists|community)\/?$/i, "/");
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
export function stripTags(t) { return decodeEntities(decodeEntities(String(t || "")).replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim(); }
/* Google SERP date presentation: the date prints ONCE, before the snippet
   ("2 days ago — Photosynthesis is..."), never duplicated inside it.
   Bing captions embed the same date at the snippet head; lift it into the
   date field (when missing) and strip it from the snippet either way. */
export function tidySnippetDate(snippet, date = "") {
  let snip = String(snippet || "").trim(), d = String(date || "").trim();
  const m = snip.match(/^(\d+\s+(?:minute|min|hour|hr|day|week|month|year)s?\s+ago|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4})\s*[\u00b7\u2014\u2013|:-]\s+/i);
  if (m) { if (!d) d = m[1].replace(/\s+/g, " "); snip = snip.slice(m[0].length).trim(); }
  else if (d && snip.toLowerCase().startsWith(d.toLowerCase()))
    snip = snip.slice(d.length).replace(/^\s*[\u00b7\u2014\u2013|:-]\s*/, "").trim();
  // Absolute labels normalise to ISO (2026-09-15): the card prints the
  // first 10 chars, which truncated "Sep 15, 2026" to "Sep 15, 20".
  const abs = d.match(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})$/i)
    || d.match(/^(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{4})$/i);
  if (abs) {
    const mon = "janfebmaraprmayjunjulaugsepoctnovdec".indexOf((abs[1].length > 2 || isNaN(+abs[1]) ? abs[1] : abs[2]).slice(0, 3).toLowerCase()) / 3 + 1;
    const day = isNaN(+abs[1]) ? +abs[2] : +abs[1];
    if (mon >= 1 && day >= 1 && day <= 31)
      d = `${abs[3]}-${String(mon).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }
  return { snippet: snip, date: d };
}
/* Google Top Stories / News cards show relative time ("51 minutes ago",
   "2 hours ago"), then a plain date once a story is a week old — never a
   raw GMT timestamp. */
export function relativeTimeLabel(value, now = Date.now()) {
  const t = typeof value === "number" ? value : Date.parse(value || "");
  if (!t || !Number.isFinite(t)) return "";
  const mins = Math.max(0, Math.floor((now - t) / 6e4));
  if (mins < 1) return "just now";
  if (mins < 60) return mins + (mins === 1 ? " minute ago" : " minutes ago");
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs + (hrs === 1 ? " hour ago" : " hours ago");
  const days = Math.floor(hrs / 24);
  if (days < 7) return days + (days === 1 ? " day ago" : " days ago");
  return new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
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
    const tidy = tidySnippetDate(cap ? stripTags(cap[1]) : "", stripTags(date));
    out.push({ title: stripTags(m[2]), url, snippet: tidy.snippet, source: "bing", date: tidy.date });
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
  const lang = queryLang(query);
  u.searchParams.set("q", query); if (path === "/search") u.searchParams.set("mkt", "en-LK"); // mkt breaks images/videos layouts
  u.searchParams.set("setlang", lang); u.searchParams.set("count", "20");
  if (page > 1) u.searchParams.set("first", String((page - 1) * 10 + 1));
  const accept = lang === "en"
    ? (path === "/search" ? "en-LK,en;q=0.9,si;q=0.8" : "en-US,en;q=0.9")
    : `${lang}-LK,${lang};q=0.9,en;q=0.5`;
  const res = await fetch(u.toString(), { headers: { "User-Agent": BROWSER_UA, "Accept-Language": accept }, signal: timeoutSignal(6000) });
  if (!res.ok) throw new Error(`bing HTTP ${res.status}`);
  return res.text();
}
export async function fetchBingWeb(query, page = 1) {
  try { return { items: parseBingHtml(await fetchBing("/search", query, page)), error: null }; }
  catch (e) { return { items: [], error: `bing ${e?.message || e}` }; }
}
/* Bing ignores first=11,21,31 pagination from datacenter IPs (same 10 results back),
   so one RESearch "page" = several related query variants fetched in parallel,
   merged/deduped/relevance-filtered. Page 2+ uses a different expansion set. */
export function domainOfQuery(query) {
  const q = String(query || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");
  if (!/^[a-z0-9][a-z0-9-]*(\.[a-z0-9][a-z0-9-]*)+$/.test(q)) return null;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(q) || q.endsWith(".local") || q === "localhost") return null;
  return q;
}
/* Teacher/person/site-name entities: "echem lk amila dasanayake" is not a
   domain query, but it means echem.lk + Amila Dasanayake (chemistry). Treat
   it like a domain query: official site/pages/social/videos first, strict
   relevance (brand or person name only). */
export const TEACHER_ENTITIES = [
  { dom: "echem.lk", person: ["amila", "dasanayake"], subject: "chemistry", name: "Amila Dasanayake", type: "Chemistry teacher \u00b7 Sri Lanka" },
  { dom: "rwphysics.com", person: ["roshan", "wickramaarachchi"], subject: "physics", name: "Roshan Wickramaarachchi", type: "Physics teacher \u00b7 Sri Lanka" },
  { dom: "hiroshmendis.com", person: ["hirosh", "mendis"], subject: "science", name: "Hirosh Mendis", type: "Science teacher \u00b7 Sri Lanka" },
  { dom: "ap.lk", person: ["anuradha", "perera"], subject: "physics", name: "Anuradha Perera", type: "Physics teacher \u00b7 Sri Lanka" },
];
/* Google knowledge panels trigger on the entity NAME (person, organisation,
   university, brand), not only its domain. These verified Sri Lankan
   name -> official-site entities get a panel (name, type, description,
   image, official/social links from the official site itself) while the
   result list stays diverse like Google's — a panel must not narrow
   "sri lanka cricket" to only srilankacricket.lk pages, so panel entities
   skip the strict teacher/domain relevance gate. */
export const NAME_ENTITIES = [
  { dom: "srilankacricket.lk", name: "Sri Lanka Cricket", type: "Cricket board · Sri Lanka", aliases: ["sri lanka cricket", "srilanka cricket", "slc cricket"], peers: ["Sri Lanka national cricket team", "ICC", "Lanka Premier League", "Bangladesh Cricket Board", "Pakistan Cricket Board"], image: "https://srilankacricket.lk/storage/2023/02/new-logo-new.png" },
  { dom: "cmb.ac.lk", name: "University of Colombo", type: "University · Sri Lanka", aliases: ["university of colombo", "colombo university"], desc: "The University of Colombo is a public research university in Colombo and the oldest institution of modern higher education in Sri Lanka, founded in 1921 as University College Colombo.",
    image: "https://cmb.ac.lk/wp-content/uploads/logo-web.png",
    social: ["https://www.facebook.com/university.colombo", "https://www.instagram.com/colombouniversity", "https://twitter.com/ColomboUni", "https://www.youtube.com/c/universitycolombo"],
    pages: [["https://cmb.ac.lk/contact-us/", "Contact Us"], ["https://cmb.ac.lk/about-us/", "About Us"], ["https://cmb.ac.lk/admissions/", "Admissions"], ["https://cmb.ac.lk/certificate-courses/", "Certificate Courses"]] },
  { dom: "pdn.ac.lk", name: "University of Peradeniya", type: "University · Sri Lanka", aliases: ["university of peradeniya", "peradeniya university"] },
  { dom: "sjp.ac.lk", name: "University of Sri Jayewardenepura", type: "University · Sri Lanka", aliases: ["university of sri jayewardenepura", "sri jayewardenepura university", "japura university"] },
  { dom: "kln.ac.lk", name: "University of Kelaniya", type: "University · Sri Lanka", aliases: ["university of kelaniya", "kelaniya university"] },
  { dom: "uom.lk", name: "University of Moratuwa", type: "University · Sri Lanka", aliases: ["university of moratuwa", "moratuwa university"] },
  { dom: "ruh.ac.lk", name: "University of Ruhuna", type: "University · Sri Lanka", aliases: ["university of ruhuna", "ruhuna university"] },
  { dom: "jfn.ac.lk", name: "University of Jaffna", type: "University · Sri Lanka", aliases: ["university of jaffna", "jaffna university"] },
  { dom: "ousl.ac.lk", name: "Open University of Sri Lanka", type: "University · Sri Lanka", aliases: ["open university of sri lanka", "open university sri lanka"] },
  { dom: "ugc.ac.lk", name: "University Grants Commission", type: "Government · Sri Lanka", aliases: ["university grants commission"] },
  { dom: "doenets.lk", name: "Department of Examinations", type: "Government · Sri Lanka", aliases: ["department of examinations", "examinations department sri lanka", "doenets"] },
  { dom: "police.lk", name: "Sri Lanka Police", type: "Government · Sri Lanka", aliases: ["sri lanka police"] },
  { dom: "daraz.lk", name: "Daraz", type: "Online shopping · Sri Lanka", aliases: ["daraz"], peers: ["ikman", "Kapruka", "Keells Super", "AliExpress", "Amazon"] },
  { dom: "ikman.lk", name: "ikman", type: "Classifieds · Sri Lanka", aliases: ["ikman"], peers: ["Daraz", "Kapruka", "Keells Super"] },
  { dom: "adaderana.lk", name: "Ada Derana", type: "News · Sri Lanka", aliases: ["ada derana"] },
  { dom: "hirunews.lk", name: "Hiru News", type: "News · Sri Lanka", aliases: ["hiru news"] },
  { dom: "keellssuper.com", name: "Keells Super", type: "Supermarket · Sri Lanka", aliases: ["keells super", "keells"], peers: ["Daraz", "ikman", "Cargills Food City", "Arpico Supercentre"] },
  { dom: "pastpaper.lk", name: "Past Paper LK", type: "Exam past papers · Sri Lanka", aliases: ["past paper lk"], peers: ["Notes.lk", "Department of Examinations"] },
  { dom: "notes.lk", name: "Notes.lk", type: "Study notes · Sri Lanka", aliases: ["notes lk"], peers: ["Past Paper LK", "Department of Examinations"] },
];

/* Google knowledge panels end with "People also search for": related
   entities of the same kind (other universities for a university, other
   news brands for a news brand, other teachers for a teacher). Those
   siblings belong in that group, not as top results for this entity. */
export function peopleAlsoSearchFor(ent) {
  if (!ent) return [];
  if (TEACHER_ENTITIES.some((e) => e.dom === ent.dom)) {
    const title = (t) => t.replace(/\b\w/g, (c) => c.toUpperCase());
    return TEACHER_ENTITIES.filter((e) => e.dom !== ent.dom)
      .map((e) => `${title(e.person.join(" "))} ${e.subject}`).slice(0, 6);
  }
  if (ent.name || ent.panel) {
    const me = NAME_ENTITIES.find((e) => e.dom === ent.dom);
    if (!me) return [];
    // Unique-type entities (Daraz, Sri Lanka Cricket) have no same-type
    // sibling, so their panel ended without "People also search for"
    // (live 2026-12-20: daraz/SLC peopleAlsoSearchFor []). Curated peers
    // first, then same-type siblings, deduped.
    const sameType = NAME_ENTITIES.filter((e) => e.dom !== me.dom && e.type === me.type).map((e) => e.name);
    return [...new Set([...(me.peers || []), ...sameType])].slice(0, 6);
  }
  const title = (t) => t.replace(/\b\w/g, (c) => c.toUpperCase());
  return TEACHER_ENTITIES.filter((e) => e.dom !== ent.dom)
    .map((e) => `${title(e.person.join(" "))} ${e.subject}`).slice(0, 6);
}
/* Siblings (other universities, daraz.pk for daraz.lk) belong in
   "People also search for", not the top 10 \u2014 but only defer them when
   the pool is deep enough that page 1 stays full without them. */
export function isSiblingResult(ent, url, title = "") {
  if (!ent?.dom) return false;
  let h; try { h = new URL(url).hostname.replace(/^www\./, "").toLowerCase(); } catch { return false; }
  if (h === ent.dom || h.endsWith("." + ent.dom)) return false;
  const siblings = siblingEntityHosts(ent);
  if ([...siblings].some((d) => h === d || h.endsWith("." + d))) return true;
  if (/university/i.test(ent.type || "") && /\.ac\.lk$/.test(h)) return true;
  const base = ent.dom.split(".")[0];
  if (base.length >= 4 && h.split(".")[0] === base) return true;
  return false;
}
/* Knowledge-panel description, Google-style: a real sentence about the
   entity, never nav junk. Live 2026-12-21: rwphysics panel began "Login
   Welcome To RW LMS..."; Colombo showed only the generic fallback because
   its homepage snippet is the motto. Curated desc wins over generic. */
export function panelDescription(snippet, ent) {
  let d = (snippet || "").trim()
    .replace(/^(login|log in|sign in|register|sign up|home|menu)\b[\s|·\u2013\u2014-]*/i, "")
    .replace(/^welcome to [^.!?]{0,60}?\b(power of|official)\b/i, (m) => m.replace(/^welcome to [^.!?]*?\b(?=power of|official)/i, ""))
    .trim();
  if (d) d = d[0].toUpperCase() + d.slice(1);
  const curated = NAME_ENTITIES.find((e) => e.dom === ent?.dom)?.desc || "";
  if (d.length >= 45 && !/official website$/i.test(d)) return d.slice(0, 300);
  if (curated) return curated;
  return ent?.name ? `${ent.name} \u2014 ${ent.type}. Official website: ${ent.dom}` : d.slice(0, 300);
}
/* Marketplace seller shops with gibberish slugs (daraz.lk/shop/pqnokyo2,
   ln1mvc9w, qtpjrwuq — live in daraz top 10) are not what a brand query
   means; Google shows the official site, categories and social channels.
   Real shop names (british-cosmetics) stay. Deferred, never dropped. */
export function isGibberishShop(url) {
  let u; try { u = new URL(url); } catch { return false; }
  const m = u.pathname.match(/^\/shop\/([a-z0-9]+)\/?$/i);
  if (!m) return false;
  const slug = m[1].toLowerCase();
  if (slug.length < 5) return false;
  const vowels = (slug.match(/[aeiou]/g) || []).length;
  return vowels / slug.length <= 0.15 || (/\d/.test(slug) && vowels / slug.length <= 0.25);
}
export function cleanTrackingParams(url) {
  let u; try { u = new URL(url); } catch { return url; }
  for (const k of [...u.searchParams.keys()])
    if (/^(scm|spm|spm_id|clickTrackInfo|up_id|item_id|pvid|params|utm_.*|fbclid|gclid)$/i.test(k)) u.searchParams.delete(k); // entity11 restore
  return u.toString();
}
export function isTrackingJunkUrl(url) {
  let u; try { u = new URL(url); } catch { return false; }
  return /(from|src)=hp_/.test(u.search) || (/clickTrackInfo|up_id|item_id|spm_id|scm=|pvid=|params=%7B/.test(u.search) && u.search.length > 60); // entity12: hp_categories junk any length (cleaned URL was exactly 60)
}
export function deferSiblingResults(ranked, query = "") {
  const ent = entityOfQuery(query);
  if (!ent?.panel || ranked.length <= 10) return ranked;
  const isSib = (x) => x.source !== "official-site" && (isSiblingResult(ent, x.url) || isGibberishShop(x.url) || isTrackingJunkUrl(x.url));
  const keep = ranked.filter((x) => !isSib(x));
  if (keep.length < 10) return ranked;
  return [...keep, ...ranked.filter(isSib)];
}
export function siblingEntityHosts(ent) {
  if (!ent?.dom) return new Set();
  const me = NAME_ENTITIES.find((e) => e.dom === ent.dom);
  if (!me) return new Set();
  const peerDoms = NAME_ENTITIES.filter((e) => e.dom !== me.dom && (me.peers || []).includes(e.name)).map((e) => e.dom);
  return new Set([...NAME_ENTITIES.filter((e) => e.dom !== me.dom && e.type === me.type).map((e) => e.dom), ...peerDoms]);
}
/* Official-site footers also link sponsors/partners (live: Sri Lanka
   Cricket's panel showed a sponsor energy-drink Facebook page as its own).
   Per social host, if one link clearly belongs to the entity, drop the
   others on that host; a lone link is kept (handles like @officialslc). */
export function filterOfficialSocial(social, brand = "", dom = "", person = []) {
  const sq = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const words = String(brand || "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  const initials = String(brand || "").split(/[^A-Za-z]+/).filter(Boolean).map((w) => w[0]).join("").toLowerCase();
  const tokens = [...new Set([sq(brand), String(dom || "").split(".")[0], ...words, ...(person || []),
    initials.length >= 3 ? initials : ""].filter((t) => t && t.length >= 3))];
  const belongs = (x) => { const hay = sq(x.url) + sq(x.text); return tokens.some((t) => hay.includes(t)); };
  const byHost = new Map();
  for (const x of social || []) { const h = String(x.host || "").replace(/^(www|web|m)\./, ""); byHost.set(h, [...(byHost.get(h) || []), x]); }
  const out = [];
  for (const group of byHost.values()) {
    const mine = group.filter(belongs);
    out.push(...(mine.length ? mine : group.slice(0, 1)));
  }
  return out;
}
const SUBJECT_WORDS = new Set("chemistry physics maths math biology english science tuition classes class teacher academy institute sri lanka lk".split(" "));
export function entityOfQuery(query) {
  const q = normalizeQuery(query);
  const dom = domainOfQuery(q);
  if (dom) {
    const reg = TEACHER_ENTITIES.find((e) => e.dom === dom);
    const named = NAME_ENTITIES.find((e) => e.dom === dom);
    return { dom, person: reg?.person || [], subject: reg?.subject || named?.type || "",
      name: named?.name || reg?.name || "", type: named?.type || reg?.type || "", candidate: false };
  }
  const words = q.split(" ").filter(Boolean);
  // lk15 restore: "<domain> login" / "<first name> login" navigational
  // entity (ap.lk login, echem.lk login, anuradha login were n=0 live).
  const domTok = words.find((w) => /^[a-z0-9][a-z0-9-]*(\.[a-z0-9][a-z0-9-]*)+$/.test(w) && /\.(lk|com|net|org|edu|ac\.lk|gov\.lk)$/.test(w));
  if (domTok && words.every((w) => w === domTok || /^(login|signin|sign|in|register|contact|official|site|website|online|lk)$/.test(w))) {
    const reg2 = TEACHER_ENTITIES.find((e) => e.dom === domTok);
    const named2 = NAME_ENTITIES.find((e) => e.dom === domTok);
    return { dom: domTok, person: reg2?.person || [], subject: reg2?.subject || named2?.type || "",
      name: named2?.name || reg2?.name || "", type: named2?.type || reg2?.type || "", candidate: false };
  }
  if (words.includes("login") || words.includes("signin")) {
    const fe = TEACHER_ENTITIES.find((e) => e.person[0] && words.includes(e.person[0]));
    if (fe) return { dom: fe.dom, person: fe.person, subject: fe.subject, name: fe.name, type: fe.type, candidate: false };
  }
  /* Google's knowledge panel triggers on the entity's NAME, not only its
     domain: "RW Physics" (spaced brand), "e chem", "rw physics classes",
     or a distinctive surname alone must resolve to the same entity as
     rwphysics.com / echem.lk. Generic subject words alone never do. */
  const CONTEXT = new Set([...SUBJECT_WORDS,
    ..."youtube facebook instagram tiktok login contact official site website channel videos video online notes papers past exam".split(" ")]);
  const core = words.filter((w) => !CONTEXT.has(w));
  for (const e of TEACHER_ENTITIES) {
    const base = e.dom.split(".")[0];
    const spaced = brandSpaced(e.dom);
    const surname = e.person[e.person.length - 1];
    if (words.includes(base) || e.person.every((t) => words.includes(t))
      || core.join("") === base || words.join("") === base
      || (spaced.includes(" ") && ` ${q} `.includes(` ${spaced} `))
      || (e.person[0] && e.subject && words.includes(e.person[0]) && words.includes(e.subject))
      || (surname && surname.length >= 7 && words.includes(surname)))
      return { dom: e.dom, person: e.person, subject: e.subject, name: e.name, type: e.type, candidate: false };
  }
  // Name entities: the query is the entity name plus only panel context
  // words ("university of colombo official site", "daraz login",
  // "sri lanka cricket live score"). Longer topical queries stay topical.
  const PANEL_CTX = new Set("official website site youtube facebook instagram tiktok login contact news lk sri lanka online admission courses course fees results live score fixtures team tickets".split(" "));
  for (const e of NAME_ENTITIES) {
    for (const a of e.aliases) {
      if (q === a || (q.startsWith(a + " ") && q.slice(a.length + 1).split(" ").every((w) => PANEL_CTX.has(w))))
        return { dom: e.dom, person: [], subject: e.type, name: e.name, type: e.type, panel: true, candidate: false };
    }
  }
  // "<brand> lk <person...>" e.g. "echem lk amila dasanayake" -> echem.lk
  if (words.length >= 3 && words[1] === "lk" && /^[a-z0-9][a-z0-9-]{2,}$/.test(words[0])) {
    const person = words.slice(2).filter((w) => !SUBJECT_WORDS.has(w));
    if (person.length) return { dom: `${words[0]}.lk`, person, subject: words.find((w) => SUBJECT_WORDS.has(w) && w !== "lk") || "", candidate: true };
  }
  return null;
}
/* Navigational intent inside an entity query: "echem login" means the
   echem.lk LOGIN page, not the homepage + generic entity pack (live
   2026-12-20: student.echem.lk/student/login was buried at #15 under
   homepage/pages/Facebook/YouTube). Google promotes the matching
   official page first; do the same for login/register/contact/results/
   classes/admission on the entity's own domain (incl. subdomains). */
const ENTITY_INTENTS = [
  { key: "login", q: /\b(login|log in|sign in|signin)\b/, page: /(login|sign[-_ ]?in)/i },
  { key: "register", q: /\b(register|registration|sign up|signup|enrol|enroll)\b/, page: /(register|registration|sign[-_ ]?up|enrol)/i },
  { key: "contact", q: /\b(contact|phone number|telephone|address)\b/, page: /(contact|about)/i },
  { key: "results", q: /\bresults?\b/, page: /(results?)/i },
  { key: "classes", q: /\b(classes|class|courses|course)\b/, page: /(class|course|theory|revision)/i },
  { key: "admission", q: /\b(admission|admissions|apply)\b/, page: /(admission|apply)/i },
];
export function entityIntent(query) {
  const q = normalizeQuery(query);
  if (!entityOfQuery(q)) return null;
  return ENTITY_INTENTS.find((x) => x.q.test(q)) || null;
}
export function isIntentPage(item, query) {
  const ent = entityOfQuery(query), intent = entityIntent(query);
  if (!ent?.dom || !intent) return false;
  let h; try { h = new URL(item.url).hostname.replace(/^www\./, "").toLowerCase(); } catch { return false; }
  if (h !== ent.dom && !h.endsWith("." + ent.dom)) return false;
  return intent.page.test(`${item.url} ${item.title || ""}`);
}
/* ---- Spelling correction (Google "Showing results for / Search instead for") ----
   Google checks each query word against the most common spelling in its
   index, corrects confident typos (transpositions, dropped letters) and
   still offers the original wording. RESearch had only a tiny frontend
   typo list, so "physcis", "sri lanka cricet" and "past papres" returned
   0/junk live. Vocabulary = common search words + subjects + Sri Lanka
   places/services + known teacher/brand entities. Strict gates so real
   names are not hijacked: quoted/site:/domain/non-Latin queries untouched,
   words already in the vocabulary untouched, same first letter, unique
   best Damerau-Levenshtein candidate (distance 1, or 2 for long words). */
const SPELL_VOCAB = new Set((`
sri lanka colombo kandy galle jaffna negombo kurunegala anuradhapura trincomalee batticaloa matara
physics chemistry biology maths mathematics science english sinhala tamil history geography
commerce accounting economics business studies agriculture technology computing ict
photosynthesis respiration gravity electricity magnetism algebra geometry calculus trigonometry
exam exams results result past papers paper marking scheme syllabus notes tuition classes class
teacher teachers school university admission scholarship ordinary advanced level grade
cricket football rugby match matches score scores schedule fixtures highlights tournament
news today latest breaking weather forecast rain temperature climate
railway train timetable ticket tickets bus airport flight flights hotel hotels travel tour
water board electricity ceb immigration passport visa police hospital doctor dengue symptoms
phone phones price prices buy shop shopping daraz ikman keells singer abans laptop computer
youtube facebook instagram tiktok whatsapp chatgpt gemini google research video videos image images
official website login contact online download pdf free guide tutorial recipe recipes food
kiribath sambol hoppers kottu rice curry chicken fish vegetable vegetables fruit fruits
amila dasanayake roshan wickramaarachchi echem rwphysics anuradha perera
what when where which who whom whose why how meaning definition define example examples
best top under over near cheap quality review reviews offer offers sale discount
government department examinations commission grants cut off marks zscore
health medicine disease fever cough treatment vaccine blood pressure diabetes
money bank loan interest salary jobs job vacancy vacancies course courses degree diploma
movie movies song songs music lyrics singer actor actress drama serial episode
sinhala medium english medium term test tests model question questions answer answers
`).trim().split(/\s+/));
const SPELL_FIXES = {
  srilanka: "sri lanka", pastpapers: "past papers", pastpaper: "past paper",
  fotosynthesis: "photosynthesis", photosyntesis: "photosynthesis",
  chagpt: "chatgpt", catgpt: "chatgpt", watsapp: "whatsapp", youtub: "youtube",
  facebok: "facebook", instgram: "instagram", tiktk: "tiktok",
};
function damerau(a, b, cap) {
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > cap) return cap + 1;
  let prev2 = null, prev = Array.from({ length: lb + 1 }, (_, j) => j);
  for (let i = 1; i <= la; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= lb; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        v = Math.min(v, prev2[j - 2] + 1); // transposition: physcis -> physics
      cur.push(v); if (v < rowMin) rowMin = v;
    }
    if (rowMin > cap) return cap + 1;
    prev2 = prev; prev = cur;
  }
  return prev[lb];
}
export function correctSpelling(rawQuery) {
  const q = normalizeQuery(rawQuery);
  if (!q || q.includes('"') || q.includes("*") || /\bAROUND\(|\d\.\.\d|\sOR\s/.test(q)
    || /(^|\s)-?(site|filetype|intitle|inurl|after|before):/.test(q) || domainOfQuery(q)) return null; // operator query: never "correct" it (team->term broke sri lanka * team live)
  if (/[^\x00-\x7F]/.test(q)) return null; // Sinhala/Tamil script: never guess
  const words = q.split(" ");
  const out = [], changed = [];
  for (const w of words) {
    if (SPELL_FIXES[w]) { out.push(SPELL_FIXES[w]); changed.push({ from: w, to: SPELL_FIXES[w] }); continue; }
    if (w === "wether" && words.some((x) => SPELL_VOCAB.has(x) && /colombo|kandy|galle|jaffna|lanka|today|forecast/.test(x))) {
      out.push("weather"); changed.push({ from: w, to: "weather" }); continue;
    }
    if (w.length < 4 || /\d/.test(w) || SPELL_VOCAB.has(w)
      || (w.endsWith("s") && SPELL_VOCAB.has(w.slice(0, -1)))
      || (w.endsWith("es") && SPELL_VOCAB.has(w.slice(0, -2)))) { out.push(w); continue; }
    const cap = w.length >= 9 ? 2 : 1;
    let best = null, bestD = cap + 1, secondD = cap + 1;
    for (const cand of SPELL_VOCAB) {
      if (cand[0] !== w[0] || Math.abs(cand.length - w.length) > cap) continue;
      const d = damerau(w, cand, cap);
      if (d < bestD) { secondD = bestD; bestD = d; best = cand; }
      else if (d < secondD) secondD = d;
    }
    if (best && bestD <= cap && secondD > bestD) { out.push(best); changed.push({ from: w, to: best }); }
    else out.push(w);
  }
  const corrected = out.join(" ");
  return changed.length && corrected !== q ? { original: q, corrected, changed } : null;
}
export function queryIntent(query) {
  const q = normalizeQuery(query);
  // Google matches the searcher's language: Sinhala/Tamil-script queries
  // carry the same intents as English (live before: si A/L results n=1
  // Wikipedia only, ta O/L results n=0, no doenets.lk).
  // "today" is freshness, not always news: "gold price sri lanka today"
  // filled with news homepages live, "lottery results" hit exam sites.
  if (/\b(gold price|exchange rate|dollar rate|lotter\w*|powerball)\b|රත්තරන් මිල|ඩොලර්/.test(q)) return ""; // official LK source, not news/exam/shopping
  if (/\bprice\b/.test(q) && !/\b(news|headlines)\b/.test(q)) return "shopping";
  // "gold price today" / "lottery results" / "dollar rate today" are
  // local utility lookups, not news (live: news homepages / doenets won).
  if (/lotter|ලොතරැයි|லாட்டரி|gold price|gold rate|රත්තරන් මිල|රන් මිල|தங்க விலை|exchange rate|dollar rate|usd to lkr|ඩොලර් මිල/.test(q)) return "";
  if (/\b(news|today|breaking|headlines)\b|ප්‍රවෘත්ති|පුවත්|செய்தி/.test(q)) return "news";
  if (/past papers|exam|a\/l|o\/l|\b[ao] level\b|scholarship|tuition|classes|notes|marking scheme|advanced level|ordinary level|උසස් පෙළ|සාමාන්‍ය පෙළ|අපොස|විභාග|ප්‍රතිඵල|පසුගිය ප්‍රශ්න|ශිෂ්‍යත්ව|උපකාරක පන්ති|உயர்தர|சாதாரண தர|பரீட்சை|முடிவுகள்|கடந்த வினாத்தாள்|புலமைப்பரிசில்/.test(q)) return "exam";
  if (/\bresults?\b/.test(q) && /(a\/l|o\/l|\b[ao] level\b|exam|advanced|ordinary|sri lanka|202[0-9])/.test(q)) return "exam";
  if (/phone|price|buy|shop|laptop|\btv\b|daraz|ikman/.test(q)) return "shopping";
  if (/cricket|football|match|live score|schedule|fixtures/.test(q)) return "sport";
  return "";
}
export function relatedFor(query) {
  const q = normalizeQuery(query); if (!q) return [];
  // Google shows a related-searches group even for site/teacher (entity)
  // queries: other searches people do around that entity. Generate the same
  // honest, entity-scoped set instead of returning nothing.
  const ent = entityOfQuery(q);
  if (ent?.panel) {
    // People also search for: around the named entity, not teacher classes.
    const n = ent.name.toLowerCase();
    const rel = [`${n} official site`, `${n} youtube`, `${n} facebook`, `${n} contact`,
      `${n} news`, `${ent.dom} login`,
      /university/i.test(ent.type) && `${n} admission`,
      /cricket/i.test(ent.type) && "sri lanka cricket live score",
      /cricket/i.test(ent.type) && "sri lanka cricket fixtures",
      ...peopleAlsoSearchFor(ent).map((x) => x.toLowerCase()),
    ].filter(Boolean);
    return [...new Set(rel)].filter((x) => x !== q).slice(0, 10);
  }
  if (ent) {
    const brand = brandSpaced(ent.dom);
    const person = (ent.person || []).join(" ");
    const subject = ent.subject || "";
    const rel = [
      person && subject && `${person} ${subject} classes`,
      `${brand} classes`,
      person && `${person} youtube`,
      `${brand} youtube`,
      `${brand} facebook`,
      `${ent.dom} login`,
      person && `${person} facebook`,
      subject && `${subject} past papers sri lanka`,
    ].filter(Boolean);
    return [...new Set(rel)].filter((x) => x !== q).slice(0, 10);
  }
  if (transportMode(q)) {
    const mode = transportMode(q);
    return [`${q} timetable`, `${q} schedule`, `${q} ticket price`,
      mode === "train" ? "sri lanka railway timetable" : "sri lanka bus timetable",
      `${q} sri lanka`].filter((x) => x !== q).slice(0, 8);
  }
  // Google related searches are next-step refinements of the TOPIC, not
  // the literal query plus junk suffixes (live before: "how to make
  // kiribath" -> "...news/facebook/official site", "colombo weather
  // today" -> generic LK news list, "a level results" -> "...sri lanka
  // a/l / with answers / marking scheme"). Strip the question wrapper
  // and refine around what the searcher actually wants next.
  const clean = (list) => [...new Set(list.filter(Boolean))]
    .filter((x) => x !== q && !q.includes(x)
      && !(x.startsWith(q + " ") && q.includes(x.slice(q.length + 1)))).slice(0, 8);
  if (/\b(weather|forecast|rainfall|rain)\b/.test(q)) {
    const place = q.replace(/\b(weather|forecast|today|tomorrow|rain|sri lanka|lk)\b/g, " ")
      .replace(/\s+/g, " ").trim();
    return clean([
      place && `${place} weather forecast`,
      place && `${place} weather tomorrow`,
      place && `${place} rain today`,
      "sri lanka weather forecast",
      "meteo.gov.lk weather forecast",
      place && `${place} temperature today`,
    ]);
  }
  const howTo = q.match(/^how (?:to|do i|can i)\s+(.+)$/);
  if (howTo || /\b(recipe|recipes)\b/.test(q)) {
    const topic = (howTo ? howTo[1] : q)
      .replace(/^(make|cook|prepare|bake|fry|boil)\s+/, "")
      .replace(/\b(recipe|recipes)\b/g, " ").replace(/\s+/g, " ").trim() || q;
    const food = /\b(kiribath|sambol|curry|rice|cake|bread|roti|hoppers|pittu|kottu|biryani|soup|salad|tea|coffee|pancake|noodles|pasta|chicken|fish|egg|dhal|parippu|mallum|achcharu|watalappan|kavum|kokis)\b/.test(topic)
      || /\b(cook|cooking|recipe|bake|fry)\b/.test(q);
    return clean(food
      ? [`${topic} recipe`, `${topic} ingredients`, `easy ${topic} recipe`,
         `${topic} recipe sri lanka`, `${topic} recipe sinhala`, `${topic} recipe youtube`]
      : [`${topic} step by step`, `${topic} guide`, `${topic} tips`,
         `${topic} tutorial youtube`, `${topic} sinhala`]);
  }
  const whatIs = q.match(/^(?:what is|what are|define|meaning of)\s+(.+)$/);
  if (whatIs) {
    const topic = whatIs[1].replace(/\?+$/, "").trim();
    return clean([`${topic} definition`, `${topic} explained`, `${topic} examples`,
      `${topic} types`, `${topic} notes`, `${topic} sinhala`]);
  }
  const intent = queryIntent(q);
  if (intent === "exam" && /\bresults?\b|ප්‍රතිඵල|முடிவுகள்/.test(q)) {
    const lvl = /o level|o\/l|සාමාන්‍ය|சாதாரண/.test(q) ? "o level"
      : /scholarship|ශිෂ්‍යත්ව/.test(q) ? "scholarship" : "a level";
    return clean([`${lvl} results doenets.lk`, `${lvl} results online check`,
      `${lvl} results sri lanka`, `${lvl} past papers`, `${lvl} results release date`]);
  }
  const lk = /sri lanka|\blk\b|\.lk\b/.test(q);
  const base = {
    news: /sri lanka|lk\b/.test(q) && q.split(" ").length <= 5
      ? ["sri lanka latest news", "sri lanka breaking news today", "ada derana news today", "newsfirst sri lanka today", "sri lanka news sinhala today"]
      : [`${q} latest`, `${q} today`, `${q} sri lanka`],
    exam: [`${q} sri lanka`, `${q} with answers`, `${q} pdf download`, `${q} marking scheme`, `${q} english medium`, `${q} sinhala medium`],
    shopping: [`${q} price in sri lanka`, `${q} daraz.lk`, `${q} ikman.lk`, `${q} buy online sri lanka`, `${q} reviews`],
    sport: [`${q} live score`, `${q} news`, `${q} schedule`, `${q} team`, `${q} highlights`],
    "": [lk ? `${q} latest` : `${q} sri lanka`, `${q} guide`, `${q} explained`,
         `${q} youtube`, `${q} sinhala`],
  }[intent];
  return clean(base);
}
export function queryVariants(query, page = 1) {
  const op = parseOperators(query);
  // Google OR: results for either side — fan out each alternative, not the
  // literal "kiribath OR pol sambol" phrase (live n=2 curated junk titles).
  if (op.orGroups.length) return [...new Set(op.orGroups.flatMap((g) => queryVariants(g.join(" "), page)))].slice(0, 8);
  if (op.has && op.site) return [String(query).trim(), `site:${op.site} ${op.rest}`.trim(), op.rest, `${op.rest} site:.lk`].filter(Boolean);
  // -site:/inurl:/after:/before: tokens sent to Bing as topic words collapsed
  // the pool (live: "cricket inurl:score" n=0, "cricket after:..." n=1).
  // Fan out on the rest topic; applyOperators enforces the filters after.
  if (op.has && op.rest && op.rest !== normalizeQuery(query)) {
    // Number range / date operators: fan out on phrasings Bing can answer
    // (live: "phone price 40000..60000 sri lanka" read as under-40000,
    // "sri lanka cricket before:2015" n=0 — pool had no old dated pages).
    const extra = [];
    if (op.range) {
      const { lo, hi } = op.range;
      extra.push(`${op.rest} ${lo}..${hi}`, `${op.rest} between ${lo} and ${hi}`);
      if (hi <= 2100 && lo >= 1900) extra.push(`${op.rest} ${lo}`, `${op.rest} ${hi}`);
    }
    // Wildcard: fan out the fixed parts as quoted phrases so the pool holds
    // pages with the pattern ("best" "in sri lanka" -> Best hotels in Sri
    // Lanka); rest-topic variants alone returned dictionary junk live.
    let wildFill = false; // RS_WILD2
    for (const ph of op.wildcardPhrases || []) {
      const parts = ph.split(/\s*\*\s*/).filter(Boolean);
      if (!parts.length) continue;
      extra.push(parts.map((p) => `"${p}"`).join(" "));
      // "best * in sri lanka" live n=0: rest-topic shopping variants
      // (price/daraz/ikman) flooded the pool with pages that never match
      // the pattern, and the one exact match (NSB "best bank in Sri
      // Lanka") was lost. Google's * explores variations, so fan out
      // concrete category fillers whose titles match the pattern.
      const sup = ph.match(/^(best|top) \* (in|of) (.+)$/);
      if (sup) {
        wildFill = true;
        for (const cat of ["hotels", "bank", "phone", "restaurants", "university", "school"])
          extra.push(`${sup[1]} ${cat} ${sup[2]} ${sup[3]}`);
        extra.push(op.rest);
      } else extra.push(`${parts.join(" ")} site:.lk`);
    }
    if (op.filetype) extra.push(`${op.rest} filetype:${op.filetype}`, `${op.rest} ${op.filetype} download`, `site:.lk ${op.rest} ${op.filetype}`); /* lk16 */
    if (op.before !== null) extra.push(`${op.rest} ${new Date(op.before).getUTCFullYear() - 1}`, `${op.rest} history`);
    if (op.after !== null) extra.push(`${op.rest} ${new Date(op.after).getUTCFullYear()}`, `${op.rest} latest`);
    return [...new Set(wildFill ? extra : [...extra, ...queryVariants(op.rest, page)])].slice(0, 8);
  }
  const q = normalizeQuery(query);
  const ent = entityOfQuery(q);
  const dom = ent?.dom;
  let v;
  if (ent?.panel) {
    const n = ent.name.toLowerCase();
    const intent = entityIntent(q);
    v = page === 1
      ? [q, intent && `site:${dom} ${intent.key}`, dom, `site:${dom}`, `${n} official`, `${n} youtube`, `${n} facebook`, `${n} news`].filter(Boolean)
      : [`${n} contact`, `${n} instagram`, `site:${dom} news`, `${n} sri lanka`, `${dom.split(".")[0]} login`];
  } else if (dom) {
    const base = dom.split(".")[0];
    const spaced = base.replace(/([a-z])([0-9])/g, "$1 $2").replace(/(physics|chemistry|maths|math|biology|english|science|academy|classes|tuition)/g, " $1").replace(/\s+/g, " ").trim();
    const person = (ent.person || []).join(" ");
    const intent = entityIntent(q);
    v = page === 1
      ? [q, intent && `site:${dom} ${intent.key}`, intent && `${base} ${intent.key}`, dom, `site:${dom}`, person && `${person} ${ent.subject || ""}`.trim(), person && `"${person}"`, `${base} youtube`, person && `${person} facebook`, person && `${person} instagram`].filter(Boolean)
      : [`${spaced} classes`, `${spaced} facebook`, `${base} login`, person && `${person} classes`, `site:${dom} classes`, `${spaced} contact`].filter(Boolean);
  } else {
    const words = q.split(" ").filter(Boolean);
    const lk = /sri lanka|\blk\b|\.lk\b/.test(q);
    const intent = queryIntent(q);
    const core = words.filter((w) => !["best", "top", "under", "over", "near"].includes(w)).join(" ");
    if (intent === "shopping") {
      v = page === 1
        ? [q, `${core} price sri lanka`, `site:daraz.lk ${core}`, `site:ikman.lk ${core}`, `${core} singer abans softlogic`, `site:.lk ${core}`]
        : [`${core} buy online sri lanka`, `${core} reviews`, `${core} offer sri lanka`, `site:daraz.lk ${words.filter((w) => !/^\d+$/.test(w)).join(" ")}`, `${core} warranty sri lanka`, `${core} facebook`];
    } else if (intent === "exam") {
      const siTa = /[\u0D80-\u0DFF\u0B80-\u0BFF]/.test(q);
      const lvl = /සාමාන්‍ය පෙළ|சாதாரண தர/.test(q) ? "o level" : "a level";
      const subj = /භෞතික|பௌதிக/.test(q) ? "physics" : /රසායන|இரசாயன/.test(q) ? "chemistry"
        : /ජීව|உயிரியல்/.test(q) ? "biology" : /ගණිත|கணித/.test(q) ? "maths" : "";
      const en = /ප්‍රතිඵල|முடிவுகள்/.test(q) ? `${lvl} results sri lanka doenets`
        : `${lvl} ${subj} past papers sri lanka`.replace(/\s+/g, " ");
      v = page === 1
        ? (siTa ? [q, en, `${en} site:.lk`, `${q} site:.lk`, `${en} pdf`, `${en} with answers`]
                : [q, `${q} sri lanka a/l`, `${q} site:.lk`, `${q} pdf`, `${q} with answers`, `${q} marking scheme`])
        : [`${q} 2024`, `${q} 2023`, `${q} english medium`, `${q} sinhala medium`, `${q} download`, `${q} tuition sri lanka`];
    } else if (intent === "news") {
      v = page === 1
        ? [q, "sri lanka latest breaking news", "site:adaderana.lk sri lanka news", "site:english.newsfirst.lk sri lanka", "site:dailymirror.lk sri lanka news", "sri lanka news today sinhala"]
        : ["site:hirunews.lk sri lanka news", "site:newswire.lk sri lanka", "site:dailynews.lk sri lanka", "site:lankadeepa.lk news", "sri lanka headlines today", "sri lanka politics news today"];
    } else if (intent === "sport") {
      v = page === 1
        ? [q, `${q} news`, `${q} live score`, `${q} schedule fixtures`, lk ? "site:srilankacricket.lk" : `${q} official`, `${q} espncricinfo`]
        : [`${q} team players`, `${q} highlights`, `${q} facebook`, `${q} youtube`, `${q} results`, `${q} tickets`];
    } else if (transportMode(q)) {
      // Google reads "colombo to kandy train" as a local route/timetable
      // need, not three loose keywords (live RESearch returned n=0).
      const site = transportMode(q) === "train" ? "railway.gov.lk" : "sltb.gov.lk";
      v = page === 1
        ? [q, `${q} timetable`, `${q} schedule sri lanka`, `site:${site} ${q}`, `${q} ticket price sri lanka`, `${q} sri lanka`]
        : [`${q} times`, `${q} fare`, `${q} seat reservation`, `${q} facebook`, `${q} youtube`, `${q} guide`];
    } else if (/^how (to|do|can)\b/.test(q) || /\b(recipe|cook|cooking)\b/.test(q)) {
      // Google understands the intent and searches the core topic: variants
      // around "kiribath", not the literal "how to make kiribath" phrase
      // (which returned one generic Popular Mechanics page live).
      const topic = q.replace(/^how (to|do i|can i)\s+/, "")
        .replace(/^(make|cook|prepare|bake|fry|boil)\s+/, "")
        .replace(/\b(recipe|recipes)\b/g, " ").replace(/\s+/g, " ").trim() || q;
      const food = /\b(kiribath|sambol|curry|rice|cake|bread|roti|hoppers|pittu|kottu|biryani|soup|salad|tea|coffee|pancake|noodles|pasta|chicken|fish|egg|dhal|parippu|mallum|achcharu|watalappan|kavum|kokis)\b/.test(topic)
        || /\b(cook|cooking|recipe|bake|fry)\b/.test(q);
      v = page === 1
        ? [q, food ? `${topic} recipe` : `${topic} guide`, food ? `${topic} recipe sri lanka` : `${topic} step by step`,
           `"${topic}"`, `${topic} sri lanka`, `${topic} youtube`]
        : [food ? `${topic} ingredients` : `${topic} tips`, `${topic} sinhala`, `${topic} facebook`,
           food ? `easy ${topic} recipe` : `${topic} tutorial`, `${topic} site:.lk`, `${topic} reviews`];
    } else {
      v = page === 1
        ? [q, `"${q}"`, lk ? `${q} latest` : `${q} sri lanka`, `${q} site:.lk`, words.length > 2 ? words.slice(0, -1).join(" ") : `${q} official`]
        : [`${q} guide`, `${q} official site`, `${q} reviews`, `${q} facebook`, `${q} youtube`, `${q} sri lanka`];
    }
  }
  return [...new Set(v.map((x) => x.trim()).filter(Boolean))].slice(0, 8);
}
/* Google localisation: for Sri Lankan navigational/local-service queries
   ("railway timetable", "a level results", "water board") the official
   .lk/.gov.lk site is the answer, even when datacenter Bing returns only
   Wikipedia or foreign junk (live: railway timetable n=0, a level results
   n=0, immigration -> usa.gov). Verified official homepages, matched on
   explicit local aliases only — generic/foreign queries never trigger. */
/* Local route intent: "colombo to kandy train", "kandy bus timetable".
   A train/bus word plus an LK place or Sri Lanka is a navigational
   timetable need — the official operator is the answer. Foreign routes
   ("london to paris train") never trigger: no LK signal. */
const LK_PLACES = "colombo kandy galle jaffna trincomalee batticaloa anuradhapura polonnaruwa badulla ella matara kurunegala negombo ratnapura matale kalutara hambantota vavuniya chilaw puttalam ampara monaragala nuwara eliya hatton nanu oya gampaha panadura moratuwa dehiwala mount lavinia kottawa maharagama nugegoda ragama wattala ja-ela kelaniya avissawella kegalle kuliyapitiya dambulla sigiriya weligama mirissa unawatuna hikkaduwa bentota aluthgama beruwala".split(" ");
export function transportMode(query) {
  const q = normalizeQuery(query);
  const mode = /\b(train|trains|railway|railways)\b/.test(q) ? "train"
    : /\b(bus|buses)\b/.test(q) ? "bus" : "";
  if (!mode) return "";
  const lkSignal = /sri lanka|\blk\b|\.lk\b/.test(q)
    || LK_PLACES.some((pl) => new RegExp(`\\b${pl}\\b`).test(q));
  return lkSignal ? mode : "";
}
export const LK_OFFICIAL = [
  { url: "https://www.doenets.lk/", title: "Department of Examinations Sri Lanka | Exam Results & Past Papers",
    snippet: "Official Department of Examinations Sri Lanka — GCE A/L, O/L and Grade 5 scholarship results, past papers and exam notices (doenets.lk).",
    aliases: ["doenets", "examinations department", "department of examinations", "exam results sri lanka", "a level results", "o level results", "a/l results", "o/l results", "scholarship results", "උසස් පෙළ ප්‍රතිඵල", "සාමාන්‍ය පෙළ ප්‍රතිඵල", "විභාග ප්‍රතිඵල", "විභාග දෙපාර්තමේන්තුව", "உயர்தர முடிவுகள்", "சாதாரண தர முடிவுகள்", "பரீட்சை முடிவுகள்", "உயர்தர பெறுபேறுகள்", "சாதாரண தர பெறுபேறுகள்", "பெறுபேறுகள்"] },
  { url: "https://www.ugc.ac.lk/", title: "University Grants Commission Sri Lanka | UGC",
    snippet: "Official University Grants Commission of Sri Lanka — university admission, cut-off marks and state university information (ugc.ac.lk).",
    aliases: ["ugc sri lanka", "university grants commission", "university admission sri lanka", "university admission", "z score sri lanka", "z-score sri lanka", "z score cut off", "cut off marks sri lanka", "university cut off marks", "z අගය", "විශ්වවිද්‍යාල ප්‍රතිපාදන", "විශ්වවිද්‍යාල ප්‍රවේශය"] },
  { url: "https://www.railway.gov.lk/", title: "Sri Lanka Railways | Train Timetable & Tickets",
    snippet: "Official Sri Lanka Railways website — train timetable, schedules, fares and seat reservations (railway.gov.lk).",
    aliases: ["railway timetable", "train timetable", "train timetable sri lanka", "sri lanka railway", "sri lanka railways", "train schedule sri lanka", "railway.gov.lk", "දුම්රිය කාලසටහන", "දුම්රිය", "ரயில் நேர அட்டவணை"] },
  { url: "https://www.ceb.lk/", title: "Ceylon Electricity Board | CEB Sri Lanka",
    snippet: "Official Ceylon Electricity Board website — electricity bills, payments, power cuts and services in Sri Lanka (ceb.lk).",
    aliases: ["ceylon electricity board", "ceb sri lanka", "electricity bill sri lanka", "electricity bill check", "electricity bill", "power cut sri lanka", "ceb bill", "විදුලි බිල", "විදුලිය කැපීම"] },
  { url: "https://www.waterboard.lk/", title: "National Water Supply & Drainage Board Sri Lanka",
    snippet: "Official National Water Supply and Drainage Board — water bills, new connections and services in Sri Lanka (waterboard.lk).",
    aliases: ["water board sri lanka", "waterboard", "water bill sri lanka", "water bill check", "national water supply", "ජල බිල", "ජල සම්පාදන"] },
  { url: "https://www.immigration.gov.lk/", title: "Department of Immigration & Emigration Sri Lanka | Passport",
    snippet: "Official Sri Lanka Immigration and Emigration department — passport applications, visas and travel documents (immigration.gov.lk).",
    aliases: ["immigration sri lanka", "sri lanka passport", "passport sri lanka", "passport office sri lanka", "passport application sri lanka", "passport renewal sri lanka", "passport status sri lanka", "passport renewal", "passport application", "passport status", "passport office", "immigration.gov.lk", "විදේශ ගමන් බලපත්‍රය", "ගමන් බලපත්‍රය", "கடவுச்சீட்டு"] },
  { url: "https://www.meteo.gov.lk/", title: "Department of Meteorology Sri Lanka | Weather Forecast",
    snippet: "Official Department of Meteorology Sri Lanka — weather forecast, rain and warnings for Colombo and all districts (meteo.gov.lk).",
    aliases: ["meteo.gov.lk", "meteo sri lanka", "sri lanka meteo", "meteo lk", "department of meteorology", "meteorology sri lanka", "කාලගුණ දෙපාර්තමේන්තුව", "weather sri lanka", "sri lanka weather", "colombo weather", "weather colombo", "rain forecast sri lanka", "කාලගුණය", "කාලගුණ අනාවැකිය", "වැස්ස", "வானிலை"] },
  { url: "https://www.eta.gov.lk/", title: "Sri Lanka ETA | Electronic Travel Authorization",
    snippet: "Official Sri Lanka Electronic Travel Authorization (ETA) — apply for a tourist visa online (eta.gov.lk).",
    aliases: ["eta sri lanka", "sri lanka visa", "visa sri lanka", "sri lanka eta", "eta visa", "eta.gov.lk"] },
  { url: "https://www.sltb.gov.lk/", title: "Sri Lanka Transport Board | SLTB Bus Timetable",
    snippet: "Official Sri Lanka Transport Board — bus timetable, routes and services (sltb.gov.lk).",
    aliases: ["sltb", "bus timetable sri lanka", "sri lanka transport board"] },
  { url: "https://www.keellssuper.com/", title: "Keells Super | Supermarket Sri Lanka",
    snippet: "Keells supermarket Sri Lanka — groceries, offers and online shopping (keellssuper.com).",
    aliases: ["keells", "keells super"] },
  { url: "https://www.dmt.gov.lk/", title: "Department of Motor Traffic Sri Lanka | Driving Licence",
    snippet: "Official Department of Motor Traffic Sri Lanka — driving licence, vehicle registration and renewals (dmt.gov.lk).",
    aliases: ["driving licence sri lanka", "driving license sri lanka", "motor traffic sri lanka", "dmt sri lanka"] },
  { url: "https://www.ird.gov.lk/", title: "Inland Revenue Department Sri Lanka | Tax",
    snippet: "Official Inland Revenue Department Sri Lanka — income tax, TIN and tax services (ird.gov.lk).",
    aliases: ["inland revenue sri lanka", "income tax sri lanka", "ird sri lanka", "tin number sri lanka"] },
  { url: "https://www.police.lk/", title: "Sri Lanka Police | Official Website",
    snippet: "Official Sri Lanka Police website — police stations, emergency contacts and public notices (police.lk).",
    aliases: ["sri lanka police", "police sri lanka", "police.lk", "ශ්‍රී ලංකා පොලිසිය", "பொலிஸ்"] },
  { url: "https://www.nlb.lk/results", title: "National Lotteries Board Sri Lanka | Lottery Results",
    snippet: "Official National Lotteries Board Sri Lanka — today's lottery results and winning numbers (nlb.lk).",
    aliases: ["lottery results sri lanka", "lottery results", "lotteries results", "sri lanka lotteries", "lotteries sri lanka", "nlb results", "national lotteries board", "ලොතරැයි ප්‍රතිඵල", "லாட்டரி முடிவுகள்"] },
  { url: "https://www.dlb.lk/result/en", title: "Development Lotteries Board Sri Lanka | Lottery Results",
    snippet: "Official Development Lotteries Board Sri Lanka — lottery results and winning numbers (dlb.lk).",
    aliases: ["dlb results", "development lotteries board", "lottery results sri lanka", "lottery results", "sri lanka lottery", "lottery sri lanka"] },
  { url: "https://www.cbsl.gov.lk/", title: "Central Bank of Sri Lanka | Exchange Rates",
    snippet: "Official Central Bank of Sri Lanka — USD/LKR exchange rates, monetary policy and statistics (cbsl.gov.lk).",
    aliases: ["central bank sri lanka", "cbsl", "exchange rate sri lanka", "dollar rate sri lanka", "usd to lkr", "මහ බැංකුව", "ඩොලර් මිල"] },
  { url: "https://www.goldpricetoday.lk/", title: "Gold Price Today in Sri Lanka | 22K & 24K Rate",
    snippet: "Today's gold price in Sri Lanka — 22K and 24K rate per gram and per pawn (8g sovereign) in LKR, updated daily (goldpricetoday.lk).",
    aliases: ["gold price sri lanka", "gold price today sri lanka", "gold rate sri lanka", "22k gold price sri lanka", "gold price today", "gold price", "gold rate today", "gold rate", "රත්තරන් මිල", "රන් මිල", "தங்க விலை"] },
  { url: "https://apps.findit.lk/Gold-Price-Today-Sri-Lanka", title: "Gold Price Today in Sri Lanka | Findit.lk",
    snippet: "Today's gold price in Sri Lanka in LKR — 22K and 24K per gram and per pawn (8g sovereign), updated daily (findit.lk).",
    aliases: ["gold price sri lanka", "gold price today sri lanka", "gold rate sri lanka", "22k gold price sri lanka", "gold price today", "gold price", "gold rate today", "gold rate", "රත්තරන් මිල", "රන් මිල", "தங்க விலை"] }, /* ranking8 */
  { url: "https://seatreservation.railway.gov.lk/", title: "Sri Lanka Railways | Seat Reservation",
    snippet: "Official Sri Lanka Railways seat reservation — book train tickets online (seatreservation.railway.gov.lk).",
    aliases: ["train ticket booking sri lanka", "railway seat reservation", "train seat reservation sri lanka", "දුම්රිය ආසන වෙන්කිරීම"] },
  { url: "https://www.dialog.lk/", title: "Dialog Sri Lanka | Mobile, Data Packages & Broadband",
    snippet: "Official Dialog Sri Lanka website — mobile data packages, broadband, TV and offers (dialog.lk).",
    aliases: ["dialog sri lanka", "dialog data packages", "dialog packages", "dialog broadband", "dialog reload", "dialog recharge", "mydialog", "dialog.lk", "ඩයලොග්"] },
  { url: "https://www.sltmobitel.lk/", title: "SLT-MOBITEL Sri Lanka | Mobile & Data Packages",
    snippet: "Official SLT-MOBITEL Sri Lanka website — mobile data packages, broadband and offers (sltmobitel.lk).",
    aliases: ["mobitel sri lanka", "mobitel data packages", "mobitel packages", "mobitel reload", "mobitel recharge", "slt mobitel", "mobitel.lk"] },
  { url: "https://www.slt.lk/", title: "SLT Sri Lanka | Broadband, Fibre & Bill Payment",
    snippet: "Official SLT Sri Lanka website — broadband, fibre, MySLT bill payment and services (slt.lk).",
    aliases: ["slt bill", "slt sri lanka", "slt broadband", "myslt", "slt.lk"] },
  { url: "https://www.gov.lk/", title: "Government of Sri Lanka | gov.lk",
    snippet: "Official Government of Sri Lanka portal — ministries, departments and government services (gov.lk).",
    aliases: ["government of sri lanka", "gov.lk", "sri lanka government"] },
];
export function lkOfficialResults(query) {
  const q = normalizeQuery(query);
  if (!q || domainOfQuery(q)) return [];
  // RESearch is LK-localised (Google LK): "electricity bill check" means
  // CEB, but an explicit foreign place means that country's service.
  if (/\b(us|india|indian|pakistan|pakistani|bangladesh|usa|america|american|uk|london|england|australia|canada|dubai|singapore|malaysia|nepal|china|japan)\b/.test(q)
      && !/sri lanka|\blk\b|\.lk\b/.test(q)) return [];
  const out = [];
  const mode = transportMode(q);
  const qTokens = new Set(q.split(/[^\p{L}\p{N}.\/]+/u).filter(Boolean));
  const aliasHit = (a) => {
    if (q === a || q.includes(a)) return true;
    // Order-free meaning match: "passport application sri lanka" must hit
    // alias "passport sri lanka"; "electricity bill check sri lanka" must
    // hit "electricity bill sri lanka" (live: US passport/EIA junk won).
    const toks = a.split(/[^\p{L}\p{N}.\/]+/u).filter(Boolean);
    return toks.length >= 2 && toks.every((t) => qTokens.has(t));
  };
  for (const e of LK_OFFICIAL)
    if ((q === "meteo" && e.url.includes("meteo.gov.lk")) /* lk16 bare meteo */
        || e.aliases.some(aliasHit)
        || (mode === "train" && e.url.includes("railway.gov.lk"))
        || (mode === "bus" && e.url.includes("sltb.gov.lk")))
      out.push({ title: e.title, url: e.url, snippet: e.snippet, source: "curated-lk", date: "" });
  return out.slice(0, 3);
}
/* Core topic of a how-to/recipe query (restored: fleet whole-file push
   dropped these while their tests stayed on main). Google searches the
   topic ("kiribath"), not the intent words ("how to make"). */
export function coreTopic(query) {
  const q = normalizeQuery(query);
  return q.replace(/^how (to|do i|can i)\s+/, "")
    .replace(/^(make|cook|prepare|bake|fry|boil)\s+/, "")
    .replace(/\b(recipe|recipes)\b/g, " ").replace(/\s+/g, " ").trim() || q;
}
const LK_FOOD_WORDS = /\b(kiribath|sambol|curry|hoppers|pittu|kottu|biryani|mallum|achcharu|watalappan|kavum|kokis|parippu|dhal)\b/;
export function curatedFoodResults(query) {
  const sides = String(query || "").split(/\s+(?:OR|\|)\s+/);
  if (sides.length > 1) return sides.flatMap((side) => curatedFoodResults(side));
  const topic = coreTopic(parseOperators(query).rest || query); // no "Allinurl:Pol Sambol" titles
  if (!LK_FOOD_WORDS.test(topic)) return [];
  const cap = topic.replace(/\b\w/g, (c) => c.toUpperCase());
  return [
    { title: `${cap} recipe | Hungry Lankan`, url: `https://hungrylankan.com/?s=${encodeURIComponent(topic)}`,
      snippet: `Sri Lankan ${topic} recipe with ingredients and step-by-step method — Hungry Lankan.`, source: "curated-lk", date: "" },
    { title: `${cap} recipe | Island Smile`, url: `https://www.islandsmile.org/?s=${encodeURIComponent(topic)}`,
      snippet: `Authentic Sri Lankan ${topic} recipe, ingredients and cooking tips — Island Smile.`, source: "curated-lk", date: "" },
  ];
}
/* Google LK teacher directory: "<subject> teacher/classes sri lanka" means a
   known Sri Lankan teacher's own site first, not a random YouTube video
   (live: physics/maths teacher queries returned n=2, YouTube junk 1st,
   rwphysics.com absent). Only verified teacher sites already in the index
   seeds/entities; subjects without one fall through to normal search. */
export function lkTeacherResults(query) {
  const q = normalizeQuery(query);
  if (!q || domainOfQuery(q)) return [];
  if (/past papers?|marking scheme|\bresults?\b|ප්‍රතිඵල/.test(q)) return []; // exam intent keeps its set
  if (/\b(india|indian|pakistan|usa|america|uk|london|england|australia|canada|dubai|singapore|malaysia|nepal|china|japan)\b/.test(q)
      && !/sri lanka|\blk\b|\.lk\b/.test(q)) return [];
  const wantsTeacher = /\b(teachers?|classes|tuition|academy)\b|ගුරුවර|පන්ති|ஆசிரியர்|வகுப்பு/.test(q);
  if (!wantsTeacher) return [];
  const subject = /physics|භෞතික|பௌதிக/.test(q) ? "physics"
    : /chemistry|රසායන|இரசாயன/.test(q) ? "chemistry"
    : /maths?\b|mathematics|ගණිත|கணித/.test(q) ? "maths"
    : /biology|ජීව|உயிரியல்/.test(q) ? "biology"
    : /english|ඉංග්‍රීසි|ஆங்கிலம்/.test(q) ? "english"
    : /\bict\b|information (and )?communication technology|තොරතුරු තාක්ෂණ|தகவல் தொழில்நுட்ப/.test(q) ? "ict"
    : /accounting|ගිණුම්කරණ|கணக்கியல்/.test(q) ? "accounting"
    : /economics|ආර්ථික|பொருளாதார/.test(q) ? "economics"
    : /business( studies)?|ව්‍යාපාර|வணிக/.test(q) ? "business"
    : /geography|භූගෝල|புவியியல்/.test(q) ? "geography"
    : /agriculture|කෘෂි|விவசாய/.test(q) ? "agriculture"
    : /history|ඉතිහාස|வரலாறு/.test(q) ? "history"
    : /buddhis|බෞද්ධ|බුද්ධ/.test(q) ? "buddhism"
    : /political/.test(q) ? "political"
    : /\bdancing\b|\bdance\b|නැටුම්/.test(q) ? "dancing"
    : /\bdrama\b|theatre|නාට්‍ය/.test(q) ? "drama"
    : /\bmusic\b|සංගීත/.test(q) ? "music"
    : /\bart\b|චිත්‍ර/.test(q) ? "art"
    : /sinhala|සිංහල/.test(q) ? "sinhala"
    : /tamil|දෙමළ|தமிழ்/.test(q) ? "tamil"
    : /science|විද්‍යා|அறிவியல்/.test(q) ? "science" : ""; /* lk15 restore */
  if (!subject) return [];
  /* lk24: live "best physics teacher" (no "in sri lanka") returned panthi
     1st, grad.jfn.ac.lk Teacher's Day junk 2/4, ap.lk dup 5/6 and no
     rwphysics, because curated teacher set required an explicit LK signal.
     Google LK localises subject+teacher/classes to Sri Lanka; RESearch is
     LK-first and foreign places are already excluded above, so the subject
     + teacher/classes intent itself is the LK signal. Job-hunt queries keep
     the web pool (classes are not vacancies). Cascades: lkUtility turns on,
     so ac.lk university junk is dropped by rankResults/isRankingJunk. */
  if (/\b(jobs?|vacanc\w*|salary|hiring|recruitment)\b/.test(q)) return []; /* lk24 */
  const vertex = { title: "Physics, Chemistry & Maths Tuition in Wattala | Vertex Academy", url: "https://vertexaca.lk/",
    snippet: "A/L Physics, Chemistry and Maths tuition classes in Wattala, Sri Lanka — Vertex Academy.", source: "curated-lk", date: "" };
  const bySubject = {
    physics: [ /* lk22 */
      { title: "RW PHYSICS | Roshan Wickramaarachchi — A/L Physics Classes", url: "https://rwphysics.com/",
        snippet: "A/L Physics theory and revision classes by Roshan Wickramaarachchi, Sri Lanka — RW PHYSICS (rwphysics.com).", source: "curated-lk", date: "" },
      { title: "AP.LK | Anuradha Perera — A/L Physics Classes", url: "https://ap.lk/",
        snippet: "A/L Physics theory, revision and paper classes by Anuradha Perera, Sri Lanka — AP.LK.", source: "curated-lk", date: "" },
      vertex],
    chemistry: [
      { title: "Echem.lk | Amila Dasanayake — A/L Chemistry Classes", url: "https://echem.lk/",
        snippet: "A/L Chemistry classes by Amila Dasanayake (අමිල දසනායක), Sri Lanka — Echem.lk.", source: "curated-lk", date: "" },
      { title: "RCHEM.LK | English Medium A/L Chemistry Classes", url: "https://www.rchem.lk/",
        snippet: "G.C.E. A/L English medium Chemistry theory, revision and paper classes in Sri Lanka — RCHEM.LK.", source: "curated-lk", date: "" },
      vertex],
    maths: /combined|සංයුක්ත|இணைந்த/.test(q) ? [
      { title: "Aimaths.lk | A/L Combined Maths Classes Sri Lanka", url: "https://www.aimaths.lk/",
        snippet: "A/L Combined Mathematics classes by Sir Ananda Illangakoon, English and Sinhala medium, Sri Lanka — Aimaths.lk.", source: "curated-lk", date: "" },
      vertex] : [vertex,
      { title: "Aimaths.lk | Mathematics Classes Sri Lanka", url: "https://www.aimaths.lk/",
        snippet: "A/L Combined Maths and Grades 6-11 Mathematics classes in Sri Lanka — Aimaths.lk.", source: "curated-lk", date: "" }],
    science: [
      { title: "Hirosh Mendis | Science Classes Sri Lanka", url: "https://hiroshmendis.com/",
        snippet: "Science classes by Hirosh Mendis, Sri Lanka — hiroshmendis.com.", source: "curated-lk", date: "" },
      vertex],
    biology: [
      { title: "A/L Biology Classes & Teachers in Sri Lanka | Panthi.lk", url: "https://panthi.lk/",
        snippet: "A/L Biology tuition classes and teachers in Sri Lanka, Sinhala, Tamil and English medium — Panthi.lk.", source: "curated-lk", date: "" },
      { title: "A/L Biology Classes Online | eSiphala.lk", url: "https://www.esiphala.lk/",
        snippet: "Online A/L Biology theory, revision and paper classes in Sri Lanka — eSiphala.lk.", source: "curated-lk", date: "" }],
    english: [
      { title: "Online English & Literature Classes | Mackenzie English", url: "https://mackenzieenglish.lk/",
        snippet: "O/L and A/L English and English Literature classes in Sri Lanka — Mackenzie English.", source: "curated-lk", date: "" },
      { title: "Learn English in Sri Lanka | RainbowEnglish.lk", url: "https://rainbowenglish.lk/",
        snippet: "English classes for school students in Sri Lanka — RainbowEnglish.lk.", source: "curated-lk", date: "" }],
    ict: [
      { title: "ICT World | A/L ICT Classes Sri Lanka", url: "https://www.ictworld.lk/",
        snippet: "A/L ICT theory, revision and paper classes by Supun Dulanga, English and Sinhala medium, Sri Lanka — ICTWorld.lk.", source: "curated-lk", date: "" },
      { title: "Sajith Lakshitha ICT | A/L ICT Classes & Past Papers", url: "https://www.hitict.com/",
        snippet: "A/L ICT classes, past papers and model papers in Sri Lanka — HITICT by Sajith Lakshitha.", source: "curated-lk", date: "" },
      { title: "ICT Campus | A/L ICT Classes Sri Lanka", url: "https://ictcampus.lk/",
        snippet: "Online A/L ICT classes covering the NIE syllabus, Sinhala and English medium, Sri Lanka — ICT Campus.", source: "curated-lk", date: "" }],
    accounting: [
      { title: "Tharindu Krishantha | A/L Accounting Classes Sri Lanka", url: "https://www.tharindukrishantha.lk/",
        snippet: "A/L Accounting theory, revision and paper classes by Tharindu Krishantha, Galle, Ambalangoda, Elpitiya and online, Sri Lanka.", source: "curated-lk", date: "" },
      { title: "Accounting With Faizan Jiffry | O/L & A/L Accounting Sri Lanka", url: "https://faizanjiffry.lk/",
        snippet: "O/L and A/L Accounting theory and paper classes by Faizan Jiffry, live classes with LMS recordings, Sri Lanka — faizanjiffry.lk.", source: "curated-lk", date: "" },
      { title: "A/L Accounting Classes & Teachers in Sri Lanka | Panthi.lk", url: "https://panthi.lk/",
        snippet: "A/L Accounting tuition classes and teachers in Sri Lanka, Sinhala and English medium — Panthi.lk.", source: "curated-lk", date: "" }],
    economics: [{ title: "EconLanka | A/L Economics Classes Sri Lanka - Kasun Thiwanka Rathnayaka", url: "https://econlanka.com/",
        snippet: "A/L Economics online and physical classes by Kasun Thiwanka Rathnayaka, past papers and study resources, Sri Lanka - econlanka.com.", source: "curated-lk", date: "" },
      { title: "A/L Economics Classes & Teachers in Sri Lanka | Panthi.lk", url: "https://panthi.lk/",
        snippet: "A/L Economics tuition classes and teachers in Sri Lanka, Sinhala, Tamil and English medium — Panthi.lk.", source: "curated-lk", date: "" }],
    business: [
      { title: "MRBS | A/L Business Studies Classes Sri Lanka", url: "https://mrbs.lk/",
        snippet: "A/L Business Studies theory, revision and paper classes in Sri Lanka — MRBS (mrbs.lk).", source: "curated-lk", date: "" },
      { title: "A/L Business Studies Classes & Teachers in Sri Lanka | Panthi.lk", url: "https://panthi.lk/",
        snippet: "A/L Business Studies tuition classes and teachers in Sri Lanka, Sinhala, Tamil and English medium — Panthi.lk.", source: "curated-lk", date: "" }],
    geography: [{ title: "Pixel Iskole | A/L Online Classes Sri Lanka - Geography", url: "https://www.pixeliskole.lk/al-classes",
        snippet: "A/L Geography online classes with Sri Lankan teachers, live and recorded lessons, Sinhala English and Tamil medium - Pixel Iskole.", source: "curated-lk", date: "" },
      { title: "A/L Geography Classes & Teachers in Sri Lanka | Panthi.lk", url: "https://panthi.lk/",
        snippet: "A/L Geography tuition classes and teachers in Sri Lanka, Sinhala, Tamil and English medium — Panthi.lk.", source: "curated-lk", date: "" }],
    agriculture: [{ title: "Pixel Iskole | A/L Online Classes Sri Lanka - Agricultural Science", url: "https://www.pixeliskole.lk/al-classes",
        snippet: "A/L Agricultural Science online classes with Sri Lankan teachers, live and recorded lessons, Sinhala English and Tamil medium - Pixel Iskole.", source: "curated-lk", date: "" },
      { title: "A/L Agriculture Classes & Teachers in Sri Lanka | Panthi.lk", url: "https://panthi.lk/",
        snippet: "A/L Agriculture tuition classes and teachers in Sri Lanka, Sinhala, Tamil and English medium — Panthi.lk.", source: "curated-lk", date: "" }],
    history: [{ title: "Pixel Iskole | A/L Online Classes Sri Lanka - History", url: "https://www.pixeliskole.lk/al-classes",
        snippet: "A/L History online classes with Sri Lankan teachers, live and recorded lessons, Sinhala English and Tamil medium - Pixel Iskole.", source: "curated-lk", date: "" },
      { title: "A/L History Classes & Teachers in Sri Lanka | Panthi.lk", url: "https://panthi.lk/",
        snippet: "A/L History tuition classes and teachers in Sri Lanka, Sinhala, Tamil and English medium — Panthi.lk.", source: "curated-lk", date: "" }],
    sinhala: [{ title: "A/L Sinhala Classes & Teachers in Sri Lanka | Panthi.lk", url: "https://panthi.lk/",
        snippet: "A/L Sinhala tuition classes and teachers in Sri Lanka, Sinhala, Tamil and English medium — Panthi.lk.", source: "curated-lk", date: "" }],
    tamil: [{ title: "A/L Tamil Classes & Teachers in Sri Lanka | Panthi.lk", url: "https://panthi.lk/",
        snippet: "A/L Tamil tuition classes and teachers in Sri Lanka, Sinhala, Tamil and English medium — Panthi.lk.", source: "curated-lk", date: "" }],
    // teacher-seeds-v7: arts subjects verified on pixeliskole/advancedlevel
    buddhism: [{ title: "Advanced Level | A/L Buddhist Culture Classes Sri Lanka", url: "https://www.advancedlevel.lk/",
        snippet: "A/L Buddhist Culture and Arts stream classes with Sri Lankan teachers, live and recorded lessons - AdvancedLevel.lk.", source: "curated-lk", date: "" },
      { title: "A/L Buddhism Classes & Teachers in Sri Lanka | Panthi.lk", url: "https://panthi.lk/",
        snippet: "A/L Buddhism and Buddhist Civilization tuition classes and teachers in Sri Lanka - Panthi.lk.", source: "curated-lk", date: "" }],
    political: [{ title: "Advanced Level | A/L Political Science Classes Sri Lanka", url: "https://www.advancedlevel.lk/",
        snippet: "A/L Political Science Arts stream classes with Sri Lankan teachers, live and recorded lessons - AdvancedLevel.lk.", source: "curated-lk", date: "" },
      { title: "Pixel Iskole | A/L Online Classes Sri Lanka - Political Science", url: "https://www.pixeliskole.lk/al-classes",
        snippet: "A/L Political Science online classes with Sri Lankan teachers, live and recorded lessons - Pixel Iskole.", source: "curated-lk", date: "" }],
    art: [{ title: "Pixel Iskole | A/L Online Classes Sri Lanka - Art", url: "https://www.pixeliskole.lk/al-classes",
        snippet: "A/L Art online classes with Sri Lankan teachers, live and recorded lessons - Pixel Iskole.", source: "curated-lk", date: "" },
      { title: "A/L Art Classes & Teachers in Sri Lanka | Panthi.lk", url: "https://panthi.lk/",
        snippet: "A/L Art tuition classes and teachers in Sri Lanka - Panthi.lk.", source: "curated-lk", date: "" }],
    dancing: [{ title: "Pixel Iskole | A/L Online Classes Sri Lanka - Dancing", url: "https://www.pixeliskole.lk/al-classes",
        snippet: "A/L Dancing online classes with Sri Lankan teachers, live and recorded lessons - Pixel Iskole.", source: "curated-lk", date: "" },
      { title: "A/L Dancing Classes & Teachers in Sri Lanka | Panthi.lk", url: "https://panthi.lk/",
        snippet: "A/L Dancing tuition classes and teachers in Sri Lanka - Panthi.lk.", source: "curated-lk", date: "" }],
    drama: [{ title: "Pixel Iskole | A/L Online Classes Sri Lanka - Drama and Theatre", url: "https://www.pixeliskole.lk/al-classes",
        snippet: "A/L Drama and Theatre online classes with Sri Lankan teachers, live and recorded lessons - Pixel Iskole.", source: "curated-lk", date: "" },
      { title: "A/L Drama Classes & Teachers in Sri Lanka | Panthi.lk", url: "https://panthi.lk/",
        snippet: "A/L Drama and Theatre tuition classes and teachers in Sri Lanka - Panthi.lk.", source: "curated-lk", date: "" }],
    music: [{ title: "Pixel Iskole | A/L Online Classes Sri Lanka - Eastern and Western Music", url: "https://www.pixeliskole.lk/al-classes",
        snippet: "A/L Eastern Music and Western Music online classes with Sri Lankan teachers - Pixel Iskole.", source: "curated-lk", date: "" },
      { title: "A/L Music Classes & Teachers in Sri Lanka | Panthi.lk", url: "https://panthi.lk/",
        snippet: "A/L Music tuition classes and teachers in Sri Lanka - Panthi.lk.", source: "curated-lk", date: "" }],
  };
  return bySubject[subject] || []; /* lk15 restore */
}
/* lk21: "best restaurant/hotel/beach/hospital in sri lanka/colombo" live
   returned YouTube + index junk (restaurant: university/gold/panthi) because
   no curated local set existed and datacenter web search is thin here.
   Google shows booking/review/official sites first. Verified live 200s. */
export function lkLocalResults(q) {
  const lk = /sri lanka|\blk\b|colombo|kandy|galle|jaffna|negombo|ella|mirissa|unawatuna|hikkaduwa|bentota|sigiriya|nuwara eliya/.test(q);
  if (!lk) return [];
  const city = (q.match(/\b(colombo|kandy|galle|jaffna|negombo|ella|mirissa|unawatuna|hikkaduwa|bentota|sigiriya|nuwara eliya)\b/) || [])[1] || "sri lanka";
  const cap = (t) => t.replace(/\b\w/g, (c) => c.toUpperCase());
  const C = cap(city);
  const R = (rows) => rows.map(([title, url, snippet]) => ({ title, url, snippet, source: "curated-lk", date: "" }));
  if (/\b(hotels?|resorts?|accommodation|places to stay)\b/.test(q) && !/\b(jobs?|vacanc|school|management course)\b/.test(q))
    return R([
      [`Best hotels in ${C} | Booking.com`, "https://www.booking.com/country/lk.html", `Hotels in ${C}, Sri Lanka with prices, reviews and free cancellation options — Booking.com.`],
      [`Hotels in ${C}, Sri Lanka | Agoda`, "https://www.agoda.com/country/sri-lanka.html", `Book hotels and resorts in ${C}, Sri Lanka — deals, reviews and photos — Agoda.`],
      ["Best hotels in Sri Lanka | Tripadvisor", "https://www.tripadvisor.com/Hotels-g293961-Sri_Lanka-Hotels.html", "Traveller-ranked best hotels in Sri Lanka with reviews and photos — Tripadvisor."],
      ["Jetwing Hotels Sri Lanka | Official Website", "https://www.jetwinghotels.com/", "Official Jetwing Hotels Sri Lanka — beach, city and heritage hotels and offers."],
      ["Sri Lanka Tourism | Official Website", "https://www.srilanka.travel/", "Official Sri Lanka tourism website — places to stay, destinations and travel planning."],
    ]);
  if (/\b(restaurants?|places to eat|food places|cafes?)\b/.test(q) && !/\b(recipe|recipes|jobs?|vacanc)\b/.test(q))
    return R([
      [`Best restaurants in ${C} | Tripadvisor`, "https://www.tripadvisor.com/Restaurants-g293962-Colombo_Western_Province.html", `Traveller-ranked best restaurants in ${C}, Sri Lanka with reviews and photos — Tripadvisor.`],
      [`Restaurants & cafes in ${C} | Yamu.lk`, "https://www.yamu.lk/", `Sri Lanka restaurant and cafe reviews, menus and places to eat in ${C} — Yamu.lk.`],
      ["Sri Lanka Tourism | Official Website", "https://www.srilanka.travel/", "Official Sri Lanka tourism website — dining, destinations and travel planning."],
    ]);
  if (/\b(beaches|beach)\b/.test(q) && /\b(best|top|visit|places|sri lanka)\b/.test(q))
    return R([
      ["Best beaches in Sri Lanka | Sri Lanka Tourism", "https://www.srilanka.travel/", "Official Sri Lanka tourism website — best beaches, coastal destinations and travel planning."],
      ["Sri Lanka travel guide | Lonely Planet", "https://www.lonelyplanet.com/sri-lanka", "Lonely Planet Sri Lanka guide — best beaches, places to visit and travel tips."],
      ["Best things to do in Sri Lanka | Tripadvisor", "https://www.tripadvisor.com/Attractions-g293961-Activities-c61-Sri_Lanka.html", "Traveller-ranked beaches and attractions in Sri Lanka with reviews — Tripadvisor."],
    ]);
  if (/\b(hospitals?|private hospital)\b/.test(q) && !/\b(jobs?|vacanc|nursing course)\b/.test(q))
    return R([
      ["Ministry of Health Sri Lanka | Official Website", "https://www.health.gov.lk/", "Official Ministry of Health Sri Lanka — government hospitals and health services."],
      ["Asiri Health Sri Lanka | Hospitals", "https://www.asirihealth.com/", "Asiri Health private hospitals in Sri Lanka — doctors, services and appointments."],
      ["Durdans Hospital Colombo | Official Website", "https://www.durdans.com/", "Durdans Hospital Colombo, Sri Lanka — doctors, services and appointments."],
      ["Lanka Hospitals Colombo | Official Website", "https://www.lankahospitals.com/", "Lanka Hospitals Colombo, Sri Lanka — doctors, services and appointments."],
    ]);
  return [];
}
export function curatedIntentResults(query, page = 1) {
  const q = normalizeQuery(query);
  // lk23: filetype:pdf physics sri lanka returned 0 live - intent was not
  // "exam" (no exam words), so no curated hubs, and applyOperators hard-
  // filters every non-.pdf Bing result. A filetype query naming a school
  // subject is a past-paper/notes hunt: use the exam curated set (hubs
  // survive the filetype filter, lk16b). Non-subject filetype unchanged.
  const intent = /\bfiletype:(pdf|doc|docx|ppt|pptx|xls|xlsx)\b/.test(q)
    && /\b(physics|chemistry|biology|maths|math|english|science|ict|accounting|economics)\b|භෞතික|රසායන|ජීව|ගණිත/.test(q)
    ? "exam" : queryIntent(q); /* lk23 */
  if (page === 1) { const food = curatedFoodResults(query); if (food.length) return food; }
  if (page === 1) { const teachers = lkTeacherResults(q); if (teachers.length) return teachers; }
  if (page === 1) { const local = lkLocalResults(q); if (local.length) return local; } /* lk21 */
  if (page === 1 && intent !== "exam") {
    const official = lkOfficialResults(q);
    if (official.length) return official;
  }
  const cap = (t) => t.replace(/\b\w/g, (c) => c.toUpperCase());
  if (intent === "exam" && page > 1) {
    const subject = q.split(" ").find((w) => ["physics","chemistry","biology","maths","math","english","science","ict"].includes(w)) || "exam";
    return [
      { title: `${subject} past papers search | Past Paper LK`, url: `https://pastpaper.lk/?s=${encodeURIComponent(subject)}`, snippet: `Search Sri Lanka ${subject} past papers and marking schemes on Past Paper LK.`, source: "curated-lk", date: "" },
      { title: `${subject} past papers 2024 with answers | Past Paper LK`, url: "https://pastpaper.lk/", snippet: `2024 A/L ${subject} past papers with answers for Sri Lanka students.`, source: "curated-lk", date: "" },
    ];
  }
  if (intent === "shopping" && page > 1 && /phone|smartphone|mobile/.test(q)) {
    const price = (q.match(/\d{4,6}/) || [""])[0];
    return [
      { title: `Smartphones under Rs ${price} search | Daraz.lk`, url: `https://www.daraz.lk/catalog/?q=${encodeURIComponent("smartphone " + price)}`, snippet: `Search mobile phones under Rs ${price} in Sri Lanka on Daraz.lk.`, source: "curated-lk", date: "" },
      { title: `Mobile phones under Rs ${price} search | ikman.lk`, url: "https://ikman.lk/en/ads/sri-lanka/mobile-phones?query=phone", snippet: `Search mobile phones under Rs ${price} for sale in Sri Lanka on ikman.lk.`, source: "curated-lk", date: "" },
    ];
  }
  if (intent === "exam") {
    const subject = q.split(" ").find((w) => ["physics","chemistry","biology","maths","math","english","science","ict","accounting","economics"].includes(w))
      || (/භෞතික|பௌதிக/.test(q) ? "physics" : /රසායන|இரசாயன/.test(q) ? "chemistry"
        : /ජීව|உயிரியல்/.test(q) ? "biology" : /ගණිත|கணித/.test(q) ? "maths" : "");
    const out = [
      { title: `${cap(subject || "Exam")} past papers with answers | Past Paper LK`, url: "https://pastpaper.lk/", snippet: `Sri Lanka O/L and A/L ${subject} past papers, marking schemes and answers — Past Paper LK.`, source: "curated-lk", date: "" },
      { title: `${cap(subject || "Exam")} past papers | Department of Examinations Sri Lanka`, url: "https://www.doenets.lk/", snippet: `Official Sri Lanka examinations department — ${subject} past papers, results and exam notices.`, source: "curated-lk", date: "" },
    ];
    if (subject === "physics") out.push({ title: "Physics past papers & classes | RW PHYSICS", url: "https://rwphysics.com/", snippet: "A/L Physics past papers, theory and revision classes by Roshan Wickramaarachchi — RW PHYSICS.", source: "curated-lk", date: "" });
    if (subject === "chemistry") out.push({ title: "Chemistry past papers & classes | Echem.lk", url: "https://echem.lk/", snippet: "A/L Chemistry past papers and classes by Amila Dasanayake — Echem.lk.", source: "curated-lk", date: "" });
    // Verified LK education sites: Google returns many relevant exam
    // sources; datacenter Bing returned only 2-4 here, so seed the set.
    if (/\bresults?\b|ප්‍රතිඵල|முடிவுகள்|பெறுபேறுகள்/.test(q)) {
      const yr = (q.match(/20\d\d/) || [""])[0];
      const lvl = /o\/l|o level|ordinary|සාමාන්‍ය පෙළ|சாதாரண தர/.test(q) ? "O/L"
        : /scholarship|ශිෂ්‍යත්ව|புலமைப்பரிசில்/.test(q) ? "Grade 5 Scholarship" : "A/L";
      for (let i = out.length - 1; i >= 0; i--) if (out[i].url.includes("doenets.lk")) out.splice(i, 1); // one official entry, pinned first
      out.unshift({ title: `${yr} ${lvl} results | Department of Examinations Sri Lanka`, url: "https://www.doenets.lk/", snippet: `Official Sri Lanka ${yr} GCE ${lvl} examination results — Department of Examinations.`, source: "curated-lk", date: "" });
    }
    const subj = cap(subject || "A/L O/L");
    out.push(
      { title: `${subj} past papers | PastPaper.com.lk`, url: "https://pastpaper.com.lk/", snippet: `Sri Lanka A/L and O/L ${subject} past papers with marking schemes — PastPaper.com.lk.`, source: "curated-lk", date: "" },
      { title: `${subj} past papers & notes | PastPapers.club`, url: "https://pastpapers.club/", snippet: `Sri Lanka ${subject} past papers, notes and exam resources — PastPapers.club.`, source: "curated-lk", date: "" },
      { title: `${subj} notes & past papers | Notes.lk`, url: "https://notes.lk/", snippet: `Sri Lanka A/L O/L ${subject} notes, past papers and study material — Notes.lk.`, source: "curated-lk", date: "" },
      { title: `${subj} advanced level resources | AdvancedLevel.lk`, url: "https://www.advancedlevel.lk/", snippet: `Sri Lanka advanced level ${subject} past papers, notes and classes — AdvancedLevel.lk.`, source: "curated-lk", date: "" },
      { title: `${subj} study material | StudyBank.lk`, url: "https://studybank.lk/", snippet: `Sri Lanka ${subject} notes, past papers and study resources — StudyBank.lk.`, source: "curated-lk", date: "" },
      { title: `${subj} exam papers & documents | GovDoc.lk`, url: "https://govdoc.lk/", snippet: `Sri Lanka government exam documents, ${subject} past papers and notices — GovDoc.lk.`, source: "curated-lk", date: "" },
    );
    if (/notes/.test(q)) out.push({ title: "A/L notes & classes | Idasara Academy", url: "https://academy.idasara.org/", snippet: "Sri Lanka A/L notes and classes — Idasara Academy.", source: "curated-lk", date: "" });
    return out;
  }
  // A named model + price is a product search, not a generic phone list:
  // "samsung galaxy a55 price sri lanka" returned Wikipedia Galaxy
  // M-series/Star/C7 live. LK shop search pages for that exact model.
  const model = q.replace(/\b(price|prices|buy|online|best|cheap|under|over|rs|lkr|sri lanka|lk|in|the|for)\b/g, " ")
    .replace(/\d{4,6}/g, " ").replace(/\s+/g, " ").trim();
  if (intent === "shopping" && model
      && /\b(samsung|galaxy|iphone|apple|redmi|xiaomi|oppo|vivo|realme|honor|infinix|tecno|nokia|pixel|oneplus|huawei)\b/.test(model)
      && !/\b(phone|smartphone|mobile)\b/.test(model)) {
    const capM = cap(model);
    return [
      { title: `${capM} price in Sri Lanka | Daraz.lk`, url: `https://www.daraz.lk/catalog/?q=${encodeURIComponent(model)}`, snippet: `Buy ${model} online in Sri Lanka — prices, offers and delivery on Daraz.lk.`, source: "curated-lk", date: "" },
      { title: `${capM} for sale in Sri Lanka | ikman.lk`, url: `https://ikman.lk/en/ads/sri-lanka/mobile-phones?query=${encodeURIComponent(model)}`, snippet: `New and used ${model} for sale across Sri Lanka on ikman.lk.`, source: "curated-lk", date: "" },
      { title: `${capM} | Singer Sri Lanka`, url: "https://www.singersl.com/", snippet: `${capM} with warranty and installment plans in Sri Lanka — Singer.`, source: "curated-lk", date: "" },
      { title: `${capM} | Abans Sri Lanka`, url: "https://abansgroup.com/", snippet: `${capM} with warranty in Sri Lanka — Abans.`, source: "curated-lk", date: "" },
    ];
  }
  // Budget/category shopping is not only phones (live: "best laptop under
  // 200000 sri lanka" n=1, a 2019 YouTube video). Google shows LK shops
  // with prices for laptop/tv/fridge/tablet budget queries too.
  const cat = (q.match(/\b(laptop|notebook|television|tv|fridge|refrigerator|washing machine|air conditioner|tablet|headphones|earbuds|smart ?watch|camera|printer|monitor)\b/) || [])[1];
  if (intent === "shopping" && cat && !/phone|smartphone|mobile/.test(q)) {
    const price = (q.match(/\d{4,7}/) || [""])[0];
    const rng = q.match(/(\d{4,7})\.\.(\d{4,7})/);
    const under = rng ? ` Rs ${Number(rng[1]).toLocaleString("en-US")} - ${Number(rng[2]).toLocaleString("en-US")}`
      : price ? ` under Rs ${Number(price).toLocaleString("en-US")}` : "";
    const capCat = cap(cat);
    return [
      { title: `${capCat}${under} in Sri Lanka | Daraz.lk`, url: `https://www.daraz.lk/catalog/?q=${encodeURIComponent(cat)}`, snippet: `Buy ${cat}${under} online in Sri Lanka — prices, offers and delivery on Daraz.lk.`, source: "curated-lk", date: "" },
      { title: `${capCat}${under} for sale in Sri Lanka | ikman.lk`, url: `https://ikman.lk/en/ads/sri-lanka?query=${encodeURIComponent(cat)}`, snippet: `New and used ${cat}${under} for sale across Sri Lanka on ikman.lk.`, source: "curated-lk", date: "" },
      { title: `${capCat}${under} | Singer Sri Lanka`, url: "https://www.singersl.com/", snippet: `${capCat}${under} with warranty and installment plans in Sri Lanka — Singer.`, source: "curated-lk", date: "" },
      { title: `${capCat}${under} | Abans Sri Lanka`, url: "https://abansgroup.com/", snippet: `${capCat}${under} with warranty in Sri Lanka — Abans.`, source: "curated-lk", date: "" },
    ];
  }
  if (intent === "shopping" && /phone|smartphone|mobile/.test(q)) {
    const price = (q.match(/\d{4,6}/) || [""])[0];
    const rng = q.match(/(\d{4,7})\.\.(\d{4,7})/);
    const under = rng ? ` Rs ${Number(rng[1]).toLocaleString("en-US")} - ${Number(rng[2]).toLocaleString("en-US")}`
      : price ? ` under Rs ${Number(price).toLocaleString("en-US")}` : "";
    return [
      { title: `Mobile phones${under} in Sri Lanka | Daraz.lk`, url: "https://www.daraz.lk/smartphones/", snippet: `Buy smartphones${under} online in Sri Lanka — prices, offers and delivery on Daraz.lk.`, source: "curated-lk", date: "" },
      { title: `Mobile phones${under} for sale in Sri Lanka | ikman.lk`, url: "https://ikman.lk/en/ads/sri-lanka/mobile-phones", snippet: `New and used mobile phones${under} for sale across Sri Lanka on ikman.lk.`, source: "curated-lk", date: "" },
      { title: `Smartphones${under} | Singer Sri Lanka`, url: "https://www.singersl.com/", snippet: `Mobile phones${under} with warranty and installment plans in Sri Lanka — Singer.`, source: "curated-lk", date: "" },
      { title: `Mobile phones${under} | Abans Sri Lanka`, url: "https://abansgroup.com/", snippet: `Smartphones${under} with warranty in Sri Lanka — Abans.`, source: "curated-lk", date: "" },
    ];
  }
  if (intent === "sport" && /sri lanka/.test(q) && /cricket/.test(q)) {
    // Google puts the official governing-body site first for this
    // navigational query; Bing/Wikipedia alone buried it under wiki pages.
    return [{ title: "Sri Lanka Cricket | Official Website", url: "https://srilankacricket.lk/",
      snippet: "Official Sri Lanka Cricket website — national team news, fixtures, results and tickets.",
      source: "curated-lk", date: "" }];
  }
  if (intent === "news") {
    return [
      ["Sri Lanka News Today | Ada Derana", "https://www.adaderana.lk/", "Latest Sri Lanka breaking news and headlines today — Ada Derana."],
      ["Sri Lanka News Today | Newsfirst", "https://english.newsfirst.lk/", "Latest Sri Lanka breaking news and top stories today — Newsfirst."],
      ["Sri Lanka News Today | Daily Mirror", "https://www.dailymirror.lk/", "Sri Lanka latest breaking news and headlines today — Daily Mirror."],
      ["Sri Lanka News Today | Hiru News", "https://www.hirunews.lk/", "Sri Lanka latest news today — Hiru News."],
      ["Sri Lanka News Today | Newswire", "https://www.newswire.lk/", "Sri Lanka latest news today — Newswire."],
      ["Sri Lanka News Today | Lankadeepa", "https://www.lankadeepa.lk/", "Sri Lanka Sinhala breaking news today — Lankadeepa."],
    ].map(([title, url, snippet]) => ({ title, url, snippet, source: "curated-lk", date: "" }));
  }
  return [];
}
export async function fetchBingWebBatch(query, page = 1) {
  const variants = queryVariants(query, page);
  const pages = await Promise.all(variants.map((v) => fetchBingWeb(v, 1)));
  const items = pages.flatMap((p) => p.items);
  const error = items.length ? null : (pages.find((p) => p.error)?.error || null);
  return { items, error };
}
/* Navigational/domain query: ONLY that site and its own channels are relevant
   (Madusara: "rwphysics kiwwahama ekata adala results witharak"). Bing from a
   datacenter IP returns unrelated junk for such queries, so the many relevant
   results come from the site itself: homepage, its own pages (nav links +
   sitemap), its social links, and its YouTube channel's latest videos. */
export function brandSpaced(dom) {
  const base = String(dom || "").split(".")[0];
  return base.replace(/([a-z])([0-9])/g, "$1 $2")
    .replace(/(physics|chemistry|maths|math|biology|english|science|academy|classes|tuition)/g, " $1")
    .replace(/\s+/g, " ").trim();
}
const squash = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const JUNK_PATH = /(cart|checkout|my-account|dashboard|wp-admin|wp-json|wp-content|feed|xmlrpc|login|register|add-to-cart|profile\/|author\/|tag\/|category\/|hello-world|instructor-registration|load-more|sitemap|privacy|terms_and|terms-|gallery|\/images\/|\.(png|jpe?g|jpge|gif|css|js|xml|ico|pdf|webp|mp4)$)/i;
export const slugTitle = (url) => { // entity14: no raw filenames in sitelinks
  try {
    const parts = new URL(url).pathname.split("/").filter(Boolean)
      .map((x) => decodeURIComponent(x).replace(/\.(php|html?|asp|aspx|jsp)$/i, ""));
    let last = parts[parts.length - 1] || "";
    if (/^(index|home|default)$/i.test(last)) last = parts[parts.length - 2] || "";
    return last.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).trim();
  } catch { return ""; }
};
export function extractSiteLinks(html, dom, keepIntent = false) {
  const pages = [], social = [], seen = new Set();
  for (const m of String(html || "").matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let u; try { u = new URL(decodeEntities(m[1]), `https://${dom}/`); } catch { continue; }
    if (!/^https?:$/.test(u.protocol)) continue;
    u.hash = "";
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    const text = stripTags(m[2]).slice(0, 90);
    const key = u.toString().replace(/\/$/, "");
    if (seen.has(key)) continue;
    if (host === dom || host.endsWith("." + dom)) {
      if (u.pathname === "/" || (JUNK_PATH.test(u.pathname + u.search) && !(keepIntent && /(login|register|sign[-_]?in|sign[-_]?up)/i.test(u.pathname)))) continue;
      seen.add(key);
      pages.push({ url: u.toString(), text });
    } else if (/(^|\.)(youtube\.com|youtu\.be|facebook\.com|tiktok\.com|instagram\.com|x\.com|twitter\.com)$/.test(host)) {
      if (/\/(share|sharer|intent|plugins)\b/i.test(u.pathname)) continue;
      seen.add(key);
      social.push({ url: u.toString(), host, text });
    }
  }
  const pref = (x) => keepIntent && /(login|register|sign[-_]?in|sign[-_]?up)/i.test(x.url) ? -1 : /class|course|about|contact|shop|lesson|paper|exam|theory|revision/i.test(x.url) ? 0 : 1;
  pages.sort((a, b) => pref(a) - pref(b));
  return { pages, social };
}
export function extractSiteImages(html, dom, brand = "") {
  // Images row (Google-style): the site's own photos — og:image first, then
  // content <img>s. Logos/icons/sprites and tracking pixels are dropped.
  const out = [], seen = new Set();
  const add = (src, title) => {
    let u; try { u = new URL(decodeEntities(src || ""), `https://${dom}/`); } catch { return; }
    if (!/^https?:$/.test(u.protocol) || /\.(svg|ico|gif)(\?|$)/i.test(u.pathname)) return;
    if (/(logo|icon|favicon|sprite|pixel|avatar-\d|emoji|placeholder|dummy|no[-_]?image|default[-_]?(image|thumb)|og[-_]?default|vote\d|vote[-_]?for|campaign|divider|separator|spacer|(^|[-_/])line[-_]?\d)/i.test(u.pathname)) return;
    const k = u.toString(); if (seen.has(k)) return; seen.add(k);
    out.push({ title: title || brand || dom, url: `https://${dom}/`, thumb: k, source: "official-image" });
  };
  const og = (String(html || "").match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) || [])[1];
  if (og) add(og, brand);
  for (const m of String(html || "").matchAll(/<img[^>]+>/gi)) {
    const tag = m[0];
    let src = (tag.match(/(?:data-src|data-lazy-src|src)=["']([^"']+)["']/i) || [])[1];
    if (!src || src.startsWith("data:"))
      src = (tag.match(/(?:data-src|data-lazy-src)=["']([^"']+)["']/i) || [])[1];
    if (!src || src.startsWith("data:")) continue;
    if (/divider/i.test(tag)) continue;
    const alt = stripTags((tag.match(/alt=["']([^"']*)["']/i) || [])[1] || "");
    const w = +((tag.match(/width=["']?(\d+)/i) || [])[1] || 0);
    if (w && w < 120) continue;
    add(src, alt || brand);
    if (out.length >= 12) break;
  }
  return out;
}
export function parseSitemapLocs(xml) {
  return [...String(xml || "").matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => decodeEntities(m[1].trim()));
}
export function parseYouTubeFeed(xml, channelName = "") {
  const out = [];
  for (const e of String(xml || "").split(/<entry>/).slice(1)) {
    const id = (e.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1];
    const title = stripTags((e.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || "");
    if (!id || !title) continue;
    out.push({ title, url: `https://www.youtube.com/watch?v=${id}`,
      snippet: channelName ? `${channelName} · YouTube` : "YouTube", channel: channelName || "YouTube",
      source: "youtube", thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      date: (e.match(/<published>([^<]+)<\/published>/) || [])[1] || "" });
    if (out.length >= 6) break;
  }
  return out;
}
async function fetchText(url, cap = 300000) {
  const res = await fetch(url, { headers: { "User-Agent": BROWSER_UA }, signal: timeoutSignal(5000), redirect: "follow" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return { text: (await res.text()).slice(0, cap), url: res.url || url };
}
async function fetchSitemapPages(dom) {
  try {
    const { text } = await fetchText(`https://${dom}/sitemap.xml`, 200000);
    let locs = parseSitemapLocs(text);
    if (/<sitemapindex/i.test(text)) { // follow page/course/post sub-sitemaps only
      const subs = locs.filter((u) => /page|course|post|product/i.test(u)).slice(0, 3);
      const all = await Promise.all(subs.map((u) => fetchText(u, 300000).then((r) => parseSitemapLocs(r.text)).catch(() => [])));
      locs = all.flat();
    }
    const seen = new Set(), out = [];
    for (const u of locs) {
      let host; try { host = new URL(u).hostname.replace(/^www\./, ""); } catch { continue; }
      if (host !== dom || JUNK_PATH.test(u) || new URL(u).pathname === "/") continue;
      const k = u.replace(/\/$/, ""); if (seen.has(k)) continue; seen.add(k);
      out.push({ url: u, text: "" });
    }
    return out;
  } catch { return []; }
}
async function fetchChannelVideos(ytUrl, brand) {
  try {
    let cid = (ytUrl.match(/\/channel\/(UC[A-Za-z0-9_-]+)/) || [])[1];
    if (!cid) {
      const { text } = await fetchText(ytUrl, 1500000); // channel_id sits ~900KB into the page
      cid = (text.match(/channel_id=(UC[A-Za-z0-9_-]+)/) || text.match(/"channelId":"(UC[A-Za-z0-9_-]+)"/) || [])[1];
    }
    if (!cid) return [];
    const { text } = await fetchText(`https://www.youtube.com/feeds/videos.xml?channel_id=${cid}`, 200000);
    return parseYouTubeFeed(text, brand);
  } catch { return []; }
}
export async function fetchDomainSite(query, page = 1) {
  const ent = entityOfQuery(query);
  const dom = ent?.dom;
  if (!dom) return null;
  let home = null, html = "";
  for (const url of [`https://${dom}/`, `https://www.${dom}/`]) {
    try {
      const r = await fetchText(url, 400000);
      html = r.text;
      const title = stripTags((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "") || dom;
      let desc = stripTags((html.match(/<meta[^>]+(?:name|property)=["'](?:description|og:description)["'][^>]+content=["']([^"']+)["']/i) || [])[1] || "");
      if (!desc) {
        const paras = [...html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
          .map((m) => stripTags(m[1])).filter((t) => t.length > 60);
        desc = (paras[0] || "").slice(0, 300);
      }
      home = { title, url: r.url, snippet: desc || `${dom} — official website`, source: "official-site", date: "" };
      break;
    } catch {}
  }
  if (!home) {
    if (ent.candidate) return null; // guessed .lk domain does not exist: not an entity
    home = { title: dom, url: `https://${dom}/`, snippet: `${dom} — official website`, source: "official-site", date: "" };
  }
  if (ent.candidate && ent.person.length) {
    const hay = `${home.title} ${home.snippet}`.toLowerCase();
    if (!ent.person.some((t) => hay.includes(t))) return null; // wrong site for this person
  }
  // "Home - Sri Lanka Cricket" must brand as the entity, not "Home"
  // (live panel social rows read "Home on Facebook").
  const brand = ent.name || home.title.split(/[|–—-]/).map((t) => t.trim())
    .find((t) => t.length > 2 && !/^(home|welcome|official website)$/i.test(t)) || brandSpaced(dom);
  // Brand name tokens (e.g. roshan, wickramaarachchi) for strict relevance of social/video results.
  const brandTerms = [...new Set([...tokenize(home.title).filter((t) => t.length > 3), ...(ent.person || [])])];
  const intent = entityIntent(query);
  const curated = NAME_ENTITIES.find((e) => e.dom === dom) || null;
  const extracted = extractSiteLinks(html, dom, !!intent);
  const navPages = extracted.pages.length ? extracted.pages
    : (curated?.pages || []).map(([url, text]) => ({ url, text }));
  let social = filterOfficialSocial(extracted.social, brand, dom, ent.person || []);
  if (curated?.social?.length) {
    const have = new Set(social.map((x) => { try { return new URL(x.url).hostname.replace(/^(www|web|m)\./, ""); } catch { return ""; } }));
    for (const url of curated.social) {
      const host = new URL(url).hostname.replace(/^(www|web|m)\./, "");
      if (!have.has(host)) social.push({ url, host, text: brand });
    }
  }
  const [sitemapPages, videos] = await Promise.all([
    fetchSitemapPages(dom),
    page === 1 && social.some((x) => /youtube/.test(x.host))
      ? fetchChannelVideos(social.find((x) => /youtube/.test(x.host)).url, brand)
      : Promise.resolve([]),
  ]);
  const seen = new Set([home.url.replace(/\/$/, "")]);
  const allPages = [];
  for (const pg of [...navPages, ...sitemapPages]) {
    const k = pg.url.split("?")[0].replace(/\/$/, ""); if (seen.has(k)) continue; seen.add(k);
    const t = pg.text && pg.text.length > 2 && !/^(home|menu|more|click|read)$/i.test(pg.text) ? pg.text : slugTitle(pg.url);
    if (!t) continue;
    allPages.push({ title: `${t} | ${brand}`, url: cleanTrackingParams(pg.url),
      snippet: `${brand} (${dom}) — ${slugTitle(pg.url) || t}`, source: "official-page", date: "" });
  }
  if (intent) allPages.sort((a, b) => (isIntentPage(b, query) ? 1 : 0) - (isIntentPage(a, query) ? 1 : 0));
  const perPage = 14;
  const pageItems = allPages.slice((page - 1) * perPage, page * perPage);
  const socialItems = page === 1 ? social.slice(0, 4).map((x) => ({
    title: `${brand} on ${/youtube|youtu\.be/.test(x.host) ? "YouTube" : /facebook/.test(x.host) ? "Facebook" : /tiktok/.test(x.host) ? "TikTok" : /instagram/.test(x.host) ? "Instagram" : "X"}`,
    url: x.url, snippet: `${brand} · ${x.host}`, source: "official-social", date: "",
  })) : [];
  return { home: page === 1 ? home : null, items: [...pageItems, ...socialItems, ...videos],
    brand, brandTerms, totalPages: allPages.length, perPage,
    images: page === 1 ? extractSiteImages(html, dom, brand) : [], social: socialItems, videos,
    panelImage: curated?.image || "" };
}
export async function fetchDomainHome(query) {
  const site = await fetchDomainSite(query, 1).catch(() => null);
  return site ? site.home : null;
}
/* Wikipedia search (en + si) as an extra keyless source. */
export async function fetchWikipedia(query) {
  const out = [];
  await Promise.all(["en", "si"].map(async (lg) => {
    try {
      const u = `https://${lg}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=4&format=json`;
      const res = await fetch(u, { headers: { "User-Agent": "RESearchBot/1.0 (+https://rawanasearch.github.io/RESearch/)" }, signal: timeoutSignal(5000) });
      if (!res.ok) return;
      const d = await res.json();
      for (const h of d?.query?.search || []) out.push({
        title: h.title, url: `https://${lg}.wikipedia.org/wiki/${encodeURIComponent(h.title.replace(/ /g, "_"))}`,
        snippet: stripTags(h.snippet || ""), source: "wikipedia", date: h.timestamp || "",
      });
    } catch {}
  }));
  return out;
}
/* Relevance gate: a result must match the query somewhere (title/url/snippet).
   Kills datacenter-Bing junk (e.g. Crossref/casino results for "rwphysics.com"). */
/* Google search operators: site:/-site:/filetype:/intitle:/inurl:/-word/
   "phrase"/after:/before: are filters, not topic terms (Google Search Help
   "Refine Google searches": before:/after: take a year or YYYY-MM-DD and
   combine into a range; no space after the colon). Live gap 2026-12-20:
   "cricket inurl:score" n=0, "sri lanka cricket -site:wikipedia.org"
   returned Wikipedia first (-site: was parsed as +site:), and
   after:/before: collapsed to the one undated official result. */
export function operatorDate(v) {
  const m = String(v || "").match(/^(\d{4})(?:[-\/](\d{1,2})(?:[-\/](\d{1,2}))?)?$/);
  if (!m) return null;
  const t = Date.UTC(+m[1], (+m[2] || 1) - 1, +m[3] || 1);
  return Number.isFinite(t) ? t : null;
}
/* A result's date as Google estimates it: explicit date field first
   (ISO, "Dec 5, 2026", Bing relative "3 days ago"), then a date in the
   URL path (/2024/05/01/ news URLs), else null = unknown. */
export function resultDate(it, now = Date.now()) {
  const raw = String(it?.date || it?.publishedAt || it?.published || "").trim();
  if (raw) {
    const rel = raw.match(/^(\d+)\s+(minute|hour|day|week|month|year)s?\s+ago$/i);
    if (rel) return now - (+rel[1]) * { minute: 6e4, hour: 36e5, day: 864e5, week: 6048e5, month: 2592e6, year: 31536e6 }[rel[2].toLowerCase()];
    const t = Date.parse(raw);
    if (Number.isFinite(t)) return t;
  }
  const m = String(it?.url || "").match(/\/(20\d\d)[\/-](\d{1,2})[\/-](\d{1,2})(?:[\/-]|$)/);
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const y = String(it?.title || "").match(/\b(19\d\d|20\d\d)\b/);
  if (y) return Date.UTC(+y[1], 0, 1);
  return null;
}
export function parseOperators(query) {
  const q = String(query || "");
  const excludeSites = [...q.matchAll(/(?:^|\s)-site:([a-z0-9.-]+)/gi)].map((m) => m[1].toLowerCase().replace(/^\./, ""));
  const site = (q.match(/(?:^|\s)site:([a-z0-9.-]+)/i) || [])[1]?.toLowerCase() || null;
  const filetype = (q.match(/\bfiletype:([a-z0-9]+)/i) || [])[1]?.toLowerCase() || null;
  const intitle = (q.match(/\bintitle:(\S+)/i) || [])[1]?.toLowerCase() || null;
  const inurl = [...q.matchAll(/\binurl:([a-z0-9._~-]+)/gi)].map((m) => m[1].toLowerCase());
  const after = operatorDate((q.match(/\bafter:(\d{4}(?:[-\/]\d{1,2}(?:[-\/]\d{1,2})?)?)/i) || [])[1]);
  const before = operatorDate((q.match(/\bbefore:(\d{4}(?:[-\/]\d{1,2}(?:[-\/]\d{1,2})?)?)/i) || [])[1]);
  const exclude = [...q.matchAll(/(?:^|\s)-([a-z0-9]+)(?![a-z0-9]*:)/gi)].map((m) => m[1].toLowerCase());
  const allPhrases = [...q.matchAll(/"([^"]+)"/g)].map((m) => m[1].toLowerCase().replace(/\s+/g, " ").trim());
  // Wildcard * (Google: substitutes for a whole word, best inside quotes —
  // "best * in sri lanka", "sri lanka * team"). A quoted phrase holding a
  // standalone * is a word-pattern, not an exact phrase: the exact-phrase
  // hard filter dropped everything live (n=0). Unquoted standalone * works
  // the same over the whole query. Partial-word stars (sculpt*) are not
  // Google wildcards and stay literal topic text.
  const isWild = (p) => p.split(" ").includes("*") && p.split(" ").some((w) => w !== "*");
  const wildcardPhrases = allPhrases.filter(isWild);
  const phrases = allPhrases.filter((p) => !isWild(p));
  let wildcardLoose = false; // unquoted * = one OR MORE words (Google); quoted = exactly one
  if (!wildcardPhrases.length) {
    const bare = q.replace(/"[^"]+"/g, " ").toLowerCase().replace(/\s+/g, " ").trim();
    if (isWild(bare) && bare.split(" ").filter((w) => w !== "*").length >= 2) { wildcardPhrases.push(bare); wildcardLoose = true; }
  }
  // Number range lo..hi (Google: "phone 40000..60000", "cricket 2011..2014",
  // "$50..$100" — no spaces around the dots) and proximity AROUND(n)
  // (uppercase only, terms within n words, either order).
  const rm = q.match(/(\d[\d,]*)\.\.(\d[\d,]*)/);
  const range = rm ? { lo: Math.min(+rm[1].replace(/,/g, ""), +rm[2].replace(/,/g, "")),
                       hi: Math.max(+rm[1].replace(/,/g, ""), +rm[2].replace(/,/g, "")) } : null;
  const am = q.match(/("[^"]+"|\S+)\s+AROUND\((\d{1,2})\)\s+("[^"]+"|\S+)/);
  const around = am ? { a: am[1].replace(/"/g, "").toLowerCase(), b: am[3].replace(/"/g, "").toLowerCase(), n: +am[2] } : null;
  // allintitle:/allinurl:/allintext: — EVERY following plain word (until the
  // next operator or OR) must appear in the title / URL / page text.
  const allin = { title: [], url: [], text: [] };
  for (const m of q.matchAll(/\ballin(title|url|text):([^|]+?)(?=\s+(?:OR\s|\||-?\b(?:site|filetype|intitle|inurl|allintitle|allinurl|allintext|after|before):)|$)/gi))
    allin[m[1].toLowerCase()] = m[2].replace(/"/g, " ").toLowerCase().split(/\s+/).filter((w) => w && !w.startsWith("-"));
  // OR / | (uppercase OR only; lowercase "or" is a normal word): a result
  // matching ANY alternative counts. Operator tokens are stripped per side.
  const stripOps = (t) => t.replace(/(?:^|\s)-?\b(site|filetype|intitle|inurl|after|before):\S+/gi, " ")
    .replace(/\ballin(?:title|url|text):/gi, " ").replace(/(?:^|\s)-[a-z0-9]+/gi, " ")
    .replace(/\d[\d,]*\.\.\d[\d,]*/g, " ").replace(/\bAROUND\(\d{1,2}\)/g, " ")
    .replace(/(?:^|\s)\*(?=\s|$)/g, " "); // wildcard token is not a topic word
  const sides = q.split(/\s+(?:OR|\|)\s+/);
  let orGroups = [];
  if (sides.length > 1) {
    orGroups = sides.map((side) => {
      const ph = [...side.matchAll(/"([^"]+)"/g)].map((m) => m[1].toLowerCase());
      const words = stripOps(side).replace(/"[^"]+"/g, " ").toLowerCase().split(/\s+/).filter(Boolean);
      return [...ph, ...words];
    }).filter((g) => g.length);
    if (orGroups.length < 2) orGroups = [];
  }
  const rest = stripOps(q).replace(/\s+(?:OR|\|)\s+/g, " ")
    .replace(/"/g, " ").replace(/\s+/g, " ").trim();
  return { site, excludeSites, filetype, intitle, inurl, after, before, exclude, phrases, wildcardPhrases, wildcardLoose, allin, orGroups, range, around, rest,
    has: !!(site || excludeSites.length || filetype || intitle || inurl.length ||
      after !== null || before !== null || exclude.length || phrases.length || wildcardPhrases.length || range || around ||
      allin.title.length || allin.url.length || allin.text.length || orGroups.length) };
}
export function applyOperators(items, query) {
  const op = parseOperators(query);
  if (!op.has) return items;
  const runOps = (looseWild) => (items || []).filter((it) => {
  const hostMatch = (host, dom) => host === dom || host.endsWith("." + dom);
    let host = "", path = "";
    try { const u = new URL(it.url); host = u.hostname.replace(/^www\./, "").toLowerCase(); path = (u.pathname + u.search).toLowerCase(); } catch {}
    if (op.site && !(hostMatch(host, op.site) || host.endsWith(op.site))) return false;
    if (op.excludeSites.some((dom) => hostMatch(host, dom))) return false;
    if (op.filetype && it.source !== "curated-lk" /* lk16b hubs hold the files */ && !new RegExp("\\." + op.filetype + "($|[?#&])").test(path) && it.kind !== op.filetype) return false; /* lk16 */
    if (op.intitle && !String(it.title || "").toLowerCase().includes(op.intitle)) return false;
    const titleLc = String(it.title || "").toLowerCase();
    if (op.allin.title.some((w) => !titleLc.includes(w))) return false;
    if (op.allin.url.some((w) => !path.includes(w) && !host.includes(w))) return false;
    if (op.inurl.some((w) => !path.includes(w))) return false;
    if (op.after !== null || op.before !== null) {
      // Date operators are a hard filter like Google's: a result with no
      // known date cannot prove it is in range, so it drops out instead
      // of the undated official homepage answering every date query.
      const t = resultDate(it);
      if (t === null) return false;
      if (op.after !== null && t < op.after) return false;
      if (op.before !== null && t >= op.before) return false;
    }
    const hay = `${it.title || ""} ${it.url || ""} ${it.snippet || ""}`.toLowerCase();
    if (op.range) {
      // A number inside the range must appear (Rs 50,000 / 50k / year 2012).
      const nums = [...hay.matchAll(/(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(k)?\b/g)]
        .map((m) => parseFloat(m[1].replace(/,/g, "")) * (m[2] ? 1000 : 1));
      if (!nums.some((v) => v >= op.range.lo && v <= op.range.hi)) return false;
    }
    if (op.around) {
      const words = hay.replace(/[^a-z0-9\u0D80-\u0DFF\u0B80-\u0BFF]+/g, " ").split(" ").filter(Boolean);
      const pos = (term) => { const tw = term.split(/\s+/).filter(Boolean); const out = [];
        for (let i = 0; i + tw.length <= words.length; i++)
          if (tw.every((w, j) => words[i + j] === w)) out.push(i);
        return out; };
      const pa = pos(op.around.a), pb = pos(op.around.b);
      if (!pa.length || !pb.length ||
          !pa.some((x) => pb.some((y) => Math.abs(x - y) - 1 <= op.around.n))) return false;
    }
    if (op.allin.text.some((w) => !hay.includes(w))) return false;
    if (op.orGroups.length && !op.orGroups.some((g) => g.every((w) => hay.includes(w)))) return false;
    if (op.exclude.some((w) => hay.includes(w))) return false;
    // Wildcard phrase: * = exactly one whole word between the fixed words
    // ("best * in sri lanka" matches "best phone in sri lanka", not
    // "best in sri lanka" and not "best phones deals in sri lanka").
    const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (op.wildcardPhrases?.some((ph) => !new RegExp(
      ph.split(" ").map((w) => (w === "*" ? (op.wildcardLoose ? "\\S+(?:\\s+\\S+)*?" : looseWild ? "\\S+(?:\\s+\\S+){0,3}?" : "\\S+") : esc(w))).join("\\s+")).test(hay))) return false;
    if (!op.orGroups.length && op.phrases.some((ph) => !hay.includes(ph))) return false; // OR phrases are alternatives
    return true;
  });
  const exactOps = runOps(false);
  // RS_WILD2 loose fallback only when exact-one found nothing: exact
  // matches keep their precision, empty pages get Google's one-or-more.
  if (exactOps.length || !op.wildcardPhrases.length || op.wildcardLoose) return exactOps;
  return runOps(true);
}
export function relevanceTerms(query) {
  const ent = entityOfQuery(query);
  if (ent && !ent.panel) return [ent.dom, ent.dom.split(".")[0], ...(ent.person || [])];
  return [...new Set(normalizeQuery(parseOperators(query).rest).replace(/"/g, " ")
    .split(" ").filter((t) => (t.length > 2 || (/[^\x00-\x7F]/.test(t) && t.length >= 2)) && !STOP_WORDS.has(t)))];
}
const STOP_WORDS = new Set(("the and for with that this from are was were has have not but you your our their they them then than its best top new free online site web page home sri lanka under over near " +
  // Question/intent words carry the intent, not the topic: a result matching
  // only these ("How to Make Anything" for "how to make kiribath") is junk.
  "how what why when where which who whom whose does did can could should would make makes making made cook cooking prepare preparation recipe recipes step steps guide tutorial tutorials instructions").split(" "));
/* Google indexes images separately (Images tab); a web result is the
   canonical PAGE, never the image file itself. RESearchBot stores image
   docs (logo.png, banner.png) in the same index, and they were surfacing
   as web results. Drop image-file URLs / kind=image from web results;
   PDFs/docs stay (Google shows those as web results too). */
export function isImageFileUrl(raw) {
  try { return /\.(png|jpe?g|gif|webp|svg|ico|bmp|avif)$/i.test(new URL(raw).pathname); }
  catch { return false; }
}
/* Short terms must match as words: substring matching let "pol" hit
   "political/polclothing" and the unanchored price signal "rs" hit
   "retailers"/"irs.gov", so POL Clothing + IRS Form 1120-POL ranked for
   "pol sambol" live. Google matches meaning/words, not letter fragments. */
export function termHit(hay, term) {
  if (!term) return false;
  if (term.length <= 3 && /^[a-z0-9]+$/.test(term))
    return new RegExp(`\\b${term}s?\\b`).test(hay);
  return hay.includes(term);
}
/* Result language follows the script typed (Google localisation):
   Sinhala/Tamil queries need si/ta sources, and inflected headlines
   match on the stem, not the exact form. Restored: tests shipped for
   this but a parallel whole-file push dropped the functions. */
export function queryLang(query) {
  const q = String(query || "");
  if (/[\u0D80-\u0DFF]/.test(q)) return "si";
  if (/[\u0B80-\u0BFF]/.test(q)) return "ta";
  return "en";
}
export function termMatches(hay, term) {
  const h = String(hay || "").toLowerCase(), t = String(term || "").toLowerCase();
  if (!t) return false;
  if (h.includes(t)) return true;
  if (/^[a-z0-9]+$/.test(t)) return termHit(h, t);
  const stem = t.slice(0, Math.max(3, t.length - 2));
  return stem.length >= 3 && h.includes(stem);
}
export function isRelevant(item, query, brandTerms = []) {
  if (item.kind === "image" || isImageFileUrl(item.url)) return false;
  if (/^official-/.test(item.source || "") || item.source === "curated-lk") return true;
  if (item.source === "youtube" && item.channel && item.channel !== "YouTube") return true; // official channel only
  const ent = entityOfQuery(query);
  const dom = ent?.dom;
  if (dom && !ent.panel) {
    // STRICT: only the site itself, its spaced brand ("RW PHYSICS"), or its
    // brand name (e.g. Wickramaarachchi) count. Generic physics = unrelated.
    let host = ""; try { host = new URL(item.url).hostname.replace(/^www\./, "").toLowerCase(); } catch {}
    if (host === dom || host.endsWith("." + dom)) return true;
    const base = dom.split(".")[0];
    const titleUrl = `${item.title || ""} ${item.url || ""}`.toLowerCase();
    if (dom.endsWith(".lk")) {
      if (titleUrl.includes(dom)) return true;
      const personLk = ent.person || [];
      if (personLk.length >= 2 && personLk.every((t) => `${titleUrl} ${item.snippet || ""}`.toLowerCase().includes(t))) return true;
      if (personLk.length && ent.subject && titleUrl.includes(personLk[0]) && titleUrl.includes(ent.subject)) return true;
      // The site's own social channels may carry only the brand name.
      return /(youtube|facebook|instagram|tiktok)\.com$/.test(host) && squash(titleUrl).includes(base);
    }
    if (squash(titleUrl).includes(base)) return true; // rwphysics / RW PHYSICS / rw-physics
    const spaced = brandSpaced(dom).split(" ").filter(Boolean);
    if (spaced.length > 1 && spaced.every((t) => new RegExp(`\\b${t}\\b`).test(titleUrl))) return true;
    const hay = `${titleUrl} ${item.snippet || ""}`.toLowerCase();
    // Person name (teacher queries): full name, or surname + subject/brand context.
    const person = ent.person || [];
    if (person.length >= 2 && person.every((t) => hay.includes(t))) return true;
    if (person.length && hay.includes(person[person.length - 1]) &&
        (squash(hay).includes(base) || (ent.subject && hay.includes(ent.subject)))) return true;
    if (person.length && ent.subject && titleUrl.includes(person[0]) && titleUrl.includes(ent.subject)) return true; // "Amila Chemistry" in title/url only
    // A distinctive brand-name token (surname etc.) in title/url/snippet.
    if ((brandTerms || []).some((t) => t.length > 5 && !spaced.includes(t) && hay.includes(t))) return true;
    return false;
  }
  const terms = relevanceTerms(query);
  if (!terms.length) return true;
  const hay = `${item.title || ""} ${item.url || ""} ${item.snippet || ""}`.toLowerCase();
  const titleUrl = `${item.title || ""} ${item.url || ""}`.toLowerCase();
  let host = ""; try { host = new URL(item.url).hostname.replace(/^www\./, "").toLowerCase(); } catch {}
  const qn = normalizeQuery(query);
  // Intent-mismatch junk: dictionary/travel/wallpaper pages for other intents.
  if (/(thesaurus|dictionary|merriam-webster|vocabulary|grammarly|oxfordlearnersdictionaries|cambridge\.org$|collinsdictionary)/.test(host) && !/meaning|synonym|definition|dictionary|grammar/.test(qn)) return false;
  if (/(lonelyplanet|tripadvisor|thecommonwanderer|booking\.com|expedia|agoda)/.test(host) && !/travel|hotel|visit|tour|things to do|holiday|trip/.test(qn)) return false;
  if (/wallpaper/.test(titleUrl) && !/wallpaper/.test(qn)) return false;
  if (queryIntent(qn) === "shopping" && /sri lanka|\blk\b/.test(qn)
      && /(flipkart|walmart|t-mobile|bestbuy|target\.com|amazon\.com|ebay\.com|play\.google\.com|apps\.apple\.com)/.test(host)) return false;
  // Foreign Daraz siblings are not Sri Lanka results ("daraz sri lanka"
  // listed daraz.pk live); Google localises to the LK store.
  if (/^daraz\.(pk|bd|np|mm)$/.test(host) && /sri lanka|\blk\b/.test(qn)) return false;
  // Model tokens are the meaning of a product query: "galaxy a55" must not
  // match Galaxy M-series/Star/C7 pages that share only brand words.
  if (/\b(price|buy)\b/.test(qn)) {
    const models = qn.split(" ").filter((t) => /^[a-z]+\d+[a-z]*$/.test(t) && t.length >= 3);
    if (models.length && !models.some((m) => termHit(titleUrl, m))) return false;
  }
  if (queryIntent(qn) === "exam") {
    // Exam junk: calendars, elections, year-in-review, raw image files.
    if (/\.(png|jpe?g|gif|webp)(\?|$)/i.test(item.url || "")) return false;
    if (/(calendar|election|year in review|timeanddate|britannica)/i.test(`${titleUrl} ${host}`)) return false;
    const examCtx = /(past paper|exam|a\/l|o\/l|advanced level|ordinary level|marking|notes|tuition|classes|doenets|pastpaper|notes\.lk|studybank|advancedlevel|govdoc|sri lanka|\.lk)/i.test(`${hay} ${host}`);
    if (!examCtx) return false;
    // Sinhala/Tamil terms never appear in English LK titles, so the term
    // gate below dropped every real result (n=0-1 live). An LK exam-context
    // result IS the match for a si/ta exam query.
    if (/[\u0D80-\u0DFF\u0B80-\u0BFF]/.test(qn) && /(\.lk$|doenets|pastpaper|notes\.lk|studybank|advancedlevel|govdoc)/.test(host)) return true;
  }
  const opRel = parseOperators(query);
  if (opRel.orGroups.length) {
    // Either alternative fully present (stopwords like recipe ignored),
    // with at least one term in title/URL so snippet junk stays out.
    return opRel.orGroups.some((g) => {
      const gt = g.filter((w) => w.includes(" ") || ((w.length > 2 || /[^\x00-\x7F]/.test(w)) && !STOP_WORDS.has(w)));
      return gt.length && gt.every((w) => termHit(hay, w)) && gt.some((w) => termHit(titleUrl, w));
    });
  }
  const titleHits = terms.filter((t) => termHit(titleUrl, t)).length;
  if (!titleHits) return false; // snippet-only matches are Bing/own-index junk
  const hits = terms.filter((t) => termHit(hay, t)).length;
  // Wikipedia only when the article itself is about the query (2+ terms in title).
  if (/wikipedia\.org$/.test(host)) return titleHits >= Math.min(2, terms.length);
  if (terms.length >= 3)
    return titleHits >= 2 || hits >= 3 || (/\.lk$/.test(host) && hits >= 2);
  if (terms.length === 2)
    return hits >= 2 || /\.lk$/.test(host) || /\b(rs\.?|lkr|price|daraz|ikman|singer|abans)\b/.test(hay);
  return true;
}
export function relevantOnly(items, query) {
  // Media rows get the same gate as web: entity/person/brand match, or at
  // least half the meaningful terms in title/channel. No junk padding
  // (Sarungal movie for "echem lk amila dasanayake" must drop).
  const ent = entityOfQuery(query);
  const terms = relevanceTerms(query).filter((t) => t !== "lk");
  return items.filter((x) => {
    if (ent && !ent.panel) return isRelevant({ ...x, snippet: `${x.snippet || ""} ${x.channel || ""}` }, query, ent.person);
    if (!terms.length) return true;
    const hay = `${x.title || ""} ${x.channel || ""} ${x.url || ""} ${x.snippet || ""}`.toLowerCase();
    const hits = terms.filter((t) => termMatches(hay, t)).length;
    return hits >= Math.max(1, Math.min(2, Math.ceil(terms.length / 2)));
  });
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
/* YouTube results without an API key. Bing's /videos/search page returns
   nothing parseable from the Worker (no YOUTUBE_API_KEY configured either),
   so the Videos tab was always empty. Sources that do work keyless:
   1. entity/teacher queries -> official channel RSS (fetchDomainSite)
   2. Bing web search restricted to youtube.com watch pages (thumbs from id)
   3. Bing videos page (kept as a bonus source) */
export function youtubeIdOf(url) {
  const m = String(url || "").match(/(?:youtube\.com\/(?:watch\?[^#]*v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : "";
}
export function parseDurationSec(text) {
  const parts = String(text || "").trim().split(":").map((x) => parseInt(x, 10));
  if (!parts.length || parts.some((x) => !Number.isFinite(x))) return 0;
  return parts.reduce((a, x) => a * 60 + x, 0);
}
export function relativeAgeToIso(text, now = Date.now()) {
  const m = String(text || "").toLowerCase().match(/(\d+)\s*(minute|min|hour|hr|h|day|d|week|w|month|mo|year|y)s?\s+ago/);
  if (!m) return "";
  const unit = { minute: 6e4, min: 6e4, hour: 36e5, hr: 36e5, h: 36e5, day: 864e5, d: 864e5, week: 6048e5, w: 6048e5, month: 2592e6, mo: 2592e6, year: 31536e6, y: 31536e6 }[m[2]];
  return new Date(now - (+m[1]) * unit).toISOString();
}
export function parseYouTubeSearch(html) {
  const out = [], seen = new Set();
  for (const chunk of String(html || "").split('"videoRenderer":{').slice(1)) {
    const id = (chunk.match(/"videoId":"([A-Za-z0-9_-]{6,})"/) || [])[1];
    if (!id || seen.has(id)) continue;
    const titleM = chunk.match(/"title":\{"runs":\[\{"text":"((?:\\.|[^"\\])*)"/) || chunk.match(/"title":\{"simpleText":"((?:\\.|[^"\\])*)"/);
    if (!titleM) continue;
    const unesc = (t) => { try { return JSON.parse(`"${t}"`); } catch { return t; } };
    const owner = (chunk.match(/"ownerText":\{"runs":\[\{"text":"((?:\\.|[^"\\])*)"/) || [])[1] || "YouTube";
    const published = (chunk.match(/"publishedTimeText":\{"simpleText":"([^"]+)"/) || [])[1] || "";
    const duration = (chunk.match(/"lengthText":\{[\s\S]{0,900}?"simpleText":"([0-9:]+)"/) || [])[1] || "";
    seen.add(id);
    out.push({ title: unesc(titleM[1]), url: `https://www.youtube.com/watch?v=${id}`,
      snippet: `${unesc(owner)} · YouTube${published ? " · " + published : ""}`, channel: unesc(owner),
      source: "youtube", date: relativeAgeToIso(published), ageText: published,
      duration, durationSec: parseDurationSec(duration),
      thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` });
    if (out.length >= 20) break;
  }
  return out;
}
export async function fetchYouTubeSearch(query) {
  try {
    const { text } = await fetchText(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=${queryLang(query)}&gl=LK`, 2000000);
    return relevantOnly(parseYouTubeSearch(text), query);
  } catch { return []; }
}
/* News without an API key: Bing News RSS (works keyless; Google News RSS is
   blocked from datacenter IPs) + Sri Lankan news feeds for LK queries. */
export function parseNewsRss(xml, fallbackSource = "") {
  const pick = (b, tag) => {
    const m = b.match(new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + tag + ">", "i"));
    return m ? stripTags(m[1].replace(/<!\[CDATA\[|\]\]>/g, "")) : "";
  };
  const out = [];
  for (const m of String(xml || "").matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const b = m[1];
    let url = pick(b, "link");
    try { const u = new URL(url); const real = u.searchParams.get("url"); if (real) url = real; } catch {}
    const title = pick(b, "title");
    if (!url || !title || !/^https?:/i.test(url)) continue;
    // Google News cards = publisher + time + thumbnail. Thumbs hide in
    // News:Image (Bing), media:content/thumbnail, enclosure, or the first
    // <img> inside description/content:encoded (WordPress LK feeds).
    const thumb = ((b.match(/<News:Image>([\s\S]*?)<\/News:Image>/i) || [])[1]
      || (b.match(/<media:(?:content|thumbnail)[^>]+url=["']([^"']+)["']/i) || [])[1]
      || (b.match(/<itunes:image[^>]+href=["']([^"']+)["']/i) || [])[1]
      || (b.match(/<image>\s*<url>([\s\S]*?)<\/url>/i) || [])[1]
      || (b.match(/<thumbnail[^>]+url=["']([^"']+)["']/i) || [])[1]
      || (b.match(/<enclosure[^>]+url=["']([^"']+\.(?:jpe?g|png|webp)[^"']*)["']/i) || [])[1]
      || (b.match(/<img[^>]+src=["']([^"']+)["']/i) || [])[1] || "")
      .replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").trim();
    let snippet = pick(b, "description").replace(/Continue Reading.*$/i, "").trim().slice(0, 240);
    if (snippet.toLowerCase() === title.toLowerCase()) snippet = ""; // Ada Derana repeats the headline
    if (/href=|news\.google\.com\/rss/i.test(snippet)) snippet = ""; // markup junk, never a summary
    const pub = pick(b, "pubDate");
    out.push({ title, url, snippet,
      source: pick(b, "News:Source") || pick(b, "source") || fallbackSource,
      age: relativeTimeLabel(pub) || pub, date: pub,
      thumb: /^https?:/i.test(thumb) ? thumb : "" });
  }
  return out;
}
const LK_NEWS_FEEDS = [
  ["Ada Derana", "https://www.adaderana.lk/rss.php"],
  ["Newswire", "https://www.newswire.lk/feed/"],
  ["EconomyNext", "https://economynext.com/feed/"],
  ["Ada Derana Sinhala", "https://sinhala.adaderana.lk/rss.php"],
];
/* Google News/Top Stories: many publishers clustered, freshest first, one
   publisher never floods the page. Cap per source in the head (defer, not
   drop), and when fresh stories exist, months-old ones leave the News tab. */
export function rankNews(items, now = Date.now()) {
  const sorted = [...items].sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
  const age = (x) => now - (Date.parse(x.date) || 0);
  const fresh = sorted.filter((x) => age(x) < 7 * 864e5);
  // Google News ranks by freshness: once fresh stories exist, old ones
  // leave the tab ("kandy weather" showed 2023 Asia Cup stories under
  // today's forecast pages). Thin pool with nothing fresh keeps all.
  const pool = fresh.length >= 2 ? sorted.filter((x) => age(x) < 30 * 864e5)
    : fresh.length === 1 ? sorted.filter((x) => age(x) < 90 * 864e5) : sorted;
  const counts = new Map(), head = [], deferred = [];
  // Google News clusters one story across publishers instead of repeating
  // near-identical headlines: defer a headline that is >=70% the same
  // words as one already in the head (diverse stories first).
  const words = (t) => new Set(String(t || "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2));
  const headWords = [];
  for (const x of pool) {
    const k = (x.source || "").toLowerCase() || "?", n = counts.get(k) || 0;
    if (head.length < 20 && n >= 5) { deferred.push(x); continue; }
    const w = words(x.title);
    const dup = head.length >= 4 && headWords.some((h) => {
      if (!w.size || !h.size) return false;
      let hit = 0; for (const t of w) if (h.has(t)) hit++;
      return hit / Math.max(w.size, h.size) >= 0.7;
    });
    if (dup) { deferred.push(x); continue; }
    counts.set(k, n + 1); head.push(x); headWords.push(w);
  }
  return [...head, ...deferred].slice(0, 20);
}
/* "ada derana news" is a publisher query (Google News source page): the
   user wants that publisher's latest headlines, whose titles never contain
   the publisher name — headline-term matching returned n=1 live. Pure
   publisher (+ news/today words) matches on source/host instead. */
const NEWS_PUBLISHERS = [
  ["Ada Derana", ["ada derana", "adaderana"]],
  ["Ada Derana Sinhala", ["ada derana sinhala", "sinhala ada derana"]],
  ["Hiru News", ["hiru news", "hirunews", "hiru"]],
  ["Newsfirst", ["newsfirst", "news first", "sirasa"]],
  ["Newswire", ["newswire"]],
  ["EconomyNext", ["economynext", "economy next"]],
  ["Daily Mirror", ["daily mirror", "dailymirror"]],
  ["The Island", ["the island", "island lk"]],
];
export function newsPublisherOf(query) {
  const rest = normalizeQuery(query)
    .replace(/\b(news|today|latest|breaking|headlines|live|sri lanka|lk)\b/g, " ")
    .replace(/\s+/g, " ").trim();
  if (!rest) return null;
  for (const [name, aliases] of NEWS_PUBLISHERS)
    if (aliases.includes(rest)) return { name, aliases };
  return null;
}
export function newsFromPublisher(item, pub) {
  const src = String(item.source || "").toLowerCase();
  let host = ""; try { host = new URL(item.url).hostname.toLowerCase(); } catch {}
  const squash = (t) => t.replace(/[^a-z0-9]/g, "");
  if (pub.name === "Ada Derana" && /sinhala/.test(src + host)) return false;
  return pub.aliases.some((a) => src.includes(a) || squash(host).includes(squash(a)));
}
/* Weather news must be about weather: "colombo weather" filled with
   unrelated Colombo headlines matching only the place in the title.
   Require a weather word in title/snippet, and the place when given. */
export function newsWeatherOk(item, query) {
  const terms = relevanceTerms(query);
  const weatherTerms = ["weather", "rain", "flood", "forecast", "storm"];
  if (!terms.some((t) => weatherTerms.includes(t))) return true;
  const hay = `${item.title || ""} ${item.snippet || ""}`.toLowerCase();
  if (!/weather|rain|flood|forecast|storm|shower|meteo|monsoon|වැසි|කාලගුණ|ගංවතුර/.test(hay)) return false;
  const places = terms.filter((t) => !weatherTerms.includes(t));
  return !places.length || places.some((t) => termMatches(hay, t));
}
export async function backfillNewsThumbs(items, fetchPage) {
  const get = fetchPage || (async (url) => parseOgImage((await fetchText(url, 250000)).text, url));
  const seen = new Set(items.map((x) => x.thumb).filter(Boolean));
  const targets = items.filter((x) => {
    if (x.thumb || !/^https?:/i.test(x.url || "")) return false;
    try { const h = new URL(x.url).hostname.toLowerCase();
      return !/(news\.google\.com|bing\.com)$/.test(h); } catch { return false; }
  }).slice(0, 10);
  await Promise.allSettled(targets.map(async (x) => {
    const thumb = await get(x.url);
    if (thumb && /^https?:/i.test(thumb) && !isJunkImageUrl(thumb) && !seen.has(thumb)) {
      seen.add(thumb); x.thumb = thumb;
    }
  }));
  return items;
}
export async function fetchNews(query) {
  const q = normalizeQuery(query);
  const lang = queryLang(query);
  // A Sinhala/Tamil query is a Sri Lankan query: LK feeds + local-language
  // Google News must run (before: අලියා news = 0). LK place/weather topics
  // too ("colombo weather" was months-old foreign sports news).
  const lk = lang !== "en" || /sri lanka|\blk\b|cricket|colombo|kandy|galle|jaffna|weather|rain|flood|dengue/.test(q) || queryIntent(q) === "news" || !!newsPublisherOf(query);
  const jobs = [
    fetchText(`https://www.bing.com/news/search?q=${encodeURIComponent(query)}&format=rss`, 300000)
      .then((r) => parseNewsRss(r.text)).catch(() => []),
    fetchText(`https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=${lang}&gl=LK&ceid=LK:${lang}`, 300000)
      .then((r) => parseNewsRss(r.text, "Google News")).catch(() => []),
    // Google News clusters many publishers per story; a second Bing variant
    // (topic + Sri Lanka) surfaces LK publishers the plain query misses.
    ...(lk && !/sri lanka/.test(q) ? [
      fetchText(`https://www.bing.com/news/search?q=${encodeURIComponent(query + " sri lanka")}&format=rss`, 300000)
        .then((r) => parseNewsRss(r.text)).catch(() => []),
    ] : []),
    ...(lk ? LK_NEWS_FEEDS.map(([name, url]) =>
      fetchText(url, 300000).then((r) => parseNewsRss(r.text, name)).catch(() => [])) : []),
  ];
  const all = (await Promise.all(jobs)).flat();
  const pub = newsPublisherOf(query);
  if (pub) {
    const seenP = new Set(), mine = [];
    for (const x of all) {
      const k = x.title.toLowerCase().slice(0, 80);
      if (seenP.has(k) || seenP.has(x.url) || !newsFromPublisher(x, pub)) continue;
      seenP.add(k); seenP.add(x.url); mine.push(x);
    }
    if (mine.length) return backfillNewsThumbs(rankNews(mine));
  }
  const terms = relevanceTerms(query).filter((t) => !["today", "news", "latest", "breaking"].includes(t));
  const seen = new Set(), out = [];
  for (const x of all) {
    const k = x.title.toLowerCase().slice(0, 80); if (seen.has(k) || seen.has(x.url)) continue;
    // LK headlines are the answer for "sri lanka news today"; topic queries
    // (cricket) must mention the topic. No unrelated padding.
    const hay = `${x.title} ${x.snippet}`.toLowerCase();
    if (!newsWeatherOk(x, query)) continue;
    const isLkFeed = LK_NEWS_FEEDS.some(([n]) => n === x.source);
    if (terms.length && !terms.some((t) => termMatches(hay, t)) && !(isLkFeed && !terms.length)) continue;
    // "colombo weather" filled with unrelated LK headlines matching only in
    // the snippet. Multi-term topics: a term in the headline, or all terms.
    if (terms.length >= 2 && queryIntent(q) !== "news"
        && !terms.some((t) => termMatches(x.title.toLowerCase(), t))
        && !terms.every((t) => termMatches(hay, t))) continue;
    const intent = queryIntent(q);
    if (intent && intent !== "news" && intent !== "sport") {
      if (!isLkFeed && !/\.lk\//.test(x.url)) continue; // foreign exam/shopping news is junk here
      if (terms.filter((t) => termMatches(x.title.toLowerCase(), t)).length < 2) continue;
    }
    if (!terms.length && !isLkFeed && !/sri lanka|lanka/.test(hay)) continue;
    seen.add(k); seen.add(x.url); out.push(x);
  }
  return backfillNewsThumbs(rankNews(out));
}
/* Images without an API key. Bing Images from datacenter IPs returns junk
   (dinosaurs for "sri lanka cricket"), so relevant images come from:
   entity official site, og:image of the top relevant web results, Bing
   images that pass the relevance gate, and strict Wikimedia Commons. */
export function isJunkImageUrl(u) {
  const p = decodeURIComponent(String(u || "")).toLowerCase();
  return /(logo|icon|favicon|sprite|pixel|avatar|emoji|placeholder|banner|advert|promo|social-card|header-|tv-bg|onebox|weather\/\d+\/|partly_cloudy|\/right\.png|\/left\.png|brand)/.test(p)
    || /ssl\.gstatic\.com/.test(p);
}
export function imageDims(url, w = 0, h = 0) {
  if (w && h) return { w, h };
  const m = String(url || "").match(/[-_](\d{2,5})x(\d{2,5})(?:\.|[-_])/);
  return m ? { w: +m[1], h: +m[2] } : { w: w || 0, h: h || 0 };
}
export function parseOgImage(html, baseUrl) {
  const m = String(html || "").match(/<meta[^>]+(?:property|name)=["'](?:og:image(?::url|:secure_url)?|twitter:image(?::src)?)["'][^>]+content=["']([^"']+)["']/i)
    || String(html || "").match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/i);
  if (!m) return "";
  try { const u = new URL(decodeEntities(m[1]), baseUrl);
    return /^https?:$/.test(u.protocol) && !isJunkImageUrl(u.toString()) ? u.toString() : ""; } catch { return ""; }
}
export function extractPageImages(html, baseUrl, title = "", cap = 4) {
  const out = [], seen = new Set();
  for (const m of String(html || "").matchAll(/<img[^>]+>/gi)) {
    const tag = m[0];
    let src = (tag.match(/(?:data-src|data-lazy-src|src)=["']([^"']+)["']/i) || [])[1] || "";
    if (!src || src.startsWith("data:")) {
      const ss = (tag.match(/srcset=["']([^"']+)["']/i) || [])[1] || "";
      src = (ss.split(",").pop() || "").trim().split(/\s+/)[0] || "";
    }
    if (!src || src.startsWith("data:")) continue;
    const w = +((tag.match(/width=["']?(\d+)/i) || [])[1] || 0);
    const h = +((tag.match(/height=["']?(\d+)/i) || [])[1] || 0);
    if ((w && w < 200) || (h && h < 120)) continue;
    let u; try { u = new URL(decodeEntities(src), baseUrl); } catch { continue; }
    if (!/^https?:$/.test(u.protocol) || /\.(svg|ico|gif)(\?|$)/i.test(u.pathname)) continue;
    if (isJunkImageUrl(u.toString())) continue;
    const alt = stripTags((tag.match(/alt=["']([^"']*)["']/i) || [])[1] || "");
    if (/^(brand logo|logo|img|image|right|left|icon)$/i.test(alt)) continue;
    const k = u.toString().split("?")[0]; if (seen.has(k)) continue; seen.add(k);
    out.push({ title: alt || title, url: baseUrl, thumb: u.toString(), source: "page-image", ...imageDims(u.toString(), w, h) });
    if (out.length >= cap) break;
  }
  return out;
}
/* Google Images shows each picture once, at a usable size, with its source
   site — never the same file at 1280px and 330px, and never 40px flag/icon
   thumbs scraped from a Wikipedia infobox (live: "sri lanka cricket" led
   with duplicate insignia + England/Pakistan flag icons, "colombo"/"sigiriya"
   repeated their hero image). Canonical identity strips thumb-size and
   tracking params so size variants dedupe; tiny/icon files drop unless the
   query actually asks for a flag/logo/map. */
export function imageIdentity(thumb) {
  let u = String(thumb || "").split("?")[0];
  try { u = decodeURIComponent(u); } catch {}
  u = u.toLowerCase()
    .replace(/\/thumb(\/.*\/)[^/]+$/, "$1")          // wikimedia /thumb/.../500px-File.jpg
    .replace(/[-_]\d{2,5}x\d{2,5}(?=\.[a-z]+$)/, "") // shopify/wordpress -1200x1200
    .replace(/[-_](small|medium|large|thumb|thumbnail)(?=\.[a-z]+$)/, "");
  return u;
}
export function isTinyOrIconImage(x, query = "") {
  const thumb = String(x?.thumb || ""), q = String(query || "").toLowerCase();
  const px = thumb.match(/\/(\d{2,4})px-/);
  if (px && +px[1] < 200) return true; // infobox flags/icons, not photos
  if (x?.w && x.w < 200) return true;
  const file = thumb.split("?")[0].toLowerCase();
  if (/(flag_of|insignia|coat_of_arms|location_map|adm-\d|_logo[._]|logo\.(png|svg|jpg))/.test(file)
      && !/flag|logo|map|insignia|emblem/.test(q)) return true;
  return false;
}
export function rankVideos(items, query = "", trusted = new Set()) {
  // Google Videos ranks by how fully the title/channel match the query:
  // "blue whale" led with the song "yung kai - blue" (one term) above real
  // blue-whale documentaries. Official-channel rows stay first (trusted,
  // Sinhala titles may not match); the rest sort by term coverage, stable.
  const terms = relevanceTerms(query).filter((t) => t !== "lk");
  return items.map((x, i) => {
    const hay = `${x.title || ""} ${x.channel || ""}`.toLowerCase();
    const hits = terms.filter((t) => termMatches(hay, t)).length;
    // Google Videos rows carry duration + date; a bare row is a weaker
    // result than a complete one at the same relevance.
    const complete = (x.duration ? 2 : 0) + (x.date ? 1 : 0)
      + (x.channel && x.channel !== "YouTube" ? 1 : 0);
    return { x, i, score: (trusted.has(youtubeIdOf(x.url) || x.url) ? 100 : 0) + hits * 10 + complete };
  }).sort((a, b) => b.score - a.score || a.i - b.i).map((r) => r.x);
}
/* Google Images grid mixes source sites: one host must not fill the first
   screen (live: "sri lanka cricket" top 12 = srilankacricket.lk x8 +
   cricbuzz x4; "colombo" top 12 = an Italian fabric shop x5). Max 2 per
   host in the first 12, the rest deferred not dropped. Teacher/domain
   entity queries keep their official site's images together, like Google
   sitelinks; panel entities (Sri Lanka Cricket) still diversify. */
export function diversifyImages(items, query = "") {
  const ent = entityOfQuery(query);
  if ((ent && !ent.panel) || items.length <= 4) return items;
  const hostOf = (x) => { try { const h = new URL(x.url).hostname.replace(/^www\./, "").toLowerCase();
    return /(wikipedia|wikimedia)\.org$/.test(h) ? "wikimedia.org" : h; } catch { return ""; } };
  const counts = new Map(), head = [], deferred = [], rest = [];
  for (const x of items) {
    if (head.length >= 12) { rest.push(x); continue; }
    const h = hostOf(x), n = counts.get(h) || 0;
    if (h && n >= 2) { deferred.push(x); continue; }
    counts.set(h, n + 1); head.push(x);
  }
  return [...head, ...deferred, ...rest];
}
/* Google Videos shows the channel name, never just "YouTube". Bing web rows
   for watch pages carry it in the snippet ("Sri Lanka Cricket · YouTube ·
   Streamed 4h ago"); recover it instead of labelling every row YouTube. */
export function channelFromSnippet(snippet = "", title = "") {
  const sn = String(snippet || "").replace(/\s+/g, " ").trim();
  const clean = (c) => String(c || "").replace(/^[\s·•|-]+|[\s·•|-]+$/g, "").trim();
  const ok = (c) => c.length >= 2 && c.length <= 60 && !/^(youtube|watch|video|videos)$/i.test(c)
    && !/https?:|www\.|\d+\s*(min|hour|day|week|month|year)s?\s+ago/i.test(c)
    && c.toLowerCase() !== String(title || "").toLowerCase();
  let m = sn.match(/^(.{2,60}?)\s*[·•|]\s*YouTube\b/i);
  if (m && ok(clean(m[1]))) return clean(m[1]);
  m = sn.match(/\bYouTube\s*[·•|]\s*(.{2,60}?)(?:\s*[·•|]|$)/i);
  if (m && ok(clean(m[1]))) return clean(m[1]);
  m = sn.match(/\bby\s+([^·•|]{2,60}?)(?:\s*[·•|]|$)/i);
  if (m && ok(clean(m[1]))) return clean(m[1]);
  return "";
}
export async function fetchImages(query) {
  const ent = entityOfQuery(query);
  const [site, bing, web, commons, wiki] = await Promise.allSettled([
    ent ? fetchDomainSite(query) : Promise.resolve(null),
    fetchBingImages(query),
    fetchBingWebBatch(query, 1),
    (async () => {
      const u = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrnamespace=6&gsrlimit=20&prop=imageinfo&iiprop=url&iiurlwidth=400&format=json`;
      const r = await fetch(u, { headers: { "User-Agent": "RESearchBot/1.0 (+https://rawanasearch.github.io/RESearch/)" }, signal: timeoutSignal(5000) });
      if (!r.ok) return [];
      const d = await r.json();
      return Object.values(d.query?.pages || {}).map((pg) => {
        const ii = pg.imageinfo?.[0]; if (!ii) return null;
        return { title: pg.title.replace(/^File:/, "").replace(/\.[a-z]+$/i, ""), url: ii.descriptionurl, thumb: ii.thumburl || ii.url, source: "commons" };
      }).filter(Boolean);
    })(),
    (async () => {
      // Page images in the language typed first (si/ta Wikipedia), then en.
      const lang = queryLang(query);
      const langs = lang === "en" ? ["en"] : [lang, "en"];
      const per = await Promise.allSettled(langs.map(async (L) => {
        const u = `https://${L}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=10&prop=pageimages&piprop=thumbnail&pithumbsize=500&format=json`;
        const r = await fetch(u, { headers: { "User-Agent": "RESearchBot/1.0 (+https://rawanasearch.github.io/RESearch/)" }, signal: timeoutSignal(5000) });
        if (!r.ok) return [];
        const d = await r.json();
        return Object.values(d.query?.pages || {}).filter((pg) => pg.thumbnail?.source).map((pg) => ({
          title: pg.title, url: `https://${L}.wikipedia.org/wiki/${encodeURIComponent(pg.title.replace(/ /g, "_"))}`,
          thumb: pg.thumbnail.source, source: "wikipedia-image",
        }));
      }));
      return per.flatMap((x) => x.status === "fulfilled" ? x.value : []);
    })(),
  ]);
  const out = [], seen = new Set();
  const push = (x) => { const k = imageIdentity(x.thumb); if (!k || seen.has(k)) return; seen.add(k); out.push(x); };
  if (site.status === "fulfilled" && site.value?.images) site.value.images.forEach(push);
  // Bing Images goes LAST: from datacenter IPs its head is stock/abstract
  // junk ("blue whale sri lanka" -> orange wave backgrounds). Real page
  // images + Commons/Wikipedia lead, like Google Images; Bing fills depth.
  // og:image of top relevant pages (Google Images is mostly page images too)
  const pages = [...curatedIntentResults(query),
    ...(web.status === "fulfilled" ? dedupeAndRank(web.value.items || [], query) : [])]
    .filter((r, i, a) => !/youtube\.com|facebook\.com/.test(r.url) && a.findIndex((x) => x.url === r.url) === i).slice(0, 10);
  const ogs = await Promise.allSettled(pages.map(async (pg) => {
    const { text } = await fetchText(pg.url, 250000);
    const thumb = parseOgImage(text, pg.url);
    const imgs = extractPageImages(text, pg.url, pg.title);
    return [...(thumb ? [{ title: pg.title, url: pg.url, thumb, source: "page-image", ...imageDims(thumb) }] : []), ...imgs];
  }));
  for (const o of ogs) if (o.status === "fulfilled") o.value.forEach(push);
  if (commons.status === "fulfilled") relevantOnly(commons.value, query).forEach(push);
  if (wiki.status === "fulfilled") relevantOnly(wiki.value, query).forEach(push);
  if (bing.status === "fulfilled") bing.value.forEach(push);
  const intent = queryIntent(query);
  return diversifyImages(out.filter((x) => {
    if (isJunkImageUrl(x.thumb) || isTinyOrIconImage(x, query)) return false;
    if (/wallpaper/i.test(x.title || "") && !/wallpaper/i.test(query)) return false;
    if (/(abstract|background|vector art|stock photo|clipart|free images?\s*:)/i.test(x.title || "")
        && !/(abstract|background|vector|stock|clipart)/i.test(query)) return false;
    if (/^(logo|home|image|img|banner|untitled)$/i.test((x.title || "").trim())) return false;
    if (/(colou?r palette|hex code|shades of|colou?r codes)/i.test(x.title || "")
        && !/(colou?r|palette|hex)/i.test(query)) return false;
    if (intent === "exam") return /paper|exam|past/i.test(x.title || "") || x.source === "page-image" || x.source === "official-image";
    if (intent === "news") return /lanka|adaderana|newsfirst|dailymirror|hirunews|lankadeepa|newswire/i.test(`${x.title} ${x.url}`) || (x.source === "page-image" && /\.lk\//.test(x.url || ""));
    if (intent === "shopping") return /50,?000|sri lanka|daraz|ikman|singer|abans|galaxy|redmi|samsung|xiaomi|oppo|vivo|realme|iphone|honor|infinix|tecno/i.test(`${x.title} ${x.url}`) || (x.source === "page-image" && /\.lk\//.test(x.url || ""));
    return true;
  }), query).slice(0, 36).map((x) => {
    // Source caption = the site the image lives on (Google Images style),
    // not our internal pipeline label ("page-image"/"commons").
    let host = ""; try { host = new URL(x.url).hostname.replace(/^www\./, ""); } catch {}
    return host ? { ...x, host, source: host } : x;
  });
}
export async function fetchYouTubeVideos(query) {
  const ent = entityOfQuery(query);
  const personQ = ent?.person?.length ? ent.person.join(" ") : "";
  const variants = [...new Set([personQ, query].filter(Boolean))].flatMap((q) => [`${q} site:youtube.com`, `${q} youtube`]);
  const [site, bingVid, ytSearch, ...web] = await Promise.allSettled([
    ent ? fetchDomainSite(query) : Promise.resolve(null),
    fetchBingVideos(query),
    fetchYouTubeSearch(personQ || query),
    ...variants.map((v) => fetchBingWeb(v)),
  ]);
  const out = [], seen = new Set();
  const byKey = new Map();
  const push = (v) => { const id = youtubeIdOf(v.url); const k = id || v.url; if (!k) return;
    const prev = byKey.get(k);
    if (prev) { // enrich first-seen row with duration/date/channel it lacked
      if (!prev.duration && v.duration) { prev.duration = v.duration; prev.durationSec = v.durationSec || 0; }
      if (!prev.date && v.date) prev.date = v.date;
      if ((!prev.channel || prev.channel === "YouTube") && v.channel) prev.channel = v.channel;
      return;
    }
    seen.add(k); byKey.set(k, v); out.push(v); };
  // Official channel videos are trusted (Sinhala titles may not match the query text).
  const trusted = new Set();
  if (site.status === "fulfilled" && site.value?.videos) site.value.videos.forEach((v) => { trusted.add(youtubeIdOf(v.url) || v.url); push(v); });
  const found = [];
  for (const w of web) if (w.status === "fulfilled") for (const r of w.value.items || []) {
    const id = youtubeIdOf(r.url); if (!id) continue;
    found.push({ title: String(r.title || "").replace(/\s*-\s*YouTube\s*$/i, ""), url: `https://www.youtube.com/watch?v=${id}`,
      snippet: r.snippet || "YouTube", channel: channelFromSnippet(r.snippet, r.title) || "YouTube", source: "youtube", date: r.date || "",
      thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` });
  }
  relevantOnly(found, query).forEach(push);
  if (ytSearch.status === "fulfilled") ytSearch.value.forEach(push);
  if (bingVid.status === "fulfilled") relevantOnly(bingVid.value, query)
    .forEach((v) => push({ ...v, channel: v.channel || "", snippet: v.snippet || "" }));
  for (const v of out) if (!v.channel || v.channel === "YouTube") {
    const ch = channelFromSnippet(v.snippet, v.title); if (ch) v.channel = ch;
  }
  return rankVideos(out, query, trusted).slice(0, 20);
}
/* Relevance ranking: term coverage in title/snippet, LK/official boost, multi-source consensus. */
/* Foreign utility junk: when the query is an LK local-utility lookup
   (CEB/waterboard/NLB/railway/gold — lkOfficialResults hit), another
   country's service is not a result, it is junk (live: electricity bill
   check -> Pakistan PESCO/FESCO/LESCO + Texas; water bill -> NYC/Texas;
   lottery -> Pennsylvania/Powerball + exam-results page; train -> Amtrak;
   gold -> US spot-price dealers). Explicit foreign queries never trigger
   lkOfficialResults, so they are untouched. */
const FOREIGN_UTILITY_JUNK = /\b(pakistan|pakistani|pesco|fesco|lesco|bijli|wasa|saudi|riyadh|qatar|kuwait|oman|bahrain|texas|dallas|durham|carolina|fort worth|west des moines|nyc311|new york city|pennsylvania|powerball|mega millions|amtrak|apmex|kitco|monex|powerwizard|lotterypost|lotteryusa|nylottery|national-lottery|india|indian|odisha|uppcl|bescom|msedcl|tneb|kseb|apspdcl|tsspdcl|bangladesh|dubai|london|wbsedcl|west bengal|k-electric|kelectric|michiganlottery|jmbullion|xauusd|at&t|energyfactbook|saveonenergy|bullionvault|tradingeconomics|by state)\b|lottery\.(net|co\.uk)|goldprice\.(org|com)|tradingview\.com|att\.com|gold\.co\.uk|state\.gov|usa\.gov|usps\.com|america\.gov|ustraveldocs\.com|usvisa-info\.com|golden state|gswater\.com|nyc\.gov|city of new york/i; /* ranking13b */
/* ranking9b restore (SERP21): worker.js imports isRankingJunk for thin-pool
   extras, but a fleet merge dropped the export — main failed to load.
   Mirrors the rankResults drop gate below. */

/* ranking16: subject-teacher index junk. Live 2026-12-21 "english teacher
   sri lanka": mackenzie/rainbow 1-2, then notes.lk HND appointment list,
   tamilguru gazette PDFs titled "English", rchem.lk (chemistry, english
   MEDIUM), island.lk + hirunews.lk news homepages, ictcampus.lk; and
   "english classes" page 1 filled with panthi.lk accounting/ICT/french/
   science/physics tuition pages. Google drops all of these: wrong intent
   (gazette/appointment/news) or wrong subject. Guards: appointment/gazette/
   jobs/news intent in the query keeps those rows; curated-lk rows (already
   subject-matched) are never dropped. */
/* ranking24: widen subjects (panthi western-music/civics/dancing/drama/art/
   religion/health/technology/media pages escaped ranking16 on english
   teacher queries) + generic montessori/diploma intent junk (vau.ac.lk
   Montessori workshop ranked for english/maths/sinhala teacher; notes.lk
   diploma/MA admission pages for sinhala teacher). Intent guards keep
   montessori/diploma/degree queries. Cache keys bumped so exact queries
   refresh immediately instead of serving 1h stale junk. */
const RANKING16_SUBJECTS = ["english","physics","chemistry","maths","biology","ict","accounting","economics","business","french","science","sinhala","tamil","history","geography","agriculture","commerce","literature","music","civics","dancing","drama","art","buddhism","islam","christianity","hinduism","health","technology","media","statistics","logic","political","german","japanese","chinese","korean","hindi","arabic","engineering","medicine","law"];
const RANKING16_SPECIALIST = { "rchem.lk":"chemistry", "echem.lk":"chemistry", "ictcampus.lk":"ict", "ictworld.lk":"ict", "hitict.com":"ict", "rwphysics.com":"physics", "ap.lk":"physics", "aimaths.lk":"maths", "mackenzieenglish.lk":"english", "rainbowenglish.lk":"english", "tharindukrishantha.lk":"accounting", "mrbs.lk":"business" };
export function teacherIndexJunk(it, query) {
  if (!it || it.source === "curated-lk") return false;
  const nq = normalizeQuery(query);
  if (!/\b(teachers?|classes|tuition)\b/.test(nq)) return false;
  if (/\b(appointment|gazette|vacanc\w*|jobs?|news|newspaper)\b/.test(nq)) return false;
  let host = "", path = "";
  try { const u = new URL(it.url); host = u.hostname.replace(/^www\./, "").toLowerCase(); path = u.pathname.toLowerCase(); } catch { return false; }
  const title = (it.title || "").toLowerCase();
  const qSubj = RANKING16_SUBJECTS.filter((x) => new RegExp("\\b" + x + "\\b").test(nq) || (x === "maths" && /\bmath\b/.test(nq)));
  // News homepage is not a teacher/class result ("english" = language of paper).
  if (/^(island|hirunews|adaderana|dailymirror|newsfirst|newswire|lankadeepa|ft|sundaytimes|dailynews|ceylontoday|themorning)\.lk$/.test(host)
      && (path === "/" || path === "")) return true;
  // Gazette / teaching-appointment lists and generic-title upload PDFs.
  if (/gazette|appointment[- ]list|teaching[- ]appointment/.test(path + " " + title)) return true;
  if (/wp-content\/uploads\//.test(path) && /\.pdf$/.test(path)
      && title.trim().split(/\s+/).filter(Boolean).length <= 2) return true;
  // ranking24: preschool/montessori training is not a subject-teacher result.
  if (/montessori|preschool|pre-school/.test(path + " " + title)
      && !/montessori|preschool|pre-school|nursery/.test(nq)) return true;
  // ranking24: university diploma/degree admission pages (notes.lk) are not tuition.
  if (host === "notes.lk" && /\b(diploma|master|degree|bachelor|phd|programme|program)\b/.test(title)
      && !/\b(diploma|degree|master|university|admission)\b/.test(nq)) return true;
  // ranking24: Teacher's Day celebration pages are not teacher/class listings.
  if (/teacher'?s[- ]day|teachers[- ]day/.test(path + " " + title)
      && !/\b(day|celebration|wish\w*)\b/.test(nq)) return true;
  // ranking24: book/film titles are not teacher/class listings (live
  // 2026-12-21: en.wikipedia "The English Teacher (1945 novel)" #10).
  // ranking25: live title is stripped to "The English Teacher" (no
  // "(1945 novel)" suffix) — check URL path + snippet too, wikipedia only
  // for the snippet form so real class pages mentioning a book stay.
  if ((/\((\d{4} )?(novel|film|book|movie)\)/.test(title)
       || /[_\-/](novel|film|movie)([_\-/.)]|$)/.test(path)
       || (/wikipedia\.org$/.test(host)
           && /\b(is a|was a) (\d{4} )?(novel|film|book|movie)\b/.test((it.snippet || "").toLowerCase())))
      && !/\b(novel|book|film|movie|story|author)\b/.test(nq)) return true;
  if (!qSubj.length) return false;
  // ranking24: generic panthi categories (primary grades, London A/L) with
  // no query subject in the slug are not subject-teacher results.
  if (host === "panthi.lk" && /tuition-classes/.test(path)
      && /(primary|grade-[1-5]|london-a-l)/.test(path)
      && !qSubj.some((x) => path.includes(x))) return true;
  // Wrong-subject panthi tuition page (slug names another subject only).
  if (host === "panthi.lk" && /tuition-classes/.test(path)) {
    const slugSubj = RANKING16_SUBJECTS.filter((x) => path.includes(x) || (x === "maths" && path.includes("math")));
    if (slugSubj.length && !slugSubj.some((x) => qSubj.includes(x))) return true;
  }
  // Wrong-subject specialist homepage (english-medium chemistry != english).
  const spec = RANKING16_SPECIALIST[host];
  if (spec && !qSubj.includes(spec) && (path === "/" || path === "")) return true;
  return false;
}
export function isRankingJunk(it, query) {
  if (!it || it.source === "curated-lk") return false;
  if (teacherIndexJunk(it, query)) return true; /* ranking16 (.lk junk: before .lk guard) */
  const lkUtility = lkOfficialResults(query).length > 0 || lkTeacherResults(query).length > 0;
  if (!lkUtility) return false;
  const hay = `${it.title || ""} ${it.snippet || ""} ${it.url || ""}`;
  let host = ""; try { host = new URL(it.url).hostname; } catch {}
  const nq = normalizeQuery(query);
  const explicitForeign = /\b(us|usa|america|american|india|indian|pakistan|pakistani|uk|london|england|saudi|dubai|australia|canada|singapore|malaysia)\b/.test(nq);
  const lkHay = /sri lanka|\blk\b|ceylon|colombo|sinhala/i.test(hay) || /[\u0D80-\u0DFF\u0B80-\u0BFF]/.test(hay);
  if (/\b(teachers?|classes|tuition)\b/.test(nq) && /\.ac\.lk$/i.test(host) /* lk19 */
      && !/university|lecturer|professor/.test(nq)) return true;
  if (explicitForeign || lkHay || /\.lk$/i.test(host)) return false;
  return FOREIGN_UTILITY_JUNK.test(hay) || /\.gov(\.[a-z]{2})?$/i.test(host) /* ranking13b foreign gov */
    || (/\bvisa\b/.test(nq) && !/card|payment|credit|debit/.test(nq)
        && /(^|\.)visa\.[a-z.]+$|(^|\.)visaonline\.com$/i.test(host))
    || (/\bvisa\b/.test(nq) && /wikipedia\.org\/wiki\/Visa_Inc/i.test(it.url || ""))
    || (/\b(teachers?|classes|tuition)\b/.test(nq) && /wikipedia\.org$/i.test(host))
    || (lkOfficialResults(query).length > 0 && /wikipedia\.org$/i.test(host)) /* lk16 */
    || (lkOfficialResults(query).length > 0 && /(^|\.)youtube\.com$/i.test(host)
        && !/\b(teachers?|classes|tuition|video|song|music)\b/.test(nq)); /* lk16 */
}
export function rankResults(items, query, brandTerms = []) {
  const panelEnt = entityOfQuery(query);
  const lkUtility = lkOfficialResults(query).length > 0 || lkTeacherResults(query).length > 0; /* ranking9 */
  const priceIntent = queryIntent(query) === "shopping";
  const siblings = panelEnt?.panel ? siblingEntityHosts(panelEnt) : new Set();
  const distinctive = (panelEnt?.name || "").toLowerCase().split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3 && !["university", "sri", "lanka", "news", "super", "official"].includes(w));
  const terms = [...new Set(normalizeQuery(query).split(" ").filter((t) => t.length > 1 && !STOP_WORDS.has(t)))];
  const curatedOrder = new Map(); /* lk19 curated order is the ranking */ items.forEach((it) => { if (it.source === "curated-lk" && !curatedOrder.has(normalizeUrl(it.url))) curatedOrder.set(normalizeUrl(it.url), curatedOrder.size); });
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
      if (/(^|\.)(rwphysics\.com|echem\.lk|mytutor\.lk|edumix\.lk|vertexaca\.lk|notes\.lk|govdoc\.lk|advancedlevel\.lk|studybank\.lk|pastpaper\.com\.lk|pastpapers\.club|hiroshmendis\.com|academy\.idasara\.org|ap\.lk)$/i.test(h))
        score += /physics|chemistry|maths|biology|english|tuition|teacher|class|past|guruwaru|a\/l|o\/l/i.test(query) ? 18 : 6;
      if (/wikipedia\.org$/i.test(h)) score += 3;
      if (/(^|\.)srilankacricket\.lk$/i.test(h) && /cricket/i.test(query)) score += 90; // official authority
      if (/(^|\.)doenets\.lk$/i.test(h) && /\bresults?\b|ප්‍රතිඵල|முடிவுகள்|doenets|examinations department/i.test(query)) score += 90; // official results source first (Google navigational intent)
    } catch {}
    score += ((counts.get(normalizeUrl(it.url)) || 1) - 1) * 10;
    if (it.source === "research-index") score += 12;
    if (it.source === "curated-lk") {
      // Verified official LK site is the navigational answer (Google LK):
      // it must beat generic YouTube explainers (live: railway timetable,
      // colombo weather, විදුලි බිල all had YouTube first, official 3rd).
      let official = false;
      try { const hh = new URL(it.url).hostname.replace(/^www\./, "");
        official = LK_OFFICIAL.some((e) => new URL(e.url).hostname.replace(/^www\./, "") === hh)
          // Verified LK teacher site is the navigational answer for a
          // subject-teacher query, same tier as official (live: physics
          // teacher sri lanka had YouTube x2 above RWphysics, +60 vs +110).
          || (/^(rwphysics\.com|echem\.lk|hiroshmendis\.com|vertexaca\.lk|ap\.lk|panthi\.lk|esiphala\.lk|mackenzieenglish\.lk|rainbowenglish\.lk|rchem\.lk|aimaths\.lk|ictworld\.lk|hitict\.com|ictcampus\.lk|tharindukrishantha\.lk)$/.test(hh)
              && /\b(teachers?|classes|tuition|academy)\b|ගුරුවර|පන්ති/.test(normalizeQuery(query))); } catch {}
      // Price intent: LK shops with prices are the answer, YouTube reviews
      // second (live: a55/iphone 15 price had YouTube 1st/2nd above Daraz).
      let shop = false;
      try { shop = /(^|\.)(daraz\.lk|ikman\.lk|singersl\.com|abansgroup\.com)$/i.test(new URL(it.url).hostname); } catch {}
      score += official ? 150 - (curatedOrder.get(normalizeUrl(it.url)) || 0) * 45 /* lk19 */ : (priceIntent && shop) ? 135 : 60;
    }
    if (it.source === "official-site") score += 500; // exact domain homepage always first
    if (it.source === "official-page") score += 140;
    if (it.source === "official-social") score += 120;
    if (it.source === "youtube") score += 110;
    // Navigational intent ("echem login"): matching official page beats
    // the homepage (+500); generic social/videos sink below it.
    const intent = entityIntent(query);
    if (intent && panelEnt) {
      if (isIntentPage(it, query)) {
        score += 800;
        if (intent.key === "login" && /student/i.test(it.url)) score += 60; // student login before instructor/cm
      }
      if (it.source === "official-social" || it.source === "youtube") score -= 250;
    }
    // Sibling entities (other universities for "university of peradeniya")
    // are "People also search for", not top results for this entity.
    if (siblings.size && it.source !== "official-site") {
      try {
        const h = new URL(it.url).hostname.replace(/^www\./, "").toLowerCase();
        const isSibling = [...siblings].some((d) => h === d || h.endsWith("." + d))
          || (/university/i.test(panelEnt.type || "") && /\.ac\.lk$/.test(h) && h !== panelEnt.dom);
        if (isSibling && !distinctive.some((t) => title.includes(t))) score -= 160;
      } catch {}
    }
    let drop = false;
    if (lkUtility && it.source !== "curated-lk") {
      const hay = `${it.title || ""} ${it.snippet || ""} ${it.url || ""}`;
      let host = ""; try { host = new URL(it.url).hostname; } catch {}
      if (FOREIGN_UTILITY_JUNK.test(hay)) score -= 180;
      /* ranking7: known foreign-service junk is DROPPED, not sunk — a sunk
         row still fills page 1 when the LK pool is thin (live: lottery
         results sri lanka = NLB then 5 US lottery rows; passport sri
         lanka = immigration.gov.lk then 10 US passport rows; electricity
         bill check kept Pakistan/Saudi YouTube). Explicit foreign intent
         in the query ("us visa sri lanka") keeps those rows, sunk only. */
      const nq = normalizeQuery(query);
      const explicitForeign = /\b(us|usa|america|american|india|indian|pakistan|pakistani|uk|london|england|saudi|dubai|australia|canada|singapore|malaysia)\b/.test(nq);
      const lkHay = /sri lanka|\blk\b|ceylon|colombo|sinhala/i.test(hay) || /[\u0D80-\u0DFF\u0B80-\u0BFF]/.test(hay);
      if (!explicitForeign && !lkHay && !/\.lk$/i.test(host)
          && (FOREIGN_UTILITY_JUNK.test(hay)
              || (/\bvisa\b/.test(nq) && !/card|payment|credit|debit/.test(nq)
                  && /(^|\.)visa\.[a-z.]+$|(^|\.)visaonline\.com$/i.test(host)) /* ranking8 */
              || (/\bvisa\b/.test(nq) && /wikipedia\.org\/wiki\/Visa_Inc/i.test(it.url || ""))
              || /\.gov(\.[a-z]{2})?$/i.test(host) /* ranking13b */
              || (/\b(teachers?|classes|tuition)\b/.test(nq) && /wikipedia\.org$/i.test(host)))) /* ranking9 */
        drop = true;
      // General LK localisation (Google LK): on an LK utility lookup a
      // result with no Sri Lanka signal at all is foreign filler (live:
      // Saudi electric bill 2nd, lotterypost/national-lottery.co.uk 2nd/3rd,
      // Durham/Carolina water, global gold spot charts). LK YouTube
      // explainers and Wikipedia keep their place.
      const lkSignal = /sri lanka|\blk\b|ceylon|colombo|sinhala|dialog|mobitel|ceb\b/i.test(hay)
        || /[\u0D80-\u0DFF\u0B80-\u0BFF]/.test(hay);
      if (!lkSignal && !/\.lk$/i.test(host) && !/wikipedia\.org$/i.test(host)) score -= 90;
      if (/\b(teachers?|classes|tuition)\b/.test(nq) && /\.ac\.lk$/i.test(host) /* lk20 drop, sink was not enough on thin pool */
          && !/university|lecturer|professor/.test(nq)) drop = true;
      if (lkOfficialResults(query).length > 0 /* lk16b */
          && (/(^|\.)youtube\.com$/i.test(host) || /wikipedia\.org$/i.test(host))
          && !/\b(teachers?|classes|tuition|video|song|music)\b/.test(nq)) score -= 130;
      // "lottery results" is not an exam: exam-results pages are junk here.
      if (/lotter/i.test(query) && /exam|a\/l|o\/l|scholarship/i.test(hay)) score -= 180;
      if (/gold price|gold rate/i.test(query) && /(goldprice\.org|tradingview\.com)/i.test(host)) score -= 120;
    }
    /* ranking7: Cricket Wireless (US phone carrier) is junk for the sport
       (live: "crickett sri lanka" had cricketwireless.com #2/#4). */
    try {
      const hh = new URL(it.url).hostname;
      if (/cricket+/i.test(query) && /(^|\.)cricketwireless\.com$/i.test(hh)
          && !/wireless|phone|plan|mobile|carrier/i.test(query)) drop = true;
    } catch {}
    if (teacherIndexJunk(it, query)) drop = true; /* ranking16 */
    if (!isRelevant(it, query, brandTerms)) score -= 200; // zero-match junk sinks below everything
    return { it, i, score, drop };
  });
  return scored.filter((x) => !x.drop)
    .sort((a, b) => b.score - a.score || a.i - b.i).map((x) => x.it);
}
/* Google-style host diversity: one site (e.g. Wikipedia) must not fill the
   whole first page. Max 2 results per host in the top 10 for non-entity
   queries; the rest are deferred, not dropped. Entity/domain queries keep
   many pages from the official site, like Google sitelinks. */
export function diversifyHosts(ranked, query = "") {
  const ent = entityOfQuery(query);
  if ((ent && !ent.panel) || ranked.length <= 3) return ranked;
  const hostOf = (x) => { try { const h = new URL(x.url).hostname.replace(/^www\./, "");
    return /(wikipedia|youtube|facebook)\.(org|com)$/.test(h) ? h.split(".").slice(-2).join(".") : h; } catch { return ""; } };
  const counts = new Map(), head = [], deferred = [];
  const officialHost = ent?.dom || "";
  for (const x of ranked) {
    const h = hostOf(x), n = counts.get(h) || 0;
    const isOfficial = officialHost && (h === officialHost || h.endsWith("." + officialHost));
    if (!isOfficial && head.length < 10 && n >= 2) { deferred.push(x); continue; }
    counts.set(h, n + 1); head.push(x);
    if (head.length === 10) { /* remaining keep ranked order after deferred */ }
  }
  // Deferred items go right after the first page, before deeper results.
  return [...head.slice(0, 10), ...deferred, ...head.slice(10)];
}
export function cleanSitelinks(ranked) { // entity16: no homepage-title / duplicate sitelinks
  try {
    const top = ranked[0];
    const topHost = new URL(top.url).hostname.replace(/^www\./, "");
    const norm = (t) => String(t || "").toLowerCase().split("|")[0]
      .replace(/\bweb\s*$/, "").replace(/[^a-z0-9]+/g, " ").trim();
    const topNorm = norm(top.title);
    const seen = new Set(), links = [];
    for (const x of ranked.slice(1)) {
      let u; try { u = new URL(x.url); } catch { continue; }
      if (u.hostname.replace(/^www\./, "") !== topHost || isTrackingJunkUrl(x.url)) continue; // entity11
      if (u.pathname === "/" || u.pathname === "") continue;
      let title = x.title;
      if (norm(title) === topNorm) { // login page titled as homepage
        const slug = slugTitle(x.url);
        if (!slug || norm(slug) === topNorm) continue;
        title = slug;
      }
      const key = norm(title);
      if (!key || seen.has(key)) continue; // 2025 Results Web == 2025 Results
      seen.add(key);
      links.push({ title, url: x.url });
      if (links.length >= 6) break;
    }
    return links;
  } catch { return []; }
}
function dedupeAndRank(items, query = "", brandTerms = []) {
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
      ...(item.thumb ? { thumb: item.thumb } : {}),
      ...(item.kind && item.kind !== "page" ? { kind: item.kind } : {}),
    });
  }
  const relevant = clean.filter((it) => isRelevant(it, query, brandTerms));
  const pool = relevant; // relevant only — an honest short page beats unrelated junk
  let ranked = rankResults(pool, query, brandTerms);
  const rankEnt = entityOfQuery(query);
  if (rankEnt) {
    // Google entity order: official site, its pages (sitelinks), YouTube
    // channel/videos, then Facebook/Instagram/social, then the rest.
    // Panel entities (university of colombo, sri lanka cricket, daraz)
    // skipped this, so social rows interleaved above official pages.
    // Intent queries ("echem login") keep score order after the intent
    // page: social/videos already sink there.
    const intent = entityIntent(query);
    const intentFirst = intent ? ranked.filter((x) => isIntentPage(x, query)) : [];
    const rest = ranked.filter((x) => !intentFirst.includes(x));
    if (intent && rankEnt.panel) {
      ranked = [...intentFirst, ...rest];
    } else {
      const grp = (src) => rest.filter((x) => x.source === src);
      const pages = grp("official-page");
      ranked = [...intentFirst, ...grp("official-site"), ...pages.slice(0, 6),
        ...grp("youtube"), ...grp("official-social"), ...pages.slice(6),
        ...rest.filter((x) => !/^official-|^youtube$/.test(x.source || ""))];
    }
  }
  ranked = deferSiblingResults(diversifyHosts(ranked, query), query);
  // Sitelinks: other pages from the top result's host, Google-style.
  if (ranked.length) {
    const links = cleanSitelinks(ranked); // entity16
    if (links.length >= 2) ranked[0] = { ...ranked[0], sitelinks: links };
  }
  return ranked.map((item, idx) => ({ ...item, rank: idx + 1 }));
}
/* Top summary box data: honest, sourced (domain meta description or Wikipedia extract). */
export async function fetchSummary(query, results) {
  const dom = entityOfQuery(query)?.dom;
  const top = (results || [])[0];
  if (dom && top && top.source === "official-site" && top.snippet && !/official website$/.test(top.snippet))
    return { title: top.title, text: top.snippet, source: dom, url: top.url };
  const terms = relevanceTerms(query);
  const wiki = (results || []).find((r) => /wikipedia\.org\/wiki\//.test(r.url || "")
    && terms.some((t) => (r.title || "").toLowerCase().includes(t)));
  if (wiki) {
    try {
      const u = new URL(wiki.url);
      const title = decodeURIComponent(u.pathname.replace("/wiki/", ""));
      const res = await fetch(`https://${u.hostname}/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
        { headers: { "User-Agent": "RESearchBot/1.0 (+https://rawanasearch.github.io/RESearch/)" }, signal: timeoutSignal(4000) });
      if (res.ok) {
        const d = await res.json();
        if (d.extract) return { title: d.title || wiki.title, text: d.extract, source: u.hostname, url: wiki.url, image: d.thumbnail?.source || "" };
      }
    } catch {}
    if (wiki.snippet) return { title: wiki.title, text: wiki.snippet, source: "wikipedia.org", url: wiki.url };
  }
  if (top && top.snippet && top.snippet.length > 60)
    return { title: top.title, text: top.snippet, source: (() => { try { return new URL(top.url).hostname.replace(/^www\./, ""); } catch { return top.source; } })(), url: top.url };
  return null;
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
    const ftM = query.match(/\bfiletype:([a-z0-9]+)/i); /* lk16 */
    const terms = [...new Set(tokenize(query.replace(/site:[a-z0-9.-]+/gi, " ").replace(/\bfiletype:[a-z0-9]+/gi, " ").replace(/"/g, " ")))].slice(0, 5);
    if (!terms.length) return { items: [] };
    if (env.DB) { // D1 index (RESearchBot scale-up); tables may not exist before first crawl
      const { results } = await env.DB.prepare(
        `SELECT p.title, p.url, p.desc, p.snippet, p.host, p.at, p.kind, p.image, p.lang, p.published, p.authority, SUM(po.score) AS s
         FROM postings po JOIN pages p ON p.id = po.page_id
         WHERE po.term IN (${terms.map(() => "?").join(",")})
         GROUP BY p.id ORDER BY (CASE WHEN p.kind = ? THEN 1 ELSE 0 END) DESC, s DESC LIMIT 30`).bind(...terms, ftM ? ftM[1].toLowerCase() : "").all(); /* lk16b */
      const qLang = /[\u0D80-\u0DFF]/.test(query) ? "si" : /[\u0B80-\u0BFF]/.test(query) ? "ta" : "en";
      const ownScore = (pg) => (pg.s || 0) + (ftM && pg.kind === ftM[1].toLowerCase() ? 60 : 0) /* lk16 file kind first */
        + (/\.lk$/i.test(pg.host || "") ? 15 : 0)
        + Math.min(20, (pg.authority || 0) * 6) // link-graph authority
        + (pg.lang === qLang ? 6 : 0) // language match
        + (pg.at && Date.now() - pg.at < 7 * 86400000 ? 5 : pg.at && Date.now() - pg.at < 30 * 86400000 ? 2 : 0); // freshness
      return { items: (results || [])
        .sort((a, b) => ownScore(b) - ownScore(a))
        .slice(0, 20)
        .filter((pg) => !siteM || pg.host.endsWith(siteM[1].toLowerCase()))
        .map((pg) => ({ title: pg.title, url: pg.url,
          snippet: (pg.kind && pg.kind !== "page" ? "[" + pg.kind.toUpperCase() + "] " : "") + (pg.desc || pg.snippet || ""),
          kind: pg.kind || "page", ...(pg.image ? { thumb: pg.image } : {}),
          source: "research-index", date: pg.published || (pg.at ? new Date(pg.at).toISOString() : "") })) };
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
      items.push({ title: pg.title, url: pg.url, snippet: pg.desc || pg.snippet || "",
        kind: pg.kind || "page", ...(pg.image ? { thumb: pg.image } : {}),
        source: "research-index", date: pg.at || "" });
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
  const ent = entityOfQuery(query);
  const dom = ent?.dom;
  // Local index, Brave (if key), Bing variants and (for domain queries) the
  // site's own pages/social/videos run in parallel.
  const [own, local, brave, bing, site, wiki] = await Promise.all([
    fetchOwnIndex(query, env), fetchLocalIndex(query, env), // own index on every page
    fetchBrave(query, env), fetchBingWebBatch(query, page),
    dom ? fetchDomainSite(query, page).catch(() => null) : Promise.resolve(null),
    page > 1 || (dom && !ent.panel) ? Promise.resolve([]) : fetchWikipedia(query),
  ]);
  if (brave.error) errors.push(brave.error);
  if (bing.error) errors.push(bing.error);
  transient = transient && brave.transient;
  const brandTerms = site?.brandTerms || [];
  // Panel entities: official home + a few sitelinks/social/videos for the
  // panel, not 14 official pages flooding a diverse result list.
  const siteItems = ent?.panel
    ? [...(site?.items || []).filter((x) => x.source === "official-page").slice(0, 4),
       ...(site?.items || []).filter((x) => x.source !== "official-page")]
    : (site?.items || []);
  let items = [...(site?.home ? [site.home] : []), ...siteItems,
    ...curatedIntentResults(query, page),
    ...own.items, ...local.items, ...brave.items, ...bing.items, ...wiki];
  if (items.length === 0) {
    const sx = await fetchSearxng(query, env);
    if (sx.error) errors.push(sx.error);
    transient = transient && sx.transient;
    items = sx.items;
  }
  let results = dedupeAndRank(items, query, brandTerms);
  const topHosts = new Set(results.slice(0, 10).map((r) => { try { return new URL(r.url).hostname.replace(/^www\./, ""); } catch { return ""; } }));
  if (page === 1 && (results.length < 5 || (!(dom && !ent.panel) && results.length >= 5 && topHosts.size <= 3))) { // Bing is flaky from datacenter IPs: one retry with the page-2 expansion set
    const retry = await fetchBingWebBatch(query, 2).catch(() => ({ items: [] }));
    if (retry.items.length) results = dedupeAndRank([...items, ...retry.items], query, brandTerms);
  }
  if (page === 1 && results.length < 5 && !(dom && !ent.panel)) {
    // Thin-pool fan-out (Google query fan-out): core-topic YouTube +
    // Wikipedia + verified LK recipe sites, relevance-gated in
    // dedupeAndRank, so this adds depth, not junk (kiribath was n=1).
    const topic = coreTopic(query);
    const [yt, wikiCore] = await Promise.all([
      fetchYouTubeSearch(topic).catch(() => []),
      topic !== normalizeQuery(query) ? fetchWikipedia(topic).catch(() => []) : Promise.resolve([]),
    ]);
    const ytUseful = yt.filter((x) => /music|song|lyrics|official video/i.test(query)
      || !/\b(music video|official music|song|lyrics|audio)\b/i.test(x.title || ""));
    const extra = [...curatedFoodResults(query), ...ytUseful.slice(0, 4), ...wikiCore];
    if (extra.length) results = dedupeAndRank([...items, ...extra], query, brandTerms);
  }
  results = applyOperators(results, query); // site:/-word/filetype: are filters, not topic words
  const opWild = parseOperators(query); // RS_WILD2
  if (page === 1 && opWild.wildcardPhrases.length && results.length < 3) {
    const wparts = opWild.wildcardPhrases[0].split(/\s*\*\s*/).filter(Boolean);
    const wretry = await fetchBingWeb(wparts.map((p) => `"${p}"`).join(" "), 1).catch(() => ({ items: [] }));
    if (wretry.items.length)
      results = applyOperators(dedupeAndRank([...items, ...wretry.items], query, brandTerms), query);
  }
  const hasMore = dom && !ent.panel
    ? (site ? site.totalPages > page * site.perPage : false)
    : results.length >= 10 || (page === 1 && results.length >= 3 && !!queryIntent(query));
  // Google-style entity blocks for the SERP: channel + videos, images row,
  // social (Facebook/Instagram/…) — all strictly entity-related.
  let entity = null;
  if (dom && page === 1 && site?.home) {
    const socialAll = results.filter((x) => x.source === "official-social" ||
      /(facebook|instagram|tiktok)\.com/.test(x.url || ""));
    const channel = socialAll.find((x) => /youtube\.com\/(@|channel\/|c\/|user\/)/.test(x.url || "")) || null; // entity11
    const seenS = new Set();
    entity = {
      dom, brand: ent.name || site.brand || dom, person: (ent.person || []).join(" "),
      name: ent.name || "", type: ent.type || "",
      // Knowledge-panel facts, sourced from the official site itself.
      subject: ent.subject || "", officialUrl: site.home.url,
      description: panelDescription(site.home.snippet, ent),
      peopleAlsoSearchFor: peopleAlsoSearchFor(ent),
      image: (site.images || [])[0]?.thumb || site.panelImage || "",
      channel: channel ? { title: channel.title, url: channel.url } : null,
      videos: (site.videos || []).slice(0, 6),
      images: (site.images || []).length ? site.images.slice(0, 12) : (site.panelImage ? [{ title: ent.name || site.brand || dom, url: site.home.url, thumb: site.panelImage, source: "official-image" }] : []), // entity11
      social: socialAll.filter((x) => x !== channel && !/youtu\.be\/|youtube\.com\/watch/.test(x.url || "") && !seenS.has(x.url) && seenS.add(x.url)).slice(0, 6), // entity11
    };
  }
  return { results, errors, hasMore, entity, transient: results.length === 0 && transient };
}

function edgeKeyFor(query) {
  return new Request(`https://search.internal/v52/${encodeURIComponent(query)}`);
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
  return `web_search:v61:lk:${query}`;
}

async function fetchFresh(query, env, ctx, page = 1) {
  const up = await runUpstream(query.replace(/\u0001p\d+$/, ""), env, page);
  const summary = page === 1 ? await fetchSummary(query.replace(/\u0001p\d+$/, ""), up.results).catch(() => null) : null;
  const payload = {
    query, page, hasMore: !!up.hasMore, summary, entity: up.entity || null,
    related: page === 1 ? relatedFor(query.replace(/\u0001p\d+$/, "")) : [],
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

export async function searchEntireWeb(rawQuery, env = {}, ctx = null, page = 1, opts = {}) {
  page = Math.min(10, Math.max(1, parseInt(page, 10) || 1));
  // Google spelling: confident typos search the corrected query; the
  // payload carries the correction so the SERP can show "Showing results
  // for X / Search instead for Y" (exact=1 is that escape hatch).
  const correction = opts.exact ? null : correctSpelling(rawQuery);
  const payload = await searchCached(correction ? correction.corrected : rawQuery, env, ctx, page);
  return correction ? { ...payload, correction } : payload;
}
async function searchCached(rawQuery, env = {}, ctx = null, page = 1) {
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

/* ===== AI Overview grounding (Google-style) =====
   Google AI Overviews start from the ranked results, may run related
   "query fan-out" searches, write only from those pages, and link the
   pages that support each claim (diverse source cards, inline citations).
   Sensitive (health/money/legal) topics get a higher bar. These helpers
   give RESearch the same shape with no API key: ranked results in,
   cited extractive overview out when no model is available. */
export function cleanSnippet(snippet) {
  return String(snippet || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/^\s*(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2}, \d{4}\s*[·—-]\s*/i, "")
    .replace(/^\s*\d+\s+(seconds?|minutes?|hours?|days?|weeks?|months?|years?)\s+ago\s*[·—-]\s*/i, "")
    .replace(/\s+/g, " ").replace(/…/g, "").trim()
    // Page furniture glued to the claim ("Key points About 1 in 4...",
    // "PDF Photosynthesis Infographic Photosynthesis is...") is not part
    // of the source text — cards must not show what the answer cleaned.
    .replace(/^key points?[:\s]+/i, "")
    .replace(/^pdf\s+[^.!?]{0,60}?\binfographic\s+/i, "")
    .replace(/^(pdf|infographic)[:\s]+/i, "")
    .replace(/\s*\b(read|learn|see) more\s*$/i, "");
}
export function overviewSources(results, max = 6, query = "") {
  const ent = query ? entityOfQuery(query) : null;
  const terms = query ? relevanceTerms(query) : [];
  // Entity grounding must be strong: "Roshan" alone pulled Hrithik Roshan /
  // Dota Roshan into the rwphysics.com overview. Require the domain, the
  // brand, or the person's full name in the snippet or host.
  const strong = ent ? [ent.dom, ent.name ? ent.name.toLowerCase() : ent.dom.split(".")[0], (ent.person || []).join(" ")].filter(Boolean) : null;
  // LK gate: a Sri Lanka query with a usable .lk source grounds on LK
  // sources, not a foreign carrier page that merely mentions "phone".
  const lkQuery = /sri lanka|\blk\b/i.test(query || "");
  const hasLk = lkQuery && (results || []).some((r) => {
    try { return new URL(r.url).hostname.replace(/^www\./, "").endsWith(".lk"); } catch { return false; }
  });
  const perHost = new Map(), seen = new Set(), out = [];
  for (const r of results || []) {
    let host = "";
    try { const u = new URL(r.url); if (!/^https?:$/.test(u.protocol)) continue; host = u.hostname.replace(/^www\./, ""); } catch { continue; }
    // Canonical source identity: www/non-www, http/https, tracking
    // params and language variants (/es/...) are the SAME page — Google
    // shows it once (kiribath cited islandsmile.org twice, [3] and [4]).
    let key;
    try {
      const u = new URL(r.url);
      const params = [...u.searchParams.entries()]
        .filter(([k]) => !/^(utm_|fbclid|gclid|ref$|source$)/i.test(k)).sort();
      const path = u.pathname.replace(/\/(es|fr|de|pt|it|nl|ru|zh|ja|ko)(\/|$)/i, "/").replace(/\/$/, "") || "/";
      key = host + path + (params.length ? "?" + params.map(([k, v]) => k + "=" + v).join("&") : "");
    } catch { key = r.url; }
    if (seen.has(key)) continue;
    if (r.source === "curated-lk" && /[?&](s|q|query)=/.test(r.url)) continue;
    const snippet = cleanSnippet(r.snippet);
    // Foreign-language snippet for an English query is not grounding
    // (restored gate: Spanish Mayo duplicate in dengue overview).
    if (query && !/[^\x00-\x7F]/.test(query)) {
      const foreign = (snippet.toLowerCase().match(/\b(es|una|el|la|los|las|enfermedad|que|con|por|para|und|die|das|est|une|les|des)\b/g) || []).length;
      if (foreign >= 3) continue;
    }
    if (snippet.length < 30) continue; // grounding needs real text, not a bare title
    // The snippet itself must talk about the query (drops course-promo /
    // navigation snippets that ranked on title alone).
    if (hasLk && !host.endsWith(".lk")) continue;
    if (strong) {
      const hay = `${snippet} ${r.title || ""}`.toLowerCase();
      if (host !== ent.dom && !host.endsWith("." + ent.dom) && !strong.some((t) => hay.includes(t))) continue;
    } else if (terms.length && !terms.some((t) => snippet.toLowerCase().includes(t))) continue;
    const group = /(wikipedia|youtube|facebook)\.(org|com)$/.test(host) ? host.split(".").slice(-2).join(".") : host;
    const cap = group === host ? 2 : 1; // diverse sources, like Google's display step
    if ((perHost.get(group) || 0) >= cap) continue;
    perHost.set(group, (perHost.get(group) || 0) + 1); seen.add(key);
    let card = snippet;
    if (card.length > 340) { // end on a sentence/word, never mid-word ("process that re")
      const cut = card.slice(0, 340), dot = cut.lastIndexOf(". ");
      card = dot > 180 ? cut.slice(0, dot + 1) : cut.slice(0, cut.lastIndexOf(" ")).trim();
    }
    out.push({ n: out.length + 1, title: (r.title || host).trim(), url: r.url, host,
      snippet: card, source: r.source || "web", date: r.date || "" });
    if (out.length >= max) break;
  }
  return out;
}
export function isFoodQuery(query) {
  return /\b(kiribath|kottu|hoppers?|appa|pol roti|string hoppers?|wattalappan|kokis|kavum|achcharu|sambol|curry|biryani|fried rice|recipe|ingredients?)\b/i.test(query || "");
}
export function fanOutQueries(query) {
  const q = normalizeQuery(query);
  const fanEnt = entityOfQuery(q);
  if (!q || (fanEnt && !fanEnt.panel)) return [];
  const healthTopic = q.replace(/\s+(warning signs?|severe symptoms?|symptoms?|prevention|treatment|causes?)$/, "").trim();
  if (healthTopic && healthTopic !== q && isSensitiveQuery(q)) {
    if (/prevention$/.test(q)) return [`${healthTopic} prevention tips`, `how to prevent ${healthTopic}`];
    if (/treatment$/.test(q)) return [`${healthTopic} treatment`, `${healthTopic} when to seek medical care`];
    if (/causes?$/.test(q)) return [`what causes ${healthTopic}`, `${healthTopic} causes risk factors`];
    return [`${healthTopic} warning signs severe symptoms`, `${healthTopic} when to seek medical care`];
  }
  const cookDish = (q.match(/^how (?:to|do i|can i) (?:make|cook|prepare|bake)\s+(.+)$/) || [])[1];
  if (cookDish && isFoodQuery(q))
    return [`${cookDish} recipe ingredients`, `how to make ${cookDish} steps`];
  if (isFoodQuery(q) && !/^how\b/.test(q)) {
    const dish = q.replace(/\s+(recipe|ingredients?)$/, "");
    return [`${dish} recipe ingredients`, `how to make ${dish}`];
  }
  const vs = q.split(/\s+(?:vs\.?|versus)\s+/);
  if (vs.length === 2 && vs.every((x) => x.length > 1))
    return [`${vs[0]} pros and cons`, `${vs[1]} pros and cons`];
  if (/^how\b/.test(q)) return [`${q} steps`, `${q} common mistakes`];
  if (/^why\b/.test(q)) return [`${q} reasons`, `${q} effects`];
  if (/^what (is|are)\b/.test(q)) return [`${q} examples`, `${q.replace(/^what (is|are)\s+/, "")} uses`];
  if (/^best\b/.test(q)) return [`${q} reviews`, `${q} price sri lanka`];
  if (q.split(" ").length >= 4) return [`${q} explained`];
  if (isSensitiveQuery(q)) return [`${q} symptoms`, `${q} prevention`];
  if (q.split(" ").length <= 2) return [`${q} explained`, `${q} importance examples`];
  return [];
}
export function isSensitiveQuery(query) {
  return /\b(cancer|diabetes|dengue|pregnan\w*|medicine|dosage|symptoms?|disease|blood pressure|cholesterol|vaccine|loan|interest rate|invest\w*|shares?|tax|legal|lawyer|court|visa refusal)\b/i.test(query || "");
}
function overviewFacet(t) {
  const x = t.toLowerCase();
  if (/symptom|warning sign|severe|medical emergency|abdominal pain|persistent vomiting|bleeding|restlessness|difficulty breathing|high fever|headache|vomiting|skin rash|joint pains?/.test(x)) return "symptoms";
  if (/prevent|repellent|avoid|protect yourself|control mosquitoes|standing water|window screens/.test(x)) return "prevention";
  if (/treated|treatment|medicine|see a doctor|hospital|recovery (generally|usually|takes)/.test(x)) return "treatment";
  if (/important|critical|essential|makes life/.test(x)) return "importance";
  if (/convert(s|ed)? (light|sunlight)|light energy|chlorophyll|light reaction|calvin cycle|absorb(s)? (sunlight|light|carbon)|carbon dioxide, water|chemical energy|glucose and oxygen/.test(x)) return "process";
  if (/^\S+( \S+){0,3} (is|are|was|were) (a|an|the)\b/.test(x)) return "definition";
  if (/ingredients?|made (from|with)|coconut milk|rice flour/.test(x)) return "ingredients";
  if (/\bcook|boil|stir|simmer|serve[ds]? (with|for|hot)|step-by-step/.test(x)) return "method";
  if (/caused by|spread by|transmitted|bite of|carried by/.test(x)) return "causes";
  return "other";
}
export function extractiveOverview(sources, maxBullets = 4, query = "") {
  // Candidate claims: complete, cleaned sentences per source.
  const cands = [];
  (sources || []).forEach((src, si) => {
    const raw = cleanSnippet(src.snippet).replace(/\s*Read more\s*$/i, "")
      .replace(/([a-z0-9])\.(com|lk|org|net|gov|ac|edu|io|co)\b/gi, "$1\u0001$2");
    const sentences = (raw.match(/[^.!?]+[.!?]+/g) || (/\([a-z0-9.\u0001-]+\)\s*—/.test(raw) ? [raw] : []))
      .map((x) => x.replace(/\u0001/g, ".").trim())
      // Meta/navigation and curated search-page stubs ("Sri Lankan
      // kiribath recipe with ingredients and step-by-step method —
      // Hungry Lankan.") describe a page, they are not claims.
      .filter((t) => t.length >= 25
        && !(!/\b(us|usa|united states|america)\b/i.test(query || "")
          && /\b(united states|u\.s\.|americans?|us travell?ers?|continental us|us states|travell?ers? (to|from) the (us|united states))\b/i.test(t))
        && !/^(learn about|read more|click|sign up|subscribe|welcome to|login\b)/i.test(t)
        && !/^(in this|this) (primer|article|study|review|paper|guide|page|overview)\b/i.test(t)
        && !/\bet al\.?$/i.test(t) && !/\b(read|learn) more\b/i.test(t)
        && !/website overview including|featured pages for/i.test(t)
        && !/\b(recipe|ingredients?|cooking tips)\b[^.!?]{0,50}—\s*\S/i.test(t));
    sentences.forEach((t, ti) => cands.push({ t, n: src.n, si, ti, facet: overviewFacet(t),
      words: new Set(t.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2)) }));
  });
  if (!cands.length) return "";
  const chosen = [], facets = new Set();
  const overlaps = (c) => chosen.some((p) => {
    const inter = [...c.words].filter((w) => p.words.has(w)).length;
    return c.words.size && inter / Math.min(c.words.size, p.words.size || 1) > 0.5;
  });
  const symptomTerms = (t) => (t.toLowerCase().match(/high fever|headache|vomiting|muscle|joint pains?|skin rash|itching|nausea|fatigue|warning signs?|severe|medical emergency|abdominal pain|bleeding|restlessness|difficulty breathing|seek (medical )?care/g) || []).length;
  const info = (c) => (c.facet !== "other" ? 2 : 0) + (/\d/.test(c.t) ? 1 : 0)
    + ((c.t.match(/,/g) || []).length >= 2 ? 1 : 0) + Math.min(c.t.length, 200) / 200
    + (symptomTerms(c.t) >= 2 ? 3 : 0) + (/\bmay include\b/i.test(c.t) ? 1 : 0)
    + (/symptom|warning sign/i.test(query || "") ? Math.min(symptomTerms(c.t), 6) : 0)
    - (/^severe \w+ is a medical emergency\.?$/i.test(c.t)
        && !/warning sign|severe/i.test(query || "") ? 4 : 0)
    // A warning-signs query wants the severe-signs claim first, not
    // the generic symptom list that merely scores more commas.
    + (/warning sign/i.test(query || "")
      ? ((c.t.toLowerCase().match(/warning signs?|severe|medical emergency|abdominal pain|persistent vomiting|bleeding|restlessness|difficulty breathing/g) || []).length) * 2 : 0);
  // Lead: first source's opening claim + its most informative
  // different-facet sentence (dengue: definition + the symptom list,
  // which the old first-sentences cut dropped).
  const wantsSymptoms = /symptom|warning sign/i.test(query || "");
  const wantsMethod = /^how\b.*\b(make|cook|prepare|bake)\b|\b(recipe|ingredients?)\b/i.test(query || "");
  const intentFacet = wantsSymptoms ? ["symptoms"]
    : /\bprevent(ion|ing)?\b|how to avoid\b/i.test(query || "") ? ["prevention"]
    : /\btreatment\b|how is \w+ treated\b/i.test(query || "") ? ["treatment"]
    : /\bcauses?\b|what causes\b/i.test(query || "") ? ["causes"]
    : /\bingredients?\b/i.test(query || "") ? ["ingredients", "method"]
    : wantsMethod ? ["method", "ingredients"]
    : /^how (does|do|is|are)\b.*\b(work|happen|form|grow)\b/i.test(query || "") ? ["process"]
    : null;
  const isStatOnly = (c) => /\babout \d+ in \d+\b|\b\d+ in \d+ people\b/i.test(c.t)
    && symptomTerms(c.t) === 0;
  const lead = (intentFacet
    ? cands.filter((c) => intentFacet.includes(c.facet)).sort((a, b) => info(b) - info(a) || a.si - b.si)[0]
      || cands.filter((c) => !isStatOnly(c)).sort((a, b) => info(b) - info(a) || a.si - b.si)[0]
    : null) || cands[0];
  chosen.push(lead); facets.add(lead.facet);
  const leadExtra = cands.filter((c) => c.si === lead.si && c !== lead
      && c.facet !== lead.facet && c.facet !== "definition" && !isStatOnly(c) && !overlaps(c))
    .sort((a, b) => info(b) - info(a))[0];
  if (leadExtra && lead.t.length + leadExtra.t.length <= 340) {
    chosen.push(leadExtra); facets.add(leadExtra.facet);
  }
  // Bullets: greedy facet coverage. A second definition of the same
  // thing (Cleveland/Mayo repeating Wikipedia) is never a bullet.
  const bulletSrc = new Set();
  while (chosen.length - (leadExtra && chosen.includes(leadExtra) ? 2 : 1) < maxBullets) {
    const pool = cands.filter((c) => !chosen.includes(c) && c.facet !== "definition" && !isStatOnly(c)
      && !bulletSrc.has(c.si) && !(c.si === lead.si && chosen.some((p) => p.si === c.si && p !== lead))
      && !overlaps(c));
    if (!pool.length) break;
    pool.sort((a, b) => ((facets.has(b.facet) ? 0 : 4) + info(b) - b.si * 0.3)
      - ((facets.has(a.facet) ? 0 : 4) + info(a) - a.si * 0.3));
    const pick = pool[0];
    chosen.push(pick); facets.add(pick.facet); bulletSrc.add(pick.si);
  }
  const leadText = chosen.filter((c) => c === lead || c === leadExtra)
    .map((c) => c.t).join(" ");
  const lines = [`${leadText} [${lead.n}]`];
  for (const c of chosen) if (c !== lead && c !== leadExtra) lines.push(`• ${c.t} [${c.n}]`);
  return lines.join("\n");
}
export function overviewFollowups(query) {
  // AI Mode follow-ups are questions that continue the topic, not related
  // searches ("what is photosynthesis youtube" helps nobody).
  const q = normalizeQuery(query); if (!q) return [];
  const ent = entityOfQuery(q);
  if (ent) {
    const brand = ent.name || ent.dom.split(".")[0];
    const capB = brand.charAt(0).toUpperCase() + brand.slice(1);
    // AI Mode continues with questions even for a site/teacher entity;
    // related searches ("rw physics youtube") are SERP chips, not follow-ups.
    return ent.subject && !ent.panel
      ? [`What classes does ${capB} offer?`, `How do I join ${capB} classes?`,
         `Where is the ${brand} youtube channel?`, `How do I contact ${capB}?`]
      : [`What is ${capB}?`, `What does ${capB} offer?`,
         `Where is the ${brand} youtube channel?`, `How do I contact ${capB}?`];
  }
  let topic = q.replace(/^(what is|what are|how to|how do i|why is|why do|best)\s+/, "").trim() || q;
  topic = topic.replace(/\s+in sri lanka$/, "").replace(/(\s+(warning signs?|severe symptoms?|symptoms?|treatment|causes?|prevention))+$/, "").trim() || topic;
  const cap = topic.charAt(0).toUpperCase() + topic.slice(1);
  if (/warning sign|severe/.test(q) && isSensitiveQuery(q))
    return [`When should I go to hospital for ${topic}?`, `What are the symptoms of ${topic}?`,
      `How is severe ${topic} treated?`, `How can ${topic} be prevented?`];
  if (isSensitiveQuery(q) && /prevention$/.test(q) && !/symptom|treatment/.test(q))
    return [`What are the symptoms of ${topic}?`, `What are the warning signs of ${topic}?`,
      `How is ${topic} treated?`, `What causes ${topic}?`];
  if (isSensitiveQuery(q) && /treatment$/.test(q) && !/symptom|prevention/.test(q))
    return [`What causes ${topic}?`, `When should I see a doctor for ${topic}?`,
      `How can ${topic} be prevented?`, `What are the symptoms of ${topic}?`];
  if (isSensitiveQuery(q) && /symptom|dengue|diabetes|cancer|disease/.test(q))
    return [`What causes ${topic}?`, `How is ${topic} treated?`, `When should I see a doctor for ${topic}?`, `How can ${topic} be prevented?`];
  if (isFoodQuery(q) && !/^how\b/.test(q)) {
    const dish = topic.replace(/\s+(recipe|ingredients?)$/, "");
    if (/\b(recipe|ingredients?)\b/.test(q))
      return [`How do I make ${dish} step by step?`, `What is ${dish} served with?`,
        `What are the variations of ${dish}?`, `How long does ${dish} take to make?`];
    return [`What ingredients do I need for ${dish}?`, `How do I make ${dish} step by step?`,
      `What is ${dish} served with?`, `What are the variations of ${dish}?`];
  }
  const processTopic = (q.match(/^how (?:does|do|is|are)\s+(.+?)\s+(?:work|happen|form|grow)\b/) || [])[1];
  if (processTopic) {
    const capP = processTopic.charAt(0).toUpperCase() + processTopic.slice(1);
    return [`Why is ${processTopic} important?`, `${capP} step by step`,
      `What are examples of ${processTopic}?`, `${capP} explained simply`];
  }
  if (/^how\b/.test(q))
    return [`What do I need to ${topic}?`, `How long does it take to ${topic}?`, `What mistakes should I avoid when I ${topic}?`, `${cap} step by step`];
  if (/^why\b/.test(q))
    return [`What are the main reasons for ${topic}?`, `What happens because of ${topic}?`, `How can ${topic} be prevented?`, `${cap} explained simply`];
  if (/\bvs\.?\b|versus|difference between/.test(q))
    return [`${cap}: pros and cons`, `Which is better value in Sri Lanka?`, `${cap} price in Sri Lanka`, `${cap} reviews`];
  if (/^best\b|price|buy/.test(q))
    return [`Which ${topic} is best value in Sri Lanka?`, `${cap} price in Sri Lanka`, `${cap} reviews`, `Where can I buy ${topic} in Sri Lanka?`];
  if (/^what (is|are)\b/.test(q))
    return [`Why is ${topic} important?`, `What are examples of ${topic}?`, `How does ${topic} work?`, `${cap} explained simply`];
  return [`Why is ${topic} important?`, `How does ${topic} work?`, `What are examples of ${topic}?`, `${cap} in Sri Lanka`];
}
// Is the asked facet actually present in the snippets, or only the
// facet word? "transmission, prevention, ..." in a navigation snippet
// counted as prevention coverage live, so passage grounding never
// read the page that answers it. Require a real claim shape.
export function overviewFacetMissing(sources, query = "") {
  const has = (re) => (sources || []).some((x) => re.test(x.snippet || ""));
  if (/warning sign|severe/i.test(query))
    return !has(/warning signs?|abdominal pain|persistent vomiting|bleeding|restlessness|difficulty breathing/i);
  if (/symptom/i.test(query))
    return !(sources || []).some((x) => /may include|high fever, headache/i.test(x.snippet || "")
      || ((x.snippet || "").toLowerCase().match(/high fever|headache|vomiting|skin rash|joint pains?/g) || []).length >= 2);
  if (/\bprevent(ion|ing)?\b|how to avoid\b/i.test(query))
    return !has(/repellent|standing water|avoid mosquito|prevent (mosquito|dengue|bites)|control mosquitoes|window screens/i);
  if (/\bingredients?\b/i.test(query))
    return !has(/cups? of|tablespoons?|teaspoons?|you will need|ingredients (include|:)/i);
  if (/^how\b.*\b(make|cook|prepare|bake)\b/i.test(query))
    return !(sources || []).some((x) => /\bcook|stir|simmer|boil/i.test(x.snippet || "")
      && !/prepared by cooking/i.test(x.snippet || ""));
  if (/^how (does|do|is|are)\b.*\b(work|happen|form|grow)\b/i.test(query))
    return !has(/convert|light energy|chlorophyll|carbon dioxide/i);
  return false;
}
export function overviewPassage(text, query = "") {
  const q = String(query || "").toLowerCase();
  const intent = /warning sign|severe/.test(q)
    ? /warning signs?|severe|medical emergency|abdominal pain|persistent vomiting|bleeding|restlessness|difficulty breathing|seek (medical )?care|go to (the )?hospital/
    : /symptom/.test(q)
    ? /symptoms?|high fever|headache|vomiting|skin rash|joint pains?|may include/
    : /\bprevent(ion|ing)?\b|how to avoid/.test(q)
    ? /prevent|repellent|mosquito bites|avoid|protect yourself|standing water|window screens|long sleeves|control mosquitoes/
    : /\btreatment\b|how is \w+ treated/.test(q)
    ? /treated|treatment|see a doctor|hospital|drink (plenty|fluids)|paracetamol|acetaminophen|rest/
    : /\bcauses?\b|what causes/.test(q)
    ? /caused by|spread by|transmitted|bite of|carried by/
    : /^how\b.*\b(make|cook|prepare|bake)\b|\b(recipe|ingredients?)\b/.test(q)
    ? /ingredients?|cups? of|tablespoons?|teaspoons?|\bgrams?\b|you will need|\bcook|boil|stir|simmer|add the|mix|serve/
    : /^how (does|do|is|are)\b.*\b(work|happen|form|grow)\b/.test(q)
    ? /convert|light energy|chlorophyll|absorb|carbon dioxide|glucose|oxygen|chemical energy/
    : null;
  const terms = relevanceTerms(query);
  const sentences = (String(text || "").replace(/\[(\d+|clarification needed|citation needed|edit)\]/gi, "")
    .replace(/\s+/g, " ").match(/[^.!?]+[.!?]+/g) || [])
    .map((x) => x.trim())
    .filter((t) => t.length >= 30 && t.length <= 320
      && !/^(learn about|read more|click|sign up|subscribe|welcome to|login\b|in this\b|this (article|page|guide)\b)/i.test(t)
      && !/\b(read|learn) more\b|cookie|privacy policy|all rights reserved/i.test(t)
      && !/\babout \d+ in \d+\b/i.test(t));
  const scored = sentences.map((t, i) => {
    const x = t.toLowerCase();
    const score = (intent && intent.test(x) ? 6 : 0)
      + terms.filter((w) => x.includes(w)).length * 2
      + ((t.match(/,/g) || []).length >= 2 ? 1 : 0) - i * 0.01;
    return { t, score };
  }).filter((c) => c.score >= (intent ? 6 : 4)).sort((a, b) => b.score - a.score);
  const picked = [];
  for (const c of scored) {
    if (picked.some((p) => p.t === c.t)) continue;
    picked.push(c);
    if (picked.length >= 2) break;
  }
  return picked.map((c) => c.t).join(" ").slice(0, 560);
}
export function reconcileCitedSources(answer, sources) {
  // Google shows the pages that support the answer. Cards never cited
  // (photosynthesis showed 6 sources, cited [1] and [6]) look like
  // grounding the text does not have — drop them and renumber [n].
  const cited = [...new Set(validCitations(answer, (sources || []).length))];
  if (!cited.length) return { answer, sources };
  const remap = new Map(cited.map((old, i) => [old, i + 1]));
  const out = cited.map((old) => ({ ...sources[old - 1], n: remap.get(old) }));
  const text = String(answer).replace(/\[(\d+)\]/g, (m, n) =>
    remap.has(+n) ? `[${remap.get(+n)}]` : m);
  return { answer: text, sources: out };
}
export function validCitations(answer, sourceCount) {
  const found = [...String(answer || "").matchAll(/\[(\d+)\]/g)].map((m) => +m[1]);
  return found.filter((n) => n >= 1 && n <= sourceCount);
}
