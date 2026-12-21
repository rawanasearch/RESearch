import assert from "node:assert";
const { parseRobots, robotsAllowed, normalizeCrawlUrl, crawlableUrl, indexPage, indexPages, enqueueUrls, runCrawl, crawlStats, crawlPriority, LK_TEACHER_SEEDS, isLkHost, isTeacherHost, parseCommonCrawl, selectBatch, fileKind, parseSitemap, crawlOne, extractStructured, detectLang, parseFeed, parseRobotsDirectives, removeFromIndex, parseRetryAfter, retryDelayMs, hostPauseMs, hostloadPauseMs, hostloadDelaySec, isSoft404, hostKey, isThinPage, queueHostCap, pruneQueueItems, queueCapExempt, QUEUE_STALE_MS, isLkRelevantUrl, sitemapLastmodBoost, sitemapLastmodTrust, d1GuardPerRun, summarizeCrawlRun, pickSitemapUrls, isD1LimitError, d1LimitResetMs, crawlBudgetPlan, estimateCrawlRunCost, D1_FREE, CRAWL_SEED_VERSION, recrawlTier, recrawlHours, sitemapFallbackUrls, feedCandidateUrls, recrawlQuota, queueHostSample, frontierHostCount, FRONTIER_MIN_HOSTS, parseCcCollections, ccIndexUrl, nextCcCursor, CC_FALLBACK_INDEXES, conditionalHeaders, lastmodMs } = await import("./worker.js");
const { searchEntireWeb, termWeights, rankResults } = await import("./searchEntireWeb.js");
let n = 0; const t = async (name, fn) => { await fn(); n++; console.log("ok", name); };

function fakeKV() {
  const m = new Map(); let writes = 0;
  m.set("crawl:stats", JSON.stringify({ pages: 0, runs: 0,
    lastSeed: new Date().toISOString(), lastDiscovery: new Date().toISOString(), seedVersion: CRAWL_SEED_VERSION }));
  return { m, get writes() { return writes; },
    async get(k, type) { const v = m.get(k); if (v == null) return null; return type === "json" ? JSON.parse(v) : v; },
    async put(k, v) { writes++; m.set(k, v); } };
}
const page = (title, body, links = "") =>
  `<html><head><title>${title}</title><meta name="description" content="${title} description"></head><body><article><h1>${title}</h1><p>${body.repeat(6)}</p>${links}</article></body></html>`;

await t("robots parsing + allow/disallow longest match", () => {
  const r = parseRobots("User-agent: *\nDisallow: /private/\nAllow: /private/public\nCrawl-delay: 5\n\nUser-agent: RESearchBot\nDisallow: /tmp/\nSitemap: https://x.example/sitemap.xml");
  assert.equal(robotsAllowed(r.rules, "/tmp/a"), false);      // our group wins over *
  assert.equal(robotsAllowed(r.rules, "/private/x"), true);
  assert.deepEqual(r.sitemaps, ["https://x.example/sitemap.xml"]);
  const star = parseRobots("User-agent: *\nDisallow: /private/\nAllow: /private/public");
  assert.equal(robotsAllowed(star.rules, "/private/secret"), false);
  assert.equal(robotsAllowed(star.rules, "/private/public/page"), true);
});
await t("url normalization + crawlable filter + SSRF", () => {
  assert.equal(normalizeCrawlUrl("https://Example.com/a/?utm_source=x&b=1#frag"), "https://example.com/a?b=1");
  assert.equal(crawlableUrl("http://127.0.0.1/admin"), null);
  assert.equal(crawlableUrl("https://example.com/login"), null);
  assert.ok(crawlableUrl("https://example.com/file.pdf"), "documents are indexable metadata");
  assert.equal(fileKind("https://example.com/past-paper.PDF"), "pdf");
  assert.equal(crawlableUrl("https://example.com/photo.jpg"), null);
  assert.equal(crawlableUrl("https://example.com/archive.zip"), null);
  assert.ok(crawlableUrl("https://adaderana.lk/news.php?id=1"));
});
await t("url canonical variants + internal search + duplicate cluster", async () => {
  // Faceted/sort/tracking/print/AMP variants collapse to the clean URL.
  assert.equal(normalizeCrawlUrl("https://shop.lk/shoes?sort=price&filter_color=red&utm_source=fb&gclid=x"),
    "https://shop.lk/shoes");
  assert.equal(normalizeCrawlUrl("https://x.lk/news/story/amp"), "https://x.lk/news/story");
  assert.equal(normalizeCrawlUrl("https://x.lk/index.html"), "https://x.lk/");
  assert.equal(normalizeCrawlUrl("https://x.lk/a?b=1&id=7"), normalizeCrawlUrl("https://x.lk/a?id=7&b=1"),
    "param order is not a new page");
  assert.ok(crawlableUrl("https://adaderana.lk/news.php?id=1"), "content params kept");
  assert.ok(crawlableUrl("https://x.lk/classes?page=2&lang=si"), "pagination/language kept");
  assert.equal(crawlableUrl("https://x.lk/?s=physics"), null, "WP internal search not crawled");
  assert.equal(crawlableUrl("https://x.lk/find?search=physics"), null);
  // Identical title+body under two URLs on one host = one index slot,
  // shortest (canonical) URL wins, in-batch and across batches (D1).
  const db = fakeD1(), env = { DB: db, POSTS_KV: fakeKV() };
  const body = "physics tuition classes past papers colombo kandy ".repeat(5);
  const out = await indexPages(env, [
    { url: "https://t.lk/home-copy", title: "Physics Classes", description: "", text: body },
    { url: "https://t.lk/", title: "Physics Classes", description: "", text: body },
    { url: "https://other.lk/", title: "Physics Classes", description: "", text: body }]);
  assert.equal(out[0].reason, "duplicate"); assert.equal(out[0].duplicateOf, "https://t.lk/");
  assert.equal(out[1].indexed, true);
  assert.equal(out[2].indexed, true, "same text on another host is its own page");
  const again = await indexPage(env, { url: "https://t.lk/welcome", title: "Physics Classes", description: "", text: body });
  assert.equal(again.reason, "duplicate"); assert.equal(again.duplicateOf, "https://t.lk/");
  assert.equal(db.pages.size, 2);
});
await t("term weights: title beats body, stopwords out", () => {
  const terms = termWeights("Sigiriya Rock Fortress", "", "the sigiriya garden and water garden ".repeat(3));
  assert.equal(terms[0][0], "sigiriya");
  assert.ok(!terms.some(([x]) => x === "the"));
});
await t("index + own-index search finds page, unchanged skipped", async () => {
  const kv = fakeKV(); const env = { POSTS_KV: kv };
  const doc = { url: "https://example.lk/sigiriya", title: "Sigiriya Rock Fortress Guide",
    description: "Visit Sigiriya", text: "Sigiriya rock fortress ancient palace gardens frescoes lion stairway ".repeat(4) };
  const r1 = await indexPage(env, doc); assert.equal(r1.indexed, true); assert.ok(r1.terms <= 30);
  const writesAfterFirst = kv.writes;
  const r2 = await indexPage(env, doc); assert.equal(r2.reason, "unchanged"); assert.equal(kv.writes, writesAfterFirst);
  globalThis.fetch = async () => new Response("<html></html>", { status: 200 }); // Bing etc: no results
  const found = await searchEntireWeb("sigiriya fortress", env);
  assert.equal(found.results[0].url, "https://example.lk/sigiriya");
  assert.equal(found.results[0].source, "research-index");
});
await t("queue dedupe", async () => {
  const kv = fakeKV(); const env = { POSTS_KV: kv };
  assert.equal(await enqueueUrls(env, ["https://a.example/", "https://a.example/", "https://b.example/x.pdf", "https://b.example/y.zip"]), 2);
  assert.equal(await enqueueUrls(env, ["https://a.example/"]), 0);
  assert.equal(await enqueueUrls(env, ["https://a.example/"], 0, "submit"), 1, "priority upgrade counts");
  const q = JSON.parse(kv.m.get("crawl:queue"));
  assert.equal(q.find((x) => x.url === "https://a.example/").src, "submit");
});
await t("crawl run: robots respected, politeness cap, links queued, stats", async () => {
  const kv = fakeKV(); const env = { POSTS_KV: kv, CRAWL_PAGES_PER_RUN: "4" };
  const fetched = [];
  globalThis.fetch = async (url) => {
    const u = String(url); fetched.push(u);
    if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nDisallow: /blocked/", { status: 200 });
    if (u.endsWith("/sitemap.xml")) return new Response("<urlset><url><loc>https://site.example/from-sitemap</loc></url></urlset>", { status: 200, headers: { "content-type": "text/xml" } });
    if (u.includes("/blocked/")) return new Response(page("Blocked", "secret blocked content here "), { status: 200, headers: { "content-type": "text/html" } });
    return new Response(page("Cricket News " + u.split("/").pop(), "sri lanka cricket match report stadium ",
      `<p><a href="/next-story">Next cricket story</a></p>`), { status: 200, headers: { "content-type": "text/html" } });
  };
  await enqueueUrls(env, ["https://site.example/a", "https://site.example/b", "https://site.example/c", "https://other.example/blocked/x"], 0, "seed");
  const stats = await runCrawl(env);
  assert.ok(!fetched.some((u) => u.includes("/blocked/x")), "robots-blocked page must not be fetched");
  assert.equal(stats.crawled, 4);            // 3 same-host pages (politeness cap) + blocked skipped
  assert.equal(stats.indexed, 3);
  assert.equal(stats.pages, 3);
  const queue = JSON.parse(kv.m.get("crawl:queue"));
  assert.ok(queue.some((q) => q.url === "https://site.example/next-story"), "outgoing link queued");
  assert.ok(queue.some((q) => q.url === "https://site.example/from-sitemap"), "sitemap urls queued");
});

