// Madusara AI Bot v2 — Cloudflare Worker (Workers AI, no API key for users)
// Endpoints: POST /chat {messages, memory?} -> {reply}
//            POST /image {prompt} -> {image: base64 jpeg}
//            POST /vision {image: base64, prompt} -> {reply}
// Required binding: Workers AI binding named "AI".

const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";
const VISION_MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";

const ALLOWED_ORIGINS = new Set([
  "https://rawanasearch.github.io",
  "https://amindamadusara93.github.io",
  "http://localhost:8000",
  "http://localhost:5500",
]);

const SYSTEM_PROMPT =
  "You are Madusara AI, a friendly helpful assistant like ChatGPT, made for Madusara. " +
  "Always reply in the same language and script the user uses. " +
  "If the user writes Romanized Sinhala (Singlish), reply ONLY in clear Singlish using Latin letters, for example: 'Hari Madusara, mama oyata udaw karannam. Oyata mokakda ona?' " +
  "If the user writes Sinhala script, reply in Sinhala script. If English, reply in English. " +
  "Be clear, practical and step-by-step for coding, writing, learning, business ideas and daily tasks. " +
  "Use simple markdown (bold, lists, code blocks) when it helps. " +
  "Keep answers concise unless detail is asked. Never ask for passwords or API keys. " +
  "If the user asks you to draw/create an image, tell them to tap the image button and describe the picture, or just describe what you would draw.";

