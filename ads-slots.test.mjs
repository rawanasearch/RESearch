// RS_ADS_SLOTS1: AdSense/AdMob slots only in Cricket + BANK tabs, no fake IDs.
import fs from "fs";
import assert from "assert";
const app=fs.readFileSync(new URL("./app.js",import.meta.url),"utf8");
const cfg=fs.readFileSync(new URL("./config.js",import.meta.url),"utf8");
const priv=fs.readFileSync(new URL("./privacy.html",import.meta.url),"utf8");
assert(app.includes("RS_ADS_SLOTS1"),"ads module marker");
for(const n of ["cricketTop","cricketBottom","bankTop","bankBottom"]){
  assert(app.includes(`rsAdSlot("${n}"`),"slot call "+n);
  assert(cfg.includes(n+":"),"config slot "+n);
}
assert((app.match(/rsAdSlot\("/g)||[]).length===4,"exactly 4 slot calls (cricket x2 + bank x2)");
assert(app.includes("data-ad-slot"),"manual ad unit slot id wired");
assert(app.includes("rsAdsMount"),"mount helper");
assert(app.includes("ca-app-pub-"),"AdMob id validation present");
assert(!/ca-pub-\d{10,}/.test(cfg),"no publisher id hardcoded in config");
assert(!/ca-app-pub-\d/.test(cfg),"no AdMob id hardcoded in config");
assert(priv.includes("adssettings.google.com"),"privacy ads opt-out disclosure");
console.log("ads-slots.test.mjs OK");