await t("priority: submit/seed/news first", () => {
  assert.ok(crawlPriority("https://x.example/", 0, "submit") > crawlPriority("https://x.example/", 0, "link"));
  assert.ok(crawlPriority("https://adaderana.lk/n", 1, "link") > crawlPriority("https://x.example/", 1, "link"));
});
await t("KV batch index: 20 pages cost ~36 writes, not ~420", async () => {
  const kv = fakeKV(); const env = { POSTS_KV: kv };
  const docs = Array.from({ length: 20 }, (_, i) => ({ url: `https://s${i}.example/p`,
    title: `Topic${i} alpha${i} beta${i}`, description: "", text: `unique${i} words${i} content${i} topic${i} `.repeat(5) }));
  const out = await indexPages(env, docs);
  assert.equal(out.filter((r) => r.indexed).length, 20);
  assert.ok(kv.writes <= 20 + 16, `writes=${kv.writes}`);
});
function fakeD1() {
  const pages = new Map(), postings = [], queue = new Map();
  const exec = (sql, a) => {
    if (sql.startsWith("CREATE")) return { meta: { changes: 0 } };
    if (sql.startsWith("INSERT INTO pages")) { pages.set(a[0], { id: a[0], url: a[1], title: a[2], desc: a[3], snippet: a[4], host: a[5], hash: a[6], at: a[7], kind: a[8], image: a[9], content_type: a[10] }); return { meta: { changes: 1 } }; }
    if (sql.startsWith("UPDATE pages SET at")) { const pg = pages.get(a[1]); if (pg) pg.at = a[0]; return { meta: { changes: pg ? 1 : 0 } }; }
    if (sql.startsWith("UPDATE crawl_queue")) { const q = queue.get(a[1]); if (q) { q.tries = (q.tries || 0) + 1; q.next_at = a[0]; } return { meta: { changes: q ? 1 : 0 } }; }
    if (sql.startsWith("DELETE FROM pages")) { pages.delete(a[0]); return { meta: { changes: 1 } }; }
    if (sql.startsWith("DELETE FROM postings")) { for (let i = postings.length - 1; i >= 0; i--) if (postings[i].page_id === a[0]) postings.splice(i, 1); return { meta: { changes: 1 } }; }
    if (sql.startsWith("INSERT OR REPLACE INTO postings")) { postings.push({ term: a[0], page_id: a[1], score: a[2] }); return { meta: { changes: 1 } }; }
    if (sql.startsWith("INSERT INTO crawl_queue")) { const ex = queue.get(a[0]);
      if (ex) { if (a[3] > ex.priority) { ex.priority = a[3]; ex.src = a[2]; ex.next_at = 0; return { meta: { changes: 1 } }; } return { meta: { changes: 0 } }; }
      queue.set(a[0], { url: a[0], depth: a[1], src: a[2], priority: a[3], at: a[4], tries: 0, next_at: 0 }); return { meta: { changes: 1 } }; }
    if (sql.startsWith("DELETE FROM crawl_queue")) { queue.delete(a[0]); return { meta: { changes: 1 } }; }
    return { meta: { changes: 0 } };
  };
  const all = (sql, a) => {
    if (sql.includes("hash IN")) return { results: [...pages.values()].filter((p) => a.includes(p.hash)).map((p) => ({ id: p.id, url: p.url, host: p.host, hash: p.hash })) };
    if (sql.includes("SELECT id, hash")) return { results: a.map((id) => pages.get(id)).filter(Boolean).map((p) => ({ id: p.id, hash: p.hash, recrawl_h: 168, changes: 0 })) };
    if (sql.includes("GROUP BY kind")) { const m = new Map();
      for (const pg of pages.values()) m.set(pg.kind || "page", (m.get(pg.kind || "page") || 0) + 1);
      return { results: [...m.entries()].map(([kind, n]) => ({ kind, n })) }; }
    if (sql.includes("FROM crawl_queue")) return { results: [...queue.values()].filter((q) => !q.next_at || q.next_at <= Date.now()).sort((x, y) => y.priority - x.priority || x.at - y.at) };
    if (sql.includes("JOIN pages")) {
      const scores = new Map();
      for (const po of postings) if (a.includes(po.term)) scores.set(po.page_id, (scores.get(po.page_id) || 0) + po.score);
      return { results: [...scores.entries()].sort((x, y) => y[1] - x[1]).slice(0, 10).map(([id, s]) => ({ ...pages.get(id), s })) };
    }
    if (sql.includes("SELECT url FROM pages")) return { results: [...pages.values()]
      .filter((p) => (p.kind || "page") === "page" && p.at < a[0]).sort((x, y) => x.at - y.at).slice(0, 5).map((p) => ({ url: p.url })) };
    return { results: [] };
  };
  return { pages, postings, queue,
    prepare(sql) { const st = { args: [], bind(...a) { st.args = a; return st; },
      async run() { return exec(sql, st.args); }, async all() { return all(sql, st.args); },
      async first() { if (sql.includes("AS pages,")) return { pages: pages.size,
          lkPages: [...pages.values()].filter((p) => p.host.endsWith(".lk")).length,
          lkDomains: 0, teacherPages: 0, teacherDomains: 0,
          domains: new Set([...pages.values()].map((p) => p.host)).size,
          imagePages: [...pages.values()].filter((p) => p.kind === 'image').length,
          filePages: [...pages.values()].filter((p) => p.kind && p.kind !== 'page' && p.kind !== 'image').length,
          structuredPages: 0, dueRecrawl: 0, stalePages: 0 };
        if (sql.includes("AS lk FROM crawl_queue")) return { n: queue.size, lk: 0 };
        if (sql.includes("DISTINCT host")) return { n: new Set([...pages.values()].map((p) => p.host)).size };
        if (sql.includes("at <")) return { n: [...pages.values()].filter((p) => p.at < st.args[0]).length };
        if (sql.includes("COUNT(*") && sql.includes("pages")) return { n: pages.size };
        if (sql.includes("COUNT(*")) return { n: queue.size }; return null; } }; return st; },
    async batch(stmts) { const out = []; for (const s of stmts) out.push(await s.run()); return out; } };
}
await t("D1 index + search + queue priority + stats", async () => {
  const db = fakeD1(), kv = fakeKV(); const env = { DB: db, POSTS_KV: kv };
  await indexPage(env, { url: "https://example.lk/kandy", title: "Kandy Temple Guide", description: "Visit Kandy",
    text: "kandy temple tooth relic lake hills festival ".repeat(4) });
  assert.ok(db.postings.length > 3);
  globalThis.fetch = async () => new Response("<html></html>", { status: 200 });
  const found = await searchEntireWeb("kandy temple", env);
  assert.equal(found.results[0].url, "https://example.lk/kandy");
  assert.equal(found.results[0].source, "research-index");
  await enqueueUrls(env, ["https://low.example/a"], 2, "link");
  await enqueueUrls(env, ["https://high.example/b"], 0, "submit");
  const stats = await crawlStats(env);
  assert.equal(stats.backend, "d1"); assert.equal(stats.pages, 1); assert.equal(stats.queueSize, 2);
  assert.ok(stats.pagesPerDay <= 6000 && stats.pagesPerDay > 0); assert.equal(stats.robots, 25);
  assert.equal(stats.budget.readBudget, 3000000); assert.equal(stats.budget.writeBudget, 70000);
});
await t("robots cap 25: env 50 clamps to 25, pages/day 6000 (cron */6)", async () => {
  const stats = await crawlStats({ DB: fakeD1(), POSTS_KV: fakeKV(), CRAWL_CONCURRENCY: "50", CRAWL_PAGES_PER_RUN: "25" });
  assert.equal(stats.robots, 25); assert.ok(stats.pagesPerDay <= 6000); assert.ok(stats.budget.searchReserveReads > 0);
});
await t("D1 guard: busy day shrinks batch, normal day unchanged", () => {
  assert.equal(d1GuardPerRun(25, 0), 25);
  assert.equal(d1GuardPerRun(25, 3999), 25);
  assert.equal(d1GuardPerRun(25, 4000), 10);
  assert.equal(d1GuardPerRun(25, 5500), 5);
  assert.equal(d1GuardPerRun(8, 6000), 5);
});
await t("parallel crawl: 8 hosts fetched concurrently", async () => {
  const db = fakeD1(), kv = fakeKV(); const env = { DB: db, POSTS_KV: kv, CRAWL_PAGES_PER_RUN: "8", CRAWL_CONCURRENCY: "8" };
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /", { status: 200 });
    if (u.endsWith("/sitemap.xml")) return new Response("<urlset></urlset>", { status: 200 });
    await new Promise((r) => setTimeout(r, 120));
    return new Response(page("Parallel News", "parallel crawl speed test content "), { status: 200, headers: { "content-type": "text/html" } });
  };
  await enqueueUrls(env, Array.from({ length: 8 }, (_, i) => `https://host${i}.example/story`), 1, "link");
  const t0 = Date.now(); const stats = await runCrawl(env); const ms = Date.now() - t0;
  assert.equal(stats.indexed, 8);
  assert.ok(ms < 700, `parallel run took ${ms}ms (serial would be ~960ms+)`);
});

await t("LK + teacher sites: seeds, priority, ranking boost", () => {
  assert.ok(LK_TEACHER_SEEDS.some((u) => u.includes("rwphysics.com")), "RWphysics seeded");
  assert.ok(isLkHost("adaderana.lk") && !isLkHost("rwphysics.com"));
  assert.ok(isTeacherHost("www.rwphysics.com"));
  // teacher-seeds-v3: curated subject-teacher sites are crawler seeds too
  for (const h of ["rchem.lk", "aimaths.lk", "panthi.lk", "esiphala.lk",
    "mackenzieenglish.lk", "rainbowenglish.lk", "ictworld.lk", "hitict.com",
    "ictcampus.lk", "tharindukrishantha.lk"]) {
    assert.ok(LK_TEACHER_SEEDS.some((u) => u.includes(h)), h + " seeded");
    assert.ok(isTeacherHost("www." + h), h + " teacher host");
    assert.ok(isLkRelevantUrl(h), h + " LK-relevant");
  }
  assert.ok(LK_TEACHER_SEEDS.length >= 30, "teacher seeds grew: " + LK_TEACHER_SEEDS.length);
  assert.ok(LK_TEACHER_SEEDS.some((u) => u.includes("pixeliskole.lk")), "pixeliskole.lk seeded v6");
  assert.ok(LK_TEACHER_SEEDS.some((u) => u.includes("faizanjiffry.lk")), "faizanjiffry.lk seeded v5");
  assert.ok(LK_TEACHER_SEEDS.some((u) => u.includes("econlanka.com")), "econlanka.com seeded v5");
  for (const h of ["mrbs.lk", "epasala.org", "sisunet.lk"]) {
    assert.ok(LK_TEACHER_SEEDS.some((u) => u.includes(h)), h + " seeded v4");
    assert.ok(isTeacherHost("www." + h), h + " teacher host v4");
  }
  assert.ok(crawlPriority("https://news.lk/a", 1, "link") > crawlPriority("https://example.com/a", 1, "link"));
  assert.ok(crawlPriority("https://rwphysics.com/", 0, "teacher") > crawlPriority("https://example.com/", 0, "link"));
  const r = rankResults([
    { title: "Physics tuition classes", url: "https://example.com/physics", snippet: "physics tuition" },
    { title: "Physics tuition classes", url: "https://rwphysics.com/", snippet: "physics tuition" },
  ], "physics tuition");
  assert.equal(r[0].url, "https://rwphysics.com/");
});
await t("Common Crawl *.lk parse: host-diverse, non-LK dropped", () => {
  const lines = [
    { url: "https://a.lk/1" }, { url: "https://a.lk/2" }, { url: "https://a.lk/3" },
    { url: "https://b.com.lk/x" }, { url: "https://example.com/y" }, { url: "https://c.lk/file.pdf" },
  ].map((o) => JSON.stringify(o)).join("\n") + "\nnot json";
  const urls = parseCommonCrawl(lines);
  assert.deepEqual(urls.sort(), ["https://a.lk/1", "https://b.com.lk/x", "https://c.lk/file.pdf"],
    "breadth: one url per .lk host, foreign dropped");
});
await t("host-diverse batch: many sites before deep pages", () => {
  const q = [
    ...[1, 2, 3].map((i) => ({ url: `https://big.lk/p${i}` })),
    { url: "https://small.lk/" }, { url: "https://rwphysics.com/" },
  ];
  const batch = selectBatch(q, 3).map((b) => b.url);
  assert.deepEqual(batch, ["https://rwphysics.com/", "https://small.lk/", "https://big.lk/p1"], "teacher + new-site homes first, then deep pages");
});
await t("sitemap parse: lastmod newest first, entities decoded", () => {
  const xml = `<urlset><url><loc>https://a.lk/old?x=1&amp;y=2</loc><lastmod>2024-01-01</lastmod></url>
    <url><loc>https://a.lk/new</loc><lastmod>2026-12-01</lastmod></url></urlset>`;
  const entries = parseSitemap(xml);
  assert.equal(entries[0].url, "https://a.lk/new");
  assert.equal(entries[1].url, "https://a.lk/old?x=1&y=2");
});
await t("file + image metadata indexed from page, searchable, file queued", async () => {
  const db = fakeD1(), kv = fakeKV(); const env = { DB: db, POSTS_KV: kv, CRAWL_PAGES_PER_RUN: "1" };
  globalThis.fetch = async (url, opts) => {
    const u = String(url);
    if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /", { status: 200 });
    if (u.endsWith("/sitemap.xml")) return new Response("<urlset></urlset>", { status: 200 });
    if (opts?.method === "HEAD") return new Response(null, { status: 200, headers: { "content-type": "application/pdf", "content-length": "204800" } });
    return new Response(`<html><head><title>Physics Past Papers</title>
      <meta property="og:image" content="https://school.lk/img/physics-lab.jpg"></head><body><article>
      <h1>Physics Past Papers</h1><p>${"advanced level physics past paper questions answers marking scheme ".repeat(4)}</p>
      <p><a href="/files/2024-physics-past-paper.pdf">2024 Physics Past Paper PDF</a></p>
      <img src="/img/students-lab.jpg" alt="Students in physics laboratory">
      </article></body></html>`, { status: 200, headers: { "content-type": "text/html" } });
  };
  await enqueueUrls(env, ["https://school.lk/papers"], 0, "seed");
  const stats = await runCrawl(env);
  const kinds = [...db.pages.values()].map((p) => p.kind);
  assert.ok(kinds.includes("pdf"), "pdf metadata in D1: " + kinds);
  assert.ok(kinds.includes("image"), "image metadata in D1: " + kinds);
  assert.ok([...db.queue.keys()].some((u) => u.endsWith(".pdf")), "pdf queued for HEAD verify");
  assert.ok(stats.filePages >= 1 && stats.imagePages >= 1, JSON.stringify(stats));
  const found = await searchEntireWeb("physics past paper", env);
  assert.ok(found.results.some((r) => r.url.endsWith(".pdf")), "pdf findable in search");
});
await t("robots 5xx + http 500 retry with backoff, not dropped/banned", async () => {
  const db = fakeD1(), kv = fakeKV(); const env = { DB: db, POSTS_KV: kv, CRAWL_PAGES_PER_RUN: "2" };
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes("slow.lk")) return new Response("err", { status: 503 });
    if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /", { status: 200 });
    return new Response("err", { status: 500 });
  };
  await enqueueUrls(env, ["https://slow.lk/", "https://broken.example/x"], 0, "seed");
  const stats = await runCrawl(env);
  assert.equal(stats.retried, 2);
  assert.equal(db.queue.size, 2, "both stay queued for retry");
  assert.ok([...db.queue.values()].every((q) => q.tries === 1 && q.next_at > Date.now()));
  assert.ok(![...kv.m.keys()].some((k) => k === "robots:slow.lk"), "robots error not KV-cached");
});
await t("stale page recrawled even with a full queue; unchanged touches at", async () => {
  const db = fakeD1(), kv = fakeKV(); const env = { DB: db, POSTS_KV: kv, CRAWL_PAGES_PER_RUN: "3" };
  await indexPage(env, { url: "https://news.lk/story", title: "Old Cricket Story",
    description: "", text: "cricket match report stadium crowd wickets runs ".repeat(4) });
  const pg = [...db.pages.values()][0]; pg.at = Date.now() - 3 * 86400000;
  await enqueueUrls(env, Array.from({ length: 10 }, (_, i) => `https://filler${i}.example/x`), 2, "link");
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /", { status: 200 });
    if (u.endsWith("/sitemap.xml")) return new Response("<urlset></urlset>", { status: 200 });
    if (u.includes("news.lk")) return new Response(page("Old Cricket Story", "cricket match report stadium crowd wickets runs "),
      { status: 200, headers: { "content-type": "text/html" } });
    return new Response(page("Filler", "filler content words here now "), { status: 200, headers: { "content-type": "text/html" } });
  };
  await runCrawl(env);
  assert.ok([...db.pages.values()][0].at > Date.now() - 3600000, "stale page recrawled + touched");
});
await t("JS homepage with little text still indexed from title/nav", async () => {
  const env = { POSTS_KV: fakeKV() };
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /", { status: 200 });
    if (u.endsWith("/sitemap.xml")) return new Response("<urlset></urlset>", { status: 200 });
    return new Response(`<html><head><title>Gampaha Tuition Institute</title>
      <meta name="description" content="A/L classes Gampaha"></head><body><nav>
      <a href="/physics">Physics classes</a><a href="/chemistry">Chemistry classes</a>
      <a href="/maths">Combined maths</a></nav><div id="app"></div></body></html>`,
      { status: 200, headers: { "content-type": "text/html" } });
  };
  const r = await crawlOne(env, { url: "https://tuition.lk/", depth: 0, src: "teacher" }, { deferIndex: true });
  assert.ok(r.doc, "homepage doc produced");
  assert.ok(r.links.some((l) => l.url.endsWith("/physics")), "nav links discovered");
});