function corsHeaders(origin) {
  const allowed = origin || "https://rawanasearch.github.io"; // public bot, no credentials: reflect any origin so GitHub Pages + app panel both work
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}
function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status, headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
  });
}
function aiError(err, origin) {
  const msg = String((err && err.message) || err);
  const limited = /quota|limit|neuron|capacity/i.test(msg);
  return json({ error: limited
    ? "Free daily AI limit eka iwara wela. Heta aye try karanna."
    : "AI service error. Tikak inna aye try karanna." }, limited ? 429 : 502, origin);
}
function base64ToBytes(b64) {
  const clean = String(b64).replace(/^data:[^;]+;base64,/, "");
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
function bytesToBase64(bytes) {
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(origin) });
    if (url.pathname === "/" || url.pathname === "/health") {
      return json({ ok: true, service: "madusara-ai-bot", version: 11, model: MODEL, features: ["chat", "image", "vision", "search", "weather", "cloudflare", "read", "agent", "stark"] }, 200, origin);
    }
    if (request.method !== "POST") return json({ error: "Use POST /chat, /image or /vision" }, 404, origin);
    if (!env.AI) return json({ error: "Workers AI binding 'AI' is missing." }, 500, origin);

    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400, origin); }

    try {
      if (url.pathname === "/chat") {
        const messages = (Array.isArray(body.messages) ? body.messages : [])
          .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
          .slice(-24)
          .map(m => ({ role: m.role, content: m.content.slice(0, 4000) }));
        if (!messages.length || messages[messages.length - 1].role !== "user") {
          return json({ error: "Send messages ending with a user message." }, 400, origin);
        }
        let system = (body.ai === "stark" ? "You are STARK, a public command-driven AI assistant in RESearch for everyone. Introduce yourself as STARK (not JAVES). Never assume the user is Madusara and never call everyone Madusara; use their own name only if provided. Direct, confident, practical engineer style: short clear answers, steps and results, do work when commanded. For factual questions ground answers in provided web sources and cite them like [1], [2]; say honestly when sources do not answer. You have NO access to anyone's GitHub or personal accounts - those belong to JAVES only; if asked, say so plainly. Always reply in the same language/script the user uses; Singlish in, clear Singlish out. Never ask for passwords, tokens or API keys. " /* RS_STARK_PERSONA10 */ : SYSTEM_PROMPT) + " Today is " + new Date().toISOString().slice(0, 10) + ".";
        const memory = typeof body.memory === "string" ? body.memory.trim().slice(0, 1000) : "";
        if (memory) system += " Things to remember about the user: " + memory;
        const context = typeof body.context === "string" ? body.context.trim().slice(0, 8000) : "";
        if (context) system += "\n\nUse this reference material to answer, cite source titles/URLs when present, and say if it does not cover the question:\n" + context;
        const MODES = {
          fast: "@cf/meta/llama-3.2-3b-instruct",
          normal: MODEL,
          smart: "@cf/meta/llama-4-scout-17b-16e-instruct",
          think: MODEL
        };
        const model = MODES[body.mode] || MODEL;
        if (body.mode === "think") system += " Think carefully step by step before answering, check your reasoning, then give a clear final answer with the key steps.";
        const input = {
          messages: [{ role: "system", content: system }, ...messages],
          max_tokens: body.mode === "think" ? 1600 : 1200,
        };
        if (body.stream) {
          const stream = await env.AI.run(model, { ...input, stream: true });
          return new Response(stream, { headers: { ...corsHeaders(origin), "Content-Type": "text/event-stream", "Cache-Control": "no-cache" } });
        }
        const out = await env.AI.run(model, input);
        let reply = ((out && (out.response || out.result?.response)) || "").trim();
        reply = reply.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
        if (!reply) return json({ error: "Empty reply. Aye try karanna." }, 502, origin);
        return json({ reply, model }, 200, origin);
      }

      if (url.pathname === "/image") {
        const prompt = String(body.prompt || "").trim().slice(0, 1000);
        if (!prompt) return json({ error: "Picture eka gana wistharayak danna." }, 400, origin);
        const out = await env.AI.run(IMAGE_MODEL, { prompt, steps: 4 });
        if (out && typeof out.image === "string") return json({ image: out.image }, 200, origin);
        if (out instanceof ReadableStream) {
          const buf = new Uint8Array(await new Response(out).arrayBuffer());
          return json({ image: bytesToBase64(buf) }, 200, origin);
        }
        return json({ error: "Image eka hadanna bari una. Aye try karanna." }, 502, origin);
      }

      if (url.pathname === "/vision") {
        const prompt = String(body.prompt || "Describe this image.").trim().slice(0, 1000);
        if (!body.image) return json({ error: "Photo ekak danna." }, 400, origin);
        const bytes = base64ToBytes(body.image);
        if (bytes.length > 4 * 1024 * 1024) return json({ error: "Photo eka loku wadi. Podi photo ekak danna." }, 413, origin);
        const mime = body.image.startsWith("data:") ? body.image.slice(5, body.image.indexOf(";")) : "image/jpeg";
        const out = await env.AI.run(VISION_MODEL, {
          messages: [{ role: "user", content: [
            { type: "text", text: prompt + " Reply in the same language as the question (Singlish if the question is Singlish)." },
            { type: "image_url", image_url: { url: "data:" + mime + ";base64," + bytesToBase64(bytes) } },
          ] }],
          max_tokens: 512,
        });
        const reply = ((out && (out.description || out.response)) || "").trim();
        if (!reply) return json({ error: "Photo eka balanna bari una. Aye try karanna." }, 502, origin);
        return json({ reply }, 200, origin);
      }

      if (url.pathname === "/search") {
        const q = String(body.query || "").trim().slice(0, 300);
        if (!q) return json({ error: "Search karanna ona de danna." }, 400, origin);
        const decode = t => String(t || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").trim();
        const stop = new Set(["how","what","when","where","who","why","the","and","for","eka","mokakda","kiyada","kawda","koheda","karanna","gana","karanne","kohomada","puluwanda","ona","mata","kiyanna","denna","thiyenne","wage","ahanna","balanna","hadanna","kiyala","nisa","ekak","ekata","awurudu"]);
        const words = q.toLowerCase().split(/\W+/).filter(w => w.length > 2 && !stop.has(w));
        const score = r => { const t = (r.title + " " + r.snippet).toLowerCase(); return words.filter(w => t.includes(w)).length + (r.source === "Wikipedia" ? 0.5 : 0); };
        const jobs = [
          fetch("https://www.bing.com/search?format=rss&q=" + encodeURIComponent(q), { headers: { "User-Agent": "Mozilla/5.0" } }).then(r => r.text()).then(rss =>
            [...rss.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 8).map(m => {
              const pick = tag => { const x = m[1].match(new RegExp("<" + tag + ">([\\s\\S]*?)</" + tag + ">")); return x ? decode(x[1]) : ""; };
              return { title: pick("title"), url: pick("link"), snippet: pick("description"), source: "Web" };
            })).catch(() => []),
          fetch("https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrlimit=3&prop=extracts&exintro=1&explaintext=1&exchars=400&format=json&gsrsearch=" + encodeURIComponent(q), { headers: { "User-Agent": "JAVES-bot/1.0" } }).then(r => r.json()).then(d =>
            Object.values((d.query && d.query.pages) || {}).sort((a, b) => (a.index || 9) - (b.index || 9)).map(pg => ({
              title: pg.title, url: "https://en.wikipedia.org/wiki/" + encodeURIComponent(pg.title.replace(/ /g, "_")),
              snippet: decode(pg.extract).slice(0, 400), source: "Wikipedia"
            }))).catch(() => [])
        ];
        const [web, wiki] = await Promise.all(jobs);
        const seen = new Set(); const results = [];
        for (const r of [...web, ...wiki].sort((a, b) => score(b) - score(a))) {
          if (words.length > 1 && score(r) < 1.5) continue;
          if (!r.title || !r.url || seen.has(r.url)) continue;
          seen.add(r.url); results.push(r);
          if (results.length >= 6) break;
        }
        if (!results.length) return json({ error: "Search results hambune na. Wena widiyata ahanna." }, 502, origin);
        return json({ results }, 200, origin);
      }

      if (url.pathname === "/weather") {
        let lat = Number(body.lat), lon = Number(body.lon), place = String(body.place || "").trim().slice(0, 80);
        if (!isFinite(lat) || !isFinite(lon)) {
          const name = place || "Colombo";
          const geo = await (await fetch("https://geocoding-api.open-meteo.com/v1/search?count=1&name=" + encodeURIComponent(name))).json();
          const hit = geo.results && geo.results[0];
          if (!hit) return json({ error: "E thana hoyaganna bari una." }, 404, origin);
          lat = hit.latitude; lon = hit.longitude; place = hit.name + (hit.country ? ", " + hit.country : "");
        }
        const w = await (await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon + "&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=3")).json();
        return json({ place: place || "Oyage thana", current: w.current, daily: w.daily }, 200, origin);
      }

      if (url.pathname === "/cf") {
        // Proxy to Cloudflare API with the user's own token (browser cannot call it directly).
        // Token is forwarded only, never stored or logged.
        const auth = request.headers.get("Authorization") || "";
        const path = String(body.path || "");
        const method = ["GET", "PUT", "POST"].includes(body.method) ? body.method : "GET";
        const allowed = /^\/(user\/tokens\/verify|accounts(\/[a-f0-9]{32}(\/workers\/scripts(\/[a-z0-9-]+)?)?)?|zones)$/.test(path);
        if (!auth.startsWith("Bearer ") || !allowed) return json({ error: "Cloudflare request eka anumatha na." }, 400, origin);
        const init = { method, headers: { Authorization: auth, "Content-Type": "application/json" } };
        if (method !== "GET" && body.body) init.body = typeof body.body === "string" ? body.body : JSON.stringify(body.body);
        const r = await fetch("https://api.cloudflare.com/client/v4" + path, init);
        const data = await r.json().catch(() => ({ success: false }));
        return json(data, r.status, origin);
      }

      if (url.pathname === "/read") {
        let target;
        try { target = new URL(String(body.url || "")); } catch { return json({ error: "Hari URL ekak danna." }, 400, origin); }
        if (!["http:", "https:"].includes(target.protocol) || /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(target.hostname)) {
          return json({ error: "E URL eka kiyawanna ba." }, 400, origin);
        }
        const r = await fetch(target.toString(), { headers: { "User-Agent": "Mozilla/5.0 JAVES-Reader" }, redirect: "follow" });
        const html = (await r.text()).slice(0, 400000);
        const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]?.replace(/<[^>]+>/g, "").trim() || target.hostname;
        const text = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ")
          .replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ")
          .replace(/\s+/g, " ").trim().slice(0, 7000);
        if (!text) return json({ error: "Page eke text hoyaganna bari una." }, 502, origin);
        return json({ title, url: target.toString(), text }, 200, origin);
      }

      if (url.pathname === "/agent") {
        const command = String(body.command || "").trim().slice(0, 1000);
        if (!command) return json({ error: "Command ekak danna." }, 400, origin);
        const connected = body.connected && typeof body.connected === "object" ? body.connected : {};
        const sys = body.ai === "stark" /* RS_STARK_PERSONA10 */
          ? "You plan tool steps for STARK, a public AI assistant. User writes Singlish. Reply ONLY JSON like {\"steps\":[{\"action\":\"web_search\",\"params\":{\"query\":\"x\"}}],\"say\":\"short Singlish\"} Actions: research_status, open_site{site}, web_search{query}, deep_research{query}, read_page{url}, weather{place}, image{prompt}, reminder{text,minutes}, todo_add{text}, todo_list, memory_save{text}, memory_search{query}, briefing, canvas_write{topic}, code_write{task}, chat. STARK has NO GitHub or personal account access (JAVES only) - never plan github or cloudflare actions; account requests = chat. Max 4 steps. Plain question = chat."
          : "You plan tool steps for JAVES agent. User writes Singlish. Reply ONLY JSON like {\"steps\":[{\"action\":\"github_repos\",\"params\":{}}],\"say\":\"short Singlish\"} Actions: github_repos, github_repo{repo}, github_commits{repo}, github_issues{repo}, github_search{query}, github_issue_create{repo,title,body}, github_file_create{repo,path,content_hint}, cloudflare_workers, research_status, open_site{site}, web_search{query}, deep_research{query}, read_page{url}, weather{place}, image{prompt}, reminder{text,minutes}, todo_add{text}, todo_list, memory_save{text}, memory_search{query}, briefing, canvas_write{topic}, code_write{task}, chat. Max 4 steps. Plain question = chat. Default repo RESearch.";
        const out = await env.AI.run(MODEL, { messages: [{ role: "system", content: sys }, { role: "user", content: command }], max_tokens: 500 });
        const resp = out && (out.response ?? out.result?.response);
        const raw = (typeof resp === "string" ? resp : JSON.stringify(resp || "")).trim();
        const m = raw.match(/\{[\s\S]*\}/);
        let plan = null;
        try { plan = m ? JSON.parse(m[0]) : null; } catch { plan = null; }
        if (!plan || !Array.isArray(plan.steps) || !plan.steps.length) {
          return json({ steps: [{ action: "chat", params: {} }], say: "" }, 200, origin);
        }
        plan.steps = plan.steps.slice(0, 4).filter(st => st && typeof st.action === "string");
        if (body.ai === "stark") { /* RS_STARK_PERSONA10: server-side account guard */
          plan.steps = plan.steps.filter(st => !/^(github_|cloudflare_)/.test(st.action));
          if (!plan.steps.length) plan.steps = [{ action: "chat", params: {} }];
        }
        return json(plan, 200, origin);
      }

      return json({ error: "Not found. Use POST /chat, /image, /vision, /search, /weather, /cf, /read or /agent" }, 404, origin);
    } catch (err) {
      return aiError(err, origin);
    }
  },
};
