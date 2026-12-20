/* JAVES Chrome extension — background service worker (Manifest V3)
   Toolbar "Ask JAVES" obuwama side panel eka open wenawa (Gemini in Chrome wage).
   Dan balana tab eke title/link/select karapu text eka witharai share wenne,
   ekat user extension eka obapu welawata witharai (activeTab permission).
   Kisima page ekak background eke kiyawanne na. API key ona na. */
"use strict";

var CTX_KEY = "javesTabContext";

function clean(s, max) {
  return String(s || "").replace(/\s+/g, " ").trim().slice(0, max);
}

/* Tab eken selection + page text poddak gannawa (activeTab grant eka thiyena welawata).
   Chrome internal pages (chrome://, Web Store) wala meka wada karanne na — ethakota
   title/link witharak share wenawa. */
function readTab(tab) {
  var base = {
    type: "javes-context",
    title: clean(tab && tab.title, 160) || "Current tab",
    url: clean(tab && tab.url, 500),
    query: "",
    selection: "",
    text: "",
    at: Date.now()
  };
  if (!tab || !tab.id || !/^https?:/i.test(base.url)) return Promise.resolve(base);
  return chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: function () {
      var sel = "";
      try { sel = String(window.getSelection() || ""); } catch (e) {}
      var meta = document.querySelector('meta[name="description"]');
      var body = "";
      try { body = (document.body && document.body.innerText) || ""; } catch (e) {}
      return {
        title: document.title || "",
        url: location.href,
        selection: sel.slice(0, 4000),
        text: ((meta && meta.content ? meta.content + "\n" : "") + body).slice(0, 6000)
      };
    }
  }).then(function (results) {
    var r = results && results[0] && results[0].result;
    if (r) {
      base.title = clean(r.title, 160) || base.title;
      base.url = clean(r.url, 500) || base.url;
      base.selection = String(r.selection || "").slice(0, 4000);
      base.text = String(r.text || "").slice(0, 6000);
    }
    return base;
  }).catch(function () { return base; });
}

function saveContext(ctx) {
  var data = {};
  data[CTX_KEY] = ctx;
  return chrome.storage.session.set(data).catch(function () {
    return chrome.storage.local.set(data);
  });
}

function openPanel(tab) {
  if (!tab || tab.windowId == null) return Promise.resolve();
  /* sidePanel.open user gesture ekak athulema call karanna ona —
     context eka kiyawanna kalin panel eka open karanawa. */
  return chrome.sidePanel.open({ windowId: tab.windowId }).catch(function () {});
}

chrome.action.onClicked.addListener(function (tab) {
  openPanel(tab);
  readTab(tab).then(saveContext);
});

chrome.runtime.onInstalled.addListener(function () {
  chrome.contextMenus.create({
    id: "ask-javes-selection",
    title: "Ask JAVES about \"%s\"",
    contexts: ["selection"]
  });
  chrome.contextMenus.create({
    id: "ask-javes-page",
    title: "Ask JAVES about this page",
    contexts: ["page"]
  });
});

chrome.contextMenus.onClicked.addListener(function (info, tab) {
  openPanel(tab);
  readTab(tab).then(function (ctx) {
    if (info.selectionText) ctx.selection = String(info.selectionText).slice(0, 4000);
    return saveContext(ctx);
  });
});

/* Side panel eken "refresh sharing" illuwama: dan active tab eka aye kiyawanawa.
   Aluth tab ekakata activeTab grant eka nathnam title/link witharak labenawa —
   ethakota user ta toolbar icon eka obanna kiyala panel eka pennanawa. */
chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || msg.type !== "javes-refresh-context") return;
  chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(function (tabs) {
    var tab = tabs && tabs[0];
    if (!tab) { sendResponse({ ok: false }); return; }
    readTab(tab).then(function (ctx) {
      ctx.readable = !!ctx.text;
      return saveContext(ctx).then(function () { sendResponse({ ok: true, readable: ctx.readable }); });
    });
  }).catch(function () { sendResponse({ ok: false }); });
  return true; /* async response */
});