await t("structured: JSON-LD/canonical/hreflang/feed/lang", () => {
  const html = `<html lang="si"><head><link rel="canonical" href="https://news.lk/story-1">
    <link rel="alternate" hreflang="ta" href="https://news.lk/ta/story-1">
    <link rel="alternate" type="application/rss+xml" href="/feed.xml">
    <meta property="og:site_name" content="News LK">
    <script type="application/ld+json">{"@type":"NewsArticle","headline":"Cricket win","datePublished":"2026-12-20","author":{"name":"Nimal"}}</script>
    </head><body></body></html>`;
  const st = extractStructured(html, "https://news.lk/story-1?utm=x");
  assert.equal(st.canonical, "https://news.lk/story-1");
  assert.deepEqual(st.feeds, ["https://news.lk/feed.xml"]);
  assert.deepEqual(st.hreflangs, ["https://news.lk/ta/story-1"]);
  assert.equal(st.published, "2026-12-20"); assert.equal(st.author, "Nimal");
  assert.ok(st.text.includes("Cricket win"));
  assert.equal(detectLang("ශ්‍රී ලංකාව ක්‍රිකට් තරගය ජයග්‍රහණය කළේය අද දිනයේදී"), "si");
  assert.equal(detectLang("இலங்கை கிரிக்கெட் போட்டியில் வெற்றி பெற்றது இன்று"), "ta");
  assert.equal(detectLang("Sri Lanka won the cricket match today in Colombo stadium"), "en");
  // lang-ratio-quality: English body + si/ta nav must stay en; si/ta body
  // + English nav must stay si/ta; declared html lang lowers the bar.
  const enBody = "Sri Lanka won the cricket match in Colombo today. ".repeat(30);
  assert.equal(detectLang(enBody + "ශ්‍රී ලංකාව ක්‍රිකට් පුවත් මුල් පිටුව"), "en", "en page + si nav");
  assert.equal(detectLang(enBody + "இலங்கை கிரிக்கெட் செய்திகள் முகப்பு"), "en", "en page + ta nav");
  assert.equal(detectLang("ශ්‍රී ලංකාව ක්‍රිකට් තරගය ජයග්‍රහණය කළේය. ".repeat(10) + "Home News Sport Weather"), "si", "si page + en nav");
  assert.equal(detectLang("இலங்கை கிரிக்கெட் போட்டியில் வெற்றி பெற்றது. ".repeat(10) + "Home News Sport Weather"), "ta", "ta page + en nav");
  assert.equal(detectLang(enBody.slice(0, 600) + "ශ්‍රී ලංකාව ක්‍රිකට් තරගය ජයග්‍රහණය කළේය අද", "si"), "si", "declared si + real si share");
  const feed = parseFeed(`<rss><channel><item><link>https://a.lk/old</link><pubDate>Mon, 01 Dec 2025 00:00:00 GMT</pubDate></item>
    <item><link>https://a.lk/new</link><pubDate>Sun, 20 Dec 2026 00:00:00 GMT</pubDate></item></channel></rss>`);
  assert.equal(feed[0].url, "https://a.lk/new", "feed newest first");
  assert.ok(crawlPriority("https://a.lk/x", 1, "feed") > crawlPriority("https://a.lk/x", 1, "link"));
});
await t("crawl4 freshness2: recrawl tiers + feed pubDate + news sitemap", async () => {
  // News home: changing -> 6h floor, unchanged backs off 12/24/48 cap,
  // never the old flat >=24h park. Static inner: 30d cap kept.
  assert.equal(recrawlHours("https://adaderana.lk/", 12, true), 6, "news home changed floor 6h");
  assert.equal(recrawlHours("https://adaderana.lk/", 6, false), 12, "news home unchanged x2 from 6h");
  assert.equal(recrawlHours("https://adaderana.lk/", 48, false), 48, "news home cap 48h");
  assert.equal(recrawlHours("https://rwphysics.com/", 24, true), 12, "teacher home changed floor 12h");
  assert.equal(recrawlHours("https://rwphysics.com/", 168, false), 168, "home cap 7d");
  assert.equal(recrawlHours("https://example.lk/about/history", 360, false), 720, "static inner cap 30d");
  assert.equal(recrawlHours("https://example.lk/about/history", 720, true), 360, "static changed halves");
  assert.equal(recrawlHours("https://news.lk/story-1", 24, true), 12, "news inner floor 12h");
  assert.equal(recrawlHours("https://adaderana.lk/", 0, true, true), 12, "new news home fresh 12h");
  assert.equal(recrawlTier("https://a.lk/news/latest").floor, 12, "fast path tier");
  const atom = parseFeed(`<feed><entry><link rel="self" href="https://a.lk/feed.xml"/><link rel="alternate" href="https://a.lk/story-1"/><published>${new Date().toISOString()}</published></entry>
    <entry><link><![CDATA[https://a.lk/story-2]]></link><dc:date>2025-01-01T00:00:00Z</dc:date></entry></feed>`);
  assert.equal(atom[0].url, "https://a.lk/story-1", "atom alternate link, not rel=self feed");
  assert.ok(atom.some((x) => x.url === "https://a.lk/story-2" && x.at > 0), "CDATA link + dc:date parsed");
  const kv = fakeKV(), today = new Date().toISOString(), week = new Date(Date.now() - 7 * 864e5).toISOString();
  await enqueueUrls({ POSTS_KV: kv }, [
    { url: "https://news.lk/week-old", lastmod: week },
    { url: "https://news.lk/today-story", lastmod: today }], 1, "feed");
  const q = JSON.parse(await kv.get("crawl:queue"));
  assert.ok(q.find((x) => x.url.endsWith("today-story")).lastmodAt > 0, "feed date stored as lastmod");
  assert.equal(selectBatch(q, 2)[0].url, "https://news.lk/today-story", "freshest feed story first");
  const kids = pickSitemapUrls([
    { url: "https://a.lk/post-sitemap.xml", lastmod: "2026-12-20" },
    { url: "https://a.lk/news-sitemap.xml", lastmod: "2026-12-01" }], 2);
  assert.equal(kids[0].url, "https://a.lk/news-sitemap.xml", "news child sitemap not crowded out");
});
await t("crawl4 freshness: feed pubDate + news sitemap first", async () => {
  const atom = parseFeed(`<feed><entry><link rel="self" href="https://a.lk/feed.xml"/><link rel="alternate" href="https://a.lk/story-1"/><published>${new Date().toISOString()}</published></entry>
    <entry><link><![CDATA[https://a.lk/story-2]]></link><dc:date>2025-01-01T00:00:00Z</dc:date></entry></feed>`);
  assert.equal(atom[0].url, "https://a.lk/story-1", "atom alternate link, not rel=self feed");
  assert.ok(atom.some((x) => x.url === "https://a.lk/story-2" && x.at > 0), "CDATA link + dc:date parsed");
  const guid = parseFeed(`<rss><channel><item><guid isPermaLink="true">https://a.lk/guid-story</guid><pubDate>${new Date().toUTCString()}</pubDate></item></channel></rss>`);
  assert.equal(guid[0].url, "https://a.lk/guid-story", "permalink guid fallback");
  // pubDate reaches the queue: today's feed story is crawled before a
  // week-old one from the same host (was flat priority + FIFO).
  const kv = fakeKV(), today = new Date().toISOString(), week = new Date(Date.now() - 7 * 864e5).toISOString();
  await enqueueUrls({ POSTS_KV: kv }, [
    { url: "https://news.lk/week-old", lastmod: week },
    { url: "https://news.lk/today-story", lastmod: today }], 1, "feed");
  const q = JSON.parse(await kv.get("crawl:queue"));
  assert.ok(q.find((x) => x.url.endsWith("today-story")).lastmodAt > 0, "feed date stored as lastmod");
  assert.equal(selectBatch(q, 2)[0].url, "https://news.lk/today-story", "freshest feed story first");
  const kids = pickSitemapUrls([
    { url: "https://a.lk/post-sitemap.xml", lastmod: "2026-12-20" },
    { url: "https://a.lk/page-sitemap.xml", lastmod: "2026-12-20" },
    { url: "https://a.lk/news-sitemap.xml", lastmod: "2026-12-01" }], 2);
  assert.equal(kids[0].url, "https://a.lk/news-sitemap.xml", "news child sitemap not crowded out");
  assert.equal(kids.length, 2, "subrequest cap kept");
  const cands = pickSitemapUrls([
    { url: "https://a.lk/post-sitemap.xml" }, { url: "https://a.lk/page-sitemap.xml" },
    { url: "https://a.lk/news-sitemap.xml" }], 2).map((e) => e.url);
  assert.ok(cands.includes("https://a.lk/news-sitemap.xml") && cands.includes("https://a.lk/post-sitemap.xml"),
    "robots.txt news sitemap wins a candidate slot, main sitemap kept");
});
await t("crawlOne: canonical dedupe + feed discovery + conditional 304", async () => {
  const env = { POSTS_KV: fakeKV() };
  globalThis.fetch = async (url, opts) => {
    const u = String(url);
    if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /", { status: 200 });
    if (u.endsWith("/sitemap.xml")) return new Response("<urlset></urlset>", { status: 200 });
    if (u.endsWith("/feed.xml")) return new Response(`<rss><channel><item><link>https://news.lk/fresh-story</link></item></channel></rss>`, { status: 200 });
    if (opts?.headers?.["If-None-Match"] === '"abc"') return new Response(null, { status: 304 });
    return new Response(`<html lang="en"><head><title>Story</title>
      <link rel="canonical" href="https://news.lk/story-canonical">
      <link rel="alternate" type="application/rss+xml" href="/feed.xml"></head>
      <body><article><h1>Story</h1><p>${"cricket match report from colombo stadium with wickets and runs ".repeat(4)}</p>
      <a href="/other">Other news</a></article></body></html>`,
      { status: 200, headers: { "content-type": "text/html", etag: '"abc"' } });
  };
  const r = await crawlOne(env, { url: "https://news.lk/", depth: 0, src: "seed" }, { deferIndex: true });
  assert.equal(r.doc.url, "https://news.lk/story-canonical", "indexed under canonical");
  assert.equal(r.doc.etag, '"abc"'); assert.equal(r.doc.lang, "en");
  assert.ok(r.feedUrls.some((x) => x.url === "https://news.lk/fresh-story"), "RSS fresh urls discovered");
  assert.ok(r.outlinks.some((u) => u.endsWith("/other")), "outlinks for authority");
  const r2 = await crawlOne(env, { url: "https://news.lk/story-canonical", depth: 1, src: "recrawl" },
    { deferIndex: true, validators: { etag: '"abc"' } });
  assert.equal(r2.notModified, true, "304 conditional GET");
});
await t("robots directives: meta/x-robots/none/agent-specific, most restrictive wins", () => {
  assert.deepEqual(parseRobotsDirectives('<meta content="noindex" name="robots">'), { noindex: true, nofollow: false });
  assert.deepEqual(parseRobotsDirectives('<meta name="researchbot" content="nofollow">'), { noindex: false, nofollow: true });
  assert.deepEqual(parseRobotsDirectives('<meta name="googlebot" content="noindex">'), { noindex: false, nofollow: false });
  assert.deepEqual(parseRobotsDirectives("", "none"), { noindex: true, nofollow: true });
  assert.deepEqual(parseRobotsDirectives("", "otherbot: noindex, researchbot: nofollow"), { noindex: false, nofollow: true });
  assert.deepEqual(parseRobotsDirectives('<meta name="robots" content="index, follow">', "noindex"), { noindex: true, nofollow: false });
});
await t("crawlOne: noindex follows links, nofollow+rel=nofollow do not, 404 removes", async () => {
  const env = { POSTS_KV: fakeKV() };
  const body = "tuition classes physics chemistry maths biology past papers colombo ".repeat(4);
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /", { status: 200 });
    if (u.endsWith("/gone")) return new Response("gone", { status: 404 });
    if (u.endsWith("/secret.pdf")) return new Response(null, { status: 200, headers: { "x-robots-tag": "noindex", "content-length": "10" } });
    const meta = u.endsWith("/noindex") ? '<meta name="robots" content="noindex">'
      : u.endsWith("/nofollow") ? '<meta name="robots" content="nofollow">' : "";
    return new Response(`<html><head><title>T</title>${meta}</head><body><article><h1>T</h1><p>${body}</p>
      <a href="/keep">Keep this page</a><a href="/paid" rel="sponsored nofollow">Paid link here</a></article></body></html>`,
      { status: 200, headers: { "content-type": "text/html" } });
  };
  const ni = await crawlOne(env, { url: "https://t.lk/noindex", depth: 1 }, { deferIndex: true });
  assert.equal(ni.skipped, "noindex"); assert.equal(ni.remove, true);
  assert.ok(ni.links.some((l) => l.url.endsWith("/keep")), "noindex page links still followed");
  assert.ok(!ni.links.some((l) => l.url.endsWith("/paid")), "rel=sponsored not followed");
  const nf = await crawlOne(env, { url: "https://t.lk/nofollow", depth: 1 }, { deferIndex: true });
  assert.ok(nf.doc, "nofollow page itself is indexed");
  assert.equal(nf.links.length, 0); assert.equal(nf.outlinks.length, 0);
  const ok = await crawlOne(env, { url: "https://t.lk/normal", depth: 1 }, { deferIndex: true });
  assert.ok(ok.links.some((l) => l.url.endsWith("/keep")));
  assert.ok(!ok.outlinks.some((u) => u.endsWith("/paid")), "rel=nofollow gives no authority");
  const gone = await crawlOne(env, { url: "https://t.lk/gone", depth: 1 }, { deferIndex: true });
  assert.equal(gone.remove, true, "404 -> remove from index");
  const pdf = await crawlOne(env, { url: "https://t.lk/secret.pdf", depth: 1 }, { deferIndex: true });
  assert.equal(pdf.skipped, "noindex", "X-Robots-Tag noindexes a PDF");
});
await t("removeFromIndex drops KV page + postings", async () => {
  const kv = fakeKV(); const env = { POSTS_KV: kv };
  const doc = { url: "https://x.lk/dead", title: "Dead Page Sigiriya", description: "", text: "sigiriya dead page content here ".repeat(4) };
  await indexPage(env, doc);
  assert.equal(await removeFromIndex(env, doc.url), true);
  globalThis.fetch = async () => new Response("<html></html>", { status: 200 });
  const found = await searchEntireWeb("sigiriya dead", env);
  assert.ok(!found.results.some((r) => r.url === doc.url), "removed page not in results");
});
await t("Retry-After honoured on 429/503 (Google crawl-rate)", async () => {
  const now = Date.parse("Wed, 21 Oct 2026 07:28:00 GMT");
  assert.equal(parseRetryAfter("120", now), 120000);
  assert.equal(parseRetryAfter("Wed, 21 Oct 2026 08:28:00 GMT", now), 3600000);
  assert.equal(parseRetryAfter("99999999", now), 48 * 3600000, "clamped to 48h (Google 1-2 day limit)");
  assert.equal(parseRetryAfter("1", now), 60000, "floor 60s");
  assert.equal(parseRetryAfter("", now), 0); assert.equal(parseRetryAfter("soon", now), 0);
  assert.equal(parseRetryAfter("Wed, 21 Oct 2026 06:28:00 GMT", now), 0, "past date ignored");
  assert.equal(retryDelayMs({ retryAfterMs: 120000 }, 2), 120000, "header beats backoff");
  assert.equal(retryDelayMs({}, 0), 6 * 3600000); assert.equal(retryDelayMs({}, 2), 18 * 3600000);
  const env = { POSTS_KV: fakeKV() };
  globalThis.fetch = async (u) => String(u).endsWith("/robots.txt")
    ? new Response("User-agent: *\nAllow: /", { status: 200 })
    : new Response("busy", { status: 503, headers: { "Retry-After": "900" } });
  const r = await crawlOne(env, { url: "https://busy.lk/page", depth: 1 }, { deferIndex: true });
  assert.equal(r.retry, true); assert.equal(r.retryAfterMs, 900000); assert.ok(!r.remove);
});
await t("host pause: 429/503 pauses whole hostname, paused urls burn no try", async () => {
  assert.equal(hostPauseMs({ status: 503, retryAfterMs: 900000 }), 900000);
  assert.equal(hostPauseMs({ status: 429 }), 3600000, "no header -> 1h host pause");
  assert.equal(hostPauseMs({ status: 500 }, 1), 0, "lone 500 may be one broken page");
  assert.equal(hostPauseMs({ status: 500 }, 2), 3600000, "2nd same-host 5xx pauses host");
  assert.equal(hostPauseMs({ status: 404 }, 5), 0);
  const batch = selectBatch([{ url: "https://busy.lk/a" }, { url: "https://ok.lk/a" }], 2, new Set(["busy.lk"]));
  assert.deepEqual(batch.map((b) => b.url), ["https://ok.lk/a"], "paused host skipped, budget elsewhere");
  const kv = fakeKV(); const env = { POSTS_KV: kv, CRAWL_PAGES_PER_RUN: "4", CRAWL_CONCURRENCY: "1" };
  const fetched = [];
  globalThis.fetch = async (url) => {
    const u = String(url); fetched.push(u);
    if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /", { status: 200 });
    if (u.includes("busy.lk")) return new Response("busy", { status: 503, headers: { "Retry-After": "900" } });
    return new Response(page("Ok Page", "sri lanka cricket news today match "), { status: 200, headers: { "content-type": "text/html" } });
  };
  await enqueueUrls(env, ["https://busy.lk/a", "https://busy.lk/b", "https://busy.lk/c", "https://ok.lk/a"], 0, "seed");
  const stats = await runCrawl(env);
  assert.equal(fetched.filter((u) => u.includes("busy.lk") && !u.endsWith("/robots.txt")).length, 1,
    "only first busy.lk page fetched, rest host-paused: " + fetched);
  assert.equal(stats.hostPausedUrls, 2); assert.equal(stats.hostPauses, 1);
  const q = JSON.parse(kv.m.get("crawl:queue"));
  assert.equal(q.find((x) => x.url === "https://busy.lk/a").tries, 1);
  assert.equal(q.find((x) => x.url === "https://busy.lk/b").tries || 0, 0, "paused url burns no try");
  assert.ok(JSON.parse(kv.m.get("crawl:hostPause"))["busy.lk"] > Date.now(), "pause persisted across runs");
  // Next run: a fresh busy.lk URL is skipped at batch selection, ok.lk fills in.
  fetched.length = 0;
  await enqueueUrls(env, ["https://busy.lk/d", "https://ok.lk/b"], 0, "seed");
  await runCrawl(env, { pages: 2 });
  assert.ok(!fetched.some((u) => u.includes("busy.lk")), "paused host not fetched next run: " + fetched);
  assert.ok(fetched.some((u) => u === "https://ok.lk/b"));
});

