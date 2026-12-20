import assert from "node:assert";
const { parseRobots, robotsAllowed, normalizeCrawlUrl, crawlableUrl, indexPage, enqueueUrls, runCrawl } = await import("./worker.js");
const { searchEntireWeb, termWeights } = await import("./searchEntireWeb.js");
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
  const r1 = await indexPage(env, doc); assert.equal(r1.indexed, true); assert.ok(r1.terms <= 20);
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
  const kv = fakeKV(); const env = { POSTS_KV: kv, CRAWL_PAGES_PER_RUN: "6" };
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
  assert.equal(stats.crawled, 3);            // 2 same-host pages (politeness) + blocked skipped counts as crawled item
  assert.equal(stats.indexed, 2);
  assert.equal(stats.pages, 2);
  const queue = JSON.parse(kv.m.get("crawl:queue"));
  assert.ok(queue.some((q) => q.url === "https://site.example/next-story"), "outgoing link queued");
  assert.ok(queue.some((q) => q.url === "https://site.example/c"), "third same-host page waits for next run");
});
console.log(n + " passed");
