import fs from "fs"; import assert from "assert";
const read = p => fs.readFileSync(new URL(p, import.meta.url), "utf8");
const manifest = JSON.parse(read("./extension/manifest.json"));
const bg = read("./extension/background.js");
const panel = read("./extension/sidepanel.html");
const panelJs = read("./extension/sidepanel.js");
const dl = read("./extension/download.html");
const readme = read("./extension/README.md");
const bot = read("./bot/index.html");
const index = read("./index.html");
const sw = read("./sw.js");
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// Manifest V3 + minimal permissions
ok(manifest.manifest_version === 3, "mv3");
ok(manifest.side_panel.default_path === "sidepanel.html", "side panel path");
ok(manifest.background.service_worker === "background.js", "service worker");
ok(manifest.action.default_title === "Ask JAVES", "toolbar title");
ok(JSON.stringify([...manifest.permissions].sort()) ===
   JSON.stringify(["activeTab", "contextMenus", "scripting", "sidePanel", "storage"]),
   "minimal permissions only");
ok(!manifest.host_permissions, "no host permissions");

// Background: toolbar click opens panel + shares tab context
ok(bg.includes("chrome.action.onClicked"), "action click");
ok(bg.includes("chrome.sidePanel.open"), "open side panel");
ok(bg.includes("chrome.scripting.executeScript"), "read selection/text");
ok(bg.includes("getSelection"), "selection shared");
ok(bg.includes('id: "ask-javes-selection"'), "right-click ask");
ok(bg.includes("chrome.storage.session"), "session context storage");
new Function(bg); n++;

// Side panel page: bot iframe + sharing chip
ok(panel.includes("bot/?panel=1&amp;ext=1"), "bot iframe panel mode");
ok(panel.includes('id="shareChip"'), "sharing chip");
ok(panelJs.includes('"javes-context"'), "context post type");
ok(panelJs.includes("BOT_ORIGIN"), "posts only to bot origin");
new Function(panelJs); n++;

// Download page builds the zip in-browser (no binary in repo)
ok(dl.includes("javes-extension.zip"), "zip name");
ok(dl.includes("buildZip") && dl.includes("crc32"), "zip builder");
ok(dl.includes("chrome://extensions"), "install steps");
ok(readme.includes("Load unpacked"), "readme install steps");
ok(readme.includes("Developer mode"), "readme developer mode");

// Bot panel mode polish (Gemini screenshot)
ok(bot.includes("Ready when you are"), "ready empty state");
ok(bot.includes("What can you do?"), "suggestion chip");
ok(bot.includes("Type @ for connectors"), "@ hint placeholder");
ok(bot.includes('id="jpAuto"') || bot.includes('"jpAuto"'), "Auto selector");
ok(bot.includes("jpShare"), "sharing chip in bot panel");
ok(bot.includes("chrome-extension:"), "bot accepts extension context");
ok(bot.includes("window.javesPanelContext"), "context paints chips");
const m = bot.match(/<script>\n\(function\(\)\{\n  var params = new URLSearchParams[\s\S]*?\n<\/script>/);
ok(m, "panel script found"); new Function(m[0].replace(/<\/?script>/g, "")); n++;

// RESearch panel polish
ok(index.includes('id="javesNew"'), "new chat button");
ok(index.includes("sharing=!sharing"), "sharing toggle");
ok(index.includes("getSelection"), "selection in RESearch context");
ok(/res-v156/.test(sw), "sw v156");
console.log(`javes-extension ${n}/${n} pass`);