await t("soft 404: error page + redirect-home excluded, real article kept", async () => {
  assert.equal(isSoft404({ title: "404 - Page Not Found", text: "Sorry, the page you are looking for does not exist. Go home.", url: "https://x.lk/old" }), true);
  assert.equal(isSoft404({ title: "Shop", text: "No products found for your search. Try another keyword.", url: "https://x.lk/search?q=zzz" }), true);
  assert.equal(isSoft404({ title: "Home", text: "welcome tuition classes ".repeat(30), url: "https://x.lk/deleted-page", redirectedToHome: true }), true);
  assert.equal(isSoft404({ title: "Home", text: "welcome", url: "https://x.lk/", redirectedToHome: true }), false, "homepage itself");
  const article = "How to fix a 404 page not found error on your website step by step with examples and checks. ".repeat(40);
  assert.equal(isSoft404({ title: "Fixing 404 Errors Guide", text: article, url: "https://x.lk/fix-404" }), false, "long article about 404 stays");
  assert.equal(isSoft404({ title: "Physics Classes", text: "physics tuition past papers colombo ".repeat(20), url: "https://x.lk/physics" }), false);
  const env = { POSTS_KV: fakeKV() };
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /", { status: 200 });
    if (u.endsWith("/deleted")) return new Response(null, { status: 301, headers: { location: "/" } });
    if (u === "https://s.lk/") return new Response(page("Home", "tuition classes physics chemistry maths "), { status: 200, headers: { "content-type": "text/html" } });
    return new Response(`<html><head><title>Page Not Found</title></head><body><article><h1>404</h1><p>Sorry, this page does not exist.</p><a href="/physics">Physics classes</a></article></body></html>`,
      { status: 200, headers: { "content-type": "text/html" } });
  };
  const soft = await crawlOne(env, { url: "https://s.lk/missing", depth: 1 }, { deferIndex: true });
  assert.equal(soft.skipped, "soft-404"); assert.equal(soft.remove, true); assert.ok(!soft.doc);
  assert.ok(soft.links.some((l) => l.url.endsWith("/physics")), "error-page links still followed");
  const redir = await crawlOne(env, { url: "https://s.lk/deleted", depth: 1 }, { deferIndex: true });
  assert.equal(redir.skipped, "soft-404", "deleted URL redirecting home");
});

await t("host budget: www+apex one site, thin archives + thin pages skipped", async () => {
  assert.equal(hostKey("https://www.Example.lk/a"), "example.lk");
  assert.equal(hostKey("www.x.lk"), "x.lk"); assert.equal(hostKey("x.lk"), "x.lk");
  // Batch cap 3/host counts www and apex together (was 3+3=6 of 25 slots).
  const q = ["https://www.a.lk/1","https://a.lk/2","https://www.a.lk/3","https://a.lk/4",
    "https://www.a.lk/5","https://b.lk/1","https://c.lk/1"].map((url) => ({ url }));
  const batch = selectBatch(q, 5).map((b) => b.url);
  assert.equal(batch.filter((u) => hostKey(u) === "a.lk").length, 3, "www+apex share cap: " + batch);
  assert.ok(batch.includes("https://b.lk/1") && batch.includes("https://c.lk/1"));
  // A pause recorded for www also pauses the apex twin (and vice versa).
  const paused = selectBatch([{ url: "https://a.lk/x" }, { url: "https://ok.lk/x" }], 2, new Set(["www.a.lk"]));
  assert.deepEqual(paused.map((b) => b.url), ["https://ok.lk/x"]);
  // Thin archive shells are not queued; real dated articles are.
  assert.equal(crawlableUrl("https://x.lk/tag/physics/"), null);
  assert.equal(crawlableUrl("https://x.lk/author/admin/"), null);
  assert.equal(crawlableUrl("https://x.lk/2026/12/"), null);
  assert.equal(crawlableUrl("https://x.lk/2026/12/20/"), null);
  assert.ok(crawlableUrl("https://x.lk/2026/12/20/cricket-win"), "dated article kept");
  assert.equal(crawlableUrl("https://x.lk/news/page/3/"), null, "deep pagination");
  assert.ok(crawlableUrl("https://x.lk/news/page/2/"), "page 2 kept for discovery");
  assert.equal(crawlableUrl("https://x.lk/?paged=4"), null);
  assert.ok(crawlableUrl("https://x.lk/classes?page=2&lang=si"), "content pagination kept");
  assert.ok(crawlableUrl("https://x.lk/category/classes/"), "category listing kept (teacher classes)");
  // Thin page: no index slot + stale copy removed, links still followed.
  assert.equal(isThinPage({ url: "https://x.lk/stub", text: "coming soon" }), true);
  assert.equal(isThinPage({ url: "https://x.lk/", text: "hi" }), false, "homepage exempt");
  assert.equal(isThinPage({ url: "https://x.lk/stub", text: "hi", structured: true }), false);
  assert.equal(isThinPage({ url: "https://x.lk/a", text: "word ".repeat(40) }), false);
  const env = { POSTS_KV: fakeKV() };
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /", { status: 200 });
    if (u.endsWith("/sitemap.xml")) return new Response("<urlset></urlset>", { status: 200 });
    return new Response(`<html><head><title>Stub</title></head><body><article><h1>Stub</h1>
      <p>Coming soon.</p><a href="/physics">Physics classes</a></article></body></html>`,
      { status: 200, headers: { "content-type": "text/html" } });
  };
  const thin = await crawlOne(env, { url: "https://x.lk/stub", depth: 1 }, { deferIndex: true });
  assert.equal(thin.skipped, "thin"); assert.equal(thin.remove, true); assert.ok(!thin.doc);
  assert.ok(thin.links.some((l) => l.url.endsWith("/physics")), "thin-page links still followed");
});
await t("queue budget: per-host cap, www/apex twins, stale archive prune", async () => {
  assert.equal(queueHostCap("https://en.wikipedia.org/wiki/X"), 15, "foreign queue budget small: LK first");
  assert.equal(queueHostCap("https://economynext.com/"), 60, "LK-relevant foreign host mid budget");
  assert.equal(queueHostCap("https://ikman.lk/en"), 100);
  assert.equal(queueHostCap("https://rwphysics.com/"), 150, "teacher deepest");
  const t0 = Date.now();
  const q = [
    ...Array.from({ length: 50 }, (_, i) => ({ url: `https://en.wikipedia.org/wiki/P${i}`, src: "link", pri: 40 - i, at: t0 + i })),
    { url: "https://www.ikman.lk/en/ads", src: "link", pri: 50, at: t0 + 1 },
    { url: "https://ikman.lk/en/ads", src: "link", pri: 50, at: t0 + 2 },
    { url: "https://x.lk/tag/physics/", src: "link", pri: 50, at: t0 + 3 },
    { url: "https://x.lk/?s=physics", src: "link", pri: 50, at: t0 + 4 },
    { url: "https://en.wikipedia.org/wiki/UserAsked", src: "submit", pri: 100, at: t0 + 5 },
    { url: "https://rwphysics.com/classes", src: "link", pri: 60, at: t0 + 6 },
  ];
  const { keep, drop } = pruneQueueItems(q);
  const wiki = keep.filter((it) => it.url.includes("en.wikipedia.org"));
  assert.equal(wiki.length, 16, "15 link cap + exempt submit: " + wiki.length);
  assert.ok(wiki.some((it) => it.url.endsWith("UserAsked")), "submit never capped");
  assert.ok(wiki.some((it) => it.url.endsWith("/P0")) && !wiki.some((it) => it.url.endsWith("/P49")),
    "highest priority kept, tail dropped");
  assert.deepEqual(keep.filter((it) => it.url.includes("ikman")).map((it) => it.url),
    ["https://ikman.lk/en/ads"], "www/apex twin collapsed to apex");
  assert.ok(drop.includes("https://x.lk/tag/physics/") && drop.includes("https://x.lk/?s=physics"),
    "pre-rule archive/search leftovers pruned");
  assert.ok(keep.some((it) => it.url.includes("rwphysics")), "teacher kept");
  const env = { POSTS_KV: fakeKV() };
  const many = Array.from({ length: 45 }, (_, i) => `https://en.wikipedia.org/wiki/Q${i}`);
  assert.equal(await enqueueUrls(env, many, 1, "link"), 15, "enqueue stops at foreign host cap");
  assert.equal(await enqueueUrls(env, ["https://en.wikipedia.org/wiki/New"], 1, "link"), 0, "full host not refilled");
  assert.equal(await enqueueUrls(env, ["https://en.wikipedia.org/wiki/New"], 0, "submit"), 1, "submit exempt");
  assert.equal(await enqueueUrls(env, ["https://ikman.lk/en/new-ad"], 1, "link"), 1, "LK host still has room");
});
await t("search demand cap + stale frontier expiry", async () => {
  assert.equal(queueCapExempt("search", "https://en.wikipedia.org/wiki/X"), false, "foreign search capped");
  assert.equal(queueCapExempt("search", "https://ikman.lk/en"), true, "LK search exempt");
  assert.equal(queueCapExempt("search", "https://rwphysics.com/"), true, "teacher search exempt");
  assert.equal(queueCapExempt("submit", "https://en.wikipedia.org/wiki/X"), true, "submit always exempt");
  assert.equal(queueCapExempt("link", "https://ikman.lk/en"), false, "link never exempt");
  const now = Date.now(), old = now - QUEUE_STALE_MS - 86400000;
  const q = [
    ...Array.from({ length: 45 }, (_, i) => ({ url: `https://en.wikipedia.org/wiki/S${i}`, src: "search", pri: 60, at: now })),
    { url: "https://ikman.lk/en/fresh", src: "search", pri: 75, at: now },
    { url: "https://x.lk/old-low", src: "link", pri: 40, at: old },
    { url: "https://x.lk/old-high", src: "link", pri: 80, at: old },
    { url: "https://x.lk/old-submit", src: "submit", pri: 40, at: old },
    { url: "https://y.lk/new-low", src: "link", pri: 40, at: now },
    { url: "https://y.lk/no-at", src: "link", pri: 40 },
  ];
  const { keep, drop } = pruneQueueItems(q, now);
  assert.equal(keep.filter((it) => it.url.includes("wikipedia")).length, 15,
    "foreign search results capped at host budget");
  assert.ok(keep.some((it) => it.url.includes("ikman")), "LK search kept");
  assert.ok(drop.includes("https://x.lk/old-low"), "stale low-priority expired");
  assert.ok(keep.some((it) => it.url.endsWith("old-high")), "high priority never expires");
  assert.ok(keep.some((it) => it.url.endsWith("old-submit")), "explicit demand never expires");
  assert.ok(keep.some((it) => it.url.endsWith("new-low")) && keep.some((it) => it.url.endsWith("no-at")),
    "fresh / undated kept");
  const env = { POSTS_KV: fakeKV() };
  const many = Array.from({ length: 45 }, (_, i) => `https://en.wikipedia.org/wiki/T${i}`);
  assert.equal(await enqueueUrls(env, many, 1, "search"), 15, "search enqueue stops at foreign cap");
  assert.equal(await enqueueUrls(env, ["https://en.wikipedia.org/wiki/More"], 1, "search"), 0,
    "full foreign host not refilled by search");
  assert.equal(await enqueueUrls(env, ["https://ikman.lk/en/from-search"], 1, "search"), 1,
    "LK search result still queued");
  assert.equal(await enqueueUrls(env, ["https://rwphysics.com/from-search"], 1, "search"), 1,
    "teacher search result still queued");
});
await t("LK-first frontier: all Sri Lanka before foreign", () => {
  assert.ok(isLkRelevantUrl("https://www.gov.lk/") && isLkRelevantUrl("https://rwphysics.com/")
    && isLkRelevantUrl("https://economynext.com/") && isLkRelevantUrl("https://www.bbc.com/sinhala")
    && !isLkRelevantUrl("https://www.bbc.com/news") && !isLkRelevantUrl("https://en.wikipedia.org/wiki/X"));
  // Deepest LK link still beats every foreign source except explicit submit.
  const lkDeep = crawlPriority("https://small.lk/a/b/c", 3, "link");
  for (const src of ["seed", "feed", "sitemap", "search", "recrawl", "link"])
    assert.ok(lkDeep > crawlPriority("https://example.com/x", 0, src), "LK deep > foreign " + src);
  assert.ok(crawlPriority("https://example.com/x", 0, "submit") > lkDeep, "explicit submit still first");
  assert.ok(crawlPriority("https://new.lk/", 1, "commoncrawl") > crawlPriority("https://big.lk/deep/page", 1, "link"),
    "new .lk site home before deep pages (breadth)");
  // Stored old priorities are ignored at selection: foreign seed sinks.
  const q = [
    { url: "https://example.com/seeded", src: "seed", depth: 0, pri: 999, at: 1 },
    { url: "https://en.wikipedia.org/wiki/X", src: "search", depth: 1, pri: 999, at: 2 },
    { url: "https://a.lk/page", src: "link", depth: 2, pri: 1, at: 3 },
    { url: "https://b.lk/", src: "commoncrawl", depth: 1, pri: 1, at: 4 },
  ];
  assert.deepEqual(selectBatch(q, 2).map((b) => b.url), ["https://b.lk/", "https://a.lk/page"],
    "batch is all-LK while LK queue remains");
});

