/* JAVES side panel: bot iframe ekata dan balana tab eke context eka yawanawa.
   Context eka background.js eken storage ekata danawa (toolbar icon / right-click
   "Ask JAVES" obapu welawata witharai). Panel eka open wela thiyeddi aluth
   context ekak awoth chip ekai bot ekai update wenawa. */
"use strict";

var BOT_ORIGIN = "https://rawanasearch.github.io";
var CTX_KEY = "javesTabContext";
var frame = document.getElementById("javesFrame");
var chip = document.getElementById("shareChip");
var hint = document.getElementById("hint");
var lastCtx = null;
var frameReady = false;

function paintChip() {
  if (!lastCtx || (!lastCtx.title && !lastCtx.url)) {
    chip.textContent = "🔍 Sharing: current tab";
    chip.classList.add("off");
    return;
  }
  chip.classList.remove("off");
  var label = lastCtx.selection
    ? "selected text"
    : (lastCtx.title || lastCtx.url || "current tab");
  chip.textContent = "🔍 Sharing: " + String(label).slice(0, 48);
  chip.title = (lastCtx.title || "") + (lastCtx.url ? "\n" + lastCtx.url : "");
}

function sendToBot() {
  if (!frameReady || !lastCtx || !frame.contentWindow) return;
  frame.contentWindow.postMessage({
    type: "javes-context",
    title: lastCtx.title || "",
    url: lastCtx.url || "",
    query: lastCtx.query || "",
    selection: lastCtx.selection || "",
    text: lastCtx.text || ""
  }, BOT_ORIGIN);
}

function applyCtx(ctx) {
  if (!ctx) return;
  lastCtx = ctx;
  paintChip();
  sendToBot();
}

function loadCtx() {
  var area = chrome.storage.session || chrome.storage.local;
  area.get(CTX_KEY).then(function (data) {
    if (data && data[CTX_KEY]) applyCtx(data[CTX_KEY]);
    else paintChip();
  }).catch(function () { paintChip(); });
}

frame.addEventListener("load", function () {
  frameReady = true;
  /* Bot eke message listener eka ready wenna podi welawak denawa */
  setTimeout(sendToBot, 400);
  setTimeout(sendToBot, 1500);
});

chrome.storage.onChanged.addListener(function (changes, areaName) {
  if (changes[CTX_KEY] && changes[CTX_KEY].newValue) {
    hint.hidden = true;
    applyCtx(changes[CTX_KEY].newValue);
  }
});

document.getElementById("refreshBtn").addEventListener("click", function () {
  hint.hidden = true;
  chrome.runtime.sendMessage({ type: "javes-refresh-context" }).then(function (res) {
    if (!res || !res.ok || !res.readable) {
      hint.textContent = "Me tab eka share karanna, mulin toolbar eke ✨ Ask JAVES icon eka obanna (Chrome security nisa).";
      hint.hidden = false;
    }
  }).catch(function () {
    hint.textContent = "Me tab eka share karanna, mulin toolbar eke ✨ Ask JAVES icon eka obanna.";
    hint.hidden = false;
  });
});

/* Bot eke ✕ obuwama panel eka wahanna ba (Chrome side panel ekata API ekak na) —
   ethakota hint ekak pennanawa. */
window.addEventListener("message", function (e) {
  if (e.origin !== BOT_ORIGIN || !e.data) return;
  if (e.data.type === "javes-close") {
    hint.textContent = "Panel eka wahanna udin thiyena ✕ eka obanna, nathnam toolbar icon eka aye obanna.";
    hint.hidden = false;
  }
});

loadCtx();
paintChip();
