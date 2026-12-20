import assert from "node:assert";
const { parseRobots, robotsAllowed, normalizeCrawlUrl, crawlableUrl, indexPage, indexPages, enqueueUrls, runCrawl, crawlStats, crawlPriority, LK_TEACHER_SEEDS, isLkHost, isTeacherHost, parseCommonCrawl, selectBatch } = await import("./worker.js");
const { searchEntireWeb, termWeights, rankResults } = await import("./searchEntireWeb.js");
let n = 0; const t = async (name, fn) => { await fn(); n++; console.log("ok", name); };

function fakeKV() {
  const m = new Map(); let writes = 0;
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
  assert.equal(crawlableUrl("https://example.com/file.pdf"), null);
  assert.ok(crawlableUrl("https://adaderana.lk/news.php?id=1"));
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
  assert.equal(await enqueueUrls(env, ["https://a.example/", "https://a.example/", "https://b.example/x.pdf"]), 1);
  assert.equal(await enqueueUrls(env, ["https://a.example/"]), 0);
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
    if (sql.startsWith("INSERT INTO pages")) { pages.set(a[0], { id: a[0], url: a[1], title: a[2], desc: a[3], snippet: a[4], host: a[5], hash: a[6], at: a[7] }); return { meta: { changes: 1 } }; }
    if (sql.startsWith("DELETE FROM postings")) { for (let i = postings.length - 1; i >= 0; i--) if (postings[i].page_id === a[0]) postings.splice(i, 1); return { meta: { changes: 1 } }; }
    if (sql.startsWith("INSERT OR REPLACE INTO postings")) { postings.push({ term: a[0], page_id: a[1], score: a[2] }); return { meta: { changes: 1 } }; }
    if (sql.startsWith("INSERT OR IGNORE INTO crawl_queue")) { if (queue.has(a[0])) return { meta: { changes: 0 } }; queue.set(a[0], { url: a[0], depth: a[1], src: a[2], priority: a[3], at: a[4] }); return { meta: { changes: 1 } }; }
    if (sql.startsWith("DELETE FROM crawl_queue")) { queue.delete(a[0]); return { meta: { changes: 1 } }; }
    return { meta: { changes: 0 } };
  };
  const all = (sql, a) => {
    if (sql.includes("SELECT id, hash FROM pages")) return { results: a.map((id) => pages.get(id)).filter(Boolean).map((p) => ({ id: p.id, hash: p.hash })) };
    if (sql.includes("FROM crawl_queue")) return { results: [...queue.values()].sort((x, y) => y.priority - x.priority || x.at - y.at) };
    if (sql.includes("JOIN pages")) {
      const scores = new Map();
      for (const po of postings) if (a.includes(po.term)) scores.set(po.page_id, (scores.get(po.page_id) || 0) + po.score);
      return { results: [...scores.entries()].sort((x, y) => y[1] - x[1]).slice(0, 10).map(([id, s]) => ({ ...pages.get(id), s })) };
    }
    if (sql.includes("SELECT url FROM pages")) return { results: [...pages.values()].sort((x, y) => x.at - y.at).slice(0, 20).map((p) => ({ url: p.url })) };
    return { results: [] };
  };
  return { pages, postings, queue,
    prepare(sql) { const st = { args: [], bind(...a) { st.args = a; return st; },
      async run() { return exec(sql, st.args); }, async all() { return all(sql, st.args); },
      async first() { if (sql.includes("COUNT(*)") && sql.includes("pages")) return { n: pages.size };
        if (sql.includes("COUNT(*)")) return { n: queue.size }; return null; } }; return st; },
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
  assert.equal(stats.pagesPerDay, 1200); assert.equal(stats.robots, 8);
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
  assert.deepEqual(urls.sort(), ["https://a.lk/1", "https://a.lk/2", "https://b.com.lk/x"]);
});
await t("host-diverse batch: many sites before deep pages", () => {
  const q = [
    ...[1, 2, 3].map((i) => ({ url: `https://big.lk/p${i}` })),
    { url: "https://small.lk/" }, { url: "https://rwphysics.com/" },
  ];
  const batch = selectBatch(q, 3).map((b) => b.url);
  assert.deepEqual(batch, ["https://big.lk/p1", "https://small.lk/", "https://rwphysics.com/"]);
});
console.log(n + " passed");