await t("sitemap lastmod: fresh first, build-stamp distrusted", async () => {
  const now = Date.parse("2026-12-20T12:00:00Z");
  assert.equal(sitemapLastmodBoost("2026-12-20", now), 18, "today +18");
  assert.equal(sitemapLastmodBoost("2026-12-15", now), 12, "5d +12");
  assert.equal(sitemapLastmodBoost("2026-11-25", now), 6, "25d +6");
  assert.equal(sitemapLastmodBoost("2026-10-01", now), 2, "80d +2");
  assert.equal(sitemapLastmodBoost("2025-01-01", now), 0, "old +0");
  assert.equal(sitemapLastmodBoost("2027-06-01", now), 0, "future ignored");
  assert.equal(sitemapLastmodBoost("junk", now), 0, "invalid ignored");
  assert.equal(sitemapLastmodBoost("", now), 0, "missing ignored");
  const stamped = Array.from({ length: 20 }, (_, i) =>
    ({ url: `https://a.lk/p${i}`, lastmod: "2026-12-20" }));
  assert.ok(sitemapLastmodTrust(stamped).every((e) => !e.lastmod),
    "uniform build-stamp lastmod distrusted (Google rule)");
  const varied = stamped.map((e, i) => ({ ...e, lastmod: `2026-12-${String(1 + i).padStart(2, "0")}` }));
  assert.ok(sitemapLastmodTrust(varied).every((e) => e.lastmod), "varied lastmod trusted");
  const idx = parseSitemap(`<sitemapindex>
    <sitemap><loc>https://a.lk/sitemap-old.xml</loc><lastmod>2025-01-01</lastmod></sitemap>
    <sitemap><loc>https://a.lk/sitemap-new.xml</loc><lastmod>2026-12-19</lastmod></sitemap></sitemapindex>`);
  assert.equal(idx[0].url, "https://a.lk/sitemap-new.xml", "freshest child sitemap first");
  // Enqueue keeps lastmod; selection puts the fresh page first and the
  // boost never lifts a foreign page over the LK tier.
  const env = { POSTS_KV: fakeKV() };
  const fresh = new Date(Date.now() - 3600000).toISOString();
  await enqueueUrls(env, [
    { url: "https://a.lk/old-page", lastmod: "2024-01-01" },
    { url: "https://a.lk/fresh-page", lastmod: fresh },
  ], 1, "sitemap");
  const q = JSON.parse(env.POSTS_KV.m.get("crawl:queue"));
  assert.ok(q.find((x) => x.url.endsWith("fresh-page")).lastmodAt > 0, "lastmod stored");
  assert.equal(selectBatch(q, 2)[0].url, "https://a.lk/fresh-page", "fresh sitemap page crawled first");
  const mixed = selectBatch([
    { url: "https://example.com/fresh", src: "sitemap", depth: 1, at: 1, lastmodAt: Date.now() },
    { url: "https://a.lk/deep/page", src: "link", depth: 3, at: 2 },
  ], 2);
  assert.equal(mixed[0].url, "https://a.lk/deep/page", "lastmod boost never crosses LK tier");
});
await t("hostload: slow host spaced then paused, fast host untouched", () => {
  assert.equal(hostloadDelaySec(500), 0, "fast host no extra spacing");
  assert.equal(hostloadDelaySec(3999), 0);
  assert.equal(hostloadDelaySec(4000), 2, "slow page -> 2s spacing this run");
  assert.equal(hostloadPauseMs(500, 5), 0, "fast host never paused");
  assert.equal(hostloadPauseMs(4000, 1), 0, "one slow page only spaces, no pause");
  assert.equal(hostloadPauseMs(4500, 2), 1800000, "2nd slow page pauses host 30min");
  assert.equal(hostloadPauseMs(8000, 1), 1800000, "very slow page pauses host 30min");
  assert.equal(hostloadPauseMs(0, 0), 0);
});

await t("crawl stats report: responses/purpose/avg-time/slow hosts", () => {
  const batch = [
    { url: "https://a.lk/", src: "link" }, { url: "https://rwphysics.com/", src: "teacher" },
    { url: "https://b.lk/old", src: "recrawl" }, { url: "https://c.lk/gone", src: "link" },
    { url: "https://d.lk/busy", src: "link" }, { url: "https://e.lk/private", src: "link" },
    { url: "https://f.lk/down", src: "link" }, { url: "https://g.lk/slow", src: "link" },
    { url: "https://h.lk/paused", src: "link" },
  ];
  const results = [
    { url: batch[0].url, indexed: true, isNew: true, fetchMs: 500 },
    { url: batch[1].url, indexed: true, fetchMs: 1000 },
    { url: batch[2].url, skipped: "not-modified", notModified: true, fetchMs: 200 },
    { url: batch[3].url, skipped: "http 404", fetchMs: 300 },
    { url: batch[4].url, skipped: "http 503", status: 503, fetchMs: 400 },
    { url: batch[5].url, skipped: "robots", fetchMs: 100 },
    { url: batch[6].url, skipped: "error TypeError", fetchMs: 600 },
    { url: batch[7].url, indexed: true, fetchMs: 9000 },
    { url: batch[8].url, skipped: "host-paused", hostPaused: true },
  ];
  const r = summarizeCrawlRun(batch, results, { indexed: 3, newPages: 1, removed: 1, hostPauses: 2 });
  assert.equal(r.batch, 9); assert.equal(r.fetched, 8, "paused host not fetched");
  assert.equal(r.byResponse.ok, 3); assert.equal(r.byResponse.notModified, 1);
  assert.equal(r.byResponse.notFound, 1); assert.equal(r.byResponse.serverError, 1);
  assert.equal(r.byResponse.robotsBlocked, 1); assert.equal(r.byResponse.fetchError, 1);
  assert.equal(r.byResponse.hostPaused, 1);
  assert.equal(r.purpose.refresh, 1); assert.equal(r.purpose.discovery, 8);
  assert.equal(r.avgFetchMs, Math.round((500+1000+200+300+400+100+600+9000)/8));
  assert.equal(r.maxFetchMs, 9000);
  assert.deepEqual(r.slowHosts, [{ host: "g.lk", ms: 9000 }]);
  assert.equal(r.lkFetched, 7); assert.equal(r.teacherFetched, 1);
  assert.equal(r.indexed, 3); assert.equal(r.hostPauses, 2);
  const empty = summarizeCrawlRun([], []);
  assert.equal(empty.fetched, 0); assert.equal(empty.avgFetchMs, 0);
});

await t("redirect chains: 4-hop LK chain followed, loop/too-many flattened, stats split", async () => {
  const env = { POSTS_KV: fakeKV() };
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /", { status: 200 });
    if (u.endsWith("/sitemap.xml")) return new Response("<urlset></urlset>", { status: 200 });
    const chain = { "http://chain.lk/old": "https://chain.lk/old",
      "https://chain.lk/old": "https://www.chain.lk/old",
      "https://www.chain.lk/old": "https://www.chain.lk/old/",
      "https://www.chain.lk/old/": "https://www.chain.lk/en/old" };
    // normalizeCrawlUrl strips trailing slash, so /old/ collapses to /old:
    // use distinct paths for a true 4-hop chain instead.
    const hops = { "https://chain.lk/a": "/b", "https://chain.lk/b": "/c",
      "https://chain.lk/c": "/d", "https://chain.lk/d": "/final" };
    if (hops[u]) return new Response(null, { status: 301, headers: { location: hops[u] } });
    if (u === "https://loop.lk/x") return new Response(null, { status: 302, headers: { location: "/y" } });
    if (u === "https://loop.lk/y") return new Response(null, { status: 302, headers: { location: "/x" } });
    const m = u.match(/^https:\/\/many\.lk\/(\d+)$/);
    if (m) return new Response(null, { status: 302, headers: { location: "/" + (+m[1] + 1) } });
    return new Response(page("Final Page", "physics classes tuition colombo past papers revision notes "), { status: 200, headers: { "content-type": "text/html" } });
  };
  const r = await crawlOne(env, { url: "https://chain.lk/a", depth: 1 }, { deferIndex: true });
  assert.ok(r.doc, "4-hop chain reaches content (old 3-hop cap dropped it)");
  assert.equal(r.doc.url, "https://chain.lk/final");
  assert.equal(r.redirectHops, 4); assert.equal(r.permanentRedirect, true);
  assert.equal(r.redirectFrom, "https://chain.lk/a", "old URL for canonical consolidation");
  const loop = await crawlOne(env, { url: "https://loop.lk/x", depth: 1 }, { deferIndex: true });
  assert.equal(loop.skipped, "redirect-loop");
  const many = await crawlOne(env, { url: "https://many.lk/0", depth: 1 }, { deferIndex: true });
  assert.equal(many.skipped, "too many redirects");
  assert.ok(many.links?.length && many.links[0].url.startsWith("https://many.lk/"),
    "final URL queued directly, chain flattened next run");
  const sum = summarizeCrawlRun(
    [{ url: "https://chain.lk/a" }, { url: "https://loop.lk/x" }, { url: "https://many.lk/0" }],
    [{ ...r, fetchMs: 100 }, { ...loop, fetchMs: 50 }, { ...many, fetchMs: 60 }]);
  assert.equal(sum.redirects.followed, 4 + 1 + (many.redirectHops || 0), "chain4 + loop1 + too-many");
  assert.equal(sum.redirects.chains, 2); assert.equal(sum.redirects.permanent, 1);
  assert.equal(sum.redirects.maxHops, many.redirectHops);
  assert.equal(sum.redirects.reasons.loop, 1); assert.equal(sum.redirects.reasons.tooMany, 1);
  assert.equal(sum.byResponse.redirectError, 2);
  assert.ok(sum.redirectHosts.some((h) => h.host === "chain.lk"));
});
await t("crawl13: stats fault isolation + redirect loop park", async () => {
  // One failing aggregate must not null the rest (live all-null bug).
  const db = fakeD1(), kv = fakeKV();
  await indexPage({ DB: db, POSTS_KV: kv }, { url: "https://example.lk/a", title: "A Page", description: "a", text: "alpha beta gamma delta ".repeat(4) });
  const origPrepare = db.prepare.bind(db);
  db.prepare = (sql) => { if (sql.includes("AS lk FROM crawl_queue")) throw new Error("boom-queue"); return origPrepare(sql); };
  const st = await crawlStats({ DB: db, POSTS_KV: kv });
  assert.equal(st.pages, 1, "pages survives queue query failure");
  assert.ok(st.statsErrors.some((e) => e.startsWith("queueAgg")), "failing query named");
  assert.ok(st.abilities.includes("redirect-loop-park"));
  // Loop result removes from index and carries loop URLs to park.
  const env2 = { POSTS_KV: fakeKV() };
  globalThis.fetch = async (url) => { const u = String(url);
    if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /", { status: 200 });
    if (u === "https://loop2.lk/x") return new Response(null, { status: 302, headers: { location: "/y" } });
    if (u === "https://loop2.lk/y") return new Response(null, { status: 302, headers: { location: "/x" } });
    return new Response(page("Ok Page", "ok content words here "), { status: 200, headers: { "content-type": "text/html" } }); };
  const loop = await crawlOne(env2, { url: "https://loop2.lk/x", depth: 1 }, { deferIndex: true });
  assert.equal(loop.skipped, "redirect-loop"); assert.equal(loop.remove, true);
  assert.ok(loop.loopUrls.includes("https://loop2.lk/x") && loop.loopUrls.includes("https://loop2.lk/y"));
  const sum = summarizeCrawlRun([{ url: loop.url }], [{ ...loop, fetchMs: 10 }], { loopParked: 2 });
  assert.equal(sum.loopParked, 2);
});

await t("crawl5: JSON-LD entity quality, og-only is not structured", () => {
  const ogOnly = extractStructured(
    `<html><head><meta property="og:site_name" content="Stub LK"><meta name="keywords" content="physics tuition"></head><body>coming soon</body></html>`,
    "https://stub.lk/x");
  assert.equal(ogOnly.structured, false, "og:site_name/keywords alone must not exempt thin pages");
  assert.ok(ogOnly.text.includes("physics tuition"), "og/keywords still indexable text");
  assert.equal(isThinPage({ url: "https://stub.lk/x", text: "coming soon", structured: ogOnly.structured }), true);
  const html = `<html><head>
    <script type="application/ld+json">{"@graph":[
      {"@type":"WebSite","name":"Classes LK"},
      {"@type":"Course","name":"A/L Physics 2027","provider":{"name":"RW Physics"},
       "offers":{"@type":"Offer","price":"5000","priceCurrency":"LKR","availability":"https://schema.org/InStock"}},
      {"@type":"FAQPage","mainEntity":[{"@type":"Question","name":"Class fees kohomada?",
        "acceptedAnswer":{"@type":"Answer","text":"<p>Maseta Rs. 5,000</p>"}}]},
      {"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Home"},
        {"@type":"ListItem","position":2,"item":{"name":"Physics Classes"}}]}]}</script>
    <script type="application/ld+json">[{"@type":"Product","name":"Physics Book","brand":{"name":"Notes LK"},
      "aggregateRating":{"@type":"AggregateRating","ratingValue":"4.8"}}]</script>
    </head><body></body></html>`;
  const st = extractStructured(html, "https://classes.lk/physics");
  assert.equal(st.structured, true);
  for (const s of ["A/L Physics 2027", "RW Physics", "5000 LKR", "InStock",
      "Class fees kohomada?", "Maseta Rs. 5,000", "Physics Classes", "Physics Book", "rating 4.8"])
    assert.ok(st.text.includes(s), "structured text includes " + s);
  assert.ok(!st.text.includes("<p>"), "FAQ answer HTML stripped");
});

await t("crawl5: stats KV cache cuts D1 aggregate reads", async () => {
  const db = fakeD1(), kv = fakeKV();
  await indexPage({ DB: db, POSTS_KV: kv }, { url: "https://cache.lk/a", title: "Cache Page", description: "c", text: "cache alpha beta gamma ".repeat(4) });
  const first = await crawlStats({ DB: db, POSTS_KV: kv });
  assert.equal(first.pages, 1); assert.equal(first.statsCachedAt, undefined);
  const origPrepare = db.prepare.bind(db);
  db.prepare = () => { throw new Error("d1-read-limit"); };
  const second = await crawlStats({ DB: db, POSTS_KV: kv });
  assert.equal(second.pages, 1, "cached report served without D1 reads");
  assert.ok(second.statsCachedAt, "cache hit is labelled");
  assert.deepEqual(second.statsErrors, [], "no fresh D1 error burned on cache hit");
  db.prepare = origPrepare;
});

await t("crawl5: D1 read-budget indexes + stats languages/topHosts", async () => {
  const db = fakeD1(), kv = fakeKV(); const sqls = [];
  const orig = db.prepare.bind(db);
  db.prepare = (sql) => { sqls.push(sql); return orig(sql); };
  const st = await crawlStats({ DB: db, POSTS_KV: kv });
  for (const idx of ["queue_pri", "pages_hash", "pages_next_crawl"])
    assert.ok(sqls.some((q) => q.includes(idx)), "index " + idx);
  assert.ok(st.abilities.includes("json-ld-entity-quality"));
  assert.ok(st.abilities.includes("feed-pubdate-news-sitemap-fresh"), "crawl4 restore labelled");
});

await t("crawl14: D1 limit circuit breaker parks crawl+stats till UTC reset", async () => {
  assert.equal(isD1LimitError(new Error("D1_ERROR: Your account has exceeded D1's free tier daily row read limit")), true);
  assert.equal(isD1LimitError(new Error("no such table: pages")), false);
  assert.equal(new Date(d1LimitResetMs(Date.parse("2026-12-20T20:19:00Z"))).toISOString(),
    "2026-12-21T00:00:00.000Z", "resets at UTC midnight (~05:30 Colombo)");
  // Parked: runCrawl + crawlStats must not touch D1 at all.
  const kv = fakeKV();
  await kv.put("crawl:d1LimitUntil", JSON.stringify({ until: Date.now() + 3600000 }));
  let d1Calls = 0;
  const db = { prepare() { d1Calls++; throw new Error("must not be called"); } };
  const run = await runCrawl({ DB: db, POSTS_KV: kv });
  assert.equal(run.skipped, "d1-read-limit"); assert.ok(run.d1LimitUntil);
  const st = await crawlStats({ DB: db, POSTS_KV: kv });
  assert.equal(st.backend, "d1"); assert.ok(st.d1LimitUntil);
  assert.ok(st.statsErrors[0].startsWith("d1-read-limit until"));
  assert.ok(st.abilities.includes("d1-limit-circuit-breaker"));
  assert.equal(d1Calls, 0, "zero D1 reads while parked");
  // Tripping: first queue read hitting the limit parks + reports, no throw.
  const kv2 = fakeKV();
  const db2 = { prepare() { throw new Error("exceeded D1's free tier daily row read limit"); } };
  const tripped = await runCrawl({ DB: db2, POSTS_KV: kv2 });
  assert.equal(tripped.skipped, "d1-read-limit");
  const parked = JSON.parse(kv2.m.get("crawl:d1LimitUntil"));
  assert.ok(parked.until > Date.now() && parked.until <= d1LimitResetMs() + 1000);
});
await t("budget governor: 60/70 share, pacing, pause, auto-resume at reset", async () => {
  const start = Date.UTC(2026, 11, 21, 0, 0, 0); // UTC midnight = 05:30 Colombo
  const plan = crawlBudgetPlan(start, {}, 25);
  assert.equal(plan.readBudget, 3000000, "crawl 60% of 5M reads");
  assert.equal(plan.writeBudget, 70000, "crawl 70% of 100k writes");
  assert.equal(plan.searchReserveReads, 2000000, "search reserve kept");
  assert.equal(plan.searchReserveWrites, 30000);
  assert.equal(plan.runsLeft, 240);
  assert.ok(plan.perRun >= 10 && plan.perRun <= 25, "paced per-run " + plan.perRun);
  assert.equal(plan.resetAt, "2026-12-22T00:00:00.000Z");
  // Half the write budget spent by midday: slows, never dies.
  const mid = crawlBudgetPlan(start + 12 * 3600000,
    { day: "2026-12-21", reads: 1500000, writes: 35000 }, 25);
  assert.ok(mid.perRun >= 1 && mid.mode !== "pause");
  // Budget spent: safe pause, zero pages, resume time named.
  const spent = crawlBudgetPlan(start + 3600000,
    { day: "2026-12-21", reads: 3000000, writes: 1000 }, 25);
  assert.equal(spent.mode, "pause"); assert.equal(spent.perRun, 0);
  // Next UTC day: usage resets on its own, no manual intervention.
  const next = crawlBudgetPlan(start + 86400000,
    { day: "2026-12-21", reads: 3000000, writes: 70000 }, 25);
  assert.equal(next.readsUsed, 0); assert.ok(next.perRun >= 10);
  const cost = estimateCrawlRunCost({ queueLoaded: 300, batch: 13, indexed: 10, queued: 80 });
  assert.ok(cost.reads > 0 && cost.writes > 0 && cost.writes < 70000 / 240 * 3);
  // Paused run touches no D1 and reports budget; queue auto-refill paths
  // (seeds/teachers/discovery) remain for the resume run.
  const kv = fakeKV();
  kv.m.set("crawl:budget", JSON.stringify({ day: new Date().toISOString().slice(0, 10),
    reads: 3000000, writes: 0 }));
  const db = fakeD1(); let touched = 0;
  const orig = db.prepare.bind(db); db.prepare = (sql) => { touched++; return orig(sql); };
  const out = await runCrawl({ DB: db, POSTS_KV: kv });
  assert.equal(out.skipped, "budget-pause");
  assert.equal(out.budget.mode, "pause");
  assert.equal(touched, 0, "pause burns zero D1 reads");
  const st = await crawlStats({ DB: db, POSTS_KV: kv });
  assert.equal(st.budget.mode, "pause", "budget visible in stats");
  assert.ok(st.abilities.includes("d1-budget-governor"));
});

await t("crawl2: LK institution seeds v2 + seed-version refresh", async () => {
  const w = await import("./worker.js");
  assert.ok(w.CRAWL_SEED_VERSION >= 5, "seed version bumped v5: " + w.CRAWL_SEED_VERSION);
  for (const h of ["kapruka.com", "autolanka.com", "xpress.jobs", "www.kapruka.com"])
    assert.ok(w.isLkRelevantUrl(h), h + " LK-relevant");
  assert.ok(!w.isLkRelevantUrl("example.com"), "foreign host stays foreign");
  const st = await crawlStats({ DB: fakeD1(), POSTS_KV: fakeKV() });
  assert.ok(st.seeds >= 100, "seed count grew: " + st.seeds);
  assert.ok(st.abilities.includes("lk-institution-seeds-v2"));
  assert.ok("seedVersion" in st, "seedVersion surfaced in stats");
  const kv = fakeKV();
  const old = JSON.parse(kv.m.get("crawl:stats")); old.seedVersion = 1;
  kv.m.set("crawl:stats", JSON.stringify(old));
  const env = { POSTS_KV: kv, CRAWL_PAGES_PER_RUN: "4" };
  await enqueueUrls(env, ["https://a.example/1", "https://b.example/2",
    "https://c.example/3", "https://d.example/4"], 0, "submit");
  globalThis.fetch = async () => new Response("no", { status: 404 });
  await runCrawl(env);
  const queue = JSON.parse(kv.m.get("crawl:queue") || "[]");
  assert.ok(queue.some((q) => q.url.includes("cse.lk")), "new LK seed queued on version bump");
  assert.ok(JSON.parse(kv.m.get("crawl:stats")).seedVersion >= 5, "seedVersion refreshed v5");
});

await t("crawl1 run17: trailing-slash/index redirect is not a loop", async () => {
  const env = { POSTS_KV: fakeKV() };
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /", { status: 200 });
    if (u.endsWith("/sitemap.xml")) return new Response("<urlset></urlset>", { status: 200 });
    if (u === "https://slash.lk/about") return new Response(null, { status: 301, headers: { location: "/about/" } });
    if (u === "https://slash.lk/home") return new Response(null, { status: 302, headers: { location: "/home/index.php" } });
    if (u === "https://slash.lk/loop") return new Response(null, { status: 302, headers: { location: "/loop/" } });
    if (u === "https://slash.lk/loop/") return new Response(null, { status: 302, headers: { location: "/loop" } });
    return new Response(page("Slash Page", "physics classes tuition colombo past papers revision notes "), { status: 200, headers: { "content-type": "text/html" } });
  };
  const r = await crawlOne(env, { url: "https://slash.lk/about", depth: 1 }, { deferIndex: true });
  assert.ok(r.doc, "/about -> /about/ reaches content, not parked as loop");
  assert.equal(r.doc.url, "https://slash.lk/about", "indexed under canonical no-slash URL");
  assert.equal(r.redirectHops, 1);
  const h = await crawlOne(env, { url: "https://slash.lk/home", depth: 1 }, { deferIndex: true });
  assert.ok(h.doc, "/home -> /home/index.php reaches content");
  assert.equal(h.doc.url, "https://slash.lk/home");
  const loop = await crawlOne(env, { url: "https://slash.lk/loop", depth: 1 }, { deferIndex: true });
  assert.equal(loop.skipped, "redirect-loop", "true slash loop still parks");
  assert.deepEqual(loop.loopUrls, ["https://slash.lk/loop"], "park canonical form only");
  const stt = await crawlStats({ DB: fakeD1(), POSTS_KV: fakeKV() });
  assert.ok(stt.abilities.includes("redirect-trailing-slash-follow"));
});

await t("crawl1 run19: canonical hint guard (root stamp + cross-host)", async () => {
  const env = { POSTS_KV: fakeKV() };
  const pageWith = (canon) => `<html><head><title>Classes</title><link rel="canonical" href="${canon}"></head><body><p>${"physics classes tuition colombo past papers revision notes ".repeat(6)}</p></body></html>`;
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /", { status: 200 });
    if (u.endsWith("/sitemap.xml")) return new Response("<urlset></urlset>", { status: 200 });
    if (u === "https://theme.lk/classes") return new Response(pageWith("https://theme.lk/"), { status: 200, headers: { "content-type": "text/html" } });
    if (u === "https://evil.lk/page") return new Response(pageWith("https://rwphysics.com/classes-list"), { status: 200, headers: { "content-type": "text/html" } });
    if (u === "https://theme.lk/old-slug") return new Response(pageWith("https://www.theme.lk/new-slug"), { status: 200, headers: { "content-type": "text/html" } });
    return new Response(page("Home", "physics classes tuition colombo past papers revision notes "), { status: 200, headers: { "content-type": "text/html" } });
  };
  const r1 = await crawlOne(env, { url: "https://theme.lk/classes", depth: 1 }, { deferIndex: true });
  assert.equal(r1.doc.url, "https://theme.lk/classes", "homepage canonical stamp on inner page ignored, own slot kept");
  const r2 = await crawlOne(env, { url: "https://evil.lk/page", depth: 1 }, { deferIndex: true });
  assert.equal(r2.doc.url, "https://evil.lk/page", "cross-host LK canonical cannot overwrite another site's doc");
  const r3 = await crawlOne(env, { url: "https://theme.lk/old-slug", depth: 1 }, { deferIndex: true });
  assert.equal(r3.doc.url, "https://www.theme.lk/new-slug", "same-site slug-change canonical still honoured");
  const stt = await crawlStats({ DB: fakeD1(), POSTS_KV: fakeKV() });
  assert.ok(stt.abilities.includes("canonical-hint-guard"));
});

await t("crawl4 freshness3: well-known sitemap/feed fallback, robots honoured", async () => {
  assert.deepEqual(sitemapFallbackUrls("https://a.lk", { rules: [] }),
    ["https://a.lk/sitemap_index.xml", "https://a.lk/wp-sitemap.xml"], "WP/Yoast sitemap guesses");
  const dis = parseRobots("User-agent: *\nDisallow: /wp-sitemap.xml\nDisallow: /feed/");
  assert.deepEqual(sitemapFallbackUrls("https://a.lk", dis),
    ["https://a.lk/sitemap_index.xml"], "robots-disallowed guess dropped");
  assert.deepEqual(feedCandidateUrls("https://a.lk", []), ["https://a.lk/feed/"], "undeclared feed guess");
  assert.deepEqual(feedCandidateUrls("https://a.lk", ["https://a.lk/rss.xml", "https://a.lk/atom.xml", "https://a.lk/x.xml"]),
    ["https://a.lk/rss.xml", "https://a.lk/atom.xml"], "declared feeds win, cap 2");
  const env = { POSTS_KV: fakeKV() };
  const today = new Date().toISOString();
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /", { status: 200 });
    if (u.endsWith("/sitemap.xml")) return new Response("<urlset></urlset>", { status: 200 });
    if (u.endsWith("/sitemap_index.xml")) return new Response(
      `<urlset><url><loc>https://wp.lk/fresh-lesson</loc><lastmod>${today}</lastmod></url></urlset>`, { status: 200 });
    if (u.endsWith("/feed/")) return new Response(
      `<rss><channel><item><link>https://wp.lk/fresh-post</link><pubDate>${new Date().toUTCString()}</pubDate></item></channel></rss>`, { status: 200 });
    return new Response(`<html lang="en"><head><title>WP Teacher</title></head><body><article><h1>Classes</h1><p>${"physics classes revision paper discussion for advanced level students in sri lanka ".repeat(4)}</p></article></body></html>`, { status: 200, headers: { "content-type": "text/html" } });
  };
  const r = await crawlOne(env, { url: "https://wp.lk/", depth: 0 }, { deferIndex: true });
  assert.ok((r.sitemapUrls || []).some((e) => e.url === "https://wp.lk/fresh-lesson" && e.lastmod),
    "sitemap_index fallback yields lastmod URL");
  assert.ok((r.feedUrls || []).some((e) => e.url === "https://wp.lk/fresh-post" && e.lastmod),
    "undeclared /feed/ yields dated post");
  const stt = await crawlStats({ DB: fakeD1(), POSTS_KV: fakeKV() });
  assert.ok(stt.abilities.includes("sitemap-feed-wellknown-fresh"), "ability marker");
});
await t("crawl1 18:43: discovery quota caps refresh, backfills when alone", async () => {
  assert.equal(recrawlQuota(22), 7, "22-run refresh cap 7");
  assert.equal(recrawlQuota(25), 8, "25-run refresh cap 8");
  assert.equal(recrawlQuota(3), 2, "tiny batch still refreshes 2");
  const q = [];
  for (let i = 0; i < 20; i++) q.push({ url: `https://seed${i}.lk/`, src: i % 2 ? "seed" : "recrawl", depth: 0, at: i });
  for (let i = 0; i < 20; i++) q.push({ url: `https://new${i}.lk/page`, src: "link", depth: 1, at: 100 + i });
  const batch = selectBatch(q, 22);
  assert.equal(batch.length, 22, "batch full");
  assert.equal(batch.filter((b) => ["recrawl", "seed", "teacher"].includes(b.src)).length, 7,
    "refresh capped at quota while discovery waits: " + batch.map((b) => b.src).join(","));
  assert.equal(batch.filter((b) => b.src === "link").length, 15, "discovery gets the rest");
  const only = selectBatch(q.slice(0, 20), 10);
  assert.equal(only.length, 10, "refresh-only queue backfills, no wasted slots");
  const feed = selectBatch([
    ...Array.from({ length: 10 }, (_, i) => ({ url: `https://s${i}.lk/`, src: "seed", depth: 0, at: i })),
    { url: "https://news.lk/story", src: "feed", depth: 1, at: 99 },
  ], 5);
  assert.ok(feed.some((b) => b.src === "feed"), "feed freshness never quota-blocked");
  const stt = await crawlStats({ DB: fakeD1(), POSTS_KV: fakeKV() });
  assert.ok(stt.abilities.includes("discovery-quota-batch"));
});

await t("crawl5 run8: queueTopHosts sampled from frontier, www collapsed", async () => {
  assert.deepEqual(queueHostSample([
    { url: "https://www.news.lk/a" }, { url: "https://news.lk/b" },
    { url: "https://news.lk/c" }, { url: "https://shop.lk/x" },
    { url: "not a url" }, {}]),
    [{ host: "news.lk", queued: 3 }, { host: "shop.lk", queued: 1 }]);
  const db = fakeD1(), kv = fakeKV();
  for (let i = 0; i < 4; i++) db.queue.set("https://flood.lk/" + i,
    { url: "https://flood.lk/" + i, depth: 1, src: "link", priority: 90 - i, at: i, next_at: 0 });
  db.queue.set("https://other.lk/a", { url: "https://other.lk/a", depth: 1, src: "link", priority: 10, at: 9, next_at: 0 });
  const st = await crawlStats({ DB: db, POSTS_KV: kv });
  assert.equal(st.queueTopHosts[0].host, "flood.lk", "frontier flood visible, not []");
  assert.equal(st.queueTopHosts[0].queued, 4);
  assert.equal(st.queueTopHostsSampled, 5, "sample size named, not whole-queue claim");
  assert.ok(st.abilities.includes("queue-top-hosts-sample"));
});

await t("crawl1 run20: frontier window host diversity", async () => {
  const one = Array.from({length: 300}, (_, i) => ({ url: "https://big.lk/p" + i }));
  assert.equal(frontierHostCount(one), 1, "300 rows one host = starved window");
  const many = Array.from({length: 40}, (_, i) => ({ url: "https://site" + i + ".lk/" }));
  assert.ok(frontierHostCount(many) >= FRONTIER_MIN_HOSTS, "40 hosts fills a batch");
  assert.equal(frontierHostCount([{url:"https://www.a.lk/x"},{url:"https://a.lk/y"}]), 1, "www/apex one host");
  const widened = [...one.slice(0, 150), ...many];
  assert.equal(selectBatch(widened, 21).length, 21, "widened window fills perRun batch");
  assert.ok(selectBatch(one, 21).length <= 3, "unwidened one-host window underfills (the bug)");
  const stt = await crawlStats({ DB: fakeD1(), POSTS_KV: fakeKV() });
  assert.ok(stt.abilities.includes("frontier-window-host-diversity"));
});

await t("crawl5 run17: microdata structured data extracted like JSON-LD", async () => {
  const html = `<html lang="en"><head><meta property="og:site_name" content="ShopLK"></head><body>
    <div itemscope itemtype="https://schema.org/Product">
      <h1 itemprop="name">Samsung Galaxy Phone 128GB</h1>
      <span itemprop="brand">Samsung</span>
      <meta itemprop="price" content="48500"><meta itemprop="priceCurrency" content="LKR">
      <link itemprop="availability" href="https://schema.org/InStock">
      <span itemprop="ratingValue">4.6</span>
      <time itemprop="datePublished" datetime="2026-12-20">20 Dec</time>
    </div></body></html>`;
  const st = extractStructured(html, "https://shop.lk/phone");
  assert.equal(st.structured, true, "microdata Product counts as structured");
  assert.equal(st.type, "Product");
  assert.ok(st.text.includes("Samsung Galaxy Phone"), "microdata name indexed: " + st.text);
  assert.ok(st.text.includes("48500 LKR"), "price+currency indexed: " + st.text);
  assert.ok(st.text.includes("InStock"), "availability indexed");
  assert.equal(st.published, "2026-12-20");
  const junk = extractStructured(
    `<html><body><span itemprop="name">Nav Junk</span><meta property="og:type" content="website"></body></html>`,
    "https://x.lk/");
  assert.equal(junk.structured, false, "itemprop without itemtype is not structured");
  assert.ok(!junk.text.includes("Nav Junk"), "itemprop junk not indexed");
  const stats = await crawlStats({ DB: fakeD1(), POSTS_KV: fakeKV() });
  assert.ok(stats.abilities.includes("microdata-structured"));
});
await t("conditional GET: same-site redirect 304, cross-host no validators, file HEAD 304", async () => {
  assert.deepEqual(conditionalHeaders({ etag: '"x"', lastmod: "Wed, 01 Jan 2025 00:00:00 GMT" },
    "https://news.lk/story/", "www.news.lk"),
    { "If-None-Match": '"x"', "If-Modified-Since": "Wed, 01 Jan 2025 00:00:00 GMT" },
    "www->apex same site keeps validators");
  assert.deepEqual(conditionalHeaders({ etag: '"x"' }, "https://other.lk/story", "news.lk"), {},
    "cross-host gets no validators");
  assert.deepEqual(conditionalHeaders(null, "https://news.lk/", "news.lk"), {}, "no validators, no headers");
  const env = { POSTS_KV: fakeKV() };
  const seen = [];
  globalThis.fetch = async (url, opts) => {
    const u = String(url); seen.push([u, opts?.headers?.["If-None-Match"] || ""]);
    if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /", { status: 200 });
    if (u === "https://www.news.lk/story")
      return new Response(null, { status: 301, headers: { location: "https://news.lk/story/" } });
    if (u === "https://news.lk/story/" && opts?.headers?.["If-None-Match"] === '"abc"')
      return new Response(null, { status: 304 });
    if (u === "https://www.a.lk/old")
      return new Response(null, { status: 301, headers: { location: "https://b.lk/new" } });
    if (u.endsWith("/paper.pdf")) {
      if (opts?.headers?.["If-None-Match"] === '"pdf1"') return new Response(null, { status: 304 });
      return new Response(null, { status: 200, headers: { "content-type": "application/pdf",
        "content-length": "2048", etag: '"pdf1"', "last-modified": "Wed, 01 Jan 2025 00:00:00 GMT" } });
    }
    return new Response(`<html lang="en"><head><title>Moved Story</title></head><body><article><h1>Moved</h1><p>${"sri lanka news report with details from colombo and kandy districts today ".repeat(4)}</p></article></body></html>`,
      { status: 200, headers: { "content-type": "text/html" } });
  };
  const r = await crawlOne(env, { url: "https://www.news.lk/story", depth: 1, src: "recrawl" },
    { deferIndex: true, validators: { etag: '"abc"' } });
  assert.equal(r.notModified, true, "304 after same-site redirect chain");
  const r2 = await crawlOne(env, { url: "https://www.a.lk/old", depth: 1, src: "recrawl" },
    { deferIndex: true, validators: { etag: '"abc"' } });
  assert.ok(r2.doc, "cross-host redirect still downloads the new page");
  assert.ok(!seen.some(([u, e]) => u === "https://b.lk/new" && e), "no validator sent cross-host");
  const r3 = await crawlOne(env, { url: "https://a.lk/paper.pdf", depth: 1 }, { deferIndex: true });
  assert.equal(r3.doc.etag, '"pdf1"', "file HEAD stores etag");
  assert.ok(r3.doc.lastmod.includes("2025"), "file HEAD stores last-modified");
  const r4 = await crawlOne(env, { url: "https://a.lk/paper.pdf", depth: 1, src: "recrawl" },
    { deferIndex: true, validators: { etag: '"pdf1"' } });
  assert.equal(r4.notModified, true, "file HEAD conditional 304");
  const stt = await crawlStats({ DB: fakeD1(), POSTS_KV: fakeKV() });
  assert.ok(stt.abilities.includes("conditional-get-redirect-fresh"), "ability marker");
});
console.log(n + " passed");

// lk-institution-seeds-v3 (crawl2): Tamil/bank/university/official seeds
await t("lk-institution-seeds-v3 seeds + tamilwin LK-relevant", async () => {
  assert.ok(CRAWL_SEED_VERSION >= 5);
  const st = await crawlStats({ DB: fakeD1(), POSTS_KV: fakeKV() });
  assert.ok(st.seeds >= 114, "seed count grew v3 unique: " + st.seeds);
  assert.ok(st.abilities.includes("lk-institution-seeds-v3"));
  assert.equal(isLkRelevantUrl("https://www.tamilwin.com/news"), true);
  assert.equal(isLkRelevantUrl("https://www.thinakaran.lk/"), true);
});
console.log("lk-seeds-v3 " + n + " passed");

// wp-shell-skip (crawl5 run18): WordPress duplicate shells never queue
await t("crawl5 run18: WP feed/trackback/embed/comment/wp-json shells skipped", async () => {
  for (const u of ["https://x.lk/feed/", "https://x.lk/news/story/feed/",
      "https://x.lk/comments/feed/", "https://x.lk/news/story/trackback/",
      "https://x.lk/news/story/embed/", "https://x.lk/news/story/comment-page-2/",
      "https://x.lk/wp-json/wp/v2/posts", "https://x.lk/?feed=rss2",
      "https://x.lk/?rest_route=/wp/v2/posts", "https://x.lk/news/story/?cpage=2"])
    assert.equal(crawlableUrl(u), null, u + " is a duplicate shell");
  // Real pages whose slug merely contains the word stay crawlable.
  assert.ok(crawlableUrl("https://x.lk/feed-the-needy"), "article slug kept");
  assert.ok(crawlableUrl("https://x.lk/courses/embedded-systems"), "course slug kept");
  assert.ok(crawlableUrl("https://x.lk/news/story/"), "the post itself kept");
  // Already-queued shells are pruned from the frontier, real URLs kept.
  const now = Date.now();
  const pr = pruneQueueItems([
    { url: "https://x.lk/feed/", at: now, pri: 90, src: "link" },
    { url: "https://x.lk/news/story/", at: now, pri: 90, src: "link" }], now);
  assert.deepEqual(pr.drop, ["https://x.lk/feed/"]);
  assert.equal(pr.keep.length, 1);
  const stats = await crawlStats({ DB: fakeD1(), POSTS_KV: fakeKV() });
  assert.ok(stats.abilities.includes("wp-shell-skip"));
});
console.log("wp-shell-skip " + n + " passed");

// network-error-host-pause (crawl1): dead host stops eating batch slots
await t("network-error-host-pause: 2nd connect error pauses host", async () => {
  assert.equal(hostPauseMs({ retry: true, skipped: "error TypeError" }, 1), 0, "lone network error may be transient");
  assert.equal(hostPauseMs({ retry: true, skipped: "error TypeError" }, 2), 3600000, "2nd same-host network error pauses host 1h");
  assert.equal(hostPauseMs({ status: 0, retry: true, skipped: "robots-unavailable" }, 2), 3600000, "robots connect error counts too");
  assert.equal(hostPauseMs({ skipped: "http 404", remove: true }, 5), 0, "permanent skip never pauses");
  assert.equal(hostPauseMs({ status: 404 }, 5), 0);
  const st = await crawlStats({ DB: fakeD1(), POSTS_KV: fakeKV() });
  assert.ok(st.abilities.includes("network-error-host-pause"));
});
console.log("network-error-host-pause " + n + " passed");

await t("lk-discovery-cc-fresh: newest Common Crawl index, not July 2025", () => {
  const coll = JSON.stringify([{ id: "CC-MAIN-2026-51" }, { id: "CC-MAIN-2026-47" },
    { id: "CC-MAIN-2026-43" }, { id: "CC-MAIN-2026-39" }, { id: "junk" }]);
  assert.deepEqual(parseCcCollections(coll), ["CC-MAIN-2026-51", "CC-MAIN-2026-47", "CC-MAIN-2026-43"]);
  assert.deepEqual(parseCcCollections("not json"), CC_FALLBACK_INDEXES);
  assert.deepEqual(parseCcCollections([]), CC_FALLBACK_INDEXES);
  assert.ok(!CC_FALLBACK_INDEXES.includes("CC-MAIN-2025-30"), "stale 2025 index gone");
  assert.equal(ccIndexUrl("CC-MAIN-2026-51", 2),
    "https://index.commoncrawl.org/CC-MAIN-2026-51-index?url=*.lk&output=json&filter=status:200&filter=mime:text/html&page=2");
  const ix = ["CC-MAIN-2026-51", "CC-MAIN-2026-47"];
  assert.deepEqual(nextCcCursor({ ccIdx: 0, ccPage: 5 }, ix, true),
    { ccIdx: 0, ccPage: 6, ccIndex: "CC-MAIN-2026-51" });
  assert.deepEqual(nextCcCursor({ ccIdx: 0, ccPage: 9 }, ix, false),
    { ccIdx: 1, ccPage: 0, ccIndex: "CC-MAIN-2026-51" });
  assert.deepEqual(nextCcCursor({ ccIdx: 1, ccPage: 9 }, ix, false),
    { ccIdx: 0, ccPage: 0, ccIndex: "CC-MAIN-2026-47" });
  assert.ok(CRAWL_SEED_VERSION >= 7, "seed version bumped for requeue: " + CRAWL_SEED_VERSION);
});

// lang-backfill-locale (crawl5 2012): og:locale/content-language lang
// fallback + unchanged recrawl backfills legacy null-lang rows ("?"=61)
await t("crawl5 2012: locale lang fallback + unchanged lang backfill", async () => {
  const og = extractStructured(
    `<html><head><meta property="og:locale" content="si_LK"><title>x</title></head><body>hi</body></html>`,
    "https://x.lk/a");
  assert.equal(og.htmlLang, "si-lk");
  assert.equal(detectLang("short page text", og.htmlLang), "si");
  const cl = extractStructured(
    `<html><head><meta http-equiv="content-language" content="ta"><title>x</title></head><body>hi</body></html>`,
    "https://x.lk/b");
  assert.equal(cl.htmlLang, "ta");
  const spaced = extractStructured(
    `<html xml:lang = "ta-LK"><head><title>x</title></head><body>hi</body></html>`,
    "https://x.lk/c");
  assert.equal(spaced.htmlLang, "ta-lk");
  const declared = extractStructured(
    `<html lang="en"><head><meta property="og:locale" content="si_LK"><title>x</title></head><body>hi</body></html>`,
    "https://x.lk/d");
  assert.equal(declared.htmlLang, "en", "html lang wins over og:locale");
  // KV unchanged path: legacy record without lang gets it backfilled.
  const kv = fakeKV(); const env = { POSTS_KV: kv };
  const doc = { url: "https://legacy.lk/story", title: "Legacy Story",
    description: "", text: "sri lanka cricket legacy story report ".repeat(4) };
  const r1 = await indexPage(env, doc); assert.equal(r1.indexed, true);
  const key = [...kv.m.keys()].find((k) => k.startsWith("page:"));
  const rec = JSON.parse(kv.m.get(key)); delete rec.lang; kv.m.set(key, JSON.stringify(rec));
  const r2 = await indexPage(env, doc); assert.equal(r2.reason, "unchanged");
  assert.equal(JSON.parse(kv.m.get(key)).lang, "en", "lang backfilled on unchanged");
  const stats = await crawlStats({ DB: fakeD1(), POSTS_KV: fakeKV() });
  assert.ok(stats.abilities.includes("lang-backfill-locale"));
});
console.log("lang-backfill-locale " + n + " passed");

// sitemap-lastmod-tz-sort: +05:30 stamps must not outrank fresher Z stamps
{
  const xml = `<urlset>
    <url><loc>https://ex.lk/old-lk</loc><lastmod>2026-12-21T20:00:00+05:30</lastmod></url>
    <url><loc>https://ex.lk/fresh-z</loc><lastmod>2026-12-21T15:00:00Z</lastmod></url>
    <url><loc>https://ex.lk/nodate</loc></url>
    <url><loc>https://ex.lk/dateonly</loc><lastmod>2026-12-21</lastmod></url>
  </urlset>`;
  const got = parseSitemap(xml).map((e) => e.url);
  assert.deepEqual(got, ["https://ex.lk/fresh-z", "https://ex.lk/old-lk", "https://ex.lk/dateonly", "https://ex.lk/nodate"],
    "sitemap newest-first by instant across timezones: " + got.join(","));
  const kids = pickSitemapUrls([
    { url: "https://ex.lk/a-sitemap.xml", lastmod: "2026-12-21T20:00:00+05:30" },
    { url: "https://ex.lk/b-sitemap.xml", lastmod: "2026-12-21T15:00:00Z" },
  ], 2);
  assert.equal(kids[0].url, "https://ex.lk/b-sitemap.xml", "child sitemap freshest instant first");
  assert.equal(lastmodMs("garbage"), 0, "bad lastmod = 0");
  assert.equal(lastmodMs("2026-12-21T20:00:00+05:30"), Date.parse("2026-12-21T14:30:00Z"), "offset parsed to instant");
  // build-stamp trust: same instant written in two zones = one UTC day
  const stamped = Array.from({ length: 10 }, (_, i) => ({
    url: "https://ex.lk/p" + i,
    lastmod: i % 2 ? "2026-12-21T05:30:00+05:30" : "2026-12-21T00:00:00Z",
  }));
  assert.ok(sitemapLastmodTrust(stamped).every((e) => !e.lastmod), "uniform stamp across zones distrusted");
  console.log("sitemap-lastmod-tz-sort ok");
}

// sitemap-feed-cdata-fresh: CDATA loc/lastmod/pubDate must parse newest-first
{
  const sm = parseSitemap(`<urlset>
    <url><loc><![CDATA[https://ex.lk/new]]></loc><lastmod><![CDATA[2026-12-21T15:00:00Z]]></lastmod></url>
    <url><loc>https://ex.lk/old</loc><lastmod>2026-12-20</lastmod></url>
  </urlset>`);
  assert.equal(sm.length, 2, "CDATA sitemap entry kept");
  assert.equal(sm[0].url, "https://ex.lk/new", "CDATA lastmod newest first");
  assert.equal(sm[0].lastmod, "2026-12-21T15:00:00Z", "CDATA lastmod value clean");
  const bare = parseSitemap(`<sitemapindex><sitemap><loc><![CDATA[https://ex.lk/news-sitemap.xml]]></loc></sitemap></sitemapindex>`);
  assert.equal(bare[0].url, "https://ex.lk/news-sitemap.xml", "CDATA child sitemap loc kept");
  const feed = parseFeed(`<rss><channel>
    <item><link>https://ex.lk/new</link><pubDate><![CDATA[Mon, 21 Dec 2026 15:00:00 GMT]]></pubDate></item>
    <item><link>https://ex.lk/old</link><pubDate>Sun, 20 Dec 2026 00:00:00 GMT</pubDate></item>
  </channel></rss>`);
  assert.equal(feed[0].url, "https://ex.lk/new", "CDATA pubDate newest first");
  assert.ok(feed[0].at > 0, "CDATA pubDate parsed");
  console.log("sitemap-feed-cdata-fresh ok");
}

// pagination-param-canonical (crawl5 2157): ?page=N deep pagination +
// page-1/Blogger-mobile duplicates collapse like /page/N already did
await t("pagination-param-canonical: ?page deep skip, page1 + blogspot m=1 collapse", async () => {
  assert.equal(crawlableUrl("https://x.lk/news?page=3"), null, "deep ?page= skipped");
  assert.equal(crawlableUrl("https://x.lk/news?page=12&lang=si"), null);
  assert.ok(crawlableUrl("https://x.lk/classes?page=2&lang=si"), "page 2 kept for discovery");
  assert.equal(normalizeCrawlUrl("https://x.lk/news?page=1"), "https://x.lk/news", "?page=1 is the base doc");
  assert.equal(normalizeCrawlUrl("https://x.lk/news?paged=1&id=7"), "https://x.lk/news?id=7");
  assert.equal(normalizeCrawlUrl("https://physicslk.blogspot.com/2026/12/paper.html?m=1"),
    "https://physicslk.blogspot.com/2026/12/paper.html", "Blogger mobile shell collapses");
  assert.ok(crawlableUrl("https://physicslk.blogspot.com/2026/12/paper.html?m=1"),
    "shared ?m=1 teacher-blog link no longer rejected");
  assert.equal(crawlableUrl("https://x.lk/?m=202612"), null, "non-Blogger ?m= calendar archive still skipped");
  const now = Date.now();
  const pr = pruneQueueItems([
    { url: "https://x.lk/news?page=5", at: now, pri: 90, src: "link" },
    { url: "https://x.lk/news?page=2", at: now, pri: 90, src: "link" }], now);
  assert.deepEqual(pr.drop, ["https://x.lk/news?page=5"], "queued deep ?page= pruned");
  assert.equal(pr.keep.length, 1);
  const stats = await crawlStats({ DB: fakeD1(), POSTS_KV: fakeKV() });
  assert.ok(stats.abilities.includes("pagination-param-canonical"));
});
console.log("pagination-param-canonical " + n + " passed");
