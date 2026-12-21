/* ============ CONFIG ============ */
const AI_WORKER_URL = ((window.RS_CONFIG||{}).workerUrl)||"PASTE_WORKER_URL_HERE"; // POST {query,targetLang} -> {answer} (Cloudflare Worker with Gemini/Claude)
const GOOGLE_SHEET_ID = "";                   // Google Sheet ID (from its URL). Share it: "Anyone with the link → Viewer". Tabs: Market, Gov, News, Notice
const YOUTUBE_API_KEY = "";                   // Optional: Google Cloud YouTube Data API v3 key for in-page YouTube results
const GA_MEASUREMENT_ID = "";                 // Optional: Google Analytics 4 ID (e.g. G-XXXXXXXXXX)
const ADS_ENABLED = false;                    // set true after AdSense approval and paste your ad code in the .ad boxes
const SITE_EMAIL = "hello@your-domain.lk";    // shown in Contact Us
const AFF = { daraz:"https://www.daraz.lk/", ali:"https://www.aliexpress.com/", booking:"https://www.booking.com/country/lk.html" }; // append your affiliate params
const MARKET = { gold22:"—", gold24:"—", petrol92:"Rs 399 / L", petrol95:"Rs 475 / L", diesel:"Rs 382 / L", superdiesel:"Rs 478 / L", kerosene:"Rs 285 / L" }; // fallback values; the Google Sheet (Market tab) overrides them automatically
/* ================================== */
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const LS=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},SV=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const LANGS=[["auto","Auto"],["si","සිංහල","si-LK"],["ta","தமிழ்","ta-IN"],["en","English","en-US"],["ko","한국어","ko-KR"],["hi","हिन्दी","hi-IN"],["ar","العربية","ar-SA"],["ja","日本語","ja-JP"],["fr","Français","fr-FR"],["de","Deutsch","de-DE"],["es","Español","es-ES"],["zh","中文","zh-CN"]];
/* UI text in each language. Missing keys fall back to English. */
const I18N={
 en:{login_err:"Login error",login_na:"Login is not available right now. Please try again later.",login_fail:"Login could not be completed",l_newtab:"Open results in new tab",l_hist:"Save search history",l_weather:"Show weather & currency on top bar",l_anim:"Animations",l_compact:"Compact results (less spacing)",l_shieldshow:"Show safety badges on results",l_shieldopen:"Open the Safe Shield panel",l_resetsearch:"Reset search settings",l_clrrec:"Clear recent searches",l_clrbm:"Clear saved",l_export:"Export",l_import:"Import",l_install:"Install / Create App",l_privacy:"Privacy policy & terms",l_read:"Read",l_region_all:"All regions",l_mod:"Moderate",l_strict:"Strict",l_off:"Off",l_small:"Small",l_medium:"Medium",l_large:"Large",set_results:"Results per page",set_region:"Region",set_safe:"SafeSearch",set_newtab:"Open results in new tab",set_quick:"Quick sites",set_theme:"Theme",set_lang:"Language",set_font:"Font size",set_anim:"Animations",set_backup:"Backup",set_layout:"Layout",set_diag:"Diagnostics",set_maint:"Maintenance",set_reset:"Reset",set_shield:"Safe Shield 🛡️",set_blocked:"Blocked sites 🚫",posts:"Posts",post_new:"+ Post",post_ph:"What's on your mind? (max 500 characters)",post_attach:"Attach image or video",post_btn:"Post",post_price:"Posting needs a monthly plan: Rs {p}",post_empty:"No posts yet.",post_not_conn:"Posting is not available right now.",post_login:"Log in with Google to post.",post_locked:"Posting needs a monthly plan. Subscribe",subscribe:"Subscribe",post_report:"⚠️ Report",post_pinned:"📌 Pinned",shorts:"Shorts",shorts_ph:"Search shorts (e.g. cricket)",find:"Find",tt_ph:"Paste a TikTok link",add:"Add",shorts_setup:"Shorts are not available right now.",discover:"Discover",live:"Auto-Updating Live",no_shorts:"No shorts found. Try another search.",loading:"Loading…",ph:"Search the world in any language",s:"RESearch",l:"I'm Feeling Lucky",ai:"AI Deep Search",disc:"🏦 BANK — Monetization",nav_home:"Home",nav_search:"Search",nav_discover:"BANK",nav_saved:"Travel",nav_settings:"Settings",popular:"Popular sites",privacy:"Privacy",terms:"Terms",feedback:"Feedback",settings:"Settings",login:"Login",recent:"Recent searches",updated:"Updated",refresh:"Refresh",welcome_title:"Welcome to RESearch 👋",welcome_body:"Search the web, images, videos, news and papers in one place. Change language, theme and privacy in Settings ⚙️.",welcome_ok:"Got it",about:"About",results:"results",set_search:"Search",set_appearance:"Appearance",set_account:"Account",set_privacy:"Privacy & data",set_setup:"Setup",set_advanced:"Advanced",no:"No instant answer found. Try the web links below.",clear:"Clear"},
 si:{login_err:"ලොගින් දෝෂයක්",login_na:"ලොගින් තවම සකස් කර නැහැ. සැකසුම් → Setup බලන්න.",login_fail:"ලොගින් සම්පූර්ණ කළ නොහැක",l_newtab:"ප්‍රතිඵල නව tab එකක විවෘත කරන්න",l_hist:"සෙවීම් ඉතිහාසය සුරකින්න",l_weather:"කාලගුණය සහ මුදල් top bar එකේ පෙන්වන්න",l_anim:"සජීවිකරණ",l_compact:"සංක්ෂිප්ත ප්‍රතිඵල (අඩු ඉඩ)",l_shieldshow:"ප්‍රතිඵල වල ආරක්ෂණ ලකුණු පෙන්වන්න",l_shieldopen:"Safe Shield panel එක විවෘත කරන්න",l_resetsearch:"සෙවීම් සැකසුම් යළි සකසන්න",l_clrrec:"මෑත සෙවීම් මකන්න",l_clrbm:"සුරැකි දේවල් මකන්න",l_export:"අපනයනය",l_import:"ආයාත",l_install:"App එක install කරන්න",l_privacy:"පෞද්ගලිකත්ව ප්‍රතිපත්තිය සහ නියමයන්",l_read:"කියවන්න",l_region_all:"සියලු ප්‍රදේශ",l_mod:"මධ්‍යස්ථ",l_strict:"දැඩි",l_off:"ක්‍රියාවිරහිත",l_small:"කුඩා",l_medium:"මධ්‍යම",l_large:"විශාල",set_results:"එක් පිටුවකට ප්‍රතිඵල",set_region:"ප්‍රදේශය",set_safe:"SafeSearch",set_newtab:"ප්‍රතිඵල නව tab එකක විවෘත කරන්න",set_quick:"ඉක්මන් අඩවි",set_theme:"Theme",set_lang:"භාෂාව",set_font:"අකුරු ප්‍රමාණය",set_anim:"සජීවිකරණ",set_backup:"උපස්ථය",set_layout:"පිරිසැලසුම",set_diag:"රෝග විනිශ්චය",set_maint:"නඩත්තුව",set_reset:"යළි සකසන්න",set_shield:"Safe Shield 🛡️",set_blocked:"අවහිර කළ අඩවි 🚫",posts:"පෝස්ට්",post_new:"+ පෝස්ට්",post_ph:"මොකද හිතෙන්නේ? (උපරිම අකුරු 500)",post_attach:"රූපයක් හෝ වීඩියෝවක් එක් කරන්න",post_btn:"පළ කරන්න",post_price:"පළ කිරීමට මාසික දායකත්වය ඇවැසියි: Rs {p}",post_empty:"තවම පෝස්ට් නැත.",post_not_conn:"දැන් පෝස්ට් කිරීම ලබාගත නොහැකියි.",post_login:"පෝස්ට් කිරීමට Google වලින් login වෙන්න.",post_locked:"පෝස්ට් කිරීමට මාසික දායකත්වය ඇවැසියි.",subscribe:"දායක වන්න",post_report:"⚠️ වාර්තා කරන්න",post_pinned:"📌 පින් කළා",shorts:"කෙටි වීඩියෝ",shorts_ph:"කෙටි වීඩියෝ සොයන්න (උදා: cricket)",find:"සොයන්න",tt_ph:"TikTok link එක paste කරන්න",add:"එකතු කරන්න",shorts_setup:"කෙටි වීඩියෝ සඳහා worker සහ YouTube key සකස් කරන්න (සැකසුම් → Setup).",discover:"සොයාගන්න",live:"ස්වයංක්‍රීයව යාවත්කාලීනයි",no_shorts:"කෙටි වීඩියෝ හමු වුණේ නැහැ. වෙනත් වචනයකින් උත්සාහ කරන්න.",loading:"ලෝඩ් වෙමින්…",ph:"ඕනෑම භාෂාවකින් ලෝකය සොයන්න",s:"RESearch",l:"වාසනාවන්ත සෙවුම",ai:"AI ගැඹුරු සෙවුම",disc:"🏦 BANK — Monetization",nav_home:"මුල්",nav_search:"සොයන්න",nav_discover:"සොයාගන්න",nav_saved:"Travel",nav_settings:"සැකසුම්",popular:"ජනප්‍රිය අඩවි",privacy:"පෞද්ගලිකත්වය",terms:"නියමයන්",feedback:"ප්‍රතිපෝෂණ",settings:"සැකසුම්",login:"ලොගින්",recent:"මෑත සෙවීම්",updated:"යාවත්කාලීනයි",refresh:"නැවත ලෝඩ් කරන්න",welcome_title:"RESearch වෙත සාදරයෙන් පිළිගනිමු 👋",welcome_body:"වෙබ්, රූප, වීඩියෝ, පුවත් සහ පර්යේෂණ එකම තැනකින් සොයන්න. භාෂාව, theme සහ privacy ⚙️ සැකසුම් වලින් වෙනස් කරන්න.",welcome_ok:"තේරුණා",about:"ආසන්න",results:"ප්‍රතිඵල",set_search:"සෙවීම",set_appearance:"පෙනුම",set_account:"ගිණුම",set_privacy:"පෞද්ගලිකත්වය සහ දත්ත",set_setup:"සකස් කිරීම",set_advanced:"උසස්",no:"ක්ෂණික පිළිතුරක් නැත. පහත web links උත්සාහ කරන්න.",clear:"මකන්න"},
 ta:{login_err:"உள்நுழைவு பிழை",login_na:"உள்நுழைவு இன்னும் அமைக்கப்படவில்லை. அமைப்புகள் → Setup ஐ பார்க்கவும்.",login_fail:"உள்நுழைவை முடிக்க முடியவில்லை",l_newtab:"முடிவுகளை புதிய tab-ல் திற",l_hist:"தேடல் வரலாற்றை சேமி",l_weather:"வானிலை மற்றும் நாணயம் மேல் பட்டியில் காட்டு",l_anim:"அனிமேஷன்கள்",l_compact:"சுருக்கமான முடிவுகள் (குறைந்த இடைவெளி)",l_shieldshow:"முடிவுகளில் பாதுகாப்பு குறிகள் காட்டு",l_shieldopen:"Safe Shield பலகையை திற",l_resetsearch:"தேடல் அமைப்புகளை மீட்டமை",l_clrrec:"சமீபத்திய தேடல்களை அழி",l_clrbm:"சேமித்தவற்றை அழி",l_export:"ஏற்றுமதி",l_import:"இறக்குமதி",l_install:"App ஐ நிறுவு",l_privacy:"தனியுரிமைக் கொள்கை மற்றும் விதிகள்",l_read:"படி",l_region_all:"அனைத்துப் பகுதிகள்",l_mod:"மிதமான",l_strict:"கடுமையான",l_off:"முடக்கு",l_small:"சிறியது",l_medium:"நடுத்தரம்",l_large:"பெரியது",set_results:"ஒரு பக்கத்துக்கு முடிவுகள்",set_region:"பகுதி",set_safe:"SafeSearch",set_newtab:"புதிய tab-ல் திற",set_quick:"விரைவு தளங்கள்",set_theme:"Theme",set_lang:"மொழி",set_font:"எழுத்து அளவு",set_anim:"அனிமேஷன்கள்",set_backup:"காப்பு",set_layout:"அமைப்பு",set_diag:"கண்டறிதல்",set_maint:"பராமரிப்பு",set_reset:"மீட்டமை",set_shield:"Safe Shield 🛡️",set_blocked:"தடுக்கப்பட்ட தளங்கள் 🚫",posts:"பதிவுகள்",post_new:"+ பதிவு",post_ph:"உங்கள் மனதில் என்ன? (அதிகபட்சம் 500 எழுத்துகள்)",post_attach:"படம் அல்லது வீடியோ இணைக்கவும்",post_btn:"பதிவிடு",post_price:"பதிவிட மாதாந்திர திட்டம் தேவை: Rs {p}",post_empty:"இன்னும் பதிவுகள் இல்லை.",post_not_conn:"இப்போது பதிவிட முடியாது.",post_login:"பதிவிட Google மூலம் உள்நுழையவும்.",post_locked:"பதிவிட மாதாந்திர திட்டம் தேவை.",subscribe:"சந்தா செலுத்து",post_report:"⚠️ புகாரளி",post_pinned:"📌 பின் செய்யப்பட்டது",shorts:"குறும் வீடியோக்கள்",shorts_ph:"குறும் வீடியோக்களைத் தேடுங்கள் (எ.கா. cricket)",find:"தேடு",tt_ph:"TikTok இணைப்பை ஒட்டவும்",add:"சேர்",shorts_setup:"குறும் வீடியோக்களுக்கு worker மற்றும் YouTube key தேவை (அமைப்புகள் → Setup).",discover:"கண்டறி",live:"தானாக புதுப்பிக்கப்படுகிறது",no_shorts:"குறும் வீடியோக்கள் இல்லை. வேறு சொல்லில் தேடுங்கள்.",loading:"ஏற்றுகிறது…",ph:"உலகை எந்த மொழியிலும் தேடுங்கள்",s:"RESearch",l:"அதிர்ஷ்ட தேடல்",ai:"AI ஆழ்ந்த தேடல்",disc:"🏦 BANK — Monetization",nav_home:"முகப்பு",nav_search:"தேடல்",nav_discover:"கண்டறி",nav_saved:"Travel",nav_settings:"அமைப்புகள்",popular:"பிரபல தளங்கள்",privacy:"தனியுரிமை",terms:"விதிமுறைகள்",feedback:"கருத்து",settings:"அமைப்புகள்",login:"உள்நுழை",recent:"சமீபத்திய தேடல்கள்",updated:"புதுப்பிக்கப்பட்டது",refresh:"புதுப்பி",welcome_title:"RESearch-க்கு வரவேற்கிறோம் 👋",welcome_body:"வலை, படங்கள், வீடியோக்கள், செய்திகள், ஆய்வுக் கட்டுரைகளை ஒரே இடத்தில் தேடுங்கள். மொழி, theme, தனியுரிமையை ⚙️ அமைப்புகளில் மாற்றுங்கள்.",welcome_ok:"புரிந்தது",about:"சுமார்",results:"முடிவுகள்",set_search:"தேடல்",set_appearance:"தோற்றம்",set_account:"கணக்கு",set_privacy:"தனியுரிமை மற்றும் தரவு",set_setup:"அமைப்பு",set_advanced:"மேம்பட்டவை",no:"உடனடி பதில் இல்லை. கீழே உள்ள இணைப்புகளை முயற்சிக்கவும்.",clear:"அழி"}
};
function tx(k){
  let L=(typeof UL==="string"&&UL&&UL!=="auto")?UL:((navigator.language||"en").slice(0,2));
  if(!I18N[L])L="en";
  return (I18N[L][k])??(I18N.en[k])??k;
}
function applyStatic(){
  document.querySelectorAll("[data-i18n]").forEach(el=>{el.textContent=tx(el.dataset.i18n);});
  document.querySelectorAll("[data-i18n-ph]").forEach(el=>{el.placeholder=tx(el.dataset.i18nPh);});
  document.querySelectorAll("[data-i18n-aria]").forEach(el=>{el.setAttribute("aria-label",tx(el.dataset.i18nAria));});
  document.querySelectorAll("[data-i18n-price]").forEach(el=>{el.textContent=tx("post_price").replace("{p}",((window.RS_CONFIG||{}).subscriptionLKR)||800);});
  document.dispatchEvent(new Event("rs:lang"));
  const bnKey={home:"nav_home",search:"nav_search",bank:"nav_discover",saved:"nav_saved",settings:"nav_settings"};const bnCricket={si:"ක්‍රිකට්",en:"Cricket",ta:"கிரிக்கெட்"};document.querySelectorAll("#bnav .bn").forEach(btn=>{const k=btn.dataset.bnav;const lab=btn.querySelector("span:last-child");if(!lab)return;if(k==="bank"){lab.textContent="BANK";}else if(k==="cricket"){const L=(typeof UL==="string"&&bnCricket[UL])?UL:"si";lab.textContent=bnCricket[L];}else if(bnKey[k]){lab.textContent=tx(bnKey[k]);}});
  const ql=document.querySelector(".qlinks .ql-h");if(ql)ql.textContent=tx("popular");
  const sk=["privacy","terms","feedback"];
  document.querySelectorAll(".sfoot a").forEach((x,i)=>{if(sk[i])x.textContent=tx(sk[i]);});
  const sb=document.querySelector(".sfoot button");if(sb)sb.textContent="⚙️ "+tx("settings");
}
/* The bottom bar and footer are placed after this script, so translate again once the page is parsed */
document.addEventListener("DOMContentLoaded",()=>applyStatic());
const TR={
  en:{ph:"Search the world in any language",s:"RESearch",l:"I'm Feeling Lucky",ai:"AI Deep Search",no:"No instant answer found. Try the web links below.",disc:"🏦 BANK — Monetization"},
  si:{ph:"ඕනෑම භාෂාවකින් සොයන්න",s:"RESearch",l:"වාසනාවන්ත සෙවුම",ai:"AI ගැඹුරු සෙවුම",no:"ක්ෂණික පිළිතුරක් නොමැත.",disc:"🏦 BANK — Monetization"},
  ta:{ph:"எந்த மொழியிலும் தேடுங்கள்",s:"RESearch",l:"அதிர்ஷ்டம்",ai:"AI ஆழ்ந்த தேடல்",no:"உடனடி பதில் இல்லை.",disc:"🏦 BANK — Monetization"},
  ko:{ph:"전 세계를 모든 언어로 검색하세요",s:"RESearch",l:"운 좋은 느낌",ai:"AI 딥 서치",no:"즉각적인 답변이 없습니다.",disc:"🏦 BANK — Monetization"},
  hi:{ph:"किसी भी भाषा में खोजें",s:"RESearch",l:"मेरा भाग्य",ai:"AI डीप सर्च",no:"कोई उत्तर नहीं मिला।",disc:"🏦 BANK — Monetization"}
};
let UL=LS("ul","auto"),AIon=true,Q="",TAB="all";
const uiLang=()=>UL==="auto"?(TR[(navigator.language||"en").slice(0,2)]?(navigator.language||"en").slice(0,2):"en"):UL;
const t=k=>(TR[uiLang()]||TR.en)[k]||TR.en[k];
const detect=q=>/[\u0D80-\u0DFF]/.test(q)?"si":/[\u0B80-\u0BFF]/.test(q)?"ta":/[\u0900-\u097F]/.test(q)?"hi":/[\u0600-\u06FF]/.test(q)?"ar":/[\u3040-\u30FF]/.test(q)?"ja":/[\uAC00-\uD7AF]/.test(q)?"ko":/[\u4E00-\u9FFF]/.test(q)?"zh":"en";
const vl=c=>(LANGS.find(l=>l[0]==c)||[])[2]||"en-US";
const gj=async (u,ms=6000)=>{const c=new AbortController();const tm=setTimeout(()=>c.abort(),ms);try{return await (await fetch(u,{signal:c.signal})).json();}finally{clearTimeout(tm);}};

/* ---------- 🛡️ Safe Shield (Spam, Phishing, Malware & Tracker Guard) ---------- */
let SEC=LS("sec_cfg",{on:true,strict:false,safeSearch:true,stripTrack:true});
let SEC_STAT=LS("sec_stat",{stripped:0,blocked:0,scanned:0});
const BAD_EXT=/\.(apk|xapk|exe|msi|bat|cmd|scr|vbs|vbe|ps1|dmg|pkg|iso|jar|reg|pif)(\?|#|$)/i;
const BAD_TLD=/\.(tk|ml|ga|cf|gq|zip|mov|buzz|click|loan|work|top|xyz|icu|cam)$/i;
const SHORTENERS=new Set(["bit.ly","tinyurl.com","t.co","cutt.ly","rb.gy","is.gd","goo.gl","ow.ly","shorturl.at","tiny.cc"]);
const PHISH_PATTERNS=/(free[-_]?reload|win[-_]?iphone|prize[-_]?claim|daraz[-_]?(gift|prize)|whatsapp[-_]?gold|boc[-_]?(verify|update)|sampath[-_]?(verify|login)|commercialbank[-_]?update|paypa1|g00gle|faceb00k|micros0ft|verify[-_]?kyc|account[-_]?suspend)/i;
const TRACK_PARAMS=/^(utm_.*|fbclid|gclid|yclid|dclid|mc_cid|mc_eid|igshid|ref_src|_hsenc|_hsmi|spm|si|feature)$/i;

function cleanUrl(raw){
  try{
    const u=new URL(raw);
    let removed=0;
    if(SEC.stripTrack){
      for(const k of [...u.searchParams.keys()]){
        if(TRACK_PARAMS.test(k)){u.searchParams.delete(k);removed++;}
      }
      if(removed>0){SEC_STAT.stripped+=removed;SV("sec_stat",SEC_STAT);}
    }
    return{url:u.toString(),removed};
  }catch(e){return{url:raw,removed:0};}
}

function analyzeUrl(raw){
  const reasons=[];let score=0;let host="",proto="";
  const trimmed=String(raw||"").trim();
  if(!trimmed)return{level:"caution",score:50,reasons:["Empty URL"],cleaned:trimmed};
  let u;
  try{u=new URL(/^https?:\/\//i.test(trimmed)?trimmed:"https://"+trimmed);}
  catch(e){return{level:"danger",score:90,reasons:["Malformed or deceptive URL syntax"],cleaned:trimmed};}

  host=u.hostname.toLowerCase();proto=u.protocol;
  if(u.username||u.password||trimmed.includes("@")){score+=55;reasons.push("Contains '@' credential spoofing trick (may hide real domain)");}
  if(proto==="http:"){score+=30;reasons.push("Unencrypted HTTP connection (not HTTPS)");}
  if(/^\d{1,3}(\.\d{1,3}){3}$/.test(host)||host.startsWith("[")){score+=50;reasons.push("Uses raw IP address instead of verified domain name");}
  if(host.includes("xn--")){score+=45;reasons.push("Punycode/homograph domain detected (possible lookalike scam)");}
  if(BAD_EXT.test(u.pathname+u.search)){score+=65;reasons.push("Direct executable/installer file (.apk / .exe / script) — high phone virus risk!");}
  if(BAD_TLD.test(host)){score+=25;reasons.push("High-risk or spam-prone domain extension ("+host.split(".").pop()+")");}
  if(host.split(".").length>=5){score+=20;reasons.push("Excessive subdomains (often used in phishing)");}
  if(PHISH_PATTERNS.test(u.href)){score+=65;reasons.push("Matches common phishing / fake prize / bank scam pattern");}
  if(SHORTENERS.has(host)){score+=25;reasons.push("Shortened link hides real destination domain");}

  const c=cleanUrl(u.toString());
  SEC_STAT.scanned++;SV("sec_stat",SEC_STAT);
  const level=score>=50?"danger":score>=25?"caution":"safe";
  return{level,score,reasons,cleaned:c.url,removed:c.removed,host,proto};
}

function updateShieldUI(){
  const d=$("#shD"),tEl=$("#shT");
  if(d)d.classList.toggle("off",!SEC.on);
  if(tEl)tEl.textContent=SEC.on?"Safe Shield":"Shield Off";
}

function isSpamQuery(q){
  return /\b(crack keygen|free mod apk|hacked apk|whatsapp gold|free reload generator|xx+ porn)\b/i.test(q);
}

// Global Safe Outbound Link Interceptor
document.addEventListener("click",e=>{
  const a=e.target.closest("a[href]");
  if(!a||!SEC.on)return;
  const href=a.getAttribute("href");
  if(!href||href.startsWith("#")||href.startsWith("tel:")||href.startsWith("mailto:")||href.startsWith("javascript:"))return;
  if(a.dataset.bypass==="1"){delete a.dataset.bypass;return;}
  let targetUrl;
  try{targetUrl=new URL(href,location.href);}catch(err){return;}
  if(targetUrl.origin===location.origin)return;

  const rep=analyzeUrl(targetUrl.href);
  if(rep.removed>0)a.href=rep.cleaned;
  if(rep.level==="danger"||(SEC.strict&&rep.level==="caution")){
    e.preventDefault();
    SEC_STAT.blocked++;SV("sec_stat",SEC_STAT);
    openM("🛡️ Safe Shield Blocked Risky Link",`
      <div class="card" style="border-color:var(--bad)">
        <span class="sec-badge ${rep.level==="danger"?"sec-danger":"sec-caution"}">${rep.level==="danger"?"⚠️ HIGH RISK DETECTED":"⚠️ CAUTION"}</span>
        <p style="word-break:break-all;font-size:13px;margin:10px 0"><b>Destination:</b> ${esc(rep.cleaned)}</p>
        <ul style="padding-left:18px;margin:8px 0;font-size:13px">${rep.reasons.map(r=>`<li>${esc(r)}</li>`).join("")}</ul>
      </div>
      <p class="mu">Safe Shield paused this link to protect your phone from spam, phishing, or malicious downloads.</p>
      <div class="row" style="justify-content:flex-end;margin-top:12px">
        <button class="btn pri" onclick="closeM()">Go Back Safely</button>
        <button class="btn" id="sec-go">Open Anyway</button>
      </div>
    `,()=>{
      $("#sec-go").onclick=()=>{closeM();window.open(rep.cleaned,"_blank","noopener,noreferrer");};
    });
  }
});

function shieldApp(prefillUrl=""){
  const badge=SEC.on?'<span class="sec-badge sec-safe">🛡️ ACTIVE</span>':'<span class="sec-badge sec-danger">⚠️ PAUSED</span>';
  openM("🛡️ Safe Shield — Spam & Virus Guard",`
    <div class="row" style="justify-content:space-between;margin-bottom:8px">
      <div>${badge} <span class="mu">Web & Link Protection</span></div>
      <button class="ctl" id="sc-tog">${SEC.on?"Disable":"Enable"}</button>
    </div>
    <div class="sec-stat">
      <div><b id="st-str">${SEC_STAT.stripped}</b><span class="mu">Trackers Stripped</span></div>
      <div><b id="st-blk">${SEC_STAT.blocked}</b><span class="mu">Threats Blocked</span></div>
      <div><b id="st-scn">${SEC_STAT.scanned}</b><span class="mu">Links Scanned</span></div>
    </div>
    <div class="card" style="padding:12px">
      <h3 style="font-size:15px;margin-bottom:6px">🔎 Scan Suspicious Link / SMS URL</h3>
      <div class="row">
        <input class="fi" id="sc-url" style="margin:0" placeholder="Paste any link (e.g. from WhatsApp / SMS)…" value="${esc(prefillUrl)}">
        <button class="btn pri" id="sc-run">Scan</button>
      </div>
      <div id="sc-res" style="margin-top:10px"></div>
    </div>
    <div class="ls"><span><b>Strip Tracking Codes</b> (utm, fbclid, gclid)</span><input type="checkbox" id="ck-tr" ${SEC.stripTrack?"checked":""}></div>
    <div class="ls"><span><b>Strict Guard</b> (warn on URL shorteners & HTTP)</span><input type="checkbox" id="ck-st" ${SEC.strict?"checked":""}></div>
    <div class="ls"><span><b>SafeSearch Filter</b> (block spam/adult flags)</span><input type="checkbox" id="ck-ss" ${SEC.safeSearch?"checked":""}></div>
    <p class="mu" style="font-size:12px;margin-top:10px">Note: Protects links, downloads (.apk/.exe warnings), phishing patterns, and trackers inside RESearch. Always keep your phone OS updated too.</p>
  `,()=>{
    const runScan=()=>{
      const val=$("#sc-url").value.trim();if(!val)return;
      const r=analyzeUrl(val);
      $("#st-scn").textContent=SEC_STAT.scanned;$("#st-str").textContent=SEC_STAT.stripped;
      const cls=r.level==="safe"?"sec-safe":r.level==="caution"?"sec-caution":"sec-danger";
      const lbl=r.level==="safe"?"✅ LOOKS SAFE":r.level==="caution"?"⚠️ PROCEED WITH CAUTION":"🚨 HIGH RISK / DANGEROUS";
      $("#sc-res").innerHTML=`
        <span class="sec-badge ${cls}">${lbl}</span>
        ${r.reasons.length?`<ul style="padding-left:18px;margin:8px 0;font-size:13px">${r.reasons.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:'<p class="mu" style="margin:8px 0">No phishing, malicious file extension, or spam domain signatures found.</p>'}
        <div class="mu" style="font-size:12px;word-break:break-all"><b>Clean URL:</b> ${esc(r.cleaned)}</div>
      `;
    };
    $("#sc-run").onclick=runScan;
    $("#sc-url").onkeydown=e=>{if(e.key==="Enter")runScan()};
    if(prefillUrl)runScan();
    $("#sc-tog").onclick=()=>{SEC.on=!SEC.on;SV("sec_cfg",SEC);updateShieldUI();shieldApp($("#sc-url").value);};
    $("#ck-tr").onchange=e=>{SEC.stripTrack=e.target.checked;SV("sec_cfg",SEC);};
    $("#ck-st").onchange=e=>{SEC.strict=e.target.checked;SV("sec_cfg",SEC);};
    $("#ck-ss").onchange=e=>{SEC.safeSearch=e.target.checked;SV("sec_cfg",SEC);};
  });
}
$("#shB").onclick=()=>shieldApp();
updateShieldUI();

/* ---------- 🎨 Themes (Built-in World Themes + BTS + Custom Theme Studio) ---------- */
const BUILTIN_THEMES=[
  {id:"light",name:"☀ Google Light",bg:"#ffffff",fg:"#1f2430",ac:"#4f46e5",ac2:"#06b6d4"},
  {id:"dark",name:"☾ Midnight Dark",bg:"#14161c",fg:"#e8eaf0",ac:"#8ab4f8",ac2:"#4f46e5"},
  {id:"amoled",name:"🖤 AMOLED Black",bg:"#000000",fg:"#f1f5f9",ac:"#6366f1",ac2:"#22d3ee"},
  {id:"cyber",name:"⚡ Cyber-Glass",bg:"#070614",fg:"#e6f7ff",ac:"#ff2bd6",ac2:"#00f0ff"},
  {id:"bts",name:"💜 BTS Borahae",bg:"#120624",fg:"#f5ecff",ac:"#a855f7",ac2:"#ec4899"},
  {id:"sakura",name:"🌸 Sakura Tokyo",bg:"#fff5f7",fg:"#3b1624",ac:"#e11d48",ac2:"#fb7185"},
  {id:"aurora",name:"🌌 Aurora Borealis",bg:"#05131a",fg:"#e6fff7",ac:"#10b981",ac2:"#06b6d4"},
  {id:"tropical",name:"🌴 Ceylon Gold",bg:"#061b1e",fg:"#f4fbf7",ac:"#f59e0b",ac2:"#14b8a6"},
  {id:"rawana",name:"👑 Rawana Royal",bg:"#130709",fg:"#fef3c7",ac:"#f59e0b",ac2:"#dc2626"},
  {id:"rama",name:"🏹 Sri Rama",bg:"#0b162c",fg:"#fff7ed",ac:"#f97316",ac2:"#facc15"},
  {id:"shiva",name:"🔱 Mahadev Shiva",bg:"#060b18",fg:"#eef6ff",ac:"#38bdf8",ac2:"#a78bfa"},
  {id:"vishnu",name:"🪷 Sri Vishnu",bg:"#0a1128",fg:"#fef9c3",ac:"#eab308",ac2:"#3b82f6"},
  {id:"buddha",name:"☸️ Lord Buddha",bg:"#161004",fg:"#fffbeb",ac:"#fbbf24",ac2:"#f97316",featured:true},
  {id:"jesus",name:"✝️ Jesus Grace",bg:"#0c1930",fg:"#f8fafc",ac:"#fde047",ac2:"#60a5fa"}
];
let CUSTOM_THEMES=LS("cthemes",[]);

function populateThemes(){
  const sel=$("#th");if(!sel)return;
  const cur=LS("th","light");
  sel.innerHTML=BUILTIN_THEMES.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join("")
    +(CUSTOM_THEMES.length?`<optgroup label="My Custom Themes">`+CUSTOM_THEMES.map(x=>`<option value="${esc(x.id)}">🎨 ${esc(x.name)}</option>`).join("")+`</optgroup>`:"")
    +`<option value="__add__">➕ Create Your Own Theme…</option>`;
  sel.value=[...BUILTIN_THEMES,...CUSTOM_THEMES].some(x=>x.id===cur)?cur:"light";
}

function applyTheme(id){
  const root=document.documentElement;
  const wall=$("#bg-wall");
  ["--bg","--fg","--mu","--card","--bd","--ac","--ac2","--wdim","--wblur"].forEach(p=>root.style.removeProperty(p));
  wall.style.display="none";wall.style.backgroundImage="";

  const ct=CUSTOM_THEMES.find(x=>x.id===id);
  if(ct){
    root.dataset.theme="custom";
    root.style.setProperty("--bg",ct.bg);
    root.style.setProperty("--fg",ct.fg);
    root.style.setProperty("--mu",ct.mu||ct.fg+"aa");
    root.style.setProperty("--card",ct.card);
    root.style.setProperty("--bd",ct.bd||"rgba(128,128,128,.28)");
    root.style.setProperty("--ac",ct.ac);
    root.style.setProperty("--ac2",ct.ac2||ct.ac);
    if(ct.wall){
      wall.style.backgroundImage=`url("${ct.wall.replace(/"/g,"%22")}")`;
      wall.style.display="block";
      root.style.setProperty("--wdim",ct.dim??0.38);
      root.style.setProperty("--wblur",(ct.blur??0)+"px");
    }
    $("#tc-meta")?.setAttribute("content",ct.ac||ct.bg);
  }else{
    const bt=BUILTIN_THEMES.find(x=>x.id===id)||BUILTIN_THEMES[0];
    root.dataset.theme=bt.id;
    $("#tc-meta")?.setAttribute("content",bt.id==="light"?"#4f46e5":bt.bg);
  }
  SV("th",id);
  populateThemes();
}

function themeApp(){
  const renderSwatches=()=>{
    const cur=LS("th","light");
    const swHTML=BUILTIN_THEMES.map(x=>`
      <div class="swatch ${cur===x.id?"on":""} ${x.featured?"featured":""}" data-tid="${x.id}" style="background:${x.bg};color:${x.fg}">
        <div class="swatch-bar" style="background:${x.id==="buddha"?"linear-gradient(90deg,#2563eb,#eab308,#dc2626,#ffffff,#f97316)":"linear-gradient(90deg,"+x.ac+","+x.ac2+")"}"></div>
        ${esc(x.name)}
      </div>`).join("");
    const custHTML=CUSTOM_THEMES.filter(x=>x.id!=="__preview__").map(x=>`
      <div class="swatch ${cur===x.id?"on":""}" data-tid="${esc(x.id)}" style="background:${esc(x.bg)};color:${esc(x.fg)}">
        <div class="swatch-bar" style="background:linear-gradient(90deg,${esc(x.ac)},${esc(x.ac2||x.ac)})"></div>
        🎨 ${esc(x.name)}
        <button data-tdel="${esc(x.id)}" title="Delete" style="position:absolute;right:4px;top:4px;font-size:11px">🗑</button>
      </div>`).join("");
    const el=$("#th-sw");if(el)el.innerHTML=swHTML+custHTML;
  };

  openM("🎨 Theme Studio — World & Custom Themes",`
    <div class="swatches" id="th-sw"></div>
    <div class="card" style="margin-bottom:0;padding:12px">
      <h3 style="margin:0 0 6px;font-size:15px">➕ Create Your Own Theme</h3>
      <input class="fi" id="ct-name" style="margin:2px 0 6px;padding:8px" placeholder="Theme name (e.g. My Ocean, Army Pink…)" maxlength="28">
      <div class="cpick-grid">
        <div class="cpick-item"><span>Bg</span><input type="color" id="ct-bg" value="#082f49"></div>
        <div class="cpick-item"><span>Text</span><input type="color" id="ct-fg" value="#f0f9ff"></div>
        <div class="cpick-item"><span>Accent 1</span><input type="color" id="ct-ac" value="#0ea5e9"></div>
        <div class="cpick-item"><span>Accent 2</span><input type="color" id="ct-ac2" value="#22d3ee"></div>
      </div>
      <div class="row" style="gap:6px;margin:4px 0">
        <input type="file" id="ct-file" accept="image/*" class="fi" style="flex:1;min-width:160px;padding:6px;margin:0;font-size:12px" title="Upload wallpaper">
        <input class="fi" id="ct-wall" style="flex:1;min-width:160px;padding:7px;margin:0;font-size:12px" placeholder="Wallpaper URL (optional)">
      </div>
      <div class="row" style="justify-content:space-between;margin:6px 0 8px">
        <label class="mu" style="font-size:12px">Dim: <input type="range" id="ct-dim" min="0" max="0.85" step="0.05" value="0.4"></label>
        <label class="mu" style="font-size:12px">Blur: <input type="range" id="ct-blur" min="0" max="14" step="1" value="2"></label>
      </div>
      <div class="row" style="justify-content:flex-end">
        <button class="btn" id="ct-prev" style="padding:8px 14px">👁 Preview</button>
        <button class="btn pri" id="ct-save" style="padding:8px 16px">💾 Save & Apply</button>
      </div>
    </div>
  `,()=>{
    renderSwatches();
    let uploadedWall="";
    $("#th-sw").onclick=e=>{
      const del=e.target.closest("[data-tdel]");
      if(del){
        e.stopPropagation();
        CUSTOM_THEMES=CUSTOM_THEMES.filter(x=>x.id!==del.dataset.tdel);
        SV("cthemes",CUSTOM_THEMES);
        if(LS("th","light")===del.dataset.tdel)applyTheme("light");else populateThemes();
        renderSwatches();return;
      }
      const sw=e.target.closest("[data-tid]");
      if(sw){applyTheme(sw.dataset.tid);renderSwatches();}
    };
    $("#ct-file").onchange=e=>{
      const f=e.target.files[0];if(!f)return;
      const img=new Image(),fr=new FileReader();
      fr.onload=ev=>{
        img.onload=()=>{
          const max=1280,sc=Math.min(1,max/Math.max(img.width,img.height));
          const cv=document.createElement("canvas");cv.width=Math.round(img.width*sc);cv.height=Math.round(img.height*sc);
          cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);
          uploadedWall=cv.toDataURL("image/jpeg",0.78);
          $("#ct-wall").value="(Uploaded photo ready ✓)";
        };
        img.src=ev.target.result;
      };
      fr.readAsDataURL(f);
    };
    const buildObj=(id)=>{
      const wVal=$("#ct-wall").value.trim();
      const wall=uploadedWall||(wVal.startsWith("http")||wVal.startsWith("data:")?wVal:"");
      return{
        id,name:$("#ct-name").value.trim()||"Custom Theme",
        bg:$("#ct-bg").value,fg:$("#ct-fg").value,
        card:wall?"rgba(15,20,30,0.68)":$("#ct-bg").value+"e6",
        bd:"rgba(168,85,247,0.3)",
        ac:$("#ct-ac").value,ac2:$("#ct-ac2").value,
        wall,dim:+$("#ct-dim").value,blur:+$("#ct-blur").value
      };
    };
    $("#ct-prev").onclick=()=>{
      const tmp=buildObj("__preview__");
      CUSTOM_THEMES=[...CUSTOM_THEMES.filter(x=>x.id!=="__preview__"),tmp];
      applyTheme("__preview__");
    };
    $("#ct-save").onclick=()=>{
      CUSTOM_THEMES=CUSTOM_THEMES.filter(x=>x.id!=="__preview__");
      const obj=buildObj("custom_"+Date.now());
      CUSTOM_THEMES.push(obj);
      SV("cthemes",CUSTOM_THEMES);
      applyTheme(obj.id);
      closeM();
    };
  });
}

/* ---------- UI init ---------- */
if(typeof GA_MEASUREMENT_ID==="string"&&GA_MEASUREMENT_ID.trim()){
  const gas=document.createElement("script");gas.async=true;gas.src="https://www.googletagmanager.com/gtag/js?id="+GA_MEASUREMENT_ID.trim();document.head.appendChild(gas);
  window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config",GA_MEASUREMENT_ID.trim());
}
if(!ADS_ENABLED){document.querySelectorAll(".ad").forEach(e=>e.style.display="none");$("#stk")?.remove()}
$("#yr").textContent=new Date().getFullYear();
$("#dots").innerHTML=[3,12,21].flatMap(y=>[3,12,21].map(x=>`<circle cx="${x}" cy="${y}" r="2.2"/>`)).join("");
$("#ul").innerHTML=LANGS.map(l=>`<option value="${l[0]}">${l[1]}</option>`).join("");$("#ul").value=UL;
function applyL(){applyStatic();$("#q").placeholder=t("ph");$("#go").textContent=t("s");$("#lucky").textContent=t("l");$("#aiL").textContent=t("ai");if($("#discBtn"))$("#discBtn").textContent=t("disc");document.documentElement.dir=UL=="ar"?"rtl":"ltr"}
$("#ul").onchange=e=>{UL=e.target.value;SV("ul",UL);applyL();if(Q){drawTabs();render();}};applyL();
applyTheme(LS("th","light"));
$("#th").onchange=e=>{if(e.target.value==="__add__"){populateThemes();themeApp();}else applyTheme(e.target.value);};
$("#thBtn").onclick=themeApp;
$("#aiT").onclick=function(){AIon=!AIon;this.setAttribute("aria-pressed",AIon);this.querySelector("i").classList.toggle("on",AIon)};
function openM(title,html,init){$("#mt").textContent=title;$("#mbd").innerHTML=html;$("#ov").style.display="grid";init&&init()}
function closeM(){$("#ov").style.display="none";$("#mbd").innerHTML="";window.speechSynthesis&&speechSynthesis.cancel()}
$("#ov").onclick=e=>{if(e.target.id=="ov")closeM()};document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeM();closeVidModal();$("#apps").style.display="none"}});

/* ---------- PWA (Google App-Like Install) ---------- */
(()=>{
  if("serviceWorker"in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register("sw.js").catch(()=>{});
  let dp=null;
  addEventListener("beforeinstallprompt",e=>{e.preventDefault();dp=e;$("#inst").textContent="⬇ Install App";});
  $("#inst").onclick=async()=>{
    if(dp){dp.prompt();const res=await dp.userChoice.catch(()=>({}));if(res?.outcome==="accepted")$("#inst").style.display="none";dp=null;}
    else openM("📲 Install RESearch as an App",`
      <div class="card">
        <h3 style="margin-bottom:6px">Use RESearch just like the Google App!</h3>
        <p class="mu">Install on your phone or PC for instant fullscreen launch, offline access, and home-screen shortcuts:</p>
        <div class="ls"><span>📱 <b>Android (Chrome / Edge)</b></span><span class="mu">Menu (⋮) → <b>Install App / Add to Home Screen</b></span></div>
        <div class="ls"><span>🍎 <b>iPhone / iPad (Safari)</b></span><span class="mu">Tap <b>Share (⬆️)</b> → <b>Add to Home Screen</b></span></div>
        <div class="ls"><span>💻 <b>Windows / Mac (Chrome / Edge)</b></span><span class="mu">Click the <b>Install (⊕)</b> icon in the address bar</span></div>
      </div>
      <p class="mu" style="font-size:12px">Note: Requires opening over HTTPS (e.g., Netlify, Cloudflare Pages, or GitHub Pages) for 1-click browser install.</p>
    `);
  };
})();

/* ---------- Weather & FX (Auto-Updating) ---------- */
let RATES={USD:1,EUR:.92,GBP:.79,AED:3.67,SAR:3.75,JPY:150,INR:83,LKR:300};
async function loadWx(){try{const d=await gj("https://api.open-meteo.com/v1/forecast?latitude=6.93&longitude=79.85&current_weather=true");$("#wx").textContent=`⛅ Colombo ${Math.round(d.current_weather.temperature)}°C`}catch(e){$("#wx").textContent="⛅ Colombo"}}
async function loadFx(){try{const d=await gj("https://open.er-api.com/v6/latest/USD");if(d.rates)RATES=d.rates}catch(e){}{const fxEl=$("#fx");if(fxEl)fxEl.textContent=`USD/LKR ${RATES.LKR.toFixed(1)}`;}mkt()}
/* Speed/mobile (Google INP): home extras must not compete with search paint/taps on phones.
   Defer non-critical startup fetches to idle time; pause refresh timers while the tab is hidden
   (the visibilitychange handler refreshes weather/FX/news when Madusara returns). */
window.rsIdle=window.rsIdle||function(fn){if("requestIdleCallback" in window)requestIdleCallback(fn,{timeout:2500});else setTimeout(fn,350);};
/* Speed/mobile INP (web.dev): yield to the main thread before heavy result
   rendering so the tap/search paint and the loading skeleton get a frame first.
   scheduler.yield() resumes at the front of the queue where available;
   iPhone Safari falls back to setTimeout(0). Reduced-motion stops skeleton shimmer. */
window.rsYield=window.rsYield||function(){try{if(window.scheduler&&scheduler.yield)return scheduler.yield();}catch(e){}return new Promise(function(r){setTimeout(r,0);});};
(function(){try{var st=document.createElement("style");st.textContent=".rs-skel{min-height:300px}@media(prefers-reduced-motion:reduce){.sk{animation:none!important}}";(document.head||document.documentElement).appendChild(st);}catch(e){}})();
/* Speed/mobile keyboard (Google app behaviour): when the phone keyboard opens, the
   fixed bottom nav must get out of the way of the search box + suggestions instead of
   riding up over them (Android interactive-widget=resizes-content) or sitting behind
   the keyboard (iPhone visual-viewport-only resize). visualViewport height shrink +
   a focused text field = keyboard open; pinch-zoom alone does not trigger it. */
(function(){try{
  var st=document.createElement("style");
  st.textContent="/* rs-inp13: INP/CLS phone pass */#wx{min-width:112px;justify-content:center}#fx{min-width:100px;justify-content:center}.pill{font-variant-numeric:tabular-nums}@media(max-width:720px){body.kb-open .bnav{display:none!important}body.kb-open{padding-bottom:0}#wx{min-width:102px}.rh{background:var(--bg);backdrop-filter:none;-webkit-backdrop-filter:none}}";
  (document.head||document.documentElement).appendChild(st);
  var base=0,lastOpen=null,lastKbH=-1,kbRaf=0;
  function kb(){
    kbRaf=0;
    var vv=window.visualViewport;if(!vv||!document.body)return;
    var h=vv.height;if(h>base)base=h;
    var ae=document.activeElement||{};
    var open=(base-h>140)&&/INPUT|TEXTAREA/.test(ae.tagName||"");
    var kbH=open?Math.round(base-h):0;
    if(open!==lastOpen){lastOpen=open;document.body.classList.toggle("kb-open",!!open);}
    if(Math.abs(kbH-lastKbH)>1){lastKbH=kbH;document.documentElement.style.setProperty("--kb-h",kbH+"px");}
  }
  function kbSoon(){if(!kbRaf)kbRaf=requestAnimationFrame(kb);}
  if(window.visualViewport){window.visualViewport.addEventListener("resize",kbSoon,{passive:true});window.visualViewport.addEventListener("scroll",kbSoon,{passive:true});}
  document.addEventListener("focusout",function(){setTimeout(kb,80);});
  window.addEventListener("orientationchange",function(){base=0;setTimeout(kb,300);});
}catch(e){}})();
rsIdle(()=>{loadWx();loadFx();});
setInterval(()=>{if(!document.hidden)loadWx();},6e5); // Every 10 min, visible only
setInterval(()=>{if(!document.hidden)loadFx();},3e5); // Every 5 min, visible only

/* ---------- Shortcuts ---------- */
const DEF=[["YouTube","https://www.youtube.com","▶️"],["Daraz","https://www.daraz.lk","🛍️"],["Ikman","https://ikman.lk","🏷️"],["News","https://www.adaderana.lk","📰"],["Exam Results","https://www.doenets.lk","🎓"]];
let SCUT=LS("sc",DEF);
function drawSC(){$("#sc").innerHTML=SCUT.map(s=>`<a href="${esc(s[1])}" target="_blank" rel="noopener"><i>${esc(s[2]||s[0][0])}</i>${esc(s[0])}</a>`).join("")+`<button id="scAdd"><i>＋</i>Add</button>`;$("#scAdd").onclick=editSC}
function editSC(){const ls=()=>SCUT.map((s,i)=>`<div class="ls"><span>${esc(s[2])} ${esc(s[0])} <span class="mu">${esc(s[1])}</span></span><span><button data-e="${i}">✎</button><button data-d="${i}">🗑</button></span></div>`).join("");
openM("Shortcuts",`<div id="sl">${ls()}</div><input class="fi" id="sn" placeholder="Name"><input class="fi" id="su" placeholder="https://example.com"><input class="fi" id="se" placeholder="Emoji (optional)" maxlength="4"><button class="btn pri" id="ss">Save shortcut</button> <button class="btn" id="sr">Reset defaults</button>`,()=>{let ed=-1;
const rf=()=>{$("#sl").innerHTML=ls();SV("sc",SCUT);drawSC()};
$("#sl").onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.d){SCUT.splice(+b.dataset.d,1);rf()}if(b.dataset.e){ed=+b.dataset.e;const s=SCUT[ed];$("#sn").value=s[0];$("#su").value=s[1];$("#se").value=s[2]||""}};
$("#ss").onclick=()=>{let n=$("#sn").value.trim(),u=$("#su").value.trim();if(!n||!u)return;if(!/^https?:\/\//i.test(u))u="https://"+u;const s=[n,u,$("#se").value.trim()||"🔗"];ed>=0?SCUT[ed]=s:SCUT.push(s);ed=-1;["#sn","#su","#se"].forEach(i=>$(i).value="");rf()};
$("#sr").onclick=()=>{SCUT=DEF.map(x=>x.slice());rf()}})}
drawSC();

/* ---------- Apps launcher ---------- */
const APPS=[
  ["💬","AI Chat",chatApp],
  ["🛡️","Safe Shield",()=>shieldApp()],
  ["🎨","Theme Studio",themeApp],
  ["🕘","Search History",histApp],
  ["🌐","Translator",transApp],
  ["🧮","Calculator",calcApp],
  ["💱","Currency",curApp],
  ["📏","Units",unitApp],
  ["🔐","Password",passApp],
  ["📱","QR Code",qrApp],
  ["📝","Notes",noteApp],
  ["🚨","SL Directory",dirApp],
  ["🏛️","Gov & World",govApp]
];
$("#apps").innerHTML=APPS.map((a,i)=>`<button data-i="${i}"><span>${a[0]}</span>${a[1]}</button>`).join("");
$("#ab").onclick=e=>{e.stopPropagation();const a=$("#apps");a.style.display=a.style.display=="grid"?"none":"grid"};
$("#apps").onclick=e=>{const b=e.target.closest("button");if(b){$("#apps").style.display="none";APPS[b.dataset.i][2]()}};
document.addEventListener("click",e=>{if(!e.target.closest("#apps"))$("#apps").style.display="none";if(!e.target.closest(".sw"))hideAC()});

const aiOpt=()=>`<option value="auto">Auto-Detect Query Language</option>`+LANGS.slice(1).map(l=>`<option value="${l[0]}">${l[1]}</option>`).join("");

/* AI core */
async function wiki(q,l){let hits=[];try{const s=await gj(`https://${l}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=6&format=json&origin=*`);hits=s.query.search;if(hits[0]){const d=await gj(`https://${l}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hits[0].title)}`);if(d.extract)return{text:d.extract,src:"Wikipedia",url:d.content_urls?.desktop?.page,hits,img:d.thumbnail?.source}}}catch(e){}
try{const d=await gj(`https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_html=1&skip_disambig=1`);if(d.AbstractText)return{text:d.AbstractText,src:"DuckDuckGo",url:d.AbstractURL,hits}}catch(e){}
return{text:t("no"),src:"",hits}}
async function ask(q,lang,context){const l=lang=="auto"?detect(q):lang;
if(AI_WORKER_URL&&!AI_WORKER_URL.includes("PASTE_")){try{const r=await fetch(AI_WORKER_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query:q,targetLang:l,context:context||""})});const d=await r.json();const x=d.answer||d.response||d.text||d.result;if(x||d.results?.length)return{text:x||"Top web results:",src:x?"AI":"",hits:[],results:d.results||[],sources:d.sources||d.results||[],followups:d.followups||[],disclaimer:d.disclaimer||"",grounded:!!d.grounded}}catch(e){}}
return wiki(q,l)}
/* AI Overview citations: [n] in the answer becomes a superscript link to
   source n (Google-style inline attribution). Text is escaped first. */
function citeHtml(text,sources){
  const list=sources||[];
  return esc(text||"").replace(/\[(\d+)\]/g,(m,n)=>{
    const src=list[+n-1];if(!src||!src.url)return m;
    return `<a class="cite" target="_blank" rel="noopener" href="${esc(src.url)}" title="${esc(src.host||src.title||"")}"><sup>[${n}]</sup></a>`;
  }).replace(/\n/g,"<br>");
}
function speak(txt,lang){if(!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt);u.lang=vl(lang);speechSynthesis.speak(u)}

/* Chat app */
function chatApp(){openM("AI Assistant",`<select id="cl" class="ctl" style="width:100%">${aiOpt()}</select><div class="chat" id="ch"><div class="m b">Hello! Ask me anything in any language. 👋</div></div><div class="fu"><input id="ci" placeholder="Type a message…"><button class="btn pri" id="cs">Send</button></div>`,()=>{
const send=async()=>{const v=$("#ci").value.trim();if(!v)return;$("#ci").value="";const c=$("#ch");c.insertAdjacentHTML("beforeend",`<div class="m u">${esc(v)}</div><div class="m b" id="pd">…</div>`);c.scrollTop=1e9;const r=await ask(v,$("#cl").value);$("#pd").textContent=r.text+(r.src&&r.src!="AI"?`\n— ${r.src}`:"");$("#pd").removeAttribute("id");c.scrollTop=1e9};
$("#cs").onclick=send;$("#ci").onkeydown=e=>{if(e.key=="Enter")send()}})}
/* Translator */
function transApp(){const o=LANGS.slice(1).concat([["bn","বাংলা"],["ru","Русский"],["pt","Português"],["it","Italiano"],["tr","Türkçe"],["id","Indonesia"],["th","ไทย"],["vi","Tiếng Việt"],["ur","اردو"],["ne","नेपाली"],["ml","മലയാളം"],["nl","Nederlands"],["pl","Polski"],["fa","فارسی"]]).map(l=>`<option value="${l[0]}">${l[1]}</option>`).join("");
openM("Universal Translator",`<div class="row"><select id="tf" class="ctl">${o}</select>⇄<select id="tt" class="ctl">${o}</select></div><textarea id="ti" rows="4" placeholder="Enter text…"></textarea><button class="btn pri" id="tb">Translate</button><textarea id="to" rows="4" readonly></textarea><button class="btn" id="tc">Copy</button> <button class="btn" id="tsp">🔊</button>`,()=>{$("#tf").value="en";$("#tt").value="si";
$("#tb").onclick=async()=>{const v=$("#ti").value.trim();if(!v)return;$("#to").value="…";try{const d=await gj(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(v)}&langpair=${$("#tf").value}|${$("#tt").value}`);$("#to").value=d.responseData.translatedText}catch(e){$("#to").value="Translation service unreachable. Check your connection."}};
$("#tc").onclick=()=>navigator.clipboard?.writeText($("#to").value);$("#tsp").onclick=()=>speak($("#to").value,$("#tt").value)})}
/* Calculator */
function calc(x){let e=String(x).replace(/π/g,"Math.PI").replace(/\^/g,"**").replace(/√/g,"sqrt").replace(/\b(sin|cos|tan|sqrt|log|ln)\b/g,m=>m=="ln"?"Math.log":m=="log"?"Math.log10":"Math."+m);
if(!/^[\d\s+\-*/().,%]*$/.test(e.replace(/Math\.(PI|sin|cos|tan|sqrt|log10|log)/g,"")))return null;try{const r=new Function("return "+e)();return typeof r=="number"&&isFinite(r)?+r.toPrecision(12):null}catch(er){return null}}
function calcApp(){const K=["sin(","cos(","tan(","log(","ln(","(",")","π","^","√(","7","8","9","/","C","4","5","6","*","⌫","1","2","3","-","=","0",".","%","+","Ans"];
openM("Scientific Calculator",`<input class="fi" id="cd" style="font-size:22px;text-align:right" placeholder="0"><div class="mu" id="cr" style="text-align:right;min-height:20px">Trig in radians</div><div class="kp">${K.map(k=>`<button class="${/[+\-*\/=^]/.test(k)||k=="C"?"o":""}">${k}</button>`).join("")}</div>`,()=>{let ans=0;const d=$("#cd");
const ev=()=>{const r=calc(d.value);if(r!==null){ans=r;$("#cr").textContent="= "+r}else $("#cr").textContent="Invalid expression"};
document.querySelector(".kp").onclick=e=>{const k=e.target.textContent;if(e.target.tagName!="BUTTON")return;if(k=="C")d.value="",$("#cr").textContent="";else if(k=="⌫")d.value=d.value.slice(0,-1);else if(k=="=")ev();else d.value+=k=="Ans"?ans:k};d.onkeydown=e=>{if(e.key=="Enter")ev()}})}
/* Currency */
function curApp(){const cs=["USD","EUR","GBP","AED","SAR","JPY","INR"];
openM("Currency → LKR",`<input class="fi" id="ca" type="number" value="1" min="0"><select id="cc" class="ctl" style="width:100%">${cs.map(c=>`<option>${c}</option>`).join("")}</select><h2 id="co" style="color:var(--ac)"></h2><div class="mu" id="cn"></div>`,()=>{const u=()=>{const f=$("#cc").value,a=+$("#ca").value||0,r=RATES.LKR/RATES[f];$("#co").textContent=`Rs ${(a*r).toLocaleString(undefined,{maximumFractionDigits:2})}`;$("#cn").textContent=`1 ${f} = ${r.toFixed(2)} LKR · source: open.er-api.com`};$("#ca").oninput=$("#cc").onchange=u;u()})}
/* Unit Converter */
const UNITS={
  length:{m:1,km:1000,cm:0.01,mm:0.001,mile:1609.344,mi:1609.344,ft:0.3048,inch:0.0254,in:0.0254,yd:0.9144},
  weight:{kg:1,g:0.001,mg:1e-6,lb:0.45359237,oz:0.02834952,ton:1000},
  data:{b:1,kb:1024,mb:1048576,gb:1073741824,tb:1099511627776},
  time:{sec:1,s:1,min:60,m:60,hr:3600,h:3600,hour:3600,hours:3600,day:86400,days:86400}
};
function convertUnit(val,from,to){
  const f=from.toLowerCase().replace(/s$/,""),t2=to.toLowerCase().replace(/s$/,"");
  if((f==="c"||f==="celsius")&&(t2==="f"||t2==="fahrenheit"))return(val*9/5+32).toFixed(2)+" °F";
  if((f==="f"||f==="fahrenheit")&&(t2==="c"||t2==="celsius"))return((val-32)*5/9).toFixed(2)+" °C";
  if((f==="c"||f==="celsius")&&(t2==="k"||t2==="kelvin"))return(val+273.15).toFixed(2)+" K";
  for(const grp of Object.values(UNITS)){
    const kf=grp[from.toLowerCase()]||grp[f],kt=grp[to.toLowerCase()]||grp[t2];
    if(kf&&kt)return +(val*kf/kt).toPrecision(6)+" "+to;
  }
  return null;
}
function unitApp(){openM("📏 Unit Converter",`<input class="fi" id="uv" type="number" value="1"><div class="row"><input class="fi" id="uf" value="km" placeholder="From (km, kg, c, gb)"><input class="fi" id="ut" value="mile" placeholder="To (mile, lb, f, mb)"></div><h2 id="uo" style="color:var(--ac)"></h2><p class="mu">Try: km↔mile, kg↔lb, c↔f, gb↔mb, hours↔min</p>`,()=>{const u=()=>{const res=convertUnit(+$("#uv").value||0,$("#uf").value.trim(),$("#ut").value.trim());$("#uo").textContent=res||"Incompatible units"};$("#uv").oninput=$("#uf").oninput=$("#ut").oninput=u;u()})}
/* Password Generator */
function genPass(len=16){const cs="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-";const a=new Uint32Array(len);crypto.getRandomValues(a);return[...a].map(x=>cs[x%cs.length]).join("")}
function passApp(){openM("🔐 Strong Password Generator",`<p class="mu">100% generated locally on your device — never sent online.</p><input class="fi" id="pw-o" readonly style="font-size:18px;font-weight:700;text-align:center"><div class="row"><button class="btn pri" id="pw-n">🔄 Generate New</button><button class="btn" id="pw-c">📋 Copy</button></div>`,()=>{$("#pw-o").value=genPass(16);$("#pw-n").onclick=()=>$("#pw-o").value=genPass(16);$("#pw-c").onclick=()=>navigator.clipboard?.writeText($("#pw-o").value)})}
/* QR Generator */
function qrApp(txt="https://research.lk"){openM("📱 QR Code Generator",`<input class="fi" id="qri" value="${esc(txt)}" placeholder="Enter URL or text…"><div style="text-align:center;margin:14px 0"><img id="qrim" style="width:200px;height:200px;border-radius:12px;background:#fff;padding:8px" alt="QR"></div>`,()=>{const u=()=>{const v=$("#qri").value.trim()||"RESearch";$("#qrim").src=`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(v)}`};$("#qri").oninput=u;u()})}
/* Search History Manager */
function histApp(){
  const draw=()=>{
    const list=H.length?H.map((h,i)=>`<div class="ls"><a href="#" data-hs="${i}" style="flex:1;color:var(--fg);text-decoration:none">🕘 ${esc(h)}</a><button data-hd="${i}" title="Delete" style="color:var(--bad);padding:4px 8px">🗑</button></div>`).join(""):'<p class="mu">No search history yet.</p>';
    $("#hist-list").innerHTML=list;
  };
  openM("🕘 Search History",`
    <div class="row" style="justify-content:space-between;margin-bottom:10px">
      <span class="mu">Manage or delete your searched items</span>
      <button class="btn" id="hist-clr" style="color:var(--bad);border-color:rgba(239,68,68,.35);padding:6px 12px">🗑 Clear All</button>
    </div>
    <div id="hist-list"></div>
  `,()=>{
    draw();
    $("#hist-clr").onclick=()=>{H=[];SV("hist",H);draw();hideAC();};
    $("#hist-list").onclick=e=>{
      const d=e.target.closest("[data-hd]");
      if(d){H.splice(+d.dataset.hd,1);SV("hist",H);draw();return;}
      const s=e.target.closest("[data-hs]");
      if(s){e.preventDefault();const q=H[+s.dataset.hs];closeM();$("#q").value=q;doSearch(q);}
    };
  });
}
/* Notes */
function noteApp(){let N=LS("notes",[]);openM("Quick Notes",`<textarea id="nt" rows="3" placeholder="Write a note…"></textarea><button class="btn pri" id="na">Save note</button><div id="nl"></div>`,()=>{const r=()=>{SV("notes",N);$("#nl").innerHTML=N.length?N.map((n,i)=>`<div class="ls"><span style="white-space:pre-wrap">${esc(n)}</span><button data-d="${i}">🗑</button></div>`).join(""):'<p class="mu">No notes yet. Write one above.</p>'};
$("#na").onclick=()=>{const v=$("#nt").value.trim();if(v){N.unshift(v);$("#nt").value="";r()}};$("#nl").onclick=e=>{const b=e.target.closest("button");if(b){N.splice(+b.dataset.d,1);r()}};r()})}
/* Directory */
function dirApp(){const D=[["🚓","Police Emergency","119"],["🚑","Suwa Seriya Ambulance","1990"],["🚒","Fire & Rescue","110"],["⚡","CEB Breakdowns","1987"],["💧","Water Board","1939"],["🚆","Railway Enquiries","1971"],["🆘","Disaster Management","117"],["🧳","Tourist Police","1912"],["🏛️","Government Info Centre","1919"]];
openM("Sri Lanka Directory",D.map(d=>`<div class="ls"><span>${d[0]} ${d[1]}</span><a class="btn pri" href="tel:${d[2]}">${d[2]}</a></div>`).join("")+`<div class="ls"><span>🎓 Doenets Exam Results</span><a href="https://www.doenets.lk" target="_blank" rel="noopener">doenets.lk</a></div><div class="ls"><span>🚆 Train Schedule</span><a href="https://www.railway.gov.lk" target="_blank" rel="noopener">railway.gov.lk</a></div><div class="ls"><span>⚡ CEB</span><a href="https://www.ceb.lk" target="_blank" rel="noopener">ceb.lk</a></div><div class="ls"><span>💧 Water Board</span><a href="https://www.waterboard.lk" target="_blank" rel="noopener">waterboard.lk</a></div>`)}

/* ---------- Government & country directory ---------- */
const CN={lk:["Sri Lanka","🇱🇰","sri lanka|lanka|srilanka|ලංකා|ශ්‍රී ලංකා"],in:["India","🇮🇳","india|indian|bharat|ඉන්දියා"],us:["United States","🇺🇸","usa|united states|america|american|ඇමරිකා"],ru:["Russia","🇷🇺","russia|russian|රුසියා"],ir:["Iran","🇮🇷","iran|iranian|ඉරාන"],ua:["Ukraine","🇺🇦","ukraine|ukrainian|යුක්රේන"],gb:["United Kingdom","🇬🇧","uk|britain|british|england|united kingdom"],cn:["China","🇨🇳","china|chinese|චීන"],jp:["Japan","🇯🇵","japan|japanese|ජපාන"],pk:["Pakistan","🇵🇰","pakistan|පාකිස්තාන"],au:["Australia","🇦🇺","australia|ඕස්ට්‍රේලියා"],ca:["Canada","🇨🇦","canada"],ae:["UAE","🇦🇪","uae|dubai|emirates"]};
const G=[
["lk","Government of Sri Lanka (Official Portal)","https://www.gov.lk","government portal services ආණ්ඩුව"],
["lk","Presidential Secretariat","https://www.presidentsoffice.gov.lk","president ජනාධිපති"],
["lk","Prime Minister's Office","https://www.pmoffice.gov.lk","prime minister අගමැති"],
["lk","Parliament of Sri Lanka","https://www.parliament.lk","parliament mp bills පාර්ලිමේන්තුව"],
["lk","Sri Lanka Police","https://www.police.lk","police complaint crime clearance පොලිසිය"],
["lk","Dept. of Immigration & Emigration","https://www.immigration.gov.lk","passport visa immigration emigration විදේශ ගමන් බලපත්‍ර"],
["lk","Dept. of Motor Traffic","https://www.dmt.gov.lk","driving licence vehicle registration revenue licence traffic"],
["lk","Dept. of Registration of Persons","https://www.drp.gov.lk","national identity card nic id"],
["lk","Registrar General's Dept.","https://www.rgd.gov.lk","birth marriage death certificate registrar"],
["lk","Dept. of Inland Revenue","https://www.ird.gov.lk","tax vat paye tin revenue"],
["lk","Sri Lanka Customs","https://www.customs.gov.lk","customs import export duty"],
["lk","Election Commission","https://elections.gov.lk","election vote voter register මැතිවරණ"],
["lk","Dept. of Examinations (Doenets)","https://www.doenets.lk","exam results o/l a/l scholarship doenets විභාග"],
["lk","Ministry of Education","https://www.moe.gov.lk","education school teacher ministry අධ්‍යාපන"],
["lk","Ministry of Health","https://www.health.gov.lk","health hospital medical ministry සෞඛ්‍ය"],
["lk","Central Bank of Sri Lanka","https://www.cbsl.gov.lk","bank rates exchange inflation central bank"],
["lk","Employees' Trust Fund Board","https://www.etfb.lk","etf epf provident fund"],
["lk","Dept. of Census & Statistics","https://www.statistics.gov.lk","census statistics population data"],
["lk","Dept. of Meteorology","https://www.meteo.gov.lk","weather rain forecast climate"],
["lk","Survey Department","https://www.survey.gov.lk","survey land map plan"],
["lk","Sri Lanka Railways","https://www.railway.gov.lk","train railway ticket schedule"],
["lk","Ceylon Electricity Board","https://www.ceb.lk","electricity power bill ceb"],
["lk","National Water Supply & Drainage Board","https://www.waterboard.lk","water bill supply"],
["lk","Board of Investment","https://investsrilanka.com","investment boi business"],
["lk","Sri Lanka Tourism","https://www.srilanka.travel","tourism travel visit hotels"],
["lk","Ministry of Foreign Affairs","https://www.mfa.gov.lk","foreign affairs embassy consular"],
["in","Government of India Portal","https://www.india.gov.in","government portal services"],
["in","Ministry of External Affairs","https://www.mea.gov.in","foreign affairs embassy visa"],
["in","Parliament of India","https://sansad.in","parliament lok sabha rajya sabha"],
["in","Reserve Bank of India","https://www.rbi.org.in","bank rbi rupee central bank"],
["in","Income Tax Department","https://www.incometax.gov.in","tax income itr pan"],
["in","UIDAI (Aadhaar)","https://uidai.gov.in","aadhaar id identity"],
["in","Passport Seva","https://www.passportindia.gov.in","passport visa"],
["in","Election Commission of India","https://eci.gov.in","election vote voter"],
["in","ISRO","https://www.isro.gov.in","space isro satellite rocket"],
["in","Indian Railways (IRCTC)","https://www.irctc.co.in","train railway ticket"],
["in","Prime Minister of India","https://www.pmindia.gov.in","prime minister modi"],
["us","USA.gov","https://www.usa.gov","government portal services"],
["us","The White House","https://www.whitehouse.gov","president white house"],
["us","U.S. Congress","https://www.congress.gov","congress senate house bills"],
["us","Dept. of State","https://www.state.gov","foreign affairs diplomacy embassy"],
["us","Travel.State.Gov","https://travel.state.gov","passport visa travel"],
["us","USCIS","https://www.uscis.gov","immigration green card citizenship visa"],
["us","IRS","https://www.irs.gov","tax irs refund"],
["us","Dept. of the Treasury","https://home.treasury.gov","treasury sanctions finance"],
["us","CDC","https://www.cdc.gov","health disease cdc vaccine"],
["us","NIH","https://www.nih.gov","health research medical nih"],
["us","NASA","https://www.nasa.gov","space nasa rocket science"],
["us","FBI","https://www.fbi.gov","police crime fbi"],
["us","U.S. Census Bureau","https://www.census.gov","census statistics population data"],
["ru","President of Russia","https://kremlin.ru","president kremlin putin"],
["ru","Government of Russia","https://government.ru","government cabinet prime minister"],
["ru","Ministry of Foreign Affairs","https://mid.ru","foreign affairs embassy visa"],
["ru","State Duma","https://duma.gov.ru","parliament duma bills"],
["ru","Bank of Russia","https://www.cbr.ru","bank ruble central bank"],
["ru","Gosuslugi (Public Services)","https://www.gosuslugi.ru","services portal documents"],
["ru","Roscosmos","https://www.roscosmos.ru","space rocket roscosmos"],
["ir","President of Iran","https://www.president.ir","president government"],
["ir","Ministry of Foreign Affairs","https://en.mfa.ir","foreign affairs embassy visa"],
["ir","Central Bank of Iran","https://www.cbi.ir","bank rial central bank"],
["ir","IRNA News Agency","https://en.irna.ir","news agency"],
["ir","Office of the Supreme Leader","https://english.khamenei.ir","supreme leader"],
["ua","President of Ukraine","https://www.president.gov.ua","president zelensky government"],
["ua","Cabinet of Ministers","https://www.kmu.gov.ua","cabinet government prime minister"],
["ua","Ministry of Foreign Affairs","https://mfa.gov.ua","foreign affairs embassy visa"],
["ua","Verkhovna Rada","https://www.rada.gov.ua","parliament rada bills"],
["ua","National Bank of Ukraine","https://bank.gov.ua","bank hryvnia central bank"],
["ua","Diia (Public Services)","https://diia.gov.ua","services portal documents"],
["ua","Ministry of Defence","https://www.mod.gov.ua","defence military war"],
["gb","GOV.UK","https://www.gov.uk","government portal services visa passport tax"],
["cn","Government of China","https://english.www.gov.cn","government portal services"],
["jp","Government of Japan","https://www.japan.go.jp","government portal services"],
["pk","Government of Pakistan","https://www.pakistan.gov.pk","government portal services"],
["au","Australian Government","https://www.australia.gov.au","government portal services visa"],
["ca","Government of Canada","https://www.canada.ca","government portal services visa immigration"],
["ae","UAE Government Portal","https://u.ae","government portal services visa"]];
const STOP=new Set("gov government govt website websites site sites official web the of in for and to rajaye adawiya".split(" "));
const NA=s=>/[^\x00-\x7f]/.test(s);
function cmatch(q){const L=q.toLowerCase(),T=L.split(/\s+/);return Object.keys(CN).filter(c=>CN[c][2].split("|").some(a=>a.includes(" ")?L.includes(a):T.some(x=>x==a||(NA(a)&&x.startsWith(a)))))}
function gsearch(q){const L=q.toLowerCase(),cs=cmatch(q),parts=cs.flatMap(c=>CN[c][2].split("|")).flatMap(a=>a.split(" "));
const T=L.split(/\s+/).filter(x=>x.length>2&&!STOP.has(x)&&!parts.some(p=>x==p||(NA(p)&&x.startsWith(p))));
const pool=G.filter(g=>!cs.length||cs.includes(g[0]));if(!T.length)return{cs,list:cs.length?pool:[]};
const sc=pool.map(g=>{const h=(g[1]+" "+g[3]).toLowerCase();return[g,T.filter(x=>h.includes(x)).length]}).filter(a=>a[1]).sort((a,b)=>b[1]-a[1]);
return{cs,list:sc.slice(0,8).map(a=>a[0])}}
async function cinfo(c,box){try{let d=await gj(`https://restcountries.com/v3.1/alpha/${c}?fields=name,capital,population,region,languages,currencies,flags,area`);d=Array.isArray(d)?d[0]:d;box.innerHTML=`<div class="row" style="margin-bottom:10px"><img src="${esc(d.flags.svg)}" alt="" style="height:34px;border-radius:4px"><div><b style="font-size:17px">${esc(d.name.common)}</b><div class="mu">Capital: ${esc((d.capital||[]).join(", "))} · Region: ${esc(d.region)} · Population: ${(d.population||0).toLocaleString()} · Area: ${(d.area||0).toLocaleString()} km²<br>Languages: ${esc(Object.values(d.languages||{}).join(", "))} · Currency: ${esc(Object.values(d.currencies||{}).map(x=>x.name).join(", "))}</div></div></div>`}catch(e){box.innerHTML=`<div class="mu">${CN[c][1]} ${CN[c][0]}</div>`}}
function govCard(q){const r=gsearch(q);if(!r.list.length&&!r.cs.length)return null;const el=document.createElement("div");el.className="card";
el.innerHTML=`<div class="aih"><b>🏛️ Official websites &amp; country info</b></div><div class="ci"></div>${r.list.length?`<div class="grid">${r.list.slice(0,14).map(g=>`<a class="btn" style="text-decoration:none;display:block" target="_blank" rel="noopener" href="${esc(g[2])}">${CN[g[0]][1]} ${esc(g[1])}<div class="mu" style="font-size:11px">${esc(g[2].replace(/^https?:\/\/(www\.)?/,""))}</div></a>`).join("")}</div>`:""}`;
if(r.cs.length)cinfo(r.cs[0],el.querySelector(".ci"));return el}
function govApp(){openM("Gov & Countries",`<select id="gc" class="ctl" style="width:100%">${Object.keys(CN).map(c=>`<option value="${c}">${CN[c][1]} ${CN[c][0]}</option>`).join("")}</select><div class="ci" style="margin-top:10px"></div><div id="gl"></div>`,()=>{const u=()=>{const c=$("#gc").value;cinfo(c,$(".ci"));$("#gl").innerHTML=G.filter(g=>g[0]==c).map(g=>`<div class="ls"><span>${esc(g[1])}</span><a target="_blank" rel="noopener" href="${esc(g[2])}">${esc(g[2].replace(/^https?:\/\/(www\.)?/,""))}</a></div>`).join("")};$("#gc").onchange=u;u()})}

/* ---------- Singlish ---------- */
const CS={kh:"ඛ",gh:"ඝ",ng:"ඟ",ch:"ච",nj:"ඤ",th:"ත",dh:"ද",sh:"ෂ",k:"ක",g:"ග",j:"ජ",t:"ට",d:"ඩ",n:"න",N:"ණ",p:"ප",b:"බ",m:"ම",y:"ය",r:"ර",l:"ල",L:"ළ",v:"ව",w:"ව",s:"ස",h:"හ",f:"ෆ",c:"ච"},
VS={"":"",a:"",aa:"ා",ae:"ැ",aae:"ෑ",i:"ි",ii:"ී",u:"ු",uu:"ූ",e:"ෙ",ee:"ේ",o:"ො",oo:"ෝ",ai:"ෛ",au:"ෞ"},
VI={aae:"ඈ",aa:"ආ",ae:"ඇ",ai:"ඓ",au:"ඖ",ii:"ඊ",uu:"ඌ",ee:"ඒ",oo:"ඕ",a:"අ",i:"ඉ",u:"උ",e:"එ",o:"ඔ"};
function sing(s){let o="",i=0;const m=(M,len)=>{for(let l=len;l>0;l--){const k=s.substr(i,l);if(M[k]!==undefined&&(k!==""))return k}return null};
while(i<s.length){const c=m(CS,2);if(c){i+=c.length;let v=null;for(let l=3;l>0;l--){const k=s.substr(i,l);if(VS[k]!==undefined&&k){v=k;break}}if(v){o+=CS[c]+VS[v];i+=v.length}else o+=CS[c]+"්"}else{const v=m(VI,3);if(v){o+=VI[v];i+=v.length}else o+=s[i++]}}return o}
$("#sg").onclick=()=>openM("Singlish → සිංහල",`<textarea id="si" rows="3" placeholder="e.g. suba udesanak"></textarea><textarea id="so" rows="3" readonly placeholder="සිංහල"></textarea><button class="btn pri" id="su2">Use in search</button> <button class="btn" id="sc2">Copy</button>`,()=>{$("#si").oninput=()=>$("#so").value=sing($("#si").value);$("#su2").onclick=()=>{$("#q").value=$("#so").value;closeM();$("#q").focus()};$("#sc2").onclick=()=>navigator.clipboard?.writeText($("#so").value);$("#si").focus()});

/* ---------- Voice ---------- */
function voice(inp,btn){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return openM("Voice search","<p>Your browser does not support voice search. Try Chrome, Edge or Safari.</p>");
const r=new SR();r.lang=UL=="auto"?(navigator.language||"en-US"):vl(UL);r.interimResults=true;btn.textContent="🔴";
r.onresult=e=>{inp.value=[...e.results].map(x=>x[0].transcript).join("");if(e.results[0].isFinal)doSearch(inp.value)};r.onend=r.onerror=()=>btn.textContent="🎤";r.start()}
$("#mic").onclick=()=>voice($("#q"),$("#mic"));$("#mic2").onclick=()=>voice($("#q2"),$("#mic2"));

/* ---------- Lens ---------- */
$("#lens").onclick=()=>openM("Visual Search",`<input type="file" id="lf" accept="image/*" class="fi"><p class="mu">or paste an image URL</p><input class="fi" id="lu" placeholder="https://…/photo.jpg"><img id="lp" style="max-width:100%;border-radius:12px;display:none"><div class="row" id="lb"></div>`,()=>{
const links=u=>{$("#lb").innerHTML=u?`<a class="btn pri" target="_blank" rel="noopener" href="https://lens.google.com/uploadbyurl?url=${encodeURIComponent(u)}">Google Lens</a><a class="btn" target="_blank" rel="noopener" href="https://tineye.com/search?url=${encodeURIComponent(u)}">TinEye</a><a class="btn" target="_blank" rel="noopener" href="https://www.bing.com/images/search?view=detailv2&iss=sbi&q=imgurl:${encodeURIComponent(u)}">Bing</a>`:`<a class="btn pri" target="_blank" rel="noopener" href="https://lens.google.com/">Open Google Lens to upload this image</a>`};
$("#lf").onchange=e=>{const f=e.target.files[0];if(!f)return;$("#lp").src=URL.createObjectURL(f);$("#lp").style.display="block";links("")};
$("#lu").onchange=e=>{const u=e.target.value.trim();if(u){$("#lp").src=u;$("#lp").style.display="block";links(u)}}});

/* ---------- Autocomplete & Search History Delete (Google-style) ---------- */
let H=LS("hist",[]),ti,acSel=-1;
function syncClearBtns(){
  $("#qClr")?.classList.toggle("show",!!$("#q").value);
  $("#q2Clr")?.classList.toggle("show",!!$("#q2").value);
}
$("#qClr").onclick=()=>{ $("#q").value="";$("#q").style.height="34px";syncClearBtns();$("#q").focus();buildAC(""); };
$("#q2Clr").onclick=()=>{ $("#q2").value="";syncClearBtns();$("#q2").focus(); };
$("#q2").addEventListener("input",syncClearBtns);

function acHL(t,v){if(!v)return esc(t);const li=t.toLowerCase(),lv=v.toLowerCase();if(li.startsWith(lv))return`<span>${esc(t.slice(0,v.length))}</span><b>${esc(t.slice(v.length))}</b>`;return esc(t);}

/* Past searches weigh into predictions like Google: prefix > word-start >
   substring > shared topic words, plus recency and how often it was searched.
   Personalized predictions sharing topic words with past searches rank up. */
function acToks(s){return String(s||"").toLowerCase().split(/[^a-z0-9\u0D80-\u0DFF\u0B80-\u0BFF]+/).filter(w=>w.length>1&&!["the","and","for","in","of","to","an"].includes(w));}
function acEdit1(a,b){if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++d>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++;}}return d+(a.length-i)+(b.length-j)<=1;}
function acHistRank(val,hist){
  const v=String(val||"").trim().toLowerCase();if(!v)return (hist||[]).slice();
  const vt=acToks(v),counts=LS("histN",{});
  return (hist||[]).map((h,i)=>{const hl=String(h).toLowerCase(),ht=acToks(hl);let s=0;
    if(hl.startsWith(v))s+=6;else if(ht.some(w=>w.startsWith(v)))s+=4;else if(hl.includes(v))s+=3;
    s+=vt.filter(w=>ht.includes(w)).length*1.5;
    if(!s)s+=vt.filter(w=>w.length>=5&&ht.some(x=>x.length>=5&&acEdit1(w,x))).length*2.5; // typo: "weathr" still finds "colombo weather"
    if(!s)return [h,0]; // recency/frequency only break ties, never create a match
    s+=Math.max(0,1.5-i*0.15);
    s+=Math.min(2,Math.log2(1+(counts[h]||0)));
    return [h,s];}).filter(x=>x[1]>1.6).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);}
function acPersonalRank(val,preds,hist){
  const vt=new Set(acToks(val)),past=new Map();
  (hist||[]).forEach((h,i)=>{acToks(h).forEach(w=>{if(!vt.has(w))past.set(w,Math.max(past.get(w)||0,1.5-i*0.1));});});
  if(!past.size)return preds;
  return preds.map((p,i)=>{let s=-i*0.01;acToks(p).forEach(w=>{if(past.has(w))s+=past.get(w);});return [p,s];}).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);}
function buildACHTML(items,val){
  const hasHist=items.some(x=>x[1]);
  const l=uiLang();
  const clrLbl=l==="si"?"සියල්ල මකන්න":l==="ta"?"அனைத்தையும் அழி":"Clear history";
  const recLbl=l==="si"?"මෑත සෙවුම්":l==="ta"?"சமீபத்தியவை":"Recent searches";
  const rows=items.map(x=>`<div class="ac-row" data-v="${esc(x[0])}"><span class="ac-icon">${x[1]===2?"📈":x[1]?"🕘":"🔍"}</span><span class="ac-text">${acHL(x[0],val)}</span>${x[1]===1?`<span class="ac-del" data-del="${esc(x[0])}" title="Delete from history">✕</span>`:""}<span class="ac-fill" data-fill="${esc(x[0])}" title="Fill">&#8599;</span></div>`).join("");
  const trendLbl=l==="si"?"ශ්‍රී ලංකාවේ trending":l==="ta"?"இலங்கையில் trending":"Trending in Sri Lanka";
  const foot=hasHist?`<div id="ac-foot"><span>${items.some(x=>x[1]===2)?trendLbl:recLbl}</span><button type="button" id="ac-clear-all">🗑 ${clrLbl}</button></div>`:(items.some(x=>x[1]===2)?`<div id="ac-foot"><span>📈 ${trendLbl}</span></div>`:"");
  return'<div id="ac-sep"></div>'+rows+foot;
}
function showAC(items,val){
  const b=$("#ac");if(!items||!items.length){hideAC();return;}
  b.innerHTML=buildACHTML(items,val||"");b.style.display="block";$(".sbox").classList.add("ac-open");acSel=-1;
  b.querySelectorAll(".ac-fill").forEach(el=>{
    el.addEventListener("click",e=>{e.stopPropagation();$("#q").value=el.dataset.fill;syncClearBtns();$("#q").focus();buildAC(el.dataset.fill);});
  });
  b.querySelectorAll(".ac-del").forEach(el=>{
    el.addEventListener("click",e=>{
      e.stopPropagation();
      const target=el.dataset.del;
      H=H.filter(h=>h!==target);SV("hist",H);
      buildAC($("#q").value.trim());
    });
  });
  const clrBtn=$("#ac-clear-all");
  if(clrBtn){clrBtn.addEventListener("click",e=>{e.stopPropagation();H=[];SV("hist",H);SV("histN",{});buildAC($("#q").value.trim());});}
}
function hideAC(){$("#ac").style.display="none";$(".sbox").classList.remove("ac-open");acSel=-1;}
let acSeq=0,acTrend=null;
function buildAC(val){
  const seq=++acSeq,v=val.trim();
  const wb=(typeof AI_WORKER_URL==="string"&&AI_WORKER_URL.trim()&&!AI_WORKER_URL.includes("PASTE_"))?AI_WORKER_URL.replace(/\/$/,""):"";
  if(!v){
    const hist=H.slice(0,5).map(h=>[h,1]);
    const paint=tr=>showAC([...hist,...(tr||[]).filter(x=>!H.some(h=>h.toLowerCase()===String(x).toLowerCase())).slice(0,8-hist.length).map(x=>[x,2])],val);
    paint(acTrend);
    if(!acTrend&&wb)gj(`${wb}?type=suggest&q=`).then(d=>{acTrend=((d&&d.suggestions)||[]).filter(x=>!sugBlocked(x));if(seq===acSeq&&!$("#q").value.trim())paint(acTrend);}).catch(()=>{});
    return;
  }
  const hs=acHistRank(v,H).slice(0,3).map(h=>[h,1]);showAC(hs,val);
  clearTimeout(ti);ti=setTimeout(async()=>{
    const fresh=()=>seq===acSeq&&$("#q").value.trim()===v;
    let preds=[];
    if(wb){try{const d=await gj(`${wb}?type=suggest&q=${encodeURIComponent(v)}`);preds=((d&&d.suggestions)||[]).filter(x=>!sugBlocked(x));}catch(e){}}
    if(!preds.length){try{const d=await gj(`https://${detect(v)}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(v)}&limit=7&format=json&origin=*`);preds=d[1].filter(x=>!sugBlocked(x));}catch(e){}}
    if(!fresh()||!preds.length)return; // newer keystroke already asked: no stale race
    const rows=acPersonalRank(v,preds.filter(x=>!hs.some(h=>h[0].toLowerCase()===String(x).toLowerCase())),H).map(x=>[x,0]);
    showAC([...hs,...rows].slice(0,8),val);
  },160);
}
$("#q").oninput=function(){this.style.height="34px";this.style.height=Math.min(this.scrollHeight,120)+"px";syncClearBtns();buildAC(this.value.trim());};
$("#q").onfocus=function(){syncClearBtns();buildAC(this.value.trim());};
$("#q").addEventListener("keydown",e=>{if(e.key=="Enter"&&!e.shiftKey){e.preventDefault();hideAC();doSearch($("#q").value);return;}const rows=$("#ac").querySelectorAll(".ac-row");if(!rows.length)return;if(e.key=="ArrowDown"){e.preventDefault();acSel=Math.min(acSel+1,rows.length-1);rows.forEach((r,i)=>r.classList.toggle("sel",i==acSel));if(acSel>=0){$("#q").value=rows[acSel].dataset.v;syncClearBtns();}}if(e.key=="ArrowUp"){e.preventDefault();acSel=Math.max(acSel-1,0);rows.forEach((r,i)=>r.classList.toggle("sel",i==acSel));if(acSel>=0){$("#q").value=rows[acSel].dataset.v;syncClearBtns();}}if(e.key=="Escape"){hideAC();}});
$("#ac").addEventListener("click",e=>{const d=e.target.closest(".ac-row");if(d&&!e.target.closest(".ac-fill")&&!e.target.closest(".ac-del")){$("#q").value=d.dataset.v;syncClearBtns();hideAC();doSearch(d.dataset.v);}});
$("#q2").onkeydown=e=>{if(e.key=="Enter")doSearch($("#q2").value)};$("#go").onclick=()=>doSearch($("#q").value);$("#go2").onclick=()=>doSearch($("#q2").value);
const LUCKY=[["Fact: Sri Lanka has the oldest documented planted tree, the Sri Maha Bodhi (288 BC).","https://en.wikipedia.org/wiki/Sri_Maha_Bodhi"],["Explore the Sigiriya rock fortress","https://en.wikipedia.org/wiki/Sigiriya"],["Random Wikipedia article","https://en.wikipedia.org/wiki/Special:Random"],["Tool: Excalidraw whiteboard","https://excalidraw.com"],["Tool: Squoosh image compressor","https://squoosh.app"],["Top site: Khan Academy","https://www.khanacademy.org"],["Fact: Ceylon tea is named after Sri Lanka's old name.","https://en.wikipedia.org/wiki/Ceylon_tea"],["Watch the Earth live from space","https://www.nasa.gov/live"]];
$("#lucky").onclick=()=>{const r=LUCKY[Math.random()*LUCKY.length|0];openM("I'm Feeling Lucky 🍀",`<p style="font-size:17px">${esc(r[0])}</p><a class="btn pri" href="${r[1]}" target="_blank" rel="noopener">Take me there</a>`)};

/* ---------- Search Navigation & Tabs ---------- */
const TAB_NAMES={
  si:[["ai","✨ AI මාදිලිය"],["all","🔍 සියල්ල"],["vid","▶️ වීඩියෝ"],["shorts","📱 කෙටි වීඩියෝ"],["img","🖼️ රූප"],["news","📰 ප්‍රවෘත්ති"],["books","📚 පොත්"],["web","🌐 වෙබය"],["map","🗺️ සිතියම්"]],
  ta:[["ai","✨ AI பயன்முறை"],["all","🔍 அனைத்தும்"],["vid","▶️ வீடியோக்கள்"],["shorts","📱 குறும்படங்கள்"],["img","🖼️ படங்கள்"],["news","📰 செய்திகள்"],["books","📚 புத்தகங்கள்"],["web","🌐 வலை"],["map","🗺️ வரைபடங்கள்"]],
  ko:[["ai","✨ AI 모드"],["all","🔍 전체"],["vid","▶️ 동영상"],["shorts","📱 쇼츠"],["img","🖼️ 이미지"],["news","📰 뉴스"],["books","📚 도서"],["web","🌐 웹"],["map","🗺️ 지도"]],
  en:[["ai","✨ AI Mode"],["all","🔍 All"],["vid","▶️ Videos"],["shorts","📱 Shorts"],["img","🖼️ Images"],["news","📰 News"],["books","📚 Books"],["web","🌐 Web"],["map","🗺️ Maps"]]
};
function getTabs(){return TAB_NAMES[uiLang()]||TAB_NAMES.en;}

let FILTER_TIME="all",FILTER_DUR="all",LAST_VIDS=[];
function setFilter(type,val){if(type==="time")FILTER_TIME=val;if(type==="dur")FILTER_DUR=val;render();}

function fmtDur(sec){
  const s=Math.max(0,Math.round(+sec||0)),h=Math.floor(s/3600),m=Math.floor((s%3600)/60),r=s%60;
  return h?`${h}:${String(m).padStart(2,"0")}:${String(r).padStart(2,"0")}`:`${m}:${String(r).padStart(2,"0")}`;
}

function relTime(d,lang){
  const l=lang||uiLang();
  const ms=typeof d==="number"?d:(d?new Date(d).getTime():Date.now()-36e5);
  const diffMin=Math.max(0,Math.floor((Date.now()-ms)/6e4));
  const diffHour=Math.floor(diffMin/60),diffDay=Math.floor(diffHour/24),diffMonth=Math.floor(diffDay/30),diffYear=Math.floor(diffDay/365);
  if(l==="si"){
    if(diffMin<1)return"සුළු මොහොතකට පෙර";if(diffMin<60)return`මිනිත්තු ${diffMin}කට පෙර`;
    if(diffHour<24)return`පැය ${diffHour}කට පෙර`;if(diffDay===1)return"දින 1කට පෙර";
    if(diffDay<30)return`දින ${diffDay}කට පෙර`;if(diffMonth===1)return"මාස 1කට පෙර";
    if(diffMonth<12)return`මාස ${diffMonth}කට පෙර`;return`වසර ${diffYear}කට පෙර`;
  }
  if(l==="ta"){
    if(diffMin<60)return`${diffMin} நிமிடங்களுக்கு முன்`;if(diffHour<24)return`${diffHour} மணி நேரத்திற்கு முன்`;
    if(diffDay<30)return`${diffDay} நாட்களுக்கு முன்`;if(diffMonth<12)return`${diffMonth} மாதங்களுக்கு முன்`;return`${diffYear} ஆண்டுகளுக்கு முன்`;
  }
  if(diffMin<1)return"just now";if(diffMin<60)return`${diffMin} min ago`;
  if(diffHour===1)return"1 hour ago";if(diffHour<24)return`${diffHour} hours ago`;
  if(diffDay===1)return"1 day ago";if(diffDay<30)return`${diffDay} days ago`;
  if(diffMonth===1)return"1 month ago";if(diffMonth<12)return`${diffMonth} months ago`;
  return`${diffYear} years ago`;
}

function makeThumbFallback(title){
  const t2=String(title||"Video").slice(0,32).replace(/[<>&"]/g,"");
  return"data:image/svg+xml,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e1b4b"/><stop offset="1" stop-color="#0e7490"/></linearGradient></defs><rect width="320" height="180" fill="url(#g)"/><text x="160" y="96" text-anchor="middle" fill="#e2e8f0" font-family="system-ui,sans-serif" font-size="14" font-weight="600">${t2}</text></svg>`);
}

/* Video cards open the video on its own site in a new tab (embedded players are blocked on some videos) */
function openVidOut(v){
  let url=v&&v.url;
  if(v&&v.provider==="yt"&&!url&&v.id) url="https://www.youtube.com/watch?v="+encodeURIComponent(v.id);
  if(v&&v.provider==="dm"&&!url&&v.id) url="https://www.dailymotion.com/video/"+encodeURIComponent(v.id);
  if(url&&(v.provider==="yt"||v.provider==="dm")){window.open(url,"_blank","noopener");return;}
  playVidObj(v);
}
function playVidObj(v){
  const m=$("#vpm"),box=$("#vpm-box");if(!m||!box)return;
  $("#vpm-title").textContent=v.title||"Video Player";
  $("#vpm-ch").textContent=v.channel?`Channel: ${v.channel}`:"";
  $("#vpm-link").href=v.url||"#";
  if(v.provider==="yt"){
    box.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?autoplay=1" allowfullscreen allow="autoplay; encrypted-media"></iframe>`;
  }else if(v.provider==="dm"){
    box.innerHTML=`<iframe src="https://www.dailymotion.com/embed/video/${encodeURIComponent(v.id)}?autoplay=1" allowfullscreen allow="autoplay"></iframe>`;
  }else if(v.provider==="mp4"){
    box.innerHTML=`<video src="${esc(v.streamUrl||v.url)}" controls autoplay playsinline></video>`;
  }else{
    box.innerHTML=`<div style="display:grid;place-items:center;height:100%;color:#fff;padding:20px;text-align:center"><div><p>External video preview</p><a class="btn pri" target="_blank" rel="noopener" href="${esc(v.url)}">Watch Video ↗</a></div></div>`;
  }
  m.style.display="grid";
}
function closeVidModal(){const m=$("#vpm");if(!m)return;m.style.display="none";$("#vpm-box").innerHTML="";}

const TYPOS={"chat gpt":"chatgpt","chat-gpt":"chatgpt","chagpt":"chatgpt","catgpt":"chatgpt","you tube":"youtube","face book":"facebook","what s app":"whatsapp","tik tok":"tiktok","gemini ai":"gemini","re search":"research","srilanka":"sri lanka"};
function checkDidYouMean(q){
  const dym=$("#dym"),dymLink=$("#dym-link");if(!dym||!dymLink)return;
  const lq=q.trim().toLowerCase();
  let sug=TYPOS[lq];
  if(!sug&&lq.length>4&&lq.includes(" ")){const c=lq.replace(/\s+/g,"");if(TYPOS[c])sug=TYPOS[c];}
  if(sug&&sug.toLowerCase()!==lq){
    dymLink.innerHTML=`<em>${esc(sug)}</em>`;
    dymLink.onclick=e=>{e.preventDefault();$("#q").value=sug;$("#q2").value=sug;doSearch(sug);};
    const l=uiLang();
    $(".dym-label").textContent=l==="si"?"ඔබ අදහස් කළේ:":l==="ta"?"நீங்கள் குறிப்பிட்டது:":l==="ko"?"이것을 찾으셨나요:":"Did you mean:";
    dym.style.display="block";
  }else dym.style.display="none";
}

function videoRelevant(v,q){
  // Same gate as web results: brand/person/meaningful terms must match
  // title/channel — no movie junk for teacher queries.
  if(v.source==="youtube"&&v.channel&&v.channel!=="YouTube")return true; // official channel video (Sinhala titles may not match query text)
  const stop=new Set(["lk","sri","lanka","the","and","for"]);
  const terms=String(q||"").toLowerCase().split(/[^a-z0-9]+/).filter(t=>t.length>2&&!stop.has(t));
  if(!terms.length)return true;
  const hay=((v.title||"")+" "+(v.channel||"")+" "+(v.url||"")).toLowerCase();
  const squashed=hay.replace(/[^a-z0-9]/g,"");
  if(terms.some(t=>squashed.includes(t))) {
    const hits=terms.filter(t=>hay.includes(t)||squashed.includes(t)).length;
    return hits>=Math.max(1,Math.min(2,Math.ceil(terms.length/2)));
  }
  return false;
}
async function fetchLiveVideos(q){
  let items=[];
  // 1. YouTube Data API v3 (if user configured key)
  /* Client-side YouTube key is disabled: keys must not ship to the browser. The worker serves YouTube. */
  if(false){
    try{
      const yd=await gj(`https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(q)}&type=video&maxResults=12&safeSearch=${SEC.safeSearch?"strict":"none"}&key=${YOUTUBE_API_KEY.trim()}`);
      if(yd.items?.length){
        items=yd.items.map(i=>({
          provider:"yt",id:i.id?.videoId||i.id,title:i.snippet.title,
          url:`https://www.youtube.com/watch?v=${i.id?.videoId||i.id}`,
          snippet:i.snippet.description||i.snippet.title,
          channel:i.snippet.channelTitle,date:new Date(i.snippet.publishedAt).getTime(),
          duration:"HD",durationSec:240,
          thumb:i.snippet.thumbnails?.medium?.url||i.snippet.thumbnails?.high?.url||""
        }));
        return items;
      }
    }catch(e){}
  }
  // 2. Cloudflare Worker video endpoint (if configured)
  if(AI_WORKER_URL&&!AI_WORKER_URL.includes("PASTE_")){
    try{
      const wr=await gj(`${AI_WORKER_URL}?type=video&q=${encodeURIComponent(q)}`);
      if(wr.videos?.length)return wr.videos.filter(v=>videoRelevant(v,q)).map(v=>({...v,provider:"yt",duration:v.duration||"Video",durationSec:v.durationSec||0,date:v.date?new Date(v.date).getTime():Date.now()}));
    }catch(e){}
  }
  // 3. Free CORS-enabled live video search: Dailymotion API + Wikimedia Commons videos
  const [dmRes,wmRes]=await Promise.allSettled([
    gj(`https://api.dailymotion.com/videos?search=${encodeURIComponent(q)}&fields=id,title,thumbnail_480_url,duration,owner.screenname,created_time,url,description&limit=10`),
    gj(`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(q+" filetype:video")}&gsrlimit=6&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=400&format=json&origin=*`)
  ]);
  if(dmRes.status==="fulfilled"&&dmRes.value?.list?.length){
    items.push(...dmRes.value.list.map(v=>({
      provider:"dm",id:v.id,title:v.title,url:v.url||`https://www.dailymotion.com/video/${v.id}`,
      snippet:(v.description||v.title).replace(/<[^>]+>/g,""),
      channel:v["owner.screenname"]||"Dailymotion",
      date:(v.created_time||Math.floor(Date.now()/1000))*1000,
      duration:fmtDur(v.duration),durationSec:v.duration||0,
      thumb:v.thumbnail_480_url||""
    })));
  }
  if(wmRes.status==="fulfilled"&&wmRes.value?.query?.pages){
    const pages=Object.values(wmRes.value.query.pages);
    pages.forEach(p=>{
      const info=p.imageinfo?.[0];
      if(info&&/video/i.test(info.mime||"")){
        items.push({
          provider:"mp4",id:p.title,title:p.title.replace(/^File:|\.[^.]+$/g,""),
          url:info.descriptionurl||info.url,streamUrl:info.url,
          snippet:"Wikimedia Commons open educational video media",
          channel:"Wikimedia Commons",date:Date.now()-864e5,
          duration:"Video",durationSec:180,
          thumb:info.thumburl||""
        });
      }
    });
  }
  return items.filter(v=>videoRelevant(v,q));
}

let NAV=[{view:"home",q:"",tab:"all"}],NAV_I=0;
function syncNavBtns(){
  const canB=NAV_I>0,canF=NAV_I<NAV.length-1;
  ["#navBack","#navBack2"].forEach(s=>{const b=$(s);if(b)b.disabled=!canB;});
  ["#navFwd","#navFwd2"].forEach(s=>{const b=$(s);if(b)b.disabled=!canF;});
}
function navPush(state){
  const cur=NAV[NAV_I];
  if(cur&&cur.view===state.view&&cur.q===state.q&&cur.tab===state.tab)return;
  NAV=NAV.slice(0,NAV_I+1);NAV.push(state);NAV_I=NAV.length-1;
  try{history.pushState({navIdx:NAV_I},"",state.view==="res"?`?q=${encodeURIComponent(state.q)}&tab=${encodeURIComponent(state.tab)}`:location.pathname);}catch(e){}
  syncNavBtns();
}
function navApply(idx){
  if(idx<0||idx>=NAV.length)return;
  NAV_I=idx;const st=NAV[NAV_I];
  if(st.view==="home"){
    $("#res").style.display="none";$("#home").style.display="flex";$("#feed").style.display="none";$("#q").value="";syncClearBtns();
  }else{
    Q=st.q;TAB=st.tab||"all";$("#q2").value=Q;syncClearBtns();$("#home").style.display="none";$("#feed").style.display="none";$("#res").style.display="block";scrollTo(0,0);drawTabs();render();
  }
  syncNavBtns();
}
function navBack(){if(NAV_I>0)navApply(NAV_I-1);else if(history.length>1)history.back();}
function navFwd(){if(NAV_I<NAV.length-1)navApply(NAV_I+1);else history.forward();}
function navRel(){if($("#res").style.display==="block"&&Q)render();else{loadWx();loadFx();loadNews();}}
["#navBack","#navBack2"].forEach(s=>$(s)?.addEventListener("click",navBack));
["#navFwd","#navFwd2"].forEach(s=>$(s)?.addEventListener("click",navFwd));
$("#navRel")?.addEventListener("click",navRel);
addEventListener("popstate",e=>{if(e.state&&typeof e.state.navIdx==="number")navApply(e.state.navIdx);});

/* ===== Setup status pill: shows which services are connected ===== */
(()=>{const el=document.getElementById("svc");if(!el)return;
  const w=typeof AI_WORKER_URL==="string"&&AI_WORKER_URL.trim().length>0&&!AI_WORKER_URL.includes("PASTE_");
  el.textContent=`Web/AI ${w?"✅":"⚪"}`;
  el.title=w?"Web/AI connected":"Setup guide: SETUP.md (edit the CONFIG section in index.html)";
  el.onclick=()=>alert(`Web + AI Worker: ${w?"connected":"not set (add AI_WORKER_URL)"}\n\nSee SETUP.md for steps.`);
})();
/* ===== Local features: recent searches, bookmarks, history, new tab, install banner ===== */
const RS={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}if(typeof scheduleSync==="function")scheduleSync(k)}};
const APP_VERSION="RESearch v64";
const PD={fs:"m",newtab:true,hist:true,motion:true,cnt:10,region:"all",safe:"moderate",info:true,shield:true,compact:false};
function PF(){
  const raw=Object.assign({},PD,RS.get("rs_prefs",{}));
  const allowed={fs:["s","m","l"],region:["all","lk","in","us","gb","ae"],safe:["moderate","strict","off"],cnt:[5,10,20]};
  for(const k in allowed){ if(!allowed[k].includes(raw[k])) raw[k]=PD[k]; }
  ["newtab","hist","motion","info","shield","compact"].forEach(k=>{raw[k]=!!raw[k];});
  return raw;
}
function setPref(k,v){const p=RS.get("rs_prefs",{});p[k]=v;RS.set("rs_prefs",p);applyPrefs()}
function applyPrefs(){const p=PF(),h=document.documentElement;h.style.fontSize={s:"15px",m:"",l:"18px"}[p.fs]||"";h.classList.toggle("no-motion",!p.motion);document.body.classList.toggle("no-info",!p.info);document.body.classList.toggle("compact",!!p.compact)}
function saveRecent(q){if(!PF().hist)return;let a=RS.get("rs_recent",[]).filter(x=>x.q!==q);a.unshift({q,t:Date.now()});RS.set("rs_recent",a.slice(0,30));renderRecent();}
function renderRecent(){const box=document.getElementById("recent");if(!box)return;const a=RS.get("rs_recent",[]).slice(0,8);
  box.innerHTML=a.length?`<div class="rec-h">${esc(tx("recent"))}</div><div class="rec-chips">${a.map(x=>`<button class="rec-chip" data-q="${esc(x.q)}">${esc(x.q)}</button>`).join("")}</div>`:"";}
function isBm(u){return RS.get("rs_bm",[]).some(x=>x.u===u)}
function toggleBm(u,t){let a=RS.get("rs_bm",[]);const i=a.findIndex(x=>x.u===u);if(i>=0)a.splice(i,1);else a.unshift({u,t,ts:Date.now()});RS.set("rs_bm",a.slice(0,200));
  document.querySelectorAll(".rc-bm").forEach(b=>{if(b.dataset.u===u)b.textContent=i>=0?"☆":"★"});}
function openSaved(){const a=RS.get("rs_bm",[]);
  openM("⭐ Saved",a.length?a.map(x=>`<div class="rc"><a class="rc-t" target="_blank" rel="noopener" href="${esc(x.u)}">${esc(x.t||x.u)}</a><div class="mu">${esc(x.u)}</div></div>`).join(""):`<p class="mu">Nothing saved yet. Tap ☆ on any web result.</p>`);}
function openHistory(){const a=RS.get("rs_recent",[]);
  openM("🕘 History",a.length?a.map(x=>`<div class="hist-row"><button class="lnk" data-q="${esc(x.q)}">${esc(x.q)}</button><span class="mu">${new Date(x.t).toLocaleString()}</span></div>`).join("")+`<div class="set-row" style="margin-top:12px"><button class="btn" data-act="clear-30">Delete last 30 minutes</button><button class="btn" data-act="clear-history">Clear all</button></div>`:`<p class="mu">No history yet.</p>`);}
document.addEventListener("click",e=>{
  const bm=e.target.closest(".rc-bm");if(bm){e.preventDefault();toggleBm(bm.dataset.u,bm.dataset.t);return;}
  const act=e.target.closest("[data-act]");if(act){const k=act.dataset.act;
    if(k==="refresh-search"){if(typeof Q==="string"&&Q)doSearch(Q);return;}
    if(k==="settings")return openSettings();
    if(k==="saved")return openSaved();
    if(k==="history")return openHistory();
    if(k==="clear-history"){RS.set("rs_recent",[]);renderRecent();closeM();return;}
    if(k==="clear-30"){const cut=Date.now()-30*60*1000;RS.set("rs_recent",RS.get("rs_recent",[]).filter(x=>x.t<cut));renderRecent();openHistory();return;}
    if(k==="newtab"){const qq=(typeof Q==="string"&&Q)?Q:"";window.open(location.origin+location.pathname+(qq?"?q="+encodeURIComponent(qq):""),"_blank","noopener");return;}}
  if(e.target.closest("#recClr")){RS.set("rs_recent",[]);renderRecent();return;}
  const dq=e.target.closest("[data-q]");
  if(dq&&!dq.matches("a[data-q]")&&(dq.closest("#recent")||dq.closest("#mbd"))){e.preventDefault();closeM();const v=dq.dataset.q;$("#q").value=v;$("#q2").value=v;doSearch(v);}
});
renderRecent();applyPrefs();
window.addEventListener("beforeinstallprompt",e=>{
  window.__pwaEvt=e;
  if(RS.get("rs_pwa_no",false)||document.getElementById("pwab"))return;
  const b=document.createElement("div");b.id="pwab";b.className="pwab";
  b.innerHTML=`<span>📲 RESearch app එක install කරන්න</span><button class="btn pri" id="pwaY">Install</button><button class="lnk" id="pwaN" aria-label="Dismiss">✕</button>`;
  document.body.appendChild(b);
  b.querySelector("#pwaY").onclick=async()=>{const ev=window.__pwaEvt;if(ev){ev.prompt();await ev.userChoice.catch(()=>{})}b.remove();};
  b.querySelector("#pwaN").onclick=()=>{RS.set("rs_pwa_no",true);b.remove();};
});
/* ===== Settings panel (gear icon): language, theme, shield, AI, app, data ===== */
let SET_PANE="search";
function openSettings(){
  if(typeof populateThemes==="function")populateThemes();
  const P=PF();
  const cur=$("#th").value;
  const swatches=[...$("#th").options].map(o=>`<button class="th-sw${o.value===cur?" on":""}" data-th="${esc(o.value)}" type="button">${esc(o.textContent.trim())}</button>`).join("");
  const nav=[["search","🔎 "+tx("set_search")],["appearance","🎨 "+tx("set_appearance")],["account","👤 "+tx("set_account")],["privacy","🔒 "+tx("set_privacy")],["setup","🔧 "+tx("set_setup")],["advanced","⚡ "+tx("set_advanced")]];
  const pane=(id,html)=>`<div class="set-pane" data-pane="${id}"${SET_PANE===id?"":" hidden"}>${html}</div>`;
  openM("⚙️ Settings",`
   <div class="set-wrap">
     <nav class="set-nav">${nav.map(([k,l])=>`<button type="button" class="set-tab${SET_PANE===k?" on":""}" data-pane-btn="${k}">${l}</button>`).join("")}</nav>
     <div class="set-body">
       ${pane("search",`
         <div class="set-sec"><div class="set-h" data-i18n="set_quick">Quick sites</div><div class="set-row"><span>Main page shortcuts add, edit or remove</span><button class="btn" id="sQs">✏️ Manage</button></div></div>
         <div class="set-sec"><div class="set-h" data-i18n="set_results">Results per page</div><select class="ctl" id="pCnt"><option value="5">5</option><option value="10">10</option><option value="20">20</option></select></div>
         <div class="set-sec"><div class="set-h" data-i18n="set_region">Region</div><select class="ctl" id="pRg"><option value="all">All regions</option><option value="lk">Sri Lanka</option><option value="in">India</option><option value="us">United States</option><option value="gb">United Kingdom</option><option value="ae">UAE</option></select></div>
         <div class="set-sec"><div class="set-h">SafeSearch</div><select class="ctl" id="pSf"><option value="moderate">Moderate</option><option value="strict">Strict</option><option value="off">Off</option></select></div>
         <div class="set-sec"><div class="set-row"><span data-i18n="l_newtab">Open results in new tab</span><input type="checkbox" id="pNew"></div></div>
         <div class="set-sec"><div class="set-h">AI Overview</div><div class="set-row"><span>${AIon?"On":"Off"}</span><button class="btn" id="sAi">${AIon?"Turn off":"Turn on"}</button></div></div>`)}
       ${pane("appearance",`
         <div class="set-sec"><div class="set-h" data-i18n="set_lang">Language</div><select class="ctl" id="sLang" style="width:100%">${$("#ul").innerHTML}</select></div>
         <div class="set-sec"><div class="set-h" data-i18n="set_theme">Theme</div><div class="th-grid" id="thGrid">${swatches}</div>
           <button class="btn" id="sStudio" style="margin-top:10px">Open Theme Studio</button></div>
         <div class="set-sec"><div class="set-row"><span data-i18n="l_weather">Show weather &amp; currency on top bar</span><input type="checkbox" id="pInfo"></div></div>
   <div class="set-sec"><div class="set-h" data-i18n="set_font">Font size</div><select class="ctl" id="pFs"><option value="s">Small</option><option value="m">Medium</option><option value="l">Large</option></select></div>
         <div class="set-sec"><div class="set-row"><span data-i18n="l_anim">Animations</span><input type="checkbox" id="pMo"></div></div>`)}
       ${pane("account",`${typeof accountSection==="function"?accountSection():""}`)}
       ${pane("privacy",`
         <div class="set-sec"><div class="set-h">Safe Shield 🛡️</div><div class="set-row"><span data-i18n="l_shieldshow">Show safety badges on results</span><input type="checkbox" id="pShield"></div><div class="set-row" style="margin-top:8px"><span data-i18n="l_shieldopen">Open the Safe Shield panel</span><button class="btn" id="sShB">Open</button></div></div>
         <div class="set-sec"><div class="set-row"><span data-i18n="l_hist">Save search history</span><input type="checkbox" id="pHist"></div></div>
         <div class="set-sec"><div class="set-h">Saved &amp; history</div><div class="set-row"><button class="btn" data-act="saved">⭐ Saved</button><button class="btn" data-act="history">🕘 History</button></div></div>
         <div class="set-sec"><div class="set-row"><span data-i18n="l_privacy">Privacy policy &amp; terms</span><a class="btn" href="privacy.html" target="_blank" rel="noopener">Privacy</a><a class="btn" href="terms.html" target="_blank" rel="noopener">Terms</a></div></div>
         <div class="set-sec"><div class="set-h">Blocked sites 🚫</div><textarea id="blkTxt" rows="3" style="width:100%;border-radius:10px;border:1px solid var(--bd);background:var(--bg);color:var(--fg);padding:8px" placeholder="එක domain එකක් පේළියකට (උදා: example.com)">${esc((RS.get("rs_block",[])||[]).join("\n"))}</textarea><div class="set-row" style="margin-top:8px"><span class="mu">Results refresh වෙද්දී තියෙන block list එක භාවිත වෙනවා</span><button class="btn" id="blkSave">Save</button></div></div>
         <div class="set-sec"><div class="set-h" data-i18n="set_backup">Backup</div><div class="set-row"><button class="btn" id="sExp" data-i18n="l_export">⬇️ Export</button><label class="btn sbtn-file"><span data-i18n="l_import">⬆️ Import</span><input type="file" id="sImp" accept="application/json" hidden></label><button class="btn" id="sRst" data-i18n="l_resetsearch">↺ Reset search settings</button></div></div>
         <div class="set-sec"><div class="set-h">Clear data</div><div class="set-row"><button class="btn" id="sClrRec" data-i18n="l_clrrec">Clear recent searches</button><button class="btn" id="sClrBm" data-i18n="l_clrbm">Clear saved</button></div></div>
         <div class="set-sec"><div class="set-h">App</div><button class="btn" id="sInst" data-i18n="l_install">Install / Create App</button></div>`)}
       ${pane("advanced",`
         <div class="set-sec"><div class="set-h" data-i18n="set_layout">Layout</div>
           <div class="set-row"><span data-i18n="l_compact">Compact results (less spacing)</span><input type="checkbox" id="pCompact"></div></div>
         <div class="set-sec"><div class="set-h" data-i18n="set_diag">Diagnostics</div>
           <div class="diag" id="diagBox"></div>
           <button class="btn" id="diagCopy" style="margin-top:8px">📋 Copy diagnostics</button></div>
         <div class="set-sec"><div class="set-h" data-i18n="set_maint">Maintenance</div>
           <div class="set-row"><button class="btn" id="maintClear">🧹 Clear app cache &amp; reload</button></div></div>
         <div class="set-sec"><div class="set-h">Keyboard shortcuts</div>
           <div class="mu" style="line-height:1.8">
             <div><b>/</b> Search box එකට focus කරන්න</div>
             <div><b>Enter</b> Search කරන්න</div>
             <div><b>✕</b> Search box එකේ අකුරු මකන්න</div></div></div>
         <div class="set-sec danger"><div class="set-h">⚠️ Reset</div>
           <p class="mu">RESearch හි සියලු local දත්ත (settings, theme, bookmarks, history, blocklist) මකයි. Undo කළ නොහැක. Export කර ඇති බැකප් එක තියාගන්න.</p>
           <button class="btn" id="resetAll">Reset everything</button></div>`)}
       ${pane("setup",`
         <div class="set-sec">
         <div class="set-row"><span>Web &amp; AI Worker</span><span>${(typeof AI_WORKER_URL==="string"&&AI_WORKER_URL.trim()&&!AI_WORKER_URL.includes("PASTE_"))?"✅ Connected":"⚪ Not set"}</span></div></div>`)}
     </div>
   </div>`,
  ()=>{
    applyStatic();
    if(typeof attachAccount==="function")attachAccount();
    document.querySelectorAll("[data-pane-btn]").forEach(b=>b.onclick=()=>{SET_PANE=b.dataset.paneBtn;openSettings()});
    document.querySelectorAll("[data-th]").forEach(b=>b.onclick=()=>{
      $("#th").value=b.dataset.th;$("#th").dispatchEvent(new Event("change"));
      document.querySelectorAll(".th-sw").forEach(x=>x.classList.toggle("on",x.dataset.th===b.dataset.th));
    });
    $("#sLang").value=$("#ul").value;
    $("#sLang").onchange=e=>{$("#ul").value=e.target.value;$("#ul").dispatchEvent(new Event("change"))};
    $("#sStudio").onclick=()=>{closeM();$("#thBtn").click()};
    $("#sShB")&&($("#sShB").onclick=()=>{closeM();$("#shB").click()});
    $("#sAi")&&($("#sAi").onclick=()=>{$("#aiT")?.click();openSettings()});
    $("#sInst")&&($("#sInst").onclick=()=>{closeM();$("#inst").click()});
    $("#pCnt").value=String(P.cnt);$("#pCnt").onchange=e=>setPref("cnt",+e.target.value);
    $("#pShield").checked=!!P.shield;$("#pShield").onchange=e=>setPref("shield",e.target.checked);
    $("#pRg").value=P.region;$("#pRg").onchange=e=>setPref("region",e.target.value);
    $("#pSf").value=P.safe;$("#pSf").onchange=e=>setPref("safe",e.target.value);
    $("#pNew").checked=!!P.newtab;$("#pNew").onchange=e=>setPref("newtab",e.target.checked);
    $("#pHist").checked=!!P.hist;$("#pHist").onchange=e=>setPref("hist",e.target.checked);
    $("#pFs").value=P.fs;$("#pFs").onchange=e=>setPref("fs",e.target.value);
    $("#pInfo").checked=!!P.info;$("#pInfo").onchange=e=>setPref("info",e.target.checked);
    $("#pMo").checked=!!P.motion;$("#pMo").onchange=e=>setPref("motion",e.target.checked);
    renderDiag();
    $("#pCompact").checked=!!P.compact;$("#pCompact").onchange=e=>setPref("compact",e.target.checked);
    $("#diagCopy").onclick=async()=>{const t=JSON.stringify(diagInfo(),null,2);try{await navigator.clipboard.writeText(t);$("#diagCopy").textContent="Copied ✓";}catch(e){alert(t);}};
    $("#maintClear").onclick=()=>{if(confirm("App cache මකලා page එක reload කරන්නද?"))clearAppCache();};
    $("#resetAll").onclick=resetEverything;
    $("#sQs").onclick=()=>{closeM();editSC()};
    $("#blkSave").onclick=()=>{const list=$("#blkTxt").value.split(/\s+/).map(s=>s.trim().toLowerCase().replace(/^https?:\/\//,"").replace(/\/.*$/,"")).filter(Boolean).slice(0,200);RS.set("rs_block",[...new Set(list)]);$("#blkSave").textContent="Saved ✓";};
    $("#sExp").onclick=exportSettings;
    $("#sImp").onchange=e=>{if(e.target.files[0])importSettings(e.target.files[0]);e.target.value="";};
    $("#sRst").onclick=resetSettings;
    $("#sClrRec").onclick=()=>{RS.set("rs_recent",[]);renderRecent();$("#sClrRec").textContent="Cleared ✓"};
    $("#sClrBm").onclick=()=>{RS.set("rs_bm",[]);document.querySelectorAll(".rc-bm").forEach(b=>b.textContent="☆");$("#sClrBm").textContent="Cleared ✓"};
  });
}

document.getElementById("moreSites")?.addEventListener("click",()=>{const n=document.querySelector(".qlinks");if(!n)return;const open=n.classList.toggle("open");document.getElementById("moreSites").textContent=open?"Less sites ▴":"More sites ▾"});
/* Backup: export, import and reset settings */
function exportSettings(){
  const data={v:1,prefs:RS.get("rs_prefs",{}),bookmarks:RS.get("rs_bm",[]),recent:RS.get("rs_recent",[])};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download="research-settings.json";a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function importSettings(file){
  const r=new FileReader();
  r.onload=()=>{
    try{
      const d=JSON.parse(r.result);
      if(d.v!==1) throw new Error("version");
      RS.set("rs_prefs",(d.prefs&&typeof d.prefs==="object")?d.prefs:{});
      if(Array.isArray(d.bookmarks)) RS.set("rs_bm",d.bookmarks.slice(0,200));
      if(Array.isArray(d.recent)) RS.set("rs_recent",d.recent.slice(0,30));
      applyPrefs();renderRecent();
      alert("Settings import වුණා ✓");openSettings();
    }catch(e){alert("File එක වලංගු නැහැ. RESearch හි export කළ JSON file එකක් තෝරන්න.");}
  };
  r.readAsText(file);
}
function resetSettings(){
  if(!confirm("Search settings සියල්ල default වලට නැවත සකසන්නද? (Theme, bookmarks, history වෙනස් වෙන්නේ නැහැ)")) return;
  RS.set("rs_prefs",{});applyPrefs();openSettings();
}
/* Google-style predictions on the results-page box too: recent searches,
   then live predictions; empty box shows trending in Sri Lanka. Home box
   keeps its own #ac dropdown, so this box serves q2 only (no doubles). */
(function(){
  const box=document.createElement("div");box.id="sugBox";box.className="sug-box";box.hidden=true;
  function items(term){const t=(term||"").trim();return acHistRank(t,RS.get("rs_recent",[]).map(x=>x.q)).slice(0,5).map(q=>({q}));}
  let sugSeq=0,trendCache=null;
  function paintSug(recent,preds,term,isTrend){
    const ranked=isTrend?preds:acPersonalRank(term||"",preds,RS.get("rs_recent",[]).map(x=>x.q));const rows=[...recent.map(x=>({q:x.q,ic:"🕘"})),...ranked.filter(w=>!recent.some(r=>r.q.toLowerCase()===w.toLowerCase())).map(w=>({q:w,ic:isTrend?"📈":"🔍"}))].slice(0,10);
    if(!rows.length){box.hidden=true;return;}
    const head=isTrend?`<div class="sug-row" style="cursor:default;opacity:.7;font-size:13px"><span class="sug-ic">📈</span><span class="sug-t">Trending in Sri Lanka</span></div>`:"";
    box.innerHTML=head+rows.map(r=>`<div class="sug-row" data-sq="${esc(r.q)}"><span class="sug-ic">${r.ic}</span><span class="sug-t">${typeof acHL==="function"?acHL(r.q,term||""):esc(r.q)}</span></div>`).join("");
    box.hidden=false;
  }
  function render(term){
    const t=(term||"").trim();
    const recent=items(t);
    if(!t&&trendCache){paintSug(recent,trendCache,"",true);return;}
    paintSug(recent,[],t,false);
    const seq=++sugSeq;
    clearTimeout(render._t);
    render._t=setTimeout(async()=>{
      const wb=(typeof AI_WORKER_URL==="string"&&AI_WORKER_URL.trim()&&!AI_WORKER_URL.includes("PASTE_"))?AI_WORKER_URL.replace(/\/$/,""):"";
      try{
        if(!wb)throw 0;
        const d=await gj(`${wb}?type=suggest&q=${encodeURIComponent(t)}`);
        if(seq!==sugSeq)return; // newer keystroke already asked
        const sug=((d&&d.suggestions)||[]).filter(x=>!sugBlocked(x));
        if(!t)trendCache=sug;
        if(sug.length){paintSug(recent,sug,t,!t);return;}
        throw 0;
      }catch(e){
        if(seq!==sugSeq||t.length<2)return;
        try{
          const lg=typeof detect==="function"?detect(t):"en";
          const r=await fetch(`https://${lg}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(t)}&limit=6&namespace=0&format=json&origin=*`);
          const d=await r.json();
          if(seq!==sugSeq)return;
          paintSug(recent,((d&&d[1])||[]).filter(x=>!sugBlocked(x)),t,false);
        }catch(e2){}
      }
    },180);
  }
  function place(inp){const r=inp.getBoundingClientRect();box.style.left=r.left+"px";box.style.top=(r.bottom+6)+"px";box.style.width=r.width+"px";}
  ["q2"].forEach(id=>{const inp=document.getElementById(id);if(!inp)return;
    inp.addEventListener("focus",()=>{place(inp);render(inp.value);});
    inp.addEventListener("input",()=>{place(inp);render(inp.value);});
    inp.addEventListener("blur",()=>setTimeout(()=>{box.hidden=true;},150));
    inp.addEventListener("keydown",e=>{if(e.key==="Escape")box.hidden=true;});
  });
  box.addEventListener("mousedown",e=>{const r=e.target.closest("[data-sq]");if(!r)return;e.preventDefault();
    const v=r.dataset.sq;$("#q").value=v;const q2=document.getElementById("q2");if(q2)q2.value=v;box.hidden=true;doSearch(v);});
  document.body.appendChild(box);
})();
/* Clear (×) button: the built-in #qClr/#q2Clr only. An injected second
   .x-clr button here made ✕✕ appear side by side (run 6 browser verify). */
/* ---- Google-style mixed results: Brave images / news, video strip ---- */
function workerOn(){return typeof AI_WORKER_URL==="string"&&AI_WORKER_URL.trim()&&!AI_WORKER_URL.includes("PASTE_");}
async function renderBraveImages(q){
  if(!workerOn())return false;
  const d=await gj(`${AI_WORKER_URL}?type=images&q=${encodeURIComponent(q)}&safe=${encodeURIComponent(PF().safe)}`).catch(()=>null);
  const rs=(d&&d.results)||[];
  if(!rs.length)return false;
  if(TAB!=="img"||Q!==q)return true;
  window.__imgRs=rs;
  paintImgs("all");
  return true;
}
async function renderBraveNews(q){
  if(!workerOn())return false;
  const d=await gj(`${AI_WORKER_URL}?type=news&q=${encodeURIComponent(q)}&safe=${encodeURIComponent(PF().safe)}`).catch(()=>null);
  const rs=(d&&d.results)||[];
  if(!rs.length)return false;
  if(TAB!=="news"||Q!==q)return true;
  $("#rb").innerHTML=rs.map(x=>{const t=Date.parse(x.date||x.age||"");const meta=[x.source||hostOf(x.url),t?relTime(t,uiLang()):""].filter(Boolean).join(" · ");
    return rcard(x.title||x.url,x.url,(meta?`<span class="mu">${esc(meta)}</span><br>`:"")+esc(x.snippet||"")+(x.thumb?`<br><img loading="lazy" decoding="async" alt="" src="${esc(x.thumb)}" style="max-width:260px;border-radius:10px;margin-top:6px">`:""),null,{...x,date:t?new Date(t).toISOString():""})}).join("");
  return true;
}
/* Mobile bottom navigation */
(function(){
  const go=(k)=>{
    if(k==="home"){/*RS_SERP17 home-from-serp: bottom Home must return to main screen, not only scroll*/try{closeM&&closeM()}catch(e){} if(typeof goHome==="function")goHome(); else{const r=document.getElementById("res"),h=document.getElementById("home");if(r)r.style.display="none";if(h)h.style.display="flex";} window.scrollTo({top:0,behavior:"smooth"});return;}
    if(k==="search"){window.scrollTo({top:0,behavior:"smooth"});const q=document.getElementById("q");q&&q.focus();return;}
    if(k==="bank"||k==="discover"){if(typeof openBank==="function")openBank();return;}
    if(k==="saved"){openTravel();return;}
    if(k==="settings"){openSettings();return;}
  };
  document.addEventListener("click",e=>{const b=e.target.closest("[data-bnav]");if(!b)return;e.preventDefault();go(b.dataset.bnav);
    document.querySelectorAll("[data-bnav]").forEach(x=>x.classList.toggle("on",x===b));});
})();
/* Phone layout: Login sits at the right end of the top row (gear is hidden on phones) */
(function(){
  if(!window.matchMedia||!window.matchMedia("(max-width:720px)").matches)return;
  const a=document.getElementById("authB"),r=document.querySelector(".row");
  if(a&&r&&a.parentElement!==r){r.appendChild(a);}
  if(a)a.style.marginLeft="auto";
})();
/* Live data: refresh weather and currency when the phone returns to RESearch */
document.addEventListener("visibilitychange",()=>{if(!document.hidden){try{loadWx();loadFx();}catch(e){}}});
/* ---- Shorts feed (vertical cards) + TikTok links in Discover ---- */
(function(){
  const feed=document.getElementById("feed");if(!feed)return;
  const KEY="rs_tt";
  const box=document.createElement("section");box.className="shorts-wrap";box.setAttribute("aria-label","Shorts");
  box.innerHTML=`<div class="sh-head"><b data-i18n="shorts">🎬 Shorts</b>
    <form class="sh-form" id="shForm"><input id="shQ" type="search" data-i18n-ph="shorts_ph" aria-label="Search shorts"><button class="btn pri" type="submit" data-i18n="find">Find</button></form></div>
    <div class="sh-tt"><input id="ttUrl" type="url" data-i18n-ph="tt_ph" aria-label="TikTok link"><button class="btn" id="ttGo" type="button" data-i18n="add">Add</button></div>
    <div class="sh-row" id="shRow" tabindex="0"><div class="mu">Loading…</div></div>`;
  feed.prepend(box);
  const row=box.querySelector("#shRow");
  const ready=()=>AI_WORKER_URL&&!AI_WORKER_URL.includes("PASTE_");
  const card=(x,badge)=>`<a class="sh-card" href="${esc(x.url)}" target="_blank" rel="noopener">${x.thumb?`<img loading="lazy" decoding="async" alt="" src="${esc(x.thumb)}">`:""}<span class="sh-c">${esc(badge)}</span><span class="sh-t">${esc(x.title||"")}</span></a>`;
  const saved=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"[]")}catch(e){return[]}};
  function paint(list){
    const tt=saved().map((x,idx)=>`<div class="sh-wrapcard">${card(x,"TikTok")}<button class="sh-rm" type="button" data-idx="${idx}" aria-label="Remove TikTok link">✕</button></div>`).join("");
    const sh=list.slice(0,20).map(x=>card({url:x.url,thumb:x.thumb,title:x.title},x.channel?x.channel:"Short")).join("");
    row.innerHTML=(tt+sh)||`<div class="mu">${esc(tx("no_shorts"))}</div>`;
  }
  async function load(q){
    if(!ready()){row.innerHTML=`<div class="mu">${esc(tx("shorts_setup"))}</div>`;return;}
    row.innerHTML=`<div class="mu">Loading…</div>`;
    const d=await gj(`${AI_WORKER_URL}?type=shorts&q=${encodeURIComponent(q)}`).catch(()=>null);
    paint((d&&d.results)||[]);
  }
  box.querySelector("#shForm").addEventListener("submit",e=>{e.preventDefault();const q=box.querySelector("#shQ").value.trim()||"sri lanka";load(q);});
  box.querySelector("#ttGo").addEventListener("click",async()=>{
    const u=box.querySelector("#ttUrl").value.trim();if(!u)return;
    if(!ready()){alert("දැනට ලබාගත නොහැකියි.");return;}
    const d=await gj(`${AI_WORKER_URL}?type=tiktok&url=${encodeURIComponent(u)}`).catch(()=>null);
    if(!d||!d.item){alert("TikTok link එක වලංගු නැහැ (tiktok.com link එකක් දෙන්න).");return;}
    const list=[d.item,...saved().filter(x=>x.url!==d.item.url)].slice(0,20);
    try{localStorage.setItem(KEY,JSON.stringify(list))}catch(e){}
    box.querySelector("#ttUrl").value="";
    load(box.querySelector("#shQ").value.trim()||"sri lanka");
  });
  row.addEventListener("click",e=>{
    const b=e.target.closest(".sh-rm");if(!b)return;e.preventDefault();
    const list=saved();list.splice(+b.dataset.idx,1);
    try{localStorage.setItem(KEY,JSON.stringify(list))}catch(err){}
    load(box.querySelector("#shQ").value.trim()||"sri lanka");
  });
  paint([]);
  lazyStart(box,()=>load("sri lanka"));
})();
/* Safe Shield: Google Safe Browsing check through the worker (only if the key is set on the worker) */
function applySafety(){
  if(!workerOn()||!PF().shield)return;
  const els=[...document.querySelectorAll(".tb[data-u]")];
  if(!els.length)return;
  const urls=[...new Set(els.map(e=>e.dataset.u))].slice(0,10);
  gj(`${AI_WORKER_URL}?type=safety&urls=${encodeURIComponent(urls.join(","))}`).then(d=>{
    const bad=new Set((d&&d.flagged)||[]);
    els.forEach(e=>{if(bad.has(e.dataset.u)){e.className="tb tb-risk";e.textContent=SHIELD_LABEL.blocked;e.title="Google Safe Browsing: නිර්දේශිත නොවේ (malware/phishing වාර්තා)";const lk=e.closest(".rc")?.querySelector(".rc-t");if(lk)lk.dataset.lvl="blocked";}});
  }).catch(()=>{});
}
/* Safe Shield details (click a badge), risky-link warning, and the blocklist */
function shieldPanel(url){
  const r=analyzeUrl(url);
  let host="";try{host=new URL(url).hostname}catch(e){}
  const subj=encodeURIComponent("Report link: "+url);
  const body=encodeURIComponent("Please review this link:\n"+url+"\nReason shown by RESearch: "+r.reasons.join("; "));
  const risky=r.level==="risk"||r.level==="blocked";
  openM("🛡️ Safe Shield",`
    <div class="set-sec"><div class="set-h">${esc(SHIELD_LABEL[r.level]||SHIELD_LABEL.check)}</div>
      <div class="mu" style="word-break:break-all">${esc(url)}</div></div>
    <div class="set-sec"><div class="set-h">Why</div><ul class="sh-why">${r.reasons.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>
    <div class="set-sec"><div class="set-row">
      <button class="btn" data-act="sh-block" data-host="${esc(host)}">🚫 Block ${esc(host)}</button>
      <a class="btn" href="mailto:support@research.lk?subject=${subj}&body=${body}">⚠️ Report link</a>
      <a class="btn pri" target="_blank" rel="noopener" href="${esc(url)}">Open anyway</a>
    </div></div>
    ${risky?`<p class="mu">මේ link එක අවදානම් විය හැකියි. ඉදිරියට යන්නේ ඔයාගේ වගකීමෙන්.</p>`:""}`);
}
document.addEventListener("click",e=>{
  const tb=e.target.closest(".tb[data-u]");
  if(tb&&!e.target.closest(".rc-bm")){e.preventDefault();shieldPanel(tb.dataset.u);return;}
  const lk=e.target.closest("a.rc-t[data-lvl]");
  if(lk&&(lk.dataset.lvl==="risk"||lk.dataset.lvl==="blocked")){
    if(!confirm("මේ link එක Safe Shield එකෙන් අවදානම් ලෙස සලකුණු වී තියෙනවා. ඉදිරියට යන්නද?")){e.preventDefault();}
    return;
  }
  const bl=e.target.closest('[data-act="sh-block"]');
  if(bl){const h=bl.dataset.host;if(h){const list=RS.get("rs_block",[]);if(!list.includes(h))list.push(h);RS.set("rs_block",list.slice(0,200));alert(h+" block කළා. Results refresh කරන්න.");closeM();}return;}
});
/* Advanced settings helpers */
function diagInfo(){
  const rsKeys=Object.keys(localStorage).filter(k=>k.startsWith("rs_")||k==="th"||k==="ul"||k==="cthemes");
  const bytes=rsKeys.reduce((n,k)=>n+(localStorage.getItem(k)||"").length+k.length,0);
  let host="(not set)";try{if(workerOn())host=new URL(AI_WORKER_URL).host}catch(e){}
  return{
    app:APP_VERSION,
    time:new Date().toISOString(),
    online:navigator.onLine,
    worker:workerOn()?"connected ("+host+")":"not set",
    serviceWorker:("serviceWorker" in navigator)?"supported":"not supported",
    localDataKeys:rsKeys.length,
    localDataKB:(bytes/1024).toFixed(1)
  };
}
function renderDiag(){
  const box=document.getElementById("diagBox");if(!box)return;
  const d=diagInfo();
  box.innerHTML=Object.entries(d).map(([k,v])=>`<div class="set-row"><span>${esc(k)}</span><span class="mu">${esc(String(v))}</span></div>`).join("");
}
async function clearAppCache(){
  try{
    if("caches" in window){const names=await caches.keys();await Promise.all(names.map(n=>caches.delete(n)));}
    if("serviceWorker" in navigator){const regs=await navigator.serviceWorker.getRegistrations();await Promise.all(regs.map(r=>r.unregister()));}
  }catch(e){}
  location.reload();
}
function resetEverything(){
  if(!confirm("සියලු RESearch දත්ත මකන්නද? මේක undo කළ නොහැක."))return;
  if(!confirm("නිසැකවම? (දෙවන තහවුරු කිරීම)"))return;
  Object.keys(localStorage).forEach(k=>{if(k.startsWith("rs_")||k==="th"||k==="ul"||k==="cthemes")localStorage.removeItem(k);});
  location.reload();
}
/* Speed: start a loader only when its section is near the screen */
function lazyStart(el,fn){
  if(!el||!("IntersectionObserver" in window)){fn();return;}
  const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();fn();}},{rootMargin:"300px 0px"});
  io.observe(el);
}
/* ---- Results: time filter, pagination, count line, thumbs feedback ---- */
/* Operator filters for client-side blocks (Top stories / Wikipedia cards):
   the Worker filters web results, but these blocks fetch separately and
   leaked Wikipedia back into "-site:wikipedia.org" searches (live check
   2026-12-20). Same semantics as Worker parseOperators, small version. */
function rsOpFilter(items,q){
  const exSites=[...String(q).matchAll(/(?:^|\s)-site:([a-z0-9.-]+)/gi)].map(m=>m[1].toLowerCase());
  const site=(String(q).match(/(?:^|\s)site:([a-z0-9.-]+)/i)||[])[1]?.toLowerCase()||null;
  const inurl=[...String(q).matchAll(/\binurl:([a-z0-9._~-]+)/gi)].map(m=>m[1].toLowerCase());
  const excl=[...String(q).matchAll(/(?:^|\s)-([a-z0-9]+)(?![a-z0-9]*:)/gi)].map(m=>m[1].toLowerCase());
  if(!exSites.length&&!site&&!inurl.length&&!excl.length)return items;
  return (items||[]).filter(x=>{
    let host="",path="";try{const u=new URL(x.url);host=u.hostname.replace(/^www\./,"").toLowerCase();path=(u.pathname+u.search).toLowerCase();}catch(e){}
    const hm=d=>host===d||host.endsWith("."+d);
    if(site&&!hm(site))return false;
    if(exSites.some(hm))return false;
    if(inurl.some(w=>!path.includes(w)))return false;
    const hay=((x.title||"")+" "+(x.url||"")+" "+(x.snippet||"")).toLowerCase();
    if(excl.some(w=>hay.includes(w)))return false;
    return true;
  });
}
function rsWikiAllowed(q){
  const exSites=[...String(q).matchAll(/(?:^|\s)-site:([a-z0-9.-]+)/gi)].map(m=>m[1].toLowerCase());
  if(exSites.some(d=>"en.wikipedia.org"===d||"en.wikipedia.org".endsWith("."+d)))return false;
  const site=(String(q).match(/(?:^|\s)site:([a-z0-9.-]+)/i)||[])[1]?.toLowerCase();
  if(site&&!("en.wikipedia.org"===site||"en.wikipedia.org".endsWith("."+site)))return false;
  if(/\b(inurl|filetype|after|before):/i.test(q))return false;
  return true;
}
let FRESH="";let WEB_RS=[];let WEB_PAGE=1;let WEB_HAS_MORE=false;let WEB_SECS=0;
/* Speed/mobile (web.dev INP): rendering up to 80 result cards in one innerHTML
   is a long task on phones - taps/scroll freeze until it finishes. First 8 cards
   paint immediately; the rest append in chunks of 8, yielding via rsYield
   (scheduler.yield, setTimeout fallback for iPhone Safari) between chunks so
   input and paint get a turn. Token + stats-node guard: a new search (skeleton
   replaces the box) cancels stale chunks instead of appending old cards. */
function rsChunkCards(box,items,mapFn){
  const tok=(box._rsChunk=(box._rsChunk||0)+1);
  const anchor=box.querySelector(".stats");
  let i=0;
  (async()=>{
    while(i<items.length){
      if(box._rsChunk!==tok||!box.isConnected||(anchor&&!box.contains(anchor)))return;
      const part=items.slice(i,i+8);i+=part.length;
      box.insertAdjacentHTML("beforeend",part.map(mapFn).join(""));
      if(i<items.length)await window.rsYield();
    }
  })();
}
function renderWebPage(box){
  const total=WEB_RS.length;
  const stats=`<div class="stats">${esc(rsStatsText(total,WEB_HAS_MORE))}</div>`;
  const ent=window.WEB_ENTITY;
  if(!ent||!WEB_RS.length){box.innerHTML=stats+WEB_RS.slice(0,8).map(x=>rcard(x.title||x.url,x.url,esc(x.snippet||""),null,x)).join("");rsChunkCards(box,WEB_RS.slice(8),x=>rcard(x.title||x.url,x.url,esc(x.snippet||""),null,x));return;}
  /* Google-style entity SERP (Madusara's screenshot order):
     official site + sitelinks -> YouTube channel + videos -> Images row ->
     Summary (sourced bullets) -> Facebook/Instagram/social -> more results. */
  const used=new Set();
  const official=WEB_RS.find(x=>x.source==="official-site")||WEB_RS[0];
  if(official)used.add(official.url);
  const pages=WEB_RS.filter(x=>x.source==="official-page").slice(0,4);
  pages.forEach(x=>used.add(x.url));
  const vids=(ent.videos||[]).filter(v=>v.thumb);
  vids.forEach(v=>used.add(v.url));
  const social=(ent.social||[]);
  social.forEach(x=>used.add(x.url));
  if(ent.channel)used.add(ent.channel.url);
  const sm=window.WEB_SUMMARY;
  /*RS_SERP18 summary-dedupe: drop Summary bullets already shown as the official snippet / panel description; hide Summary if nothing new remains (rwphysics.com duplicated first snippet)*/
  const rsNorm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9\u0d80-\u0dff]+/g," ").trim();
  const rsSeen=[rsNorm(official&&official.snippet),rsNorm(ent.description)].filter(x=>x.length>25);
  const bullets=sm?String(sm.text||"").split(/(?<=[.!?])\s+/).filter(x=>x.length>30).filter(x=>{const n=rsNorm(x);return !rsSeen.some(s=>s.includes(n.slice(0,60))||n.includes(s.slice(0,60)));}).slice(0,4):[];
  const smShow=!!(sm&&(bullets.length||(sm.text&&!rsSeen.some(s=>s.includes(rsNorm(sm.text).slice(0,60))))));
  /* Knowledge panel (Google-style): brand, person + subject, description and
     official site/social links, all sourced from the official site. */
  const panel=ent.brand?`<div class="card rs-kpanel" style="padding:14px 16px;margin:10px 0">
    ${ent.image?`<img fetchpriority="high" decoding="async" alt="" src="${esc(ent.image)}" style="width:100%;max-height:180px;object-fit:cover;border-radius:12px;margin-bottom:10px">`:""}
    <div style="font-size:20px;font-weight:700">${esc(ent.brand)}</div>
    ${(ent.person||ent.subject)?`<div class="mu" style="font-size:13px;margin:2px 0 6px;text-transform:capitalize">${esc([ent.person,ent.subject].filter(Boolean).join(" · "))}</div>`:""}
    ${ent.description?`<p style="margin:6px 0;line-height:1.55">${esc(ent.description)}</p>`:""}
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;font-size:13px">
      <a href="${esc(ent.officialUrl||("https://"+ent.dom+"/"))}" target="_blank" rel="noopener">🌐 ${esc(ent.dom)}</a>
      ${ent.channel?`<a href="${esc(ent.channel.url)}" target="_blank" rel="noopener">▶️ YouTube</a>`:""}
      ${social.slice(0,4).map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title||x.url)}</a>`).join("")}
    </div>
    ${(ent.peopleAlsoSearchFor||[]).length?`<div style="margin-top:12px"><div class="mu" style="font-size:13px;font-weight:600;margin-bottom:6px">People also search for</div><div style="display:flex;flex-wrap:wrap;gap:8px">${ent.peopleAlsoSearchFor.slice(0,6).map(x=>`<button type="button" class="paa-q" data-sq="${esc(x)}" style="padding:7px 13px;min-height:38px;border-radius:999px;border:1px solid var(--bd);background:var(--card);color:var(--fg);font-size:13px;cursor:pointer">${esc(x)}</button>`).join("")}</div></div>`:""}
    </div>`:"";
  box.innerHTML=stats+panel
    +(official?rcard(official.title||official.url,official.url,esc(official.snippet||""),null,official):"")
    +pages.map(x=>rcard(x.title||x.url,x.url,esc(x.snippet||""),null,x)).join("")
    +((ent.channel||vids.length)?`<div class="rs-ent"><div class="img-h">▶️ YouTube${ent.channel?` · <a href="${esc(ent.channel.url)}" target="_blank" rel="noopener">${esc(ent.brand||"Channel")}</a>`:""}</div>`
      +(vids.length?`<div class="vid-row">${vids.map(v=>`<a class="vid-card" href="${esc(v.url)}" target="_blank" rel="noopener"><img loading="lazy" decoding="async" alt="" src="${esc(v.thumb)}"><span>${esc(v.title||"")}</span><span class="vid-meta">${esc(ent.brand||"YouTube")}${v.date?" · "+esc(rsResultDate(v.date)):""}</span></a>`).join("")}</div>`:"")+`</div>`:"")
    +((ent.images||[]).length?`<div class="rs-ent"><div class="img-h">🖼️ Images</div><div class="img-row">${ent.images.map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener"><img loading="lazy" decoding="async" alt="${esc(x.title||"")}" src="${esc(x.thumb)}" onerror="this.closest('a').style.display='none'"></a>`).join("")}</div></div>`:"")
    +(smShow?`<div class="rs-summary"><h3>✨ Summary</h3>${sm.image?`<img loading="lazy" decoding="async" alt="" src="${esc(sm.image)}">`:""}`
      +(bullets.length>1?`<ul style="margin:0;padding-left:20px">${bullets.map(b=>`<li style="margin:6px 0;line-height:1.55">${esc(b)}</li>`).join("")}</ul>`:`<p>${esc(sm.text||"")}</p>`)
      +`<div class="rs-src">Source: <a href="${esc(sm.url||"#")}">${esc(sm.source||sm.title||"")}</a></div></div>`:"")
    +social.map(x=>rcard(x.title||x.url,x.url,esc(x.snippet||""),null,x)).join("")
    +WEB_RS.filter(x=>!used.has(x.url)).slice(0,8).map(x=>rcard(x.title||x.url,x.url,esc(x.snippet||""),null,x)).join("");
  rsChunkCards(box,WEB_RS.filter(x=>!used.has(x.url)).slice(8),x=>rcard(x.title||x.url,x.url,esc(x.snippet||""),null,x));
}
document.addEventListener("click",e=>{
  const paa=e.target.closest(".paa-q");if(paa){e.preventDefault();const v=paa.dataset.sq;const q1=document.getElementById("q");if(q1)q1.value=v;doSearch(v);return;}
  const pg=e.target.closest("[data-pg]");
  if(pg&&pg.closest("#webBoxWrap, .web-results")){e.preventDefault();WEB_PAGE=+pg.dataset.pg;renderWebPage(pg.closest(".web-results")||pg.parentElement);return;}
  const fz=e.target.closest("[data-fresh]");
  if(fz){FRESH=fz.dataset.fresh;document.querySelectorAll("[data-fresh]").forEach(b=>b.classList.toggle("on",b===fz));if(typeof Q==="string"&&Q)doSearch(Q);return;}
  const fb=e.target.closest("[data-fb]");
  if(fb){const m=RS.get("rs_fb",{});m[fb.dataset.u]=fb.dataset.fb;RS.set("rs_fb",m);fb.closest(".rc-fb").querySelector(".fbmsg").textContent="ස්තුතියි! ✓";return;}
  const wl=e.target.closest("[data-welcome-ok]");
  if(wl){RS.set("rs_welcome_ok",true);document.getElementById("welcome")?.remove();return;}
});
/* time filter bar under the results toolbar */
(function(){
  const rt=document.querySelector("#res .rtools");if(!rt)return;
  const bar=document.createElement("div");bar.className="fresh";bar.setAttribute("role","group");bar.setAttribute("aria-label","Time filter");
  bar.innerHTML=[["","Any time"],["pd","Past day"],["pw","Past week"],["pm","Past month"],["py","Past year"]].map(([v,l])=>`<button type="button" class="pill-btn${v===""?" on":""}" data-fresh="${v}">${l}</button>`).join("");
  bar.style.cssText="display:inline-flex;flex-wrap:wrap;gap:6px;margin:0 0 0 auto";rt.appendChild(bar); /* rs-freshrow1: time filters New tab/Saved/History row eke dakunu paththe (Madusara 2026-12-21) */
})();
/* welcome card on the first visit */
(function(){
  if(RS.get("rs_welcome_ok",false))return;
  const home=document.getElementById("recent")||document.querySelector("main");if(!home)return;
  const c=document.createElement("div");c.id="welcome";c.className="welcome";
  c.innerHTML=`<b>${esc(tx("welcome_title"))}</b><p>${esc(tx("welcome_body"))}</p><button class="btn pri" data-welcome-ok="1" type="button">${esc(tx("welcome_ok"))}</button>`;
  home.parentElement.insertBefore(c,home);
})();
/* Accessibility: every icon-only button gets a readable name */
(function(){
  document.querySelectorAll("button:not([aria-label])").forEach(b=>{
    const t=(b.textContent||"").trim();
    if(t.length<=2&&b.title)b.setAttribute("aria-label",b.title);
  });
  document.querySelectorAll("img:not([alt])").forEach(i=>i.setAttribute("alt",""));
})();
/* Weather details (click the weather pill): current conditions, 7-day outlook, weather-based suggestions */
const WX_CODE=c=>c===0?"Clear":c<=3?"Partly cloudy":c<=48?"Fog":c<=67?"Rain / drizzle":c<=77?"Snow":c<=82?"Showers":"Thunderstorm";
function wxSuggest(cur){
  const t=cur.temperature_2m,c=cur.weather_code,out=[];
  if((c>=51&&c<=67)||(c>=80&&c<=99))out.push(["umbrella raincoat","☔ Umbrella / raincoat"]);
  if(t>=32)out.push(["electric fan","🌀 Fan / AC"]);
  if(t>=30||c===0)out.push(["sunscreen","🧴 Sunscreen"]);
  if(c===0&&t>=28)out.push(["sunglasses","🕶️ Sunglasses"]);
  if(t<=20)out.push(["warm jacket","🧥 Warm clothing"]);
  return out;
}
function affLink(q){
  const AFF=(window.RS_CONFIG||{}).affiliate||{};
  const base=AFF.darazBase||"https://www.daraz.lk/catalog/?q={q}";
  return base.replace("{q}",encodeURIComponent(q));
}
async function openWeather(){
  const _wc=(window.WX_CITIES||{})[localStorage.getItem("rs_wx_city")]||[6.93,79.85];const LAT=_wc[0],LON=_wc[1];
  if(!workerOn()){openM("☁️ Weather","<p class=\"mu\">Weather දැනට ලබාගත නොහැකියි. පසුව නැවත උත්සාහ කරන්න.</p>");return;}
  openM("☁️ Weather","<p class=\"mu\">Loading…</p>");
  const d=await gj(`${AI_WORKER_URL}?type=weather&lat=${LAT}&lon=${LON}`).catch(()=>null);
  const w=d&&d.weather;
  if(!w||!w.current){$("#mbd").innerHTML="<p class=\"mu\">දත්ත ලබා ගත නොහැක. පසුව උත්සාහ කරන්න.</p>";return;}
  const cur=w.current,daily=(w.daily&&w.daily.time)?w.daily.time.map((day,i)=>({day,max:w.daily.temperature_2m_max[i],min:w.daily.temperature_2m_min[i],rain:w.daily.precipitation_probability_max[i]})):[];
  const sug=wxSuggest(cur);
  $("#mbd").innerHTML=`
    <div class="set-sec"><div class="wx-now"><div class="wx-t">${Math.round(cur.temperature_2m)}°</div><div><b>Colombo</b><div class="mu">${esc(WX_CODE(cur.weather_code))} · wind ${Math.round(cur.wind_speed_10m||0)} km/h</div></div></div></div>
    <div class="set-sec"><div class="set-h">7-day outlook</div><div class="wx-days">${daily.map(x=>`<div class="wx-day"><span>${esc(x.day.slice(5))}</span><b>${Math.round(x.max)}°/${Math.round(x.min)}°</b><span class="mu">☔ ${x.rain??0}%</span></div>`).join("")}</div></div>
    ${sug.length?`<div class="set-sec"><div class="set-h">අද ගැලපෙන දේවල්</div>${sug.map(([q,l])=>`<a class="btn" style="display:block;margin-bottom:8px" target="_blank" rel="noopener" href="${esc(affLink(q))}">${esc(l)}</a>`).join("")}<p class="mu" style="font-size:12px">Affiliate links: මේවා මගින් ඔයාට ගාස්තුවක් නැතිව අපට කොමිෂන් ලැබිය හැකියි. (Affiliate disclosure)</p></div>`:""}`;
}
(function(){const el=document.getElementById("wx");if(!el)return;el.style.cursor="pointer";el.setAttribute("role","button");el.setAttribute("tabindex","0");el.addEventListener("click",openWeather);el.addEventListener("keydown",e=>{if(e.key==="Enter")openWeather();});})();
/* RS_ADS_SLOTS1: ads ONLY in Cricket + BANK tabs. No main-screen ads.
   Empty/invalid IDs = placeholder box, no Google script loads, no fake IDs.
   Web = AdSense (ca-pub-...). AdMob (ca-app-pub-...) works only in a native
   Android/iOS app, so its IDs are validated/stored in config, never loaded here. */
function rsAdsCfg(){const c=(typeof window!=="undefined"&&window.RS_CONFIG)||{};return c.ads||{};}
function rsAdSlot(name){
  const cfg=rsAdsCfg(),client=String(cfg.adsenseClient||"").trim();
  const slot=String(((cfg.adsenseSlots||{})[name])||"").trim();
  const admob=(cfg.admob||{});
  const admobOk=/^ca-app-pub-\d+~\d+$/.test(String(admob.androidAppId||""))||/^ca-app-pub-\d+~\d+$/.test(String(admob.iosAppId||""));
  if(/^ca-pub-\d+$/.test(client)&&/^\d+$/.test(slot)){
    return `<div data-rs-ad-slot="${name}" style="margin:10px 0;text-align:center"><ins class="adsbygoogle" style="display:block" data-ad-client="${client}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins></div>`;
  }
  return `<div data-rs-ad-slot="${name}" role="complementary" aria-label="Advertisement" style="margin:10px 0;border:1px dashed var(--line,#8886);border-radius:12px;padding:14px;text-align:center" class="mu"><div style="font-size:13px;font-weight:700">📣 Google AdSense / AdMob ad space</div><div style="font-size:11px">Ad ID eka dammama methana ad eka penawa${admobOk?" · AdMob app ID ready":""}</div></div>`;
}
function rsAdsMount(){
  try{
    const cfg=rsAdsCfg(),client=String(cfg.adsenseClient||"").trim();
    if(!/^ca-pub-\d+$/.test(client))return;
    if(!document.querySelector('script[data-rs-adsense]')){
      const sc=document.createElement("script");sc.async=true;sc.crossOrigin="anonymous";sc.dataset.rsAdsense="1";
      sc.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="+encodeURIComponent(client);
      document.head.appendChild(sc);
    }
    document.querySelectorAll("ins.adsbygoogle:not([data-rs-pushed])").forEach(el=>{el.dataset.rsPushed="1";try{(window.adsbygoogle=window.adsbygoogle||[]).push({});}catch(e){}});
  }catch(e){}
}
/* ---- Posts (Discover): composer + feed. Needs Google login, the subscription and a posts API to go live. ---- */
(function(){
  const feed=document.getElementById("feed");if(!feed)return;
  const cfg=window.RS_CONFIG||{};
  const MAX=(parseFloat(cfg.maxUploadMB)||50)*1024*1024;
  const PRICE=cfg.subscriptionLKR||800;
  const TYPES=["image/jpeg","image/png","image/webp","video/mp4","video/webm"];
  const connected=!!(cfg.postsApi&&String(cfg.postsApi).trim());
  const MOD=Object.assign({hideAfterReports:2,reviewFirstPosts:3,blockedWords:[]},cfg.moderation||{});
  const banned=(t)=>MOD.blockedWords.some(w=>w&&t.toLowerCase().includes(String(w).toLowerCase()));
  const box=document.createElement("section");box.className="posts-wrap";box.setAttribute("aria-label","Posts");
  box.innerHTML=`<div class="sh-head"><b data-i18n="posts">Posts</b><button class="btn pri" id="pNew" type="button" data-i18n="post_new">+ Post</button></div>
    <div class="post-status mu" id="pStatus"></div>
    <form class="post-composer" id="pForm" hidden>
      <textarea id="pText" maxlength="500" rows="3" data-i18n-ph="post_ph" aria-label="Post text"></textarea>
      <input id="pFile" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" data-i18n-aria="post_attach" aria-label="Attach">
      <div id="pPrev" class="post-prev"></div>
      <div class="post-msg mu" id="pMsg"></div>
      <div class="set-row"><span class="mu" data-i18n-price="post_price">${tx("post_price").replace("{p}",PRICE)}</span><button class="btn pri" type="submit" data-i18n="post_btn">Post</button></div>
    </form>
    <div id="pFeed" class="post-feed"></div>`;
  feed.prepend(box);
  const $s=(s)=>box.querySelector(s);
  function status(){
    if(!connected){$s("#pStatus").textContent=tx("post_not_conn");}
    else if(!(typeof me!=="undefined"&&me)){$s("#pStatus").textContent=tx("post_login");}
    else $s("#pStatus").textContent="";
  }
  $s("#pNew").onclick=()=>{
    if(!connected){alert("Posts සේවාව තවම සකස් කර නැහැ.");return;}
    $s("#pForm").hidden=!$s("#pForm").hidden;
  };
  $s("#pFile").onchange=e=>{
    const f=e.target.files[0];$s("#pMsg").textContent="";$s("#pPrev").innerHTML="";
    if(!f)return;
    if(!TYPES.includes(f.type)){$s("#pMsg").textContent="මේ file type එක අනුමත නැහැ (JPG, PNG, WEBP, MP4, WEBM).";e.target.value="";return;}
    if(f.size>MAX){$s("#pMsg").textContent=`ගොනුව ${(f.size/1048576).toFixed(1)} MB. උපරිම ${cfg.maxUploadMB||50} MB.`;e.target.value="";return;}
    const url=URL.createObjectURL(f);
    $s("#pPrev").innerHTML=f.type.startsWith("video")?`<video src="${url}" controls playsinline class="post-media"></video>`:`<img src="${url}" alt="" class="post-media">`;
  };
  $s("#pForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const text=$s("#pText").value.trim();
    if(!text&&!$s("#pFile").files[0]){$s("#pMsg").textContent="Text හෝ media එකක් එකතු කරන්න.";return;}
    if(banned(text)){$s("#pMsg").textContent="මේ post එකේ අනුමත නැති වචනයක් තියෙනවා. සංස්කරණය කරන්න.";return;}
    if(!(typeof me!=="undefined"&&me)){$s("#pMsg").textContent="Login වෙන්න.";return;}
    $s("#pMsg").textContent="පළ කරමින්...";
    try{
      const r=await fetch(cfg.postsApi.replace(/\/$/,"")+"/posts",{method:"POST",headers:{"Content-Type":"application/json",...authHdr()},body:JSON.stringify({text})});
      if(r.status===402){$s("#pMsg").innerHTML=`${esc(tx("post_locked"))} <button class="lnk" type="button" data-subscribe="1">${esc(tx("subscribe"))}</button>`;return;}
      if(!r.ok)throw new Error(r.status);
      $s("#pText").value="";$s("#pFile").value="";$s("#pPrev").innerHTML="";$s("#pForm").hidden=true;
      loadFeed();
    }catch(err){$s("#pMsg").textContent="පළ කිරීම අසාර්ථකයි. පසුව උත්සාහ කරන්න.";}
  });
  async function loadFeed(){
    const list=$s("#pFeed");
    if(!connected){list.innerHTML=`<div class="mu">${esc(tx("post_not_conn"))}</div>`;return;}
    const d=await fetch(cfg.postsApi.replace(/\/$/,"")+"/posts").then(r=>r.json()).catch(()=>null);
    const items=((d&&d.posts)||[]).filter(p=>!p.hidden&&(p.reports||0)<MOD.hideAfterReports);
    const media=(p)=>!p.mediaUrl?"":(p.mediaType==="video"
      ?`<video class="post-media" src="${esc(p.mediaUrl)}" controls playsinline preload="metadata"></video>`
      :`<img class="post-media" loading="lazy" decoding="async" alt="" src="${esc(p.mediaUrl)}">`);
    list.innerHTML=items.length?items.map(p=>`<article class="post-card${p.pinned?" pinned":""}">${p.pinned?`<span class="tag">${esc(tx("post_pinned"))}</span>`:""}<div class="mu">${esc(p.author||"")} · ${esc((p.time||"").slice(0,16).replace("T"," "))}</div><p>${esc(p.text||"")}</p>${media(p)}<button class="lnk" type="button" data-report="${esc(p.id||"")}">${esc(tx("post_report"))}</button></article>`).join(""):`<div class="mu">${esc(tx("post_empty"))}</div>`;
  }
  document.addEventListener("click",async e=>{
    const rb=e.target.closest("[data-report]");if(!rb)return;
    if(!connected){alert("Report කිරීම සේවාව සම්බන්ධ වූ පසු ක්‍රියාත්මකයි.");return;}
    await fetch(cfg.postsApi.replace(/\/$/,"")+"/report",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:rb.dataset.report})}).catch(()=>{});
    rb.textContent="Reported ✓ (reports "+MOD.hideAfterReports+" ක් ආවොත් සඟවනවා)";
  });
  status();loadFeed();
  document.addEventListener("rs:lang",()=>{status();loadFeed();});
})();
/* Subscribe (manual payment until a gateway is connected) */
function openSubscribe(){
  const cfg=window.RS_CONFIG||{};const P=cfg.payment||{};
  const base=(cfg.postsApi||"").replace(/\/$/,"");
  const show=(info)=>{
    const have=[info.bankName&&`<b>Bank:</b> ${esc(info.bankName)}`,info.accountName&&`<b>Name:</b> ${esc(info.accountName)}`,info.accountNo&&`<b>Account:</b> ${esc(info.accountNo)}`,info.ezcash&&`<b>eZ Cash:</b> ${esc(info.ezcash)}`].filter(Boolean);
    const el=document.getElementById("payBox");if(el)el.innerHTML=have.length?have.join("<br>"):`<span class="mu">Payment details තවම සකස් කර නැහැ.</span>`;
  };
  openM("⭐ Subscribe Rs "+(cfg.subscriptionLKR||800)+" / මාසය",`
    <div class="set-sec"><div class="set-h">ගෙවන ආකාරය</div><div id="payBox" style="line-height:1.8"><span class="mu">Loading…</span></div>
      <p class="mu" style="font-size:12px">${esc(P.note||"Reference: ඔයාගේ Gmail ලියන්න")}</p></div>
    <div class="set-sec"><div class="set-h">ගෙවීම කළාද? Receipt එක upload කරන්න</div>
      <input id="subRef" placeholder="Reference / ගෙවූ දිනය" aria-label="Payment reference" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--bd);background:var(--bg);color:var(--fg)">
      <p><input id="subFile" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Receipt image"></p>
      <div class="set-row"><span class="mu">Admin තහවුරු කළ පසු දායකත්වය සක්‍රිය වේ.</span><button class="btn pri" id="subSend" type="button">Send</button></div>
      <p id="subMsg" class="mu"></p></div>`,
  ()=>{
    if(base){fetch(base+"/payment-info").then(r=>r.json()).then(show).catch(()=>show(P));}else show(P);
    document.getElementById("subSend").onclick=async()=>{
      const msg=document.getElementById("subMsg");
      const ref=document.getElementById("subRef").value.trim();
      const f=document.getElementById("subFile").files[0];
      const uid=(typeof me!=="undefined"&&me&&me.id)?me.id:"";
      if(!uid){msg.textContent="පළමුව Login වෙන්න.";return;}
      if(!ref){msg.textContent="Reference එක ලියන්න.";return;}
      if(!f){msg.textContent="Receipt image එක තෝරන්න.";return;}
      if(!["image/jpeg","image/png","image/webp"].includes(f.type)){msg.textContent="JPG, PNG හෝ WEBP පමණයි.";return;}
      if(f.size>1500000){msg.textContent="Receipt එක 1.5 MB ට වඩා විශාලයි. Screenshot එකක් (ඉඩ අඩු) ගන්න.";return;}
      const receipt=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f);});
      msg.textContent="යවමින්…";
      const r=await fetch(base+"/subscribe/request",{method:"POST",headers:{"Content-Type":"application/json","x-user-id":uid,...authHdr()},body:JSON.stringify({ref,receipt})}).catch(()=>null);
      if(r&&r.status===201)msg.textContent="ඉල්ලීම ලැබුණා ✓ Admin තහවුරු කරන තෙක් රැඳී සිටින්න.";
      else if(r&&r.status===409)msg.textContent="දැනටමත් ඉල්ලීමක් pending තියෙනවා.";
      else msg.textContent="ඉල්ලීම යැවීමට නොහැකි වුණා. ("+(r?r.status:"network")+")";
    };
  });
}
document.addEventListener("click",e=>{if(e.target.closest("[data-subscribe]")){e.preventDefault();openSubscribe();}});
/* Search suggestions: keyboard navigation (↓ ↑ to move, Enter to choose, Esc to close) */
(function(){
  const box=document.getElementById("sugBox");if(!box)return;
  let idx=-1;
  const rows=()=>[...box.querySelectorAll(".sug-row[data-sq]")];
  const mark=()=>rows().forEach((r,i)=>{r.classList.toggle("on",i===idx);r.setAttribute("aria-selected",i===idx?"true":"false");});
  ["q","q2"].forEach(id=>{const inp=document.getElementById(id);if(!inp)return;
    inp.addEventListener("input",()=>{idx=-1;});
    inp.addEventListener("keydown",e=>{
      if(box.hidden)return;
      const n=rows().length;if(!n)return;
      if(e.key==="ArrowDown"){e.preventDefault();idx=(idx+1)%n;mark();}
      else if(e.key==="ArrowUp"){e.preventDefault();idx=(idx-1+n)%n;mark();}
      else if(e.key==="Enter"&&idx>=0){e.preventDefault();const v=rows()[idx].dataset.sq;inp.value=v;box.hidden=true;doSearch(v);}
    });
  });
})();
/* Offline: show saved searches and a clear message instead of a blank page */
(function(){
  const show=()=>{
    const bar=document.getElementById("offlineBar");
    if(!navigator.onLine){
      if(!bar){const d=document.createElement("div");d.id="offlineBar";d.className="offline-bar";d.setAttribute("role","status");
        d.innerHTML="📴 Internet නැහැ. ගබඩා කළ searches පමණයි පෙන්වන්නේ.";document.body.prepend(d);}
    }else if(bar)bar.remove();
  };
  window.addEventListener("online",show);window.addEventListener("offline",show);show();
})();
/* ---- Quick answers: calculator, units, currency, knowledge panel, suggested questions ---- */
/* Safe arithmetic (no eval): + - * / ^ ( ) and sqrt(), abs() */
function calcEval(src){
  const s=src.replace(/\s+/g,"").replace(/\^/g,"**");
  if(!/^[0-9.+\-*/()]*(sqrt|abs)?[0-9.+\-*/()]*$/.test(s)&&!/^[0-9.+\-*/()sqrtabs]+$/.test(s))return null;
  let i=0;const t=s.replace(/sqrt/g,"√").replace(/abs/g,"∣");
  function num(){let m=t.slice(i).match(/^\d+(\.\d+)?/);if(!m)throw 0;i+=m[0].length;return parseFloat(m[0]);}
  function atom(){
    if(t[i]==="√"){i++;return Math.sqrt(atom());}
    if(t[i]==="∣"){i++;return Math.abs(atom());}
    if(t[i]==="("){i++;const v=expr();if(t[i]!==")")throw 0;i++;return v;}
    if(t[i]==="-"){i++;return -atom();}
    return num();
  }
  function pow(){let v=atom();while(t[i]==="*"&&t[i+1]==="*"){i+=2;v=Math.pow(v,atom());}return v;}
  function term(){let v=pow();while(t[i]==="*"&&t[i+1]!=="*"||t[i]==="/"){const op=t[i];i++;const r=pow();v=op==="*"?v*r:v/r;}return v;}
  function expr(){let v=term();while(t[i]==="+"||t[i]==="-"){const op=t[i];i++;const r=term();v=op==="+"?v+r:v-r;}return v;}
  try{const v=expr();if(i!==t.length||!isFinite(v))return null;return v;}catch(e){return null;}
}
const QA_UNITS={
  length:{m:1,km:1000,cm:0.01,mm:0.001,mi:1609.344,mile:1609.344,miles:1609.344,ft:0.3048,feet:0.3048,in:0.0254,inch:0.0254,yd:0.9144},
  mass:{kg:1,g:0.001,mg:0.000001,lb:0.45359237,lbs:0.45359237,oz:0.0283495},
  volume:{l:1,ml:0.001,gal:3.78541},
};
const QA_TEMP=["c","f","k"];
function unitConvert(q){
  const m=q.trim().toLowerCase().match(/^([\d.]+)\s*([a-z°]+)\s+(?:to|in)\s+([a-z°]+)$/);
  if(!m)return null;
  const v=parseFloat(m[1]),from=m[2].replace("°",""),to=m[3].replace("°","");
  if(QA_TEMP.includes(from)&&QA_TEMP.includes(to)){
    const c=from==="c"?v:from==="f"?(v-32)*5/9:v-273.15;
    const out=to==="c"?c:to==="f"?c*9/5+32:c+273.15;
    return {value:Math.round(out*1000)/1000,label:to.toUpperCase()+" ("+v+" "+from.toUpperCase()+")"};
  }
  for(const tbl of Object.values(QA_UNITS)){
    if(tbl[from]&&tbl[to]){const out=v*tbl[from]/tbl[to];return{value:Math.round(out*10000)/10000,label:to+" ("+v+" "+from+")"};}
  }
  return null;
}
function currencyQuery(q){
  const m=q.trim().toUpperCase().match(/^([\d.,]+)\s*([A-Z]{3})\s+(?:TO|IN)\s+([A-Z]{3})$/);
  return m?{amount:parseFloat(m[1].replace(/,/g,"")),from:m[2],to:m[3]}:null;
}
async function currencyAnswer(c){
  try{
    const r0=await fetch(`https://open.er-api.com/v6/latest/${c.from}`);
    if(r0.ok){const d0=await r0.json();const rate=d0&&d0.rates&&d0.rates[c.to];if(rate)return {value:Math.round(rate*c.amount*100)/100,label:c.to+" · rates by open.er-api.com"};}
  }catch(e){}
  if(c.from==="LKR"||c.to==="LKR")return null;
  try{
    const r=await fetch(`https://api.frankfurter.app/latest?amount=${c.amount}&from=${c.from}&to=${c.to}`);
    if(!r.ok)return null;const d=await r.json();
    return {value:Math.round(d.rates[c.to]*100)/100,label:c.to};
  }catch(e){return null;}
}
async function knowledgePanel(q){
  if(qaNavigational(q))return null;
  try{
    const ws=await fetch(`https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(q)}&language=en&limit=1&format=json&origin=*`).then(r=>r.json());
    const top=(ws.search||[])[0];if(!top||!qaTopicRelevant(q,top.label||""))return null;
    const sum=await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent((top.label||q).replace(/ /g,"_"))}`).then(r=>r.ok?r.json():null).catch(()=>null);
    return {title:top.label||q,desc:top.description||"",extract:(sum&&sum.extract)||"",thumb:(sum&&sum.thumbnail&&sum.thumbnail.source)||"",url:(sum&&sum.content_urls&&sum.content_urls.desktop.page)||("https://www.wikidata.org/wiki/"+top.id)};
  }catch(e){return null;}
}
/* Suggested-questions / knowledge-panel gate: Wikipedia opensearch reads
   "echem login" as Echelon (intercept system/interferometer junk live
   2026-12-20). Navigational/entity queries get none, and every topic must
   share a real word with the query. */
function qaNavigational(q){
  return /\b(login|log in|sign in|signin|register|contact|official|website|youtube|facebook|instagram|tiktok)\b/i.test(q)
    || /^[a-z0-9-]+\.[a-z]{2,}(\.|\s|$)/i.test(q.trim())
    || /\b(echem|rwphysics|daraz|ikman|doenets)\b/i.test(q);
}
function qaTopicRelevant(q,topic){
  const words=(q||"").toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>2);
  const t=" "+(topic||"").toLowerCase().replace(/[^a-z0-9]+/g," ")+" ";
  return words.some(w=>t.includes(" "+w+" ")||t.includes(" "+w+"s "));
}
async function suggestedQuestions(q){
  if(qaNavigational(q))return [];
  try{
    const d=await fetch(`https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(q)}&limit=4&namespace=0&format=json&origin=*`).then(r=>r.json());
    return (d&&d[1]||[]).filter(t=>qaTopicRelevant(q,t)).slice(0,4).map(t=>({question:`What is ${t}?`,topic:t}));
  }catch(e){return [];}
}
async function renderQuickAnswers(q, box){
  const parts=[];
  const calc=calcEval(q);
  if(calc!==null&&/[+\-*/^()]|sqrt|abs/.test(q)&&q.trim()!==""&&!/^[\d.]+$/.test(q.trim())){
    parts.push(`<div class="qa"><span class="mu">Calculator</span><b>${esc(q.trim())} = ${esc(String(Math.round(calc*1e10)/1e10))}</b></div>`);
  }
  const rq=routeQuery(q);
  if(rq){const ra=await routeAnswer(rq).catch(()=>null);if(ra)parts.push(`<div class="qa"><span class="mu">Route</span><b>${esc(ra.from)} → ${esc(ra.to)}: ${ra.km} km, about ${ra.min} min (driving)</b><a href="${esc(ra.url)}" target="_blank" rel="noopener">Open map ↗</a></div>`);}
  const u=unitConvert(q);
  if(u)parts.push(`<div class="qa"><span class="mu">Convert</span><b>${esc(String(u.value))} ${esc(u.label)}</b></div>`);
  const c=currencyQuery(q);
  if(c){const cv=await currencyAnswer(c);if(cv)parts.push(`<div class="qa"><span class="mu">Currency</span><b>${esc(String(c.amount))} ${esc(c.from)} = ${esc(String(cv.value))} ${esc(cv.label)}</b></div>`);}
  box.innerHTML=parts.join("");
  if(!calc&&!u&&!c&&!rq&&isMedicalQuery(q)){
    const mc=await medicalCard(q);
    if(box.isConnected)box.insertAdjacentHTML("beforeend",mc);
    const qs0=await suggestedQuestions(q);
    if(qs0.length&&box.isConnected)box.insertAdjacentHTML("beforeend",`<div class="paa"><div class="mu">Suggested questions</div>${qs0.map(x=>`<button class="paa-q" type="button" data-sq="${esc(x.topic)}">${esc(x.question)}</button>`).join("")}</div>`);
    return;
  }
  if(!calc&&!u&&!c){
    const kp=await knowledgePanel(q);
    if(kp&&box.isConnected){box.insertAdjacentHTML("beforeend",`<div class="kp">${kp.thumb?`<img src="${esc(kp.thumb)}" alt="" loading="lazy" decoding="async">`:""}<div><b>${esc(kp.title)}</b><div class="mu">${esc(kp.desc)}</div><p>${esc(kp.extract.slice(0,300))}${kp.extract.length>300?"…":""}</p><a href="${esc(kp.url)}" target="_blank" rel="noopener">Read more ↗</a></div></div>`);}
    const qs=await suggestedQuestions(q);
    if(qs.length&&box.isConnected){box.insertAdjacentHTML("beforeend",`<div class="paa"><div class="mu">Suggested questions</div>${qs.map(x=>`<button class="paa-q" type="button" data-sq="${esc(x.topic)}">${esc(x.question)}</button>`).join("")}</div>`);}
  }
}
/* the results page: quick answers appear above the web results */
(function(){
  const orig=typeof render==="function"?null:null;
  document.addEventListener("rs:results",e=>{const {q,box}=e.detail||{};if(q&&box)renderQuickAnswers(q,box);});
})();
/* Sri Lanka local tools: official links, shown on the home page */
(function(){
  const tools=[["🎓 Exam results","https://www.doenets.lk"],["💼 Job notices","https://www.topjobs.lk"],["🚌 Bus timetable","https://www.sltb.gov.lk"],["🌦️ Weather (DMC)","https://www.meteo.gov.lk"],["📜 Government notices","https://www.gov.lk"]];
  const host=document.getElementById("recent");if(!host||document.getElementById("lkTools"))return;
  const box=document.createElement("nav");box.id="lkTools";box.className="lk-tools";box.setAttribute("aria-label","Sri Lanka tools");
  box.innerHTML=`<div class="mu" style="font-size:13px;margin-bottom:6px">Sri Lanka tools</div><div class="lk-row">${tools.map(([n,u])=>`<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join("")}</div>`;
  host.parentElement.insertBefore(box,host.nextSibling);
})();
/* ---- Result quality: relevance, your feedback, and source type ---- */
function relevanceScore(x,q){
  const terms=(q||"").toLowerCase().split(/\s+/).filter(t=>t.length>1);
  if(!terms.length)return 0;
  const text=((x.title||"")+" "+(x.snippet||"")).toLowerCase();
  let s=0;for(const t of terms){if(text.includes(t))s+=1;if((x.title||"").toLowerCase().includes(t))s+=0.5;}
  return s/(terms.length*1.5);
}
function feedbackBoost(url){const m=RS.get("rs_fb",{});return m[url]==="up"?0.6:m[url]==="down"?-1:0;}
/*RS_DEDUPE_START*/
/* Google omits entries very similar to ones already displayed. RESearch
   showed the same page twice (kiribath: Wikipedia card from web results AND
   again from the Wikipedia fallback block, appended outside .web-results so
   the About count and pagination disagreed with the visible cards).
   Canonical key: scheme/www/trailing-slash/tracking params ignored;
   Wikipedia language editions of one title are the same entry. */
function rsCanonUrl(u){
  try{
    const x=new URL(u);
    const host=x.hostname.replace(/^www\./,"").toLowerCase();
    let path=x.pathname;try{path=decodeURIComponent(path);}catch(e){}
    path=path.replace(/\/+$/,"")||"/";
    if(/\.wikipedia\.org$/.test(host)&&path.startsWith("/wiki/"))
      return "wiki:"+path.slice(6).replace(/_/g," ").toLowerCase();
    const keep=[...x.searchParams.entries()]
      .filter(([k])=>!/^(utm_|fbclid|gclid|ref$|source$)/i.test(k))
      .sort((a,b)=>a[0]<b[0]?-1:1)
      .map(([k,v])=>k+"="+v).join("&");
    return host+path+(keep?"?"+keep:"");
  }catch(e){return String(u||"").trim().toLowerCase().replace(/\/+$/,"");}
}
function rsDedupeResults(list){
  const seen=new Set(),out=[];
  for(const x of list||[]){
    if(!x||!x.url)continue;
    const key=rsCanonUrl(x.url);
    if(seen.has(key))continue;
    seen.add(key);out.push(x);
  }
  return out;
}
/*RS_DEDUPE_END*/
function sortWeb(list,q){
  // Server order is authoritative for domain queries (official site/pages/social/videos first).
  const srcBoost=x=>x.source==="official-site"?10:x.source==="official-page"?5:x.source==="official-social"?4:x.source==="youtube"?3.5:0; /* lk22 */
  return list.map((x,i)=>({x,i,s:x.source==="curated-lk"?20-i*0.001:x.source==="official-site"?30-i*0.001:srcBoost(x)+relevanceScore(x,q)+feedbackBoost(x.url)})).sort((p,r)=>(r.s-p.s)||(p.i-r.i)).map(o=>o.x); /* lk22 curated server order pinned */
}
const SRC_KINDS=[
  [/(\.gov\.lk|\.gov$|\.edu$|\.edu\.lk|^gov\.lk$)/i,"Official"],
  [/wikipedia|wikidata|wiktionary/i,"Encyclopedia"],
  [/stackoverflow|stackexchange|github|developer\./i,"Developer"],
  [/arxiv|openalex|crossref|pubmed|doi\.org/i,"Research"],
  [/adaderana|hirunews|newsfirst|dailymirror|bbc\.|reuters|cnn\.|aljazeera|news\./i,"News"],
];
/*RS_SERP16_START*/
function srcKind(url){let h="",path="";try{const u=new URL(url);h=u.hostname;path=u.pathname}catch(e){return ""}
  if(/bitesize|\/learning|khanacademy|\.edu\.|\.ac\./i.test(h+path))return "Education";
  if(/britannica/i.test(h))return "Encyclopedia";
  if(/bbc\./i.test(h))return /\/news\//i.test(path)?"News":"";
  if(/cnn\.|reuters|aljazeera/i.test(h))return /\/(news|world|politics|business)\//i.test(path)||path.length<3?"News":"";
  for(const [re,label] of SRC_KINDS)if(re.test(h))return label;return "";}
/*RS_SERP16_END*/
/* quick answer: directions. Example: "route colombo to kandy" (OpenStreetMap geocoding + OSRM routing, no key) */
function routeQuery(q){const m=q.trim().match(/^(?:route|directions?)\s+(.+?)\s+to\s+(.+)$/i);return m?{from:m[1],to:m[2]}:null;}
async function geocode(place){
  const r=await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(place)}&format=json&limit=1`,{headers:{"Accept-Language":"en"}});
  const d=await r.json();return d&&d[0]?{lat:+d[0].lat,lon:+d[0].lon,name:(d[0].display_name||place).split(",")[0]}:null;
}
async function routeAnswer(rq){
  const A=await geocode(rq.from),B=await geocode(rq.to);
  if(!A||!B)return null;
  const r=await fetch(`https://router.project-osrm.org/route/v1/driving/${A.lon},${A.lat};${B.lon},${B.lat}?overview=false`);
  const d=await r.json();
  const route=d&&d.routes&&d.routes[0];if(!route)return null;
  return {from:A.name,to:B.name,km:Math.round(route.distance/100)/10,min:Math.round(route.duration/60),url:`https://www.openstreetmap.org/directions?from=${A.lat}%2C${A.lon}&to=${B.lat}%2C${B.lon}`};
}
/* Images tab: filter chips by shape / size (uses the size Brave returns; unknown size is kept under All) */
function paintImgs(f){
  const all=window.__imgRs||[];
  const keep=all.filter(x=>{
    const W=x.w||0,H=x.h||0;
    if(f==="wide")return W&&H?W>H*1.2:true;
    if(f==="tall")return W&&H?H>W*1.2:true;
    if(f==="large")return W&&H?(W>=800||H>=800):true;
    return true;
  });
  const bar=`<div class="fresh">${[["all","All"],["wide","Wide"],["tall","Tall"],["large","Large"]].map(([v,l])=>`<button type="button" class="pill-btn${v===f?" on":""}" data-imgf="${v}">${l}</button>`).join("")}</div>`;
  $("#rb").innerHTML=bar+`<div class="img-grid">${keep.map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener"><img loading="lazy" decoding="async" alt="${esc(x.title||"")}" src="${esc(x.thumb)}" onerror="this.closest('a').style.display='none'/*RS_SERP18 broken-thumb*/"><span>${esc(x.title||"")}</span><span class="mu">${esc(hostOf(x.url))}</span></a>`).join("")}</div>`;
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-imgf]");if(b){paintImgs(b.dataset.imgf);}});
/* Lazy images everywhere (news, shorts, posts, results) so the page loads faster */
(function(){
  const fix=()=>document.querySelectorAll("img:not([loading])").forEach(i=>i.setAttribute("loading","lazy"));
  fix();
  new MutationObserver(fix).observe(document.body,{childList:true,subtree:true});
})();
/* ---- Medical card: short, sourced health info with a clear safety notice ---- */
const MED_RE=/\b(symptoms?|disease|illness|infection|fever|cough|cold|flu|diabetes|cancer|covid|dengue|malaria|typhoid|hypertension|blood pressure|asthma|migraine|headache|pain|allergy|pregnan\w*|medicine|medication|tablet|dose|dosage|vaccine|vaccination|injury|wound|rash|vomiting|diarrh\w*)\b|රෝග|වේදනා|කැස්ස|උණ|ඖෂධ|බෙහෙත්|தொற்று|நோய்|காய்ச்சல்|மருந்து|வலி/i;
const MED_NOTICE="මෙය වෛද්‍ය උපදෙස් නොවේ. ගැටළුවක් ඇත්නම් වෛද්‍යවරයෙකු හෝ ළඟම රෝහලක් හමුවන්න. හදිසි අවස්ථාවක් නම් ඉක්මනින් රෝහලට යන්න.";
function isMedicalQuery(q){return MED_RE.test(q||"");}
async function medicalCard(q){
  const kp=await knowledgePanel(q).catch(()=>null);
  const body=kp&&kp.extract?esc(kp.extract.slice(0,420))+(kp.extract.length>420?"…":""):"මෙම විෂය ගැන කෙටි තොරතුරු හමු වුණේ නැහැ.";
  return `<div class="med"><div class="med-h">🩺 සෞඛ්‍ය තොරතුරු</div>
    <b>${kp?esc(kp.title):esc(q)}</b>
    <p>${body}</p>
    <div class="med-notice" role="note">⚠️ ${esc(MED_NOTICE)}</div>
    <div class="med-src"><a href="https://medlineplus.gov/" target="_blank" rel="noopener">MedlinePlus (සාක්ෂි මත පදනම් වූ සෞඛ්‍ය තොරතුරු) ↗</a>${kp?` · <a href="${esc(kp.url)}" target="_blank" rel="noopener">Wikipedia ↗</a>`:""}</div></div>`;
}
/* ===== RESearch v4 shortcuts ===== */
document.addEventListener("keydown",e=>{if(e.key!=="/"||e.ctrlKey||e.metaKey||e.altKey)return;const t=document.activeElement?.tagName;if(t==="INPUT"||t==="TEXTAREA"||t==="SELECT")return;e.preventDefault();const r=$("#res");const f=r&&r.style.display!=="none"?$("#q2"):$("#q");f?.focus();});
function goHome(){$("#res").style.display="none";$("#home").style.display="flex";$("#feed").style.display="none";$("#q").value="";syncClearBtns();navPush({view:"home",q:"",tab:"all"});}
function doSearch(q,startTab){
  q=q.trim();if(!q)return;saveRecent(q);
  if(SEC.on&&SEC.safeSearch&&isSpamQuery(q)){
    openM("🛡️ Safe Shield — Blocked Spam Query",`<p>SafeSearch blocked a potentially unsafe or spammy query to keep your device safe. You can adjust SafeSearch in <b>Safe Shield</b> settings.</p><button class="btn pri" onclick="closeM()">OK</button>`);
    return;
  }
  Q=q;H=[q,...H.filter(h=>h!=q)].slice(0,15);SV("hist",H);try{const hn=LS("histN",{});hn[q]=(hn[q]||0)+1;Object.keys(hn).forEach(k=>{if(!H.includes(k))delete hn[k]});SV("histN",hn);}catch(e){}hideAC();
  $("#q2").value=q;syncClearBtns();$("#home").style.display="none";$("#feed").style.display="none";$("#res").style.display="block";scrollTo(0,0);
  if(startTab)TAB=startTab;else if(!TAB)TAB="all";
  navPush({view:"res",q:Q,tab:TAB});
  drawTabs();render();
}
function drawTabs(){const tabs=getTabs();$("#tabs").innerHTML=tabs.map(x=>`<button class="${TAB==x[0]?"on":""}" data-t="${x[0]}">${x[1]}</button>`).join("");}
$("#tabs").onclick=e=>{const b=e.target.closest("button");if(b){TAB=b.dataset.t;navPush({view:"res",q:Q,tab:TAB});drawTabs();render();}};

async function renderVideos(q){
  const b=$("#rb"),my=Q+TAB;
  b.innerHTML='<div class="mu" role="status" style="padding:14px 2px">Loading videos…</div><div class="sk"></div><div class="sk" style="width:80%"></div><div class="sk" style="width:60%"></div>';
  checkDidYouMean(q);
  const items=await fetchLiveVideos(q);
  if(my!==Q+TAB)return;

  const now=Date.now();
  let filtered=items.filter(v=>{
    if(FILTER_TIME==="24h"&&now-v.date>864e5)return false;
    if(FILTER_TIME==="week"&&now-v.date>7*864e5)return false;
    if(FILTER_TIME==="month"&&now-v.date>30*864e5)return false;
    if(FILTER_DUR==="short"&&v.durationSec>=240)return false;
    if(FILTER_DUR==="med"&&(v.durationSec<240||v.durationSec>1200))return false;
    if(FILTER_DUR==="long"&&v.durationSec<=1200)return false;
    return true;
  });
  LAST_VIDS=filtered;
  const l=uiLang();
  const bar=`
    <div class="tools-bar">
      <div class="tool-group">
        <span class="mu">${l==='si'?'කාලය:':l==='ta'?'நேரம்:':'Time:'}</span>
        <button class="t-btn ${FILTER_TIME==='all'?'on':''}" onclick="setFilter('time','all')">${l==='si'?'සියල්ල':'Any time'}</button>
        <button class="t-btn ${FILTER_TIME==='24h'?'on':''}" onclick="setFilter('time','24h')">${l==='si'?'පැය 24':'24h'}</button>
        <button class="t-btn ${FILTER_TIME==='week'?'on':''}" onclick="setFilter('time','week')">${l==='si'?'සතිය':'Week'}</button>
        <button class="t-btn ${FILTER_TIME==='month'?'on':''}" onclick="setFilter('time','month')">${l==='si'?'මාසය':'Month'}</button>
      </div>
      <div class="tool-group">
        <span class="mu">${l==='si'?'කාල සීමාව:':l==='ta'?'அளவு:':'Duration:'}</span>
        <button class="t-btn ${FILTER_DUR==='all'?'on':''}" onclick="setFilter('dur','all')">${l==='si'?'සියල්ල':'Any'}</button>
        <button class="t-btn ${FILTER_DUR==='short'?'on':''}" onclick="setFilter('dur','short')">${l==='si'?'කෙටි (<4m)':'Short (<4m)'}</button>
        <button class="t-btn ${FILTER_DUR==='med'?'on':''}" onclick="setFilter('dur','med')">${l==='si'?'මධ්‍යම (4-20m)':'Medium'}</button>
        <button class="t-btn ${FILTER_DUR==='long'?'on':''}" onclick="setFilter('dur','long')">${l==='si'?'දිග (>20m)':'Long (>20m)'}</button>
      </div>
    </div>`;

  if(!filtered.length){
    b.innerHTML=bar+`
      <div class="card">
        <h3>Videos for “${esc(q)}”</h3>
        <p class="mu">${items.length?"No videos matched the selected filters. Try resetting filters or search directly:":"Open live video results directly on your favourite platform:"}</p>
        <div class="row">
          <a class="btn pri" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(q)}">▶ YouTube</a>
          <a class="btn" target="_blank" rel="noopener" href="https://www.dailymotion.com/search/${encodeURIComponent(q)}">Dailymotion</a>
          <a class="btn" target="_blank" rel="noopener" href="https://vimeo.com/search?q=${encodeURIComponent(q)}">Vimeo</a>
          ${items.length?`<button class="btn" onclick="FILTER_TIME='all';FILTER_DUR='all';render()">Reset Filters</button>`:""}
        </div>
      </div>`;
    return;
  }

  let html=bar+`<div class="vid-list">`+filtered.map((v,idx)=>{
    const crumb=v.url.replace(/^https?:\/\//i,"").slice(0,52);
    const fb=makeThumbFallback(v.title);
    return`
      <div class="vid-item" data-time="${v.date}">
        <div class="vid-crumb"><span class="vid-crumb-icon">▶</span><span class="vid-crumb-url">${esc(crumb)}</span><span class="vid-crumb-dots">⋮</span></div>
        <h3 class="vid-title"><a href="${esc(v.url)}" data-vidx="${idx}">${esc(v.title)}</a></h3>
        <div class="vid-body">
          <div class="vid-thumb-wrap" data-vidx="${idx}">
            <img loading="lazy" decoding="async" class="vid-thumb-img" src="${esc(v.thumb||fb)}" alt="${esc(v.title)}" onerror="this.onerror=null;this.src='${fb}'">
            <div class="vid-play-btn"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></div>
            <span class="vid-duration">${esc(v.duration||"Video")}</span>
          </div>
          <div class="vid-info">
            <div class="vid-snippet">${esc(v.snippet)}</div>
            <div class="vid-meta"><span class="vid-ch">${esc(v.channel)}</span><span>·</span><span class="vid-date">${relTime(v.date,l)}</span></div>
          </div>
        </div>
      </div>`;
  }).join("")+`</div>
  <div class="card" style="text-align:center;margin-top:16px">
    <a class="btn pri" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(q)}">▶ Search more on YouTube ↗</a>
  </div>`;

  b.innerHTML=html;
  b.querySelectorAll("[data-vidx]").forEach(el=>{
    el.onclick=e=>{e.preventDefault();const v=LAST_VIDS[+el.dataset.vidx];if(v)openVidOut(v);};
  });
}

async function renderShorts(q){
  const b=$("#rb"),my=Q+TAB;
  b.innerHTML='<div class="sk"></div>';
  checkDidYouMean(q);
  const items=await fetchLiveVideos(q+" shorts");
  if(my!==Q+TAB)return;
  const vids=items.length?items.slice(0,8):[];
  LAST_VIDS=vids;
  if(!vids.length){
    b.innerHTML=`<div class="card"><h3>📱 Shorts for “${esc(q)}”</h3><div class="row"><a class="btn pri" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(q+" #shorts")}">▶ YouTube Shorts</a></div></div>`;
    return;
  }
  b.innerHTML=`<h3 style="margin-top:4px">📱 Shorts</h3><div class="shorts-grid">${vids.map((v,idx)=>{
    const fb=makeThumbFallback(v.title);
    return`<div class="short-card" data-vidx="${idx}"><img loading="lazy" decoding="async" class="short-img" src="${esc(v.thumb||fb)}" alt="${esc(v.title)}" onerror="this.onerror=null;this.src='${fb}'"><div class="short-overlay"><div class="short-title">${esc(v.title)}</div><div class="short-meta"><span>▶ ${esc(v.channel)}</span><span>·</span><span>${esc(v.duration||"Short")}</span></div></div></div>`;
  }).join("")}</div>`;
  b.querySelectorAll("[data-vidx]").forEach(el=>{
    el.onclick=()=>{const v=LAST_VIDS[+el.dataset.vidx];if(v)openVidOut(v);};
  });
}

async function renderAIMode(q){
  const b=$("#rb"),my=Q+TAB,l=uiLang();
  checkDidYouMean(q);
  b.innerHTML=`
    <div class="aim-wrap">
      <div class="aim-steps">
        <div class="aim-step done">✓ <span>${l==='si'?'සෙවුම් පද විශ්ලේෂණය කළා':l==='ta'?'வினவல் பகுப்பாய்வு':'Query analyzed'}</span></div>
        <div class="aim-step done">✓ <span>${l==='si'?'විශ්වාසනීය මූලාශ්‍ර පරීක්ෂා කළා':l==='ta'?'ஆதாரங்கள் சரிபார்க்கப்பட்டன':'Sources retrieved'}</span></div>
        <div class="aim-step done" id="aim-synth-step">✨ <span>${l==='si'?'පිළිතුර සම්පාදනය කරයි...':l==='ta'?'பதில் உருவாக்கப்படுகிறது...':'Synthesizing answer...'}</span></div>
      </div>
      <div class="card" style="padding:20px">
        <div class="aim-sources-box">
          <div class="aim-sources-label">📚 ${l==='si'?'ප්‍රධාන මූලාශ්‍ර':l==='ta'?'மூலங்கள்':'Key Sources'}</div>
          <div class="aim-pills">
            <a class="aim-pill" href="https://en.wikipedia.org/wiki/${encodeURIComponent(q)}" target="_blank" rel="noopener">🌐 Wikipedia · ${esc(q)}</a>
            <a class="aim-pill" href="https://www.google.com/search?q=${encodeURIComponent(q)}" target="_blank" rel="noopener">🔍 Web Search</a>
            <a class="aim-pill" href="https://news.google.com/search?q=${encodeURIComponent(q)}" target="_blank" rel="noopener">📰 Live News</a>
          </div>
        </div>
        <div class="aim-ans" id="aim-ans-box"><div class="sk"></div><div class="sk" style="width:85%"></div><div class="sk" style="width:65%"></div></div>
        <div class="aim-actions">
          <button class="btn" id="aim-cp">📋 ${l==='si'?'පිටපත් කරන්න':l==='ta'?'நகலெடு':'Copy'}</button>
          <button class="btn" id="aim-sp">🔊 ${l==='si'?'හඬින් අසන්න':l==='ta'?'கேளுங்கள்':'Listen'}</button>
          <button class="btn pri" id="aim-rf">↻ ${l==='si'?'නැවත සොයන්න':l==='ta'?'மீண்டும் தேடு':'Refresh'}</button>
        </div>
      </div>
      <div class="card aim-follow">
        <h3>💡 ${l==='si'?'ආශ්‍රිත ප්‍රශ්න හා වැඩිදුර සෙවුම්':l==='ta'?'தொடர்புடைய வினவல்கள்':'Related Follow-up Queries'}</h3>
        <div class="aim-chips">
          <span class="aim-chip" data-fq="tutorial">▶ ${esc(q)} tutorial</span>
          <span class="aim-chip" data-fq="features and benefits">✨ ${esc(q)} features</span>
          <span class="aim-chip" data-fq="latest news">📰 ${esc(q)} news</span>
          <span class="aim-chip" data-fq="how to use">❓ How to use ${esc(q)}</span>
        </div>
      </div>
    </div>`;
  $("#aim-rf").onclick=()=>doSearch(q,"ai");
  b.querySelectorAll(".aim-chip").forEach(ch=>{
    ch.onclick=()=>doSearch(ch.dataset.fq==="how to use"?`how to use ${q}`:`${q} ${ch.dataset.fq}`,"ai");
  });
  const ans=await ask(q,UL==="auto"?detect(q):UL);
  if(my!==Q+TAB)return;
  const box=$("#aim-ans-box");
  if(box){
    const cleanText=ans.text||"No direct answer available.";
    let formatted=cleanText.split('\n').filter(p=>p.trim()).map(p=>p.startsWith('- ')||p.startsWith('* ')?`<li>${esc(p.slice(2))}</li>`:`<p>${esc(p)}</p>`).join('');
    if(formatted.includes('<li>'))formatted=formatted.replace(/(<li>.*?<\/li>)+/g,'<ul>$&</ul>');
    box.innerHTML=formatted;
  }
  const st=$("#aim-synth-step");
  if(st){st.classList.add("done");st.innerHTML=`✓ <span>${l==='si'?'පිළිතුර සූදානම්':l==='ta'?'பதில் தயார்':'Answer ready'}</span>`;}
  $("#aim-cp").onclick=()=>navigator.clipboard?.writeText($("#aim-ans-box").innerText);
  $("#aim-sp").onclick=()=>speak($("#aim-ans-box").innerText,UL==="auto"?detect(q):UL);
}

async function render(){
  const b=$("#rb"),q=Q,my=Q+TAB;b.innerHTML="";
  const c=/[\d)]\s*[+\-*/^%]\s*[\d(]|^[\d.]+\s*[*/^]\s*[\d.]+/.test(q)?calc(q):null;
  if(c!==null)b.insertAdjacentHTML("beforeend",`<div class="card"><div class="mu">Calculator</div><div style="font-size:30px;font-weight:700">${esc(q)} = ${c}</div></div>`);

  if(TAB==="img"||TAB==="news")b.innerHTML='<div class="mu" role="status" style="padding:14px 2px">Loading…</div><div class="sk"></div><div class="sk" style="width:80%"></div><div class="sk" style="width:60%"></div>';/*RS_SERP18 visible-loading*/
  if(TAB==="ai"){renderAIMode(q);return;}
  if(TAB==="vid"){renderVideos(q);return;}
  if(TAB==="shorts"){renderShorts(q);return;}
  checkDidYouMean(q);

  if(TAB==="all"){
    const x=document.createElement("div");b.appendChild(x);
    intent(q).then(h=>{if(h&&q===Q)x.innerHTML=h});
    const g=govCard(q);if(g)b.appendChild(g);
    if(AIon)b.appendChild(aiCard(q));
    const w=document.createElement("div");b.appendChild(w);webRes(w,q);
  }
  if(TAB==="img"&&await renderBraveImages(q))return;
   if(TAB==="img"){
    b.innerHTML='<div class="sk"></div>';
    try{
      const d=await gj(`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(q)}&gsrlimit=24&prop=imageinfo&iiprop=url&iiurlwidth=320&format=json&origin=*`);
      if(my!==Q+TAB)return;
      const p=Object.values(d.query?.pages||{}).map(p=>p.imageinfo?.[0]).filter(Boolean);
      b.innerHTML=p.length?`<div class="imgs">${p.map(i=>`<a href="${esc(i.descriptionurl)}" target="_blank" rel="noopener"><img loading="lazy" decoding="async" src="${esc(i.thumburl)}" alt="${esc(q)}"></a>`).join("")}</div>`:`<div class="card">No images found. <a target="_blank" rel="noopener" href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q)}">Search images on Google ↗</a></div>`;
    }catch(e){b.innerHTML=`<div class="card">No images loaded. <a target="_blank" rel="noopener" href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q)}">Search images on Google</a></div>`;}
  }
  if(TAB==="news"&&await renderBraveNews(q))return;
   if(TAB==="news"){
    b.innerHTML='<div class="sk"></div>';
    const n=await news(`https://news.google.com/rss/search?q=${encodeURIComponent(q)}`);
    if(my!==Q+TAB)return;
    b.innerHTML=n||`<div class="card"><a target="_blank" rel="noopener" href="https://news.google.com/search?q=${encodeURIComponent(q)}">Open news results for “${esc(q)}”</a></div>`;
  }
  if(TAB==="books"){
    b.innerHTML='<div class="sk"></div>';
    try{
      const bd=await gj(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=12`);
      if(my!==Q+TAB)return;
      const docs=bd.docs||[];
      b.innerHTML=docs.length?`<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${docs.map(k=>{
        const cv=k.cover_i?`https://covers.openlibrary.org/b/id/${k.cover_i}-M.jpg`:"";
        const url=`https://openlibrary.org${k.key}`;
        return`<div class="card book-card">${cv?`<img loading="lazy" decoding="async" class="book-cover" src="${cv}" alt="">`:""}<div><h3 style="font-size:15px"><a target="_blank" rel="noopener" href="${esc(url)}">${esc(k.title)}</a></h3><div class="mu">${esc((k.author_name||[]).slice(0,2).join(", "))}</div><div class="mu" style="font-size:12px">${k.first_publish_year||""}</div></div></div>`;
      }).join("")}</div>`:`<div class="card">No books found. <a target="_blank" rel="noopener" href="https://books.google.com/books?q=${encodeURIComponent(q)}">Search Google Books ↗</a></div>`;
    }catch(e){b.innerHTML=`<div class="card"><a target="_blank" rel="noopener" href="https://books.google.com/books?q=${encodeURIComponent(q)}">Search Google Books for “${esc(q)}” ↗</a></div>`;}
  }
  if(TAB==="web"){const w=document.createElement("div");b.appendChild(w);webRes(w,q);}
  if(TAB==="map"){b.innerHTML=`<iframe title="Map" style="width:100%;height:480px;border:0;border-radius:16px" loading="lazy" decoding="async" src="https://maps.google.com/maps?q=${encodeURIComponent(q)}&output=embed"></iframe><p><a target="_blank" rel="noopener" href="https://www.openstreetmap.org/search?query=${encodeURIComponent(q)}">Open in OpenStreetMap</a></p>`;}
}

/* Safe Shield: URL checks that need no API key. Returns level + the reasons (shown to the user). */
function analyzeUrl(u){
  const reasons=[];let risk=0,warn=0,x;
  try{x=new URL(u)}catch(e){return{level:"risk",reasons:["වලංගු නැති link එකක්"]}}
  const h=x.hostname.toLowerCase();
  const blocked=(RS.get("rs_block",[])||[]).some(d=>h===d||h.endsWith("."+d));
  if(blocked)return{level:"risk",reasons:["ඔයා block කළ domain එකක්"]};
  if(x.protocol!=="https:"){warn++;reasons.push("HTTPS නොවේ, සම්බන්ධතාවය ආරක්ෂිත නැහැ");}
  if(x.username||x.password){risk++;reasons.push("link එකේ username/password තියෙනවා (phishing සලකුණක්)");}
  if(/^\d{1,3}(\.\d{1,3}){3}$/.test(h)){risk++;reasons.push("domain නමක් නැතිව IP address එකක්");}
  if(h.includes("xn--")){warn++;reasons.push("අකුරු අනුකරණය කළ හැකි domain (punycode)");}
  const tld=h.split(".").pop();
  if(["zip","mov","click","top","xyz","gq","tk","ml","cf","ga","icu","work","loan","country"].includes(tld)){warn++;reasons.push(`අවදානම් වැඩි .${tld} domain`);}
  if(h.split(".").length>4){warn++;reasons.push("subdomain ගණන වැඩියි");}
  if(["bit.ly","tinyurl.com","t.co","goo.gl","ow.ly","is.gd","cutt.ly","rb.gy"].some(s=>h===s||h.endsWith("."+s))){warn++;reasons.push("short link (අවසාන තැන සැඟවෙයි)");}
  if(/\.(apk|exe|bat|msi|scr|dmg|jar)$/i.test(x.pathname)){risk++;reasons.push("program file download (.exe / .apk)");}
  if(h.length>60){warn++;reasons.push("domain නම අසාමාන්‍ය දිගයි");}
  if(/(login|verify|secure|account|update|signin).*(login|verify|secure|account|update|signin)/i.test(h)){warn++;reasons.push("login/verify වගේ වචන domain එකේ");}
  const trusted=/(^|\.)(wikipedia|wikimedia|gov\.lk|stackoverflow|openlibrary|github|arxiv|openalex|crossref|youtube|dailymotion|adaderana|hirunews|newsfirst|dailymirror)\.(org|lk|com|net)$/i.test(h)||/(^|\.)(wikipedia|wikimedia)\.org$/i.test(h);
  if(trusted&&!risk&&!warn)return{level:"safe",reasons:["දන්නා, විශ්වාසදායක වෙබ් අඩවියක්"]};
  if(risk)return{level:"risk",reasons};
  if(warn>=2)return{level:"risk",reasons};
  if(warn===1)return{level:"check",reasons};
  return{level:"check",reasons:["ස්වයංක්‍රීය පරීක්ෂාව පමණයි, සම්පූර්ණ තහවුරු කිරීමක් නැහැ"]};
}
const SHIELD_LABEL={safe:"🟢 Safe",check:"🟡 Check",risk:"🔴 Risky",blocked:"⛔ Blocked"};
function trustOf(u){const r=analyzeUrl(u);return[r.level==="safe"?"safe":r.level==="risk"?"risk":"check",SHIELD_LABEL[r.level]||"🟡 Check"];}
/*RS_SERP14_START*/
/* RS_SERP14 (robot 4 run 14): Google result-card identity lines.
   Before (live res-v229): site names were the first host label capitalised
   ("En" for en.wikipedia.org, "Ssec", "Bbc", "Rwphysics", "Youtube",
   "Srilankacricket"), breadcrumbs were raw slugs
   ("livescience.com > 51720-photosynthesis.html",
   "bbc.co.uk > bitesize > guides > z2vjp4j > revision > 1"), dates were
   raw ISO ("2026-09-15", sliced to 10 chars so "December 16, 2026" broke),
   sitelinks repeated the site suffix ("Classes List | Roshan ...") and
   could duplicate ("Live | ..." + "Live - ..."), load-more cards passed
   the engine tag as the site (host "bing"), and the stats line had no
   Google-style "(0.42 seconds)". Now: real site name (known brands, then
   the title part that matches the host, then the registrable label),
   readable breadcrumb (no file extension / hash / numeric-id segments),
   en-GB or relative date, short deduped sitelinks, and the stats line
   carries the measured web-fetch time. Frontend only; main screen and
   Worker untouched. */
function rsHostParts(url,site){
  let host="";
  try{host=new URL(url).hostname.replace(/^www\./,"");}catch(e){}
  const siteHost=/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(String(site||"").trim())?String(site).trim().toLowerCase().replace(/^www\./,""):"";
  return{host:siteHost||host,favHost:host||siteHost};
}
function rsRootLabel(host){
  const labels=String(host||"").toLowerCase().split(".").filter(Boolean);
  if(!labels.length)return"";
  const twoLevel=new Set(["co.lk","ac.lk","gov.lk","com.lk","org.lk","sch.lk","co.uk","org.uk","ac.uk","com.au","co.nz","co.in","com.sg"]);
  let i=labels.length-2;
  if(labels.length>=3&&twoLevel.has(labels.slice(-2).join(".")))i=labels.length-3;
  if(i<0)i=0;
  return labels[i]||labels[0];
}
/*RS_SERP15_START*/
/* RS_SERP15 (robot 4 run 15): Google shows the real brand name on the
   identity line. Run 14 fixed En/Bbc/Rwphysics, but compound brands still
   read as one squashed word (Sciencefocus, Goldpricetoday,
   Mackenzieenglish, Smartbiology) whenever the page title did not repeat
   the brand. Split a registrable label only when every part is a real
   word, or when a strong brand suffix/prefix (english, biology, academy,
   news...) leaves a 4+ letter name - never guess-split ordinary words
   (panthi, esiphala, photosynthesis stay as they are). */
function rsBrandSplit(root){
  const r=String(root||"").toLowerCase();
  if(r.length<6||/[^a-z]/.test(r))return"";
  const words=new Set("gold price today live science focus news first daily mirror sunday times world health tech academy notes english biology chemistry physics maths math classes education school college cricket sports travel food find it smart online learn study exam papers results teacher teachers tuition guide how stuff works life home money market weather railway bus flight hotel jobs car cars phone phones shop store books music movie movies game games wire morning island bank finance law".split(" "));
  const cap=w=>w.charAt(0).toUpperCase()+w.slice(1);
  /* exact split into 2-3 real words (gold+price+today, find+it) */
  const memo={};
  const solve=(s,parts)=>{
    if(!s)return parts>=2?[]:null;
    if(parts>=3)return null;
    const key=s+"|"+parts;
    if(key in memo)return memo[key];
    let best=null;
    for(let i=2;i<=s.length;i++){
      const w=s.slice(0,i);
      if(!words.has(w))continue;
      const rest=solve(s.slice(i),parts+1);
      if(rest){const cand=[w,...rest];if(!best||cand.length<best.length)best=cand;}
    }
    memo[key]=best;return best;
  };
  const exact=solve(r,0);
  if(exact)return exact.map(cap).join(" ");
  const strong=["english","biology","chemistry","physics","academy","classes","education","school","college","news","times","mirror","focus","science","health","cricket","sports","travel","tuition","teachers","teacher","online","guide","notes","world","life","market","weather","railway","flight","hotel","jobs","shop","store","music","movies","games","exam","results","papers"];
  for(const suf of strong){
    if(r.endsWith(suf)&&r.length-suf.length>=4)return cap(r.slice(0,r.length-suf.length))+" "+cap(suf);
  }
  for(const pre of strong){
    if(r.startsWith(pre)&&r.length-pre.length>=4)return cap(pre)+" "+cap(r.slice(pre.length));
  }
  return"";
}
/*RS_SERP15_END*/
function rsSiteName(title,url,site){
  const{host}=rsHostParts(url,site);
  const root=rsRootLabel(host);
  const known={"youtube.com":"YouTube","youtu.be":"YouTube","facebook.com":"Facebook","instagram.com":"Instagram","tiktok.com":"TikTok","wikipedia.org":"Wikipedia","wikimedia.org":"Wikimedia","bbc.co.uk":"BBC","bbc.com":"BBC","rwphysics.com":"RW Physics","echem.lk":"Echem.lk","srilankacricket.lk":"Sri Lanka Cricket","github.com":"GitHub","linkedin.com":"LinkedIn","x.com":"X","twitter.com":"X","arxiv.org":"arXiv","sciencenotes.org":"Science Notes","livescience.com":"Live Science","nationalgeographic.org":"National Geographic","nationalgeographic.com":"National Geographic","ssec.si.edu":"SSEC","si.edu":"Smithsonian","sciencefocus.com":"Science Focus","khanacademy.org":"Khan Academy","britannica.com":"Britannica","adaderana.lk":"Ada Derana","hirunews.lk":"Hiru News","newsfirst.lk":"News First","dailymirror.lk":"Daily Mirror","sundaytimes.lk":"Sunday Times","economynext.com":"EconomyNext","newswire.lk":"NewsWire","themorning.lk":"The Morning","howstuffworks.com":"HowStuffWorks","smithsonianmag.com":"Smithsonian Magazine","thoughtco.com":"ThoughtCo","geeksforgeeks.org":"GeeksforGeeks","w3schools.com":"W3Schools","stackoverflow.com":"Stack Overflow","developer.mozilla.org":"MDN Web Docs","docs.python.org":"Python Docs","espncricinfo.com":"ESPNcricinfo","cricbuzz.com":"Cricbuzz","daraz.lk":"Daraz","ikman.lk":"ikman","kapruka.com":"Kapruka","pickme.lk":"PickMe","dialog.lk":"Dialog","mobitel.lk":"Mobitel","goldpricetoday.lk":"Gold Price Today","mackenzieenglish.lk":"Mackenzie English","rainbowenglish.lk":"Rainbow English","panthi.lk":"Panthi","esiphala.lk":"eSiphala","doenets.lk":"Doenets","moe.gov.lk":"Ministry of Education","ugc.ac.lk":"University Grants Commission","railway.gov.lk":"Sri Lanka Railways","ceb.lk":"Ceylon Electricity Board"}; /*RS_SERP15 brands*/
  for(const k in known){if(host===k||host.endsWith("."+k))return known[k];}
  /* a real publisher name passed as site (papers/Q&A sections), not an
     engine tag from load-more ("bing", "official-page", ...) */
  const s=String(site||"").trim();
  const engineTag=/^(bing|brave|searxng|commons|curated-lk|lk-index|research-index|official-(site|page|social|image)|page-image|wikipedia(-image)?|youtube)$/i;
  if(s&&!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(s)&&!engineTag.test(s)&&s.length<=40)return s;
  const compact=x=>String(x||"").toLowerCase().replace(/[^a-z0-9]/g,"");
  const rootC=compact(root);
  if(rootC.length>=3){
    const parts=String(title||"").split(/\s+[|\u2013\u2014]\s+|\s+-\s+/).map(x=>x.trim()).filter(Boolean);
    for(const part of[parts[parts.length-1],parts[0]]){
      if(!part||part.length>42)continue;
      const pc=compact(part);
      if(pc===rootC||(pc.startsWith(rootC)&&pc.length<=rootC.length+3))return part;
    }
  }
  if(!root)return host;
  const split=rsBrandSplit(root);if(split)return split; /*RS_SERP15*/
  return root.split(/[-_]+/).filter(Boolean).map(w=>(w.length<=3||(w.length<=4&&!/[aeiou]/i.test(w)))?w.toUpperCase():w.charAt(0).toUpperCase()+w.slice(1)).join(" ");
}
function rsCrumb(url,host){
  let parts=[];
  try{parts=new URL(url).pathname.split("/").filter(Boolean);}catch(e){}
  const clean=parts.map(x=>{
    let seg=x;try{seg=decodeURIComponent(x);}catch(e){}
    seg=seg.replace(/\.(html?|php|aspx?|jsp)$/i,"").replace(/^\d{5,}[-_]/,"");
    if(/^[a-z0-9]{6,}$/i.test(seg)&&/\d/.test(seg)&&/[a-z]/i.test(seg))return""; /* hash/id segment */
    if(/^\d+$/.test(seg))return"";
    seg=seg.replace(/[-_+]+/g," ").replace(/\s+/g," ").trim();
    const words=seg.split(" ");
    if(words.length>5)seg=words.slice(0,5).join(" ")+"\u2026";
    return seg;
  }).filter(Boolean).slice(0,3);
  return host+(clean.length?" \u203a "+clean.join(" \u203a "):"");
}
function rsResultDate(raw,now){
  const s=String(raw||"").trim();
  if(!s)return"";
  if(/\b(ago|yesterday|today)\b/i.test(s))return s.slice(0,24);
  const t=Date.parse(s);
  if(!isNaN(t)&&/\d{4}/.test(s)){
    const days=Math.floor((now||Date.now())/86400000)-Math.floor(t/86400000);
    if(days===0)return"Today";
    if(days===1)return"Yesterday";
    if(days>1&&days<=30)return days+" days ago";
    return new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric"}).format(new Date(t));
  }
  return s.slice(0,24);
}
function rsSitelinks(list,siteName){
  const seen=new Set(),out=[];
  for(const x of(list||[])){
    if(!x||!x.url)continue;
    let t=String(x.title||x.url).trim();
    const parts=t.split(/\s+[|\u2013\u2014]\s+/).map(y=>y.trim()).filter(Boolean);
    if(parts.length>1&&parts[0].length>=3)t=parts[0];
    if(siteName&&t.toLowerCase().endsWith(" - "+String(siteName).toLowerCase()))t=t.slice(0,t.length-siteName.length-3).trim();
    t=t.replace(/\s+/g," ").trim();
    const key=t.toLowerCase();
    if(!t||seen.has(key))continue;
    seen.add(key);out.push({title:t,url:x.url});
    if(out.length>=6)break;
  }
  return out;
}
function rsStatsText(total,hasMore){
  const secs=(typeof WEB_SECS!=="undefined"&&WEB_SECS>0)?" ("+(WEB_SECS<10?WEB_SECS.toFixed(2):WEB_SECS.toFixed(1))+" seconds)":"";
  const fresh=(typeof FRESH!=="undefined"&&FRESH)?" \u00b7 "+({pd:"past day",pw:"past week",pm:"past month",py:"past year"})[FRESH]:"";
  return tx("about")+" "+total+(hasMore?"+":"")+" "+tx("results")+secs+fresh;
}
/*RS_SERP14_END*/
function rcard(title,url,snip,site,extra){
  const[c,l]=trustOf(url);
  const{host,favHost}=rsHostParts(url,site);
  const crumb=rsCrumb(url,host);
  const siteName=rsSiteName(title,url,site);
  const date=extra&&extra.date?rsResultDate(extra.date):"";
  const sl=rsSitelinks(extra&&extra.sitelinks,siteName);
  const sitelinks=sl.length?`<div class="rc-sitelinks">${sl.map(x=>`<a href="${esc(x.url)}">${esc(x.title)}</a>`).join("")}</div>`:"";
  return `<article class="rc"><div class="rc-src"><img loading="lazy" decoding="async" width="18" height="18" alt="" src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(favHost)}&sz=32"><span class="rc-sitewrap"><span class="rc-site">${esc(siteName)}</span><span class="rc-crumb">${esc(crumb)}</span></span>${srcKind(url)?`<span class="tag kind">${esc(srcKind(url))}</span>`:""}${PF().shield?`<span class="tb tb-${c}" data-u="${esc(url)}" title="${esc(analyzeUrl(url).reasons.join(" · "))}">${l}</span>`:""}<button class="rc-bm" data-u="${esc(url)}" data-t="${esc(title)}" title="Save" aria-label="Save">${isBm(url)?"★":"☆"}</button></div><a class="rc-t" data-lvl="${c}" ${PF().newtab?'target="_blank" rel="noopener"':''} href="${esc(url)}">${esc(title)}</a><p class="rc-s">${date?`<span class="rc-date">${esc(date)} — </span>`:""}${snip}</p>${sitelinks}<div class="rc-fb"><button type="button" data-fb="up" data-u="${esc(url)}" aria-label="Helpful">👍</button><button type="button" data-fb="down" data-u="${esc(url)}" aria-label="Not helpful">👎</button><span class="mu fbmsg"></span></div><div class="rc-act"><button type="button" class="rc-later" data-u="${esc(url)}" data-t="${esc(title)}">🔖 Later</button><button type="button" class="rc-share" data-u="${esc(url)}" data-t="${esc(title)}">↗ Share</button><button type="button" class="rc-rep" data-u="${esc(url)}">🚩 Report</button></div></article>`}
function hostOf(u){try{return new URL(u).hostname.replace(/^www\./,"")}catch(e){return ""}}
function aiCard(q){
  const el=document.createElement("div");el.className="card aio";
  el.innerHTML=`<style>.aio .cite{text-decoration:none;color:var(--ac);font-size:11px}.aio .src-cards{display:flex;gap:8px;overflow-x:auto;padding:4px 0 8px}.aio .src-card{flex:0 0 150px;border:1px solid var(--bd);border-radius:12px;padding:8px 10px;text-decoration:none;color:var(--fg);background:var(--bg)}.aio .src-card b{display:block;font-size:12px;line-height:1.35;max-height:32px;overflow:hidden}.aio .src-card span{font-size:11px;color:var(--mu)}.aio .src-card img{width:14px;height:14px;border-radius:50%;vertical-align:-2px;margin-right:4px}.aio .fu-chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.aio .fu-chip{border:1px solid var(--bd);background:var(--bg);color:var(--fg);border-radius:999px;padding:5px 12px;font-size:12px;cursor:pointer}.aio .ai-note{font-size:11px;color:var(--mu);margin-top:6px}</style><div class="aih"><b>✨ AI Overview</b><span style="flex:1"></span><select class="ctl rl" aria-label="Response language">${aiOpt()}</select><button class="ib cp" title="Copy">📋</button><button class="ib sp" title="Read aloud">🔊</button></div><div class="thread"><div class="sk"></div><div class="sk" style="width:80%"></div><div class="sk" style="width:60%"></div></div><button class="more-btn" hidden>පෙන්වන්න / Show more ↓</button><div class="chips" aria-label="Sources"></div><div class="fu-chips" aria-label="Follow-up questions"></div><div class="ai-note"></div><div class="fu"><input placeholder="Ask a follow-up…" aria-label="Follow-up"><button class="btn pri">Ask</button></div>`;
  const th=el.querySelector(".thread"),rl=el.querySelector(".rl"),chips=el.querySelector(".chips"),more=el.querySelector(".more-btn");
  let last="",ll=UL==="auto"?"auto":UL;rl.value=ll;
  const fit=()=>{if(th.scrollHeight>260){th.classList.add("clip");more.hidden=false;more.textContent="පෙන්වන්න / Show more ↓"}else{th.classList.remove("clip");more.hidden=true}};
  more.onclick=()=>{const c=th.classList.toggle("clip");more.textContent=c?"පෙන්වන්න / Show more ↓":"අඩු කරන්න / Show less ↑"};
  let history=[];
  const run=async(question,first)=>{
    const lang=rl.value;if(!first)th.insertAdjacentHTML("beforeend",`<p class="q">${esc(question)}</p>`);
    const p=document.createElement("p");p.innerHTML='<span class="sk" style="display:block"></span>';th.appendChild(p);
    const ctx=history.length?`Previous question: ${history[history.length-1].q}\nPrevious answer: ${history[history.length-1].a.slice(0,500)}`:"";
    const r=await ask(question,lang,first?"":ctx);if(first){th.querySelectorAll(".sk").forEach(s=>s.remove());chips.innerHTML="";history=[]}
    last=r.text;history.push({q:question,a:r.text||""});
    const sources=(r.sources||r.results||[]).filter(x=>x&&(x.url||x.link)).slice(0,6);
    p.innerHTML=(r.img?`<img src="${esc(r.img)}" alt="" style="float:right;max-width:120px;border-radius:10px;margin:0 0 6px 10px">`:"")+citeHtml(r.text,sources)+(r.src&&r.src!=="AI"?` <span class="mu">— ${esc(r.src)}${r.url?` · <a target="_blank" rel="noopener" href="${esc(r.url)}">source</a>`:""}</span>`:"");
    if(sources.length){
      chips.innerHTML=`<div class="src-cards">${sources.map((x,i)=>{const h=x.host||hostOf(x.url||x.link);return `<a class="src-card" target="_blank" rel="noopener" href="${esc(x.url||x.link)}"><span><img loading="lazy" decoding="async" alt="" src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(h)}&sz=32">${esc(h)} · [${i+1}]</span><b>${esc(x.title||h)}</b></a>`}).join("")}</div>`;
    }
    const fu=el.querySelector(".fu-chips");
    if(fu&&(r.followups||[]).length){
      fu.innerHTML=r.followups.slice(0,4).map(f=>`<button type="button" class="fu-chip">${esc(f)}</button>`).join("");
      fu.querySelectorAll(".fu-chip").forEach(b=>b.onclick=()=>run(b.textContent,false));
    }
    const note=el.querySelector(".ai-note");if(note&&r.disclaimer)note.textContent=r.disclaimer;
    fit();
  };
  run(q,true);rl.onchange=()=>{th.innerHTML="";chips.innerHTML="";run(q,true)};
  el.querySelector(".cp").onclick=()=>navigator.clipboard?.writeText(th.innerText);
  el.querySelector(".sp").onclick=()=>speak(last,rl.value==="auto"?detect(q):rl.value);
  const fi=el.querySelector(".fu input"),go=()=>{const v=fi.value.trim();if(v){fi.value="";run(v,false)}};
  el.querySelector(".fu button").onclick=go;fi.onkeydown=e=>{if(e.key==="Enter")go()};return el;
}

async function webRes(w,q){
  const k=Q,l=detect(q);
  window.WEB_SUMMARY=null;window.WEB_ENTITY=null;window.WEB_RELATED=[]; /*RS_SERP16 stale-clear*/
  const safeParam=SEC.safeSearch?"&safe=active":"";
  w.innerHTML=`<div class="card rs-also" style="display:none"><h3>Also search on</h3><div class="mu"><a target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(q)}${safeParam}">Google</a> · <a target="_blank" rel="noopener" href="https://duckduckgo.com/?q=${encodeURIComponent(q)}">DuckDuckGo</a> · <a target="_blank" rel="noopener" href="https://www.bing.com/search?q=${encodeURIComponent(q)}">Bing</a></div></div>`;
  const updBox=document.createElement("div");updBox.className="upd";
  updBox.innerHTML=`<span>${esc(tx("updated"))} ${new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</span> <button class="lnk" data-act="refresh-search" type="button">↻ ${esc(tx("refresh"))}</button>`;
  w.appendChild(updBox);
  const imgBox=document.createElement("div");imgBox.className="img-strip";w.appendChild(imgBox);
  const vBox=document.createElement("div");vBox.className="vid-strip";w.appendChild(vBox);
  const nBox=document.createElement("div");nBox.className="news-strip";w.appendChild(nBox);
  if(AI_WORKER_URL&&!AI_WORKER_URL.includes("PASTE_")&&/\b(news|today|breaking|cricket|football|match|election|live score)\b/i.test(q)){
    gj(`${AI_WORKER_URL}?type=news&q=${encodeURIComponent(q)}`).then(d=>{
      if(k!==Q)return;const rs=rsOpFilter(d.results||[],q).slice(0,5);if(!rs.length)return;
      nBox.innerHTML=`<div class="img-h">📰 Top stories</div>`+rs.map(x=>`<article class="rc"><a class="rc-t" target="_blank" rel="noopener" href="${esc(x.url)}">${esc(x.title||x.url)}</a><p class="rc-s">${x.date?`<span class="rc-date">${esc(rsResultDate(x.date))} — </span>`:""}${esc(x.snippet||"")}</p><div class="mu" style="font-size:12px">${esc(x.source||"")}</div>${x.thumb?`<img loading="lazy" decoding="async" alt="" src="${esc(x.thumb)}" style="max-width:220px;border-radius:10px;margin-top:6px">`:""}</article>`).join("");
    }).catch(()=>{});
  }
  const pBox=document.createElement("div");pBox.className="img-strip";w.appendChild(pBox);
  const qBox=document.createElement("div");qBox.className="img-strip";w.appendChild(qBox);
  if(AI_WORKER_URL&&!AI_WORKER_URL.includes("PASTE_")){
    const section=(type,title,box)=>gj(`${AI_WORKER_URL}?type=${type}&q=${encodeURIComponent(q)}`).then(d=>{
      if(k!==Q)return;const rs=(d.results||[]).slice(0,5);
      if(rs.length)box.innerHTML=`<div class="img-h">${title}</div>`+rs.map(x=>rcard(x.title||x.url,x.url,esc(x.snippet||""),x.source||null)).join("");
    }).catch(()=>{});
    if(/\b(research|paper|papers|journal|study|thesis|arxiv|doi|physics|chemistry|biology|medicine|quantum|theorem|equation)\b/i.test(q)&&!/past papers|tuition|classes/i.test(q))
      section("papers","Research papers",pBox);
    if(/\b(how|error|code|python|javascript|java|css|html|sql|react|node|linux|git|api|bug|install|exception)\b/i.test(q))
      section("qa","Q&amp;A",qBox);
  }

  fetchLiveVideos(q).then(items=>{
    if(k!==Q)return;const vs=(items||[]).slice(0,4);if(!vs.length)return;
    vBox.innerHTML=`<div class="img-h">Videos</div><div class="vid-row">${vs.map(v=>`<a class="vid-card" href="${esc(v.url||"")}" target="_blank" rel="noopener"><img loading="lazy" decoding="async" alt="" src="${esc(v.thumb||"")}"><span>${esc(v.title||"")}</span></a>`).join("")}</div>`;
  }).catch(()=>{});

  if(AI_WORKER_URL&&!AI_WORKER_URL.includes("PASTE_")){
    gj(`${AI_WORKER_URL}?type=images&q=${encodeURIComponent(q)}&safe=${encodeURIComponent(PF().safe)}`).then(d=>{
      if(k!==Q)return;const rs=(d.results||[]).slice(0,36);
      if(rs.length)imgBox.innerHTML=`<div class="img-h">Images</div><div class="img-row">${rs.map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener"><img loading="lazy" decoding="async" alt="${esc(x.title||"")}" src="${esc(x.thumb)}"></a>`).join("")}</div>`;
    }).catch(()=>{});
  }
  const qaBox=document.createElement("div");qaBox.className="qa-box";w.appendChild(qaBox);
  document.dispatchEvent(new CustomEvent("rs:results",{detail:{q,box:qaBox}}));
  const webBox=document.createElement("div");webBox.className="web-results";webBox.setAttribute("aria-busy","true");webBox.innerHTML='<div class="rs-skel" role="status" aria-label="Searching"><div class="mu" style="margin:8px 0">සොයමින්… Searching…</div>'+'<div class="sk" style="height:74px"></div><div class="sk" style="height:74px;width:92%"></div><div class="sk" style="height:74px;width:84%"></div></div>';w.appendChild(webBox);w.insertBefore(webBox,imgBox);let webDone=null; /*RS_SERP15 results first*/
  if(AI_WORKER_URL&&!AI_WORKER_URL.includes("PASTE_")){
    const rsT0=performance.now();webDone=gj(`${AI_WORKER_URL}?type=web&q=${encodeURIComponent(q)}&country=${encodeURIComponent(PF().region)}&safe=${encodeURIComponent(PF().safe)}${window.RS_EXACT===q?"&exact=1":""}${FRESH?"&fresh="+encodeURIComponent(FRESH):""}`,25000).then /*RS_LK15 web timeout: 6s abort lost curated LK cards, Wikipedia junk replaced them*/(async d=>{WEB_SECS=(performance.now()-rsT0)/1000;
      if(k!==Q)return;const rs=(d.results||[]).slice(0,80);await window.rsYield();if(k!==Q)return;webBox.removeAttribute("aria-busy");if(!rs.length){webBox.innerHTML="";const also=w.querySelector(".rs-also");if(also)also.style.display="";} /*RS_SERP15 empty fallback*/
      if(rs.length){WEB_RS=sortWeb(rsDedupeResults(rs),q);WEB_PAGE=1;WEB_HAS_MORE=!!d.hasMore;window.WEB_SUMMARY=d.summary||null;window.WEB_ENTITY=d.entity||null;window.WEB_RELATED=d.related||[];webBox.dataset.k=String(k);renderWebPage(webBox);document.querySelectorAll(".rs-nohits").forEach(el=>el.remove());const also=w.querySelector(".rs-also");if(also){also.style.display="";w.appendChild(also);}} /*RS_SERP15 also-search footer*/
      /* Google spelling banner: results are for the corrected query, with
         a "Search instead for" escape back to the exact typed words. */
      if(d.correction&&d.correction.corrected){const c=d.correction;
        webBox.insertAdjacentHTML("afterbegin",`<div class="dym-bar rs-correction" style="margin:6px 0 14px"><div><span class="dym-label">Showing results for:</span> <a href="#" data-q="${esc(c.corrected)}" class="dym-link"><em>${esc(c.corrected)}</em></a></div><div style="font-size:14px;margin-top:2px">Search instead for: <a href="#" data-exact="${esc(c.original||q)}" class="dym-link"><em>${esc(c.original||q)}</em></a></div></div>`);}
applySafety();
    }).catch(()=>{webBox.removeAttribute("aria-busy");if(!webBox.querySelector(".rc")){webBox.innerHTML="";const also=w.querySelector(".rs-also");if(also)also.style.display="";}}); /*RS_SERP15 error fallback*/
  }
  w.onclick=e=>{const ex=e.target.closest("a[data-exact]");if(ex){e.preventDefault();window.RS_EXACT=ex.dataset.exact;$("#q2").value=ex.dataset.exact;doSearch(ex.dataset.exact);return;}const a=e.target.closest("a[data-q]");if(a){e.preventDefault();window.RS_EXACT="";$("#q2").value=a.dataset.q;doSearch(a.dataset.q);}};
  const ls=[...new Set([l,UL==="auto"?"":UL,"en"].filter(Boolean))].slice(0,3);
  const wikiQ=q.replace(/(?:^|\s)-?\b(site|filetype|intitle|inurl|after|before):\S+/gi," ").replace(/(?:^|\s)-[a-z0-9]+/gi," ").replace(/\s+/g," ").trim()||q;
  const rs=rsWikiAllowed(q)?await Promise.all(ls.map(async lg=>{const sq=(lg==="si"&&l==="en")?sing(wikiQ):wikiQ;try{const d=await gj(`https://${lg}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(sq)}&srlimit=6&srinfo=suggestion&format=json&origin=*`);return{lg,h:d.query.search||[],sg:d.query.searchinfo?.suggestion}}catch(e){return{lg,h:[]}}})):[{lg:"en",h:[]}];
  if(k!==Q)return;
  const noHits=rs.every(r=>!r.h.length);const sg=noHits?rs.map(r=>r.sg).find(Boolean):null;
  if(sg)w.insertAdjacentHTML("beforeend",`<div class="card">Did you mean: <a href="#" data-q="${esc(sg)}"><b>${esc(sg)}</b></a>?</div>`);
  const seen=new Set(),out=[];for(let n=0;n<6;n++)rs.forEach(r=>{const h=r.h[n];if(h&&!seen.has(h.title.toLowerCase())){seen.add(h.title.toLowerCase());out.push([r.lg,h])}});
  const appendWiki=()=>{
    if(k!==Q)return;
    const have=new Set((typeof WEB_RS!=="undefined"?WEB_RS:[]).map(x=>rsCanonUrl(x.url)));
    const fresh=out.filter(([lg,h])=>!have.has(rsCanonUrl(`https://${lg}.wikipedia.org/wiki/${h.title.replace(/ /g,"_")}`)));
    const webCards=webBox.querySelectorAll(":scope > .rc").length;
    const rsTok=q.toLowerCase().split(/[^a-z0-9\u0D80-\u0DFF\u0B80-\u0BFF]+/).filter(x=>x.length>=3&&!["sri","lanka","teacher","teachers","classes","class","tuition","online","best","the","for","and"].includes(x)); /*RS_LK15 wiki junk gate*/
    const freshRel=rsTok.length?fresh.filter(([lg,h])=>rsTok.some(x=>(h.title+" "+(h.snippet||"")).toLowerCase().includes(x))):fresh;
    const take=freshRel.slice(0,webCards?4:PF().cnt);
    if(take.length){
      const html=take.map(([lg,h])=>rcard(h.title,`https://${lg}.wikipedia.org/wiki/${encodeURIComponent(h.title.replace(/ /g,"_"))}`,h.snippet.replace(/<(?!\/?span)[^>]*>/g,"")+"…",`${lg}.wikipedia.org`)).join("");
      if(webCards){
        const bar=webBox.querySelector(".rs-pages,.rsr-loadmore,.rsbot-bar");
        if(bar)bar.insertAdjacentHTML("beforebegin",html);else webBox.insertAdjacentHTML("beforeend",html);
        const st=webBox.querySelector(".stats");
        if(st)st.textContent=rsStatsText(WEB_RS.length+take.length,WEB_HAS_MORE);
      }else w.insertAdjacentHTML("beforeend",html);
    }else if(!document.querySelector(".web-results .rc")&&!document.querySelector(".rs-nohits")){
      w.insertAdjacentHTML("beforeend",`<div class="card mu rs-nohits">ප්‍රතිඵල හමු වුණේ නැහැ. වචන වෙනස් කර නැවත උත්සාහ කරන්න.</div>`);
    }
  };
  if(webDone)webDone.then(appendWiki,appendWiki);else appendWiki();
  {const rb=document.createElement("div");rb.className="related";w.appendChild(rb);
   Promise.allSettled([
     gj(`https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(q)}&limit=8&namespace=0&format=json&origin=*`),
     (AI_WORKER_URL&&!AI_WORKER_URL.includes("PASTE_"))?gj(`${AI_WORKER_URL}?type=suggest&q=${encodeURIComponent(q)}`):Promise.reject(new Error("no worker")),
   ]).then(([wiki,sug])=>{
     if(k!==Q)return;
     const t=[...new Set([...((sug.status==="fulfilled"&&sug.value.suggestions)||[]),...(window.WEB_RELATED||[]),...((wiki.status==="fulfilled"&&wiki.value[1])||[])])]
       .filter(x=>x&&x.toLowerCase()!==q.toLowerCase()).slice(0,8);
     if(t.length)rb.innerHTML=`<div class="rel-h">Related searches</div><div class="rel-g">${t.map(x=>`<a href="#" data-q="${esc(x)}">${esc(x)}</a>`).join("")}</div>`;
   }).catch(()=>{})}
  if(/\b(how|error|code|python|javascript|java|css|html|sql|react|node|linux|git|api|bug|install|exception)\b/i.test(q)){try{const d=await gj(`https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&q=${encodeURIComponent(q)}&site=stackoverflow&pagesize=4`);if(k!==Q||!d.items?.length)return;const dc=x=>new DOMParser().parseFromString(x,"text/html").body.textContent;w.insertAdjacentHTML("beforeend",`<div class="card"><h3>💻 Q&amp;A</h3>${d.items.map(i=>`<div style="margin:8px 0"><a target="_blank" rel="noopener" href="${esc(i.link)}">${esc(dc(i.title))}</a> <span class="mu">· ${i.answer_count} answers${i.is_answered?" ✓":""}</span></div>`).join("")}</div>`)}catch(e){}}
}

const bigC=(t,s)=>`<div class="card"><div class="mu">${esc(s)}</div><div style="font-size:28px;font-weight:700">${t}</div></div>`;
async function geo(n){const d=await gj(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(n)}&count=1`);return d.results?.[0]}
async function intent(q){
  const s=q.trim();let m;
  try{
    if(m=s.match(/^([\d.,]*)\s*([a-z]{3})\s*(?:to|in|->|=)\s*([a-z]{3})$/i)){
      const a=parseFloat((m[1]||"1").replace(/,/g,""))||1,f=m[2].toUpperCase(),t2=m[3].toUpperCase();
      if(RATES[f]&&RATES[t2])return bigC(`${a.toLocaleString()} ${f} = ${(a*RATES[t2]/RATES[f]).toLocaleString(undefined,{maximumFractionDigits:2})} ${t2}`,"Currency converter");
    }
    if(m=s.match(/^([\d.]+)\s*([a-z]+)\s+(?:to|in)\s+([a-z]+)$/i)){
      const r=convertUnit(parseFloat(m[1]),m[2],m[3]);
      if(r)return bigC(`${m[1]} ${esc(m[2])} = ${esc(r)}`,"Unit converter");
    }
    if(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s)||/^color\s*picker$/i.test(s)){
      const hex=/^#/.test(s)?s:"#4f46e5";
      return`<div class="card"><div class="mu">Color Picker</div><div class="row"><input type="color" value="${esc(hex)}" oninput="this.nextElementSibling.textContent=this.value" style="width:52px;height:40px;border:0;background:none"><b>${esc(hex)}</b></div></div>`;
    }
    if(/^(generate\s+)?(strong\s+)?password$/i.test(s)){
      return bigC(`<span style="font-family:monospace">${esc(genPass(16))}</span> <button class="btn" style="font-size:13px" onclick="navigator.clipboard?.writeText(this.previousElementSibling.textContent)">📋 Copy</button>`,"Strong Password (Local)");
    }
    if(m=s.match(/^qr\s+(.+)$/i)){
      const u=`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(m[1].trim())}`;
      return`<div class="card"><div class="mu">QR Code for ${esc(m[1].trim())}</div><img src="${u}" alt="QR" style="width:160px;height:160px;border-radius:10px;background:#fff;padding:6px;margin-top:8px"></div>`;
    }
    if(m=s.match(/^(?:define|meaning of|what is the meaning of)\s+([a-z' -]+)$/i)||s.match(/^([a-z'-]+)\s+meaning$/i)){
      const d=(await gj("https://api.dictionaryapi.dev/api/v2/entries/en/"+encodeURIComponent(m[1].trim())))[0];
      return`<div class="card"><div class="mu">Dictionary</div><h3>${esc(d.word)} <span class="mu">${esc(d.phonetic||"")}</span></h3>${d.meanings.slice(0,3).map(x=>`<p><i>${esc(x.partOfSpeech)}</i> — ${esc(x.definitions[0].definition)}</p>`).join("")}</div>`;
    }
    if(m=s.match(/^weather(?:\s+in)?\s*(.*)$/i)||s.match(/^(.+?)\s+weather$/i)){
      const g=await geo((m[1]||"").trim()||"Colombo");
      if(g){const d=await gj(`https://api.open-meteo.com/v1/forecast?latitude=${g.latitude}&longitude=${g.longitude}&current_weather=true&daily=temperature_2m_max,temperature_2m_min&timezone=auto`);return bigC(`⛅ ${Math.round(d.current_weather.temperature)}°C <span class="mu" style="font-size:14px">wind ${d.current_weather.windspeed} km/h · today ${Math.round(d.daily.temperature_2m_min[0])}–${Math.round(d.daily.temperature_2m_max[0])}°C</span>`,"Weather · "+esc(g.name+", "+(g.country||"")));}
    }
    if(m=s.match(/^(?:current\s+)?time(?:\s+in)?\s+(.+)$/i)||s.match(/^(.+?)\s+time$/i)){
      const g=await geo(m[1].trim());
      if(g)return bigC(new Intl.DateTimeFormat([],{timeZone:g.timezone,dateStyle:"full",timeStyle:"short"}).format(new Date()),"Time in "+esc(g.name));
    }
  }catch(e){}
  return"";
}

setInterval(()=>{if(document.hidden)return;document.querySelectorAll(".vid-item").forEach(el=>{const t2=el.dataset.time,d=el.querySelector(".vid-date");if(t2&&d)d.textContent=relTime(+t2,uiLang());});},6e4);

/* ---------- Feed ---------- */
async function news(rss){try{const d=await gj("https://api.rss2json.com/v1/api.json?rss_url="+encodeURIComponent(rss));if(!d.items?.length)return"";return d.items.slice(0,9).map(i=>`<div class="card"><h3 style="font-size:15px"><a target="_blank" rel="noopener" href="${esc(i.link)}">${esc(i.title)}</a></h3><div class="mu">${esc(new Date(i.pubDate).toLocaleDateString())}</div></div>`).join("")}catch(e){return""}}
const FB=(a)=>a.map(x=>`<div class="card"><h3 style="font-size:15px"><a target="_blank" rel="noopener" href="${x[1]}">${x[0]}</a></h3><div class="mu">Live headlines unavailable — open site</div></div>`).join("");
const NS=[["Ada Derana","https://www.adaderana.lk/rss.php","adaderana.lk"],["අද දෙරණ","https://sinhala.adaderana.lk/rss.php","sinhala.adaderana.lk"],["Hiru News","https://www.hirunews.lk/rss/english.xml","hirunews.lk"],["Newsfirst","https://english.newsfirst.lk/feed","newsfirst.lk"],["Daily Mirror","https://www.dailymirror.lk/RSS_Feeds/breaking-news/108","dailymirror.lk"],["All Sri Lanka","https://news.google.com/rss/search?q=Sri+Lanka&hl=en-LK&gl=LK&ceid=LK:en",""]];
let NI=0;
const gn=h=>"https://news.google.com/rss/search?q="+encodeURIComponent("site:"+h+" when:2d")+"&hl=en-LK&gl=LK&ceid=LK:en";
const ago=d=>{const m=(Date.now()-new Date(String(d).replace(" ","T")+"Z"))/6e4;return isNaN(m)||m<0?"":m<60?Math.max(1,m|0)+" min ago":m<1440?(m/60|0)+" h ago":(m/1440|0)+" d ago"};
const nf=async u=>{try{return(await gj("https://api.rss2json.com/v1/api.json?rss_url="+encodeURIComponent(u))).items||[]}catch(e){return[]}};
function nchips(){$("#nc").innerHTML=NS.map((x,i)=>`<button class="ctl" data-i="${i}" style="${i==NI?"border-color:var(--ac);color:var(--ac);font-weight:600":""}">${esc(x[0])}</button>`).join("")}
async function loadNews(){const x=NS[NI];nchips();$("#nSL").innerHTML='<div class="sk"></div>';let it=await nf(x[1]);if(!it.length&&x[2])it=await nf(gn(x[2]));
$("#nSL").innerHTML=it.length?it.slice(0,12).map(i=>{const im=i.thumbnail||i.enclosure?.link||"";return`<div class="card">${/^https?:/.test(im)?`<img loading="lazy" decoding="async" src="${esc(im)}" alt="" style="width:100%;height:110px;object-fit:cover;border-radius:10px;margin-bottom:8px" onerror="this.remove()">`:""}<h3 style="font-size:15px"><a target="_blank" rel="noopener" href="${esc(i.link)}">${esc(i.title)}</a></h3><div class="mu">${esc(x[0])} · ${ago(i.pubDate)}</div></div>`}).join(""):FB([[x[0],"https://"+(x[2]||"news.google.com")]]);
$("#nt").textContent="· updated "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}
$("#nc").onclick=e=>{const b=e.target.closest("button");if(b){NI=+b.dataset.i;loadNews()}};$("#nr").onclick=loadNews;
setInterval(()=>{if(!document.hidden)loadNews();},3e5);document.addEventListener("visibilitychange",()=>{if(!document.hidden)loadNews()});
if(/^https?:$/.test(location.protocol))rsIdle(()=>fetch("data.json?"+Date.now()).then(r=>r.ok?r.json():Promise.reject()).then(d=>{Object.assign(MARKET,d.market||{});if(d.updated)$("#mu").textContent="(updated "+d.updated+")";mkt()}).catch(()=>{}));
function csv(t){const r=[];let w=[],c="",q=false;for(let i=0;i<t.length;i++){const h=t[i];if(q){if(h=='"'){if(t[i+1]=='"'){c+='"';i++}else q=false}else c+=h}else if(h=='"')q=true;else if(h==","){w.push(c);c=""}else if(h=="\n"||h=="\r"){if(h=="\r"&&t[i+1]=="\n")i++;w.push(c);r.push(w);w=[];c=""}else c+=h}if(c||w.length){w.push(c);r.push(w)}return r}
const sheet=async n=>{if(!GOOGLE_SHEET_ID)return null;try{const r=await fetch(`https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(n)}`);if(!r.ok)return null;return csv(await r.text()).slice(1).filter(x=>x.some(v=>v.trim()))}catch(e){return null}};
const G0=G.length,NS0=NS.length;
async function syncSheet(){if(!GOOGLE_SHEET_ID)return;
const m=await sheet("Market");if(m){m.forEach(([k,v])=>{k=(k||"").trim();if(k=="updated")$("#mu").textContent="(updated "+v+")";else if(k)MARKET[k]=v});mkt()}
const g=await sheet("Gov");if(g){G.length=G0;g.forEach(r=>{const c=(r[0]||"").trim().toLowerCase();if(!c||!r[2])return;if(!CN[c])CN[c]=[c.toUpperCase(),"🌐",c];G.push([c,r[1]||r[2],r[2].trim(),r[3]||""])})}
const n=await sheet("News");if(n){NS.length=NS0;n.forEach(r=>{if(r[0]&&(r[1]||r[2]))NS.push([r[0],r[1]||gn(r[2]),r[2]||""])});nchips()}
const o=await sheet("Notice");const b=$("#nb");if(o&&o[0]&&o[0][0].trim()){b.textContent=o[0][0];b.style.display="block"}else b.style.display="none"}
rsIdle(syncSheet);setInterval(()=>{if(!document.hidden)syncSheet();},18e5);
lazyStart(document.getElementById("feed")||document.body,loadNews);
lazyStart(document.getElementById("nW")||document.body,async()=>{$("#nW").innerHTML=await news("https://feeds.bbci.co.uk/news/world/rss.xml")||FB([["BBC World","https://www.bbc.com/news/world"],["Reuters","https://www.reuters.com/world/"],["Al Jazeera","https://www.aljazeera.com"]])});
function mkt(){const L=[["💵 USD/LKR",RATES.LKR.toFixed(2)],["🥇 Gold 22K",MARKET.gold22],["🥇 Gold 24K",MARKET.gold24],["⛽ Petrol 92",MARKET.petrol92],["⛽ Petrol 95",MARKET.petrol95],["🛢 Auto Diesel",MARKET.diesel],["🛢 Super Diesel",MARKET.superdiesel],["🛢 Kerosene",MARKET.kerosene]].filter(x=>x[1]);$("#mk").innerHTML=L.map(m=>`<div class="card"><div class="mu">${m[0]}</div><div style="font-size:19px;font-weight:700">${esc(m[1])}</div></div>`).join("")}mkt();
$("#dl").innerHTML=[["🛍️","Daraz Mega Deals","Electronics, fashion, home",AFF.daraz],["📦","AliExpress Picks","Global gadgets, direct shipping",AFF.ali],["🏨","Booking.com Sri Lanka","Hotels, villas, beach stays",AFF.booking]].map(d=>`<div class="card"><div style="font-size:34px">${d[0]}</div><h3>${d[1]}</h3><p class="mu">${d[2]}</p><a class="btn pri" style="display:inline-block;text-decoration:none" target="_blank" rel="noopener sponsored" href="${d[3]}">View deals</a><div class="mu" style="font-size:11px;margin-top:6px">Affiliate link</div></div>`).join("");

/* ---------- Legal ---------- */
const LG={about:["About Us","<p>RESearch (Rawana) is a multilingual AI search experience built for Sri Lanka and the world. It combines instant answers, Safe Shield link protection, custom &amp; heritage themes, web results, videos, books, news, images, maps and everyday tools in one fast, uncluttered app.</p>"],
privacy:["Privacy Policy","<p><b>What we store:</b> your search history, shortcuts, notes, themes, Safe Shield stats and language are saved only in your browser (localStorage). We do not send them to our servers.</p><p><b>Third parties:</b> queries are sent to services you use through the page (Wikipedia, DuckDuckGo, Dailymotion, OpenLibrary, Google Programmable Search, our AI worker, weather and currency APIs). Tracking codes are automatically stripped from outbound links when Safe Shield is enabled.</p><p><b>Your choices:</b> clear your browser data to remove all local information.</p>"],
terms:["Terms of Service","<p>RESearch is provided “as is”. AI and instant answers may be inaccurate; verify important information, especially medical, legal and financial. Safe Shield provides web-level link analysis and does not replace your device's operating system security. Market data is indicative.</p>"],
contact:["Contact Us",`<p>Questions, takedown requests or partnerships? Email <b>${SITE_EMAIL}</b>.</p>`]};
document.querySelector("footer").onclick=e=>{const b=e.target.closest("button");if(b)openM(LG[b.dataset.l][0],LG[b.dataset.l][1])};

/* ---------- Handle URL Params / PWA Shortcuts / Android Share Target ---------- */
(()=>{
  const sp=new URLSearchParams(location.search);
  const qP=sp.get("q"),tabP=sp.get("tab"),toolP=sp.get("tool"),urlP=sp.get("url")||sp.get("text");
  if(toolP==="shield")shieldApp();
  else if(toolP==="themes")themeApp();
  else if(urlP&&/https?:\/\//i.test(urlP)){const m=urlP.match(/https?:\/\/\S+/i);if(m)shieldApp(m[0]);}
  else if(qP){$("#q").value=qP;doSearch(qP,tabP||"all");}
  else if(tabP==="ai"){$("#q").focus();}
})();


/* ===== v95: Read later, share, report, accessibility, offline notice ===== */
(function(){
  const LATER="rs_later", REPORTS="rs_reports";
  const toast=(m)=>{let t=document.getElementById("rs-toast");if(!t){t=document.createElement("div");t.id="rs-toast";t.setAttribute("role","status");t.className="rs-toast";document.body.appendChild(t);}t.textContent=m;t.classList.add("on");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("on"),2200);};
  const copy=(s)=>{try{navigator.clipboard?.writeText(s);}catch(e){}};

  // Delegated handlers for result card buttons
  document.addEventListener("click",async e=>{
    const b=e.target.closest(".rc-later,.rc-share,.rc-rep");if(!b)return;
    e.preventDefault();
    const u=b.dataset.u,t=b.dataset.t||u;
    if(b.classList.contains("rc-later")){
      const list=RS.get(LATER,[]);
      if(list.some(x=>x.u===u)){toast("Already in Read later");return;}
      list.unshift({u,t,at:Date.now()});RS.set(LATER,list.slice(0,200));
      b.textContent="✓ Saved";toast("Read later ලෙස සුරැකුණා");
    }else if(b.classList.contains("rc-share")){
      if(navigator.share){try{await navigator.share({title:t,url:u});}catch(err){}}
      else{copy(u);toast("Link copy කළා");}
    }else{
      const list=RS.get(REPORTS,[]);
      list.unshift({u,at:Date.now()});RS.set(REPORTS,list.slice(0,200));
      b.textContent="✓ Reported";toast("වාර්තාව සුරැකුණා. ස්තුතියි.");
      const api=(window.RS_CONFIG?.postsApi||"").replace(/\/$/,"");
      if(api){fetch(api+"/report/link",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({u,t})}).catch(()=>{});}
    }
  });

  // Read later list (opened from settings-free button in the header menu area)
  window.openLater=function(){
    const a=RS.get(LATER,[]);
    const html=a.length?a.map((x,i)=>`<div class="rc"><a class="rc-t" target="_blank" rel="noopener" href="${esc(x.u)}">${esc(x.t||x.u)}</a><div class="mu">${esc(x.u)}</div><button type="button" class="later-rm" data-i="${i}">🗑 Remove</button></div>`).join(""):`<p class="mu">Read later list හිස්ය.</p>`;
    openM("🔖 Read later",html);
  };
  document.addEventListener("click",e=>{
    const r=e.target.closest(".later-rm");if(!r)return;
    const list=RS.get(LATER,[]);list.splice(+r.dataset.i,1);RS.set(LATER,list);openLater();
  });

  // Accessibility: text size and high contrast, stored locally
  const A11Y="rs_a11y";
  function a11yApply(){
    const s=RS.get(A11Y,{fs:1,hc:false});
    document.documentElement.style.setProperty("--rs-fs",String(s.fs));
    document.documentElement.classList.toggle("rs-hc",!!s.hc);
  }
  window.openA11y=function(){
    const s=RS.get(A11Y,{fs:1,hc:false});
    openM("Aa Accessibility",`
      <div class="a11y-row"><span>Text size</span>
        <button type="button" data-a="smaller">A−</button>
        <span class="mu" id="a11y-fs">${Math.round(s.fs*100)}%</span>
        <button type="button" data-a="bigger">A+</button></div>
      <div class="a11y-row"><label><input type="checkbox" id="a11y-hc" ${s.hc?"checked":""}> High contrast</label></div>
      <p class="mu">මේ සැකසුම් ඔයාගේ device එකේ විතරක් සුරැකෙනවා.</p>`);
    $("#mbd").onclick=ev=>{
      const bt=ev.target.closest("[data-a]");if(!bt)return;
      const cur=RS.get(A11Y,{fs:1,hc:false});
      cur.fs=Math.min(1.5,Math.max(0.85,+(cur.fs+(bt.dataset.a==="bigger"?0.1:-0.1)).toFixed(2)));
      RS.set(A11Y,cur);a11yApply();$("#a11y-fs").textContent=Math.round(cur.fs*100)+"%";
    };
    $("#a11y-hc").onchange=ev=>{const cur=RS.get(A11Y,{fs:1,hc:false});cur.hc=ev.target.checked;RS.set(A11Y,cur);a11yApply();};
  };
  a11yApply();

  // Floating shortcut buttons for the new features
  const fab=document.createElement("div");fab.className="rs-fab";
  fab.innerHTML='<button type="button" aria-label="Accessibility" title="Accessibility" onclick="openA11y()">Aa</button>';
  document.body.appendChild(fab);

  // Offline notice
  const off=()=>toast(navigator.onLine?"ඉන්ටර්නෙට් ආපසු ලැබුණා":"Offline: cache කළ පිටු පමණක් පෙන්වයි");
  window.addEventListener("online",off);window.addEventListener("offline",off);
})();

/* ===== v95: accessibility labels, offline banner, last-results snapshot ===== */
(function(){
  // 1) Accessibility: every button without a name gets one from its visible text or title
  function labelButtons(root){
    (root||document).querySelectorAll("button:not([aria-label])").forEach(b=>{
      const t=(b.textContent||"").replace(/\s+/g," ").trim();
      if(t)b.setAttribute("aria-label",t);
      else if(b.title)b.setAttribute("aria-label",b.title);
    });
  }
  labelButtons();
  const qi=document.getElementById("q");
  if(qi&&!qi.getAttribute("aria-label"))qi.setAttribute("aria-label","Search");
  new MutationObserver(ms=>{ms.forEach(m=>m.addedNodes.forEach(n=>{
    if(n.nodeType!==1)return;
    if(n.tagName==="BUTTON")labelButtons(n.parentNode);else labelButtons(n);
  }));}).observe(document.body,{childList:true,subtree:true});

  // 2) Offline banner
  const banner=document.createElement("div");
  banner.id="rs-offline";banner.setAttribute("role","status");
  banner.style.cssText="display:none;position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#b45309;color:#fff;text-align:center;padding:8px;font-size:14px";
  banner.textContent="📴 ඔෆ්ලයින්. සුරැකි දේවල් සහ අවසන් සෙවීමේ ප්‍රතිඵල පමණක් පෙන්වයි.";
  document.body.appendChild(banner);
  const syncNet=()=>{banner.style.display=navigator.onLine?"none":"block";};
  window.addEventListener("online",syncNet);window.addEventListener("offline",syncNet);syncNet();

  // 3) Last-results snapshot, so the most recent search can be shown offline
  const SNAP="rs_snap";
  // Only the results list is saved. The header (search box, nav) holds live event handlers,
  // so it must never be rebuilt from HTML.
  window.saveSnapshot=function(q){
    const r=document.getElementById("res");if(!r)return;
    const box=document.getElementById("rs-snap-box");
    const clone=document.createElement("div");
    [...r.children].forEach(c=>{if(!c.classList.contains("rh")&&c.id!=="rs-snap-box")clone.appendChild(c.cloneNode(true));});
    const html=clone.innerHTML;
    if(!html||html.length<50||html.length>300000)return;
    RS.set(SNAP,{q:(q||"").trim(),html,at:Date.now()});
  };
  function showSnapshot(q){
    const s=RS.get(SNAP,null),r=document.getElementById("res");
    if(!s||!r||s.q!==q||navigator.onLine)return;
    let box=document.getElementById("rs-snap-box");
    if(!box){box=document.createElement("div");box.id="rs-snap-box";r.appendChild(box);}
    box.innerHTML=`<div class="card mu" role="status">📴 Offline: අවසන් සෙවීමේ ප්‍රතිඵල (${new Date(s.at).toLocaleString()})</div>`+s.html;
  }
  const _ds=window.doSearch;
  window.doSearch=function(q,startTab){
    const res=_ds.apply(this,arguments);
    const qq=(q||"").trim();
    if(navigator.onLine)setTimeout(()=>window.saveSnapshot(qq),4000);
    else setTimeout(()=>showSnapshot(qq),1500);
    return res;
  };
})();

/* ===== v99: Travel tab — hotels, restaurants, abroad info, and my own places (stored on this device) ===== */
const TT_KEY="rs_travel", TT_MAX_PHOTOS=4;
const TT_TYPES={hotel:"🏨 Hotel",restaurant:"🍽️ Restaurant",place:"📍 Place"};
let TT_TAB="hotels";
const TT_ABROAD=[
  ["Sri Lanka Immigration (passport & visa)","https://www.immigration.gov.lk"],
  ["Sri Lanka Foreign Ministry","https://www.mfa.gov.lk"],
  ["Sri Lanka Tourism","https://www.srilanka.travel"],
  ["Wikivoyage travel guides","https://www.wikivoyage.org"],
  ["Google Flights","https://www.google.com/travel/flights"],
  ["Booking.com","https://www.booking.com"],
  ["Agoda","https://www.agoda.com"]
];
function ttList(){return RS.get(TT_KEY,[]);}
function ttStore(a){try{localStorage.setItem(TT_KEY,JSON.stringify(a.slice(0,300)));return true;}catch(e){return false;}}
function ttVideoOk(s){try{const u=new URL(s);if(u.protocol!=="https:")return false;return /(^|\.)(youtube\.com|youtu\.be|tiktok\.com|facebook\.com|fb\.watch|instagram\.com)$/i.test(u.hostname);}catch(e){return false;}}
function ttCompress(file){return new Promise((res,rej)=>{const url=URL.createObjectURL(file);const img=new Image();
  img.onload=()=>{const sc=Math.min(1,800/Math.max(img.width,img.height));const c=document.createElement("canvas");
    c.width=Math.max(1,Math.round(img.width*sc));c.height=Math.max(1,Math.round(img.height*sc));
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL("image/jpeg",0.72));};
  img.onerror=()=>{URL.revokeObjectURL(url);rej(new Error("image"));};img.src=url;});}
function ttCard(p){
  const photos=(p.photos||[]).map(s=>`<img src="${esc(s)}" alt="${esc(p.name)} photo" loading="lazy" decoding="async" style="width:100%;border-radius:10px;margin:6px 0">`).join("");
  const map=(p.lat!=null&&p.lng!=null)?`<a href="https://www.google.com/maps/search/?api=1&amp;query=${p.lat},${p.lng}" target="_blank" rel="noopener">📍 Map</a>`:"";
  const vids=(p.videos||[]).map(v=>`<a href="${esc(v)}" target="_blank" rel="noopener">▶ Video</a>`).join(" · ");
  const dir=(p.lat!=null&&p.lng!=null)?`<a href="https://www.google.com/maps/dir/?api=1&amp;destination=${p.lat},${p.lng}&amp;travelmode=driving" target="_blank" rel="noopener">🧭 දිශා</a>`:"";
  const embed=(p.lat!=null&&p.lng!=null)?`<button type="button" class="lnk" data-map-embed="${p.lat},${p.lng}">🗺️ Map පෙන්වන්න</button><div class="mapbox" hidden style="margin-top:8px"></div>`:"";
  const links=[dir,map,vids].filter(Boolean).join(" · ");
  return `<div class="card" data-type="${esc(p.type)}" data-day="${p.day||0}" data-visited="${p.visited?1:0}"><div class="mu" style="font-size:12px">${esc(TT_TYPES[p.type]||p.type)}${p.visited?" · ✓ ගියා":""}${p.day?` · Day ${p.day}`:""}</div><b>${esc(p.name)}</b>${p.note?`<p class="mu" style="font-size:13px;white-space:pre-wrap">${esc(p.note)}</p>`:""}${photos}<div style="font-size:13px;margin-top:4px">${links}${links?" · ":""}${embed}${embed?" · ":""}<button type="button" class="lnk" data-plc-visit="${esc(p.id)}">${p.visited?"✓ ගියා":"○ ගියේ නැහැ"}</button> · <button type="button" class="lnk" data-plc-edit="${esc(p.id)}">✏️ Edit</button> · <button type="button" class="lnk" data-plc-del="${esc(p.id)}">🗑 Delete</button></div></div>`;
}
function ttTabBar(){
  const tabs=[["hotels","🏨 හෝටල්"],["transport","✈️ ගමන්"],["restaurants","🍽️ අවන්හල්"],["abroad","🌍 විදේශ"],["mine","📌 මගේ ස්ථාන"],["plan","🗓️ සැලැස්ම"],["lk","🇱🇰 ශ්‍රී ලංකා"]];
  return `<div class="row" role="tablist" style="flex-wrap:wrap;margin-bottom:10px">${tabs.map(([k,l])=>`<button type="button" class="pill pill-btn${TT_TAB===k?" on":""}" data-tt="${k}" aria-pressed="${TT_TAB===k}">${l}</button>`).join("")}</div>`;
}
function ttRender(){
  let body="";
  if(TT_TAB==="hotels"||TT_TAB==="restaurants"){
    const isH=TT_TAB==="hotels", type=isH?"hotel":"restaurant";
    const q=isH?"hotels in Sri Lanka":"restaurants in Sri Lanka";
    const mine=ttList().filter(p=>p.type===type);
    body=`<p class="mu" style="font-size:13px">${isH?"Hotels":"Restaurants"} සොයන්න:</p>
      <div class="row" style="flex-wrap:wrap">
        <button type="button" class="btn pri" data-tloc="${isH?"hotels":"restaurants"}">📍 මා ළඟ</button>
        <a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/${encodeURIComponent(q)}">🗺️ Google Maps</a>
        ${isH?`<a class="btn" target="_blank" rel="noopener" href="https://www.booking.com/searchresults.html?ss=Sri+Lanka">Booking.com</a>`:""}
      </div>
      ${isH?ttHotelSearchCard():""}
      ${tbSection(type)}
      <h4 style="margin:14px 0 6px;font-size:15px">ඔයා සුරැකූ ${isH?"hotels":"restaurants"}</h4>
      ${ttLkSection(type)}${mine.length?mine.map(ttCard).join(""):`<p class="mu" style="font-size:13px">තවම නැහැ. "My places" වලින් එක් කරන්න.</p>`}`;
  }else if(TT_TAB==="transport"){
    body=ttTransportTab();
  }else if(TT_TAB==="lk"){
    body=ttLankaTab();
  }else if(TT_TAB==="plan"){
    body=ttPlan();
  }else if(TT_TAB==="abroad"){
    body=`<p class="mu" style="font-size:13px">විදේශ ගමන් සඳහා ප්‍රයෝජනවත් links. Visa සහ passport නීති වෙනස් වෙනවා, තීරණයට කලින් official site එකෙන් confirm කරන්න.</p>
      ${ttCountrySection()}
      <div class="grid">${TT_ABROAD.map(([n,u])=>`<a class="btn" style="text-decoration:none;display:block" target="_blank" rel="noopener" href="${esc(u)}">${esc(n)}<div class="mu" style="font-size:11px">${esc(u.replace(/^https?:\/\/(www\.)?/,""))}</div></a>`).join("")}</div>`;
  }else{
    const all=ttList();
    body=`<div class="row" style="flex-wrap:wrap;margin-bottom:8px"><select id="tp-f-type" class="ctl" aria-label="Filter by type"><option value="">සියලු වර්ග</option><option value="hotel">Hotel</option><option value="restaurant">Restaurant</option><option value="place">Place</option></select><select id="tp-f-day" class="ctl" aria-label="Filter by day"><option value="">සියලු Days</option><option value="0">Day නැත</option>${Array.from({length:30},(_,i)=>`<option value="${i+1}">Day ${i+1}</option>`).join("")}</select><select id="tp-f-visit" class="ctl" aria-label="Filter by visited"><option value="">සියල්ල</option><option value="1">ගිය ස්ථාන</option><option value="0">යන්න බලාපොරොත්තු</option></select></div><input id="tp-find" class="fi" placeholder="ස්ථාන සොයන්න (නම / විස්තරය)" aria-label="Search my places" style="margin-bottom:8px">
    <div class="card"><b>+ නව ස්ථානයක් එක් කරන්න</b>
      <select id="tp-type" class="ctl" aria-label="Type" style="margin:6px 0;width:100%"><option value="hotel">Hotel</option><option value="restaurant">Restaurant</option><option value="place">Place</option></select>
      <select id="tp-day" class="ctl" aria-label="Trip day" style="margin:6px 0;width:100%"><option value="0">Day: නැත</option>${Array.from({length:30},(_,i)=>`<option value="${i+1}">Day ${i+1}</option>`).join("")}</select>
      <input id="tp-name" class="fi" placeholder="නම" aria-label="Place name" maxlength="120">
      <div class="row" style="flex-wrap:wrap;margin:6px 0">
        <input id="tp-lat" class="fi" placeholder="Latitude" aria-label="Latitude" inputmode="decimal" style="flex:1;min-width:100px">
        <input id="tp-lng" class="fi" placeholder="Longitude" aria-label="Longitude" inputmode="decimal" style="flex:1;min-width:100px">
        <button type="button" class="btn" data-plc-loc>📍 මගේ location</button>
      </div>
      <textarea id="tp-note" class="fi" placeholder="විස්තරය" aria-label="Note" maxlength="500" style="width:100%;min-height:70px"></textarea>
      <input id="tp-video" class="fi" placeholder="Video link (YouTube / TikTok / Facebook / Instagram)" aria-label="Video link" style="margin-top:6px">
      <label class="mu" style="font-size:12px;display:block;margin:6px 0">Photos (උපරිම ${TT_MAX_PHOTOS}, විශාලත්වය අඩු වෙනවා)<input type="file" id="tp-photos" accept="image/*" multiple style="display:block;margin-top:4px"></label>
      <div id="tp-status" class="mu" role="status" style="font-size:13px;min-height:18px"></div>
      <button type="button" class="btn pri" data-plc-save>💾 සුරකින්න</button>
    </div>
    <h4 style="margin:14px 0 6px;font-size:15px">ඔයාගේ ස්ථාන (${all.length})</h4>
    ${all.length?all.map(ttCard).join(""):`<p class="mu" style="font-size:13px">තවම ස්ථාන නැහැ.</p>`}
    <p class="mu" style="font-size:12px">මේවා මේ device එකේ විතරයි. අනිත් අය ට පෙන්වීමට cloud සැකසුම් (Supabase/R2) ඕන.</p>`;
  }
  const mbd=document.getElementById("mbd");
  if(mbd)mbd.innerHTML=ttLocalize(ttTabBar()+body);
  if(TT_TAB==="lk")ttLoadLkNews();
  if(TT_TAB==="hotels"||TT_TAB==="restaurants")tbLoad(TT_TAB==="hotels"?"hotel":"restaurant"); /* RS_TRAVEL_BIZ1 */
}
/* RS_TRAVEL_BIZ1 (Madusara 2026-12-21 19:34): hotels/restaurants profile pic.
   RS_TRAVEL_BEAUTY_BIZ (21:26 lassana karanna): pretty listing cards only.
   Owner adds own listing + profile pic; pic copy saves on OWNER phone
   (IndexedDB) + cloud copy so every user sees it in Travel tab. */
let TB_EDIT=null,TB_PIC="";
function tbBase(){return (typeof AI_WORKER_URL==="string"?AI_WORKER_URL.replace(/\/$/,""):"");}
function tbSection(type){
  const isH=type==="hotel";
  return `<h4 style="margin:16px 0 8px;font-size:16px;letter-spacing:.2px">${isH?"🏨 Hotels":"🍽️ Restaurants"} — profile pic ekka</h4>
  <div id="tb-list-${type}"><p class="mu" style="font-size:13px">Load wenawa…</p></div>
  <div class="card" style="border-radius:18px;padding:16px;box-shadow:0 4px 18px rgba(0,0,0,.08);border:1px solid rgba(0,0,0,.06)"><b style="font-size:15px">${isH?"🏨 Oyage hotel eka":"🍽️ Oyage restaurant eka"} add karanna</b>
    <p class="mu" style="font-size:12px;margin:4px 0">Login wela inna ona. Profile pic eka oyage phone eketh save wenawa, anith ayata Travel tab eke pennanawath ekka.</p>
    <input id="tb-name" class="fi" placeholder="Nama (hotel/restaurant name)" maxlength="80" style="margin:4px 0">
    <input id="tb-town" class="fi" placeholder="Town / city (udaa: Ella)" maxlength="60" style="margin:4px 0">
    <input id="tb-phone" class="fi" placeholder="Phone / WhatsApp (optional)" maxlength="20" inputmode="tel" style="margin:4px 0">
    <label class="mu" style="font-size:12px;display:block;margin:6px 0">📷 Profile pic<input type="file" id="tb-pic" accept="image/*" style="display:block;margin-top:4px"></label>
    <div id="tb-pic-prev"></div>
    <div id="tb-status" class="mu" role="status" style="font-size:13px;min-height:18px"></div>
    <button type="button" class="btn pri" data-tb-save="${type}">💾 Save karanna</button>
    <button type="button" class="btn" data-tb-clear>Aluth ekak</button>
  </div>`;
}
function tbCardHtml(b){
  const pic=b.pic?`<img src="${esc(b.pic)}" alt="${esc(b.name)} profile pic" loading="lazy" style="width:84px;height:84px;object-fit:cover;border-radius:50%;flex:none;border:3px solid #fff;box-shadow:0 0 0 3px #f59e0b,0 6px 16px rgba(0,0,0,.18)">`:`<div style="width:84px;height:84px;border-radius:50%;background:linear-gradient(135deg,#fef3c7,#dbeafe);display:flex;align-items:center;justify-content:center;font-size:36px;flex:none;border:3px solid #fff;box-shadow:0 0 0 3px #f59e0b,0 6px 16px rgba(0,0,0,.12)">${b.type==="hotel"?"🏨":"🍽️"}</div>`;
  const ph=String(b.phone||"").replace(/[^0-9+]/g,"");
  const wa=ph?ph.replace(/^\+/,"").replace(/^0/,"94"):"";
  const links=[ph?`<a class="btn" href="tel:${esc(ph)}" style="border-radius:999px;padding:8px 14px;background:#16a34a;color:#fff;font-weight:600;text-decoration:none">📞 Call</a>`:"",wa?`<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${esc(wa)}" style="border-radius:999px;padding:8px 14px;background:#25d366;color:#fff;font-weight:600;text-decoration:none">💬 WhatsApp</a>`:"",
    `<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/${encodeURIComponent(b.name+" "+(b.town||"Sri Lanka"))}" style="border-radius:999px;padding:8px 14px;background:#2563eb;color:#fff;font-weight:600;text-decoration:none">📍 Map</a>`].filter(Boolean).join(" ");
  const own=b.mine?`<div style="margin-top:6px"><button type="button" class="lnk" data-tb-edit="${esc(b.id)}">✏️ Edit / pic change</button> · <button type="button" class="lnk" data-tb-del="${esc(b.id)}">🗑 Remove</button> <span class="mu" style="font-size:11px">📱 pic eka oyage phone eke save wela</span></div>`
    :`<div style="margin-top:6px"><button type="button" class="lnk" data-tb-report="${esc(b.id)}">⚠️ Report</button></div>`;
  return `<div class="card" data-tb-card="${esc(b.id)}" style="border-radius:18px;padding:14px;margin:10px 0;box-shadow:0 4px 18px rgba(0,0,0,.08);border:1px solid rgba(0,0,0,.06)"><div style="display:flex;gap:14px;align-items:center">${pic}<div style="min-width:0"><b style="font-size:16px">${esc(b.name)}</b><div class="mu" style="font-size:13px">${b.type==="hotel"?"🏨 Hotel":"🍽️ Restaurant"}${b.town?" · "+esc(b.town):""}</div><div class="mu" style="font-size:12px">Owner: @${esc(b.ownerName||"user")}</div></div></div><div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">${links}</div>${own}</div>`;
}
let TB_CACHE=[];
async function tbLoad(type){
  const box=document.getElementById("tb-list-"+type);if(!box)return;
  try{
    const r=await fetch(tbBase()+"/travel/business?type="+type,{headers:{...authHdr()}});
    const d=await r.json();TB_CACHE=d.listings||[];
    box.innerHTML=TB_CACHE.length?TB_CACHE.map(tbCardHtml).join(""):`<p class="mu" style="font-size:13px">Thama listings na. Oyage ${type} eka mulinma add karanna 👇</p>`;
  }catch(e){box.innerHTML=`<p class="mu" style="font-size:13px">Listings load karanna ba, aye try karanna.</p>`;}
}
function tbIdb(){return new Promise((res,rej)=>{const q=indexedDB.open("rs_travel_biz",1);
  q.onupgradeneeded=()=>q.result.createObjectStore("pics");q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});}
async function tbPhoneSave(id,pic){
  if(!pic)return true;
  try{const db=await tbIdb();await new Promise((res,rej)=>{const tx=db.transaction("pics","readwrite");
    tx.objectStore("pics").put({pic,at:Date.now()},id);tx.oncomplete=res;tx.onerror=()=>rej(tx.error);});
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
    return true;}catch(e){return false;}
}
async function tbPhoneDel(id){try{const db=await tbIdb();db.transaction("pics","readwrite").objectStore("pics").delete(id);}catch(e){}}
function tbShrink(dataUrl){return new Promise(res=>{const img=new Image();
  img.onload=()=>{const sc=Math.min(1,512/Math.max(img.width,img.height));const c=document.createElement("canvas");
    c.width=Math.max(1,Math.round(img.width*sc));c.height=Math.max(1,Math.round(img.height*sc));
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",0.7));};
  img.onerror=()=>res(dataUrl);img.src=dataUrl;});}
document.addEventListener("change",async e=>{
  if(e.target.id!=="tb-pic")return;
  const f=e.target.files&&e.target.files[0];if(!f)return;
  const st=document.getElementById("tb-status");
  try{TB_PIC=await tbShrink(await ttCompress(f));
    const pv=document.getElementById("tb-pic-prev");
    if(pv)pv.innerHTML=`<img src="${TB_PIC}" alt="Profile pic preview" style="width:84px;height:84px;object-fit:cover;border-radius:50%;margin:4px 0">`;
    if(st)st.textContent="Pic eka ready ✅ Save karanna.";
  }catch(err){if(st)st.textContent="Pic eka ganna ba, wena ekak try karanna.";}
});
document.addEventListener("click",async e=>{
  const save=e.target.closest("[data-tb-save]"),clr=e.target.closest("[data-tb-clear]"),
    ed=e.target.closest("[data-tb-edit]"),del=e.target.closest("[data-tb-del]"),rep=e.target.closest("[data-tb-report]");
  const st=document.getElementById("tb-status"),msg=t=>{if(st)st.textContent=t;};
  if(clr){TB_EDIT=null;TB_PIC="";["tb-name","tb-town","tb-phone"].forEach(id=>{const el=document.getElementById(id);if(el)el.value="";});
    const pv=document.getElementById("tb-pic-prev");if(pv)pv.innerHTML="";msg("");return;}
  if(ed){const b=TB_CACHE.find(x=>x.id===ed.dataset.tbEdit);if(!b)return;TB_EDIT=b.id;TB_PIC="";
    const set=(id,v)=>{const el=document.getElementById(id);if(el)el.value=v||"";};
    set("tb-name",b.name);set("tb-town",b.town);set("tb-phone",b.phone);
    const pv=document.getElementById("tb-pic-prev");
    if(pv)pv.innerHTML=b.pic?`<img src="${esc(b.pic)}" alt="Profile pic" style="width:84px;height:84px;object-fit:cover;border-radius:50%;margin:4px 0">`:"";
    msg("Edit karanawa: pic eka change karanna aluth pic ekak thoranna.");window.scrollTo({top:document.body.scrollHeight,behavior:"smooth"});return;}
  if(del){if(!confirm("Oyage listing eka remove karannada?"))return;
    const r=await fetch(tbBase()+"/travel/business/delete",{method:"POST",headers:{"Content-Type":"application/json",...authHdr()},body:JSON.stringify({id:del.dataset.tbDel})}).catch(()=>null);
    if(r&&r.ok){tbPhoneDel(del.dataset.tbDel);ttRender();}else msg("Remove karanna ba.");return;}
  if(rep){if(!confirm("Me listing eka report karannada?"))return;
    const r=await fetch(tbBase()+"/travel/business/report",{method:"POST",headers:{"Content-Type":"application/json",...authHdr()},body:JSON.stringify({id:rep.dataset.tbReport})}).catch(()=>null);
    alert(r&&r.ok?"Report eka yawwa. Thank you.":"Report karanna ba, login wela try karanna.");return;}
  if(!save)return;
  const type=save.dataset.tbSave;
  const name=(document.getElementById("tb-name").value||"").trim();
  if(!name){msg("Nama danna.");return;}
  if(!authHdr()["x-id-token"]){msg("Mulimma login wenna, ethakota oyage listing eka add karanna puluwan.");return;}
  msg("Save wenawa…");
  try{
    const r=await fetch(tbBase()+"/travel/business",{method:"POST",headers:{"Content-Type":"application/json",...authHdr()},
      body:JSON.stringify({id:TB_EDIT||"",type,name,town:(document.getElementById("tb-town").value||"").trim(),
        phone:(document.getElementById("tb-phone").value||"").trim(),pic:TB_PIC})});
    const d=await r.json().catch(()=>({}));
    if(!r.ok){msg(d.error||"Save karanna ba.");return;}
    const phoneOk=await tbPhoneSave(d.listing.id,TB_PIC||d.listing.pic);
    TB_EDIT=null;TB_PIC="";
    ttRender();
    setTimeout(()=>{const s2=document.getElementById("tb-status");
      if(s2)s2.textContent=phoneOk?"✅ Save una! Pic eka oyage phone eketh save una, Travel tab eke seratama pennanawa."
        :"✅ Save una, seratama pennanawa. Eth phone eke space madi nisa phone copy eka save une na.";},50);
  }catch(err){msg("Save karanna ba, internet balala aye try karanna.");}
});

function openTravel(){
  openM("🧭 Travel","",()=>ttRender());
}
function ttGetLoc(cb){
  const st=document.getElementById("tp-status");
  if(!navigator.geolocation){if(st)st.textContent="Location support නැහැ.";return cb&&cb(null);}
  navigator.geolocation.getCurrentPosition(p=>cb&&cb(p.coords),()=>{if(st)st.textContent="Location ලබාගත නොහැකි වුණා. Latitude/Longitude ඇතුළත් කරන්න.";cb&&cb(null);},{enableHighAccuracy:true,timeout:10000,maximumAge:60000});
}
async function ttSave(){
  const st=document.getElementById("tp-status"), msg=t=>{if(st)st.textContent=t;};
  const name=(document.getElementById("tp-name").value||"").trim();
  if(!name){msg("නම ඇතුළත් කරන්න.");return;}
  const latS=document.getElementById("tp-lat").value.trim(), lngS=document.getElementById("tp-lng").value.trim();
  let lat=null,lng=null;
  if(latS||lngS){
    lat=parseFloat(latS);lng=parseFloat(lngS);
    if(isNaN(lat)||isNaN(lng)||lat<-90||lat>90||lng<-180||lng>180){msg("Latitude/Longitude නිවැරදි නැහැ.");return;}
  }
  const video=document.getElementById("tp-video").value.trim();
  if(video&&!ttVideoOk(video)){msg("Video link: https වලින් YouTube, TikTok, Facebook හෝ Instagram පමණයි.");return;}
  const files=[...document.getElementById("tp-photos").files].filter(f=>f.type.startsWith("image/")).slice(0,TT_MAX_PHOTOS);
  msg("සුරකිමින්…");
  const photos=[];
  for(const f of files){try{photos.push(await ttCompress(f));}catch(e){}}
  const place={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),type:document.getElementById("tp-type").value,
    name,lat,lng,day:parseInt(document.getElementById("tp-day").value,10)||0,note:(document.getElementById("tp-note").value||"").trim().slice(0,500),videos:video?[video]:[],photos,at:Date.now()};
  const list=ttList();list.unshift(place);
  if(!ttStore(list)){msg("Device storage පිරී ඇත. Photos අඩු කර නැවත උත්සාහ කරන්න.");return;}
  TT_TAB="mine";ttRender();
}
document.addEventListener("click",e=>{
  const t=e.target.closest("[data-tt],[data-tloc],[data-plc-save],[data-plc-loc],[data-plc-del]");
  if(!t)return;
  if(t.dataset.tt){TT_TAB=t.dataset.tt;ttRender();return;}
  if(t.hasAttribute("data-plc-save")){ttSave();return;}
  if(t.hasAttribute("data-plc-loc")){ttGetLoc(c=>{if(c){document.getElementById("tp-lat").value=c.latitude.toFixed(6);document.getElementById("tp-lng").value=c.longitude.toFixed(6);const st=document.getElementById("tp-status");if(st)st.textContent="Location එක ලැබුණා.";}});return;}
  if(t.dataset.plcDel){
    if(!confirm("මේ ස්ථානය මකන්නද?"))return;
    ttStore(ttList().filter(p=>p.id!==t.dataset.plcDel));ttRender();return;
  }
  if(t.dataset.tloc){
    const q=t.dataset.tloc;
    ttGetLoc(c=>{const url=c?`https://www.google.com/maps/search/${q}/@${c.latitude},${c.longitude},14z`:`https://www.google.com/maps/search/${q}+in+Sri+Lanka`;window.open(url,"_blank","noopener");});
  }
});

/* ===== v100: Travel plan — checklist, packing, budget, emergency info, phrasebook, itinerary (key-free) ===== */
const TRIP_KEY="rs_trip";
const TRIP_PACK={
  "Europe (winter)":["Warm coat","Thermal layers","Gloves & scarf","Waterproof shoes","Power adapter (check country plug type)"],
  "Japan":["Comfortable walking shoes","Pocket Wi-Fi or eSIM","Portable charger","Light rain jacket","Some cash in Japanese Yen"],
  "Middle East (Gulf)":["Light breathable clothes","Modest outfit for religious sites","Sunscreen","Sunglasses","Power adapter (check plug type)"],
  "Tropical beach":["Swimwear","Reef-safe sunscreen","Insect repellent","Flip-flops","Dry bag"]
};
const TRIP_CHECK_DEFAULT=["Passport validity checked (rules differ by country)","Visa or entry permit confirmed","Flight tickets saved","Hotel bookings saved","Travel insurance","Bank and cards informed","SIM or eSIM arranged","Copies of documents saved offline"];
const TRIP_PHRASES={
  "Japanese":[["Hello","Konnichiwa"],["Thank you","Arigatou gozaimasu"],["Excuse me / sorry","Sumimasen"],["Where is the toilet?","Toire wa doko desu ka?"],["How much?","Ikura desu ka?"],["Do you speak English?","Eigo wa hanasemasu ka?"]],
  "Thai":[["Hello","Sawasdee (khrap / kha)"],["Thank you","Khop khun (khrap / kha)"],["How much?","Tao rai?"],["Delicious","Aroy"],["Where is the toilet?","Hong nam yu nai?"]],
  "Arabic":[["Hello","As-salamu alaykum"],["Thank you","Shukran"],["Please","Min fadlak"],["How much?","Bikam?"],["Where is the toilet?","Ayn al-hammam?"]],
  "French":[["Hello","Bonjour"],["Thank you","Merci"],["How much?","Combien ça coûte ?"],["Where is the toilet?","Où sont les toilettes ?"]]
};
function tripGet(){return RS.get(TRIP_KEY,{checklist:TRIP_CHECK_DEFAULT.map(t=>({t,done:false})),packing:[],budget:[],rate:"",emergency:""});}
function tripSet(t){try{localStorage.setItem(TRIP_KEY,JSON.stringify(t));return true;}catch(e){return false;}}
function ttOrdSort(a,b){return ((a.ord??1e9)-(b.ord??1e9))||((a.at||0)-(b.at||0));}
const TRIP_CATS=["Transport","Stay","Food","Activities","Shopping","Other"];
function ttPlan(){
  const t=tripGet();
  const rows=(arr,kind)=>arr.length?arr.map((x,i)=>`<div style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="checkbox" data-plan-tick="${kind}:${i}" ${x.done?"checked":""} aria-label="${esc(x.t)}"><span style="flex:1;font-size:14px;${x.done?"text-decoration:line-through;opacity:.6":""}">${esc(x.t)}</span><button type="button" class="lnk" data-plan-del="${kind}:${i}" aria-label="Delete ${esc(x.t)}">🗑</button></div>`).join(""):`<p class="mu" style="font-size:13px">හිස්.</p>`;
  const addRow=(kind,ph)=>`<div class="row" style="margin-top:6px"><input id="pl-${kind}-new" class="fi" placeholder="${ph}" aria-label="${ph}" maxlength="120"><button type="button" class="btn" data-plan-add="${kind}">+ එකතු</button></div>`;
  const exportRow=(kind)=>`<div class="row" style="margin-top:6px;flex-wrap:wrap"><button type="button" class="btn" data-plan-export="${kind}">⬇️ Text</button><button type="button" class="btn" data-plan-pdf="${kind}">🖨️ PDF</button><button type="button" class="btn" data-plan-reset="${kind}">↺ Reset</button></div>`;
  const bud=t.budget||[];
  const total=bud.reduce((s,x)=>s+(+x.amt||0),0);
  const byCat={};bud.forEach(x=>{const c=x.cat||"Other";byCat[c]=(byCat[c]||0)+(+x.amt||0);});
  const catSum=Object.keys(byCat).map(c=>`<div style="font-size:13px">${esc(c)}: ${byCat[c].toLocaleString()} LKR</div>`).join("");
  const rate=parseFloat(t.rate);
  const foreign=rate>0?`<div class="mu" style="font-size:13px">≈ ${(total/rate).toFixed(2)} (foreign currency, rate ${rate})</div>`:"";
  const days={};
  ttList().filter(p=>p.day>0).forEach(p=>{(days[p.day]=days[p.day]||[]).push(p);});
  const dayKeys=Object.keys(days).map(Number).sort((a,b)=>a-b);
  const itin=dayKeys.length?dayKeys.map(d=>{
    const list=days[d].slice().sort(ttOrdSort);
    const pts=list.filter(p=>p.lat!=null&&p.lng!=null);
    const route=pts.length>=2?`<a class="btn" style="margin-top:6px;display:inline-block" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/${pts.slice(0,10).map(p=>p.lat+","+p.lng).join("/")}">🗺️ Day ${d} route</a>`:"";
    return `<div class="card"><b>Day ${d}</b><ol style="margin:6px 0 0 18px;font-size:14px">${list.map((p,k)=>`<li style="margin:4px 0">${esc(p.name)} <button type="button" class="lnk" data-tmove="${esc(p.id)}" data-tdir="-1" aria-label="Move ${esc(p.name)} up"${k===0?" disabled":""}>▲</button><button type="button" class="lnk" data-tmove="${esc(p.id)}" data-tdir="1" aria-label="Move ${esc(p.name)} down"${k===list.length-1?" disabled":""}>▼</button></li>`).join("")}</ol>${route}</div>`;
  }).join(""):`<p class="mu" style="font-size:13px">"My places" වලදී Day එකක් තෝරලා ස්ථාන එක් කරන්න.</p>`;
  const presets=Object.keys(TRIP_PACK).map(k=>`<option value="${esc(k)}"${k===t.preset?" selected":""}>${esc(k)}</option>`).join("");
  const phrases=Object.keys(TRIP_PHRASES).map(l=>`<details style="margin:4px 0"><summary style="cursor:pointer">${esc(l)}</summary><ul style="margin:6px 0 0 18px;font-size:14px">${TRIP_PHRASES[l].map(([en,loc])=>`<li>${esc(en)}: <b>${esc(loc)}</b></li>`).join("")}</ul></details>`).join("");
  const catOpts=TRIP_CATS.map(c=>`<option value="${c}">${c}</option>`).join("");
  return `
  <h4 style="margin:6px 0;font-size:15px">✅ Trip checklist</h4>
  ${rows(t.checklist,"checklist")}${addRow("checklist","නව item")}${exportRow("checklist")}
  <h4 style="margin:14px 0 6px;font-size:15px">🧳 Packing list</h4>
  <div class="row"><select id="pl-preset" class="ctl" aria-label="Destination preset">${presets}</select><button type="button" class="btn" data-plan-preset>Preset එකතු කරන්න</button></div>
  ${rows(t.packing,"packing")}${addRow("packing","නව item")}${exportRow("packing")}
  <h4 style="margin:14px 0 6px;font-size:15px">💰 Budget (LKR)</h4>
  ${bud.length?bud.map((x,i)=>`<div style="display:flex;gap:8px;align-items:center;margin:4px 0;font-size:14px"><span style="flex:1">${esc(x.n)} <span class="mu" style="font-size:12px">· ${esc(x.cat||"Other")}</span></span><span>${(+x.amt||0).toLocaleString()}</span><button type="button" class="lnk" data-plan-bedit="${i}" aria-label="Edit ${esc(x.n)}">✏️</button><button type="button" class="lnk" data-plan-bdel="${i}" aria-label="Delete ${esc(x.n)}">🗑</button></div>`).join(""):`<p class="mu" style="font-size:13px">හිස්.</p>`}
  <div class="row" style="margin-top:6px;flex-wrap:wrap"><input id="bud-name" class="fi" placeholder="වියදම (උදා: Flight)" aria-label="Expense name" maxlength="60" style="flex:1;min-width:140px"><select id="bud-cat" class="ctl" aria-label="Category">${catOpts}</select><input id="bud-amt" class="fi" placeholder="LKR" aria-label="Amount LKR" inputmode="decimal" style="max-width:120px"><button type="button" class="btn" data-plan-badd>+ එකතු</button></div>
  <div style="font-weight:700;margin-top:8px">මුළු: ${total.toLocaleString()} LKR</div>${catSum}${foreign}
  <div class="row" style="margin-top:6px"><input id="bud-rate" class="fi" placeholder="1 foreign = ? LKR" aria-label="Exchange rate" inputmode="decimal" value="${esc(t.rate||"")}"><button type="button" class="btn" data-plan-rate>Rate සුරකින්න</button></div>
  <h4 style="margin:14px 0 6px;font-size:15px">🚨 Emergency</h4>
  <p class="mu" style="font-size:13px">යුරෝපයේ GSM emergency number: 112. අනිත් රටවල numbers destination එකේ official site එකෙන් verify කරන්න. Sri Lanka embassy list: mfa.gov.lk</p>
  <div class="row"><input id="em-num" class="fi" placeholder="ඔයාගේ emergency numbers / embassy" aria-label="Emergency numbers" value="${esc(t.emergency||"")}" maxlength="300"><button type="button" class="btn" data-plan-emerg>සුරකින්න</button></div>
  <h4 style="margin:14px 0 6px;font-size:15px">🗣️ Phrasebook (උච්චාරණය approximate)</h4>
  ${phrases}
  <h4 style="margin:14px 0 6px;font-size:15px">📅 ගමන් දිනය</h4>
  <div class="row"><input type="date" id="trip-start" class="fi" value="${esc(t.startDate||"")}" aria-label="Trip start date"><button type="button" class="btn" data-plan-start>සුරකින්න</button></div>
  <div class="mu" style="font-size:13px;margin-top:4px">${esc(tripCountdownText(t))}</div>
  <h4 style="margin:14px 0 6px;font-size:15px">💱 Currency converter</h4>
  <div class="row"><input id="cv-amt" class="fi" inputmode="decimal" value="100" aria-label="Amount"><select id="cv-cur" class="ctl" aria-label="Currency">${Object.keys(RATES).filter(c=>c!=="LKR").map(c=>`<option value="${c}"${c==="USD"?" selected":""}>${c}</option>`).join("")}</select></div>
  <div id="cv-out" style="font-weight:700;margin-top:6px">${esc(cvText("100","USD"))}</div>
  <h4 style="margin:14px 0 6px;font-size:15px">🌤️ Destination weather</h4>
  <div class="row"><button type="button" class="btn" data-plan-wx>පළමු ස්ථානයේ weather</button></div>
  <div id="wx-out" class="mu" style="font-size:13px;margin-top:4px"></div>
  <h4 style="margin:14px 0 6px;font-size:15px">🗓️ Itinerary</h4>
  <div class="row" style="margin-bottom:6px;flex-wrap:wrap"><button type="button" class="btn" data-tmap>🗺️ Map එක</button><button type="button" class="btn" data-plan-copy-itin>📋 Itinerary copy</button><button type="button" class="btn" data-plan-share>📲 WhatsApp</button><button type="button" class="btn" data-plan-itin-pdf>🖨️ Itinerary PDF</button></div>
  ${itin}`;
}
function tripText(){
  const t=tripGet();
  const box=(x)=>`[${x.done?"x":" "}] ${x.t}`;
  const bud=(t.budget||[]);
  const total=bud.reduce((s,x)=>s+(+x.amt||0),0);
  const lines=["RESearch Travel plan","","Checklist",...t.checklist.map(box),"","Packing",...t.packing.map(box),"","Budget (LKR)",...bud.map(x=>`${x.n} (${x.cat||"Other"}): ${(+x.amt||0).toLocaleString()}`),`Total: ${total.toLocaleString()}`,"","Emergency: "+(t.emergency||"-")];
  return lines.join("\n");
}
function tripExport(kind){
  const t=tripGet();
  const list=kind==="packing"?t.packing:t.checklist;
  const text=(kind==="packing"?"Packing list":"Trip checklist")+"\n\n"+list.map(x=>`[${x.done?"x":" "}] ${x.t}`).join("\n");
  const a=document.createElement("a");a.href="data:text/plain;charset=utf-8,"+encodeURIComponent(text);a.download=kind+".txt";document.body.appendChild(a);a.click();
  setTimeout(()=>a.remove(),500);
}
function tripPrint(kind){
  const t=tripGet();
  const list=kind==="packing"?t.packing:t.checklist;
  const w=window.open("","_blank");
  if(!w){alert("Pop-up block වෙලා. Text export use කරන්න.");return;}
  const body=(kind==="packing"?"Packing list":"Trip checklist")+"\n\n"+list.map(x=>`[${x.done?"x":" "}] ${x.t}`).join("\n");
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${kind}</title><style>body{font-family:sans-serif;padding:20px}pre{white-space:pre-wrap;font-family:inherit;font-size:15px}</style></head><body><pre>${esc(body)}</pre></body></html>`);
  w.document.close();w.focus();w.print();
}
function ttMove(id,dir){
  const all=ttList();const me=all.find(p=>p.id===id);if(!me)return;
  const same=all.filter(p=>p.day===me.day).sort(ttOrdSort);
  const i=same.findIndex(p=>p.id===id),j=i+dir;
  if(j<0||j>=same.length)return;
  [same[i],same[j]]=[same[j],same[i]];
  same.forEach((p,k)=>{p.ord=k;});
  ttStore(all);ttRender();
}
function ttLoadLeaflet(){return new Promise((res,rej)=>{
  if(window.L)return res(window.L);
  const css=document.createElement("link");css.rel="stylesheet";css.href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css";document.head.appendChild(css);
  const sc=document.createElement("script");sc.src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js";
  sc.onload=()=>res(window.L);sc.onerror=()=>rej(new Error("leaflet"));document.head.appendChild(sc);
});}
function ttMapOpen(){
  openM("🗺️ My map",`<div id="tt-map" style="height:360px;border-radius:12px"></div><p class="mu" id="tt-map-msg" style="font-size:12px"></p>`,async()=>{
    const msg=document.getElementById("tt-map-msg");
    const pts=ttList().filter(p=>p.lat!=null&&p.lng!=null);
    try{
      const L=await ttLoadLeaflet();
      const el=document.getElementById("tt-map");if(!el)return;
      const m=L.map(el);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap"}).addTo(m);
      if(!pts.length){m.setView([7.87,80.77],7);msg.textContent="Coordinates ඇති ස්ථාන නැහැ.";return;}
      const b=pts.map(p=>[p.lat,p.lng]);
      pts.forEach(p=>{L.marker([p.lat,p.lng]).addTo(m).bindPopup(`<b>${esc(p.name)}</b>${p.day?"<br>Day "+p.day:""}`);});
      m.fitBounds(b,{padding:[30,30]});
      setTimeout(()=>m.invalidateSize(),200);
    }catch(e){if(msg)msg.textContent="Map load වුණේ නැහැ (internet එක පරීක්ෂා කරන්න).";}
  });
}
document.addEventListener("change",e=>{
  const c=e.target.closest("[data-plan-tick]");if(!c)return;
  const [kind,i]=c.dataset.planTick.split(":");const t=tripGet();
  if(t[kind]&&t[kind][+i]){t[kind][+i].done=c.checked;tripSet(t);ttRender();}
});
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-plan-add],[data-plan-del],[data-plan-preset],[data-plan-badd],[data-plan-bdel],[data-plan-rate],[data-plan-emerg],[data-plan-export],[data-plan-pdf],[data-tmove],[data-tmap]");
  if(!b)return;
  if(b.hasAttribute("data-tmap")){ttMapOpen();return;}
  if(b.dataset.tmove){ttMove(b.dataset.tmove,+b.dataset.tdir);return;}
  if(b.dataset.planExport){tripExport(b.dataset.planExport);return;}
  if(b.dataset.planPdf){tripPrint(b.dataset.planPdf);return;}
  const t=tripGet();
  if(b.dataset.planAdd){
    const kind=b.dataset.planAdd, inp=document.getElementById("pl-"+kind+"-new"), v=(inp&&inp.value||"").trim();
    if(!v)return;
    t[kind].push({t:v.slice(0,120),done:false});tripSet(t);ttRender();return;
  }
  if(b.dataset.planDel){
    const [kind,i]=b.dataset.planDel.split(":");t[kind].splice(+i,1);tripSet(t);ttRender();return;
  }
  if(b.hasAttribute("data-plan-preset")){
    const sel=document.getElementById("pl-preset");const items=TRIP_PACK[sel?sel.value:""]||[];
    if(sel)t.preset=sel.value;
    items.forEach(x=>{if(!t.packing.some(p=>p.t===x))t.packing.push({t:x,done:false});});
    tripSet(t);ttRender();return;
  }
  if(b.hasAttribute("data-plan-badd")){
    const n=(document.getElementById("bud-name").value||"").trim(), amt=parseFloat(document.getElementById("bud-amt").value);
    const cat=(document.getElementById("bud-cat")||{}).value||"Other";
    if(!n||isNaN(amt)||amt<0)return;
    t.budget=t.budget||[];t.budget.push({n:n.slice(0,60),amt,cat});tripSet(t);ttRender();return;
  }
  if(b.dataset.planBdel!==undefined){
    t.budget.splice(+b.dataset.planBdel,1);tripSet(t);ttRender();return;
  }
  if(b.hasAttribute("data-plan-rate")){
    t.rate=(document.getElementById("bud-rate").value||"").trim();tripSet(t);ttRender();return;
  }
  if(b.hasAttribute("data-plan-emerg")){
    t.emergency=(document.getElementById("em-num").value||"").trim().slice(0,300);tripSet(t);ttRender();return;
  }
});

/* ===== v103: Sri Lanka hotels & restaurants in Travel (names only, Google Maps links) ===== */
const TT_LK={
  hotel:[
    ["Galle Fort","The Heritage Hotel","Colonial-style hotel inside Galle Fort"],
    ["Galle Fort","Galle Fort Hotel","Boutique hotel in a restored 18th-century Dutch mansion"],
    ["Galle Fort","Prince of Galle","Colonial hotel in a former 18th-century stable"],
    ["Galle Fort","Fort Bazaar by Teardrop Hotels","Upscale hotel with a spa"],
    ["Galle Fort","Le Jardin du Fort","Boutique B&B with gardens"],
    ["Ella","Misty Hills Ella Resort","Hillside resort with mountain views"],
    ["Ella","Morning Dew Hotel","Boutique hotel with a rooftop pool"],
    ["Ella","Oak Ray Ella Gap Hotel","Hotel with a pool and garden on the Passara road"],
    ["Ella","Onestar Ella","Hotel close to the town and Ella Rock trail"],
    ["Ella","Zion View Ella Green Retreat","Jungle-side hotel near Ella waterfall"],
    ["Kandy","The Grand Kandyan Hotel","Hillside hotel near the town with a pool"],
    ["Kandy","Cinnamon Citadel Kandy","Riverside hotel with on-site dining"],
    ["Kandy","Kandy City Stay","Budget hotel in the city centre"],
    ["Kandy","Thilanka Hotel - Kandy","Heritage-style hotel with a pool and spa"],
    ["Kandy","Charlton Kandy Rest","Budget guest house near the Temple of the Tooth"],
    ["Colombo","Grand Oriental Hotel","Historic harbour-side hotel in Colombo Fort"],
    ["Colombo","C1 Colombo Fort","Budget hotel and hostel near Fort station"],
    ["Colombo","The Kingsbury Colombo","Five-star hotel with pool and spa"],
    ["Colombo","Cinnamon Lakeside Colombo","Luxury hotel by the lake"],
    ["Colombo","Renuka City Hotel","Mid-range hotel on Galle Road"]
  ],
  restaurant:[
    ["Galle Fort","Moi Galle Fort Restaurant, Bar & Cafe","Lounge, bar and restaurant inside the fort"],
    ["Galle Fort","The Archives Galle Fort","Fine dining and cocktail bar"],
    ["Galle Fort","1710","Calm sit-down restaurant with Sri Lankan and international dishes"],
    ["Galle Fort","Pedlar's Inn Cafe and Restaurant","Seafood and fusion, near Galle beach"],
    ["Galle Fort","The Arch Restaurant","Fine dining seafood in a historic Dutch building"],
    ["Kandy","Kurumbunkz Kandy","Rooftop restaurant near the Temple of the Tooth"],
    ["Kandy","Scooby's Hideaway","Western and Sri Lankan fusion, rooftop terrace"],
    ["Kandy","The Dope House","Lounge restaurant and bar with city views"],
    ["Kandy","Cafe Nuwara","Casual Sri Lankan and Western food"],
    ["Kandy","Hideout Lounge","Lakeside lounge and restaurant"],
    ["Ella","Rocky Ella Cafe","Eclectic cafe with rooftop seating"],
    ["Ella","Sleek Spoon Restaurant","Local homestyle dishes, cash only"],
    ["Ella","Grandma's Kitchen","Home-cooked Sri Lankan meals, cash only"],
    ["Ella","360 Ella","Multi-level restaurant with rooftop seating"],
    ["Ella","The Barn by Starbeans","Rustic fusion restaurant in the town centre"],
    ["Colombo","Chill Colombo","Asian fusion in Port City"],
    ["Colombo","Tilapiya Colombo","Seafood, BYOB, live music"],
    ["Colombo","Graze Kitchen","Buffet restaurant in a five-star hotel"],
    ["Colombo","SunsetBlu","Poolside bar at Hilton Colombo"],
    ["Colombo","Life's Good Kitchen","Casual homemade comfort food"],
    ["Hikkaduwa","Restaurant Bonbon","Peaceful restaurant on Galle Road, Hikkaduwa"]
  ]
};
function ttLkSection(type){
  const list=TT_LK[type]||[];
  if(!list.length)return "";
  const cities=[...new Set(list.map(x=>x[0]))];
  const label=type==="hotel"?"Sri Lanka hotels":"Sri Lanka restaurants";
  return `<h4 style="margin:14px 0 6px;font-size:15px">🇱🇰 ${label}</h4>`+cities.map(c=>`<div class="mu" data-cityhead="${esc(c)}" style="font-size:12px;margin:8px 0 2px">${esc(c)}</div>`+list.filter(x=>x[0]===c).map(([area,name,note])=>`<div class="card" data-city="${esc(area)}" style="padding:10px 12px"><b style="font-size:14px">${esc(name)}</b>${lkPhotoHtml(name)}<div class="mu" style="font-size:12px">${esc(note)}</div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;font-size:13px">${type==="hotel"?`<a href="${esc(ttHotelCardUrl(name,area))}" data-ht-price="${esc(name)}|${esc(area)}" target="_blank" rel="noopener">🏨 මිල බලන්න</a>`:""}<a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(name+" "+area+" Sri Lanka")}" target="_blank" rel="noopener">🗺️ Google Maps</a><button type="button" class="lnk" data-lk-map="${esc(name)}|${esc(area)}">🗺️ Map පෙන්වන්න</button><div class="mapbox" hidden style="width:100%"></div><button type="button" class="lnk" data-lkphoto="${esc(name)}">📷 Photo</button><button type="button" class="lnk" data-lk-add="${esc(name)}|${esc(area)}|${esc(type)}|${esc(note)}">➕ මගේ ස්ථාන වලට + 📷 photo</button></div></div>`).join("")).join("");
}

/* ===== v104: home screen cards (Travel, quick shortcuts, today in Sri Lanka, saved places, search suggestions) ===== */
(function(){
  const host=document.getElementById("rs-home"), sugg=document.getElementById("rs-sugg"), q=document.getElementById("q");
  if(!host)return;
  const travelCard=()=>{
    const places=ttList().filter(p=>p.day>0).sort((a,b)=>(a.day-b.day)||ttOrdSort(a,b));
    const t=tripGet(), done=t.checklist.filter(x=>x.done).length;
    const next=places[0];
    return `<div class="hc"><div class="hc-h">🧭 මගේ Travel</div>${next?`<div><b>Day ${next.day}</b> · ${esc(next.name)}</div>`:`<div class="mu" style="font-size:13px">ඊළඟ trip එකක් එක් කරලා නැහැ.</div>`}<div class="mu" style="font-size:12px">Checklist: ${done}/${t.checklist.length} done · ${esc(tripCountdownText(t))}</div><button type="button" class="hc-btn" data-hbtn="plan">Travel plan බලන්න</button></div>`;
  };
  const greetingCard=()=>{
    const h=new Date().getHours();
    const part=h<12?["සුභ උදෑසනක්","☀️"]:h<17?["සුභ දහවලක්","🌤️"]:["සුභ සන්ධ්‍යාවක්","🌙"];
    return `<div class="hc hc-greet"><div style="font-size:18px;font-weight:700">${part[1]} ${esc(part[0])}</div><div class="mu" style="font-size:13px">RESearch වෙත සාදරයෙන් පිළිගනිමු ✨</div></div>`;
  };
  const emergencyCard=()=>`<div class="hc"><div class="hc-h">🆘 හදිසි අංක (ශ්‍රී ලංකාව)</div><div class="hc-row"><a class="hc-btn" href="tel:119" style="text-decoration:none">🚓 පොලිසිය 119</a><a class="hc-btn" href="tel:1990" style="text-decoration:none">🚑 ගිලන් රථ 1990</a><a class="hc-btn" href="tel:110" style="text-decoration:none">🚒 ගිනි නිවීම 110</a></div></div>`;
  const shortcutsCard=()=>`<div class="hc"><div class="hc-h">⚡ ඉක්මන් බොත්තම්</div><div class="hc-row"><button type="button" class="hc-btn" data-hbtn="weather">🌤️ Weather</button><button type="button" class="hc-btn" data-hbtn="exam">🎓 Exam results</button><button type="button" class="hc-btn" data-hbtn="bus">🚌 Bus timetable</button></div></div>`;
  const todayCard=()=>{
    const lkr=(RATES&&RATES.LKR)?RATES.LKR.toFixed(2):"—";
    return `<div class="hc"><div class="hc-h">📊 අද Sri Lanka</div><div class="hc-grid"><div>💵 USD/LKR<b>${esc(lkr)}</b></div><div>🥇 Gold 22K<b>${esc(MARKET.gold22)}</b></div><div>⛽ Petrol 92<b>${esc(MARKET.petrol92)}</b></div><div>🛢 Diesel<b>${esc(MARKET.diesel)}</b></div></div><div id="hc-news" class="mu" style="font-size:13px;margin-top:8px">ප්‍රධාන පුවත් load වෙමින්…</div></div>`;
  };
  const savedCard=()=>{
    const list=ttList().slice(0,3);
    return `<div class="hc"><div class="hc-h">📌 සුරැකි ස්ථාන</div>${list.length?list.map(p=>`<div style="font-size:14px;margin:3px 0">${esc(TT_TYPES[p.type]||p.type)} · <b>${esc(p.name)}</b></div>`).join(""):`<div class="mu" style="font-size:13px">තවම ස්ථාන නැහැ. Travel → My places වලින් එක් කරන්න.</div>`}<button type="button" class="hc-btn" data-hbtn="mine">සියල්ල බලන්න</button></div>`;
  };
  const guideCard=()=>`<div class="hc"><div class="hc-h">🔎 Google search එක ක්‍රියා කරන විදිය</div><div class="mu" style="font-size:13px;line-height:1.7"><div>1. සොයා යෑම (Crawling): Googlebot links හඹා ගොස් පිටු සොයයි</div><div>2. ලේඛනගත කිරීම (Indexing): පිටු Index නම් ගබඩාවේ සුරකියි</div><div>3. පෙළගැස්වීම (Ranking): ගැළපෙන හොඳම ප්‍රතිඵල ඉහළින් පෙන්වයි</div></div><button type="button" class="hc-btn" data-gg="open" style="margin-top:6px">වැඩි විස්තර</button></div>`;
  function render(){
    host.innerHTML="";
    loadHeadlines();
  }
  async function loadHeadlines(){
    const el=document.getElementById("hc-news");if(!el)return;
    try{
      const d=await gj("https://api.rss2json.com/v1/api.json?rss_url="+encodeURIComponent(NS[0][1]));
      const items=(d.items||[]).slice(0,3);
      el.innerHTML=items.length?`<b>ප්‍රධාන පුවත්</b>`+items.map(i=>`<div style="margin:4px 0"><a href="${esc(i.link)}" target="_blank" rel="noopener">${esc(i.title)}</a></div>`).join(""):`<span class="mu">පුවත් දැනට නැහැ.</span>`;
    }catch(e){el.textContent="පුවත් load වුණේ නැහැ.";}
  }
  host.addEventListener("click",e=>{
    const b=e.target.closest("[data-hbtn]");if(!b)return;
    const k=b.dataset.hbtn;
    if(k==="plan"){openTravel();TT_TAB="plan";ttRender();return;}
    if(k==="mine"){openTravel();TT_TAB="mine";ttRender();return;}
    if(k==="hotels"||k==="restaurants"){openTravel();TT_TAB=k;ttRender();return;}
    if(k==="weather"){openWeather();return;}
    if(k==="exam"){doSearch("Sri Lanka exam results");return;}
    if(k==="bus"){doSearch("Sri Lanka bus timetable");return;}
  });
  render();
})();


/* ===== v108: Google ID token for server-verified identity ===== */
function authHdr(){return (typeof me!=="undefined"&&me&&me.idToken)?{"x-id-token":me.idToken}:{};}

/* ===== v109: Travel extras — itinerary copy and places search ===== */
function ttItineraryText(){
  const days={};
  ttList().filter(p=>p.day>0).forEach(p=>{(days[p.day]=days[p.day]||[]).push(p);});
  const keys=Object.keys(days).map(Number).sort((a,b)=>a-b);
  if(!keys.length)return "Itinerary හිස්.";
  return keys.map(d=>"Day "+d+"\n"+days[d].slice().sort(ttOrdSort).map((p,i)=>(i+1)+". "+p.name+(p.lat!=null?" ("+p.lat+", "+p.lng+")":"")).join("\n")).join("\n\n");
}
document.addEventListener("click",async e=>{
  const b=e.target.closest("[data-plan-copy-itin]");if(!b)return;
  const text=ttItineraryText();
  try{await navigator.clipboard.writeText(text);b.textContent="✓ Copied";setTimeout(()=>{b.textContent="📋 Itinerary copy";},1500);}
  catch(err){alert(text);}
});
document.addEventListener("input",e=>{
  if(e.target.id!=="tp-find")return;
  const v=e.target.value.trim().toLowerCase();
  document.querySelectorAll("#mbd .card").forEach(c=>{
    if(!c.querySelector("[data-plc-del]"))return;
    c.style.display=(!v||c.textContent.toLowerCase().includes(v))?"":"none";
  });
});


/* ===== v110: Travel — trip date countdown, currency converter, destination weather ===== */
function tripCountdownText(t){
  if(!t||!t.startDate)return "ගමන් දිනය සකසා නැහැ";
  const start=new Date(t.startDate+"T00:00:00"), today=new Date();today.setHours(0,0,0,0);
  const days=Math.round((start-today)/86400000);
  return days>0?`ගමනට දින ${days} ඉතිරියි`:days===0?"අද ගමන!":`ගමන දින ${-days}කට කලින් වුණා`;
}
function cvText(amt,cur){
  const a=parseFloat(amt), r=RATES&&RATES[cur], lkr=RATES&&RATES.LKR;
  if(isNaN(a)||!r||!lkr)return "—";
  return `${a.toLocaleString()} ${cur} ≈ ${(a/r*lkr).toLocaleString(undefined,{maximumFractionDigits:2})} LKR`;
}
async function ttWeather(){
  const out=document.getElementById("wx-out");if(!out)return;
  const p=ttList().filter(x=>x.lat!=null&&x.lng!=null).sort((a,b)=>((a.day||99)-(b.day||99))||ttOrdSort(a,b))[0];
  if(!p){out.textContent="Coordinates ඇති ස්ථානයක් නැහැ.";return;}
  out.textContent="Weather load වෙමින්…";
  try{
    const d=await gj(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lng}&current_weather=true`);
    const c=d.current_weather;
    out.textContent=`${p.name}: ${Math.round(c.temperature)}°C, සුළං ${c.windspeed} km/h`;
  }catch(e){out.textContent="Weather load වුණේ නැහැ (internet එක බලන්න).";}
}
document.addEventListener("click",e=>{
  if(e.target.closest("[data-plan-start]")){
    const v=(document.getElementById("trip-start")||{}).value||"";
    const t=tripGet();t.startDate=v;tripSet(t);ttRender();return;
  }
  if(e.target.closest("[data-plan-wx]")){ttWeather();return;}
});
document.addEventListener("input",e=>{
  if(e.target.id!=="cv-amt"&&e.target.id!=="cv-cur")return;
  const a=(document.getElementById("cv-amt")||{}).value, c=(document.getElementById("cv-cur")||{}).value;
  const out=document.getElementById("cv-out");if(out)out.textContent=cvText(a,c);
});


/* ===== v112: Abroad tab — destination details (time difference, currency, plug, emergency) ===== */
const TT_COUNTRIES=[
  {n:"Japan",zone:"Asia/Tokyo",cur:"JPY",plug:"A/B · 100V",em:"Police 110 · Ambulance/Fire 119"},
  {n:"Thailand",zone:"Asia/Bangkok",cur:"THB",plug:"A/B/C · 230V",em:"Police 191 · Medical 1669"},
  {n:"UAE (Dubai)",zone:"Asia/Dubai",cur:"AED",plug:"G · 230V",em:"Police 999 · Ambulance 998"},
  {n:"Singapore",zone:"Asia/Singapore",cur:"SGD",plug:"G · 230V",em:"Police 999 · Ambulance 995"},
  {n:"Malaysia",zone:"Asia/Kuala_Lumpur",cur:"MYR",plug:"G · 240V",em:"Emergency 999 or 112"},
  {n:"Qatar",zone:"Asia/Qatar",cur:"QAR",plug:"G · 240V",em:"Emergency 999"},
  {n:"Saudi Arabia",zone:"Asia/Riyadh",cur:"SAR",plug:"G · 230V",em:"Police 999 · Ambulance 997"},
  {n:"India",zone:"Asia/Kolkata",cur:"INR",plug:"C/D/M · 230V",em:"112 (confirm locally)"},
  {n:"Vietnam",zone:"Asia/Ho_Chi_Minh",cur:"VND",plug:"A/C · 220V",em:"Police 113 · Ambulance 115"},
  {n:"South Korea",zone:"Asia/Seoul",cur:"KRW",plug:"C/F · 220V",em:"Police 112 · Ambulance/Fire 119"},
  {n:"United Kingdom",zone:"Europe/London",cur:"GBP",plug:"G · 230V",em:"999 or 112"},
  {n:"France",zone:"Europe/Paris",cur:"EUR",plug:"C/E · 230V",em:"112 (EU) · Police 17"},
  {n:"Germany",zone:"Europe/Berlin",cur:"EUR",plug:"C/F · 230V",em:"112 (EU) · Police 110"},
  {n:"Italy",zone:"Europe/Rome",cur:"EUR",plug:"C/F/L · 230V",em:"112 (EU)"},
  {n:"USA (New York)",zone:"America/New_York",cur:"USD",plug:"A/B · 120V",em:"911"},
  {n:"Canada (Toronto)",zone:"America/Toronto",cur:"CAD",plug:"A/B · 120V",em:"911"},
  {n:"Australia (Sydney)",zone:"Australia/Sydney",cur:"AUD",plug:"I · 230V",em:"000"}
];
function tzOffsetMin(zone){
  const d=new Date();
  const f=new Intl.DateTimeFormat("en-US",{timeZone:zone,hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit"});
  const p=Object.fromEntries(f.formatToParts(d).map(x=>[x.type,x.value]));
  const asUTC=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);
  return Math.round((asUTC-d.getTime())/60000);
}
function ttCountryInfo(name){
  const c=TT_COUNTRIES.find(x=>x.n===name);if(!c)return "";
  const diff=tzOffsetMin(c.zone)-tzOffsetMin("Asia/Colombo");
  const sign=diff>=0?"+":"−", abs=Math.abs(diff), h=Math.floor(abs/60), m=abs%60;
  const timeTxt=diff===0?"Sri Lanka සමඟ එකම වේලාව":`Sri Lanka ට වඩා ${sign}${h}ම${m?" "+m+"මි":""}`;
  const perLkr=(RATES&&RATES[c.cur]&&RATES.LKR)?`1 ${c.cur} ≈ ${(RATES.LKR/RATES[c.cur]).toFixed(2)} LKR`:`${c.cur} rate load වුණේ නැහැ`;
  return `<div class="card" style="font-size:14px"><b>${esc(c.n)}</b>
    <div>🕒 ${esc(timeTxt)}</div>
    <div>💱 ${esc(c.cur)} · ${esc(perLkr)}</div>
    <div>🔌 Plug: ${esc(c.plug)}</div>
    <div>🚨 Emergency: ${esc(c.em)}</div>
    <div class="mu" style="font-size:12px;margin-top:6px">Emergency numbers සහ visa rules වෙනස් වෙන්න පුළුවන්. Official site එකෙන් confirm කරන්න.</div></div>`;
}
function ttCountrySection(){
  const opts=TT_COUNTRIES.map(c=>`<option value="${esc(c.n)}">${esc(c.n)}</option>`).join("");
  return `<div class="card" style="margin-bottom:10px"><label class="mu" style="font-size:12px;display:block;margin-bottom:4px">රට තෝරන්න</label>
    <select id="ab-country" class="ctl" aria-label="Destination country" style="width:100%">${opts}</select>
    <div id="ab-info" style="margin-top:8px">${ttCountryInfo(TT_COUNTRIES[0].n)}</div></div>`;
}
document.addEventListener("change",e=>{
  if(e.target.id!=="ab-country")return;
  const box=document.getElementById("ab-info");if(box)box.innerHTML=ttCountryInfo(e.target.value);
});


/* ===== v113: Restaurant & hotel cards — add to My places with a photo ===== */
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-lk-add]");if(!b)return;
  const [name,area,type,note]=b.dataset.lkAdd.split("|");
  TT_TAB="mine";ttRender();
  const nm=document.getElementById("tp-name"),tp=document.getElementById("tp-type"),nt=document.getElementById("tp-note"),st=document.getElementById("tp-status");
  if(nm)nm.value=name;
  if(tp)tp.value=type==="hotel"?"hotel":"restaurant";
  if(nt)nt.value=(area?area+" · ":"")+(note||"");
  if(st)st.textContent="📷 Photo එක තෝරලා සුරකින්න. Coordinates ඕන නම් Google Maps එකෙන් ස්ථානය තෝරලා latitude/longitude copy කරන්න.";
  const form=document.getElementById("tp-name");if(form)form.scrollIntoView({behavior:"smooth",block:"center"});
});


/* ===== v114: Google Maps embedded inside RESearch (no API key needed) ===== */
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-map-embed],[data-lk-map]");if(!b)return;
  const card=b.closest(".card");const box=card&&card.querySelector(".mapbox");if(!box)return;
  if(!box.hidden){box.hidden=true;box.innerHTML="";b.textContent=b.dataset.mapEmbed?"🗺️ Map පෙන්වන්න":"🗺️ Map පෙන්වන්න";return;}
  let src;
  if(b.dataset.mapEmbed){src="https://www.google.com/maps?q="+encodeURIComponent(b.dataset.mapEmbed)+"&z=15&output=embed";}
  else{const [n,a]=b.dataset.lkMap.split("|");src="https://www.google.com/maps?q="+encodeURIComponent(n+" "+a+" Sri Lanka")+"&z=14&output=embed";}
  box.innerHTML=`<iframe title="Google Map" src="${src}" loading="lazy" decoding="async" referrerpolicy="no-referrer-when-downgrade" style="width:100%;height:240px;border:0;border-radius:10px"></iframe>`;
  box.hidden=false;
  b.textContent="🗺️ Map වහන්න";
});


/* ===== v115: home greeting + emergency numbers card (Home) ===== */
document.head.insertAdjacentHTML("beforeend",'<style>.hc-greet{background:linear-gradient(135deg,color-mix(in srgb,var(--ac) 18%,transparent),transparent);text-align:center}.hc-greet div:first-child{letter-spacing:.2px}</style>');


/* ===== v116: ikman shortcut and per-language text size (Sinhala and Tamil are set larger) ===== */
(function(){
  const st=document.createElement("style");
  st.textContent='html[data-lang="si"] body,html[data-lang="ta"] body{line-height:1.7}'
    +'html[data-lang="si"]{font-size:calc(16px * var(--rs-fs,1) * 1.1)}'
    +'html[data-lang="ta"]{font-size:calc(16px * var(--rs-fs,1) * 1.06)}';
  document.head.appendChild(st);
  function setLangAttr(){
    const l=(typeof UL==="string"&&UL&&UL!=="auto")?UL:((navigator.language||"en").slice(0,2));
    document.documentElement.dataset.lang=(l==="si"||l==="ta")?l:"en";
  }
  document.addEventListener("rs:lang",setLangAttr);
  setLangAttr();
})();


/* ===== v118: Sri Lanka tools moved from Home into Travel (🇱🇰 ශ්‍රී ලංකා tab) ===== */
const TT_LK_TOOLS=[["🎓 Exam results","https://www.doenets.lk"],["💼 Job notices","https://www.topjobs.lk"],["🚌 Bus timetable","https://www.sltb.gov.lk"],["🌦️ Weather (DMC)","https://www.meteo.gov.lk"],["📜 Government notices","https://www.gov.lk"]];
function ttLankaTab(){
  const lkr=(RATES&&RATES.LKR)?RATES.LKR.toFixed(2):"—";
  return `<h4 style="margin:6px 0;font-size:15px">🔗 ශ්‍රී ලංකා සේවා</h4>
  <div class="grid">${TT_LK_TOOLS.map(([n,u])=>`<a class="btn" style="text-decoration:none;display:block" target="_blank" rel="noopener" href="${esc(u)}">${esc(n)}</a>`).join("")}</div>
  <h4 style="margin:14px 0 6px;font-size:15px">⚡ ඉක්මන් බොත්තම්</h4>
  <div class="row" style="flex-wrap:wrap">
    <button type="button" class="btn" data-lkq="weather">🌤️ Weather</button>
    <button type="button" class="btn" data-lkq="exam">🎓 Exam results</button>
    <button type="button" class="btn" data-lkq="bus">🚌 Bus timetable</button>
  </div>
  <h4 style="margin:14px 0 6px;font-size:15px">📊 අද Sri Lanka</h4>
  <div class="card"><div class="hc-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:13px">
    <div>💵 USD/LKR<b style="display:block;font-size:15px">${esc(lkr)}</b></div>
    <div>🥇 Gold 22K<b style="display:block;font-size:15px">${MARKET.gold22&&MARKET.gold22!=="—"?esc(MARKET.gold22):'<a href="https://goldpricetoday.lk" target="_blank" rel="noopener">live බලන්න ↗</a>'}</b></div>
    <div>⛽ Petrol 92<b style="display:block;font-size:15px">${esc(MARKET.petrol92)}</b></div>
    <div>🛢 Diesel<b style="display:block;font-size:15px">${esc(MARKET.diesel)}</b></div>
  </div>
  <div class="mu" style="font-size:11px;margin-top:6px">⛽ ඉන්ධන මිල වෙනස් වෙන්න පුළුවන් — ගමනට කලින් live මිල බලන්න. 🥇 රත්තරන් මිල live link එකෙන්.</div>
  <div id="lk-news" class="mu" style="font-size:13px;margin-top:8px">ප්‍රධාන පුවත් load වෙමින්…</div></div>` + ttFamousHtml(); /* RS_TRAVEL_FRESH11 */
}
let ttLkNewsAt=0,ttLkNewsTriedAt=0; /* RS_TRAVEL_FRESH11: LK news stamped + hourly auto-refresh, old headlines kept on failure */
async function ttLoadLkNews(){
  const el=document.getElementById("lk-news");if(!el)return;
  if(Date.now()-ttLkNewsTriedAt<60000)return;
  ttLkNewsTriedAt=Date.now();
  try{
    const d=await gj("https://api.rss2json.com/v1/api.json?rss_url="+encodeURIComponent(NS[0][1]));
    const items=(d.items||[]).slice(0,3);
    if(items.length){ttLkNewsAt=Date.now();
      el.innerHTML=`<b>ප්‍රධාන පුවත්</b> <span style="font-size:11px">· source ${esc(NS[0][0])} · update වුණා ${esc(ttClock(ttLkNewsAt))} · පැයකට වරක් auto-refresh</span>`+items.map(i=>{const pd=i.pubDate?Date.parse(String(i.pubDate).replace(" ","T")):0;return `<div style="margin:4px 0"><a href="${esc(i.link)}" target="_blank" rel="noopener">${esc(i.title)}</a>${pd?` <span style="font-size:11px">· ${esc(ttClock(pd))}</span>`:""}</div>`;}).join(""); /* RS_TRAVEL_FRESH12 news source + headline time */
    }else if(!ttLkNewsAt){el.innerHTML=`<span class="mu">පුවත් දැනට නැහැ.</span>`;}
  }catch(e){if(!ttLkNewsAt)el.textContent="පුවත් load වුණේ නැහැ.";}
}
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-lkq]");if(!b)return;
  const k=b.dataset.lkq;
  if(k==="weather"){openWeatherCity();return;}
  if(k==="exam"){doSearch("Sri Lanka exam results");return;}
  if(k==="bus"){doSearch("Sri Lanka bus timetable");return;}
});


/* ===== v119: hide unwanted search suggestions (word list from config.js moderation.blockedWords) ===== */
function sugBlocked(text){
  const list=((window.RS_CONFIG||{}).moderation||{}).blockedWords||[];
  const t=String(text||"").toLowerCase();
  return list.some(w=>w&&t.includes(String(w).toLowerCase()));
}


/* ===== v120: weather city picker, faster search (shorts/videos render after main results), Travel labels per language, search cache note ===== */
window.WX_CITIES={"Colombo":[6.93,79.85],"Kandy":[7.29,80.63],"Galle":[6.03,80.22],"Jaffna":[9.66,80.02],"Trincomalee":[8.57,81.23],"Anuradhapura":[8.31,80.40],"Batticaloa":[7.71,81.70],"Nuwara Eliya":[6.97,80.78],"Matara":[5.95,80.54]};
function openWeatherCity(){
  const cur=localStorage.getItem("rs_wx_city")||"Colombo";
  const opts=Object.keys(WX_CITIES).map(c=>`<option value="${esc(c)}"${c===cur?" selected":""}>${esc(c)}</option>`).join("");
  openM("☁️ කාලගුණය — ප්‍රදේශය","<label class=\"mu\" style=\"font-size:13px;display:block;margin-bottom:6px\">ප්‍රදේශය තෝරන්න</label><select id=\"wx-city\" class=\"ctl\" aria-label=\"Weather city\" style=\"width:100%\">"+opts+"</select><button type=\"button\" class=\"btn pri\" id=\"wx-go\" style=\"margin-top:10px;width:100%\">☁️ කාලගුණය පෙන්වන්න</button>",()=>{
    const go=document.getElementById("wx-go");
    if(go)go.addEventListener("click",()=>{const sel=document.getElementById("wx-city");if(sel)localStorage.setItem("rs_wx_city",sel.value);openWeather();});
  });
}
/* Shorts and videos render after the main results, so the page shows results sooner */
(function(){
  const seqWrap=window.doSearch;
  let seq=0;
  window.doSearch=function(){seq++;window.__rsSeq=seq;return seqWrap.apply(this,arguments);};
  ["renderShorts","renderVideos"].forEach(name=>{
    const orig=window[name];if(typeof orig!=="function")return;
    window[name]=function(){
      const args=arguments,mine=window.__rsSeq,self=this;
      setTimeout(()=>{if(window.__rsSeq===mine)orig.apply(self,args);},600);
    };
  });
})();
/* Travel labels: Sinhala (default), English or Tamil, following the app language */
const TT_LANG_HEAD=[
  ["Trip checklist","ගමන් පරීක්ෂා ලැයිස්තුව","பயணச் சரிபார்ப்பு பட்டியல்"],
  ["Packing list","බෑගයට දැමිය යුතු දේ","பேக்கிங் பட்டியல்"],
  ["Budget (LKR)","අයවැය (LKR)","வரவுசெலவு (LKR)"],
  ["Emergency","හදිසි අවස්ථා","அவசரநிலை"],
  ["Phrasebook","වචන පොත","சொற்றொடர் நூல்"],
  ["Itinerary","සංචාර සැලැස්ම","பயணத் திட்டம்"],
  ["Currency converter","මුදල් පරිවර්තකය","நாணய மாற்றி"],
  ["Destination weather","ගමනාන්ත කාලගුණය","இலக்கு வானிலை"],
  ["Trip date","ගමන් දිනය","பயண நாள்"]
];
const TT_LANG_TABS=[
  ["🏨 හෝටල්","🏨 Hotels","🏨 ஹோட்டல்கள்"],
  ["✈️ ගමන්","✈️ Transport","✈️ போக்குவரத்து"],
  ["🍽️ අවන්හල්","🍽️ Restaurants","🍽️ உணவகங்கள்"],
  ["🌍 විදේශ","🌍 Abroad","🌍 வெளிநாடு"],
  ["📌 මගේ ස්ථාන","📌 My places","📌 என் இடங்கள்"],
  ["🗓️ සැලැස්ම","🗓️ Plan","🗓️ திட்டம்"],
  ["🇱🇰 ශ්‍රී ලංකා","🇱🇰 Sri Lanka","🇱🇰 இலங்கை"]
];
function ttLang(){
  const v=(typeof UL==="string"&&UL&&UL!=="auto")?UL:(navigator.language||"en").slice(0,2);
  return ["en","si","ta"].includes(v)?v:"en";
}
function ttLocalize(html){
  const l=ttLang();let out=html;
  if(l!=="si")TT_LANG_TABS.forEach(([si,en,ta])=>{out=out.split(si).join(l==="en"?en:ta);});
  if(l!=="en")TT_LANG_HEAD.forEach(([en,si,ta])=>{out=out.split(en).join(l==="si"?si:ta);});
  return out;
}


/* ===== v121: main screen text follows the app language (Sinhala, English, Tamil) and text size is set per language ===== */
const HOME_I18N=[
  {en:"Search the world in any language",si:"ඕනෑම භාෂාවකින් ලොව සොයන්න",ta:"எந்த மொழியிலும் உலகைத் தேடுங்கள்"},
  {en:"I'm Feeling Lucky",si:"මට වාසනාව",ta:"அதிர்ஷ்டம்"},
  {en:"Sri Lanka tools",si:"ශ්‍රී ලංකා මෙවලම්",ta:"இலங்கை கருவிகள்"},
  {en:"Popular sites",si:"ජනප්‍රිය අඩවි",ta:"பிரபல தளங்கள்"},
  {en:"Exam results",si:"විභාග ප්‍රතිඵල",ta:"தேர்வு முடிவுகள்"},
  {en:"Bus timetable",si:"බස් කාලසටහන",ta:"பேருந்து நேரம்"},
  {en:"Weather",si:"කාලගුණය",ta:"வானிலை"},
  {en:"Weather (DMC)",si:"කාලගුණය (DMC)",ta:"வானிலை (DMC)"},
  {en:"Job notices",si:"රැකියා දැන්වීම්",ta:"வேலை அறிவிப்புகள்"},
  {en:"Government notices",si:"රජයේ දැන්වීම්",ta:"அரசு அறிவிப்புகள்"},
  {en:"Today Sri Lanka",si:"අද ශ්‍රී ලංකාව",ta:"இன்று இலங்கை"},
  {en:"Top news",si:"ප්‍රධාන පුවත්",ta:"முக்கியச் செய்திகள்"},
  {en:"Good morning",si:"සුභ උදෑසනක්",ta:"காலை வணக்கம்"},
  {en:"Good afternoon",si:"සුභ දහවලක්",ta:"மதிய வணக்கம்"},
  {en:"Good evening",si:"සුභ සන්ධ්‍යාවක්",ta:"மாலை வணக்கம்"},
  {en:"Welcome to RESearch",si:"RESearch වෙත සාදරයෙන් පිළිගනිමු",ta:"RESearch க்கு வரவேற்கிறோம்"},
  {en:"Emergency numbers (Sri Lanka)",si:"හදිසි අංක (ශ්‍රී ලංකාව)",ta:"அவசர எண்கள் (இலங்கை)"},
  {en:"Police 119",si:"පොලිසිය 119",ta:"காவல்துறை 119"},
  {en:"Ambulance 1990",si:"ගිලන් රථ 1990",ta:"ஆம்புலன்ஸ் 1990"},
  {en:"Fire 110",si:"ගිනි නිවීම 110",ta:"தீயணைப்பு 110"},
  {en:"Gold 22K",si:"රන් 22K",ta:"தங்கம் 22K"},
  {en:"Petrol 92",si:"පෙට්‍රල් 92",ta:"பெட்ரோல் 92"},
  {en:"Diesel",si:"ඩීසල්",ta:"டீசல்"},
  {en:"Saved places",si:"සුරැකි ස්ථාන",ta:"சேமித்த இடங்கள்"},
  {en:"Quick",si:"ඉක්මන් බොත්තම්",ta:"விரைவு"}
];
function homeLang(){
  const v=(typeof UL==="string"&&UL&&UL!=="auto")?UL:(navigator.language||"en").slice(0,2);
  return ["en","si","ta"].includes(v)?v:"en";
}
function homeKeyOf(text){
  const core=text.replace(/^[^\p{L}\p{N}]+/u,"").trim();
  return HOME_I18N.find(e=>e.en===core||e.si===core||e.ta===core)||null;
}
function translateHome(){
  const roots=[document.getElementById("home"),document.getElementById("rs-home")].filter(Boolean);
  const lang=homeLang();
  roots.forEach(root=>{
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    const nodes=[];let n;while((n=walker.nextNode()))nodes.push(n);
    nodes.forEach(node=>{
      if(node.parentElement&&/^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(node.parentElement.tagName))return;
      const raw=node.textContent;if(!raw||!raw.trim())return;
      if(!node.__rsKey){const e=homeKeyOf(raw);if(!e)return;node.__rsKey=e;}
      const prefix=(raw.match(/^[^\p{L}\p{N}]*/u)||[""])[0];
      const trail=(raw.match(/\s*$/)||[""])[0];
      node.textContent=prefix+node.__rsKey[lang]+trail;
    });
  });
}
(function(){
  const st=document.createElement("style");
  st.textContent='html[data-lang="si"]{font-size:calc(16px * var(--rs-fs,1) * 1.14)}'
    +'html[data-lang="ta"]{font-size:calc(16px * var(--rs-fs,1) * 1.1)}'
    +'html[data-lang="si"] #home .hc-h,html[data-lang="si"] #home b{font-size:1.05em}';
  document.head.appendChild(st);
})();
document.addEventListener("rs:lang",()=>{translateHome();});
translateHome();


/* ===== v122: Travel texts follow the app language (UI labels, headings, buttons, placeholders, checklist, phrasebook) ===== */
const TT_I18N=[
  {si:"හෝටල්",en:"Hotels",ta:"ஹோட்டல்கள்"},
  {si:"අවන්හල්",en:"Restaurants",ta:"உணவகங்கள்"},
  {si:"විදේශ",en:"Abroad",ta:"வெளிநாடு"},
  {si:"මගේ ස්ථාන",en:"My places",ta:"என் இடங்கள்"},
  {si:"සැලැස්ම",en:"Plan",ta:"திட்டம்"},
  {si:"ශ්‍රී ලංකා",en:"Sri Lanka",ta:"இலங்கை"},
  {si:"Hotels සොයන්න:",en:"Search hotels:",ta:"ஹோட்டல்களைத் தேடு:"},
  {si:"Restaurants සොයන්න:",en:"Search restaurants:",ta:"உணவகங்களைத் தேடு:"},
  {si:"මා ළඟ",en:"Near me",ta:"அருகில்"},
  {si:"ඔයා සුරැකූ hotels",en:"Your saved hotels",ta:"நீங்கள் சேமித்த ஹோட்டல்கள்"},
  {si:"ඔයා සුරැකූ restaurants",en:"Your saved restaurants",ta:"நீங்கள் சேமித்த உணவகங்கள்"},
  {si:"Sri Lanka hotels",en:"Sri Lanka hotels",ta:"இலங்கை ஹோட்டல்கள்"},
  {si:"Sri Lanka restaurants",en:"Sri Lanka restaurants",ta:"இலங்கை உணவகங்கள்"},
  {si:"Map පෙන්වන්න",en:"Show map",ta:"வரைபடம் காட்டு"},
  {si:"Map වහන්න",en:"Hide map",ta:"வரைபடத்தை மூடு"},
  {si:"මගේ ස්ථාන වලට + 📷 photo",en:"Add to my places + 📷 photo",ta:"என் இடங்களில் சேர் + 📷 புகைப்படம்"},
  {si:"Google Maps ගෙන් බලන්න",en:"Open in Google Maps",ta:"Google Maps இல் பார்க்கவும்"},
  {si:"තවම නැහැ. \"My places\" වලින් එක් කරන්න.",en:"None yet. Add from \"My places\".",ta:"இன்னும் இல்லை. \"என் இடங்கள்\" இல் சேர்க்கவும்."},
  {si:"විදේශ ගමන් සඳහා ප්‍රයෝජනවත් links. Visa සහ passport නීති වෙනස් වෙනවා, තීරණයට කලින් official site එකෙන් confirm කරන්න.",en:"Useful links for foreign travel. Visa and passport rules change; confirm on the official site before deciding.",ta:"வெளிநாட்டுப் பயணத்திற்கான பயனுள்ள இணைப்புகள். விசா மற்றும் கடவுச்சீட்டு விதிகள் மாறக்கூடும்; முடிவெடுக்கும் முன் அதிகாரப்பூர்வ தளத்தில் உறுதிப்படுத்தவும்."},
  {si:"රට තෝරන්න",en:"Choose country",ta:"நாட்டைத் தேர்வு செய்க"},
  {si:"හදිසි අවස්ථා numbers සහ visa rules වෙනස් වෙන්න පුළුවන්. Official site එකෙන් confirm කරන්න.",en:"Emergency numbers and visa rules may change. Confirm on the official site.",ta:"அவசர எண்களும் விசா விதிகளும் மாறலாம். அதிகாரப்பூர்வ தளத்தில் உறுதிப்படுத்தவும்."},
  {si:"Sri Lanka Immigration (passport & visa)",en:"Sri Lanka Immigration (passport & visa)",ta:"இலங்கை குடியேற்றம் (கடவுச்சீட்டு & விசா)"},
  {si:"Sri Lanka Foreign Ministry",en:"Sri Lanka Foreign Ministry",ta:"இலங்கை வெளியுறவு அமைச்சு"},
  {si:"Sri Lanka Tourism",en:"Sri Lanka Tourism",ta:"இலங்கை சுற்றுலா"},
  {si:"Wikivoyage travel guides",en:"Wikivoyage travel guides",ta:"Wikivoyage பயண வழிகாட்டிகள்"},
  {si:"+ නව ස්ථානයක් එක් කරන්න",en:"Add new place",ta:"புதிய இடத்தைச் சேர்"},
  {si:"Hotel",en:"Hotel",ta:"ஹோட்டல்"},
  {si:"Restaurant",en:"Restaurant",ta:"உணவகம்"},
  {si:"Place",en:"Place",ta:"இடம்"},
  {si:"Day: නැත",en:"Day: none",ta:"நாள்: இல்லை"},
  {si:"මගේ location",en:"My location",ta:"என் இருப்பிடம்"},
  {si:"Photos (උපරිම 4, විශාලත්වය අඩු වෙනවා)",en:"Photos (up to 4, resized automatically)",ta:"புகைப்படங்கள் (அதிகபட்சம் 4, தானாக அளவு மாற்றப்படும்)"},
  {si:"සුරකින්න",en:"Save",ta:"சேமி"},
  {si:"තවම ස්ථාන නැහැ.",en:"No places yet.",ta:"இன்னும் இடங்கள் இல்லை."},
  {si:"මේවා මේ device එකේ විතරයි. අනිත් අය ට පෙන්වීමට cloud සැකසුම් (Supabase/R2) ඕන.",en:"These are stored only on this device. Showing them to others needs cloud setup (Supabase/R2).",ta:"இவை இந்தச் சாதனத்தில் மட்டுமே சேமிக்கப்படும். மற்றவர்களுக்குக் காட்ட கிளவுட் அமைப்பு (Supabase/R2) தேவை."},
  {si:"ස්ථාන සොයන්න (නම / විස්තරය)",en:"Search places (name / note)",ta:"இடங்களைத் தேடு (பெயர் / விவரம்)"},
  {si:"නම",en:"Name",ta:"பெயர்"},
  {si:"විස්තරය",en:"Note",ta:"விவரம்"},
  {si:"Latitude",en:"Latitude",ta:"அட்சரேகை"},
  {si:"Longitude",en:"Longitude",ta:"தீர்க்கரேகை"},
  {si:"Video link (YouTube / TikTok / Facebook / Instagram)",en:"Video link (YouTube / TikTok / Facebook / Instagram)",ta:"வீடியோ இணைப்பு (YouTube / TikTok / Facebook / Instagram)"},
  {si:"ගමන් පරීක්ෂා ලැයිස්තුව",en:"Trip checklist",ta:"பயணச் சரிபார்ப்பு பட்டியல்"},
  {si:"Passport validity checked (rules differ by country)",en:"Passport validity checked (rules differ by country)",ta:"கடவுச்சீட்டு செல்லுபடி சரிபார்க்கப்பட்டது (நாடுகளுக்கு ஏற்ப விதிகள் வேறுபடும்)"},
  {si:"Visa or entry permit confirmed",en:"Visa or entry permit confirmed",ta:"விசா அல்லது நுழைவு அனுமதி உறுதி"},
  {si:"Flight tickets saved",en:"Flight tickets saved",ta:"விமான டிக்கெட்டுகள் சேமிக்கப்பட்டன"},
  {si:"Hotel bookings saved",en:"Hotel bookings saved",ta:"ஹோட்டல் முன்பதிவுகள் சேமிக்கப்பட்டன"},
  {si:"Travel insurance",en:"Travel insurance",ta:"பயணக் காப்பீடு"},
  {si:"Bank and cards informed",en:"Bank and cards informed",ta:"வங்கி மற்றும் அட்டைகள் அறிவிக்கப்பட்டன"},
  {si:"SIM or eSIM arranged",en:"SIM or eSIM arranged",ta:"SIM அல்லது eSIM ஏற்பாடு"},
  {si:"Copies of documents saved offline",en:"Copies of documents saved offline",ta:"ஆவணங்களின் நகல்கள் ஆஃப்லைனில் சேமிப்பு"},
  {si:"+ එකතු",en:"+ Add",ta:"+ சேர்"},
  {si:"බෑගයට දැමිය යුතු දේ",en:"Packing list",ta:"பேக்கிங் பட்டியல்"},
  {si:"Preset එකතු කරන්න",en:"Add preset",ta:"முன்னமைவைச் சேர்"},
  {si:"හිස්.",en:"Empty.",ta:"காலி."},
  {si:"අයවැය (LKR)",en:"Budget (LKR)",ta:"வரவுசெலவு (LKR)"},
  {si:"ප්‍රවාහනය",en:"Transport",ta:"போக்குவரத்து"},
  {si:"නවාතැන්",en:"Stay",ta:"தங்குமிடம்"},
  {si:"ආහාර",en:"Food",ta:"உணவு"},
  {si:"ක්‍රියාකාරකම්",en:"Activities",ta:"நடவடிக்கைகள்"},
  {si:"මිලදී ගැනීම්",en:"Shopping",ta:"ஷாப்பிங்"},
  {si:"වෙනත්",en:"Other",ta:"மற்றவை"},
  {si:"Rate සුරකින්න",en:"Save rate",ta:"விகிதத்தைச் சேமி"},
  {si:"හදිසි අවස්ථා",en:"Emergency",ta:"அவசரநிலை"},
  {si:"වචන පොත (උච්චාරණය approximate)",en:"Phrasebook (approximate pronunciation)",ta:"சொற்றொடர் நூல் (தோராயமான உச்சரிப்பு)"},
  {si:"ජපන්",en:"Japanese",ta:"ஜப்பானியம்"},
  {si:"තායි",en:"Thai",ta:"தாய்"},
  {si:"අරාබි",en:"Arabic",ta:"அரபு"},
  {si:"ප්‍රංශ",en:"French",ta:"பிரெஞ்சு"},
  {si:"ආයුබෝවන්:",en:"Hello:",ta:"வணக்கம்:"},
  {si:"ස්තුතියි:",en:"Thank you:",ta:"நன்றி:"},
  {si:"සමාවන්න:",en:"Excuse me / sorry:",ta:"மன்னிக்கவும்:"},
  {si:"වැසිකිළිය කොහේද?:",en:"Where is the toilet?:",ta:"கழிப்பறை எங்கே?:"},
  {si:"කීයද?:",en:"How much?:",ta:"எவ்வளவு?:"},
  {si:"ඔයා ඉංග්‍රීසි කතා කරනවාද?:",en:"Do you speak English?:",ta:"நீங்கள் ஆங்கிலம் பேசுவீர்களா?:"},
  {si:"රසයි:",en:"Delicious:",ta:"சுவையானது:"},
  {si:"කරුණාකර:",en:"Please:",ta:"தயவுசெய்து:"},
  {si:"ගමන් දිනය",en:"Trip date",ta:"பயண நாள்"},
  {si:"ගමන් දිනය සකසා නැහැ",en:"Trip date not set",ta:"பயண நாள் அமைக்கப்படவில்லை"},
  {si:"මුදල් පරිවර්තකය",en:"Currency converter",ta:"நாணய மாற்றி"},
  {si:"පළමු ස්ථානයේ weather",en:"Weather at first place",ta:"முதல் இடத்தின் வானிலை"},
  {si:"Itinerary copy",en:"Copy itinerary",ta:"பயணத் திட்டத்தை நகலெடு"},
  {si:"✓ Copied",en:"✓ Copied",ta:"✓ நகலெடுக்கப்பட்டது"},
  {si:"දිශා",en:"Directions",ta:"வழி"},
  {si:"Delete",en:"Delete",ta:"நீக்கு"},
  {si:"▶ Video",en:"▶ Video",ta:"▶ வீடியோ"},
  {si:"ශ්‍රී ලංකා සේවා",en:"Sri Lanka services",ta:"இலங்கை சேவைகள்"},
  {si:"ඉක්මන් බොත්තම්",en:"Quick buttons",ta:"விரைவு பொத்தான்கள்"},
  {si:"අද Sri Lanka",en:"Today Sri Lanka",ta:"இன்று இலங்கை"},
  {si:"ප්‍රධාන පුවත් load වෙමින්…",en:"Loading top news…",ta:"முக்கியச் செய்திகள் ஏற்றப்படுகின்றன…"}
];
function ttLangNow(){
  const v=(typeof UL==="string"&&UL&&UL!=="auto")?UL:(navigator.language||"en").slice(0,2);
  return ["en","si","ta"].includes(v)?v:"en";
}
function translateTextIn(root,list){
  const lang=ttLangNow();
  const find=(text)=>{const core=text.replace(/^[^\p{L}\p{N}]+/u,"").trim();return list.find(e=>e.en===core||e.si===core||e.ta===core)||null;};
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const nodes=[];let n;while((n=walker.nextNode()))nodes.push(n);
  nodes.forEach(node=>{
    if(node.parentElement&&/^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(node.parentElement.tagName))return;
    const raw=node.textContent;if(!raw||!raw.trim())return;
    if(!node.__rsTt){const e=find(raw);if(!e)return;node.__rsTt=e;}
    const prefix=(raw.match(/^[^\p{L}\p{N}]*/u)||[""])[0];
    const trail=(raw.match(/\s*$/)||[""])[0];
    node.textContent=prefix+node.__rsTt[lang]+trail;
  });
  root.querySelectorAll("[placeholder],[aria-label]").forEach(el=>{
    ["placeholder","aria-label"].forEach(attr=>{
      const v=el.getAttribute(attr);if(!v)return;
      const key=el.__rsAttr&&el.__rsAttr[attr];
      const e=key||list.find(x=>x.en===v||x.si===v||x.ta===v);
      if(!e)return;
      el.__rsAttr=el.__rsAttr||{};el.__rsAttr[attr]=e;
      el.setAttribute(attr,e[lang]);
    });
  });
  root.querySelectorAll("option").forEach(o=>{
    const t=o.textContent.trim();if(!t)return;
    const e=o.__rsOpt||list.find(x=>x.en===t||x.si===t||x.ta===t);
    if(!e)return;o.__rsOpt=e;o.textContent=e[lang];
  });
}
/* Travel tab: after each render, and on language change, translate the tab content */
const _ttRenderOrig=ttRender;
ttRender=function(){_ttRenderOrig.apply(this,arguments);const mbd=document.getElementById("mbd");if(mbd&&mbd.isConnected)translateTextIn(mbd,TT_I18N.concat(HOME_I18N));};
document.addEventListener("rs:lang",()=>{const mbd=document.getElementById("mbd");if(mbd&&mbd.isConnected)translateTextIn(mbd,TT_I18N.concat(HOME_I18N));});


/* ===== v123: Bonbon (Hikkaduwa) and a photo per Sri Lanka card, stored on this device ===== */
function lkPhotoHtml(name){
  const p=RS.get("rs_lkphotos",{})[name];
  return p?`<img src="${esc(p)}" alt="${esc(name)}" loading="lazy" decoding="async" style="width:100%;border-radius:10px;margin:6px 0;max-height:200px;object-fit:cover">`:"";
}
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-lkphoto]");if(!b)return;
  const name=b.dataset.lkphoto;
  const inp=document.createElement("input");
  inp.type="file";inp.accept="image/*";inp.style.display="none";document.body.appendChild(inp);
  inp.addEventListener("change",async()=>{
    const f=inp.files&&inp.files[0];inp.remove();
    if(!f||!f.type.startsWith("image/"))return;
    try{
      const url=await ttCompress(f);
      const map=RS.get("rs_lkphotos",{});
      map[name]=url;
      localStorage.setItem("rs_lkphotos",JSON.stringify(map));
      ttRender();
    }catch(err){alert("Photo එක සුරකින්න බැහැ. වෙනත් photo එකක් උත්සාහ කරන්න.");}
  });
  inp.click();
});


/* ===== v124: owner-only setup details; public pages show none ===== */
if(!window.RS_DEBUG){const st=document.createElement("style");st.textContent="#svc{display:none!important}";document.head.appendChild(st);}


/* ===== v125: Travel — more Sri Lanka places, edit places and budget rows, visited places, filters, city buttons, reset, WhatsApp share, itinerary PDF ===== */
/* 7) More Sri Lanka places (names and areas checked on Google Places; notes are short descriptions written here) */
TT_LK.hotel.push(
  ["Negombo","Hotel J Negombo","Beachfront hotel with a pool and rooftop bar"],
  ["Negombo","Negombo Boutique Villa","Villa with a pool, close to the station"],
  ["Negombo","Daffon Villa Guest House","Family guest house near the airport road"],
  ["Mirissa","The Slow Vegan Hotel","Beachside hotel with vegan kitchen"],
  ["Mirissa","Hotel Vacanza","Guest house in the centre, close to the beach"],
  ["Mirissa","Kiss Blossom","Quiet hotel a short ride from Mirissa town"],
  ["Sigiriya","Sanu Homestay","Family homestay with home-cooked meals"],
  ["Sigiriya","Akash TreeHouse","Treehouse-style hotel in nature"],
  ["Sigiriya","Sigiriya's Heaven Villa","Small villa, walking distance to Lion Rock"],
  ["Nuwara Eliya","Jetwing St. Andrews","Colonial-style hotel in the town"],
  ["Nuwara Eliya","Queenswood Cottage","Cottage hotel near the town and lake"],
  ["Nuwara Eliya","La Luna Cabins","Cabins with views of Piduruthalagala"],
  ["Unawatuna","Angel Beach Unawatuna","Beachfront boutique resort"],
  ["Unawatuna","Agnus Unawatuna","Upmarket hotel with a pool"],
  ["Unawatuna","Unawatuna Guest","Guest house with a café in the centre"]
);
TT_LK.restaurant.push(
  ["Mirissa","Concept La Mer","Seafood restaurant and cocktail bar"],
  ["Mirissa","Petti Petti Mirissa","Beachfront restaurant with rooftop seating"],
  ["Mirissa","Tuana Mirissa","Restaurant and cocktail lounge"],
  ["Mirissa","Ikiri Mirissa","Fusion café and bar in the town"],
  ["Sigiriya","Sigiriya Wew Thawulla Restaurant","Sri Lankan and fusion food by the lake"],
  ["Sigiriya","Chill Hut sigiriya","Casual Sri Lankan restaurant, open-air"],
  ["Sigiriya","Alloro Chooti Restaurant Sigiriya","Local Sri Lankan restaurant"],
  ["Nuwara Eliya","Ceylon Kitchen","Family Sri Lankan and international restaurant"],
  ["Nuwara Eliya","Eat More Restaurant","Casual Sri Lankan restaurant"],
  ["Nuwara Eliya","Themparadu","Open-air restaurant overlooking Victoria Park"],
  ["Nuwara Eliya","Scented Garden Pub & Cafe Blackpool","Farm-style pub and café by a stream"]
);

/* 3) edit a budget row: load it into the form, then save the change */
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-plan-bedit]");if(!b)return;
  const t=tripGet();const i=+b.dataset.planBedit;const x=(t.budget||[])[i];if(!x)return;
  window.BUD_EDIT=i;
  document.getElementById("bud-name").value=x.n;
  document.getElementById("bud-amt").value=x.amt;
  const c=document.getElementById("bud-cat");if(c)c.value=x.cat||"Other";
  const add=document.querySelector("[data-plan-badd]");if(add)add.textContent="💾 යාවත්කාල කරන්න";
  document.getElementById("bud-name").scrollIntoView({behavior:"smooth",block:"center"});
},true);
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-plan-badd]");if(!b||window.BUD_EDIT===undefined||window.BUD_EDIT===null)return;
  e.stopImmediatePropagation();
  const t=tripGet();const i=window.BUD_EDIT;
  const n=(document.getElementById("bud-name").value||"").trim(), amt=parseFloat(document.getElementById("bud-amt").value);
  const cat=(document.getElementById("bud-cat")||{}).value||"Other";
  if(!n||isNaN(amt)||amt<0||!t.budget||!t.budget[i])return;
  t.budget[i]={n:n.slice(0,60),amt,cat};tripSet(t);
  window.BUD_EDIT=null;ttRender();
},true);

/* 1) edit a saved place: the form is filled and saving updates it */
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-plc-edit]");if(!b)return;
  const p=ttList().find(x=>x.id===b.dataset.plcEdit);if(!p)return;
  window.TT_EDIT_ID=p.id;
  const set=(id,v)=>{const el=document.getElementById(id);if(el)el.value=v;};
  set("tp-name",p.name);set("tp-type",p.type);set("tp-lat",p.lat==null?"":p.lat);set("tp-lng",p.lng==null?"":p.lng);
  set("tp-day",String(p.day||0));set("tp-note",p.note||"");set("tp-video",(p.videos&&p.videos[0])||"");
  const sv=document.querySelector("[data-plc-save]");if(sv)sv.textContent="💾 යාවත්කාල කරන්න";
  const st=document.getElementById("tp-status");if(st)st.textContent="Edit mode: වෙනස් කරලා යාවත්කාල කරන්න.";
  document.getElementById("tp-name").scrollIntoView({behavior:"smooth",block:"center"});
},true);
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-plc-save]");if(!b||!window.TT_EDIT_ID)return;
  e.stopImmediatePropagation();
  const get=id=>(document.getElementById(id)||{value:""}).value.trim();
  const name=get("tp-name");
  const latS=get("tp-lat"),lngS=get("tp-lng");
  let lat=null,lng=null;
  if(latS||lngS){lat=parseFloat(latS);lng=parseFloat(lngS);if(isNaN(lat)||isNaN(lng)||lat<-90||lat>90||lng<-180||lng>180){const st=document.getElementById("tp-status");if(st)st.textContent="Latitude/Longitude නිවැරදි නැහැ.";return;}}
  const video=get("tp-video");
  if(!name){const st=document.getElementById("tp-status");if(st)st.textContent="නම ඇතුළත් කරන්න.";return;}
  if(video&&!ttVideoOk(video)){const st=document.getElementById("tp-status");if(st)st.textContent="Video link: YouTube, TikTok, Facebook හෝ Instagram පමණයි.";return;}
  const list=ttList();const i=list.findIndex(x=>x.id===window.TT_EDIT_ID);
  if(i<0){window.TT_EDIT_ID=null;return;}
  list[i]=Object.assign({},list[i],{type:get("tp-type")||list[i].type,name,lat,lng,day:parseInt(get("tp-day"),10)||0,note:get("tp-note").slice(0,500),videos:video?[video]:[]});
  ttStore(list);window.TT_EDIT_ID=null;TT_TAB="mine";ttRender();
},true);

/* 6) visited toggle */
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-plc-visit]");if(!b)return;
  const list=ttList();const p=list.find(x=>x.id===b.dataset.plcVisit);if(!p)return;
  p.visited=!p.visited;ttStore(list);ttRender();
});

/* 5) combined filters for My places (type, day, visited and the text search) */
function ttApplyPlaceFilters(){
  const q=((document.getElementById("tp-find")||{}).value||"").trim().toLowerCase();
  const ty=(document.getElementById("tp-f-type")||{}).value||"";
  const dy=(document.getElementById("tp-f-day")||{}).value;
  const vi=(document.getElementById("tp-f-visit")||{}).value||"";
  document.querySelectorAll("#mbd .card[data-type]").forEach(c=>{
    const okQ=!q||c.textContent.toLowerCase().includes(q);
    const okT=!ty||c.dataset.type===ty;
    const okD=(dy===undefined||dy==="")||String(c.dataset.day)===dy;
    const okV=!vi||c.dataset.visited===vi;
    c.style.display=(okQ&&okT&&okD&&okV)?"":"none";
  });
}
["input","change"].forEach(ev=>document.addEventListener(ev,e=>{
  if(["tp-find","tp-f-type","tp-f-day","tp-f-visit"].includes(e.target.id))ttApplyPlaceFilters();
}));

/* 8) city buttons for hotels and restaurants (Sri Lanka list) */
const _ttRender2=ttRender;
ttRender=function(){
  _ttRender2.apply(this,arguments);
  const mbd=document.getElementById("mbd");if(!mbd||!(TT_TAB==="hotels"||TT_TAB==="restaurants"))return;
  const cities=[...new Set(Array.from(mbd.querySelectorAll("[data-cityhead]")).map(x=>x.dataset.cityhead))];
  if(!cities.length)return;
  const bar=document.createElement("div");bar.className="row";bar.style.cssText="flex-wrap:wrap;margin:6px 0";
  bar.innerHTML=`<button type="button" class="pill pill-btn on" data-cityf="">සියල්ල</button>`+cities.map(c=>`<button type="button" class="pill pill-btn" data-cityf="${esc(c)}">${esc(c)}</button>`).join("");
  const first=mbd.querySelector("[data-cityhead]");if(first)first.parentNode.insertBefore(bar,first);
};
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-cityf]");if(!b)return;
  const city=b.dataset.cityf;
  document.querySelectorAll("#mbd [data-cityf]").forEach(x=>x.classList.toggle("on",x===b));
  document.querySelectorAll("#mbd [data-city]").forEach(c=>{c.style.display=(!city||c.dataset.city===city)?"":"none";});
  document.querySelectorAll("#mbd [data-cityhead]").forEach(h=>{h.style.display=(!city||h.dataset.cityhead===city)?"":"none";});
});

/* 4) reset ticks */
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-plan-reset]");if(!b)return;
  const kind=b.dataset.planReset;const t=tripGet();
  (t[kind]||[]).forEach(x=>{x.done=false;});
  tripSet(t);ttRender();
});

/* 9) WhatsApp share of the itinerary (opens WhatsApp with the text ready to send) */
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-plan-share]");if(!b)return;
  window.open("https://wa.me/?text="+encodeURIComponent(ttItineraryText()),"_blank");
});

/* 2) itinerary as a printable page with the place photos (save as PDF from the print dialog) */
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-plan-itin-pdf]");if(!b)return;
  const days={};ttList().filter(p=>p.day>0).forEach(p=>{(days[p.day]=days[p.day]||[]).push(p);});
  const keys=Object.keys(days).map(Number).sort((a,b)=>a-b);
  const body=keys.length?keys.map(d=>`<h2>Day ${d}</h2>`+days[d].slice().sort(ttOrdSort).map(p=>`<div style="margin:10px 0"><b>${esc(p.name)}</b>${p.note?`<div>${esc(p.note)}</div>`:""}${(p.photos||[]).map(src=>`<img src="${esc(src)}" style="max-width:100%;max-height:260px;margin:6px 0;border-radius:6px">`).join("")}</div>`).join("")).join(""):"<p>Itinerary හිස්.</p>";
  const w=window.open("","_blank");
  if(!w){alert("Pop-up block වෙලා. Itinerary copy use කරන්න.");return;}
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Itinerary</title><style>body{font-family:sans-serif;padding:20px}h2{margin-top:18px}</style></head><body><h1>RESearch — Itinerary</h1>${body}</body></html>`);
  w.document.close();w.focus();w.print();
});


/* ===== v126: Sri Lanka hotel and restaurant descriptions in Sinhala and Tamil ===== */
TT_I18N.push(
  {en:"Colonial-style hotel inside Galle Fort",si:"ගාල්ල කොටුව ඇතුළේ යටත් විජිත ශෛලියේ හෝටලය",ta:"காலி கோட்டைக்குள் காலனித்துவ பாணி ஹோட்டல்"},
  {en:"Boutique hotel in a restored 18th-century Dutch mansion",si:"18වන සියවසේ ලන්දේසි මාලිගාවක ප්‍රතිසංස්කරණය කළ බුටික් හෝටලය",ta:"18ஆம் நூற்றாண்டு டச்சு மாளிகையை மீட்டெடுத்த சிறிய ஹோட்டல்"},
  {en:"Colonial hotel in a former 18th-century stable",si:"පැරණි 18වන සියවසේ අශ්වශාලාවක යටත් විජිත හෝටලය",ta:"பழைய 18ஆம் நூற்றாண்டு குதிரை லாயத்தில் காலனித்துவ ஹோட்டல்"},
  {en:"Upscale hotel with a spa",si:"ස්පා සහිත උසස් හෝටලය",ta:"ஸ்பா வசதியுடன் உயர்தர ஹோட்டல்"},
  {en:"Boutique B&B with gardens",si:"උයන් සහිත බුටික් B&B",ta:"தோட்டங்களுடன் கூடிய சிறிய B&B"},
  {en:"Hillside resort with mountain views",si:"කඳු දර්ශන සහිත කඳු බෑවුම් නිවාඩු නිකේතනය",ta:"மலைக் காட்சிகளுடன் கூடிய மலைச் சரிவு ரிசார்ட்"},
  {en:"Boutique hotel with a rooftop pool",si:"වහලේ පිහිනුම් තටාකය සහිත බුටික් හෝටලය",ta:"கூரையில் நீச்சல் குளம் உள்ள சிறிய ஹோட்டல்"},
  {en:"Hotel with a pool and garden on the Passara road",si:"පසරා මාර්ගයේ පිහිනුම් තටාකය සහ උද්‍යානය සහිත හෝටලය",ta:"பசறை சாலையில் நீச்சல் குளமும் தோட்டமும் உள்ள ஹோட்டல்"},
  {en:"Hotel close to the town and Ella Rock trail",si:"නගරයට සහ ඇල්ල රොක් මාර්ගයට ළඟ හෝටලය",ta:"நகரத்திற்கும் எல்லா ராக் பாதைக்கும் அருகில் உள்ள ஹோட்டல்"},
  {en:"Jungle-side hotel near Ella waterfall",si:"ඇල්ල ජලපාතයට ළඟ වනාන්තර පසෙකින් ඇති හෝටලය",ta:"எல்லா நீர்வீழ்ச்சிக்கு அருகில் காட்டுப் பகுதியில் உள்ள ஹோட்டல்"},
  {en:"Hillside hotel near the town with a pool",si:"නගරයට ළඟ පිහිනුම් තටාකය සහිත කඳු බෑවුම් හෝටලය",ta:"நகருக்கு அருகில் நீச்சல் குளமுள்ள மலைச் சரிவு ஹோட்டல்"},
  {en:"Riverside hotel with on-site dining",si:"ගංගා ඉවුරේ, ආහාර ශාලාව සහිත හෝටලය",ta:"ஆற்றங்கரையில் உணவகம் உள்ள ஹோட்டல்"},
  {en:"Budget hotel in the city centre",si:"නගර මධ්‍යයේ බජට් හෝටලය",ta:"நகர மையத்தில் சிக்கன விலை ஹோட்டல்"},
  {en:"Heritage-style hotel with a pool and spa",si:"පිහිනුම් තටාකය සහ ස්පා සහිත උරුම ශෛලියේ හෝටලය",ta:"நீச்சல் குளம் மற்றும் ஸ்பா உள்ள பாரம்பரிய பாணி ஹோட்டல்"},
  {en:"Budget guest house near the Temple of the Tooth",si:"දළදා මාළිගාවට ළඟ බජට් අමුත්තන් නිවාසය",ta:"தலதா மாளிகைக்கு அருகில் சிக்கன விலை விருந்தினர் இல்லம்"},
  {en:"Historic harbour-side hotel in Colombo Fort",si:"කොළඹ කොටුවේ වරායට ළඟ ඓතිහාසික හෝටලය",ta:"கொழும்பு கோட்டையில் துறைமுகத்திற்கு அருகில் வரலாற்று ஹோட்டல்"},
  {en:"Budget hotel and hostel near Fort station",si:"කොටුව දුම්රිය ස්ථානයට ළඟ බජට් හෝටලය සහ හොස්ටලය",ta:"கோட்டை ரயில் நிலையத்திற்கு அருகில் சிக்கன விலை ஹோட்டல் மற்றும் விடுதி"},
  {en:"Five-star hotel with pool and spa",si:"පිහිනුම් තටාකය සහ ස්පා සහිත පස් තරු හෝටලය",ta:"நீச்சல் குளம் மற்றும் ஸ்பா உள்ள ஐந்து நட்சத்திர ஹோட்டல்"},
  {en:"Luxury hotel by the lake",si:"විලට ළඟ සුඛෝපභෝගී හෝටලය",ta:"ஏரிக்கரையில் ஆடம்பர ஹோட்டல்"},
  {en:"Mid-range hotel on Galle Road",si:"ගාල්ල මාර්ගයේ මධ්‍යම පරාස හෝටලය",ta:"காலி சாலையில் நடுத்தர விலை ஹோட்டல்"},
  {en:"Lounge, bar and restaurant inside the fort",si:"කොටුව ඇතුළේ ලවුන්ජ්, බාර් සහ අවන්හල",ta:"கோட்டைக்குள் லவுஞ்ச், பார் மற்றும் உணவகம்"},
  {en:"Fine dining and cocktail bar",si:"උසස් ආහාර සහ කොක්ටේල් බාර්",ta:"உயர்தர உணவு மற்றும் காக்டெய்ல் பார்"},
  {en:"Calm sit-down restaurant with Sri Lankan and international dishes",si:"ශ්‍රී ලාංකික සහ ජාත්‍යන්තර ආහාර සහිත සන්සුන් අවන්හල",ta:"இலங்கை மற்றும் சர்வதேச உணவுகளுடன் அமைதியான உணவகம்"},
  {en:"Seafood and fusion, near Galle beach",si:"ගාල්ල වෙරළට ළඟ මුහුදු ආහාර සහ ෆියුෂන්",ta:"காலி கடற்கரைக்கு அருகில் கடல் உணவு மற்றும் ஃபியூஷன்"},
  {en:"Fine dining seafood in a historic Dutch building",si:"ඓතිහාසික ලන්දේසි ගොඩනැගිල්ලක උසස් මුහුදු ආහාර",ta:"வரலாற்று டச்சுக் கட்டிடத்தில் உயர்தர கடல் உணவு"},
  {en:"Rooftop restaurant near the Temple of the Tooth",si:"දළදා මාළිගාවට ළඟ වහල සහිත අවන්හල",ta:"தலதா மாளிகைக்கு அருகில் கூரை உணவகம்"},
  {en:"Western and Sri Lankan fusion, rooftop terrace",si:"බටහිර සහ ශ්‍රී ලාංකික ෆියුෂන්, වහල් තට්ටුව",ta:"மேற்கத்திய மற்றும் இலங்கை ஃபியூஷன், கூரை மொட்டை மாடி"},
  {en:"Lounge restaurant and bar with city views",si:"නගර දර්ශන සහිත ලවුන්ජ් අවන්හල සහ බාර්",ta:"நகரக் காட்சிகளுடன் லவுஞ்ச் உணவகம் மற்றும் பார்"},
  {en:"Casual Sri Lankan and Western food",si:"සාමාන්‍ය ශ්‍රී ලාංකික සහ බටහිර ආහාර",ta:"சாதாரண இலங்கை மற்றும் மேற்கத்திய உணவு"},
  {en:"Lakeside lounge and restaurant",si:"විල් තීරයේ ලවුන්ජ් සහ අවන්හල",ta:"ஏரிக்கரை லவுஞ்ச் மற்றும் உணவகம்"},
  {en:"Eclectic cafe with rooftop seating",si:"වහලේ ආසන සහිත විවිධ රසවින්දන කැෆේ",ta:"கூரை இருக்கை உள்ள பல்வேறு வகை கஃபே"},
  {en:"Local homestyle dishes, cash only",si:"දේශීය ගෙදර ආහාර, මුදල් පමණයි",ta:"உள்ளூர் வீட்டு உணவு, பணம் மட்டும்"},
  {en:"Home-cooked Sri Lankan meals, cash only",si:"ගෙදර පිසූ ශ්‍රී ලාංකික ආහාර, මුදල් පමණයි",ta:"வீட்டில் சமைத்த இலங்கை உணவு, பணம் மட்டும்"},
  {en:"Multi-level restaurant with rooftop seating",si:"වහලේ ආසන සහිත බහු මහල් අවන්හල",ta:"கூரை இருக்கை உள்ள பல மாடி உணவகம்"},
  {en:"Rustic fusion restaurant in the town centre",si:"නගර මධ්‍යයේ ග්‍රාමීය ෆියුෂන් අවන්හල",ta:"நகர மையத்தில் கிராமிய ஃபியூஷன் உணவகம்"},
  {en:"Asian fusion in Port City",si:"Port City හි ආසියානු ෆියුෂන්",ta:"போர்ட் சிட்டியில் ஆசிய ஃபியூஷன்"},
  {en:"Seafood, BYOB, live music",si:"මුහුදු ආහාර, BYOB, සජීවී සංගීතය",ta:"கடல் உணவு, BYOB, நேரடி இசை"},
  {en:"Buffet restaurant in a five-star hotel",si:"පස් තරු හෝටලයක බුෆේ අවන්හල",ta:"ஐந்து நட்சத்திர ஹோட்டலில் பஃபே உணவகம்"},
  {en:"Poolside bar at Hilton Colombo",si:"හිල්ටන් කොළඹ පිහිනුම් තටාකය අසල බාර්",ta:"ஹில்டன் கொழும்பில் நீச்சல் குளத்தருகில் பார்"},
  {en:"Casual homemade comfort food",si:"සාමාන්‍ය ගෙදර සකසූ ආහාර",ta:"சாதாரண வீட்டு ஆறுதல் உணவு"},
  {en:"Peaceful restaurant on Galle Road, Hikkaduwa",si:"හික්කඩුව ගාල්ල මාර්ගයේ සන්සුන් අවන්හල",ta:"ஹிக்கடுவ காலி சாலையில் அமைதியான உணவகம்"},
  {en:"Beachfront hotel with a pool and rooftop bar",si:"වෙරළ ආසන්නයේ පිහිනුම් තටාකය සහ වහලේ බාර් සහිත හෝටලය",ta:"கடற்கரையில் நீச்சல் குளமும் கூரை பாரும் உள்ள ஹோட்டல்"},
  {en:"Villa with a pool, close to the station",si:"පිහිනුම් තටාකය සහිත විලා, දුම්රිය ස්ථානයට ළඟ",ta:"நீச்சல் குளமுள்ள வில்லா, ரயில் நிலையத்திற்கு அருகில்"},
  {en:"Family guest house near the airport road",si:"ගුවන් තොටුපළ මාර්ගයට ළඟ පවුල් අමුත්තන් නිවාසය",ta:"விமான நிலையச் சாலைக்கு அருகில் குடும்ப விருந்தினர் இல்லம்"},
  {en:"Beachside hotel with vegan kitchen",si:"වීගන් කුස්සිය සහිත වෙරළ පාර්ශ්ව හෝටලය",ta:"வீகன் சமையலறை உள்ள கடற்கரை ஹோட்டல்"},
  {en:"Guest house in the centre, close to the beach",si:"මධ්‍යයේ, වෙරළට ළඟ අමුත්තන් නිවාසය",ta:"மையத்தில், கடற்கரைக்கு அருகில் விருந்தினர் இல்லம்"},
  {en:"Quiet hotel a short ride from Mirissa town",si:"මිරිස්ස නගරයෙන් කෙටි ගමනකින් ඇති නිහඬ හෝටලය",ta:"மிரிஸ்ஸா நகரிலிருந்து குறுகிய தூரத்தில் அமைதியான ஹோட்டல்"},
  {en:"Family homestay with home-cooked meals",si:"ගෙදර පිසූ ආහාර සහිත පවුල් හෝම්ස්ටේ",ta:"வீட்டுச் சமையல் உணவுடன் குடும்ப ஹோம்ஸ்டே"},
  {en:"Treehouse-style hotel in nature",si:"ස්වභාවධර්මයේ ගස් ගෙයක් ශෛලියේ හෝටලය",ta:"இயற்கையில் மரவீடு பாணி ஹோட்டல்"},
  {en:"Small villa, walking distance to Lion Rock",si:"කුඩා විලා, සිංහගිරියට පයින් යා හැකි දුරින්",ta:"சிறிய வில்லா, சிகிரியாவிற்கு நடந்து செல்லும் தூரத்தில்"},
  {en:"Colonial-style hotel in the town",si:"නගරයේ යටත් විජිත ශෛලියේ හෝටලය",ta:"நகரில் காலனித்துவ பாணி ஹோட்டல்"},
  {en:"Cottage hotel near the town and lake",si:"නගරයට සහ විලට ළඟ කොටේජ් හෝටලය",ta:"நகரம் மற்றும் ஏரிக்கு அருகில் காட்டேஜ் ஹோட்டல்"},
  {en:"Cabins with views of Piduruthalagala",si:"පිදුරුතලාගල දර්ශන සහිත කැබින්",ta:"பிடுருதலாகல காட்சியுடன் அறைகள்"},
  {en:"Beachfront boutique resort",si:"වෙරළ පාර්ශ්ව බුටික් රිසෝට්",ta:"கடற்கரை சிறிய ரிசார்ட்"},
  {en:"Upmarket hotel with a pool",si:"පිහිනුම් තටාකය සහිත උසස් හෝටලය",ta:"நீச்சல் குளமுள்ள உயர்தர ஹோட்டல்"},
  {en:"Guest house with a café in the centre",si:"මධ්‍යයේ කැෆේ සහිත අමුත්තන් නිවාසය",ta:"மையத்தில் கஃபே உள்ள விருந்தினர் இல்லம்"},
  {en:"Seafood restaurant and cocktail bar",si:"මුහුදු ආහාර අවන්හල සහ කොක්ටේල් බාර්",ta:"கடல் உணவு உணவகம் மற்றும் காக்டெய்ல் பார்"},
  {en:"Beachfront restaurant with rooftop seating",si:"වෙරළ පාර්ශ්ව අවන්හල, වහලේ ආසන සහිත",ta:"கடற்கரை உணவகம், கூரை இருக்கைகளுடன்"},
  {en:"Restaurant and cocktail lounge",si:"අවන්හල සහ කොක්ටේල් ලවුන්ජ්",ta:"உணவகம் மற்றும் காக்டெய்ல் லவுஞ்ச்"},
  {en:"Fusion café and bar in the town",si:"නගරයේ ෆියුෂන් කැෆේ සහ බාර්",ta:"நகரில் ஃபியூஷன் கஃபே மற்றும் பார்"},
  {en:"Sri Lankan and fusion food by the lake",si:"විල අසල ශ්‍රී ලාංකික සහ ෆියුෂන් ආහාර",ta:"ஏரியருகே இலங்கை மற்றும் ஃபியூஷன் உணவு"},
  {en:"Casual Sri Lankan restaurant, open-air",si:"විවෘත අහසේ සාමාන්‍ය ශ්‍රී ලාංකික අවන්හල",ta:"திறந்தவெளி சாதாரண இலங்கை உணவகம்"},
  {en:"Local Sri Lankan restaurant",si:"දේශීය ශ්‍රී ලාංකික අවන්හල",ta:"உள்ளூர் இலங்கை உணவகம்"},
  {en:"Family Sri Lankan and international restaurant",si:"පවුල් ශ්‍රී ලාංකික සහ ජාත්‍යන්තර අවන්හල",ta:"குடும்ப இலங்கை மற்றும் சர்வதேச உணவகம்"},
  {en:"Casual Sri Lankan restaurant",si:"සාමාන්‍ය ශ්‍රී ලාංකික අවන්හල",ta:"சாதாரண இலங்கை உணவகம்"},
  {en:"Open-air restaurant overlooking Victoria Park",si:"වික්ටෝරියා උද්‍යානය දක්වන විවෘත අහසේ අවන්හල",ta:"விக்டோரியா பூங்காவைப் பார்க்கும் திறந்தவெளி உணவகம்"},
  {en:"Farm-style pub and café by a stream",si:"දොළ අසල ගොවි ශෛලියේ පබ් සහ කැෆේ",ta:"ஓடையருகே பண்ணை பாணி பப் மற்றும் கஃபே"}
);


/* ===== v127: more hotels and restaurants across the island (verified on Google Places) with Sinhala and Tamil descriptions ===== */
TT_LK.hotel.push(
  ["Colombo","Galle Face Hotel","Colonial heritage hotel by the ocean"],
  ["Colombo","Regency by Galle Face","Historic hotel with sea views"],
  ["Colombo","New Colonial Hotel","Basic old-world hotel opposite Fort station"],
  ["Anuradhapura","Rajarata Hotel - Anuradhapura","Laid-back hotel near the sacred sites, with a pool"],
  ["Anuradhapura","The Ivy Lake","Modern hotel a short walk from the railway station"],
  ["Anuradhapura","The Sanctuary at Tissawewa","Colonial-style hotel in gardens near the sacred sites"],
  ["Anuradhapura","Hotel Alakamanda","Temple-inspired hotel with a pool, near the town centre"],
  ["Polonnaruwa","Green Kingdom Resort","Resort near the Kumara Pokuna pond"],
  ["Polonnaruwa","Royal Nest Hotel Polonnaruwa","Friendly hotel with its own restaurant"],
  ["Polonnaruwa","Hotel Sudu Araliya","Waterfront hotel beside Parakrama Samudraya"],
  ["Polonnaruwa","EKHO Lake House","Boutique lake-edge hotel with terraces"],
  ["Trincomalee","lobster inn","Guest house a short walk from the beach"],
  ["Trincomalee","Blue Diamond Resort","Relaxed guesthouse in Uppuveli with a pool"],
  ["Trincomalee","Sajee Residence - Trincomalee","Family-run resort on Kandy Road"],
  ["Trincomalee","Trinco Blu by Cinnamon","Upmarket beachfront hotel with a spa"],
  ["Arugam Bay","Stay Golden","Family-run beachfront bungalows with yoga"],
  ["Arugam Bay","Paddyway Resort","Resort near the main street and the beach"],
  ["Arugam Bay","Upali Beach Surf Resort","Thatched cabanas beside the surf point"],
  ["Arugam Bay","Tropicana Home Stay","Homestay a short walk from the beach"],
  ["Jaffna","Jetwing Mahesa Bhawan","Small private villa hotel in the city centre"],
  ["Jaffna","Jetwing Jaffna","Seven-storey hotel in the town centre"],
  ["Jaffna","The Thinnai","All-suite hotel near the Palaly road"],
  ["Jaffna","North Gate Hotel","Upscale hotel on Station Road"],
  ["Bentota","Amber house Lanka","Riverside guest house with a hot tub"],
  ["Bentota","OYO 241 Chami Villa Bentota","Simple hotel with balconies and a garden"],
  ["Bentota","Canal Villa Bentota","Riverside lodging near Bentota beach"],
  ["Bentota","Riviera Tide Hotel and Restaurant","Boutique hotel with a restaurant, a short walk from the beach"]
);
TT_LK.restaurant.push(
  ["Jaffna","Jaffna Authentic Cuisine / JAC Dining","Northern Jaffna dishes in a century-old house"],
  ["Jaffna","Zoco Jaffna","Trendy sit-down café and restaurant"],
  ["Jaffna","Salem RR Biriyani Jaffna","South Indian biriyani restaurant"],
  ["Jaffna","Amudham Restaurant","Jaffna dishes on the third floor of The Thinnai"],
  ["Trincomalee","Neem Tree Garden Restaurant, Trincomalee","Fusion and Italian food in a heritage garden"],
  ["Trincomalee","Saffron Lounge – Alas Garden","Casual café with local and international food"],
  ["Trincomalee","Coral Bae Restaurant","Seafood restaurant on Beach Road"],
  ["Trincomalee","Cafe on the 18th","Beachfront café with seafood and vegan dishes"],
  ["Bentota","The Wave Beach Restaurant","Beachfront seafood restaurant with live music"],
  ["Bentota","Vintage Restaurant","European-style restaurant on Pitaramba Road"],
  ["Bentota","NOVA SEAFOOD RESTAURANT","Family-run seafood restaurant beside the railway"],
  ["Bentota","Malli's Seafood Restaurant Riverside","Seafood restaurant on the Bentota river"]
);
TT_I18N.push(
  {en:"Colonial heritage hotel by the ocean",si:"සාගර ඉවුර අසල යටත් විජිත උරුම හෝටලය",ta:"கடல் அருகே காலனித்துவ பாரம்பரிய ஹோட்டல்"},
  {en:"Historic hotel with sea views",si:"මුහුදු දර්ශන සහිත ඓතිහාසික හෝටලය",ta:"கடல் காட்சியுடன் வரலாற்று ஹோட்டல்"},
  {en:"Basic old-world hotel opposite Fort station",si:"කොටුව දුම්රිය ස්ථානය ඉදිරියේ පැරණි ලෝකයේ මූලික හෝටලය",ta:"கோட்டை ரயில் நிலையத்திற்கு எதிரே பழமையான அடிப்படை ஹோட்டல்"},
  {en:"Laid-back hotel near the sacred sites, with a pool",si:"පූජනීය ස්ථානවලට ළඟ පිහිනුම් තටාකය සහිත සන්සුන් හෝටලය",ta:"புனித தலங்களுக்கு அருகில் நீச்சல் குளமுள்ள அமைதியான ஹோட்டல்"},
  {en:"Modern hotel a short walk from the railway station",si:"දුම්රිය ස්ථානයට කෙටි දුරින් නවීන හෝටලය",ta:"ரயில் நிலையத்திற்கு குறுகிய நடை தூரத்தில் நவீன ஹோட்டல்"},
  {en:"Colonial-style hotel in gardens near the sacred sites",si:"උද්‍යාන මැද පූජනීය ස්ථානවලට ළඟ යටත් විජිත ශෛලියේ හෝටලය",ta:"தோட்டங்களுக்கு நடுவே புனித தலங்களுக்கு அருகில் காலனித்துவ பாணி ஹோட்டல்"},
  {en:"Temple-inspired hotel with a pool, near the town centre",si:"විහාර ශෛලියෙන් සැලසුම් කළ පිහිනුම් තටාකය සහිත හෝටලය",ta:"கோயில் பாணி வடிவமைப்புடன் நீச்சல் குளமுள்ள ஹோட்டல்"},
  {en:"Resort near the Kumara Pokuna pond",si:"කුමාර පොකුණ අසල රිසෝට්",ta:"குமார பொக்குண அருகில் ரிசார்ட்"},
  {en:"Friendly hotel with its own restaurant",si:"තමන්ගේම අවන්හල සහිත මිත්‍රශීලී හෝටලය",ta:"சொந்த உணவகமுள்ள நட்பான ஹோட்டல்"},
  {en:"Waterfront hotel beside Parakrama Samudraya",si:"පරාක්‍රම සමුද්‍රය අසල ජල තීරයේ හෝටලය",ta:"பராக்கிரம சமுத்திரம் அருகில் நீர்க்கரை ஹோட்டல்"},
  {en:"Boutique lake-edge hotel with terraces",si:"තට්ටු සහිත විල් තීරයේ බුටික් හෝටලය",ta:"மொட்டை மாடிகளுடன் ஏரிக்கரை சிறிய ஹோட்டல்"},
  {en:"Guest house a short walk from the beach",si:"වෙරළට කෙටි ගමනකින් අමුත්තන් නිවාසය",ta:"கடற்கரைக்கு குறுகிய நடையில் விருந்தினர் இல்லம்"},
  {en:"Relaxed guesthouse in Uppuveli with a pool",si:"උප්පුවැලි හි පිහිනුම් තටාකය සහිත සන්සුන් අමුත්තන් නිවාසය",ta:"உப்புவெளியில் நீச்சல் குளமுள்ள அமைதியான விருந்தினர் இல்லம்"},
  {en:"Family-run resort on Kandy Road",si:"කන්ද මාර්ගයේ පවුලක් විසින් පවත්වන රිසෝට්",ta:"கண்டி சாலையில் குடும்பம் நடத்தும் ரிசார்ட்"},
  {en:"Upmarket beachfront hotel with a spa",si:"ස්පා සහිත වෙරළ පාර්ශ්ව උසස් හෝටලය",ta:"ஸ்பா வசதியுள்ள கடற்கரை உயர்தர ஹோட்டல்"},
  {en:"Family-run beachfront bungalows with yoga",si:"යෝග සහිත පවුලක් විසින් පවත්වන වෙරළ පාර්ශ්ව බංගලා",ta:"யோகா வசதியுடன் குடும்பம் நடத்தும் கடற்கரை பங்களாக்கள்"},
  {en:"Resort near the main street and the beach",si:"ප්‍රධාන වීදිය සහ වෙරළට ළඟ රිසෝට්",ta:"முக்கிய தெருவுக்கும் கடற்கரைக்கும் அருகில் ரிசார்ட்"},
  {en:"Thatched cabanas beside the surf point",si:"සර්ෆ් ස්ථානයට ළඟ ඇතිර වහලෙන් කැබානා",ta:"சர்ஃப் பாயிண்ட் அருகில் ஓலைக் கூரை அறைகள்"},
  {en:"Homestay a short walk from the beach",si:"වෙරළට කෙටි ගමනකින් හෝම්ස්ටේ",ta:"கடற்கரைக்கு குறுகிய நடையில் ஹோம்ஸ்டே"},
  {en:"Small private villa hotel in the city centre",si:"නගර මධ්‍යයේ කුඩා පෞද්ගලික විලා හෝටලය",ta:"நகர மையத்தில் சிறிய தனியார் வில்லா ஹோட்டல்"},
  {en:"Seven-storey hotel in the town centre",si:"නගර මධ්‍යයේ මහල් හත්ක හෝටලය",ta:"நகர மையத்தில் ஏழு மாடி ஹோட்டல்"},
  {en:"All-suite hotel near the Palaly road",si:"පලාලි මාර්ගයට ළඟ සියලු කාමර සූට් හෝටලය",ta:"பலாலி சாலைக்கு அருகில் அனைத்து அறை சூட் ஹோட்டல்"},
  {en:"Upscale hotel on Station Road",si:"දුම්රිය මාර්ගයේ උසස් හෝටලය",ta:"ரயில் நிலைய சாலையில் உயர்தர ஹோட்டல்"},
  {en:"Riverside guest house with a hot tub",si:"හොට් ටබ් සහිත ගං ඉවුරේ අමුත්තන් නිවාසය",ta:"ஹாட் டப் உள்ள ஆற்றங்கரை விருந்தினர் இல்லம்"},
  {en:"Simple hotel with balconies and a garden",si:"බැල්කනි සහ උයන සහිත සරල හෝටලය",ta:"பால்கனிகளும் தோட்டமும் உள்ள எளிய ஹோட்டல்"},
  {en:"Riverside lodging near Bentota beach",si:"බෙන්තොට වෙරළට ළඟ ගං ඉවුරේ නවාතැන",ta:"பெந்தோட்டை கடற்கரைக்கு அருகில் ஆற்றங்கரை தங்குமிடம்"},
  {en:"Boutique hotel with a restaurant, a short walk from the beach",si:"අවන්හල සහිත, වෙරළට කෙටි ගමනක බුටික් හෝටලය",ta:"உணவகமுள்ள, கடற்கரைக்கு குறுகிய நடையில் சிறிய ஹோட்டல்"},
  {en:"Northern Jaffna dishes in a century-old house",si:"සියවසක් පැරණි නිවසක උතුරු ජාෆ්නා ආහාර",ta:"நூற்றாண்டுப் பழமையான வீட்டில் வடக்கு யாழ்ப்பாண உணவு"},
  {en:"Trendy sit-down café and restaurant",si:"ප්‍රවණතා සහිත අවන්හල සහ කැෆේ",ta:"நவீன உணவகம் மற்றும் கஃபே"},
  {en:"South Indian biriyani restaurant",si:"දකුණු ඉන්දියානු බිරියානි අවන්හල",ta:"தென்னிந்திய பிரியாணி உணவகம்"},
  {en:"Jaffna dishes on the third floor of The Thinnai",si:"The Thinnai හි තුන්වන මහලේ යාපනය ආහාර",ta:"The Thinnai இன் மூன்றாம் மாடியில் யாழ்ப்பாண உணவு"},
  {en:"Fusion and Italian food in a heritage garden",si:"උරුම උද්‍යානයක ෆියුෂන් සහ ඉතාලි ආහාර",ta:"பாரம்பரியத் தோட்டத்தில் ஃபியூஷன் மற்றும் இத்தாலிய உணவு"},
  {en:"Casual café with local and international food",si:"දේශීය සහ ජාත්‍යන්තර ආහාර සහිත සාමාන්‍ය කැෆේ",ta:"உள்ளூர் மற்றும் சர்வதேச உணவுடன் சாதாரண கஃபே"},
  {en:"Seafood restaurant on Beach Road",si:"බීච් පාර මත මුහුදු ආහාර අවන්හල",ta:"பீச் சாலையில் கடல் உணவு உணவகம்"},
  {en:"Beachfront café with seafood and vegan dishes",si:"මුහුදු ආහාර සහ වීගන් ආහාර සහිත වෙරළ කැෆේ",ta:"கடல் உணவு மற்றும் வீகன் உணவுடன் கடற்கரை கஃபே"},
  {en:"Beachfront seafood restaurant with live music",si:"සජීවී සංගීතය සහිත වෙරළ පාර්ශ්ව මුහුදු ආහාර අවන්හල",ta:"நேரடி இசையுடன் கடற்கரை கடல் உணவு உணவகம்"},
  {en:"European-style restaurant on Pitaramba Road",si:"පිටරඹ මාර්ගයේ යුරෝපීය ශෛලියේ අවන්හල",ta:"பிட்டரம்ப சாலையில் ஐரோப்பிய பாணி உணவகம்"},
  {en:"Family-run seafood restaurant beside the railway",si:"දුම්රිය මාර්ගය අසල පවුලක් විසින් පවත්වන මුහුදු ආහාර අවන්හල",ta:"இரயில் பாதையருகில் குடும்பம் நடத்தும் கடல் உணவு உணவகம்"},
  {en:"Seafood restaurant on the Bentota river",si:"බෙන්තොට ගඟ මත මුහුදු ආහාර අවන්හල",ta:"பெந்தோட்டை ஆற்றின் மீது கடல் உணவு உணவகம்"}
);


/* ===== v128: hotel and restaurant data loaded from places.json (update the file, no code change needed) ===== */
(function(){
  const bundledHotel=TT_LK.hotel.slice(), bundledRest=TT_LK.restaurant.slice();
  fetch("places.json",{cache:"no-cache"}).then(r=>r.ok?r.json():null).then(j=>{
    if(!j||!Array.isArray(j.hotel)||!Array.isArray(j.restaurant))return;
    const hotel=j.hotel.filter(p=>p&&p.city&&p.name).map(p=>[p.city,p.name,p.note||""]);
    const rest=j.restaurant.filter(p=>p&&p.city&&p.name).map(p=>[p.city,p.name,p.note||""]);
    if(!hotel.length&&!rest.length)return;
    TT_LK.hotel.length=0;TT_LK.restaurant.length=0;
    hotel.forEach(x=>TT_LK.hotel.push(x));rest.forEach(x=>TT_LK.restaurant.push(x));
    j.hotel.concat(j.restaurant).forEach(p=>{if(p.note&&(p.si||p.ta))TT_I18N.push({en:p.note,si:p.si||p.note,ta:p.ta||p.note});});
    const mbd=document.getElementById("mbd");
    if(mbd&&mbd.isConnected&&(TT_TAB==="hotels"||TT_TAB==="restaurants"))ttRender();
  }).catch(()=>{ /* keep the built-in list when places.json is missing or unreadable */ });
})();


/* ===== v129: Sri Lanka travel guide for visitors (Travel → Sri Lanka tab) ===== */
TRIP_PACK["Sri Lanka: rain"]=["Umbrella or rain jacket","Quick-dry clothes","Waterproof bag cover","Mosquito repellent"];
TRIP_PACK["Sri Lanka: beach"]=["Swimwear","Reef-safe sunscreen","Flip-flops","Dry bag","Light cover-up for temples"];
TRIP_PACK["Sri Lanka: hill country"]=["Warm layers (Ella / Nuwara Eliya nights are cool)","Rain jacket","Sturdy shoes for trails","Sweater"];
TRIP_PHRASES["Sinhala"]=[["Hello","Ayubowan"],["Thank you","Istuti"],["How much?","Kiyada?"],["Where?","Kohedha?"],["Please","Karunakara"],["Stop here, please","Methana nawathanna"]];
const _ttLankaTab0=ttLankaTab;
ttLankaTab=function(){return _ttLankaTab0()+ttLankaTravelInfo();};
function ttLankaTravelInfo(){
  return `<h4 style="margin:14px 0 6px;font-size:15px">🧭 සංචාරක තොරතුරු (ශ්‍රී ලංකාව)</h4>
  <details class="card" style="margin-bottom:6px"><summary style="cursor:pointer"><b>🛂 ETA (ප්‍රවේශ පත්‍රය)</b></summary>
    <p class="mu" style="font-size:13px">විදේශිකයන්ට ශ්‍රී ලංකාවට ඇතුළු වීමට ETA අවශ්‍ය වෙන්න පුළුවන්. රටවල් අනුව නීති වෙනස් වෙනවා. ගමනට කලින් official ETA site එකෙන් තමන්ගේ රට සඳහා තොරතුරු confirm කරන්න.</p>
    <a class="btn" target="_blank" rel="noopener" href="https://www.eta.gov.lk">ETA official site ↗</a></details>
  <details class="card" style="margin-bottom:6px"><summary style="cursor:pointer"><b>🚓 සංචාරක පොලිස් (Tourist Police)</b></summary>
    <p class="mu" style="font-size:13px">Tourist Police hotline: <b>1912</b> (ගමනට කලින් verify කරන්න). හදිසි අවස්ථාවක පොලිසිය 119 සහ ගිලන් රථ 1990.</p>
    <a class="btn" href="tel:1912" style="text-decoration:none">📞 1912</a></details>
  <details class="card" style="margin-bottom:6px"><summary style="cursor:pointer"><b>🚆 ප්‍රවාහනය</b></summary>
    <p class="mu" style="font-size:13px">දුම්රිය: ගාල්ල, කන්ඩි, Ella වැනි මාර්ග ජනප්‍රියයි. ටිකට් සහ කාලසටහන official railway site එකෙන් බලන්න.<br>බස්: දේශීය බස් ලාභයි, නමුත් වේලා නිශ්චිත නැහැ.<br>Tuk-tuk: මීටරය (meter) ක්‍රියාත්මක කරන්න කියන්න, නැත්නම් ගමනට කලින් මිල එකඟ කරන්න.</p>
    <a class="btn" target="_blank" rel="noopener" href="https://www.railway.gov.lk">Railway site ↗</a></details>
  <details class="card" style="margin-bottom:6px"><summary style="cursor:pointer"><b>⚠️ ආරක්ෂාව සහ සලකුණු</b></summary>
    <ul class="mu" style="font-size:13px;margin-left:18px">
      <li>රාත්‍රී ගමන් වලට ආරක්ෂිත ප්‍රවාහනය තෝරන්න.</li>
      <li>වෙරළේ ශක්තිමත් රළ (strong currents) තියෙන්න පුළුවන්. Lifeguard හෝ flag බලලා තීරණය කරන්න.</li>
      <li>"අද පමණයි", "විශේෂ මිල" කියන scam වලට හා ගයිඩ් ගෙවීමට කලින් ගිවිසුම් කරන්න.</li>
      <li>Passport copy එකක් සහ ඇසුරුම් ලැයිස්තුව online එකේත් තියාගන්න.</li>
    </ul></details>
  <details class="card" style="margin-bottom:6px"><summary style="cursor:pointer"><b>💵 දවසකට වියදම් ගණනය (LKR)</b></summary>
    <div class="row" style="flex-wrap:wrap"><input id="sl-days" class="fi" placeholder="දින ගණන" inputmode="numeric" style="max-width:120px"><input id="sl-hotel" class="fi" placeholder="Hotel / දවසකට" inputmode="decimal" style="max-width:150px"><input id="sl-food" class="fi" placeholder="ආහාර / දවසකට" inputmode="decimal" style="max-width:150px"><input id="sl-trans" class="fi" placeholder="ප්‍රවාහනය / දවසකට" inputmode="decimal" style="max-width:150px"></div>
    <button type="button" class="btn" data-sl-calc style="margin-top:6px">ගණනය කරන්න</button>
    <div id="sl-out" style="font-weight:700;margin-top:6px"></div>
    <div class="mu" style="font-size:12px">ආසන්න අගයන්. ඔයාගේ වැඩි වියදම් ඇතුළත් කරන්න.</div></details>
  <details class="card" style="margin-bottom:6px"><summary style="cursor:pointer"><b>🗣️ සිංහල වචන</b></summary>
    <p class="mu" style="font-size:13px">Plan tab එකේ Phrasebook එකේ "Sinhala" ලෙස ඇත (උච්චාරණය approximate).</p></details>
  <p class="mu" style="font-size:12px">Itinerary: Places වලට Day දුන්නම, Plan tab එකේ Day route link එක automatic පෙන්වනවා.</p>`;
}
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-sl-calc]");if(!b)return;
  const n=(id)=>parseFloat((document.getElementById(id)||{}).value)||0;
  const days=Math.max(0,Math.floor(n("sl-days")));
  const per=n("sl-hotel")+n("sl-food")+n("sl-trans");
  const out=document.getElementById("sl-out");
  if(!days){out.textContent="දින ගණන දාන්න.";return;}
  out.textContent=`දවසකට ${per.toLocaleString()} LKR × ${days} දින = ${(per*days).toLocaleString()} LKR`;
});


/* ===== v130: small "How Google search works" card on the home screen, full guide in a popup ===== */
const GG_GUIDE=`
<pre style="white-space:pre-wrap;font-size:12px;background:var(--card);border:1px solid var(--bd);border-radius:8px;padding:8px">Links & Sitemaps → Crawling (Googlebot) → Indexing → Ranking → SERP</pre>
<h4 style="margin:10px 0 4px;font-size:15px">1. Crawling (සොයා යෑම)</h4>
<ul class="mu" style="font-size:13px;margin-left:18px"><li>Googlebot (Spider) links හරහා අලුත් පිටු සොයයි.</li><li>Text, රූප සහ වීඩියෝ කියවයි. Alt text සහ captions උදව් වේ.</li><li>XML Sitemap වැදගත් පිටු ලැයිස්තුව Google වෙත දෙයි.</li></ul>
<h4 style="margin:10px 0 4px;font-size:15px">2. Indexing (ලේඛනගත කිරීම)</h4>
<ul class="mu" style="font-size:13px;margin-left:18px"><li>පිටු Index නම් දැවැන්ත ගබඩාවේ පොතක පටුනක් වගේ සුරකියි.</li><li>Google සෙවූ විට සජීවීව අන්තර්ජාලය නොසොයයි, Index එකෙන් සොයයි.</li></ul>
<h4 style="margin:10px 0 4px;font-size:15px">3. Ranking (පෙළගැස්වීම)</h4>
<ul class="mu" style="font-size:13px;margin-left:18px"><li>Relevance, Quality & Authority, Usability සහ Context (ස්ථානය, භාෂාව) සලකයි.</li><li>E-E-A-T, Core Web Vitals සහ Freshness ද වැදගත් වේ.</li></ul>
<p class="mu" style="font-size:12px">සටහන: robots.txt crawling පාලනය කරයි, noindex index වීම වළක්වයි. සීමිත (login/gated) පිටු සාමාන්‍යයෙන් Index නොවේ.</p>`;
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-gg]");if(!b)return;
  openM("🔎 Google search එක ක්‍රියා කරන විදිය",GG_GUIDE);
});
HOME_I18N.push(
  {en:"How Google search works",si:"Google search එක ක්‍රියා කරන විදිය",ta:"Google தேடல் எவ்வாறு செயல்படுகிறது"},
  {en:"1. Crawling: Googlebot follows links to find pages",si:"1. සොයා යෑම (Crawling): Googlebot links හඹා ගොස් පිටු සොයයි",ta:"1. வலம் வருதல்: Googlebot இணைப்புகளைப் பின்தொடர்ந்து பக்கங்களைக் கண்டறியும்"},
  {en:"2. Indexing: pages are saved in a search index",si:"2. ලේඛනගත කිරීම (Indexing): පිටු Index ගබඩාවේ සුරකියි",ta:"2. குறியீடு: பக்கங்கள் தேடல் குறியீட்டில் சேமிக்கப்படும்"},
  {en:"3. Ranking: the best matching results are shown first",si:"3. පෙළගැස්වීම (Ranking): ගැළපෙන හොඳම ප්‍රතිඵල ඉහළින් පෙන්වයි",ta:"3. தரவரிசை: பொருத்தமான சிறந்த முடிவுகள் முதலில் காட்டப்படும்"},
  {en:"More details",si:"වැඩි විස්තර",ta:"மேலும் விவரங்கள்"}
);


/* ===== v132: capital city for each destination in the Abroad tab (well-known facts; the list can be extended from Wikidata) ===== */
(function(){
  const CAPITALS={
    "Japan":"Tokyo","Thailand":"Bangkok","UAE (Dubai)":"Abu Dhabi (Dubai is a city, not the capital)",
    "Singapore":"Singapore","Malaysia":"Kuala Lumpur","Qatar":"Doha","Saudi Arabia":"Riyadh",
    "India":"New Delhi","Vietnam":"Hanoi","South Korea":"Seoul","United Kingdom":"London",
    "France":"Paris","Germany":"Berlin","Italy":"Rome","USA (New York)":"Washington, D.C.",
    "Canada (Toronto)":"Ottawa","Australia (Sydney)":"Canberra"
  };
  TT_COUNTRIES.forEach(c=>{ c.cap=CAPITALS[c.n]||""; });
})();
const _ttCountryInfo0=ttCountryInfo;
ttCountryInfo=function(name){
  const html=_ttCountryInfo0(name);
  const c=TT_COUNTRIES.find(x=>x.n===name);
  if(!c||!c.cap||!html)return html;
  return html.replace("<div>🕒", `<div>🏛️ Capital: ${esc(c.cap)}</div><div>🕒`);
};


/* ===== v134: Live cricket shortcut in the bottom bar (opens live score pages) ===== */
document.addEventListener("click",e=>{
  const b=e.target.closest('[data-bnav="cricket"]');if(!b)return;
  e.preventDefault();e.stopImmediatePropagation();
  openCricket();
},true);


/* ===== RS_CRICKET_LIVE6: cricket tab — real live world matches inside RESearch =====
   Data: ESPN public scoreboard header (same feed ESPNcricinfo uses, CORS-open,
   no key). Sri Lanka matches first in every section; auto-refresh 60s while
   the panel is open; ESPNcricinfo/Cricbuzz links stay as fallback. No score
   is invented: everything shown comes from the feed, or the panel says so. */
const CRICKET_TEAMS=[
  ["🇱🇰 Sri Lanka","https://www.srilankacricket.lk"],
  ["🇮🇳 India","https://www.bcci.tv"],
  ["🏴 England","https://www.ecb.co.uk"],
  ["🇦🇺 Australia","https://www.cricket.com.au"],
  ["🇵🇰 Pakistan","https://www.pcb.com.pk"],
  ["🇿🇦 South Africa","https://www.cricket.co.za"],
  ["🇳🇿 New Zealand","https://www.nzc.nz"],
  ["🌴 West Indies","https://www.windiescricket.com"],
  ["🇧🇩 Bangladesh","https://www.tigercricket.com.bd"],
  ["🇦🇫 Afghanistan","https://cricket.af"],
  ["🇿🇼 Zimbabwe","https://www.zimcricket.org"],
  ["🇮🇪 Ireland","https://www.cricketireland.ie"]
];
const RS_CRICKET_URL="https://site.web.api.espn.com/apis/v2/scoreboard/header?sport=cricket";
function rsCricketMatches(data){
  const leagues=(data&&data.sports&&data.sports[0]&&data.sports[0].leagues)||[];
  const out=[];
  for(const lg of leagues){
    for(const e of (lg.events||[])){
      const teams=(e.competitors||[]).map(c=>({
        name:String(c.displayName||c.name||""),
        abbr:String(c.abbreviation||""),
        score:String(c.score||""),
        winner:!!c.winner,
        logo:/^https:\/\//.test(c.logo||"")?c.logo:"",
        sl:/sri lanka/i.test(c.displayName||"")
      })).filter(t=>t.name);
      if(teams.length<2)continue;
      const st=["in","pre","post"].includes(e.status)?e.status:"pre";
      out.push({
        id:String(e.id||""),series:String(lg.name||""),
        name:String(e.name||teams.map(t=>t.name).join(" v ")),
        desc:String(e.description||""),status:st,
        summary:String(e.summary||""),
        venue:String(e.location||""),
        title:String(e.title||e.eventType||""),
        toss:String(((e.notes||[]).find(n=>n&&n.type==="toss")||{}).text||"").replace(/\s+,/g,","),
        seriesNote:String(((e.notes||[]).find(n=>n&&n.type==="seriesnote")||{}).text||""),
        format:String((e.class&&(e.class.eventType||e.class.generalClassCard))||e.eventType||""),
        matchdays:String(((e.notes||[]).find(n=>n&&n.type==="matchdays")||{}).text||""),
        points:String(((e.notes||[]).find(n=>n&&n.type==="points")||{}).text||""),
        note:String((e.fullStatus&&e.fullStatus.longSummary)||(e.fullStatus&&e.fullStatus.summary)||""),
        date:String(e.date||""),
        link:/^https:\/\/(www\.)?(espn|cricinfo)/.test(e.link||"")?e.link:"https://www.espncricinfo.com/live-cricket-score",
        teams,sl:teams.some(t=>t.sl)
      });
    }
  }
  const rank={in:0,pre:1,post:2};
  out.sort((a,b)=>
    rank[a.status]-rank[b.status]||
    (b.sl-a.sl)||
    (a.status==="post"?String(b.date).localeCompare(String(a.date)):String(a.date).localeCompare(String(b.date))));
  return out;
}
function rsCricketWhen(iso){
  const d=new Date(iso);if(isNaN(d))return "";
  try{return d.toLocaleString("en-GB",{timeZone:"Asia/Colombo",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",hour12:true});}
  catch(e){return d.toLocaleString();}
}
function rsCricketIn(iso){
  const ms=new Date(iso)-Date.now();if(isNaN(ms))return "";
  if(ms<=0)return " · dan patan gannawa";
  const m=Math.round(ms/60000);
  if(m<60)return " · thawa "+m+" min";
  const h=Math.floor(m/60);
  if(h<24)return " · thawa "+h+"h "+(m%60)+"m";
  return " · thawa "+Math.floor(h/24)+"d "+(h%24)+"h";
}
let rsCricketData=null,rsCricketFilter="all",rsCricketTimer=null;const rsCricketExpanded={};

/* ===== RS_CRICKET_VIDEO1: match live-video sites + YouTube highlights inside RESearch =====
   Madusara 2026-12-21 19:07: live matches balala update + match ekata adala
   live video site saha YouTube video RESearch ekema play wenna ona.
   Videos: existing Worker ?type=video (keyless) queried by team names,
   official channels first, junk (gameplay/fan commentary) filtered.
   Tap thumbnail -> youtube-nocookie embed plays inside the Cricket tab.
   Official live-watch links only (boards/ICC/broadcasters) — never pirated
   streams; if no official free live video, honest Singlish note + highlights. */
const rsCkVidCache={},rsCkVidOpen={};
const RS_CK_OFFICIAL_CH=/sri lanka cricket|^icc|icc cricket|asian cricket council|espncricinfo|cricbuzz|willow|bcci|england & wales cricket|ecb|cricket australia|pakistan cricket|pcb|cricket south africa|new zealand cricket|windies cricket|bangladesh cricket|afghanistan cricket|zimbabwe cricket|cricket ireland|sky sports|star sports|sony sports|ten sports|dialog|hutch|peo ?tv|supersport|fox cricket|7cricket|tnt sports/i;
const RS_CK_JUNK=/gameplay|cricket ?2[0-9]|fan commentary|live score only|score only|prediction|astrology|betting|dream11|fantasy tips/i;
function rsCkYtId(v){const m=String((v&&v.url)||"").match(/[?&]v=([A-Za-z0-9_-]{6,})/)||String((v&&v.url)||"").match(/youtu\.be\/([A-Za-z0-9_-]{6,})/);return m?m[1]:(v&&/^[A-Za-z0-9_-]{6,}$/.test(v.id||"")?v.id:"");}
function rsCricketOfficialLinks(m){
  const names=m.teams.map(t=>t.name.toLowerCase());
  const links=[];
  for(const [label,url] of CRICKET_TEAMS){
    const key=label.replace(/^[^\w]+/,"").trim().toLowerCase();
    if(names.some(n=>n.includes(key)||key.includes(n)))links.push(`<a href="${esc(url)}" target="_blank" rel="noopener" style="font-size:12px;font-weight:700;text-decoration:none">🏛️ ${esc(label.replace(/^[^\w]+/,"").trim())} official ↗</a>`);
  }
  if(/icc|world cup|asia cup|champions trophy|t20 world/i.test(m.series+" "+m.name))links.push(`<a href="https://www.icc-cricket.com" target="_blank" rel="noopener" style="font-size:12px;font-weight:700;text-decoration:none">🏛️ ICC official ↗</a>`);
  return links.slice(0,2).join("");
}
function rsCricketVideoHtml(m){
  const key=m.id||m.name;
  const open=!!rsCkVidOpen[key];
  const q=m.teams.map(t=>t.name).join(" vs ")+" cricket "+(m.status==="in"?"live highlights":"highlights");
  const ytSearch="https://www.youtube.com/results?search_query="+encodeURIComponent(q);
  let body="";
  if(open){
    const vids=rsCkVidCache[key];
    if(vids===undefined)body='<p class="mu" style="font-size:12px;margin:6px 0 0">⏳ Videos load වෙනවා…</p>';
    else if(!vids.length)body=`<p class="mu" style="font-size:12px;margin:6px 0 0">Me match ekata official YouTube video ekak thama hambune na. <a href="${ytSearch}" target="_blank" rel="noopener">YouTube eke balanna ↗</a></p>`;
    else body='<div style="display:grid;gap:8px;margin-top:8px">'+vids.map(v=>`
      <div class="ck-vid" data-ck-vid="${esc(v.id)}" style="border:1px solid var(--bd);border-radius:12px;overflow:hidden">
        <button type="button" data-ck-play="${esc(v.id)}" style="display:block;width:100%;padding:0;border:0;background:#000;cursor:pointer;position:relative">
          <img src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt="" loading="lazy" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover">
          <span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font-size:44px;text-shadow:0 2px 10px rgba(0,0,0,.7)">▶</span>
        </button>
        <div style="padding:8px 10px;font-size:13px"><b>${esc(v.title)}</b><br><span class="mu" style="font-size:12px">${esc(v.channel)}${v.duration?" · "+esc(v.duration):""}${v.ageText?" · "+esc(v.ageText):""}</span>
        <br><a href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener" style="font-size:12px">Play wenne nathnam YouTube eke balanna ↗</a></div>
      </div>`).join("")+"</div>";
  }
  return `<div style="margin-top:8px;border-top:1px solid var(--bd);padding-top:8px">
    <button type="button" class="btn" data-ck-videos="${esc(key)}" style="min-height:44px;border-radius:999px;padding:10px 16px;font-weight:700">${open?"▲ Videos wahanna":m.status==="in"?"🔴 LIVE balanna / Highlights":"▶ Highlights balanna"}</button>
    ${m.status==="in"?'<p class="mu" style="font-size:12px;margin:6px 0 0">Official free live video ekak thiyanawada kiyana eka match eke rights anuwa wenas wenawa. Official site link eken balanna, nathnam highlights methana play karanna.</p>':""}
    ${body}</div>`;
}
async function rsCricketLoadVideos(m){
  const key=m.id||m.name;
  if(rsCkVidCache[key]!==undefined)return;
  const q=m.teams.map(t=>t.name).join(" vs ")+" cricket highlights";
  const qs=[q,m.teams.map(t=>t.name).join(" ")+" highlights",m.teams.map(t=>t.name).join(" vs ")+" cricket"]; /* RS_CRICKET_LIVE4 */
  let vids=[];
  try{
    const wb=(typeof AI_WORKER_URL==="string"&&AI_WORKER_URL.trim()&&!AI_WORKER_URL.includes("PASTE_"))?AI_WORKER_URL.replace(/\/$/,""):"";
    if(wb){
      const ds=await Promise.all(qs.map(x=>fetch(wb+"?type=video&q="+encodeURIComponent(x),{headers:{Accept:"application/json"}}).then(r=>r.json()).catch(()=>({}))));
      const d={videos:ds.flatMap(x=>x.videos||[])};
      const teamWords=m.teams.flatMap(t=>t.name.toLowerCase().split(/[^a-z]+/)).filter(w=>w.length>2&&!["women","men","under"].includes(w));
      vids=(d.videos||[]).map(v=>({...v,id:rsCkYtId(v)}))
        .filter(v=>v.id&&!RS_CK_JUNK.test(v.title+" "+v.channel))
        .filter(v=>teamWords.some(w=>(v.title+" "+v.channel).toLowerCase().includes(w)))
        .sort((a,b)=>(RS_CK_OFFICIAL_CH.test(b.channel)-RS_CK_OFFICIAL_CH.test(a.channel)))
        .filter((v,i,a)=>a.findIndex(x=>x.id===v.id)===i)
        .slice(0,4);
    }
  }catch(e){vids=[];}
  rsCkVidCache[key]=vids;
  if(document.getElementById("ck-matches")&&!document.querySelector("#ck-matches iframe"))rsCricketRender();
}
/* RS_CRICKET_LIVEWATCH2 (Madusara 2026-12-21 19:15): wisthara witharak neweyi,
   match eka asdeken balanna ona. Big LIVE player top of Cricket tab for the
   top live match (SL first): official YouTube LIVE embed if one truly exists
   (official channel + live in title), else official highlights + honest note.
   Highlights are NEVER labelled live. No pirated streams. */
const rsCkLiveCache={};
function rsCkIsLive(v){const t=(v.ageText||"")+" "+(v.snippet||"");const noAge=!String(v.ageText||"").trim()&&!String(v.duration||"").trim();return RS_CK_OFFICIAL_CH.test(v.channel||"")&&(/watching|streaming now|live now/i.test(t)||noAge)&&!/streamed\s+\S+\s+ago|scheduled/i.test(t)&&!/highlights/i.test(v.title||"")&&!RS_CK_JUNK.test((v.title||"")+" "+(v.channel||""));} /* RS_CRICKET_LIVE4 */
async function rsCricketLoadLive(m){
  const key=m.id||m.name;
  if(rsCkLiveCache[key]!==undefined)return;
  rsCkLiveCache[key]=null;
  const q=m.teams.map(t=>t.name).join(" vs ")+" live cricket";
  const qs=[q,m.teams.map(t=>t.name).join(" ")+" live stream",((m.series||"")+" "+m.teams.map(t=>t.name).join(" vs ")+" live").trim()];
  let vids=[];
  try{
    const wb=(typeof AI_WORKER_URL==="string"&&AI_WORKER_URL.trim()&&!AI_WORKER_URL.includes("PASTE_"))?AI_WORKER_URL.replace(/\/$/,""):"";
    if(wb){
      const ds=await Promise.all(qs.map(x=>fetch(wb+"?type=video&q="+encodeURIComponent(x),{headers:{Accept:"application/json"}}).then(r=>r.json()).catch(()=>({}))));
      const d={videos:ds.flatMap(x=>x.videos||[])};
      const teamWords=m.teams.flatMap(t=>t.name.toLowerCase().split(/[^a-z]+/)).filter(w=>w.length>2&&!["women","men","under"].includes(w));
      vids=(d.videos||[]).map(v=>({...v,id:rsCkYtId(v)}))
        .filter(v=>v.id&&rsCkIsLive(v))
        .filter(v=>teamWords.some(w=>(v.title+" "+v.channel).toLowerCase().includes(w)))
        .filter((v,i,a)=>a.findIndex(x=>x.id===v.id)===i)
        .slice(0,2);
    }
  }catch(e){vids=[];}
  rsCkLiveCache[key]=vids;
  if(document.getElementById("ck-matches")&&!document.querySelector("#ck-matches iframe"))rsCricketRender();
}
function rsCkBigThumb(v,badge){
  return `<div class="ck-vid" data-ck-vid="${esc(v.id)}" style="border:1px solid var(--bd);border-radius:14px;overflow:hidden;margin-top:8px">
    <button type="button" data-ck-play="${esc(v.id)}" style="display:block;width:100%;padding:0;border:0;background:#000;cursor:pointer;position:relative">
      <img src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt="" loading="lazy" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover">
      <span style="position:absolute;top:10px;left:10px;background:#e62117;color:#fff;font-size:12px;font-weight:800;padding:4px 10px;border-radius:999px">${badge}</span>
      <span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font-size:56px;text-shadow:0 2px 12px rgba(0,0,0,.75)">▶</span>
    </button>
    <div style="padding:8px 10px;font-size:13px"><b>${esc(v.title)}</b><br><span class="mu" style="font-size:12px">${esc(v.channel)}${v.ageText?" · "+esc(v.ageText):""}</span>
    <br><a href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener" style="font-size:12px">Play wenne nathnam YouTube eke balanna ↗</a></div>
  </div>`;
}
function rsCricketLivePlayerHtml(ms){
  const live=(ms||[]).filter(m=>m.status==="in");
  if(!live.length)return "";
  const m=live.find(x=>x.sl)||live[0];
  const key=m.id||m.name;
  const lv=rsCkLiveCache[key];
  let body="";
  if(lv===undefined||lv===null){if(lv===undefined)rsCricketLoadLive(m);body='<p class="mu" style="font-size:13px;margin:8px 0 0">⏳ Official live video ekak thiyanawada balanawa…</p>';}
  else if(lv.length)body=rsCkBigThumb(lv[0],"🔴 LIVE")+lv.slice(1).map(v=>rsCkBigThumb(v,"🔴 LIVE")).join("");
  else{
    const hv=rsCkVidCache[key];
    if(hv===undefined){rsCricketLoadVideos(m);body='<p class="mu" style="font-size:13px;margin:8px 0 0">⏳ Highlights load වෙනවා…</p>';}
    else body='<p style="font-size:13px;margin:8px 0 0">Me match eke <b>free official live</b> video ekak na (rights nisa). Highlights methana balanna, live score pahala update wenawa.</p>'+(hv.length?rsCkBigThumb(hv[0],"▶ HIGHLIGHTS"):'<p class="mu" style="font-size:13px;margin:8px 0 0">Official highlights thama hambune na.</p>');
  }
  return `<div style="border:2px solid #e62117;border-radius:16px;padding:12px;margin:10px 0">
    <div style="font-size:17px;font-weight:800">🔴 LIVE balanna</div>
    <div style="font-size:14px;margin-top:2px"><b>${esc(m.name)}</b>${m.note||m.summary?`<br><span class="mu" style="font-size:13px">${esc(m.note||m.summary)}</span>`:""}</div>
    ${body}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
      <a href="${esc(m.link)}" target="_blank" rel="noopener" style="font-size:13px;font-weight:800;color:var(--ac,#2563eb);text-decoration:none">🔴 Live score balanna ↗</a>
      ${rsCricketOfficialLinks(m)}
    </div>
  </div>`;
}
function rsCricketCard(m){
  const hasScore=m.teams.some(t=>t.score);const pill=m.status==="in"?'<span style="color:#e11;font-weight:800">🔴 LIVE'+(hasScore?"":" · score thama na")+'</span>'
    :m.status==="pre"?'<span style="font-weight:700">🕒 '+esc(rsCricketWhen(m.date)+rsCricketIn(m.date))+"</span>"
    :'<span class="mu" style="font-weight:700">✅ Result</span>';
  const rows=m.teams.map(t=>`<div style="display:flex;justify-content:space-between;gap:8px;padding:2px 0;${t.winner?"font-weight:800":""}">
      <span>${t.logo?`<img src="${esc(t.logo)}" alt="" width="28" height="28" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex'" style="vertical-align:-8px;border-radius:50%;object-fit:contain"> `:""}<span aria-hidden="true" style="display:${t.logo?"none":"inline-flex"};align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;vertical-align:-8px;margin-right:4px;font-size:10px;font-weight:800;color:#fff;background:hsl(${[...t.name].reduce((a,c)=>a+c.charCodeAt(0),0)%360} 55% 38%)">${esc((t.abbr||t.name.split(/\s+/).map(w=>w[0]).join("")).slice(0,3).toUpperCase())}</span>${esc(t.name)}${t.sl?" 🇱🇰":""}${t.winner?" ✓":""}</span>
      <span style="text-align:right;white-space:nowrap">${esc(t.score)}</span></div>`).join("");
  const ov=(m.matchdays.match(/(\d+)-over/)||[])[1];const fmt=ov?(+ov<=10?"T10":+ov<=20?"T20":+ov<=50?"ODI":m.format):m.format;
  const note=m.note&&m.note!==m.summary&&!(m.status==="in"&&/scheduled to begin/i.test(m.note))?m.note:"";
  return `<div class="ck-card" style="display:block;color:inherit;border:1px solid ${m.sl?"#f5a623":"var(--bd)"};border-radius:12px;padding:10px 12px;margin:8px 0;${m.sl?"background:rgba(245,166,35,.08)":""}">
    <div style="display:flex;justify-content:space-between;gap:8px;font-size:12px"><span class="mu">${esc(m.series)}</span>${pill}</div>
    <div style="font-size:14px;margin-top:4px">${rows}</div>
    ${note?`<div style="font-size:13px;font-weight:700;margin-top:2px">${esc(note)}</div>`:""}
    ${(m.status==="in"&&!hasScore)?`<div class="mu" style="font-size:12px">Score eka feed ekata thama awith na — Live balanna tap karanna.</div>`:""}
    ${m.desc?`<div class="mu" style="font-size:12px">${esc(m.desc)}</div>`:""}
    ${(m.venue||m.title)?`<div class="mu" style="font-size:12px">📍 ${esc([m.title,m.venue].filter(Boolean).join(" · "))}</div>`:""}
    ${m.toss?`<div class="mu" style="font-size:12px">🪙 ${esc(m.toss)}</div>`:""}
    ${m.seriesNote?`<div class="mu" style="font-size:12px">🏆 ${esc(m.seriesNote)}</div>`:""}
    ${(fmt||m.matchdays)?`<div class="mu" style="font-size:12px">🏏 ${esc([fmt,m.matchdays].filter(Boolean).join(" · "))}</div>`:""}
    ${m.points?`<div class="mu" style="font-size:12px">⭐ Points: ${esc(m.points)}</div>`:""}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
      <a href="${esc(m.link)}" target="_blank" rel="noopener" style="font-size:13px;font-weight:800;color:var(--ac,#2563eb);text-decoration:none">${m.status==="in"?"🔴 Live score balanna ↗":m.status==="pre"?"🕒 Match wisthara balanna ↗":"✅ Full scorecard balanna ↗"}</a>
      ${rsCricketOfficialLinks(m)}
    </div>
    ${rsCricketVideoHtml(m)}
  </div>`;
}
function rsCricketSlBanner(){
  const all=rsCricketData||[];
  const live=all.find(m=>m.sl&&m.status==="in");
  if(live)return `<div style="border:1px solid #f5a623;background:rgba(245,166,35,.12);border-radius:12px;padding:10px 12px;margin:10px 0;font-size:14px">🇱🇰 <b>Sri Lanka live yanawa!</b> ${esc(live.name)} — ${esc(live.note||live.summary||"")}${live.venue?`<br><span class="mu" style="font-size:12px">📍 ${esc(live.venue)}</span>`:""}</div>`;
  const next=all.filter(m=>m.sl&&m.status==="pre").sort((a,b)=>String(a.date).localeCompare(String(b.date)))[0];
  if(next)return `<div style="border:1px solid #f5a623;background:rgba(245,166,35,.08);border-radius:12px;padding:10px 12px;margin:10px 0;font-size:14px">🇱🇰 <b>Sri Lanka next match:</b> ${esc(next.name)}<br><span class="mu" style="font-size:12px">${esc(rsCricketWhen(next.date)+rsCricketIn(next.date))} (Sri Lanka welawa) · ${esc(next.series)}${next.venue?" · 📍 "+esc(next.venue):""}</span></div>`;
  return `<div class="mu" style="border:1px solid var(--bd);border-radius:12px;padding:10px 12px;margin:10px 0;font-size:13px">🇱🇰 Me feed eke Sri Lanka live / upcoming match ekak na. <a href="https://www.srilankacricket.lk" target="_blank" rel="noopener">srilankacricket.lk ↗</a></div>`;
}
function rsCricketRender(){
  const box=document.getElementById("ck-matches");if(!box)return;
  if(!rsCricketData){box.innerHTML='<p class="mu" style="font-size:13px">⏳ Live matches load වෙනවා…</p>';return;}
  let ms=rsCricketData;
  if(rsCricketFilter==="sl")ms=ms.filter(m=>m.sl);
  if(rsCricketFilter==="live")ms=ms.filter(m=>m.status==="in");
  const sec=(key,title,list,cap)=>{
    if(!list.length)return "";
    const open=!!rsCricketExpanded[key];
    const shown=open?list:list.slice(0,cap);
    const more=list.length>cap?`<button type="button" class="btn" data-ck-more="${key}" style="display:block;width:100%;margin:4px 0 10px">${open?"▲ Aduwen pennanna":"▼ Thawa pennanna ("+(list.length-cap)+" ithurui)"}</button>`:"";
    return `<h4 style="margin:14px 0 2px;font-size:15px">${title} (${list.length})</h4>`+
      (list.length>cap?`<p class="mu" style="font-size:12px;margin:0">Pennanne ${shown.length} / ${list.length}</p>`:"")+
      shown.map(rsCricketCard).join("")+more;
  };
  const html=rsCricketSlBanner()+rsCricketLivePlayerHtml(ms)+
    sec("in","🔴 Live now",ms.filter(m=>m.status==="in"),20)+
    sec("pre","🕒 Upcoming",ms.filter(m=>m.status==="pre"),12)+
    sec("post","✅ Results",ms.filter(m=>m.status==="post"),20);
  box.innerHTML=html||'<p class="mu" style="font-size:13px">මේ වෙලාවේ matches නැහැ. පහළ links වලින් බලන්න.</p>';
  box.querySelectorAll("[data-ck-more]").forEach(b=>b.onclick=()=>{rsCricketExpanded[b.dataset.ckMore]=!rsCricketExpanded[b.dataset.ckMore];rsCricketRender();});
  box.querySelectorAll("[data-ck-videos]").forEach(b=>b.onclick=()=>{
    const key=b.dataset.ckVideos;rsCkVidOpen[key]=!rsCkVidOpen[key];
    const m=(rsCricketData||[]).find(x=>(x.id||x.name)===key);
    rsCricketRender();if(rsCkVidOpen[key]&&m)rsCricketLoadVideos(m);
  });
  box.querySelectorAll("[data-ck-play]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.ckPlay;const wrap=b.closest(".ck-vid");if(!wrap)return;
    wrap.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&playsinline=1&rel=0" title="Cricket video" style="display:block;width:100%;aspect-ratio:16/9;border:0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`+wrap.innerHTML.split("</button>")[1];
  });
  document.querySelectorAll("[data-ck-filter]").forEach(b=>{
    b.classList.toggle("pri",b.dataset.ckFilter===rsCricketFilter);
  });
}
async function rsCricketLoad(){
  const st=document.getElementById("ck-status");
  try{
    const r=await fetch(RS_CRICKET_URL,{headers:{Accept:"application/json"}});
    if(!r.ok)throw new Error("http "+r.status);
    rsCricketData=rsCricketMatches(await r.json());
    if(st)st.textContent="Updated "+new Date().toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",second:"2-digit"})+" · auto-refresh 60s · data: ESPNcricinfo";
  }catch(e){
    if(st)st.textContent=rsCricketData?"Refresh බැරි වුණා — පරණ scores පෙන්වනවා.":"Live scores load කරන්න බැරි වුණා — පහළ links වලින් බලන්න.";
  }
  if(document.querySelector("#ck-matches iframe")){if(st)st.textContent="▶ Video play wenawa — scores refresh eka video eka wahuwama aye patan gannawa.";return;}
  rsCricketRender();
}
function openCricket(){
  const rows=CRICKET_TEAMS.map(([n,u])=>`<tr${n.includes("Sri Lanka")?' style="font-weight:700"':""}><td style="padding:6px;border-bottom:1px solid var(--bd)">${esc(n)}</td><td style="padding:6px;border-bottom:1px solid var(--bd);text-align:right"><a href="${esc(u)}" target="_blank" rel="noopener">Official site ↗</a></td></tr>`).join("");
  openM("🏏 Live cricket",`
    ${rsAdSlot("cricketTop")}
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
      <button type="button" class="btn pri" data-ck-filter="all">🌍 World</button>
      <button type="button" class="btn" data-ck-filter="sl">🇱🇰 Sri Lanka</button>
      <button type="button" class="btn" data-ck-filter="live">🔴 Live only</button>
      <button type="button" class="btn" id="ck-refresh" aria-label="Refresh scores">↻ Refresh</button>
    </div>
    <p class="mu" id="ck-status" style="font-size:12px;margin:6px 0 0">⏳ Live matches load වෙනවා…</p>
    <div id="ck-matches"></div>
    <h4 style="margin:16px 0 6px;font-size:15px">🔗 Full scorecards</h4>
    <div style="display:grid;gap:8px">
      <a class="btn pri" target="_blank" rel="noopener" href="https://www.espncricinfo.com/live-cricket-score" style="text-decoration:none;display:block">ESPNcricinfo — Live scores ↗</a>
      <a class="btn" target="_blank" rel="noopener" href="https://www.cricbuzz.com/cricket-match/live-scores" style="text-decoration:none;display:block">Cricbuzz — Live scores ↗</a>
    </div>
    <h4 style="margin:14px 0 6px;font-size:15px">🏆 ජාතික කණ්ඩායම්</h4>
    <table style="width:100%;border-collapse:collapse;font-size:14px"><tbody>${rows}</tbody></table>
    <p class="mu" style="font-size:12px;margin-top:8px">ICC ශ්‍රේණිගත කිරීම්: <a href="https://www.icc-cricket.com/rankings" target="_blank" rel="noopener">icc-cricket.com/rankings ↗</a></p>
    ${rsAdSlot("cricketBottom")}`,
  ()=>{
    document.querySelectorAll("[data-ck-filter]").forEach(b=>b.onclick=()=>{rsCricketFilter=b.dataset.ckFilter;rsCricketRender();});
    const rb=document.getElementById("ck-refresh");if(rb)rb.onclick=rsCricketLoad;
    rsAdsMount();rsCricketRender();rsCricketLoad();
    if(rsCricketTimer)clearInterval(rsCricketTimer);
    rsCricketTimer=setInterval(()=>{
      if(!document.getElementById("ck-matches")){clearInterval(rsCricketTimer);rsCricketTimer=null;return;}
      rsCricketLoad();
    },60000);
  });
}


/* ===== v138: camera button replaced by a "+" quick-add menu ===== */
(function(){
  const lens=document.getElementById("lens");
  if(!lens)return;
  lens.textContent="+";
  lens.title="Quick add";
  lens.setAttribute("aria-label","Quick add");
  lens.style.fontSize="26px";
  lens.style.fontWeight="700";
  lens.style.lineHeight="1";
})();
document.addEventListener("click",e=>{
  const b=e.target.closest("#lens");if(!b)return;
  e.preventDefault();e.stopImmediatePropagation();
  const item=(label,fn)=>`<button type="button" class="btn" data-qa="${esc(fn)}" style="display:block;width:100%;text-align:left;margin:6px 0">${esc(label)}</button>`;
  openM("➕ Quick add",`<p class="mu" style="font-size:13px">ඔබට අවශ්‍ය දේ තෝරන්න.</p>
    ${item("📌 Travel ස්ථානයක් එකතු කරන්න","place")}
    ${item("🧭 Travel tab එක","travel")}
    ${item("🔖 Saved","saved")}
    ${item("🏏 Cricket","cricket")}
    ${item("🤖 AI chat","aichat")}
    ${item("🛒 Wishlist","wishlist")}
    ${item("⚙️ Settings","settings")}`);
},true);
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-qa]");if(!b)return;
  const k=b.dataset.qa;
  if(k==="place"){openTravel();TT_TAB="mine";ttRender();setTimeout(()=>{const n=document.getElementById("tp-name");if(n)n.focus();},50);return;}
  if(k==="travel"){openTravel();return;}
  if(k==="saved"){const x=document.querySelector('[data-bnav="saved"]');if(x)x.click();return;}
  if(k==="bank"){openBank();return;}
  if(k==="cricket"){openCricket();return;}
  if(k==="wishlist"){openWishlist();return;}
  if(k==="settings"){openSettings();return;}
});


/* ===== v139: Popular sites editable by anyone (add, change, delete, reset) — kept on this device ===== */
const QL_DEFAULT=[["▶️","YouTube","https://www.youtube.com"],["🛍️","Daraz","https://www.daraz.lk"],["🏷️","Ikman","https://ikman.lk"],["📰","News","https://www.adaderana.lk"],["🎓","Exam Results","https://www.doenets.lk"],["📘","EChem","https://echem.lk"],["🎓","AP Classes","https://ap.lk"],["⚛️","RW Physics","https://rwphysics.com/classes-list/"],["➗","TB Maths","https://tbmaths.lk"]];
function qlGet(){
  try{const v=JSON.parse(localStorage.getItem("rs_qlinks")||"null");if(Array.isArray(v)&&v.length)return v.filter(x=>x&&x.name&&/^https?:\/\//i.test(x.url));}catch(e){}
  return QL_DEFAULT.map(([e,n,u])=>({emoji:e,name:n,url:u}));
}
function qlSet(list){try{localStorage.setItem("rs_qlinks",JSON.stringify(list.slice(0,40)));return true;}catch(e){return false;}}
function qlDraw(){
  const g=document.querySelector(".qlinks .ql-g");if(!g)return;
  g.innerHTML=qlGet().map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.emoji||"🔗")} ${esc(x.name)}</a>`).join("");
}
function qlEdit(){
  let work=qlGet().map(x=>({emoji:x.emoji||"",name:x.name,url:x.url}));
  const rowsHtml=()=>work.map((x,i)=>`<div style="display:flex;gap:6px;align-items:center;margin:4px 0"><input data-f="emoji" data-i="${i}" value="${esc(x.emoji)}" style="width:52px" aria-label="Icon"><input data-f="name" data-i="${i}" value="${esc(x.name)}" style="flex:1" aria-label="Name"><input data-f="url" data-i="${i}" value="${esc(x.url)}" style="flex:2" aria-label="Link"><button type="button" class="lnk" data-ql-del="${i}" aria-label="Delete">🗑</button></div>`).join("");
  const html=`<p class="mu" style="font-size:13px">සයිට් එකතු, වෙනස් කරන්න හෝ මකන්න. Save කළ පසු ඔබේ device එකේ මේ ලැයිස්තුව පෙනෙනවා.</p>
    <div id="ql-rows">${rowsHtml()}</div>
    <div class="row" style="margin-top:8px;flex-wrap:wrap"><button type="button" class="btn pri" data-ql-save>💾 Save</button><button type="button" class="btn" data-ql-reset>↺ Default</button></div>
    <h4 style="margin:12px 0 4px;font-size:14px">+ නව සයිට් එකක්</h4>
    <div class="row" style="flex-wrap:wrap"><input id="ql-new-emoji" placeholder="🔗" style="width:52px" aria-label="New icon"><input id="ql-new-name" placeholder="නම" style="flex:1" aria-label="New name"><input id="ql-new-url" placeholder="https://..." style="flex:2" aria-label="New link"><button type="button" class="btn" data-ql-add>+ Add</button></div>
    <div id="ql-msg" class="mu" role="status" style="font-size:12px;margin-top:6px"></div>`;
  openM("✏️ Popular sites",html,()=>{
    const mbd=document.getElementById("mbd");
    const msg=t=>{const m=document.getElementById("ql-msg");if(m)m.textContent=t;};
    const pull=()=>{mbd.querySelectorAll("[data-f]").forEach(inp=>{const i=+inp.dataset.i;if(work[i])work[i][inp.dataset.f]=inp.value.trim();});};
    const redraw=()=>{const r=document.getElementById("ql-rows");if(r)r.innerHTML=rowsHtml();};
    mbd.onclick=e=>{
      const t=e.target.closest("[data-ql-del],[data-ql-save],[data-ql-reset],[data-ql-add]");if(!t)return;
      if(t.hasAttribute("data-ql-del")){pull();work.splice(+t.dataset.qlDel,1);redraw();return;}
      if(t.hasAttribute("data-ql-add")){
        const name=(document.getElementById("ql-new-name").value||"").trim();
        const url=(document.getElementById("ql-new-url").value||"").trim();
        const emoji=(document.getElementById("ql-new-emoji").value||"").trim()||"🔗";
        if(!name){msg("නම දාන්න.");return;}
        if(!/^https?:\/\//i.test(url)){msg("Link එක https:// වලින් පටන් ගන්න.");return;}
        pull();work.push({emoji:emoji.slice(0,4),name:name.slice(0,30),url:url.slice(0,300)});redraw();
        document.getElementById("ql-new-name").value="";document.getElementById("ql-new-url").value="";
        msg("එක් කළා. Save කරන්න.");return;
      }
      if(t.hasAttribute("data-ql-reset")){work=QL_DEFAULT.map(([e,n,u])=>({emoji:e,name:n,url:u}));redraw();msg("Default ලැයිස්තුව. Save කරන්න.");return;}
      if(t.hasAttribute("data-ql-save")){
        pull();
        const clean=work.filter(x=>x.name&&/^https?:\/\//i.test(x.url));
        if(!clean.length){msg("අවම වශයෙන් එක සයිට් එකක් තිබිය යුතුයි.");return;}
        if(!qlSet(clean)){msg("Save වුණේ නැහැ (storage පිරී ඇත).");return;}
        qlDraw();msg("සුරකින ලදී ✓");
      }
    };
  });
}
(function(){
  const nav=document.querySelector(".qlinks");if(!nav)return;
  const g=nav.querySelector(".ql-g");
  const b=document.createElement("button");
  b.type="button";b.className="lnk";b.id="qlEdit";b.textContent="✏️ Edit sites";
  b.style.cssText="display:block;margin:0 auto 6px;font-size:13px";
  b.addEventListener("click",qlEdit);
  nav.insertBefore(b,g);
  qlDraw();
})();


/* ===== v141: Wishlist from a Google Sheet published as CSV (no API key). Set wishlistCsvUrl in config.js. ===== */
const WL_ALIAS={"name":"name","නම":"name","item":"name","description":"description","විස්තරය":"description","note":"description","price":"price","මිල":"price","මිල (lkr)":"price","link":"link","url":"link","priority":"priority","ප්‍රමුඛතාවය":"priority"};
function csvParse(text){
  const rows=[];let row=[],field="",q=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(q){
      if(ch==='"'){if(text[i+1]==='"'){field+='"';i++;}else q=false;}
      else field+=ch;
    }else{
      if(ch==='"')q=true;
      else if(ch===','){row.push(field);field="";}
      else if(ch==='\r'){/* ignore */}
      else if(ch==='\n'){row.push(field);rows.push(row);row=[];field="";}
      else field+=ch;
    }
  }
  if(field.length||row.length){row.push(field);rows.push(row);}
  return rows.filter(r=>r.some(x=>x.trim()));
}
function wishlistFromCsv(text){
  const rows=csvParse(text);if(rows.length<2)return [];
  const cols=rows[0].map(h=>WL_ALIAS[h.trim().toLowerCase()]||WL_ALIAS[h.trim()]||null);
  const prio={high:0,medium:1,low:2};
  return rows.slice(1).map(r=>{
    const o={};cols.forEach((k,i)=>{if(k)o[k]=(r[i]||"").trim();});return o;
  }).filter(o=>o.name).map(o=>({
    name:o.name.slice(0,120),
    description:(o.description||"").slice(0,300),
    price:o.price||"",
    priceNum:parseFloat(String(o.price).replace(/[^0-9.]/g,""))||null,
    link:/^https:\/\//i.test(o.link||"")?o.link:"",
    priority:o.priority||"",
    rank:prio[(o.priority||"").toLowerCase()]??3
  })).sort((a,b)=>a.rank-b.rank);
}
async function wishlistLoad(){
  const url=((window.RS_CONFIG||{}).wishlistCsvUrl||"").trim();
  if(!url)return {error:"setup"};
  try{
    const r=await fetch(url,{cache:"no-cache"});
    if(!r.ok)throw new Error("HTTP "+r.status);
    const items=wishlistFromCsv(await r.text());
    const at=Date.now();
    try{localStorage.setItem("rs_wishlist_cache",JSON.stringify({at,items}));}catch(e){}
    return {items,at};
  }catch(e){
    const c=JSON.parse(localStorage.getItem("rs_wishlist_cache")||"null");
    if(c&&c.items)return {items:c.items,at:c.at,stale:true};
    return {error:"net"};
  }
}
function wishlistHtml(res){
  if(res.error==="setup")return `<div class="mu" style="font-size:13px;line-height:1.6">
    <b>Wishlist setup</b><ol style="margin:6px 0 0 18px">
      <li>Google Sheet එකක් හදලා පළමු පේළියට headers දාන්න: <code>name, description, price, link, priority</code> (සිංහල headers ද ගන්නවා: නම, විස්තරය, මිල, link, ප්‍රමුඛතාවය).</li>
      <li>File → Share → Publish to web → Sheet තෝරලා format: CSV.</li>
      <li>ලැබෙන URL එක <code>config.js</code> → <code>wishlistCsvUrl</code> වලට දාන්න, deploy කරන්න.</li>
    </ol><p style="margin-top:8px">Publish කළ sheet එක public වෙනවා. පුද්ගලික දත්ත දාන්න එපා.</p></div>`;
  if(res.error)return `<p class="mu">Wishlist load වුණේ නැහැ. Internet එක බලලා නැවත උත්සාහ කරන්න.</p>`;
  if(!res.items.length)return `<p class="mu">Wishlist එක හිස්.</p>`;
  const badge={0:"🔴 High",1:"🟠 Medium",2:"🟢 Low",3:""};
  const meta=`<div class="mu" style="font-size:12px;margin-bottom:6px">${res.stale?"Offline cache. ":""}${new Date(res.at).toLocaleString()}</div>`;
  return meta+res.items.map(it=>`<div class="card" style="padding:10px 12px;margin:6px 0">
    <div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(it.name)}</b><span class="mu" style="font-size:12px;white-space:nowrap">${esc(badge[it.rank]||"")}</span></div>
    ${it.description?`<div class="mu" style="font-size:13px;margin-top:3px">${esc(it.description)}</div>`:""}
    <div style="font-size:13px;margin-top:4px">${it.price?`💰 ${esc(it.price)} LKR`:""}${it.link?` · <a href="${esc(it.link)}" target="_blank" rel="noopener">🔗 බලන්න</a>`:""}</div>
  </div>`).join("")+`<button type="button" class="btn" id="wl-refresh" style="margin-top:8px">↻ Refresh</button>`;
}
function openWishlist(){
  openM("🛒 Wishlist",`<p class="mu" role="status">Wishlist load වෙමින්…</p>`,async()=>{
    const res=await wishlistLoad();
    const mbd=document.getElementById("mbd");if(!mbd)return;
    mbd.innerHTML=wishlistHtml(res);
    const b=document.getElementById("wl-refresh");
    if(b)b.addEventListener("click",()=>openWishlist());
  });
}


/* ===== v143: bottom-bar Search tab replaced by Shorts (full-screen shorts panel) ===== */
document.head.insertAdjacentHTML("beforeend",'<style>#shortsPanel .shorts-wrap{display:block!important}</style>');
let shortsHome=null;
function openShortsPanel(){
  let panel=document.getElementById("shortsPanel");
  if(!panel){
    panel=document.createElement("div");
    panel.id="shortsPanel";
    panel.setAttribute("role","dialog");
    panel.setAttribute("aria-label","Shorts");
    panel.style.cssText="position:fixed;inset:0;z-index:9000;background:var(--bg,#fff);overflow:auto;padding:12px";
    panel.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:18px">🎬 Shorts</b><button type="button" id="shortsClose" class="btn" aria-label="Close">✕</button></div><div id="shortsSlot" style="margin-top:10px"></div>';
    document.body.appendChild(panel);
    panel.querySelector("#shortsClose").addEventListener("click",closeShortsPanel);
  }
  const sw=document.querySelector(".shorts-wrap");
  const slot=document.getElementById("shortsSlot");
  if(sw){
    if(!shortsHome)shortsHome=sw.parentNode;
    slot.appendChild(sw);
  }else{
    slot.innerHTML='<p class="mu">Shorts දැනට ලබාගත නොහැකියි.</p>';
  }
  panel.style.display="block";
}
function closeShortsPanel(){
  const panel=document.getElementById("shortsPanel");
  const sw=panel&&panel.querySelector(".shorts-wrap");
  if(sw&&shortsHome)shortsHome.appendChild(sw);
  if(panel)panel.style.display="none";
}
document.addEventListener("click",e=>{
  const b=e.target.closest('[data-bnav="shorts"]');if(!b)return;
  e.preventDefault();e.stopImmediatePropagation();
  openShortsPanel();
},true);


/* ===== v144: Shorts viewer that works without keys (YouTube Shorts and TikTok links, played in the app) ===== */
const SV_KEY="rs_shorts_local";
function svParse(raw){
  const u=String(raw||"").trim();
  let m=u.match(/(?:youtube\.com\/shorts\/|youtu\.be\/|youtube\.com\/watch\?(?:[^#]*&)?v=)([A-Za-z0-9_-]{6,20})/);
  if(m)return {p:"yt",id:m[1]};
  m=u.match(/tiktok\.com\/(?:@[^/\s]+\/video\/|embed\/v2\/|share\/video\/)(\d{8,25})/);
  if(m)return {p:"tt",id:m[1]};
  return null;
}
function svLoad(){try{const v=JSON.parse(localStorage.getItem(SV_KEY)||"[]");return Array.isArray(v)?v:[];}catch(e){return[];}}
function svSave(list){try{localStorage.setItem(SV_KEY,JSON.stringify(list.slice(0,100)));return true;}catch(e){return false;}}
function svEmbed(it){return it.p==="yt"?`https://www.youtube.com/embed/${encodeURIComponent(it.id)}`:`https://www.tiktok.com/embed/v2/${encodeURIComponent(it.id)}`;}
function renderSV(msg){
  const slot=document.getElementById("shortsSlot");if(!slot)return;
  let box=document.getElementById("svBox");
  if(!box){box=document.createElement("div");box.id="svBox";box.style.cssText="margin-bottom:14px";slot.insertBefore(box,slot.firstChild);}
  const list=svLoad();
  if(window.SV_I==null||window.SV_I<0||window.SV_I>=list.length)window.SV_I=0;
  const i=window.SV_I, cur=list[i];
  const label=cur?(cur.p==="yt"?"YouTube Shorts":"TikTok"):"";
  box.innerHTML=`<div style="display:flex;gap:6px;margin-bottom:8px"><input id="svIn" type="url" placeholder="YouTube Shorts හෝ TikTok link" aria-label="Shorts link" style="flex:1"><button type="button" class="btn pri" id="svAdd">+ Add</button></div>
    ${msg?`<div class="mu" role="status" style="font-size:13px;margin-bottom:6px">${esc(msg)}</div>`:""}
    ${cur?`<div style="position:relative;width:100%;max-width:360px;margin:0 auto;aspect-ratio:9/16;max-height:70vh;background:#000;border-radius:14px;overflow:hidden"><iframe title="${esc(label)} ${i+1}" src="${esc(svEmbed(cur))}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy" decoding="async" style="width:100%;height:100%;border:0"></iframe></div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;max-width:360px;margin-left:auto;margin-right:auto"><button type="button" class="btn" id="svPrev" aria-label="Previous short">◀</button><span class="mu" style="font-size:13px">${i+1} / ${list.length} · ${esc(label)}</span><button type="button" class="btn" id="svNext" aria-label="Next short">▶</button><button type="button" class="btn" id="svDel" aria-label="Remove this short">🗑</button></div>`
    :`<p class="mu" style="font-size:13px">ඔයාගේ shorts links එකතු කරන්න. YouTube Shorts සහ TikTok (tiktok.com/@user/video/... link) වැඩ කරනවා.</p>`}`;
  box.onclick=e=>{
    const t=e.target.closest("button");if(!t)return;
    const L=svLoad();
    if(t.id==="svAdd"){
      const inp=document.getElementById("svIn");const it=svParse(inp&&inp.value);
      if(!it){renderSV("link එක වලංගු නැහැ. YouTube Shorts හෝ tiktok.com/@user/video/... link එකක් දෙන්න.");return;}
      const rest=L.filter(x=>!(x.p===it.p&&x.id===it.id));
      svSave([it,...rest]);window.SV_I=0;renderSV("එකතු කළා ✓");return;
    }
    if(!L.length)return;
    if(t.id==="svNext"){window.SV_I=(window.SV_I+1)%L.length;renderSV();return;}
    if(t.id==="svPrev"){window.SV_I=(window.SV_I-1+L.length)%L.length;renderSV();return;}
    if(t.id==="svDel"){L.splice(window.SV_I,1);svSave(L);window.SV_I=0;renderSV("ඉවත් කළා.");return;}
  };
}
const _openShortsPanel0=openShortsPanel;
openShortsPanel=function(){_openShortsPanel0.apply(this,arguments);renderSV();};


/* ===== v145: shared shorts for everyone (approved list from the worker, one-tap Share for any user) ===== */
(function(){
  const _svLoadLocal=svLoad, _svSaveLocal=svSave;
  svLoad=function(){
    const local=_svLoadLocal();
    const shared=(window.SV_SHARED||[]).filter(s=>!local.some(l=>l.p===s.p&&l.id===s.id));
    return [...local,...shared.map(s=>({...s,shared:true}))];
  };
  svSave=function(list){
    const shared=window.SV_SHARED||[];
    return _svSaveLocal(list.filter(x=>!x.shared&&!shared.some(s=>s.p===x.p&&s.id===x.id)));
  };
})();
function svWorkerBase(){
  const u=(window.RS_CONFIG||{}).workerUrl||"";
  return u&&!u.includes("PASTE_")?u.replace(/\/+$/,""):"";
}
/* v167: versioned media URLs. Phones cached the pre-PR#12 invalid 206
   media response (Cache-Control max-age=86400), so the same URL keeps
   failing even though the server is fixed. ?mv=2 is a fresh cache key;
   the worker serves versioned URLs immutable, unversioned revalidate. */
function svMediaUrl(it){
  const src=typeof it==="string"?it:((it&&it.src)||"");
  const url=svWorkerBase()+src;
  if(!url.includes("/shorts/media/")||/[?&]mv=/.test(url))return url;
  return url+(url.includes("?")?"&":"?")+"mv=2";
}
async function svLoadShared(){
  if(window.SV_SHARED_LOADED)return;
  window.SV_SHARED_LOADED=true;
  const base=svWorkerBase();if(!base)return;
  try{
    const r=await fetch(base+"/shorts",{cache:"no-cache"});
    const d=await r.json();
    window.SV_SHARED=(d.items||[]).filter(x=>x&&x.p&&x.id).map(x=>({p:x.p,id:x.id}));
    renderSV();
  }catch(e){ window.SV_SHARED_LOADED=false; }
}
async function svShare(){
  const inp=document.getElementById("svIn");const url=((inp&&inp.value)||"").trim();
  if(!svParse(url)){renderSV("link එක වලංගු නැහැ.");return;}
  const base=svWorkerBase();
  if(!base){renderSV("Share කරන්න දැනට ලබාගත නොහැකියි.");return;}
  try{
    const r=await fetch(base+"/shorts/submit",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url})});
    const d=await r.json().catch(()=>({}));
    if(r.status===429){renderSV("විනාඩියකට submit ගොඩක්. ටික වෙලාවකින් උත්සාහ කරන්න.");return;}
    if(!r.ok){renderSV(d.error||"Share වුණේ නැහැ.");return;}
    if(d.status==="approved")renderSV("Share කළා ✓ දැන් හැමෝටම පෙනේ.");
    else if(d.status==="exists")renderSV("මේක දැනටමත් හැමෝටම පෙන්වනවා ✓");
    else renderSV("Share කළා ✓ දැන් හැමෝටම පෙනේ.");
  }catch(e){renderSV("Share වුණේ නැහැ (internet).");}
}
const _renderSV0=renderSV;
renderSV=function(msg){
  _renderSV0(msg);
  const box=document.getElementById("svBox");
  const row=box&&box.firstElementChild;
  if(row&&!row.querySelector("#svShare")){
    const b=document.createElement("button");
    b.type="button";b.id="svShare";b.className="btn";b.textContent="🌍 Share";
    b.setAttribute("aria-label","Share this short with everyone");
    b.addEventListener("click",svShare);
    row.appendChild(b);
  }
  svLoadShared();
};


/* ===== v146: Instagram-style controls on the Shorts viewer (right-side rail: like, save, share, up/down) ===== */
document.head.insertAdjacentHTML("beforeend",'<style>@keyframes igPop{0%{transform:scale(1)}40%{transform:scale(1.35)}100%{transform:scale(1)}}.ig-pop{animation:igPop .35s ease}.ig-rail{position:absolute;right:8px;bottom:14px;display:flex;flex-direction:column;gap:14px;align-items:center;z-index:2}.ig-rail button{background:rgba(0,0,0,.45);color:#fff;border:0;border-radius:50%;width:44px;height:44px;font-size:20px;cursor:pointer}.ig-rail small{display:block;color:#fff;font-size:11px;margin-top:2px;text-align:center;text-shadow:0 1px 2px #000}</style>');
function igKey(it){return it?it.p+":"+it.id:"";}
function igSet(name){try{return new Set(JSON.parse(localStorage.getItem(name)||"[]"));}catch(e){return new Set();}}
function igPut(name,set){try{localStorage.setItem(name,JSON.stringify([...set]));}catch(e){}}
function igCur(){const L=svLoad();const i=window.SV_I||0;return {item:L[i],list:L,i};}
function igRender(){
  const box=document.getElementById("svBox");if(!box)return;
  const holder=box.querySelector("iframe")&&box.querySelector("iframe").parentElement;
  if(!holder)return;
  const {item,list,i}=igCur();if(!item)return;
  const k=igKey(item);
  const liked=igSet("rs_shorts_likes").has(k), saved=igSet("rs_shorts_saved").has(k);
  let rail=holder.querySelector(".ig-rail");
  if(!rail){rail=document.createElement("div");rail.className="ig-rail";holder.appendChild(rail);}
  rail.innerHTML=`<div><button type="button" data-ig="like" aria-label="Like" aria-pressed="${liked}">${liked?"❤️":"🤍"}</button><small>${liked?"1":"0"}</small></div>
    <div><button type="button" data-ig="save" aria-label="Save" aria-pressed="${saved}">${saved?"🔖":"🏷️"}</button><small>${saved?"Saved":"Save"}</small></div>
    <div><button type="button" data-ig="share" aria-label="Share">📤</button><small>Share</small></div>
    <div><button type="button" data-ig="up" aria-label="Next short" ${i>=list.length-1?"disabled":""}>⬆️</button></div>
    <div><button type="button" data-ig="down" aria-label="Previous short" ${i<=0?"disabled":""}>⬇️</button></div>`;
  rail.onclick=e=>{
    const b=e.target.closest("[data-ig]");if(!b)return;
    const cur=igCur();const key=igKey(cur.item);
    if(b.dataset.ig==="like"){
      const set=igSet("rs_shorts_likes");
      if(set.has(key))set.delete(key);else{set.add(key);b.classList.add("ig-pop");}
      igPut("rs_shorts_likes",set);igRender();return;
    }
    if(b.dataset.ig==="save"){
      const set=igSet("rs_shorts_saved");
      if(set.has(key))set.delete(key);else set.add(key);
      igPut("rs_shorts_saved",set);igRender();return;
    }
    if(b.dataset.ig==="share"){igShare(cur.item);return;}
    if(b.dataset.ig==="up"&&cur.i<cur.list.length-1){window.SV_I=cur.i+1;renderSV();return;}
    if(b.dataset.ig==="down"&&cur.i>0){window.SV_I=cur.i-1;renderSV();return;}
  };
}
async function igShare(it){
  if(!it)return;
  const url=it.p==="yt"?`https://www.youtube.com/shorts/${it.id}`:`https://www.tiktok.com/@_/video/${it.id}`;
  try{
    if(navigator.share){await navigator.share({title:"RESearch Shorts",url});return;}
    if(navigator.clipboard){await navigator.clipboard.writeText(url);renderSV("Link copy කළා ✓");return;}
  }catch(e){ /* user cancelled the share sheet */ return; }
  renderSV(url);
}
const _renderSV1=renderSV;
renderSV=function(msg){_renderSV1(msg);igRender();};


/* ===== v147: user uploads of videos and photos in Shorts (approved uploads play for everyone) ===== */
const SV_UP_TYPES=["video/mp4","video/webm","image/jpeg","image/png","image/webp"];
const SV_UP_MAX=50*1024*1024;
async function svLoadShared(){
  if(window.SV_SHARED_LOADED)return;
  window.SV_SHARED_LOADED=true;
  const base=svWorkerBase();if(!base)return;
  try{
    const r=await fetch(base+"/shorts",{cache:"no-cache"});
    const d=await r.json();
    window.SV_SHARED=(d.items||[]).filter(x=>x&&x.p&&x.id).map(x=>({p:x.p,id:x.id,key:x.key,src:x.src,kind:x.kind,type:x.type,owner:x.owner,title:x.title,caption:x.caption,channel:x.channel}));
    renderSV();
  }catch(e){ window.SV_SHARED_LOADED=false; }
}
function igRender(){
  const box=document.getElementById("svBox");if(!box)return;
  const holder=box.querySelector('div[style*="aspect-ratio"]');
  if(!holder)return;
  const {item,list,i}=igCur();if(!item)return;
  const k=igKey(item);
  const liked=igSet("rs_shorts_likes").has(k), saved=igSet("rs_shorts_saved").has(k);
  let rail=holder.querySelector(".ig-rail");
  if(!rail){rail=document.createElement("div");rail.className="ig-rail";holder.appendChild(rail);}
  rail.innerHTML=`<div><button type="button" data-ig="like" aria-label="Like" aria-pressed="${liked}">${liked?"❤️":"🤍"}</button><small>${liked?"1":"0"}</small></div>
    <div><button type="button" data-ig="save" aria-label="Save" aria-pressed="${saved}">${saved?"🔖":"🏷️"}</button><small>${saved?"Saved":"Save"}</small></div>
    <div><button type="button" data-ig="share" aria-label="Share">📤</button><small>Share</small></div>
    <div><button type="button" data-ig="up" aria-label="Next short" ${i>=list.length-1?"disabled":""}>⬆️</button></div>
    <div><button type="button" data-ig="down" aria-label="Previous short" ${i<=0?"disabled":""}>⬇️</button></div>`;
  rail.onclick=e=>{
    const b=e.target.closest("[data-ig]");if(!b)return;
    const cur=igCur();const key=igKey(cur.item);
    if(b.dataset.ig==="like"){const set=igSet("rs_shorts_likes");if(set.has(key))set.delete(key);else{set.add(key);b.classList.add("ig-pop");}igPut("rs_shorts_likes",set);igRender();return;}
    if(b.dataset.ig==="save"){const set=igSet("rs_shorts_saved");if(set.has(key))set.delete(key);else set.add(key);igPut("rs_shorts_saved",set);igRender();return;}
    if(b.dataset.ig==="share"){igShare(cur.item);return;}
    if(b.dataset.ig==="up"&&cur.i<cur.list.length-1){window.SV_I=cur.i+1;renderSV();return;}
    if(b.dataset.ig==="down"&&cur.i>0){window.SV_I=cur.i-1;renderSV();return;}
  };
}
async function svUploadFile(f){
  if(!f)return;
  if(!SV_UP_TYPES.includes(f.type))return renderSV("මෙම file type එක අනුමත නැහැ (mp4, webm, jpg, png, webp).");
  if(f.size>SV_UP_MAX)return renderSV("File එක 50MB ට වැඩියි.");
  const base=svWorkerBase();if(!base)return renderSV("Upload දැනට ලබාගත නොහැකියි.");
  renderSV("Upload වෙමින්… කරුණාකර රැඳී සිටින්න.");
  try{
    const r=await fetch(base+"/shorts/upload",{method:"POST",headers:{"Content-Type":f.type},body:f});
    const d=await r.json().catch(()=>({}));
    if(r.status===429)return renderSV("විනාඩියකට upload ගොඩක්. ටික වෙලාවකින් උත්සාහ කරන්න.");
    if(!r.ok)return renderSV(d.error||"Upload වුණේ නැහැ.");
    window.SV_SHARED_LOADED=false;renderSV("Upload කළා ✓ දැන් හැමෝටම පෙනේ.");
  }catch(e){renderSV("Upload වුණේ නැහැ (internet).");}
}
function svPickFile(){
  const inp=document.createElement("input");
  inp.type="file";inp.accept=SV_UP_TYPES.join(",");inp.style.display="none";document.body.appendChild(inp);
  inp.addEventListener("change",()=>{const f=inp.files&&inp.files[0];inp.remove();svUploadFile(f);});
  inp.click();
}
const _renderSV2=renderSV;
renderSV=function(msg){
  _renderSV2(msg);
  const box=document.getElementById("svBox");if(!box)return;
  const row=box.firstElementChild;
  if(row&&!row.querySelector("#svUpload")){
    const ub=document.createElement("button");
    ub.type="button";ub.id="svUpload";ub.className="btn";ub.textContent="📤 Upload";
    ub.setAttribute("aria-label","Upload a video or photo");
    ub.addEventListener("click",svPickFile);
    row.appendChild(ub);
  }
  const holder=box.querySelector('div[style*="aspect-ratio"]');
  const cur=igCur().item;
  if(!holder||!cur||cur.p!=="up")return;
  const base=svWorkerBase();
  const want=cur.kind==="video"?"VIDEO":"IMG";
  let m=holder.querySelector(".sv-media");
  if(!m||m.tagName!==want){
    if(m)m.remove();
    holder.querySelectorAll("iframe").forEach(f=>f.remove());
    m=document.createElement(cur.kind==="video"?"video":"img");
    m.className="sv-media";
    m.style.cssText="width:100%;height:100%;object-fit:contain;background:#000";
    if(cur.kind==="video"){m.controls=true;m.playsInline=true;m.preload="metadata";}
    else m.alt="Shared photo";
    holder.insertBefore(m,holder.firstChild);
  }
  const url=base+(cur.src||"");
  if(m.getAttribute("src")!==url)m.setAttribute("src",url);
};


/* ===== v148: AI assistant modal for the Shorts viewer (uses the worker's AI route; the AI does not watch the video) ===== */
function svAskAI(question){
  const base=svWorkerBase();
  if(!base)return Promise.resolve({error:"AI දැනට ලබාගත නොහැකියි."});
  const lang=(typeof UL==="string"&&["si","en","ta"].includes(UL))?UL:"auto";
  const url=`${base}/?q=${encodeURIComponent(question)}&lang=${encodeURIComponent(lang)}&type=ai`;
  return fetch(url,{cache:"no-cache"})
    .then(r=>r.json().catch(()=>({})).then(d=>r.ok?d:{error:d.error||"AI පිළිතුර ලබාගත නොහැකි වුණා."}))
    .catch(()=>({error:"AI පිළිතුර ලබාගත නොහැකි වුණා (internet)."}));
}
function openShortsAI(){
  const presets=["මේ shorts වර්ගයේ content ගැන කෙටියෙන් කියන්න","මේ topic එක සරලව පැහැදිලි කරන්න","මේ topic එකට අදාළ තවත් දේවල් යෝජනා කරන්න"];
  const chips=presets.map((p,i)=>`<button type="button" class="btn" data-ai-preset="${i}" style="margin:3px;font-size:12px">${esc(p)}</button>`).join("");
  openM("🤖 AI සහායක",`<p class="mu" style="font-size:12px;line-height:1.5">AI මේ video එක <b>බලන්නේ නැහැ</b>. ඔබේ ප්‍රශ්නයට පමණක් පිළිතුරු දෙනවා. ප්‍රශ්නය ඔබම ලියන්න.</p>
    <div style="margin:6px 0">${chips}</div>
    <textarea id="aiQ" rows="3" maxlength="400" placeholder="ඔබේ ප්‍රශ්නය…" aria-label="AI question" style="width:100%;box-sizing:border-box"></textarea>
    <div class="row" style="margin-top:6px"><button type="button" class="btn pri" id="aiAsk">පිළිතුර ලබාගන්න</button></div>
    <div id="aiOut" role="status" style="margin-top:10px;font-size:14px;line-height:1.6;white-space:pre-wrap"></div>`,
  ()=>{
    const mbd=document.getElementById("mbd");if(!mbd)return;
    let aiReqSeq = 0;

mbd.onclick = async (e) => {
  const pr = e.target.closest("[data-ai-preset]");
  if (pr) {
    const qInput = document.getElementById("aiQ");
    if (qInput) qInput.value = presets[+pr.dataset.aiPreset] || "";
    return;
  }

  const askBtn = e.target.closest("#aiAsk");
  if (!askBtn) return;

  const qInput = document.getElementById("aiQ");
  const out = document.getElementById("aiOut");
  if (!qInput || !out) return;

  const q = (qInput.value || "").trim();
  if (!q) {
    out.textContent = "ප්‍රශ්නයක් ලියන්න.";
    return;
  }

  const reqId = ++aiReqSeq;
  askBtn.disabled = true;
  out.textContent = "සොයමින්…";

  try {
    const d = await svAskAI(q);
    if (reqId !== aiReqSeq) return;

    if (!d || typeof d !== "object") {
      out.textContent = "පිළිතුර ලබා ගැනීමට නොහැකි විය. නැවත උත්සාහ කරන්න.";
      return;
    }
    if (d.error) {
      out.textContent = String(d.error);
      return;
    }

    const ans = String(d.answer || "").trim() || "දැනට පිළිතුරක් නැහැ. පහත sources බලන්න.";
    const srcs = (Array.isArray(d.results) ? d.results : [])
      .filter((r) => r && /^https?:\/\//i.test(String(r.url || "")))
      .slice(0, 5)
      .map(
        (r) =>
          `<div style="margin-top:4px"><a href="${esc(String(r.url))}" target="_blank" rel="noopener noreferrer">${esc(String(r.title || r.url))}</a></div>`
      )
      .join("");

    out.innerHTML =
      esc(ans) +
      (srcs ? `<div class="mu" style="font-size:12px;margin-top:10px">මූලාශ්‍ර:</div>${srcs}` : "");
  } catch (_) {
    if (reqId !== aiReqSeq) return;
    out.textContent = "ජාල දෝෂයකි. නැවත උත්සාහ කරන්න.";
  } finally {
    if (reqId === aiReqSeq) askBtn.disabled = false;
  }
};
  });
}
document.addEventListener("click",e=>{
  if(!e.target.closest('[data-ig="ai"]'))return;
  e.preventDefault();e.stopImmediatePropagation();
  openShortsAI();
},true);
const _renderSV3=renderSV;
renderSV=function(msg){
  _renderSV3(msg);
  const rail=document.querySelector("#svBox .ig-rail");
  if(rail&&!rail.querySelector('[data-ig="ai"]')){
    const d=document.createElement("div");
    d.innerHTML='<button type="button" data-ig="ai" aria-label="Ask AI about this topic">🤖</button><small>AI</small>';
    rail.appendChild(d);
  }
};


/* ===== v149: AI summary panel on the search results page (uses the worker's AI route with web results + RESearch data) ===== */
document.head.insertAdjacentHTML("beforeend",'<style>#aiPanel{margin:10px 0 14px;border:1px solid var(--bd);border-radius:14px;padding:12px 14px;background:var(--card)}#aiPanel .ai-h{font-weight:700;margin-bottom:6px}#aiPanel .ai-turn{margin:8px 0;font-size:14px;line-height:1.6;white-space:pre-wrap}#aiPanel .ai-q{color:var(--mu);font-size:13px}#aiPanel .ai-src a{display:block;font-size:13px;margin-top:3px}</style>');
const AI_CHAT={query:"",turns:[]};
function aiPanelEl(){
  const res=document.getElementById("res");if(!res)return null;
  let p=document.getElementById("aiPanel");
  if(!p){
    p=document.createElement("div");p.id="aiPanel";
    p.innerHTML='<div class="ai-h">🤖 AI සාරාංශය</div><div class="mu" style="font-size:12px;margin-bottom:8px">ඔයාගේ search එකට අදාළ වෙබ් ප්‍රතිඵල සහ RESearch දත්ත පාවිච්චි කරලා AI පිළිතුරක් හදනවා.</div><div id="aiBody"></div><div id="aiFollow" style="display:none;margin-top:8px"><div class="row"><input id="aiFollowIn" placeholder="තවත් ප්‍රශ්නයක් ඇහන්න…" aria-label="Follow-up question" style="flex:1" maxlength="300"><button type="button" class="btn pri" id="aiFollowGo">ඇහන්න</button></div></div>';
    const rh=res.querySelector(".rh");
    if(rh)rh.after(p);else res.prepend(p);
  }
  return p;
}
function aiRender(){
  const body=document.getElementById("aiBody");if(!body)return;
  if(!AI_CHAT.turns.length){
    body.innerHTML=`<button type="button" class="btn pri" id="aiStart">🤖 AI සාරාංශය ලබාගන්න</button>`;
    document.getElementById("aiFollow").style.display="none";
    return;
  }
  body.innerHTML=AI_CHAT.turns.map(t=>`<div class="ai-q">ප්‍රශ්නය: ${esc(t.q)}</div><div class="ai-turn">${citeHtml(t.answer,t.sources)}</div>${t.sources&&t.sources.length?`<div class="ai-src"><div class="mu" style="font-size:12px;margin-top:4px">මූලාශ්‍ර:</div>${t.sources.map((x,i)=>`<a href="${esc(x.url)}" target="_blank" rel="noopener">[${i+1}] ${esc(x.title||x.url)}${x.host?` — ${esc(x.host)}`:""}</a>`).join("")}</div>`:""}${t.disclaimer?`<div class="mu" style="font-size:11px;margin-top:6px">${esc(t.disclaimer)}</div>`:""}`).join("");
  document.getElementById("aiFollow").style.display="block";
}
async function aiAsk(question,context){
  const base=svWorkerBase();
  const body=document.getElementById("aiBody");
  if(!base){if(body)body.innerHTML='<p class="mu">AI දැනට ලබාගත නොහැකියි.</p>';return;}
  const lang=(typeof UL==="string"&&["si","en","ta"].includes(UL))?UL:"auto";
  const q=context?`${context}\n\nFollow-up: ${question}`:question;
  if(body)body.insertAdjacentHTML("beforeend",'<div class="mu" id="aiBusy" role="status" style="font-size:13px">සොයමින්…</div>');
  try{
    const r=await fetch(`${base}/?q=${encodeURIComponent(q.slice(0,1200))}&lang=${encodeURIComponent(lang)}&type=ai`,{cache:"no-cache"});
    const d=await r.json().catch(()=>({}));
    document.getElementById("aiBusy")?.remove();
    if(!r.ok){AI_CHAT.turns.push({q:question,answer:d.error||"පිළිතුර ලබාගත නොහැකි වුණා.",sources:[]});}
    else{
      const sources=(d.sources||d.results||[]).filter(x=>/^https?:\/\//i.test(x.url||"")).slice(0,6).map(x=>({title:x.title,url:x.url,host:x.host||""}));
      AI_CHAT.turns.push({q:question,answer:(d.answer||"").trim()||"දැනට පිළිතුරක් නැහැ. පහත මූලාශ්‍ර බලන්න.",sources,disclaimer:d.disclaimer||""});
    }
  }catch(e){
    document.getElementById("aiBusy")?.remove();
    AI_CHAT.turns.push({q:question,answer:"පිළිතුර ලබාගත නොහැකි වුණා (internet).",sources:[]});
  }
  aiRender();
}
document.addEventListener("click",e=>{
  if(e.target.closest("#aiStart")){
    if(!AI_CHAT.query)return;
    aiAsk(AI_CHAT.query,"");
    return;
  }
  if(e.target.closest("#aiFollowGo")){
    const inp=document.getElementById("aiFollowIn");const q=((inp&&inp.value)||"").trim();
    if(!q)return;
    inp.value="";
    const last=AI_CHAT.turns[AI_CHAT.turns.length-1];
    const ctx=last?`Previous question: ${last.q}\nPrevious answer: ${last.answer.slice(0,600)}`:"";
    aiAsk(q,ctx);
  }
});
const _doSearch9=window.doSearch;
window.doSearch=function(q){
  const r=_doSearch9.apply(this,arguments);
  const query=String(q||"").trim();
  setTimeout(()=>{
    if(!query)return;
    AI_CHAT.query=query;AI_CHAT.turns=[];
    if(aiPanelEl())aiRender();
  },200);
  return r;
};


/* ===== v150: Hotel and restaurant web search in Travel (Brave + Sri Lanka index via the worker, Google-style results) ===== */
document.head.insertAdjacentHTML("beforeend",'<style>.hr-res{margin-top:10px}.hr-item{padding:8px 0;border-bottom:1px solid var(--bd)}.hr-item a.t{font-size:16px;text-decoration:none;color:var(--ac)}.hr-item .u{font-size:12px;color:var(--mu);word-break:break-all}.hr-item .s{font-size:13px;margin-top:3px;line-height:1.5}</style>');
const HR_CITIES=["Colombo","Galle","Kandy","Ella","Mirissa","Nuwara Eliya","Sigiriya","Hikkaduwa","Negombo","Trincomalee"];
function hrBox(){
  const kind=TT_TAB==="restaurants"?"restaurant":"hotel";
  const chips=HR_CITIES.map(c=>`<button type="button" class="pill pill-btn" data-hrc="${esc(c)}" style="margin:2px;font-size:12px">${esc(c)}</button>`).join("");
  return `<div id="hrBox" data-kind="${kind}" style="margin-bottom:10px">
    <div class="row" style="flex-wrap:wrap"><input id="hrQ" type="search" placeholder="${kind==="hotel"?"ප්‍රදේශය හෝ hotel නම (උදා: Galle)":"ප්‍රදේශය හෝ restaurant නම (උදා: Kandy)"}" aria-label="Search hotels or restaurants" style="flex:1;min-width:180px"><button type="button" class="btn pri" id="hrGo">🔎 සොයන්න</button></div>
    <div style="margin-top:6px">${chips}</div>
    <div id="hrOut" class="hr-res" role="status"></div>
  </div>`;
}
function hrRender(items){
  const out=document.getElementById("hrOut");if(!out)return;
  if(!items.length){out.innerHTML='<p class="mu" style="font-size:13px">ප්‍රතිඵල නැහැ. වෙනත් වචනයකින් උත්සාහ කරන්න.</p>';return;}
  out.innerHTML=items.map(r=>{
    let host=""; try{host=new URL(r.url).hostname;}catch(e){}
    return `<div class="hr-item"><a class="t" href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title||host)}</a><div class="u">${esc(host)}</div>${r.snippet?`<div class="s">${esc(r.snippet)}</div>`:""}</div>`;
  }).join("");
}
async function hrSearch(text){
  const kind=(document.getElementById("hrBox")||{}).dataset?.kind||"hotel";
  const base=svWorkerBase();
  const out=document.getElementById("hrOut");
  const q=String(text||"").trim();
  if(!q){if(out)out.innerHTML='<p class="mu" style="font-size:13px">ප්‍රදේශයක් හෝ නමක් ලියන්න.</p>';return;}
  if(!base){if(out)out.innerHTML='<p class="mu" style="font-size:13px">සෙවීම දැනට ලබාගත නොහැකියි.</p>';return;}
  const full=`${q} ${kind} Sri Lanka`;
  const lang=(typeof UL==="string"&&["si","en","ta"].includes(UL))?UL:"auto";
  if(out)out.innerHTML='<p class="mu" role="status" style="font-size:13px">සොයමින්…</p>';
  try{
    const r=await fetch(`${base}/?type=web&q=${encodeURIComponent(full)}&lang=${encodeURIComponent(lang)}`,{cache:"no-cache"});
    const d=await r.json().catch(()=>({}));
    if(!r.ok){if(out)out.innerHTML=`<p class="mu" style="font-size:13px">${esc(d.error||"සෙවීම අසාර්ථකයි.")}</p>`;return;}
    hrRender((d.results||[]).filter(x=>/^https?:\/\//i.test(x.url||"")));
  }catch(e){if(out)out.innerHTML='<p class="mu" style="font-size:13px">සෙවීම අසාර්ථකයි (internet).</p>';}
}
const _ttRender3=ttRender;
ttRender=function(){
  _ttRender3.apply(this,arguments);
  const mbd=document.getElementById("mbd");
  if(!mbd||!(TT_TAB==="hotels"||TT_TAB==="restaurants"))return;
  const tabs=mbd.firstElementChild;
  if(tabs&&!document.getElementById("hrBox"))tabs.insertAdjacentHTML("afterend",hrBox());
};
document.addEventListener("click",e=>{
  const go=e.target.closest("#hrGo");
  if(go){hrSearch(document.getElementById("hrQ").value);return;}
  const c=e.target.closest("[data-hrc]");
  if(c){const inp=document.getElementById("hrQ");if(inp)inp.value=c.dataset.hrc;hrSearch(c.dataset.hrc);return;}
});
document.addEventListener("keydown",e=>{
  if(e.key==="Enter"&&e.target&&e.target.id==="hrQ")hrSearch(e.target.value);
});


/* ===== v153: user data sync (login required) and uploads tied to the logged-in user ===== */
const MY_DATA_KEYS=["rs_travel","rs_trip","rs_shorts_local","rs_shorts_likes","rs_shorts_saved","rs_qlinks"];
let myPushTimer=null;
function myLoggedIn(){return !!(typeof me!=="undefined"&&me&&me.idToken);}
function myCollect(){
  const out={};
  MY_DATA_KEYS.forEach(k=>{
    const raw=localStorage.getItem(k);
    if(raw!==null){try{out[k]=JSON.parse(raw);}catch(e){}}
  });
  return out;
}
async function myPush(){
  const base=svWorkerBase();
  if(!base||!myLoggedIn())return;
  try{
    const r=await fetch(base+"/my/data",{method:"PUT",headers:{"Content-Type":"application/json",...authHdr()},body:JSON.stringify(myCollect())});
    if(r.status===401)window.MY_SYNC_NOTE="Login එක කල් ඉකුත් වෙලා. නැවත login වෙන්න.";
  }catch(e){}
}
function myScheduleSave(){
  if(!myLoggedIn())return;
  clearTimeout(myPushTimer);
  myPushTimer=setTimeout(myPush,2000);
}
async function myPull(){
  const base=svWorkerBase();
  if(!base||!myLoggedIn())return;
  try{
    const r=await fetch(base+"/my/data",{headers:{...authHdr()},cache:"no-cache"});
    if(!r.ok)return;
    const d=(await r.json()).data||{};
    let changed=false;
    MY_DATA_KEYS.forEach(k=>{
      // Server copy fills an empty device. A device that already has data keeps its own and sends it up.
      if(d[k]!==undefined&&localStorage.getItem(k)===null){localStorage.setItem(k,JSON.stringify(d[k]));changed=true;}
    });
    if(changed)window.SV_SHARED_LOADED=false;
    myPush();
  }catch(e){}
}
(function(){
  const _setItem=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){
    _setItem.call(this,k,v);
    if(this===localStorage&&MY_DATA_KEYS.includes(k))myScheduleSave();
  };
})();
// Pull the user's data right after login
(function(){
  let seen=false;
  setInterval(()=>{
    if(myLoggedIn()&&!seen){seen=true;myPull();}
    if(!myLoggedIn())seen=false;
  },1500);
})();
// Uploads: logged-in users upload to their own folder; others use the anonymous upload
const _svUploadFile0=svUploadFile;
svUploadFile=async function(f){
  if(!f)return;
  if(!SV_UP_TYPES.includes(f.type))return renderSV("මෙම file type එක අනුමත නැහැ (mp4, webm, jpg, png, webp).");
  if(f.size>SV_UP_MAX)return renderSV("File එක 50MB ට වැඩියි.");
  const base=svWorkerBase();if(!base)return renderSV("Upload දැනට ලබාගත නොහැකියි.");
  const path=myLoggedIn()?"/my/upload":"/shorts/upload";
  const _ph=window.rsPhoneSave?rsPhoneSave(f,""):null;/* RS_SHORTS_PHONE1 */
  renderSV("Upload වෙමින්… කරුණාකර රැඳී සිටින්න.");
  try{
    const r=await fetch(base+path,{method:"POST",headers:{"Content-Type":f.type,...(myLoggedIn()?authHdr():{})},body:f});
    const d=await r.json().catch(()=>({}));
    if(r.status===429)return renderSV("විනාඩියකට upload ගොඩක්. ටික වෙලාවකින් උත්සාහ කරන්න.");
    if(r.status===401){if(window.rsPhoneCloud)rsPhoneCloud(_ph,null,false);return renderSV("Upload කරන්න login වෙන්න.");}
    if(!r.ok){if(window.rsPhoneCloud)rsPhoneCloud(_ph,null,false);return renderSV(d.error||"Upload වුණේ නැහැ.");}
    if(window.rsPhoneCloud)rsPhoneCloud(_ph,d,true);
    window.SV_SHARED_LOADED=false;renderSV("Upload කළා ✓ දැන් හැමෝටම පෙනේ.");
  }catch(e){renderSV("Upload වුණේ නැහැ (internet).");}
};


/* ===== v154: AI chat (ChatGPT-style conversation; the worker's AI route does the answering) ===== */
document.head.insertAdjacentHTML("beforeend",'<style>#aiChat{display:flex;flex-direction:column;gap:8px;max-height:70vh}#aiChat .ac-log{overflow:auto;flex:1;min-height:200px;padding:4px}#aiChat .ac-m{padding:9px 12px;border-radius:12px;margin:6px 0;max-width:92%;font-size:14px;line-height:1.6;white-space:pre-wrap}#aiChat .ac-u{margin-left:auto;background:var(--ac);color:#fff}#aiChat .ac-a{background:var(--card);border:1px solid var(--bd)}#aiChat .ac-src{font-size:12px;margin-top:4px}#aiChat .ac-src a{display:block}</style>');
const AC_KEY="rs_ai_chat", AC_MAX=30, AC_CTX_TURNS=4;
function acLoad(){try{const v=JSON.parse(localStorage.getItem(AC_KEY)||"[]");return Array.isArray(v)?v:[];}catch(e){return[];}}
function acSave(list){try{localStorage.setItem(AC_KEY,JSON.stringify(list.slice(-AC_MAX)));}catch(e){}}
function acBuildContext(list){
  const recent=list.slice(-AC_CTX_TURNS*2);
  if(!recent.length)return "";
  return recent.map(m=>`${m.role==="user"?"User":"Assistant"}: ${String(m.text).slice(0,500)}`).join("\n");
}
function acRender(){
  const log=document.querySelector("#aiChat .ac-log");if(!log)return;
  const list=acLoad();
  log.innerHTML=list.length?list.map(m=>`<div class="ac-m ${m.role==="user"?"ac-u":"ac-a"}">${esc(m.text)}${m.sources&&m.sources.length?`<div class="ac-src">${m.sources.map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title||x.url)}</a>`).join("")}</div>`:""}</div>`).join(""):'<p class="mu" style="font-size:13px">ප්‍රශ්නයක් ලියලා ඇහන්න. උදා: "Galle ගමනට කළ යුතු දේවල් මොනවාද?"</p>';
  log.scrollTop=log.scrollHeight;
}
async function acSend(text){
  const q=String(text||"").trim().slice(0,400);
  if(!q)return;
  const base=svWorkerBase();
  const list=acLoad();
  const ctx=acBuildContext(list);
  list.push({role:"user",text:q});
  acSave(list);acRender();
  const status=document.querySelector("#aiChat .ac-status");
  if(status)status.textContent="ලියමින්…";
  let reply={text:"AI දැනට ලබාගත නොහැකියි.",sources:[]};
  if(base){
    const lang=(typeof UL==="string"&&["si","en","ta"].includes(UL))?UL:"auto";
    const full=ctx?`${ctx}\nUser: ${q}`:q;
    try{
      const r=await fetch(`${base}/?q=${encodeURIComponent(full.slice(0,1500))}&lang=${encodeURIComponent(lang)}&type=ai`,{cache:"no-cache"});
      const d=await r.json().catch(()=>({}));
      if(!r.ok)reply={text:d.error||"පිළිතුර ලබාගත නොහැකි වුණා.",sources:[]};
      else reply={text:(d.answer||"").trim()||"දැනට පිළිතුරක් නැහැ.",sources:(d.results||[]).filter(x=>/^https?:\/\//i.test(x.url||"")).slice(0,4).map(x=>({title:x.title,url:x.url}))};
    }catch(e){reply={text:"පිළිතුර ලබාගත නොහැකි වුණා (internet).",sources:[]};}
  }
  const after=acLoad();
  after.push({role:"assistant",text:reply.text,sources:reply.sources});
  acSave(after);
  if(status)status.textContent="";
  acRender();
}
function openAIChat(){
  openM("🤖 AI chat",`<div id="aiChat">
    <div class="ac-log" role="log" aria-live="polite"></div>
    <div class="ac-status mu" role="status" style="font-size:12px;min-height:16px"></div>
    <div class="row" style="flex-wrap:wrap"><input id="acIn" placeholder="ඔයාගේ ප්‍රශ්නය…" aria-label="Message" maxlength="400" style="flex:1;min-width:160px"><button type="button" class="btn pri" id="acSend">යවන්න</button><button type="button" class="btn" id="acClear">මකන්න</button></div>
    <div class="mu" style="font-size:11px">AI වැරදි වෙන්න පුළුවන්. වැදගත් තීරණ ගන්නවාට පෙර මූලාශ්‍ර බලන්න.</div>
  </div>`,()=>{
    acRender();
    const mbd=document.getElementById("mbd");
    mbd.onclick=e=>{
      if(e.target.closest("#acSend")){const i=document.getElementById("acIn");const t=i.value;i.value="";acSend(t);return;}
      if(e.target.closest("#acClear")){acSave([]);acRender();return;}
    };
    mbd.onkeydown=e=>{if(e.key==="Enter"&&e.target.id==="acIn"){const t=e.target.value;e.target.value="";acSend(t);}};
    setTimeout(()=>{const i=document.getElementById("acIn");if(i)i.focus();},50);
  });
}
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-qa]");if(!b)return;
  if(b.dataset.qa==="aichat"){openAIChat();e.stopImmediatePropagation();}
},true);


/* ===== v155: login diagnostics (open the site with ?debug=1) ===== */
(function(){
  if(!window.RS_DEBUG)return;
  const box=document.createElement("div");
  box.id="loginDebug";
  box.style.cssText="position:fixed;left:6px;bottom:70px;z-index:9999;max-width:330px;background:#111;color:#eee;font:12px/1.5 monospace;padding:8px 10px;border-radius:8px;opacity:.95";
  document.body.appendChild(box);
  async function probe(){
    const cid=(window.RS_CONFIG||{}).googleClientId||"";
    const base=svWorkerBase();
    let worker="not set";
    if(base){
      try{const r=await fetch(base+"/?type=web&q=test",{cache:"no-cache"});worker="HTTP "+r.status;}
      catch(e){worker="unreachable ("+e.name+")";}
    }
    const gis=!!(window.google&&window.google.accounts&&window.google.accounts.id);
    box.innerHTML=`<b>Login debug</b><br>
      origin: <b>${esc(location.origin)}</b><br>
      client id: ${cid?esc(cid.slice(0,14))+"…":"<b>NOT SET</b>"}<br>
      google script loaded: <b>${gis?"yes":"no"}</b><br>
      worker: ${esc(worker)}<br>
      logged in: <b>${myLoggedIn()?"yes":"no"}</b><br>
      <span style="color:#9cf">Authorized JavaScript origins must contain the origin above exactly (no path).</span>
      <button type="button" id="loginDebugX" style="margin-top:4px;font:12px monospace">close</button>`;
    document.getElementById("loginDebugX").onclick=()=>box.remove();
  }
  setTimeout(probe,1200);
})();


/* ===== v156: username and password login (replaces the Google button; Google code stays in place) ===== */
function authSetMsg(t){const m=document.getElementById("authMsg");if(m)m.textContent=t;}
function openAuthModal(mode){
  const isReg=mode==="register";
  openM(isReg?"👤 ගිණුම හදන්න":"👤 Login",`<p class="mu" style="font-size:12px">Username (3-20: a-z, 0-9, _) සහ password (අවම අක්ෂර 8). Google ඕන නැහැ.</p>
    <input id="authU" placeholder="Username" autocomplete="username" aria-label="Username" maxlength="20" style="width:100%;margin:6px 0">
    <input id="authP" type="password" placeholder="Password" autocomplete="${isReg?"new-password":"current-password"}" aria-label="Password" maxlength="200" style="width:100%;margin:6px 0">
    <div class="row" style="margin-top:6px"><button type="button" class="btn pri" id="authGo" data-mode="${isReg?"register":"login"}">${isReg?"ගිණුම හදන්න":"Login"}</button>
    <button type="button" class="btn" id="authSwitch">${isReg?"දැනටමත් ගිණුමක් තියෙනවාද? Login":"නව ගිණුමක්? ගිණුම හදන්න"}</button></div>
    <div id="authMsg" role="status" class="mu" style="font-size:13px;margin-top:8px;min-height:18px"></div>`,()=>{
      const mbd=document.getElementById("mbd");
      mbd.onclick=async e=>{
        if(e.target.closest("#authSwitch")){openAuthModal(isReg?"login":"register");return;}
        const go=e.target.closest("#authGo");if(!go)return;
        const base=svWorkerBase();
        if(!base){authSetMsg("Login දැනට ලබාගත නොහැකියි (worker සැකසුම නැහැ).");return;}
        const username=(document.getElementById("authU").value||"").trim().toLowerCase();
        const password=document.getElementById("authP").value||"";
        authSetMsg("සම්බන්ධ වෙමින්…");
        go.disabled=true;
        try{
          const r=await fetch(base+(go.dataset.mode==="register"?"/auth/register":"/auth/login"),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,password})});
          const d=await r.json().catch(()=>({}));
          if(!r.ok){
            authSetMsg(r.status===403?"Login blocked: "+location.origin+" is not in the Worker's ALLOWED_ORIGINS.":r.status===429?"Too many attempts. Wait a minute and try again.":r.status===503?"Login is not connected on the Worker yet (POSTS_KV).":(d.error||"Login වුණේ නැහැ."));
            return;
          }
          if(!d.token)throw new Error("Worker did not return a session token.");
          setLocalUser({id:d.uid,email:"",user_metadata:{full_name:d.username},idToken:d.token,exp:d.exp});
          refreshAccountUI();
          authSetMsg("Login වුණා ✓");
          setTimeout(()=>{if(typeof closeM==="function")closeM();},350);
        }catch(err){authSetMsg("සම්බන්ධ වුණේ නැහැ. Internet, Worker URL සහ CORS බලන්න.");}
        finally{go.disabled=false;}
      };
      setTimeout(()=>{const u=document.getElementById("authU");if(u)u.focus();},50);
    });
}
// login.js is loaded after this script, so the overrides must wait for the page to finish loading.
window.addEventListener("load",()=>{
  loginGoogle=function(){openAuthModal("login");};
  const _logoutAccount0=logout;
  logout=function(){
    const t=me&&me.idToken;
    const base=svWorkerBase();
    if(t&&String(t).startsWith("rs1.")&&base){fetch(base+"/auth/logout",{method:"POST",headers:{"x-id-token":t}}).catch(()=>{});}
    return _logoutAccount0();
  };
});
// On page load, a saved session is checked with the worker; an expired one is cleared
setTimeout(async()=>{
  const t=me&&me.idToken;
  const base=svWorkerBase();
  if(!t||!base)return;
  if(typeof sessionExpired==="function"&&sessionExpired(me)){setLocalUser(null);refreshAccountUI();return;}
  if(!String(t).startsWith("rs1."))return;
  try{
    const r=await fetch(base+"/auth/me",{headers:{"x-id-token":t}});
    if(r.status===401){setLocalUser(null);refreshAccountUI();}
  }catch(e){/* offline: keep the saved session until its expiry */}
},1500);


/* ===== v157: TikTok-style Shorts feed (full-screen vertical scroll-snap, right rail, comments) ===== */
(function(){
  if(!document.getElementById("ttStyle")){
    const st=document.createElement("style");st.id="ttStyle";
    st.textContent=`
#shortsPanel{background:#000!important;padding:0!important;overflow:hidden!important}
#shortsPanel>div:first-child:not(#shortsSlot){display:none!important}
#shortsPanel .shorts-wrap{display:none!important}
#shortsSlot{margin:0!important;height:100%}
#svBox{margin:0!important;height:100%}
.tt-feed{position:relative;height:100vh;height:100dvh;max-width:430px;margin:0 auto;background:#000;color:#fff;display:flex;flex-direction:column;overflow:hidden;font-family:inherit}
.tt-scroll{flex:1;overflow-y:auto;scroll-snap-type:y mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.tt-scroll::-webkit-scrollbar{display:none}
.tt-slide{position:relative;height:100%;scroll-snap-align:start;scroll-snap-stop:always;background:#000;overflow:hidden}
.tt-media{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:linear-gradient(160deg,#1a1d29,#000 70%);border:0}
/* rs-poster12: first-frame poster + loading spinner, no black Shorts frame */
.tt-poster{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.tt-load{position:absolute;top:50%;left:50%;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:3px solid rgba(255,255,255,.25);border-top-color:#fe2c55;z-index:3;pointer-events:none;opacity:0;animation:ttSpin .8s linear infinite,ttLoadIn .01s linear .35s forwards}
@keyframes ttSpin{to{transform:rotate(360deg)}}
@keyframes ttLoadIn{to{opacity:1}}
.tt-slide.rs-ready .tt-load{display:none}
.tt-media.contain{object-fit:contain}
.tt-top{position:absolute;top:0;left:0;right:0;z-index:6;display:flex;align-items:center;gap:14px;padding:calc(10px + env(safe-area-inset-top)) 14px 22px;background:linear-gradient(rgba(0,0,0,.55),transparent);pointer-events:none}
/* rs-tap48: Google 48dp tap targets; 16px inputs stop iPhone focus-zoom */
.tt-top button{pointer-events:auto;background:none;border:0;color:rgba(255,255,255,.75);font-size:16px;font-weight:600;cursor:pointer;min-width:48px;min-height:48px;padding:10px 8px;text-shadow:0 1px 3px rgba(0,0,0,.8)}
.tt-top button.on{color:#fff;border-bottom:3px solid #fff}
.tt-top .tt-sp{flex:1}
.tt-top .tt-ic{font-size:21px}
.tt-addbar{position:absolute;top:calc(56px + env(safe-area-inset-top));left:10px;right:10px;z-index:7;display:none;gap:6px;background:rgba(20,20,20,.92);border:1px solid rgba(255,255,255,.25);border-radius:14px;padding:8px}
.tt-addbar.open{display:flex;flex-wrap:wrap}
.tt-addbar input{flex:1;min-width:150px;background:#222;color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:10px;padding:9px 10px;font-size:16px}
.tt-addbar button{background:#fe2c55;color:#fff;border:0;border-radius:10px;padding:9px 12px;font-weight:700;cursor:pointer}
.tt-addbar button.alt{background:#333}
.tt-msg{position:absolute;top:calc(58px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:8;max-width:88%;background:rgba(0,0,0,.78);color:#fff;border-radius:999px;padding:8px 16px;font-size:13px;text-align:center;pointer-events:none}
.tt-addbar.open~.tt-msg{top:calc(126px + env(safe-area-inset-top))}
.tt-rail{position:absolute;right:max(8px,env(safe-area-inset-right));bottom:22px;z-index:5;display:flex;flex-direction:column;align-items:center;gap:10px}
.tt-rail .tt-act{display:flex;flex-direction:column;align-items:center;gap:2px}
.tt-rail button{background:none;border:0;color:#fff;font-size:32px;line-height:1;cursor:pointer;padding:0;width:48px;height:48px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 1px 3px rgba(0,0,0,.9))}
.tt-rail small{font-size:12px;font-weight:600;text-shadow:0 1px 3px #000}
.tt-ava{position:relative;width:48px;height:48px;border-radius:50%;border:2px solid #fff;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:800;color:#fff;background:linear-gradient(135deg,#25f4ee,#fe2c55);text-shadow:0 1px 2px rgba(0,0,0,.6)}
.tt-ava i{position:absolute;left:50%;bottom:-9px;transform:translateX(-50%);width:18px;height:18px;border-radius:50%;background:#fe2c55;color:#fff;font-size:14px;font-style:normal;display:flex;align-items:center;justify-content:center;line-height:1}
.tt-cap{position:absolute;left:max(12px,env(safe-area-inset-left));right:84px;bottom:20px;z-index:5;pointer-events:none;text-shadow:0 1px 4px rgba(0,0,0,.95)}
.tt-cap .tt-user{font-size:17px;font-weight:800;margin-bottom:6px}
.tt-cap .tt-user span{font-weight:500;font-size:13px;opacity:.85}
.tt-cap .tt-title{font-size:14px;line-height:1.45;margin-bottom:7px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.tt-cap .tt-music{font-size:13px;white-space:nowrap;overflow:hidden;max-width:min(62vw,300px);-webkit-mask-image:linear-gradient(90deg,#000 85%,transparent);mask-image:linear-gradient(90deg,#000 85%,transparent)}
.tt-cap .tt-music b{display:inline-block;padding-left:100%;animation:ttMarq 9s linear infinite;font-weight:500}
@keyframes ttMarq{to{transform:translateX(-100%)}}
.tt-prog{position:absolute;left:0;right:0;bottom:0;height:14px;z-index:6;cursor:pointer}
.tt-prog i{display:block;height:3px;margin-top:11px;background:#fe2c55;width:0}
.tt-flash{position:absolute;inset:0;z-index:4;display:flex;align-items:center;justify-content:center;font-size:84px;color:rgba(255,255,255,.92);pointer-events:none;opacity:0;text-shadow:0 2px 14px rgba(0,0,0,.7)}
.tt-flash.go{animation:ttFlash .55s ease}
@keyframes ttFlash{0%{opacity:0;transform:scale(.7)}30%{opacity:1}100%{opacity:0;transform:scale(1.15)}}
.tt-heart{position:absolute;inset:0;z-index:4;display:flex;align-items:center;justify-content:center;font-size:110px;pointer-events:none;opacity:0;filter:drop-shadow(0 4px 16px rgba(0,0,0,.6))}
.tt-heart.go{animation:ttHeart .8s ease}
@keyframes ttHeart{0%{opacity:0;transform:scale(.4) rotate(-10deg)}35%{opacity:1;transform:scale(1.15) rotate(4deg)}60%{transform:scale(1)}100%{opacity:0;transform:scale(1.05) translateY(-26px)}}
.tt-nav{flex:none;display:flex;background:#000;border-top:1px solid rgba(255,255,255,.14);padding-bottom:env(safe-area-inset-bottom);z-index:6}
.tt-nav button{flex:1;background:none;border:0;color:rgba(255,255,255,.75);font-size:11px;min-height:52px;padding:7px 0 8px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px}
.tt-nav button b{font-size:21px;line-height:1;font-weight:400}
.tt-nav button.on{color:#fff}
.tt-plus{position:relative;width:44px;height:30px}
.tt-plus:before,.tt-plus:after{content:"";position:absolute;top:0;width:34px;height:30px;border-radius:9px}
.tt-plus:before{left:0;background:#25f4ee}
.tt-plus:after{right:0;background:#fe2c55}
.tt-plus span{position:absolute;inset:0;margin:auto;width:34px;height:30px;background:#fff;color:#000;border-radius:9px;font-size:22px;font-weight:800;display:flex;align-items:center;justify-content:center;z-index:1}
.tt-empty{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:28px;scroll-snap-align:start}
.tt-empty .tt-big{font-size:72px}
.tt-empty p{margin:0;font-size:15px;line-height:1.6;color:rgba(255,255,255,.88)}
.tt-empty button{background:#fe2c55;color:#fff;border:0;border-radius:999px;padding:12px 26px;font-size:15px;font-weight:800;cursor:pointer}
.tt-empty button.alt{background:#262626}
.tt-sheet{position:absolute;left:0;right:0;bottom:0;z-index:9;background:#161616;color:#fff;border-radius:18px 18px 0 0;max-height:62%;display:none;flex-direction:column;padding-bottom:env(safe-area-inset-bottom)}
.tt-sheet.open{display:flex}
.tt-sheet h4{margin:0;padding:14px 16px 8px;font-size:14px;text-align:center}
.tt-sheet .tt-clist{overflow-y:auto;padding:4px 16px;min-height:70px}
.tt-sheet .tt-c{padding:8px 0;border-bottom:1px solid rgba(255,255,255,.08);font-size:14px;line-height:1.45}
.tt-sheet .tt-c b{color:#25f4ee}
.tt-sheet .tt-crow{display:flex;gap:8px;padding:10px 12px;border-top:1px solid rgba(255,255,255,.12)}
.tt-sheet input{flex:1;background:#262626;color:#fff;border:0;border-radius:999px;padding:11px 15px;font-size:16px}
.tt-sheet .tt-post{background:#fe2c55;color:#fff;border:0;border-radius:999px;padding:0 18px;font-weight:800;cursor:pointer}
.tt-sheet .tt-x{position:absolute;right:4px;top:2px;background:none;border:0;color:#fff;font-size:19px;cursor:pointer;width:48px;height:48px}
.tt-del{pointer-events:auto;background:rgba(0,0,0,.5);color:#fff;border:0;border-radius:999px;min-height:40px;padding:8px 14px;font-size:12px;cursor:pointer;margin-top:6px}
@media(min-width:700px){.tt-feed{border-left:1px solid #222;border-right:1px solid #222}}
`;
    document.head.appendChild(st);
  }
  window.TT_TAB=window.TT_TAB||"foryou";
  if(window.TT_MUTED==null)window.TT_MUTED=true;
  let ttObs=null,ttList=[],ttActive=0,ttTapTimer=null,ttAutoSeq=0;
  const ttComments=()=>{try{const v=JSON.parse(localStorage.getItem("rs_shorts_comments")||"{}");return v&&typeof v==="object"?v:{};}catch(e){return{};}};
  const ttSaveComments=o=>{try{localStorage.setItem("rs_shorts_comments",JSON.stringify(o));}catch(e){}};
  const ttLabel=it=>it.p==="yt"?"YouTube Shorts":it.p==="tt"?"TikTok":"RESearch";
  const ttUser=it=>{const u=String(it.username||it.ownerName||it.channel||it.user||it.owner||(it.p==="yt"?"youtube":it.p==="tt"?"tiktok":"research")).replace(/^@/,"");return /^u_[0-9a-f]{12,}$/i.test(u)?"research user":u;};/* RS_SHORTS_FIX1924 */
  const ttTitle=it=>String(it.title||it.caption||it.text||(it.p==="up"?(it.kind==="image"?"RESearch photo":"RESearch upload"):ttLabel(it)+" · RESearch Shorts"));
  function ttFeedList(){
    const all=svLoad();
    if(window.TT_TAB!=="following")return all;
    const saved=igSet("rs_shorts_saved"),liked=igSet("rs_shorts_likes");
    return all.filter(it=>saved.has(igKey(it))||liked.has(igKey(it)));
  }
  function ttEmbedSrc(it,active){
    if(it.p==="yt")return "https://www.youtube.com/embed/"+encodeURIComponent(it.id)+"?playsinline=1&rel=0"+(active?"&autoplay=1&mute=1":"");
    return "https://www.tiktok.com/embed/v2/"+encodeURIComponent(it.id);
  }
  function ttSlide(it,i,start){
    const k=igKey(it),liked=igSet("rs_shorts_likes").has(k),saved=igSet("rs_shorts_saved").has(k);
    const cc=(ttComments()[k]||[]).length;
    let media="";
    if(it.p==="up"){
      const src=svMediaUrl(it);
      /* Speed/mobile (web.dev lazy-load): only the active Short +-1 gets a real
         src. Far slides keep data-tt-src + preload="none" so the whole feed does
         not fetch metadata/first frames and compete with the playing video on
         mobile data. ttSetActive promotes neighbours as you scroll. */
      const ttNear=start==null?i<=1:Math.abs(i-start)<=1;
      media=it.kind==="image"
        ?`<img class="tt-media contain" data-tt-media src="${esc(src)}" alt="Shared photo" decoding="async" ${i===start?'fetchpriority="high"':'loading="lazy"'}>`
        :ttNear
          ?`<video class="tt-media" data-tt-media data-tt-src="${esc(src)}" src="${esc(src)}#t=0.1" loop playsinline preload="${i===start?"auto":"metadata"}" ${window.TT_MUTED?"muted":""}></video>`
          :`<video class="tt-media" data-tt-media data-tt-src="${esc(src)}" loop playsinline preload="none" ${window.TT_MUTED?"muted":""}></video>`;
    }else{
      media=(it.p==="yt"?`<img class="tt-poster" loading="lazy" decoding="async" alt="" src="https://i.ytimg.com/vi/${encodeURIComponent(it.id)}/hqdefault.jpg">`:"")+`<iframe class="tt-media" data-tt-frame title="${esc(ttLabel(it))} ${i+1}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy" decoding="async"></iframe>`;
    }
    return `<section class="tt-slide" data-tt-i="${i}" data-tt-key="${esc(k)}" aria-label="Short ${i+1}">
      ${media}<div class="tt-load" data-tt-load aria-hidden="true"></div>
      <div class="tt-flash" data-tt-flash>▶</div><div class="tt-heart" data-tt-heart>❤️</div>
      <div class="tt-cap"><div class="tt-user">@${esc(ttUser(it))} <span>· ${esc(ttLabel(it))}</span></div>
        <div class="tt-title">${esc(ttTitle(it))}</div>
        <div class="tt-music">♫ <b>original sound · ${esc(ttUser(it))} · RESearch Shorts&nbsp;&nbsp;&nbsp;</b></div>
        ${it.shared?"":`<button type="button" class="tt-del" data-tt="del">🗑 Remove</button>`}
      </div>
      <div class="tt-rail">
        <div class="tt-act"><div class="tt-ava">${esc(ttUser(it).slice(0,1).toUpperCase()||"R")}<i>+</i></div></div>
        <div class="tt-act"><button type="button" data-tt="like" aria-label="Like" aria-pressed="${liked}">${liked?"❤️":"🤍"}</button><small data-tt-likec>${liked?1:0}</small></div>
        <div class="tt-act"><button type="button" data-tt="comment" aria-label="Comments">💬</button><small data-tt-cc>${cc}</small></div>
        <div class="tt-act"><button type="button" data-tt="save" aria-label="Save" aria-pressed="${saved}">${saved?"🔖":"🏷️"}</button><small>${saved?"Saved":"Save"}</small></div>
        <div class="tt-act"><button type="button" data-tt="share" aria-label="Share">📤</button><small>Share</small></div>
        ${it.p==="up"&&it.kind!=="image"?`<div class="tt-act"><button type="button" data-tt="mute" aria-label="Mute or unmute">${window.TT_MUTED?"🔇":"🔊"}</button><small>${window.TT_MUTED?"Muted":"Sound"}</small></div>`:""}
        <div class="tt-act"><button type="button" data-ig="ai" aria-label="Ask AI about this topic">🤖</button><small>AI</small></div>
      </div>
      ${it.p==="up"&&it.kind!=="image"?`<div class="tt-prog" data-tt-prog><i></i></div>`:""}
    </section>`;
  }
  function ttSetActive(idx,scroll){
    const box=document.getElementById("svBox");if(!box||!ttList.length)return;
    if(scroll==="smooth")ttAutoSeq++;
    ttActive=Math.max(0,Math.min(idx,ttList.length-1));
    const cur=ttList[ttActive];
    window.SV_I=Math.max(0,svLoad().findIndex(x=>igKey(x)===igKey(cur)));
    window.TT_ACTIVE_KEY=igKey(cur);
    box.querySelectorAll(".tt-slide").forEach((sl,i)=>{
      sl.classList.toggle("rs-active",i===ttActive);/* RS_SHORTS_FIX1924 */
      const v=sl.querySelector("video[data-tt-media]"),f=sl.querySelector("iframe[data-tt-frame]");
      if(v){
        v.muted=!!window.TT_MUTED;
        const ttNear=Math.abs(i-ttActive)<=1;
        if(ttNear&&!v.getAttribute("src")&&v.dataset.ttSrc)v.setAttribute("src",v.dataset.ttSrc+"#t=0.1");
        if(!v.dataset.rsReadyBound){v.dataset.rsReadyBound="1";const rsR=()=>sl.classList.add("rs-ready");v.addEventListener("canplay",rsR);v.addEventListener("playing",rsR);if(v.readyState>=3)rsR();}
        v.preload=i===ttActive?"auto":ttNear?"metadata":"none";
        if(i===ttActive){const p=v.play();if(p&&p.catch)p.catch(()=>{});}
        else v.pause();
      }
      if(f){
        const it=ttList[i],near=Math.abs(i-ttActive)<=1;
        if(near&&(it.p==="yt"||i===ttActive)){
          const want=ttEmbedSrc(it,i===ttActive);
          if(f.getAttribute("src")!==want)f.setAttribute("src",want);
        }else if(f.getAttribute("src"))f.removeAttribute("src");
      }
    });
    if(scroll){
      const sl=box.querySelector(`.tt-slide[data-tt-i="${ttActive}"]`);
      if(sl)sl.scrollIntoView({behavior:scroll==="smooth"?"smooth":"auto",block:"start"});
    }
  }
  function ttTogglePlay(sl){
    const v=sl&&sl.querySelector("video[data-tt-media]");if(!v)return;
    if(!v.getAttribute("src")&&v.dataset.ttSrc)v.setAttribute("src",v.dataset.ttSrc+"#t=0.1");
    const fl=sl.querySelector("[data-tt-flash]");
    if(v.paused){const p=v.play();if(p&&p.catch)p.catch(()=>{});if(fl)fl.textContent="▶";}
    else{v.pause();if(fl)fl.textContent="⏸";}
    if(fl){fl.classList.remove("go");void fl.offsetWidth;fl.classList.add("go");}
  }
  function ttLike(sl,it,force){
    const k=igKey(it),set=igSet("rs_shorts_likes");
    const on=force?true:!set.has(k);
    if(on)set.add(k);else set.delete(k);
    igPut("rs_shorts_likes",set);
    const b=sl.querySelector('[data-tt="like"]'),c=sl.querySelector("[data-tt-likec]");
    if(b){b.textContent=on?"❤️":"🤍";b.setAttribute("aria-pressed",on);}
    if(c)c.textContent=on?1:0;
    return on;
  }
  async function ttShare(it){
    if(it.p!=="up"){igShare(it);return;}
    const url=svWorkerBase()+(it.src||"")||location.href;
    try{
      if(navigator.share){await navigator.share({title:"RESearch Shorts",url});return;}
      if(navigator.clipboard){await navigator.clipboard.writeText(url);renderSV("Link copy කළා ✓");return;}
    }catch(e){return;}
    renderSV(url);
  }
  function ttOpenComments(it){
    const box=document.getElementById("svBox");if(!box)return;
    const sheet=box.querySelector(".tt-sheet");if(!sheet)return;
    window.TT_COMMENT_KEY=igKey(it);
    const list=ttComments()[window.TT_COMMENT_KEY]||[];
    sheet.querySelector("h4").textContent=list.length+" comments";
    sheet.querySelector(".tt-clist").innerHTML=list.length
      ?list.map(c=>`<div class="tt-c"><b>@you</b> ${esc(c.t)}</div>`).join("")
      :`<div class="tt-c" style="color:#aaa">තවම comments නැහැ. පළමුවැන්න ලියන්න.</div>`;
    sheet.classList.add("open");
    const inp=sheet.querySelector("input");if(inp)inp.focus();
  }
  const _closeShortsPanelTT=closeShortsPanel;
  closeShortsPanel=function(){
    document.querySelectorAll("#svBox video[data-tt-media]").forEach(v=>v.pause());
    document.querySelectorAll("#svBox iframe[data-tt-frame]").forEach(f=>f.removeAttribute("src"));
    _closeShortsPanelTT();
  };
  renderSV=function(msg){
    const slot=document.getElementById("shortsSlot");if(!slot)return;
    let box=document.getElementById("svBox");
    if(!box){box=document.createElement("div");box.id="svBox";slot.insertBefore(box,slot.firstChild);}
    ttList=ttFeedList();
    let start=ttList.findIndex(x=>igKey(x)===window.TT_ACTIVE_KEY);
    if(start<0)start=Math.min(window.SV_I||0,Math.max(0,ttList.length-1));
    const following=window.TT_TAB==="following";
    const slides=ttList.length?ttList.map((it,i)=>ttSlide(it,i,start)).join("")
      :`<div class="tt-empty"><div class="tt-big">🎬</div>
          <p>${following?"Following එකේ තවම shorts නැහැ.<br>Video එකක් ❤️ like හෝ 🔖 save කළාම මෙතන පෙනේ.":"තවම shorts නැහැ.<br>ඔයාගේ පළමු video එක upload කරන්න, නැත්නම් YouTube Shorts / TikTok link එකක් එකතු කරන්න."}</p>
          <button type="button" data-tt="upload">📤 Upload video</button>
          <button type="button" class="alt" data-tt="addlink">🔗 Add link</button>
        </div>`;
    box.innerHTML=`<div class="tt-feed">
      <div class="tt-top">
        <button type="button" data-tt="tab-following" class="${following?"on":""}">Following</button>
        <button type="button" data-tt="tab-foryou" class="${following?"":"on"}">For You</button>
        <span class="tt-sp"></span>
        <button type="button" class="tt-ic" data-tt="search" aria-label="Add a shorts link">🔍</button>
        <button type="button" class="tt-ic" data-tt="close" aria-label="Close shorts">✕</button>
      </div>
      <div class="tt-addbar ${window.TT_ADD_OPEN?"open":""}">
        <input id="svIn" type="url" placeholder="YouTube Shorts හෝ TikTok link" aria-label="Shorts link">
        <button type="button" id="svAdd">+ Add</button>
        <button type="button" class="alt" id="svShare">🌍 Share</button>
        <button type="button" class="alt" id="svUpload">📤 Upload</button>
      </div>
      ${msg?`<div class="tt-msg" role="status">${esc(msg)}</div>`:""}
      <div class="tt-scroll" tabindex="0" aria-label="Shorts feed">${slides}</div>
      <nav class="tt-nav" aria-label="Shorts navigation">
        <button type="button" data-tt="nav-home" class="${following?"":"on"}"><b>🏠</b>Home</button>
        <button type="button" data-tt="nav-discover"><b>🧭</b>Discover</button>
        <button type="button" data-tt="upload" aria-label="Upload a video or photo"><span class="tt-plus"><span>+</span></span>Upload</button>
        <button type="button" data-tt="nav-inbox"><b>💬</b>Inbox</button>
        <button type="button" data-tt="nav-profile"><b>👤</b>Profile</button>
      </nav>
      <div class="tt-sheet" aria-label="Comments">
        <button type="button" class="tt-x" data-tt="comments-close" aria-label="Close comments">✕</button>
        <h4>0 comments</h4><div class="tt-clist"></div>
        <div class="tt-crow"><input type="text" maxlength="300" placeholder="Add comment…" aria-label="Add comment"><button type="button" class="tt-post" data-tt="comment-post">Post</button></div>
      </div>
    </div>`;
    const scroller=box.querySelector(".tt-scroll");
    box.querySelectorAll("video[data-tt-media]").forEach(v=>{
      v.addEventListener("timeupdate",()=>{
        const bar=v.closest(".tt-slide").querySelector(".tt-prog i");
        if(bar&&v.duration)bar.style.width=(v.currentTime/v.duration*100)+"%";
      });
    });
    if(ttObs)ttObs.disconnect();
    if("IntersectionObserver" in window&&ttList.length){
      ttObs=new IntersectionObserver(es=>{
        es.forEach(en=>{if(en.isIntersecting&&en.intersectionRatio>=0.6)ttSetActive(+en.target.dataset.ttI);});
      },{root:scroller,threshold:[0.6]});
      box.querySelectorAll(".tt-slide").forEach(sl=>ttObs.observe(sl));
    }
    if(ttList.length){const seq=++ttAutoSeq;requestAnimationFrame(()=>{if(seq===ttAutoSeq)ttSetActive(start,"auto");});}
    svLoadShared();
  };
  document.addEventListener("click",e=>{
    const box=document.getElementById("svBox");
    if(!box||!box.contains(e.target))return;
    const panel=document.getElementById("shortsPanel");
    if(!panel||panel.style.display==="none")return;
    const prog=e.target.closest("[data-tt-prog]");
    if(prog){
      const sl=prog.closest(".tt-slide"),v=sl.querySelector("video[data-tt-media]");
      if(v&&v.duration){const r=prog.getBoundingClientRect();v.currentTime=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*v.duration;}
      return;
    }
    const b=e.target.closest("[data-tt],#svAdd,#svShare,#svUpload");
    const sl=e.target.closest(".tt-slide");
    if(!b){
      if(sl&&sl.querySelector("video[data-tt-media]")&&!e.target.closest(".tt-rail,.tt-cap")){
        const it=ttList[+sl.dataset.ttI];
        if(ttTapTimer){
          clearTimeout(ttTapTimer);ttTapTimer=null;
          ttLike(sl,it,true);
          const h=sl.querySelector("[data-tt-heart]");
          if(h){h.classList.remove("go");void h.offsetWidth;h.classList.add("go");}
        }else{
          ttTapTimer=setTimeout(()=>{ttTapTimer=null;ttTogglePlay(sl);},270);
        }
      }
      return;
    }
    const act=b.dataset.tt||b.id;
    const it=sl?ttList[+sl.dataset.ttI]:ttList[ttActive];
    if(act==="close"){closeShortsPanel();return;}
    if(act==="tab-foryou"||act==="nav-home"){window.TT_TAB="foryou";window.TT_ACTIVE_KEY=null;renderSV();return;}
    if(act==="tab-following"){window.TT_TAB="following";window.TT_ACTIVE_KEY=null;renderSV();return;}
    if(act==="search"||act==="nav-discover"||act==="addlink"){
      window.TT_ADD_OPEN=!window.TT_ADD_OPEN||act==="addlink";
      const bar=box.querySelector(".tt-addbar");if(bar)bar.classList.toggle("open",!!window.TT_ADD_OPEN);
      const inp=document.getElementById("svIn");if(inp&&window.TT_ADD_OPEN)inp.focus();
      return;
    }
    if(act==="upload"||act==="svUpload"){svPickFile();return;}
    if(act==="svShare"){svShare();return;}
    if(act==="svAdd"){
      const inp=document.getElementById("svIn"),nit=svParse(inp&&inp.value);
      if(!nit){renderSV("link එක වලංගු නැහැ. YouTube Shorts හෝ tiktok.com/@user/video/... link එකක් දෙන්න.");return;}
      const rest=svLoad().filter(x=>!(x.p===nit.p&&x.id===nit.id));
      svSave([nit,...rest]);window.TT_TAB="foryou";window.TT_ACTIVE_KEY=igKey(nit);window.SV_I=0;
      renderSV("එකතු කළා ✓");return;
    }
    if(act==="nav-inbox"){if(it)ttOpenComments(it);else renderSV("Comments බලන්න video එකක් ඕන.");return;}
    if(act==="nav-profile"){
      if(typeof myLoggedIn==="function"&&myLoggedIn())renderSV("Login වෙලා ඉන්නේ ✓");
      else if(typeof openAuthModal==="function")openAuthModal("login");
      return;
    }
    if(act==="comments-close"){const sh=box.querySelector(".tt-sheet");if(sh)sh.classList.remove("open");return;}
    if(act==="comment-post"){
      const inp=box.querySelector(".tt-sheet input"),txt=(inp&&inp.value||"").trim();
      if(!txt||!window.TT_COMMENT_KEY)return;
      const all=ttComments();all[window.TT_COMMENT_KEY]=[...(all[window.TT_COMMENT_KEY]||[]),{t:txt.slice(0,300),at:Date.now()}].slice(-200);
      ttSaveComments(all);if(inp)inp.value="";
      const cur=ttList.find(x=>igKey(x)===window.TT_COMMENT_KEY);
      if(cur)ttOpenComments(cur);
      box.querySelectorAll(".tt-slide").forEach(s2=>{
        if(s2.dataset.ttKey===window.TT_COMMENT_KEY){const c=s2.querySelector("[data-tt-cc]");if(c)c.textContent=(all[window.TT_COMMENT_KEY]||[]).length;}
      });
      return;
    }
    if(!it||!sl)return;
    if(act==="like"){ttLike(sl,it);return;}
    if(act==="comment"){ttOpenComments(it);return;}
    if(act==="save"){
      const k=igKey(it),set=igSet("rs_shorts_saved"),on=!set.has(k);
      if(on)set.add(k);else set.delete(k);
      igPut("rs_shorts_saved",set);
      b.textContent=on?"🔖":"🏷️";b.setAttribute("aria-pressed",on);
      const lab=b.parentElement.querySelector("small");if(lab)lab.textContent=on?"Saved":"Save";
      return;
    }
    if(act==="share"){ttShare(it);return;}
    if(act==="mute"){
      window.TT_MUTED=!window.TT_MUTED;
      box.querySelectorAll("video[data-tt-media]").forEach(v=>{v.muted=!!window.TT_MUTED;});
      box.querySelectorAll('[data-tt="mute"]').forEach(m=>{
        m.textContent=window.TT_MUTED?"🔇":"🔊";
        const lab=m.parentElement.querySelector("small");if(lab)lab.textContent=window.TT_MUTED?"Muted":"Sound";
      });
      return;
    }
    if(act==="del"){
      svSave(svLoad().filter(x=>igKey(x)!==igKey(it)));
      window.TT_ACTIVE_KEY=null;renderSV("ඉවත් කළා.");return;
    }
  });
  document.addEventListener("keydown",e=>{
    const panel=document.getElementById("shortsPanel");
    if(!panel||panel.style.display==="none")return;
    if(e.key==="Escape"){
      const sh=document.querySelector("#svBox .tt-sheet.open");
      if(sh){sh.classList.remove("open");return;}
      closeShortsPanel();return;
    }
    if(/INPUT|TEXTAREA/.test(document.activeElement&&document.activeElement.tagName||""))return;
    if(e.key==="ArrowDown"||e.key==="j"){e.preventDefault();ttSetActive(ttActive+1,"smooth");}
    else if(e.key==="ArrowUp"||e.key==="k"){e.preventDefault();ttSetActive(ttActive-1,"smooth");}
    else if(e.key===" "){
      e.preventDefault();
      const sl=document.querySelector(`#svBox .tt-slide[data-tt-i="${ttActive}"]`);
      if(sl)ttTogglePlay(sl);
    }
    else if(e.key==="m"){
      window.TT_MUTED=!window.TT_MUTED;
      document.querySelectorAll("#svBox video[data-tt-media]").forEach(v=>{v.muted=!!window.TT_MUTED;});
      renderSV();
    }
  });
})();


/* ===== v158: TikTok left sidebar inside Shorts (Search, For You, Explore, Following, Short dramas, LIVE, Upload, Profile, More) ===== */
(function(){
  if(!document.getElementById("ttSideStyle")){
    const st=document.createElement("style");st.id="ttSideStyle";
    st.textContent=`
#svBox{display:flex}
.tt-feed{flex:1;min-width:0}
.tt-side{flex:none;width:220px;background:#000;color:#fff;display:flex;flex-direction:column;gap:4px;padding:18px 12px;overflow-y:auto;z-index:20;font-family:inherit}
.tt-side-search{display:flex;align-items:center;gap:8px;background:#1f1f1f;border-radius:999px;padding:10px 14px;margin-bottom:16px}
.tt-side-search svg{flex:none;opacity:.75}
.tt-side-search input{flex:1;min-width:0;background:none;border:0;outline:0;color:#fff;font-size:16px}
.tt-side-search input::placeholder{color:rgba(255,255,255,.55)}
.tt-side-item{display:flex;align-items:center;gap:14px;width:100%;background:none;border:0;color:#fff;font-size:17px;font-weight:600;text-align:left;padding:11px 14px;border-radius:10px;cursor:pointer;position:relative}
.tt-side-item:hover{background:#1a1a1a}
.tt-side-item.on{background:#232323}
.tt-side-item svg{flex:none}
.tt-side-item.red{color:#fe2c55}
.tt-side-dot{position:absolute;left:34px;bottom:12px;width:8px;height:8px;border-radius:50%;background:#fe2c55}
.tt-side-sub{display:none;flex-direction:column;gap:2px;margin:2px 0 6px 22px}
.tt-side-sub.open{display:flex}
.tt-side-sub button{background:none;border:0;color:rgba(255,255,255,.85);font-size:15px;text-align:left;padding:9px 12px;border-radius:8px;cursor:pointer}
.tt-side-sub button:hover{background:#1a1a1a;color:#fff}
.tt-burger{display:none!important}
.tt-backdrop{display:none}
.tt-side-empty{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;padding:28px;color:#fff;scroll-snap-align:start}
.tt-side-empty .tt-big{font-size:64px}
.tt-side-empty p{margin:0;font-size:15px;line-height:1.6;color:rgba(255,255,255,.88)}
@media(max-width:899px){
  .tt-side{position:fixed;left:0;top:0;bottom:0;width:min(280px,82vw);transform:translateX(-105%);transition:transform .25s ease;box-shadow:0 0 40px rgba(0,0,0,.6);padding-top:calc(18px + env(safe-area-inset-top))}
  .tt-side.open{transform:translateX(0)}
  .tt-backdrop{display:block;position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:19;opacity:0;pointer-events:none;transition:opacity .25s ease}
  .tt-backdrop.open{opacity:1;pointer-events:auto}
  .tt-burger{display:block!important}
}
`;
    document.head.appendChild(st);
  }
  window.TT_SIDE=window.TT_SIDE||{mode:"foryou",q:"",seed:0,drawer:false,more:false};
  const S=window.TT_SIDE;
  const ic=p=>`<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const ICONS={
    search:ic('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
    foryou:ic('<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    explore:ic('<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88" fill="currentColor" stroke="none"/>'),
    following:ic('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'),
    dramas:ic('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 4v16M17 4v16M2 9h5M2 15h5M17 9h5M17 15h5"/>'),
    live:ic('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none"/>'),
    upload:ic('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>'),
    profile:ic('<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/>'),
    more:ic('<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>')
  };
  const ITEMS=[
    ["foryou","For You",""],["explore","Explore","red"],["following","Following",""],
    ["dramas","Short dramas",""],["live","LIVE",""],["upload","Upload",""],
    ["profile","Profile",""],["more","More",""]
  ];
  function ttSideProfileName(){
    try{
      if(typeof myLoggedIn==="function"&&myLoggedIn()&&typeof me!=="undefined"&&me){
        return (me.user_metadata&&me.user_metadata.full_name)||me.username||"Profile";
      }
    }catch(e){}
    return "Profile";
  }
  function ttSideApply(scrollFirst){
    const box=document.getElementById("svBox");if(!box)return;
    const scroller=box.querySelector(".tt-scroll");if(!scroller)return;
    let slides=[...box.querySelectorAll(".tt-slide")];
    const curOrder=[...scroller.querySelectorAll(".tt-slide")];
    if(S.mode==="explore"&&slides.length>1){
      const hash=k=>{let h=S.seed;for(let i=0;i<k.length;i++)h=(h*31+k.charCodeAt(i))>>>0;return h;};
      slides.sort((a,b)=>hash(a.dataset.ttKey)-hash(b.dataset.ttKey));
    }else{
      slides.sort((a,b)=>(+a.dataset.ttI)-(+b.dataset.ttI));
    }
    // Only touch DOM order when it actually changes: re-appending a slide
    // moves its <video> node, which pauses/reloads playback in browsers.
    if(slides.some((sl,i)=>curOrder[i]!==sl))slides.forEach(sl=>scroller.appendChild(sl));
    const q=S.q.trim().toLowerCase();
    let visible=0,first=null;
    slides.forEach(sl=>{
      let show=true;
      if(S.mode==="live")show=false;
      else if(S.mode==="dramas")show=!!sl.querySelector("video[data-tt-media]");
      if(show&&q)show=(sl.textContent||"").toLowerCase().includes(q);
      sl.style.display=show?"":"none";
      if(!show){const v=sl.querySelector("video[data-tt-media]");if(v)v.pause();}
      if(show){visible++;if(!first)first=sl;}
    });
    let empty=scroller.querySelector(".tt-side-empty");
    if(!visible&&(slides.length||S.mode==="live")){
      if(!empty){empty=document.createElement("div");empty.className="tt-side-empty";scroller.appendChild(empty);}
      const msg=S.mode==="live"
        ?["📺","LIVE දැනට නැහැ.<br>Live යන අය ආවම මෙතන පෙනේ."]
        :S.mode==="dramas"
        ?["🎞️","Short dramas තවම නැහැ.<br>Upload කරපු videos මෙතන පෙනේ. + ඔබලා video එකක් upload කරන්න."]
        :q
        ?["🔍","“"+esc(S.q)+"” ට ගැලපෙන shorts නැහැ."]
        :["🎬","මෙතන තවම shorts නැහැ."];
      empty.innerHTML=`<div class="tt-big">${msg[0]}</div><p>${msg[1]}</p>`;
      empty.style.display="";
    }else if(empty)empty.style.display="none";
    if(scrollFirst&&first)scroller.scrollTop=first.offsetTop;
    else if(scrollFirst&&empty)scroller.scrollTop=empty.offsetTop;
  }
  function ttSideSetMode(mode){
    S.mode=mode;S.drawer=false;
    if(mode==="explore")S.seed=(Date.now()%100000)+1;
    if(mode==="following")window.TT_TAB="following";
    else if(window.TT_TAB==="following")window.TT_TAB="foryou";
    window.TT_ACTIVE_KEY=null;
    renderSV(mode==="explore"?"Explore 🧭":undefined);
    ttSideApply(true);
  }
  function ttSideInject(){
    const box=document.getElementById("svBox");if(!box)return;
    const feed=box.querySelector(".tt-feed");if(!feed)return;
    const top=feed.querySelector(".tt-top");
    if(top&&!top.querySelector(".tt-burger")){
      const burger=document.createElement("button");
      burger.type="button";burger.className="tt-ic tt-burger";burger.dataset.side="burger";
      burger.setAttribute("aria-label","Open shorts menu");burger.textContent="☰";
      top.insertBefore(burger,top.firstChild);
    }
    if(!box.querySelector(".tt-side")){
      const side=document.createElement("aside");
      side.className="tt-side"+(S.drawer?" open":"");
      side.setAttribute("aria-label","Shorts menu");
      side.innerHTML=`
        <label class="tt-side-search">${ICONS.search}<input id="ttSideSearch" type="search" placeholder="Search" aria-label="Search shorts" value="${esc(S.q)}"></label>
        ${ITEMS.map(([key,label,cls])=>{
          const text=key==="profile"?ttSideProfileName():label;
          const on=(S.mode===key)||(key==="foryou"&&S.mode==="foryou");
          return `<button type="button" class="tt-side-item ${cls} ${on?"on":""}" data-side="${key}" aria-current="${on}">${ICONS[key]}<span>${esc(text)}</span>${key==="more"?'<i class="tt-side-dot"></i>':""}</button>`;
        }).join("")}
        <div class="tt-side-sub ${S.more?"open":""}">
          <button type="button" data-side="addlink">🔗 Add link</button>
          <button type="button" data-side="aichat">🤖 AI chat</button>
          <button type="button" data-side="closeshorts">✕ Close Shorts</button>
        </div>`;
      box.insertBefore(side,feed);
      const backdrop=document.createElement("div");
      backdrop.className="tt-backdrop"+(S.drawer?" open":"");
      backdrop.dataset.side="backdrop";
      box.insertBefore(backdrop,feed);
      const search=side.querySelector("#ttSideSearch");
      let deb=null;
      search.addEventListener("input",()=>{
        clearTimeout(deb);
        deb=setTimeout(()=>{S.q=search.value;ttSideApply(true);},250);
      });
      search.addEventListener("keydown",e=>{
        if(e.key!=="Enter")return;
        const val=search.value.trim();
        if(typeof svParse==="function"&&svParse(val)){
          S.q="";S.drawer=false;
          const inp=document.getElementById("svIn"),add=document.getElementById("svAdd");
          if(inp&&add){inp.value=val;add.click();}
        }else{S.q=val;ttSideApply(true);}
      });
    }
    ttSideApply(false);
  }
  const _renderSVSide=renderSV;
  renderSV=function(msg){_renderSVSide(msg);ttSideInject();};
  document.addEventListener("click",e=>{
    const box=document.getElementById("svBox");
    if(!box||!box.contains(e.target))return;
    const panel=document.getElementById("shortsPanel");
    if(!panel||panel.style.display==="none")return;
    const b=e.target.closest("[data-side]");if(!b)return;
    const act=b.dataset.side;
    if(act==="burger"||act==="backdrop"){
      S.drawer=act==="burger"?!S.drawer:false;
      const side=box.querySelector(".tt-side"),bd=box.querySelector(".tt-backdrop");
      if(side)side.classList.toggle("open",S.drawer);
      if(bd)bd.classList.toggle("open",S.drawer);
      return;
    }
    if(["foryou","explore","following","dramas","live"].includes(act)){ttSideSetMode(act);return;}
    if(act==="upload"){S.drawer=false;renderSV();svPickFile();return;}
    if(act==="profile"){
      S.drawer=false;
      if(typeof myLoggedIn==="function"&&myLoggedIn())renderSV("👤 "+ttSideProfileName()+" · Login වෙලා ඉන්නේ ✓");
      else if(typeof openAuthModal==="function")openAuthModal("login");
      return;
    }
    if(act==="more"){
      S.more=!S.more;
      const sub=box.querySelector(".tt-side-sub");
      if(sub)sub.classList.toggle("open",S.more);
      return;
    }
    if(act==="addlink"){S.drawer=false;window.TT_ADD_OPEN=true;renderSV();const inp=document.getElementById("svIn");if(inp)inp.focus();return;}
    if(act==="aichat"){S.drawer=false;if(typeof openAIChat==="function")openAIChat();return;}
    if(act==="closeshorts"){S.drawer=false;closeShortsPanel();return;}
  });
  document.addEventListener("keydown",e=>{
    if(e.key!=="Escape"||!S.drawer)return;
    const panel=document.getElementById("shortsPanel");
    if(!panel||panel.style.display==="none")return;
    e.stopPropagation();
    S.drawer=false;
    const side=document.querySelector("#svBox .tt-side"),bd=document.querySelector("#svBox .tt-backdrop");
    if(side)side.classList.remove("open");
    if(bd)bd.classList.remove("open");
  },true);
})();


/* ===== v159: Shorts is only the TikTok interface (legacy UI removed, SW auto-update) ===== */
(function(){
  if(!document.getElementById("ttCleanStyle")){
    const st=document.createElement("style");st.id="ttCleanStyle";
    st.textContent=`
.shorts-wrap{display:none!important}
#shortsPanel>*:not(#shortsSlot){display:none!important}
#shortsPanel .tt-addbar{top:0;left:0;right:0;border:0;border-radius:0;background:#000;padding:calc(10px + env(safe-area-inset-top)) 12px 12px;align-items:center}
#shortsPanel .tt-addbar input{background:#262626;border:0;border-radius:8px;padding:11px 14px}
#shortsPanel .tt-addbar .tt-cancel{background:none;color:#fff;font-weight:600;padding:9px 6px}
.tt-clean-empty{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;padding:28px;color:#fff;scroll-snap-align:start}
.tt-clean-empty .tt-big{font-size:72px}
.tt-clean-empty p{margin:0;font-size:17px;font-weight:700}
.tt-clean-empty button{background:#fe2c55;color:#fff;border:0;border-radius:4px;padding:13px 34px;font-size:16px;font-weight:800;cursor:pointer}
`;
    document.head.appendChild(st);
  }
  // Legacy home Shorts section (search form / TikTok link / cards) is gone for good.
  document.querySelectorAll(".shorts-wrap").forEach(el=>el.remove());

  function ttCleanEmptyHTML(){
    return `<div class="tt-big">🎬</div><p>No videos yet</p><button type="button" data-tt="upload">Upload</button>`;
  }
  let cleaning=false;
  function ttClean(){
    if(cleaning)return;cleaning=true;
    try{
      document.querySelectorAll(".shorts-wrap").forEach(el=>el.remove());
      const panel=document.getElementById("shortsPanel");
      if(panel){
        [...panel.children].forEach(ch=>{if(ch.id!=="shortsSlot")ch.remove();});
      }
      const box=document.getElementById("svBox");
      if(!box)return;
      // The old add/share/upload bar is removed entirely (TikTok has no such row).
      box.querySelectorAll(".tt-addbar,#svIn,#svAdd,#svShare,#svUpload").forEach(el=>el.remove());
      box.querySelectorAll(".tt-empty").forEach(el=>{
        if(!el.classList.contains("tt-clean-empty")){
          el.classList.add("tt-clean-empty");
          el.innerHTML=ttCleanEmptyHTML();
        }
      });
      box.querySelectorAll(".tt-side-empty").forEach(el=>{
        if(el.style.display!=="none"&&!el.querySelector("[data-tt='upload']")){
          el.classList.add("tt-clean-empty");
          el.innerHTML=ttCleanEmptyHTML();
        }
      });
      const clist=box.querySelector(".tt-sheet .tt-clist");
      if(clist&&clist.textContent.includes("තවම comments")){
        clist.innerHTML=`<div class="tt-c" style="color:#aaa">No comments yet</div>`;
      }
    }finally{cleaning=false;}
  }
  const _renderSVClean=renderSV;
  renderSV=function(msg){_renderSVClean(msg);ttClean();};

  // Panel contains only the TikTok feed: never move the legacy section in.
  openShortsPanel=function(){
    let panel=document.getElementById("shortsPanel");
    if(!panel){
      panel=document.createElement("div");
      panel.id="shortsPanel";
      panel.setAttribute("role","dialog");
      panel.setAttribute("aria-label","Shorts");
      panel.style.cssText="position:fixed;inset:0;z-index:9000;background:#000;overflow:hidden";
      panel.innerHTML='<div id="shortsSlot"></div>';
      document.body.appendChild(panel);
    }
    panel.style.display="block";
    renderSV();
    ttClean();
  };
  closeShortsPanel=function(){
    document.querySelectorAll("#svBox video[data-tt-media]").forEach(v=>v.pause());
    document.querySelectorAll("#svBox iframe[data-tt-frame]").forEach(f=>f.removeAttribute("src"));
    const panel=document.getElementById("shortsPanel");
    if(panel)panel.style.display="none";
  };

  function ttAddLink(raw){
    const url=String(raw||"").trim();
    const nit=typeof svParse==="function"?svParse(url):null;
    if(!nit)return false;
    const rest=svLoad().filter(x=>!(x.p===nit.p&&x.id===nit.id));
    svSave([nit,...rest]);
    window.TT_TAB="foryou";
    if(window.TT_SIDE){window.TT_SIDE.mode="foryou";window.TT_SIDE.q="";window.TT_SIDE.drawer=false;}
    window.TT_ACTIVE_KEY=igKey(nit);window.SV_I=0;window.TT_ADD_OPEN=false;
    // Share with everyone automatically (auto-approved on the worker).
    const base=typeof svWorkerBase==="function"?svWorkerBase():"";
    if(base)fetch(base+"/shorts/submit",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url})}).catch(()=>{});
    renderSV("එකතු කළා ✓ දැන් හැමෝටම පෙනේ.");
    return true;
  }
  window.ttAddLinkClean=ttAddLink;
  // Sidebar search: pasting a link + Enter adds & shares it (no Add/Share buttons).
  document.addEventListener("keydown",e=>{
    if(e.key!=="Enter")return;
    const t=e.target;
    if(t&&t.id==="ttSideSearch"&&typeof svParse==="function"&&svParse(t.value)){
      e.preventDefault();e.stopPropagation();
      const val=t.value;t.value="";
      ttAddLink(val);
    }else if(t&&t.id==="svIn"){
      e.preventDefault();e.stopPropagation();
      if(!ttAddLink(t.value))renderSV("link එක වලංගු නැහැ.");
    }
  },true);
  document.addEventListener("paste",e=>{
    const t=e.target;
    if(!t||(t.id!=="svIn"&&t.id!=="ttSideSearch"))return;
    setTimeout(()=>{
      if(typeof svParse==="function"&&svParse(t.value)){
        const val=t.value;t.value="";
        ttAddLink(val);
      }
    },0);
  },true);
  document.addEventListener("click",e=>{
    const c=e.target.closest&&e.target.closest("[data-clean='cancel']");
    if(!c)return;
    window.TT_ADD_OPEN=false;
    const bar=document.querySelector("#svBox .tt-addbar");
    if(bar)bar.classList.remove("open");
  });

  // Catch legacy nodes re-created by earlier layers (side-empty, addbar buttons).
  if("MutationObserver" in window){
    const mo=new MutationObserver(()=>ttClean());
    mo.observe(document.body,{childList:true,subtree:true});
  }
  ttClean();

  // Force the new version onto cached clients: check for a SW update on
  // load and reload once when a new worker takes control.
  if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol)){
    const hadController=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange",()=>{
      if(!hadController)return;
      try{
        if(sessionStorage.getItem("rs_sw_reloaded_v137"))return;
        sessionStorage.setItem("rs_sw_reloaded_v137","1");
      }catch(e){return;}
      const busy=()=>{try{const vis=id=>{const e=document.getElementById(id);return e&&getComputedStyle(e).display!=="none"&&e.getAttribute("aria-hidden")!=="true"};return vis("shortsPanel")||vis("rsReader")||vis("javesPanel")}catch(e){return false}};
      if(busy()){const t=setInterval(()=>{if(!busy()){clearInterval(t);location.reload()}},2000);return;}
      location.reload();
    });
    window.addEventListener("load",()=>{
      navigator.serviceWorker.getRegistration()
        .then(r=>r&&r.update())
        .catch(()=>{});
    });
  }
})();


/* ===== v160: Follow creators like TikTok (avatar +, caption pill, Following feed, profile sheet) ===== */
(function(){
  if(!document.getElementById("ttFollowStyle")){
    const st=document.createElement("style");st.id="ttFollowStyle";
    st.textContent=`
.tt-ava{cursor:pointer}
.tt-ava i{transition:transform .2s ease,background .2s ease,color .2s ease}
.tt-ava.following i{background:#fff;color:#fe2c55;transform:translateX(-50%) rotate(0deg)}
.tt-follow-pill{pointer-events:auto;background:#fe2c55;color:#fff;border:0;border-radius:4px;padding:6px 14px;font-size:13px;font-weight:700;cursor:pointer;margin-left:10px;vertical-align:middle}
.tt-follow-pill.following{background:rgba(255,255,255,.18);color:#fff}
.tt-follow-empty{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:8px;text-align:center;padding:64px 24px 24px;color:#fff;scroll-snap-align:start;overflow-y:auto}
.tt-follow-empty .tt-big{font-size:64px}
.tt-follow-empty p{margin:0 0 14px;font-size:16px;font-weight:700;line-height:1.5}
.tt-suggest{width:100%;max-width:340px;display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid rgba(255,255,255,.1);text-align:left}
.tt-suggest .tt-ava{width:44px;height:44px;font-size:18px;flex:none}
.tt-suggest .tt-sname{flex:1;min-width:0;font-weight:700;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tt-suggest .tt-sname small{display:block;font-weight:500;color:rgba(255,255,255,.65);font-size:12px}
.tt-profile-sheet{position:absolute;left:0;right:0;bottom:0;z-index:29;background:#161616;color:#fff;border-radius:18px 18px 0 0;max-height:72%;display:none;flex-direction:column;padding:22px 18px calc(18px + env(safe-area-inset-bottom));align-items:center;text-align:center}
.tt-profile-sheet.open{display:flex}
.tt-profile-sheet .tt-ava{width:84px;height:84px;font-size:34px}
.tt-profile-sheet h4{margin:12px 0 2px;font-size:19px}
.tt-profile-sheet .tt-pcount{color:rgba(255,255,255,.7);font-size:13px;margin-bottom:14px}
.tt-profile-sheet .tt-follow-pill{margin:0;padding:11px 44px;font-size:15px}
.tt-profile-sheet .tt-plist{width:100%;overflow-y:auto;margin-top:16px;text-align:left}
.tt-profile-sheet .tt-plist button{display:block;width:100%;background:none;border:0;border-bottom:1px solid rgba(255,255,255,.1);color:#fff;font-size:14px;text-align:left;padding:12px 4px;cursor:pointer}
.tt-profile-sheet .tt-x{position:absolute;right:12px;top:10px;background:none;border:0;color:#fff;font-size:19px;cursor:pointer}
`;
    document.head.appendChild(st);
  }
  const FKEY="rs_follows";
  const ttFollows=()=>{try{const v=JSON.parse(localStorage.getItem(FKEY)||"[]");if(!Array.isArray(v))return[];const seen=new Set(),out=[];for(const x of v){if(typeof x!=="string")continue;const id=x.trim();if(!id||seen.has(id.toLowerCase()))continue;seen.add(id.toLowerCase());out.push(id);}return out;}catch(e){return[];}};
  const ttSaveFollows=list=>{try{const seen=new Set(),out=[];for(const x of list||[]){if(typeof x!=="string")continue;const id=x.trim().replace(/^@/,"");if(!id||seen.has(id.toLowerCase()))continue;seen.add(id.toLowerCase());out.push(id);}localStorage.setItem(FKEY,JSON.stringify(out.slice(0,500)));}catch(e){}};
  function ttCreator(it){
    if(!it)return null;
    const c=it.owner||it.username||it.channel||it.user||null;
    return c?String(c).replace(/^@/,""):null;
  }
  function ttMyIds(){
    const ids=[];
    try{
      if(typeof me!=="undefined"&&me){
        if(me.id)ids.push(String(me.id));
        const name=(me.user_metadata&&me.user_metadata.full_name)||me.username;
        if(name)ids.push(String(name));
      }
    }catch(e){}
    return ids;
  }
  const ttNormId=x=>String(x||"").trim().replace(/^@/,"").toLowerCase(); /* RS_BANK_FOLLOWERS_ACC4 @Madusara / madusara / MADUSARA are one creator, matching the Worker canonical identity */
  const ttIsOwn=owner=>!!owner&&ttMyIds().some(id=>ttNormId(id)===ttNormId(owner));
  const ttIsFollowing=owner=>ttFollows().some(x=>ttNormId(x)===ttNormId(owner));
  let ttSyncFor=null;
  async function ttSyncFollows(){ /* RS_BANK_FOLLOWERS_ACC3: server is the truth for a known account. The old union-merge resurrected creators unfollowed on another device (re-POSTing following:true, inflating their count) and migrated a previous account's list on this phone into a newly signed-in account. Guest follows still migrate on first login. */
    if(typeof myLoggedIn!=="function"||!myLoggedIn())return;
    const token=(typeof me!=="undefined"&&me&&me.idToken)||"";
    if(!token||ttSyncFor===token)return;
    ttSyncFor=token;
    const base=typeof svWorkerBase==="function"?svWorkerBase():"";
    if(!base){ttSyncFor=null;return;}
    try{
      const r=await fetch(base+"/follows",{headers:{...authHdr()},cache:"no-cache"});
      if(!r.ok){ttSyncFor=null;return;}
      const server=[...new Set(((await r.json()).follows||[]).filter(x=>typeof x==="string"&&x.trim()).map(x=>x.trim()))];
      if(((typeof me!=="undefined"&&me&&me.idToken)||"")!==token){ttSyncFor=null;return;} /* RS_BANK_FOLLOWERS_ACC6 account switched mid-sync: never save the old account server list (or migrate guest follows with the new account auth) over the new account */
      const myUid=ttMyIds()[0]||"";
      let ownerMark="";try{ownerMark=localStorage.getItem("rs_follows_owner")||"";}catch(e){}
      if(myUid&&ownerMark){
        ttSaveFollows(server); /* same account: unfollow elsewhere stays; different account: never inherit its list */
      }else{ /* RS_BANK_FOLLOWERS_ACC5: guest-follow migration must actually land on the server before this account is marked known; a failed POST used to still set rs_follows_owner, so the next login treated the server list as truth and silently dropped guest follows (creator count + Following count both wrong). Case/@ variants are the same creator, own id never migrates. */
        const local=ttFollows().filter(x=>!ttIsOwn(x));
        const serverNorm=new Set(server.map(x=>ttNormId(x)));
        const missing=local.filter(x=>!serverNorm.has(ttNormId(x)));
        let migrated=true;
        for(const owner of missing){
          if(((typeof me!=="undefined"&&me&&me.idToken)||"")!==token){migrated=false;break;} /* RS_BANK_FOLLOWERS_ACC6 */
          try{const rr=await fetch(base+"/follow",{method:"POST",headers:{"Content-Type":"application/json",...authHdr()},body:JSON.stringify({owner,following:true})});if(!rr.ok)migrated=false;}catch(e){migrated=false;}
        }
        if(((typeof me!=="undefined"&&me&&me.idToken)||"")!==token){ttSyncFor=null;return;}
        ttSaveFollows([...server,...local]);
        if(!migrated)ttSyncFor=null; /* retry migration next sync instead of losing the follows */
        else try{if(myUid)localStorage.setItem("rs_follows_owner",myUid);}catch(e){}
      }
      if(myUid&&ownerMark)try{localStorage.setItem("rs_follows_owner",myUid);}catch(e){}
      ttFollowInject();
    }catch(e){ttSyncFor=null;}
  }
  const ttToggleBusy=new Set(); /* RS_BANK_FOLLOWERS_ACC5 double-tap race: two in-flight toggles could finish out of order and the older server list overwrote the newer one, flipping Following/count back */
  async function ttToggleFollow(owner){ /* RS_BANK_FOLLOWERS_ACC3: if the server did not record it, the button/count must not claim it did */
    if(!owner||ttIsOwn(owner))return;
    const busyKey=ttNormId(owner);if(ttToggleBusy.has(busyKey))return;ttToggleBusy.add(busyKey);
    try{await ttToggleFollowInner(owner);}finally{ttToggleBusy.delete(busyKey);}
  }
  async function ttToggleFollowInner(owner){
    const accToken=((typeof me!=="undefined"&&me&&me.idToken)||""); /* RS_BANK_FOLLOWERS_ACC6 if the account changes while the POST is in flight, the old account server list/revert must not overwrite the new account Following list/count */
    const before=ttFollows();
    const on=!ttIsFollowing(owner);
    ttSaveFollows(on?[owner,...before]:before.filter(x=>ttNormId(x)!==ttNormId(owner)));
    ttFollowInject();
    if(typeof myLoggedIn==="function"&&myLoggedIn()){
      const base=typeof svWorkerBase==="function"?svWorkerBase():"";
      if(base){
        try{
          const r=await fetch(base+"/follow",{method:"POST",headers:{"Content-Type":"application/json",...authHdr()},body:JSON.stringify({owner,following:on})});
          if(((typeof me!=="undefined"&&me&&me.idToken)||"")!==accToken){/* account changed: leave the new account list untouched */}
          else if(r.ok){const d=await r.json();if(Array.isArray(d.follows))ttSaveFollows(d.follows);try{const u=ttMyIds()[0];if(u)localStorage.setItem("rs_follows_owner",u);}catch(e){}}
          else ttSaveFollows(before);
        }catch(e){if(((typeof me!=="undefined"&&me&&me.idToken)||"")===accToken)ttSaveFollows(before);}
        ttFollowInject();
      }else{ttSaveFollows(before);ttFollowInject();}
    }
    if(window.TT_SIDE&&window.TT_SIDE.mode==="following")renderSV();
  }
  function ttFollowBtnHTML(owner){
    const on=ttIsFollowing(owner);
    return `<button type="button" class="tt-follow-pill ${on?"following":""}" data-follow="${esc(owner)}">${on?"Following":"Follow"}</button>`;
  }
  function ttSuggestionsHTML(){
    const seen=new Map();
    svLoad().forEach(it=>{
      const c=ttCreator(it);
      if(!c||ttIsOwn(c)||ttIsFollowing(c))return;
      const k=ttNormId(c),cur=seen.get(k);seen.set(k,[cur?cur[0]:c,(cur?cur[1]:0)+1]); /* RS_BANK_FOLLOWERS_ACC5 @Madusara/madusara suggestions are one creator, video count combined */
    });
    const rows=[...seen.values()].slice(0,8).map(([c,n])=>
      `<div class="tt-suggest"><div class="tt-ava">${esc(c.slice(0,1).toUpperCase())}</div>
       <div class="tt-sname">@${esc(c)}<small>${n} video${n>1?"s":""}</small></div>
       ${ttFollowBtnHTML(c)}</div>`).join("");
    return `<div class="tt-big">👥</div><p>Follow creators to see their videos here</p>${rows}`;
  }
  let injecting=false;
  function ttFollowInject(){
    if(injecting)return;injecting=true;
    try{
      const box=document.getElementById("svBox");if(!box)return;
      const items=new Map(svLoad().map(it=>[igKey(it),it]));
      box.querySelectorAll(".tt-slide").forEach(sl=>{
        const it=items.get(sl.dataset.ttKey);
        const owner=ttCreator(it);
        const ava=sl.querySelector(".tt-ava");
        if(ava){
          if(owner&&!ttIsOwn(owner)){
            ava.dataset.followAvatar=owner;
            ava.classList.toggle("following",ttIsFollowing(owner));
            const badge=ava.querySelector("i");
            if(badge){const bt=ttIsFollowing(owner)?"✓":"+";if(badge.textContent!==bt)badge.textContent=bt;}
          }else{
            delete ava.dataset.followAvatar;
            const badge=ava.querySelector("i");
            if(badge)badge.style.display="none";
          }
        }
        const userRow=sl.querySelector(".tt-cap .tt-user");
        if(userRow){
          let pill=userRow.querySelector(".tt-follow-pill");
          if(owner&&!ttIsOwn(owner)){
            if(!pill){
              const tmp=document.createElement("span");
              tmp.innerHTML=ttFollowBtnHTML(owner);
              pill=tmp.firstChild;userRow.appendChild(pill);
            }
            pill.dataset.follow=owner;
            pill.classList.toggle("following",ttIsFollowing(owner));
            const pt=ttIsFollowing(owner)?"Following":"Follow";if(pill.textContent!==pt)pill.textContent=pt;
          }else if(pill)pill.remove();
        }
      });
      // Following = followed creators' videos only.
      const followingMode=(window.TT_SIDE&&window.TT_SIDE.mode==="following");
      const top=box.querySelector(".tt-top");
      if(top){
        const fBtn=top.querySelector('[data-tt="tab-following"]'),yBtn=top.querySelector('[data-tt="tab-foryou"]');
        if(fBtn)fBtn.classList.toggle("on",followingMode);
        if(yBtn)yBtn.classList.toggle("on",!followingMode);
      }
      const scroller=box.querySelector(".tt-scroll");
      if(scroller&&followingMode){
        let visible=0;
        box.querySelectorAll(".tt-slide").forEach(sl=>{
          const owner=ttCreator(items.get(sl.dataset.ttKey));
          const show=!!owner&&ttIsFollowing(owner);
          sl.style.display=show?"":"none";
          if(!show){const v=sl.querySelector("video");if(v)v.pause();}
          if(show)visible++;
        });
        let empty=scroller.querySelector(".tt-follow-empty");
        if(!visible){
          if(!empty){empty=document.createElement("div");empty.className="tt-follow-empty";scroller.appendChild(empty);}
          const sig=ttFollows().join(",")+"|"+svLoad().map(it=>ttCreator(it)||"").join(",");
          if(empty.dataset.sig!==sig){empty.dataset.sig=sig;empty.innerHTML=ttSuggestionsHTML();}
          empty.style.display="";
          const legacy=scroller.querySelector(".tt-empty,.tt-side-empty");
          if(legacy)legacy.style.display="none";
        }else if(empty)empty.style.display="none";
      }
    }finally{injecting=false;}
  }
  function ttOpenProfile(owner){
    const box=document.getElementById("svBox");if(!box||!owner)return;
    const feed=box.querySelector(".tt-feed");if(!feed)return;
    let sheet=feed.querySelector(".tt-profile-sheet");
    if(!sheet){sheet=document.createElement("div");sheet.className="tt-profile-sheet";feed.appendChild(sheet);}
    const mine=svLoad().filter(it=>ttCreator(it)===owner);
    sheet.innerHTML=`
      <button type="button" class="tt-x" data-follow-close aria-label="Close profile">✕</button>
      <div class="tt-ava">${esc(owner.slice(0,1).toUpperCase())}</div>
      <h4>@${esc(owner)}</h4>
      <div class="tt-pcount">${mine.length} video${mine.length===1?"":"s"}</div>
      ${ttIsOwn(owner)?"":ttFollowBtnHTML(owner)}
      <div class="tt-plist">${mine.map(it=>`<button type="button" data-follow-jump="${esc(igKey(it))}">🎬 ${esc(it.title||it.caption||"Video")}</button>`).join("")}</div>`;
    sheet.classList.add("open");
  }
  const _renderSVFollow=renderSV;
  renderSV=function(msg){
    _renderSVFollow(msg);
    ttFollowInject();
    ttSyncFollows();
  };
  // Following tab/sidebar: render the full feed, then filter to followed creators.
  document.addEventListener("click",e=>{
    const b=e.target.closest&&e.target.closest('[data-side="following"],[data-tt="tab-following"]');
    if(!b)return;
    const panel=document.getElementById("shortsPanel");
    if(!panel||panel.style.display==="none")return;
    e.preventDefault();e.stopPropagation();
    if(window.TT_SIDE){window.TT_SIDE.mode="following";window.TT_SIDE.drawer=false;}
    window.TT_TAB="foryou";window.TT_ACTIVE_KEY=null;
    renderSV();
  },true);
  document.addEventListener("click",e=>{
    const box=document.getElementById("svBox");
    if(!box||!box.contains(e.target))return;
    const panel=document.getElementById("shortsPanel");
    if(!panel||panel.style.display==="none")return;
    const pill=e.target.closest("[data-follow]");
    if(pill){e.stopPropagation();ttToggleFollow(pill.dataset.follow);return;}
    if(e.target.closest("[data-follow-close]")){
      const sh=box.querySelector(".tt-profile-sheet");if(sh)sh.classList.remove("open");return;
    }
    const jump=e.target.closest("[data-follow-jump]");
    if(jump){
      if(window.TT_SIDE)window.TT_SIDE.mode="foryou";
      window.TT_TAB="foryou";window.TT_ACTIVE_KEY=jump.dataset.followJump;
      renderSV();return;
    }
    const ava=e.target.closest("[data-follow-avatar]");
    if(ava){
      const owner=ava.dataset.followAvatar;
      if(e.target.closest("i"))ttToggleFollow(owner);
      else ttOpenProfile(owner);
    }
  });
  if("MutationObserver" in window){
    const mo=new MutationObserver(()=>ttFollowInject());
    mo.observe(document.body,{childList:true,subtree:true});
  }
  ttFollowInject();
})();


/* ===== v161: fit the phone screen (no iOS focus zoom, no horizontal overflow) ===== */
(function(){
  if(document.getElementById("rsFitStyle"))return;
  const st=document.createElement("style");st.id="rsFitStyle";
  st.textContent=`
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
html,body{max-width:100%;overflow-x:hidden;overflow-x:clip}
body{overflow-wrap:break-word}
a{overflow-wrap:anywhere}
img,video,iframe,canvas,svg{max-width:100%}
pre{max-width:100%;overflow-x:auto}
table{max-width:100%}
td,th{overflow-wrap:anywhere}
.modal,#ov>div{width:min(560px,calc(100vw - 24px))!important;max-width:calc(100vw - 24px)!important}
#shortsPanel{width:100vw;width:100dvw;height:100vh;height:100dvh;max-width:100dvw;max-height:100dvh}
.tt-feed{width:100%;max-width:min(430px,100dvw)}
.tt-side{max-width:82vw}
.sbox,#home,#res,#feed{max-width:100%}
@media(max-width:768px){
  input,textarea,select{font-size:16px!important}
}
`;
  document.head.appendChild(st);
})();


/* ===== v162: full TikTok feature set inside Shorts (discover, search, share, comments, profile, upload, inbox) ===== */
(function(){
  if(!document.getElementById("ttFullStyle")){
    const st=document.createElement("style");st.id="ttFullStyle";
    st.textContent=`
.tt-overlay{position:absolute;inset:0;z-index:30;background:#000;color:#fff;display:none;flex-direction:column;overflow:hidden}
.tt-overlay.open{display:flex}
.tt-ov-head{display:flex;align-items:center;gap:12px;padding:calc(12px + env(safe-area-inset-top)) 14px 10px}
.tt-ov-head b{font-size:18px;flex:1}
.tt-ov-head button{background:none;border:0;color:#fff;font-size:20px;cursor:pointer}
.tt-ov-body{flex:1;overflow-y:auto;padding:0 14px calc(18px + env(safe-area-inset-bottom))}
.tt-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:3px}
.tt-grid button{position:relative;aspect-ratio:3/4;background:#1c1c1c;border:0;padding:0;overflow:hidden;cursor:pointer;color:#fff}
.tt-grid img,.tt-grid video{width:100%;height:100%;object-fit:cover;display:block}
.tt-grid .tt-gt{position:absolute;left:0;right:0;bottom:0;padding:16px 6px 6px;background:linear-gradient(transparent,rgba(0,0,0,.85));font-size:11px;text-align:left;line-height:1.3}
.tt-grid .tt-gplay{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:34px}
.tt-tabs{display:flex;gap:18px;border-bottom:1px solid rgba(255,255,255,.15);margin-bottom:12px}
.tt-tabs button{background:none;border:0;color:rgba(255,255,255,.7);font-size:15px;font-weight:700;padding:10px 2px;cursor:pointer}
.tt-tabs button.on{color:#fff;border-bottom:3px solid #fff}
.tt-searchrow{display:flex;gap:10px;align-items:center}
.tt-searchrow input{flex:1;background:#262626;border:0;border-radius:8px;color:#fff;padding:11px 14px;font-size:16px;min-width:0}
.tt-searchrow button{background:none;border:0;color:#fff;font-weight:600;cursor:pointer}
.tt-sheet2{position:absolute;left:0;right:0;bottom:0;z-index:31;background:#161616;color:#fff;border-radius:18px 18px 0 0;max-height:78%;display:none;flex-direction:column;padding-bottom:env(safe-area-inset-bottom)}
.tt-sheet2.open{display:flex}
.tt-sheet2 h4{margin:0;padding:15px 16px 10px;font-size:15px;text-align:center}
.tt-sheet2 .tt-x{position:absolute;right:12px;top:10px;background:none;border:0;color:#fff;font-size:19px;cursor:pointer}
.tt-share-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;padding:8px 18px 18px;text-align:center}
.tt-share-grid button{background:none;border:0;color:#fff;font-size:12px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:7px}
.tt-share-grid .tt-sic{width:54px;height:54px;border-radius:50%;background:#262626;display:flex;align-items:center;justify-content:center;font-size:24px}
.tt-rowbtn{display:flex;width:100%;align-items:center;gap:14px;background:none;border:0;border-top:1px solid rgba(255,255,255,.1);color:#fff;font-size:15px;text-align:left;padding:15px 18px;cursor:pointer}
.tt-clist2{overflow-y:auto;padding:4px 16px;min-height:90px}
.tt-c2{padding:9px 0;border-bottom:1px solid rgba(255,255,255,.07);font-size:14px;line-height:1.45}
.tt-c2.reply{margin-left:34px}
.tt-c2 b{color:#fff}
.tt-c2 .tt-cmeta{display:flex;gap:16px;margin-top:4px}
.tt-c2 .tt-cmeta button{background:none;border:0;color:rgba(255,255,255,.65);font-size:12px;cursor:pointer;padding:0}
.tt-crow2{display:flex;gap:8px;padding:10px 12px;border-top:1px solid rgba(255,255,255,.12);align-items:center}
.tt-crow2 input{flex:1;background:#262626;color:#fff;border:0;border-radius:999px;padding:11px 15px;font-size:16px;min-width:0}
.tt-crow2 .tt-post{background:#fe2c55;color:#fff;border:0;border-radius:999px;padding:10px 18px;font-weight:800;cursor:pointer}
.tt-disc{width:42px;height:42px;border-radius:50%;background:radial-gradient(circle,#444 0 26%,#111 27% 68%,#333 69% 72%,#111 73%);border:2px solid #2b2b2b;display:flex;align-items:center;justify-content:center;font-size:15px;animation:ttSpin 4s linear infinite}
@keyframes ttSpin{to{transform:rotate(360deg)}}
.tt-cap .tt-music{pointer-events:auto;cursor:pointer}
.tt-profile-head{display:flex;flex-direction:column;align-items:center;text-align:center;padding:8px 0 4px}
.tt-profile-head .tt-ava{width:92px;height:92px;font-size:38px}
.tt-profile-head h3{margin:12px 0 2px;font-size:20px}
.tt-profile-head .tt-bio{color:rgba(255,255,255,.8);font-size:14px;max-width:320px}
.tt-stats{display:flex;gap:38px;margin:16px 0}
.tt-stats div{text-align:center}
.tt-stats b{display:block;font-size:18px}
.tt-stats span{font-size:12px;color:rgba(255,255,255,.65)}
.tt-editrow{display:flex;flex-direction:column;gap:8px;width:100%;max-width:340px;margin:6px auto}
.tt-editrow input{background:#262626;border:0;border-radius:8px;color:#fff;padding:11px 14px;font-size:16px}
.tt-redbtn{background:#fe2c55;color:#fff;border:0;border-radius:4px;padding:12px 34px;font-size:15px;font-weight:800;cursor:pointer}
.tt-greybtn{background:#262626;color:#fff;border:0;border-radius:4px;padding:12px 22px;font-size:15px;font-weight:700;cursor:pointer}
.tt-up-prev{width:100%;max-height:46vh;object-fit:contain;background:#111;border-radius:12px}
.tt-progress{height:5px;background:#333;border-radius:99px;overflow:hidden;margin:12px 0}
.tt-progress i{display:block;height:100%;width:0;background:#fe2c55}
.tt-act-item{display:flex;gap:12px;padding:13px 2px;border-bottom:1px solid rgba(255,255,255,.09);font-size:14px;line-height:1.45}
.tt-inbox-dot{position:absolute;top:2px;right:calc(50% - 18px);width:9px;height:9px;border-radius:50%;background:#fe2c55}
.tt-nav button{position:relative}
`;
    document.head.appendChild(st);
  }
  const lsGet=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||"null");return v==null?d:v;}catch(e){return d;}};
  const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
  const creator=it=>{if(!it)return null;const c=it.owner||it.username||it.channel||it.user||null;return c?String(c).replace(/^@/,""):null;};
  const savedUser=()=>{try{return JSON.parse(localStorage.getItem("rs_user")||"null")||{};}catch(e){return{};}};
  const myName=()=>{try{return (typeof me!=="undefined"&&me&&((me.user_metadata&&me.user_metadata.full_name)||me.username))||savedUser().username||"";}catch(e){return"";}};
  const myId=()=>{try{return (typeof me!=="undefined"&&me&&me.id)||savedUser().id||savedUser().uid||"";}catch(e){return"";}};
  const itemUrl=it=>it.p==="yt"?`https://www.youtube.com/shorts/${it.id}`:it.p==="tt"?`https://www.tiktok.com/@_/video/${it.id}`:(svWorkerBase()+(it.src||""));
  const itemTitle=it=>String(it.title||it.caption||(it.p==="up"?"RESearch upload":it.p==="yt"?"YouTube Shorts":"TikTok"));
  function activity(text){
    const list=lsGet("rs_shorts_activity",[]);
    list.unshift({text,at:Date.now()});
    lsSet("rs_shorts_activity",list.slice(0,100));
    ttFullInject();
  }
  function toast(msg){
    const feed=feedEl();
    if(!feed){renderSV(msg);return;}
    let m=feed.querySelector(".tt-msg");
    if(!m){m=document.createElement("div");m.className="tt-msg";m.setAttribute("role","status");feed.appendChild(m);}
    m.textContent=msg;m.style.display="";
    clearTimeout(m._t);m._t=setTimeout(()=>{m.style.display="none";},2600);
  }
  function feedEl(){const box=document.getElementById("svBox");return box&&box.querySelector(".tt-feed");}
  function overlay(){
    const feed=feedEl();if(!feed)return null;
    let ov=feed.querySelector(".tt-overlay");
    if(!ov){ov=document.createElement("div");ov.className="tt-overlay";feed.appendChild(ov);}
    return ov;
  }
  function showOverlay(title,bodyHTML){
    const ov=overlay();if(!ov)return null;
    ov.innerHTML=`<div class="tt-ov-head"><button type="button" data-full="ov-close" aria-label="Back">‹</button><b>${esc(title)}</b></div><div class="tt-ov-body">${bodyHTML}</div>`;
    ov.classList.add("open");
    return ov;
  }
  function closeOverlay(){const ov=document.querySelector("#svBox .tt-overlay");if(ov)ov.classList.remove("open");}
  function sheet(){
    const feed=feedEl();if(!feed)return null;
    let sh=feed.querySelector(".tt-sheet2");
    if(!sh){sh=document.createElement("div");sh.className="tt-sheet2";feed.appendChild(sh);}
    return sh;
  }
  function showSheet(title,bodyHTML){
    const sh=sheet();if(!sh)return null;
    sh.innerHTML=`<button type="button" class="tt-x" data-full="sheet-close" aria-label="Close">✕</button><h4>${esc(title)}</h4>${bodyHTML}`;
    sh.classList.add("open");
    return sh;
  }
  function closeSheet(){const sh=document.querySelector("#svBox .tt-sheet2");if(sh)sh.classList.remove("open");}
  function thumbHTML(it){
    if(it.p==="yt")return `<img loading="lazy" decoding="async" src="https://i.ytimg.com/vi/${encodeURIComponent(it.id)}/hqdefault.jpg" alt="">`;
    if(it.p==="up"&&it.kind!=="image")return `<video muted playsinline preload="metadata" src="${esc(svMediaUrl(it))}"></video>`;
    if(it.p==="up")return `<img loading="lazy" decoding="async" src="${esc(svMediaUrl(it))}" alt="">`;
    return `<span class="tt-gplay">▶</span>`;
  }
  function gridHTML(list){
    if(!list.length)return `<div class="tt-clean-empty" style="height:auto;padding:60px 20px"><div class="tt-big">🎬</div><p>No videos yet</p></div>`;
    return `<div class="tt-grid">${list.map(it=>`<button type="button" data-full-jump="${esc(igKey(it))}">${thumbHTML(it)}<span class="tt-gt">${esc(itemTitle(it))}</span></button>`).join("")}</div>`;
  }
  function jump(key){
    if(window.TT_SIDE)window.TT_SIDE.mode="foryou";
    window.TT_TAB="foryou";window.TT_ACTIVE_KEY=key;
    closeOverlay();closeSheet();
    renderSV();
  }
  function openDiscover(){
    showOverlay("Discover",gridHTML(svLoad()));
  }
  // ---- Search overlay ----
  let searchTab="top",searchQ="";
  function searchResultsHTML(){
    const q=searchQ.trim().toLowerCase();
    const all=svLoad();
    const videos=q?all.filter(it=>(itemTitle(it)+" "+(it.caption||"")+" "+(it.title||"")+" "+(creator(it)||"")).toLowerCase().includes(q)):all;
    const users=[...new Map(all.map(it=>creator(it)).filter(Boolean).map(c=>[String(c).trim().replace(/^@/,"").toLowerCase(),String(c).trim().replace(/^@/,"")])).values()] /* RS_BANK_FOLLOWERS_ACC6 same creator under @/case variants is one search row, not two Follow buttons */
      .filter(c=>!q||c.toLowerCase().includes(q));
    if(searchTab==="users"){
      if(!users.length)return `<p style="color:#aaa">No users found</p>`;
      const follows=(()=>{const seen=new Set(),out=[];for(const x of lsGet("rs_follows",[])||[]){if(typeof x!=="string")continue;const id=x.trim().replace(/^@/,"");if(!id||seen.has(id.toLowerCase()))continue;seen.add(id.toLowerCase());out.push(id);}return out;})(); /* RS_BANK_FOLLOWERS_ACC6 @Madusara/madusara/MADUSARA counted once in Following/search */
      return users.map(c=>`<div class="tt-suggest"><div class="tt-ava">${esc(c.slice(0,1).toUpperCase())}</div>
        <div class="tt-sname">@${esc(c)}</div>
        <button type="button" class="tt-follow-pill ${follows.some(x=>x.toLowerCase()===String(c).trim().replace(/^@/,"").toLowerCase())?"following":""}" data-follow="${esc(c)}">${follows.some(x=>x.toLowerCase()===String(c).trim().replace(/^@/,"").toLowerCase())?"Following":"Follow"}</button></div>`).join("");
    }
    if(searchTab==="videos")return gridHTML(videos);
    return (users.length?`<h4 style="margin:4px 0 8px">Users</h4>`+searchResultsUsers(users):"")+`<h4 style="margin:16px 0 8px">Videos</h4>`+gridHTML(videos);
  }
  function searchResultsUsers(users){
    const follows=(()=>{const seen=new Set(),out=[];for(const x of lsGet("rs_follows",[])||[]){if(typeof x!=="string")continue;const id=x.trim().replace(/^@/,"");if(!id||seen.has(id.toLowerCase()))continue;seen.add(id.toLowerCase());out.push(id);}return out;})(); /* RS_BANK_FOLLOWERS_ACC6 @Madusara/madusara/MADUSARA counted once in Following/search */
    return users.slice(0,5).map(c=>`<div class="tt-suggest"><div class="tt-ava">${esc(c.slice(0,1).toUpperCase())}</div>
      <div class="tt-sname">@${esc(c)}</div>
      <button type="button" class="tt-follow-pill ${follows.some(x=>x.toLowerCase()===String(c).trim().replace(/^@/,"").toLowerCase())?"following":""}" data-follow="${esc(c)}">${follows.some(x=>x.toLowerCase()===String(c).trim().replace(/^@/,"").toLowerCase())?"Following":"Follow"}</button></div>`).join("");
  }
  function openSearch(prefill){
    if(prefill!=null)searchQ=prefill;
    const ov=showOverlay("Search",`
      <div class="tt-searchrow"><input id="ttSearchIn" type="search" placeholder="Search" aria-label="Search" value="${esc(searchQ)}">
      <button type="button" data-full="ov-close">Cancel</button></div>
      <div class="tt-tabs">${["top","users","videos"].map(t=>`<button type="button" data-search-tab="${t}" class="${searchTab===t?"on":""}">${t[0].toUpperCase()+t.slice(1)}</button>`).join("")}</div>
      <div id="ttSearchResults">${searchResultsHTML()}</div>`);
    if(!ov)return;
    const inp=ov.querySelector("#ttSearchIn");
    inp.focus();
    inp.addEventListener("input",()=>{
      searchQ=inp.value;
      const r=ov.querySelector("#ttSearchResults");
      if(r)r.innerHTML=searchResultsHTML();
    });
    inp.addEventListener("keydown",e=>{
      if(e.key!=="Enter")return;
      if(typeof svParse==="function"&&svParse(inp.value)){
        const val=inp.value;inp.value="";searchQ="";
        closeOverlay();
        if(window.ttAddLinkClean)window.ttAddLinkClean(val);
      }
    });
    inp.addEventListener("paste",()=>setTimeout(()=>{
      if(typeof svParse==="function"&&svParse(inp.value)){
        const val=inp.value;inp.value="";searchQ="";
        closeOverlay();
        if(window.ttAddLinkClean)window.ttAddLinkClean(val);
      }
    },0));
  }
  // ---- Share sheet ----
  function openShare(it){
    const url=itemUrl(it),text=encodeURIComponent(itemTitle(it)+" "+url),u=encodeURIComponent(url);
    const saved=igSet("rs_shorts_saved").has(igKey(it));
    showSheet("Share to",`
      <div class="tt-share-grid">
        <button type="button" data-share="copy"><span class="tt-sic">🔗</span>Copy link</button>
        <button type="button" data-share="whatsapp"><span class="tt-sic">💬</span>WhatsApp</button>
        <button type="button" data-share="facebook"><span class="tt-sic">f</span>Facebook</button>
        <button type="button" data-share="x"><span class="tt-sic">𝕏</span>X</button>
        <button type="button" data-share="telegram"><span class="tt-sic">✈️</span>Telegram</button>
        <button type="button" data-share="favorite"><span class="tt-sic">🔖</span>${saved?"Favorited":"Add to favorites"}</button>
        <button type="button" data-share="notinterested"><span class="tt-sic">🚫</span>Not interested</button>
        <button type="button" data-share="report"><span class="tt-sic">⚠️</span>Report</button>
      </div>`);
    const sh=sheet();if(sh)sh.dataset.shareKey=igKey(it);
    sh.querySelectorAll("[data-share]").forEach(b=>b.addEventListener("click",async()=>{
      const act=b.dataset.share;
      const shares=lsGet("rs_shorts_shares",{});
      shares[igKey(it)]=(shares[igKey(it)]||0)+1;lsSet("rs_shorts_shares",shares);
      if(act==="copy"){
        try{await navigator.clipboard.writeText(url);toast("Link copy කළා ✓");}catch(e){toast(url);}
      }else if(act==="whatsapp")window.open("https://wa.me/?text="+text,"_blank","noopener");
      else if(act==="facebook")window.open("https://www.facebook.com/sharer/sharer.php?u="+u,"_blank","noopener");
      else if(act==="x")window.open("https://twitter.com/intent/tweet?text="+text,"_blank","noopener");
      else if(act==="telegram")window.open("https://t.me/share/url?url="+u+"&text="+encodeURIComponent(itemTitle(it)),"_blank","noopener");
      else if(act==="favorite"){
        const set=igSet("rs_shorts_saved");
        if(set.has(igKey(it)))set.delete(igKey(it));else set.add(igKey(it));
        igPut("rs_shorts_saved",set);renderSV();
      }else if(act==="notinterested"||act==="report"){
        const hidden=lsGet("rs_shorts_hidden",[]);
        if(!hidden.includes(igKey(it)))hidden.push(igKey(it));
        lsSet("rs_shorts_hidden",hidden);
        activity(act==="report"?"You reported a video":"You hid a video (Not interested)");
        closeSheet();renderSV(act==="report"?"Report කළා. Video එක hide කළා.":"Video එක hide කළා.");
        return;
      }
      closeSheet();ttFullInject();
    }));
  }
  // ---- Comments (shared via worker, local fallback) ----
  let commentKey=null,commentParent=null,commentList=[];
  function localComments(key){
    const all=lsGet("rs_shorts_comments",{});
    return (all[key]||[]).map((c,i)=>({id:"local-"+i,key,name:"you",text:c.t,parent:null,likes:0,at:c.at||0,local:true}));
  }
  function renderComments(){
    const sh=sheet();if(!sh)return;
    const liked=lsGet("rs_comment_likes",[]);
    const parents=commentList.filter(c=>!c.parent);
    const replies=commentList.filter(c=>c.parent);
    const row=c=>`<div class="tt-c2 ${c.parent?"reply":""}"><b>@${esc(c.name||"guest")}</b> ${esc(c.text)}
      <div class="tt-cmeta">
        <button type="button" data-comment-like="${esc(c.id)}">${liked.includes(c.id)?"❤️":"🤍"} ${c.likes||0}</button>
        ${c.parent?"":`<button type="button" data-comment-reply="${esc(c.id)}">Reply</button>`}
        ${(c.local||(myName()&&c.name===myName()))?`<button type="button" data-comment-del="${esc(c.id)}">Delete</button>`:""}
      </div></div>`;
    const html=parents.length||replies.length
      ?parents.map(p=>row(p)+replies.filter(r=>r.parent===p.id).map(row).join("")).join("")
      :`<div class="tt-c2" style="color:#aaa">No comments yet</div>`;
    const list=sh.querySelector(".tt-clist2");
    if(list)list.innerHTML=html;
    const h=sh.querySelector("h4");
    if(h)h.textContent=commentList.length+" comments";
    document.querySelectorAll(".tt-slide").forEach(sl=>{
      if(sl.dataset.ttKey===commentKey){const c=sl.querySelector("[data-tt-cc]");if(c)c.textContent=commentList.length;}
    });
  }
  async function openComments(it){
    commentKey=igKey(it);commentParent=null;
    commentList=localComments(commentKey);
    const sh=showSheet(commentList.length+" comments",`
      <div class="tt-clist2"></div>
      <div class="tt-crow2"><input id="ttCommentIn" type="text" maxlength="300" placeholder="Add comment…" aria-label="Add comment">
      <button type="button" class="tt-post" data-full="comment-post">Post</button></div>`);
    if(!sh)return;
    renderComments();
    const base=svWorkerBase();
    if(base){
      try{
        const r=await fetch(base+"/shorts/comments?key="+encodeURIComponent(commentKey),{cache:"no-cache"});
        if(r.ok){
          const server=(await r.json()).comments||[];
          const localOnly=commentList.filter(c=>c.local&&!server.some(s=>s.text===c.text));
          commentList=[...server,...localOnly];
          renderComments();
        }
      }catch(e){}
    }
    const inp=sh.querySelector("#ttCommentIn");if(inp)inp.focus();
  }
  async function postComment(){
    const sh=sheet();if(!sh||!commentKey)return;
    const inp=sh.querySelector("#ttCommentIn");
    const text=(inp&&inp.value||"").trim();
    if(!text)return;
    if(inp)inp.value="";
    const base=svWorkerBase();
    let posted=false;
    if(base){
      try{
        const r=await fetch(base+"/shorts/comments",{method:"POST",
          headers:{"Content-Type":"application/json",...(typeof authHdr==="function"?authHdr():{})},
          body:JSON.stringify({key:commentKey,text,parent:commentParent,name:myName()||undefined})});
        if(r.ok){const server=(await r.json()).comments||[];
          commentList=server.some(c=>c.text===text)?server:[...server,{id:"local-new-"+Date.now(),key:commentKey,name:myName()||"you",text,parent:commentParent,likes:0,at:Date.now(),local:true}];
          posted=true;}
      }catch(e){}
    }
    if(!posted){
      const all=lsGet("rs_shorts_comments",{});
      all[commentKey]=[...(all[commentKey]||[]),{t:text,at:Date.now()}].slice(-200);
      lsSet("rs_shorts_comments",all);
      commentList=[...commentList.filter(c=>!c.local),...localComments(commentKey)];
    }
    commentParent=null;
    if(inp)inp.placeholder="Add comment…";
    activity("You commented on a video");
    renderComments();
  }
  // ---- Profile ----
  let profileTab="videos";
  async function openProfile(){
    const name=myName()||"you";
    const prof=lsGet("rs_profile",{});
    const follows=(()=>{const seen=new Set(),out=[];for(const x of lsGet("rs_follows",[])||[]){if(typeof x!=="string")continue;const id=x.trim().replace(/^@/,"");if(!id||seen.has(id.toLowerCase()))continue;seen.add(id.toLowerCase());out.push(id);}return out;})(); /* RS_BANK_FOLLOWERS_ACC6 @Madusara/madusara/MADUSARA counted once in Following/search */
    const liked=igSet("rs_shorts_likes"),saved=igSet("rs_shorts_saved");
    const all=svLoad();
    const mine=all.filter(it=>creator(it)===myId()||creator(it)===myName());
    const lists={
      videos:mine,
      liked:all.filter(it=>liked.has(igKey(it))),
      favorites:all.filter(it=>saved.has(igKey(it)))
    };
    const ov=showOverlay("Profile",`
      <div class="tt-profile-head">
        <div class="tt-ava">${prof.avatar?`<img src="${esc(prof.avatar)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`:esc((prof.name||name).slice(0,1).toUpperCase())}</div><!-- RS_SHORTS_PROFILE1 -->
        <h3>${esc(prof.name||name)}</h3>
        <div style="color:#aaa">@${esc(name)}</div>
        ${prof.bio?`<div class="tt-bio">${esc(prof.bio)}</div>`:""}
        <div class="tt-stats">
          <div><b>${follows.filter(x=>![myId(),myName()].some(id=>id&&String(id).trim().replace(/^@/,"").toLowerCase()===x.toLowerCase())).length}</b><span>Following</span></div>
          <div><b id="ttFollowersCount">–</b><span>Followers</span></div>
          <div><b>${liked.size}</b><span>Likes</span></div>
        </div>
        <div class="tt-editrow">
          <input id="ttProfName" placeholder="Display name" value="${esc(prof.name||"")}" aria-label="Display name">
          <input id="ttProfBio" placeholder="Bio" value="${esc(prof.bio||"")}" aria-label="Bio">
          <button type="button" class="tt-greybtn" data-full="profile-save">Edit profile</button>
          ${(typeof myLoggedIn==="function"&&myLoggedIn())?"":`<button type="button" class="tt-redbtn" data-full="profile-login">Log in</button>`}
        </div>
      </div>
      <div class="tt-tabs">${[["videos","Videos"],["liked","Liked"],["favorites","Favorites"]].map(([k,l])=>`<button type="button" data-profile-tab="${k}" class="${profileTab===k?"on":""}">${l}</button>`).join("")}</div>
      ${gridHTML(lists[profileTab]||[])}`);
    if(!ov)return;
    const base=svWorkerBase(),profOwner=myId()||myName(); /* RS_BANK_FOLLOWERS_ACC7 capture owner: overlay is reused, a slow count must not land on another profile/account */
    if(base&&profOwner){
      try{
        const r=await fetch(base+"/followers?owner="+encodeURIComponent(profOwner),{cache:"no-cache"});
        if(r.ok){const d=await r.json();const n=Math.floor(+d.count);const el=ov.querySelector("#ttFollowersCount");if(el&&(myId()||myName())===profOwner&&Number.isFinite(n)&&n>=0)el.textContent=n.toLocaleString(); /* RS_BANK_FOLLOWERS_ACC7 */}
      }catch(e){}
    }
  }
  // ---- Inbox ----
  function openInbox(){
    const list=lsGet("rs_shorts_activity",[]);
    lsSet("rs_shorts_inbox_seen",list.length);
    showOverlay("Inbox",`
      <div class="tt-tabs"><button type="button" class="on">Activity</button><button type="button" data-full="inbox-messages">Messages</button></div>
      ${list.length?list.map(a=>`<div class="tt-act-item"><span>🔔</span><span>${esc(a.text)}<br><small style="color:#888">${new Date(a.at).toLocaleString()}</small></span></div>`).join("")
        :`<div class="tt-clean-empty" style="height:auto;padding:60px 20px"><div class="tt-big">🔔</div><p>No notifications yet</p></div>`}`);
    ttFullInject();
  }
  // ---- Upload flow ----
  let uploadFile=null,uploadURL=null;
  // RS_UPLOAD_PANEL1 (Madusara 2026-12-21): Upload/+ obbama mulin panel eka
  // open wenawa. Kalin hidden file picker eka witharak open una nisa guest
  // kenekta mukuth penune na. Dan login + Gmail Drive option penawa.
  function openUploadPanel(){
    const logged=(typeof myLoggedIn==="function"&&myLoggedIn());
    const ov=showOverlay("Upload",`
      <div class="tt-editrow" style="max-width:none;margin-top:18px">
        <div class="tt-big">🎬</div>
        <p style="color:#ddd;font-size:14px;line-height:1.6;margin:10px 2px">Video ekak hari photo ekak hari thoranna. Mp4, webm, jpg, png, webp — 50MB athule.</p>
        ${logged?"":`<p style="color:#ffd166;font-size:13px;line-height:1.6;margin:8px 2px">Upload karanna mulin login wenna. Gmail Drive ekata danna nam Gmail ekenuth login wenna ona.</p>
        <button type="button" class="tt-redbtn" data-full="profile-login">Log in</button>`}
        <button type="button" class="tt-redbtn" data-full="upload-choose">📤 Video / photo thoranna</button>
        <button type="button" class="tt-greybtn" data-full="upload-drive-first">📁 Gmail Drive ekata upload</button>
        <p style="color:#aaa;font-size:12px;line-height:1.5;margin:8px 2px">Gmail Drive: video eka save wenne <b>oyage ma Google Drive</b> eke (oyage free 15GB eken). Link eka public wenawa anith ayata balanna. Drive eken delete kaloth Shorts eketh nathi wenawa.</p>
      </div>`);
    if(!ov)toast("Upload panel eka open karanna ba. Shorts aye open karala balanna.");
    return ov;
  }
  function pickUploadFile(){
    const inp=document.createElement("input");
    inp.type="file";
    inp.accept=(typeof SV_UP_TYPES!=="undefined"?SV_UP_TYPES:["video/mp4","video/webm","image/jpeg","image/png","image/webp"]).join(",");
    inp.style.display="none";
    document.body.appendChild(inp);
    inp.addEventListener("change",()=>{
      const f=inp.files&&inp.files[0];
      inp.remove();
      if(!f)return;
      uploadFile=f;
      try{uploadURL=URL.createObjectURL(f);}catch(e){uploadURL=null;}
      const isVideo=f.type.startsWith("video/");
      showOverlay("New post",`
        ${uploadURL?(isVideo?`<video class="tt-up-prev" src="${uploadURL}" controls playsinline muted loop autoplay></video>`:`<img class="tt-up-prev" src="${uploadURL}" alt="Preview">`):""}
        <div class="tt-editrow" style="max-width:none;margin-top:14px">
          <input id="ttCaption" placeholder="Add a caption…" maxlength="300" aria-label="Caption">
          <div class="tt-progress" id="ttUpProg" style="display:none"><i></i></div>
          <button type="button" class="tt-redbtn" data-full="upload-drive">📁 Gmail Drive ekata upload</button>
          <p style="color:#aaa;font-size:12px;line-height:1.5;margin:8px 2px">Video eka save wenne <b>oyage ma Google Drive</b> eke (oyage free 15GB eken). Link eka public wenawa anith ayata balanna. Drive eken delete kaloth Shorts eketh nathi wenawa.</p>
          <button type="button" class="tt-greybtn" data-full="upload-post">Post (RESearch storage)</button>
        </div>`);
    });
    inp.click();
  }
  svPickFile=function(){openUploadPanel();};
  function postUpload(){
    if(!uploadFile)return;
    const f=uploadFile;
    if(typeof SV_UP_TYPES!=="undefined"&&!SV_UP_TYPES.includes(f.type)){toast("මෙම file type එක අනුමත නැහැ (mp4, webm, jpg, png, webp).");return;}
    if(typeof SV_UP_MAX!=="undefined"&&f.size>SV_UP_MAX){toast("File එක 50MB ට වැඩියි.");return;}
    const base=svWorkerBase();
    if(!base){toast("Upload දැනට ලබාගත නොහැකියි.");return;}
    const cap=(document.getElementById("ttCaption")||{}).value||"";
    const _ph=window.rsPhoneSave?rsPhoneSave(f,cap):null;/* RS_SHORTS_PHONE1 */
    const prog=document.getElementById("ttUpProg");
    if(prog)prog.style.display="";
    const path=(typeof myLoggedIn==="function"&&myLoggedIn())?"/my/upload":"/shorts/upload";
    const xhr=new XMLHttpRequest();
    xhr.open("POST",base+path);
    xhr.setRequestHeader("Content-Type",f.type);
    if(cap)xhr.setRequestHeader("x-caption",encodeURIComponent(cap.slice(0,300)));
    if(typeof authHdr==="function")Object.entries(authHdr()).forEach(([k,v])=>xhr.setRequestHeader(k,v));
    xhr.upload.onprogress=e=>{
      if(e.lengthComputable&&prog)prog.querySelector("i").style.width=Math.round(e.loaded/e.total*100)+"%";
    };
    xhr.onload=()=>{
      let d={};try{d=JSON.parse(xhr.responseText||"{}");}catch(e){}
      if(xhr.status>=200&&xhr.status<300){
        uploadFile=null;
        window.SV_SHARED_LOADED=false;
        if(window.TT_SIDE)window.TT_SIDE.mode="foryou";
        window.TT_TAB="foryou";
        if(window.rsPhoneCloud)rsPhoneCloud(_ph,d,true);activity("Your video was uploaded and is now visible to everyone");
        closeOverlay();
        renderSV("Upload කළා ✓ දැන් හැමෝටම පෙනේ.");
      }else{if(window.rsPhoneCloud)rsPhoneCloud(_ph,null,false);toast(d.error||"Upload වුණේ නැහැ.");}
    };
    xhr.onerror=()=>{if(window.rsPhoneCloud)rsPhoneCloud(_ph,null,false);toast("Upload වුණේ නැහැ (internet).");};
    xhr.send(f);
  }
  // ---- Gmail Drive upload (RS_DRIVE1): file eka user ge OWN Google Drive
  // ekata yanawa, Madusara ge storage eke newei. Access token eka browser
  // memory eke witharai; register verify karanna witharak Worker ekata yanawa.
  let driveToken=null,driveTokenExp=0,driveName="";
  function loadGis(){
    return new Promise((res,rej)=>{
      if(window.google&&google.accounts&&google.accounts.oauth2)return res();
      const s=document.createElement("script");
      s.src="https://accounts.google.com/gsi/client";s.async=true;s.defer=true;
      s.onload=()=>res();s.onerror=()=>rej(new Error("gis"));
      document.head.appendChild(s);
    });
  }
  async function driveAccessToken(){
    if(driveToken&&Date.now()<driveTokenExp-60000)return driveToken;
    const clientId=(window.RS_CONFIG||{}).googleClientId||"";
    if(!clientId)throw new Error("Google login setup karala na.");
    await loadGis();
    return new Promise((res,rej)=>{
      const tc=google.accounts.oauth2.initTokenClient({
        client_id:clientId,
        scope:"openid email profile https://www.googleapis.com/auth/drive.file",
        callback:r=>{
          if(r&&r.access_token){driveToken=r.access_token;driveTokenExp=Date.now()+(Number(r.expires_in)||3600)*1000;res(driveToken);}
          else rej(new Error("Google login eka cancel una."));
        },
        error_callback:()=>rej(new Error("Google login eka wada kale na. Aye try karanna.")),
      });
      tc.requestAccessToken({prompt:driveToken?"":"consent"});
    });
  }
  async function driveApi(tok,path,opts){
    const r=await fetch("https://www.googleapis.com"+path,{...(opts||{}),headers:{Authorization:"Bearer "+tok,...((opts||{}).headers||{})}});
    const d=await r.json().catch(()=>({}));
    if(!r.ok){
      const msg=(d.error&&d.error.message)||"";
      if(/has not been used|is disabled|SERVICE_DISABLED/i.test(msg))throw new Error("Google Drive API eka thama enable karala na. Admin ta kiyanna.");
      throw new Error(msg||"Google Drive error ekak awa.");
    }
    return d;
  }
  async function postUploadDrive(){
    if(!uploadFile)return;
    const f=uploadFile;
    if(typeof SV_UP_TYPES!=="undefined"&&!SV_UP_TYPES.includes(f.type)){toast("මෙම file type එක අනුමත නැහැ (mp4, webm, jpg, png, webp).");return;}
    if(typeof SV_UP_MAX!=="undefined"&&f.size>SV_UP_MAX){toast("File එක 50MB ට වැඩියි.");return;}
    const base=svWorkerBase();
    if(!base){toast("Upload දැනට ලබාගත නොහැකියි.");return;}
    const cap=(document.getElementById("ttCaption")||{}).value||"";
    const prog=document.getElementById("ttUpProg");
    const bar=prog?prog.querySelector("i"):null;
    if(prog)prog.style.display="";
    const setBar=p=>{if(bar)bar.style.width=Math.round(p)+"%";};
    const _ph=window.rsPhoneSave?rsPhoneSave(f,cap):null;/* RS_SHORTS_PHONE1 */
    try{
      setBar(2);toast("Gmail eken login wenna…");
      const tok=await driveAccessToken();
      try{
        const me=await driveApi(tok,"/oauth2/v3/userinfo");
        driveName=String(me.name||"").slice(0,60);
      }catch(e){}
      // App folder eka hoyanna / hadanna (drive.file = app hadapu files witharai)
      const q=encodeURIComponent("name='RESearch Shorts' and mimeType='application/vnd.google-apps.folder' and trashed=false");
      const found=await driveApi(tok,`/drive/v3/files?q=${q}&spaces=drive&fields=files(id,name)`);
      let folderId=found.files&&found.files[0]&&found.files[0].id;
      if(!folderId){
        const folder=await driveApi(tok,"/drive/v3/files?fields=id",{
          method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({name:"RESearch Shorts",mimeType:"application/vnd.google-apps.folder"}),
        });
        folderId=folder.id;
      }
      setBar(5);toast("Oyge Drive ekata upload wenawa…");
      // Resumable upload: session ekak aran file eka direct Google ekata
      const sess=await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType,size",{
        method:"POST",
        headers:{Authorization:"Bearer "+tok,"Content-Type":"application/json","X-Upload-Content-Type":f.type,"X-Upload-Content-Length":String(f.size)},
        body:JSON.stringify({name:(cap||f.name||"RESearch Short").slice(0,120),parents:[folderId],description:cap.slice(0,300),mimeType:f.type}),
      });
      if(!sess.ok)throw new Error("Drive upload session eka hadanna ba.");
      const sessionUrl=sess.headers.get("Location");
      if(!sessionUrl)throw new Error("Drive upload session eka hadanna ba.");
      const file=await new Promise((res,rej)=>{
        const xhr=new XMLHttpRequest();
        xhr.open("PUT",sessionUrl);
        xhr.setRequestHeader("Content-Type",f.type);
        xhr.upload.onprogress=e=>{if(e.lengthComputable)setBar(5+e.loaded/e.total*85);};
        xhr.onload=()=>{
          let d={};try{d=JSON.parse(xhr.responseText||"{}");}catch(e){}
          if(xhr.status>=200&&xhr.status<300&&d.id)res(d);
          else rej(new Error("Drive upload eka iwara une na. Aye try karanna."));
        };
        xhr.onerror=()=>rej(new Error("Upload වුණේ නැහැ (internet)."));
        xhr.send(f);
      });
      setBar(92);
      // Anith ayata balanna public link permission
      await driveApi(tok,`/drive/v3/files/${encodeURIComponent(file.id)}/permissions`,{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({type:"anyone",role:"reader",allowFileDiscovery:false}),
      });
      setBar(96);
      const reg=await fetch(base+"/shorts/drive/register",{
        method:"POST",
        headers:{"Content-Type":"application/json",Authorization:"Bearer "+tok},
        body:JSON.stringify({fileId:file.id,caption:cap.slice(0,300),type:f.type,size:f.size,channel:driveName}),
      });
      const rd=await reg.json().catch(()=>({}));
      if(!reg.ok)throw new Error(rd.error||"Shorts ekata danna ba una. Video eka oyge Drive eke thiyanawa.");
      setBar(100);
      uploadFile=null;
      window.SV_SHARED_LOADED=false;
      if(window.TT_SIDE)window.TT_SIDE.mode="foryou";
      window.TT_TAB="foryou";
      if(window.rsPhoneCloud)rsPhoneCloud(_ph,{id:file.id},true);activity("Your video was uploaded to your Google Drive and is now visible to everyone");
      closeOverlay();
      renderSV("Upload කළා ✓ Oyge Drive eke save wela, dan hamotama pene.");
    }catch(e){
      if(prog)prog.style.display="none";
      if(window.rsPhoneCloud)rsPhoneCloud(_ph,null,false);toast(e&&e.message?e.message:"Drive upload eka wada kale na.");
    }
  }
  // ---- Video options / music ----
  function currentItem(){
    const sl=document.querySelector(".tt-slide[data-tt-key='"+CSS.escape(window.TT_ACTIVE_KEY||"")+"']");
    const key=sl?sl.dataset.ttKey:null;
    return svLoad().find(it=>igKey(it)===key)||svLoad()[0];
  }
  function openOptions(it){
    if(!it)return;
    showSheet("Options",`
      ${[0.5,1,1.5,2].map(r=>`<button type="button" class="tt-rowbtn" data-speed="${r}">⏩ Playback speed ${r}x</button>`).join("")}
      <button type="button" class="tt-rowbtn" data-opt="mute">🔇 Mute / unmute</button>
      <button type="button" class="tt-rowbtn" data-opt="copy">🔗 Copy link</button>
      <button type="button" class="tt-rowbtn" data-opt="notinterested">🚫 Not interested</button>
      <button type="button" class="tt-rowbtn" data-opt="report">⚠️ Report</button>`);
    const sh=sheet();if(sh)sh.dataset.optKey=igKey(it);
  }
  function openMusic(it){
    const c=creator(it);
    const list=svLoad().filter(x=>creator(x)===c);
    showSheet("♪ original sound · "+(c||"research"),
      `<div class="tt-clist2">${list.map(x=>`<div class="tt-c2"><button type="button" data-full-jump="${esc(igKey(x))}" style="background:none;border:0;color:#fff;cursor:pointer;font-size:14px;text-align:left;padding:0">🎬 ${esc(itemTitle(x))}</button></div>`).join("")}</div>`);
  }
  // ---- Inject rail extras, hide not-interested, inbox badge ----
  let injecting=false;
  function ttFullInject(){
    if(injecting)return;injecting=true;
    try{
      const box=document.getElementById("svBox");if(!box)return;
      const hidden=lsGet("rs_shorts_hidden",[]);
      const shares=lsGet("rs_shorts_shares",{});
      box.querySelectorAll(".tt-slide").forEach(sl=>{
        if(hidden.includes(sl.dataset.ttKey))sl.style.display="none";
        const rail=sl.querySelector(".tt-rail");
        if(rail&&!rail.querySelector(".tt-disc")){
          const act=document.createElement("div");act.className="tt-act";
          act.innerHTML=`<div class="tt-disc">♪</div>`;
          rail.appendChild(act);
          const opt=document.createElement("div");opt.className="tt-act";
          opt.innerHTML=`<button type="button" data-full="options" aria-label="Video options" style="font-size:24px">•••</button>`;
          rail.insertBefore(opt,rail.firstChild.nextSibling);
        }
        const shareBtn=sl.querySelector('[data-tt="share"]');
        if(shareBtn){
          const lab=shareBtn.parentElement.querySelector("small");
          const txt=String(shares[sl.dataset.ttKey]||0);
          if(lab&&lab.textContent!==txt)lab.textContent=txt;
        }
        const saveBtn=sl.querySelector('[data-tt="save"]');
        if(saveBtn){
          const lab=saveBtn.parentElement.querySelector("small");
          const txt=igSet("rs_shorts_saved").has(sl.dataset.ttKey)?"1":"0";
          if(lab&&lab.textContent!==txt)lab.textContent=txt;
        }
      });
      const inboxBtn=box.querySelector('[data-tt="nav-inbox"]');
      if(inboxBtn){
        const unseen=lsGet("rs_shorts_activity",[]).length-(lsGet("rs_shorts_inbox_seen",0)||0);
        let dot=inboxBtn.querySelector(".tt-inbox-dot");
        if(unseen>0&&!dot){dot=document.createElement("span");dot.className="tt-inbox-dot";inboxBtn.appendChild(dot);}
        if(unseen<=0&&dot)dot.remove();
      }
      // More submenu extras
      const sub=box.querySelector(".tt-side-sub");
      if(sub&&!sub.querySelector("[data-full='clearcache']")){
        sub.insertAdjacentHTML("beforeend",
          `<button type="button" data-full="clearcache">🧹 Clear cache / refresh app</button>
           <button type="button" data-full="about">ℹ️ About</button>`);
      }
      // Other-user profile sheet: Message button + followers count
      const ps=box.querySelector(".tt-profile-sheet.open");
      if(ps&&!ps.querySelector("[data-full='message']")){
        const h=ps.querySelector("h4");
        const owner=h?h.textContent.replace(/^@/,""):"";
        const btn=document.createElement("button");
        btn.type="button";btn.className="tt-greybtn";btn.dataset.full="message";btn.textContent="Message";
        btn.style.marginTop="10px";
        const pill=ps.querySelector(".tt-follow-pill");
        if(pill)pill.after(btn);else ps.appendChild(btn);
        const base=svWorkerBase();
        if(base&&owner){
          fetch(base+"/followers?owner="+encodeURIComponent(owner),{cache:"no-cache"})
            .then(r=>r.ok?r.json():null)
            .then(d=>{
              if(!d)return;
              const pc=ps.querySelector(".tt-pcount");
              const n=Math.floor(+d.count);const h2=ps.querySelector("h4");if(pc&&h2&&h2.textContent.replace(/^@/,"")===owner&&Number.isFinite(n)&&n>=0&&!pc.textContent.includes("followers"))pc.textContent+=" · "+n.toLocaleString()+" followers"; /* RS_BANK_FOLLOWERS_ACC7 sheet reused: slow count for previous creator must not append to creator now open */
            }).catch(()=>{});
        }
      }
    }finally{injecting=false;}
  }
  const _renderSVFull=renderSV;
  renderSV=function(msg){_renderSVFull(msg);ttFullInject();};
  if("MutationObserver" in window){
    const mo=new MutationObserver(()=>ttFullInject());
    mo.observe(document.body,{childList:true,subtree:true});
  }
  // Capture-phase routing for TikTok surfaces (before v157/v158 handlers)
  document.addEventListener("click",e=>{
    const panel=document.getElementById("shortsPanel");
    if(!panel||panel.style.display==="none")return;
    const box=document.getElementById("svBox");
    if(!box||!box.contains(e.target))return;
    const jumpEl=e.target.closest("[data-full-jump]");
    if(jumpEl){e.preventDefault();e.stopPropagation();jump(jumpEl.dataset.fullJump);return;}
    const full=e.target.closest("[data-full]");
    if(full){
      const act=full.dataset.full;
      if(act==="ov-close"){closeOverlay();return;}
      if(act==="sheet-close"){closeSheet();return;}
      if(act==="options"){const sl=e.target.closest(".tt-slide");const it=sl?svLoad().find(x=>igKey(x)===sl.dataset.ttKey):currentItem();openOptions(it);return;}
      if(act==="comment-post"){postComment();return;}
      if(act==="upload-post"){postUpload();return;}
      if(act==="upload-drive"){postUploadDrive();return;}
      if(act==="upload-choose"){pickUploadFile();return;}
      if(act==="upload-drive-first"){toast("Mulin video eka thoranna, ita passe Gmail Drive button eka obanna.");pickUploadFile();return;}
      if(act==="profile-save"){
        const prof=Object.assign(lsGet("rs_profile",{}),{name:(document.getElementById("ttProfName")||{}).value||"",bio:(document.getElementById("ttProfBio")||{}).value||""});
        lsSet("rs_profile",prof);if(window.rsProfSync)rsProfSync(false);toast("Profile එක save කළා ✓");openProfile();return;/* RS_SHORTS_PROFILE1 */
      }
      if(act==="profile-login"){closeOverlay();if(typeof openAuthModal==="function")openAuthModal("login");return;}
      if(act==="inbox-messages"){toast("Messages දැනට නැහැ.");return;}
      if(act==="message"){toast("Messages දැනට නැහැ.");return;}
      if(act==="clearcache"){
        (async()=>{
          try{
            if("serviceWorker" in navigator){const regs=await navigator.serviceWorker.getRegistrations();await Promise.all(regs.map(r=>r.unregister()));}
            if(window.caches){const keys=await caches.keys();await Promise.all(keys.map(k=>caches.delete(k)));}
          }catch(err){}
          location.reload();
        })();
        return;
      }
      if(act==="about"){toast("RESearch Shorts · TikTok-style feed");return;}
      return;
    }
    const tab=e.target.closest("[data-search-tab]");
    if(tab){searchTab=tab.dataset.searchTab;openSearch();return;}
    const ptab=e.target.closest("[data-profile-tab]");
    if(ptab){profileTab=ptab.dataset.profileTab;openProfile();return;}
    const like=e.target.closest("[data-comment-like]");
    if(like){
      const id=like.dataset.commentLike;
      const liked=lsGet("rs_comment_likes",[]);
      if(!liked.includes(id)){
        liked.push(id);lsSet("rs_comment_likes",liked);
        const c=commentList.find(x=>x.id===id);
        if(c)c.likes=(c.likes||0)+1;
        const base=svWorkerBase();
        if(base&&!id.startsWith("local-"))fetch(base+"/shorts/comments/like",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key:commentKey,id})}).catch(()=>{});
        renderComments();
      }
      return;
    }
    const reply=e.target.closest("[data-comment-reply]");
    if(reply){
      commentParent=reply.dataset.commentReply;
      const inp=document.getElementById("ttCommentIn");
      if(inp){inp.placeholder="Add reply…";inp.focus();}
      return;
    }
    const del=e.target.closest("[data-comment-del]");
    if(del){
      const id=del.dataset.commentDel;
      commentList=commentList.filter(c=>c.id!==id);
      const all=lsGet("rs_shorts_comments",{});
      if(id.startsWith("local-")){
        const idx=+id.slice(6);
        if(all[commentKey])all[commentKey].splice(idx,1);
        lsSet("rs_shorts_comments",all);
      }
      renderComments();
      return;
    }
    const speed=e.target.closest("[data-speed]");
    if(speed){
      document.querySelectorAll("#svBox video[data-tt-media]").forEach(v=>{v.playbackRate=+speed.dataset.speed;});
      toast("Speed "+speed.dataset.speed+"x");closeSheet();return;
    }
    const opt=e.target.closest("[data-opt]");
    if(opt){
      const key=sheet()&&sheet().dataset.optKey;
      const it=svLoad().find(x=>igKey(x)===key)||currentItem();
      if(opt.dataset.opt==="mute"){
        window.TT_MUTED=!window.TT_MUTED;
        document.querySelectorAll("#svBox video[data-tt-media]").forEach(v=>{v.muted=!!window.TT_MUTED;});
        closeSheet();renderSV();return;
      }
      if(opt.dataset.opt==="copy"){
        try{navigator.clipboard.writeText(itemUrl(it));toast("Link copy කළා ✓");}catch(err){toast(itemUrl(it));}
        closeSheet();return;
      }
      if(opt.dataset.opt==="notinterested"||opt.dataset.opt==="report"){
        const hidden=lsGet("rs_shorts_hidden",[]);
        if(it&&!hidden.includes(igKey(it)))hidden.push(igKey(it));
        lsSet("rs_shorts_hidden",hidden);
        activity(opt.dataset.opt==="report"?"You reported a video":"You hid a video (Not interested)");
        closeSheet();renderSV("Video එක hide කළා.");return;
      }
      return;
    }
    // Surfaces that replace v157/v158 behavior
    const side=e.target.closest("[data-side]");
    const tt=e.target.closest("[data-tt]");
    if(side&&side.dataset.side==="explore"){e.preventDefault();e.stopPropagation();openDiscover();return;}
    if(side&&side.dataset.side==="addlink"){e.preventDefault();e.stopPropagation();openSearch("");return;}
    if(side&&side.dataset.side==="profile"){e.preventDefault();e.stopPropagation();openProfile();return;}
    if(tt&&tt.dataset.tt==="nav-discover"){e.preventDefault();e.stopPropagation();openDiscover();return;}
    if(tt&&tt.dataset.tt==="search"){e.preventDefault();e.stopPropagation();openSearch("");return;}
    if(tt&&tt.dataset.tt==="nav-profile"){e.preventDefault();e.stopPropagation();openProfile();return;}
    if(tt&&tt.dataset.tt==="nav-inbox"){e.preventDefault();e.stopPropagation();openInbox();return;}
    if(tt&&tt.dataset.tt==="share"){
      e.preventDefault();e.stopPropagation();
      const sl=e.target.closest(".tt-slide");
      const it=sl?svLoad().find(x=>igKey(x)===sl.dataset.ttKey):currentItem();
      if(it)openShare(it);
      return;
    }
    if(tt&&tt.dataset.tt==="comment"){
      e.preventDefault();e.stopPropagation();
      const sl=e.target.closest(".tt-slide");
      const it=sl?svLoad().find(x=>igKey(x)===sl.dataset.ttKey):currentItem();
      if(it)openComments(it);
      return;
    }
    const music=e.target.closest(".tt-music");
    if(music){
      const sl=e.target.closest(".tt-slide");
      const it=sl?svLoad().find(x=>igKey(x)===sl.dataset.ttKey):currentItem();
      if(it)openMusic(it);
      return;
    }
    // Activity log for follows (v160 handles the toggle itself)
    const pill=e.target.closest("[data-follow]");
    if(pill&&!lsGet("rs_follows",[]).includes(pill.dataset.follow)){
      setTimeout(()=>activity("You followed @"+pill.dataset.follow),50);
    }
  },true);
  document.addEventListener("contextmenu",e=>{
    const sl=e.target.closest&&e.target.closest(".tt-slide");
    if(!sl)return;
    const panel=document.getElementById("shortsPanel");
    if(!panel||panel.style.display==="none")return;
    e.preventDefault();
    const it=svLoad().find(x=>igKey(x)===sl.dataset.ttKey);
    if(it)openOptions(it);
  });
  ttFullInject();
})();


/* ===== v163: reliable playback + profile opening + TikTok-identical polish ===== */
(function(){
  if(!document.getElementById("ttParityStyle")){
    const st=document.createElement("style");st.id="ttParityStyle";
    st.textContent=`
#shortsPanel{background:#000!important}
.tt-feed{background:#000;color:#fff;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.tt-top{justify-content:center;padding:calc(12px + env(safe-area-inset-top)) 12px 26px}
.tt-top .tt-tabs-c{position:absolute;left:50%;transform:translateX(-50%);display:flex;gap:18px;align-items:center}
.tt-top button{font-size:17px;color:rgba(255,255,255,.75);text-shadow:0 1px 3px rgba(0,0,0,.8)}
.tt-top button.on{color:#fff;border-bottom:3px solid #fff;padding-bottom:3px}
.tt-top .tt-live{font-size:15px;font-weight:700;margin-right:auto}
.tt-top .tt-ic svg{display:block}
.tt-rail{right:6px;bottom:14px;gap:18px}
.tt-rail button{font-size:0;filter:drop-shadow(0 1px 4px rgba(0,0,0,.7))}
.tt-rail button svg{display:block;width:36px;height:36px}
.tt-rail small{font-size:12px;font-weight:600}
.tt-rail .tt-ava{width:48px;height:48px}
.tt-cap{left:12px;right:78px;bottom:16px}
.tt-cap .tt-user{font-size:17px;font-weight:800;display:flex;align-items:center;flex-wrap:wrap;gap:2px}
.tt-cap .tt-title{font-size:15px}
.tt-cap .tt-music{font-size:14px;display:flex;align-items:center;gap:6px}
.tt-prog{height:16px}
.tt-prog i{height:3px;margin-top:13px;background:#fe2c55}
.tt-playbtn{position:absolute;inset:0;z-index:4;display:none;align-items:center;justify-content:center;background:none;border:0;cursor:pointer}
.tt-playbtn.show{display:flex}
.tt-playbtn span{width:76px;height:76px;border-radius:50%;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center}
.tt-nav{background:#000;border-top:1px solid rgba(255,255,255,.12);align-items:flex-end}
.tt-nav button{color:rgba(255,255,255,.6);font-size:10px;gap:3px;padding:6px 0 calc(7px + env(safe-area-inset-bottom))}
.tt-nav button.on{color:#fff}
.tt-nav button svg{display:block;width:26px;height:26px}
.tt-nav .tt-plus{margin-bottom:2px}
.tt-sheet,.tt-sheet2,.tt-profile-sheet{background:#161616;border-radius:14px 14px 0 0}
.tt-sheet:before,.tt-sheet2:before,.tt-profile-sheet:before{content:"";display:block;width:36px;height:4px;border-radius:99px;background:rgba(255,255,255,.3);margin:8px auto 2px;flex:none}
.tt-overlay{background:#000}
.tt-ov-head b{font-size:17px;text-align:center}
.tt-grid{gap:2px}
.tt-grid button{aspect-ratio:3/4;background:#1c1c1c}
.tt-grid .tt-gt{font-size:11px}
.tt-grid .tt-gplay{font-size:15px;align-items:flex-end;justify-content:flex-start;padding:6px;text-shadow:0 1px 3px #000}
.tt-profile-head .tt-ava{width:96px;height:96px}
.tt-stats b{font-size:18px}
.tt-stats span{color:rgba(255,255,255,.6)}
#shortsPanel button,#shortsPanel .tt-ava,#shortsPanel .tt-user{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.tt-nav button{min-height:52px}
.tt-rail button{padding:6px;min-width:44px;min-height:44px}
.tt-cap .tt-user{pointer-events:auto;cursor:pointer}
.tt-stats div{cursor:pointer;padding:6px 10px;min-height:44px}
.tt-suggest .tt-ava,.tt-suggest .tt-sname{cursor:pointer}
`;
    document.head.appendChild(st);
  }
  const SVG={
    heart:f=>`<svg viewBox="0 0 24 24" fill="${f?"#fe2c55":"#fff"}" aria-hidden="true"><path d="M12 21s-7.5-4.9-10-9.3C.4 8.6 2.3 5 5.7 5c2 0 3.4 1.1 4.3 2.4h4C15 6.1 16.4 5 18.3 5c3.4 0 5.3 3.6 3.7 6.7C19.5 16.1 12 21 12 21z" transform="scale(.92) translate(1,0)"/></svg>`,
    comment:`<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12 3C6.5 3 2 6.9 2 11.7c0 2.7 1.5 5.1 3.8 6.6-.2 1.2-.7 2.6-1.6 3.7 2-.3 4-1.2 5.3-2.2.8.2 1.6.3 2.5.3 5.5 0 10-3.9 10-8.7S17.5 3 12 3z"/></svg>`,
    bookmark:f=>`<svg viewBox="0 0 24 24" fill="${f?"#face15":"#fff"}" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.2L5 21V4a1 1 0 0 1 1-1z"/></svg>`,
    share:`<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M13 5.5V3l8 7-8 7v-2.5c-5 0-8.5 1.6-11 5 1-6.5 4.5-11 11-11z" transform="scale(-1,1) translate(-24,0)"/></svg>`,
    home:`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3l9 8h-3v9a1 1 0 0 1-1 1h-4v-6H11v6H7a1 1 0 0 1-1-1v-9H3z"/></svg>`,
    compass:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="16 8 13.5 13.5 8 16 10.5 10.5" fill="currentColor" stroke="none"/></svg>`,
    inbox:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    profile:`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1z"/></svg>`,
    search:`<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>`,
    play:`<svg width="34" height="34" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>`,
    note:`<svg width="15" height="15" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M9 18V6l10-2v11.5a3.5 3.5 0 1 1-2-3.16V7L11 8.6V18a3.5 3.5 0 1 1-2-3.16z" transform="translate(0,1)"/></svg>`
  };
  function panelOpen(){const p=document.getElementById("shortsPanel");return p&&p.style.display!=="none";}
  function activeSlide(){
    const box=document.getElementById("svBox");if(!box)return null;
    const slides=[...box.querySelectorAll(".tt-slide")].filter(sl=>sl.style.display!=="none");
    return slides.find(sl=>sl.dataset.ttKey===window.TT_ACTIVE_KEY)||slides[0]||null;
  }
  function tryPlay(v){
    if(!v)return;
    v.muted=window.TT_MUTED!==false?true:v.muted;
    if(window.TT_MUTED)v.muted=true;
    v.playsInline=true;
    try{const p=v.play();if(p&&p.catch)p.catch(()=>showPlayBtn(v));}catch(e){showPlayBtn(v);}
  }
  function showPlayBtn(v){
    const sl=v.closest(".tt-slide");if(!sl)return;
    const b=sl.querySelector(".tt-playbtn");if(b)b.classList.add("show");
  }
  function setupVideos(){
    const box=document.getElementById("svBox");if(!box||!panelOpen())return;
    const act=activeSlide();
    box.querySelectorAll(".tt-slide").forEach(sl=>{
      const v=sl.querySelector("video[data-tt-media]");
      if(!v)return;
      v.muted=!!window.TT_MUTED;
      v.playsInline=true;
      v.setAttribute("playsinline","");v.setAttribute("webkit-playsinline","");
      v.setAttribute("loop","");
      if(window.TT_MUTED)v.setAttribute("muted","");
      const isAct=sl===act;
      v.preload=isAct?"auto":"metadata";
      if(!sl.querySelector(".tt-playbtn")){
        const b=document.createElement("button");
        b.type="button";b.className="tt-playbtn";b.setAttribute("aria-label","Play video");
        b.innerHTML=`<span>${SVG.play}</span>`;
        b.addEventListener("click",e=>{
          e.stopPropagation();
          b.classList.remove("show");
          v.muted=!!window.TT_MUTED;v.playsInline=true;
          const p=v.play();if(p&&p.catch)p.catch(()=>b.classList.add("show"));
        });
        sl.appendChild(b);
      }
      if(!v.dataset.ttPlayBound){
        v.dataset.ttPlayBound="1";
        v.addEventListener("playing",()=>{const b=sl.querySelector(".tt-playbtn");if(b)b.classList.remove("show");});
        v.addEventListener("pause",()=>{if(sl===activeSlide()&&panelOpen())showPlayBtn(v);});
        v.addEventListener("canplay",()=>{if(sl===activeSlide()&&v.paused&&!v.dataset.userPaused)tryPlay(v);});
        v.addEventListener("error",()=>showPlayBtn(v),true);
      }
      if(isAct){if(v.paused&&!v.dataset.userPaused)tryPlay(v);}
      else if(!v.paused)v.pause();
    });
  }
  let parityBusy=false;
  function parity(){
    if(parityBusy)return;parityBusy=true;
    try{
      const box=document.getElementById("svBox");if(!box)return;
      // Rail: SVG icons, TikTok order, hide mute/AI (in options/More instead)
      box.querySelectorAll(".tt-slide").forEach(sl=>{
        const rail=sl.querySelector(".tt-rail");if(!rail)return;
        const setIcon=(sel,html)=>{const b=rail.querySelector(sel);if(b&&!b.querySelector("svg"))b.innerHTML=html;};
        const like=rail.querySelector('[data-tt="like"]');
        if(like&&!like.querySelector("svg"))like.innerHTML=SVG.heart(like.getAttribute("aria-pressed")==="true");
        setIcon('[data-tt="comment"]',SVG.comment);
        const save=rail.querySelector('[data-tt="save"]');
        if(save&&!save.querySelector("svg"))save.innerHTML=SVG.bookmark(save.getAttribute("aria-pressed")==="true");
        setIcon('[data-tt="share"]',SVG.share);
        rail.querySelectorAll('[data-tt="mute"],[data-ig="ai"]').forEach(b=>{const a=b.closest(".tt-act");if(a)a.style.display="none";});
        const userRow=sl.querySelector(".tt-cap .tt-user");
        if(userRow&&!userRow.dataset.profileTouch)userRow.dataset.profileTouch="1";
        const music=sl.querySelector(".tt-music");
        if(music&&!music.querySelector("svg"))music.insertAdjacentHTML("afterbegin",SVG.note);
      });
      // Bottom nav: TikTok icons/labels
      const navIcons={"nav-home":SVG.home,"nav-discover":SVG.compass,"nav-inbox":SVG.inbox,"nav-profile":SVG.profile};
      box.querySelectorAll(".tt-nav button").forEach(b=>{
        const ic=navIcons[b.dataset.tt];
        if(ic&&!b.querySelector("svg")){
          const label=b.textContent.replace(/[^\x00-\x7F]/g,"").trim();
          b.innerHTML=ic+`<span>${esc(label)}</span>`;
        }
        if(b.dataset.tt==="upload"){
          [...b.childNodes].forEach(n=>{if(n.nodeType===3&&n.textContent.trim())n.remove();});
        }
      });
      // Top bar: LIVE left, Following|For You centered, search right
      const top=box.querySelector(".tt-top");
      if(top&&!top.querySelector(".tt-tabs-c")){
        const f=top.querySelector('[data-tt="tab-following"]'),y=top.querySelector('[data-tt="tab-foryou"]');
        const wrap=document.createElement("span");wrap.className="tt-tabs-c";
        if(f)wrap.appendChild(f);if(y)wrap.appendChild(y);
        const live=document.createElement("button");
        live.type="button";live.className="tt-live";live.dataset.side="live";live.textContent="LIVE";
        const burger=top.querySelector(".tt-burger");
        if(burger)burger.after(live);else top.insertBefore(live,top.firstChild);
        top.appendChild(wrap);
        const search=top.querySelector('[data-tt="search"]');
        if(search&&!search.querySelector("svg"))search.innerHTML=SVG.search;
      }
    }finally{parityBusy=false;}
  }
  const _renderSVParity=renderSV;
  renderSV=function(msg){
    _renderSVParity(msg);
    parity();
    requestAnimationFrame(()=>{parity();setupVideos();});
    setTimeout(setupVideos,350);
  };
  if("MutationObserver" in window){
    const mo=new MutationObserver(()=>{parity();});
    mo.observe(document.body,{childList:true,subtree:true});
  }
  // Track user pause so autoplay retry doesn't fight it; any tap retries play.
  document.addEventListener("click",e=>{
    if(!panelOpen())return;
    const sl=e.target.closest&&e.target.closest(".tt-slide");
    if(sl&&!e.target.closest(".tt-rail,.tt-cap,.tt-playbtn")){
      const v=sl.querySelector("video[data-tt-media]");
      if(v)setTimeout(()=>{if(v.paused)v.dataset.userPaused="1";else delete v.dataset.userPaused;},320);
    }
    // Profile touch targets: caption @username, search user row, stats.
    const userRow=e.target.closest&&e.target.closest(".tt-cap .tt-user");
    if(userRow&&!e.target.closest("[data-follow]")){
      const sl2=userRow.closest(".tt-slide");
      const ava=sl2&&sl2.querySelector("[data-follow-avatar]");
      if(ava){ava.click();return;}
    }
    const srow=e.target.closest&&e.target.closest(".tt-suggest");
    if(srow&&!e.target.closest("[data-follow]")){
      const name=(srow.querySelector(".tt-sname")||{}).textContent||"";
      const owner=name.replace(/^@/,"").split("\n")[0].trim();
      const ava=[...document.querySelectorAll("[data-follow-avatar]")].find(a=>a.dataset.followAvatar===owner);
      if(ava){ava.click();return;}
    }
    const stat=e.target.closest&&e.target.closest(".tt-stats div");
    if(stat){
      const label=(stat.querySelector("span")||{}).textContent||"";
      if(label==="Following"||label==="Followers"){
        const feed=document.querySelector("#svBox .tt-feed");
        let sh=feed&&feed.querySelector(".tt-sheet2");
        if(feed&&!sh){sh=document.createElement("div");sh.className="tt-sheet2";feed.appendChild(sh);}
        if(sh){
          let follows=[];try{const seen=new Set();for(const x of JSON.parse(localStorage.getItem("rs_follows")||"[]")){if(typeof x!=="string")continue;const id=x.trim().replace(/^@/,"");if(!id||seen.has(id.toLowerCase()))continue;seen.add(id.toLowerCase());follows.push(id);}}catch(err){} /* RS_BANK_FOLLOWERS_ACC6 */
          const count=(document.getElementById("ttFollowersCount")||{}).textContent||"0";
          sh.innerHTML=`<button type="button" class="tt-x" data-full="sheet-close" aria-label="Close">✕</button><h4>${label}</h4><div class="tt-clist2">${label==="Following"?(follows.length?follows.map(f=>`<div class="tt-c2"><b>@${esc(f)}</b></div>`).join(""):`<div class="tt-c2" style="color:#aaa">Not following anyone yet</div>`):`<div class="tt-c2"><b>${esc(count)}</b> followers</div>`}</div>`;
          sh.classList.add("open");
        }
        return;
      }
    }
    // Close sidebar drawer/backdrop whenever a surface opens over the feed,
    // so Profile/Discover/Search are never hidden underneath it.
    if(e.target.closest&&e.target.closest('[data-side="profile"],[data-side="explore"],[data-side="addlink"],[data-tt="nav-profile"],[data-tt="nav-discover"],[data-tt="nav-inbox"],[data-tt="search"]')){
      if(window.TT_SIDE)window.TT_SIDE.drawer=false;
      document.querySelectorAll("#svBox .tt-side.open,#svBox .tt-backdrop.open").forEach(el=>el.classList.remove("open"));
    }
  },true);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)setupVideos();});
  // Swipe: play the slide that settles into view, pause the rest.
  let io=null;
  function observeSlides(){
    const box=document.getElementById("svBox");if(!box||!("IntersectionObserver" in window))return;
    const scroller=box.querySelector(".tt-scroll");if(!scroller)return;
    if(io)io.disconnect();
    io=new IntersectionObserver(es=>{
      es.forEach(en=>{
        if(en.isIntersecting&&en.intersectionRatio>=0.6){
          window.TT_ACTIVE_KEY=en.target.dataset.ttKey;
          setupVideos();
        }
      });
    },{root:scroller,threshold:[0.6]});
    box.querySelectorAll(".tt-slide").forEach(sl=>io.observe(sl));
  }
  const _renderSVObs=renderSV;
  renderSV=function(msg){_renderSVObs(msg);requestAnimationFrame(observeSlides);};
  parity();
})();


/* ===== v164: Shorts panel must NEVER be a black screen =====
   Root cause: the layered renderSV chain (v157-v163) was unguarded and
   trusted persisted localStorage shapes. One bad entry (e.g. a null in
   rs_shorts_local, an object instead of an array in rs_shorts_hidden)
   threw before box.innerHTML was painted, leaving the fixed black panel
   with no tabs, no nav, no way out. Stale mode/search/hidden state could
   also leave zero visible slides. This layer sanitizes persisted state,
   paints a TikTok shell immediately on open, guards every render with a
   fallback + retry, and resets stale filters that yield an empty feed. */
(function(){
  if(!document.getElementById("ttGuardStyle")){
    const st=document.createElement("style");st.id="ttGuardStyle";
    st.textContent=`
#shortsPanel{position:fixed;inset:0;height:100vh;height:100dvh;background:#000;overflow:hidden}
#shortsSlot{height:100%;margin:0!important}
#svBox{height:100%;margin:0!important;display:flex}
.tt-feed{height:100%;min-height:0;flex:1;min-width:0}
.tt-scroll{min-height:0}
.tt-guard{height:100%;display:flex;flex-direction:column;background:#000;color:#fff;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.tt-guard .tt-guard-mid{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;padding:28px}
.tt-guard .tt-big{font-size:64px}
.tt-guard p{margin:0;font-size:16px;font-weight:700;line-height:1.5}
.tt-guard .tt-spin{width:44px;height:44px;border-radius:50%;border:4px solid rgba(255,255,255,.2);border-top-color:#fe2c55;animation:ttGuardSpin .8s linear infinite}
@keyframes ttGuardSpin{to{transform:rotate(360deg)}}
.tt-guard button.tt-redbtn{background:#fe2c55;color:#fff;border:0;border-radius:4px;padding:13px 34px;font-size:16px;font-weight:800;cursor:pointer}
.tt-guard button.tt-greybtn{background:#262626;color:#fff;border:0;border-radius:4px;padding:13px 26px;font-size:15px;font-weight:700;cursor:pointer}
.tt-empty .tt-resetbtn,.tt-side-empty .tt-resetbtn,.tt-clean-empty .tt-resetbtn{background:#262626;color:#fff;border:0;border-radius:4px;padding:12px 26px;font-size:15px;font-weight:700;cursor:pointer}
`;
    document.head.appendChild(st);
  }

  // --- 1. Sanitize persisted Shorts state (bad shapes crashed the render) ---
  function lsJSON(k){try{return JSON.parse(localStorage.getItem(k)||"null");}catch(e){return null;}}
  function lsFix(k,val){try{localStorage.setItem(k,JSON.stringify(val));}catch(e){}}
  function sanitize(){
    const local=lsJSON("rs_shorts_local");
    if(local!==null){
      const clean=(Array.isArray(local)?local:[]).filter(x=>x&&typeof x==="object"&&typeof x.p==="string"&&x.id!=null&&String(x.id)!=="");
      if(JSON.stringify(clean)!==JSON.stringify(local))lsFix("rs_shorts_local",clean);
    }
    ["rs_shorts_likes","rs_shorts_saved","rs_shorts_hidden","rs_follows","rs_shorts_activity","rs_comment_likes"].forEach(k=>{
      const v=lsJSON(k);
      if(v!==null&&!Array.isArray(v))lsFix(k,[]);
    });
    ["rs_shorts_comments","rs_shorts_shares","rs_profile"].forEach(k=>{
      const v=lsJSON(k);
      if(v!==null&&(typeof v!=="object"||Array.isArray(v)))lsFix(k,{});
    });
    if(Array.isArray(window.SV_SHARED)){
      window.SV_SHARED=window.SV_SHARED.filter(x=>x&&typeof x==="object"&&x.p&&x.id!=null);
    }
  }
  sanitize();

  // Belt and braces: svLoad itself only ever returns well-formed items.
  if(typeof svLoad==="function"){
    const _svLoadGuard=svLoad;
    svLoad=function(){
      let list=[];
      try{list=_svLoadGuard()||[];}catch(e){list=[];}
      return (Array.isArray(list)?list:[]).filter(x=>x&&typeof x==="object"&&typeof x.p==="string"&&x.id!=null&&String(x.id)!=="");
    };
  }

  // --- 2. TikTok shell painted immediately, so open is never black ---
  function shellHTML(mid){
    return `<div class="tt-guard">
      <div class="tt-top" style="position:relative">
        <button type="button" data-guard="foryou">Following</button>
        <button type="button" class="on" data-guard="foryou">For You</button>
        <span class="tt-sp"></span>
        <button type="button" class="tt-ic" data-guard="close" aria-label="Close shorts">✕</button>
      </div>
      <div class="tt-guard-mid">${mid}</div>
      <nav class="tt-nav" aria-label="Shorts navigation">
        <button type="button" class="on" data-guard="foryou"><span>Home</span></button>
        <button type="button" data-guard="foryou"><span>Discover</span></button>
        <button type="button" data-guard="upload" aria-label="Upload a video or photo"><span class="tt-plus"><span>+</span></span></button>
        <button type="button" data-guard="foryou"><span>Inbox</span></button>
        <button type="button" data-guard="foryou"><span>Profile</span></button>
      </nav>
    </div>`;
  }
  function paintShell(kind){
    const slot=document.getElementById("shortsSlot");if(!slot)return;
    let box=document.getElementById("svBox");
    if(!box){box=document.createElement("div");box.id="svBox";slot.insertBefore(box,slot.firstChild);}
    if(box.querySelector(".tt-feed"))return; // real UI already there
    box.innerHTML=shellHTML(kind==="error"
      ?`<div class="tt-big">🎬</div><p>Shorts load වුණේ නැහැ.</p>
        <button type="button" class="tt-redbtn" data-guard="retry">Retry</button>
        <button type="button" class="tt-greybtn" data-guard="upload">Upload</button>`
      :`<div class="tt-spin" aria-label="Loading"></div><p>Loading…</p>`);
  }

  function resetStale(){
    if(window.TT_SIDE){window.TT_SIDE.mode="foryou";window.TT_SIDE.q="";window.TT_SIDE.drawer=false;}
    window.TT_TAB="foryou";window.TT_ACTIVE_KEY=null;
  }
  function visibleSlides(box){
    return [...box.querySelectorAll(".tt-slide")].filter(sl=>sl.style.display!=="none").length;
  }
  // After a render: if stale mode/search/hidden left zero visible slides
  // while videos exist, reset to For You once and re-render. Also make
  // sure empty states always offer a way back (For You / show all).
  let fixing=false;
  function ensureVisible(){
    if(fixing)return;
    const box=document.getElementById("svBox");if(!box)return;
    const panel=document.getElementById("shortsPanel");
    if(!panel||panel.style.display==="none")return;
    if(!box.querySelector(".tt-feed")){paintShell("error");return;}
    const total=box.querySelectorAll(".tt-slide").length;
    if(total>0&&visibleSlides(box)===0){
      const side=window.TT_SIDE||{};
      // Only reset stale filters on open: a deliberate Following/LIVE tap
      // inside Shorts must keep its (visible) empty state.
      const stale=window.__ttOpening&&((side.mode&&side.mode!=="foryou")||(side.q&&side.q.trim())||window.TT_TAB==="following");
      fixing=true;
      try{
        if(stale){resetStale();renderSV();}
        else{
          // Everything is hidden via Not interested: offer a way back.
          const scroller=box.querySelector(".tt-scroll");
          if(scroller&&!scroller.querySelector("[data-guard='showall']")){
            const empty=document.createElement("div");
            empty.className="tt-clean-empty";
            empty.innerHTML=`<div class="tt-big">🎬</div><p>No videos yet</p>
              <button type="button" data-tt="upload">Upload</button>
              <button type="button" class="tt-resetbtn" data-guard="showall">Show all videos</button>`;
            scroller.appendChild(empty);
          }
        }
      }finally{fixing=false;}
      return;
    }
    if(total===0){
      // Still loading the shared list? Say so instead of "No videos yet",
      // and re-check shortly in case the fetch failed silently.
      const empty=box.querySelector(".tt-empty,.tt-clean-empty");
      if(empty&&!window.SV_SHARED&&typeof svWorkerBase==="function"&&svWorkerBase()){
        const p=empty.querySelector("p");
        if(p&&p.textContent.includes("No videos yet")){
          p.textContent="Loading…";
          setTimeout(()=>{
            const b2=document.getElementById("svBox");
            const p2=b2&&b2.querySelector(".tt-empty p,.tt-clean-empty p");
            if(p2&&p2.textContent==="Loading…"&&!window.SV_SHARED){
              window.SV_SHARED_LOADED=false;
              renderSV();
            }
          },4000);
        }
      }
      // Empty state always gets a For You way back.
      box.querySelectorAll(".tt-empty,.tt-side-empty,.tt-clean-empty").forEach(el=>{
        if(el.style.display!=="none"&&!el.querySelector("[data-guard='foryou']")){
          const b=document.createElement("button");
          b.type="button";b.className="tt-resetbtn";b.dataset.guard="foryou";b.textContent="For You";
          el.appendChild(b);
        }
      });
    }
  }

  // --- 3. Guard every render: a throw becomes shell + retry, never black ---
  const _renderSVGuard=renderSV;
  renderSV=function(msg){
    sanitize();
    try{
      _renderSVGuard(msg);
    }catch(e){
      try{console.warn("Shorts render failed, showing fallback",e);}catch(_){}
      const box=document.getElementById("svBox");
      if(box)box.innerHTML="";
      paintShell("error");
      return;
    }
    ensureVisible();
  };

  // --- 4. Open: shell first, drawer closed, watchdog verifies real UI ---
  const _openShortsPanelGuard=openShortsPanel;
  openShortsPanel=function(){
    sanitize();
    if(window.TT_SIDE)window.TT_SIDE.drawer=false;
    let panel=document.getElementById("shortsPanel");
    if(!panel){
      panel=document.createElement("div");
      panel.id="shortsPanel";
      panel.setAttribute("role","dialog");
      panel.setAttribute("aria-label","Shorts");
      panel.style.cssText="position:fixed;inset:0;z-index:9000;background:#000;overflow:hidden";
      panel.innerHTML='<div id="shortsSlot"></div>';
      document.body.appendChild(panel);
    }
    panel.style.display="block";
    window.__ttOpening=true;
    paintShell("loading");
    try{
      _openShortsPanelGuard();
    }catch(e){
      try{console.warn("Shorts open failed, showing fallback",e);}catch(_){}
      paintShell("error");
    }
    ensureVisible();
    window.__ttOpening=false;
    setTimeout(ensureVisible,600);
  };

  document.addEventListener("click",e=>{
    const b=e.target.closest&&e.target.closest("[data-guard]");
    if(!b)return;
    const act=b.dataset.guard;
    if(act==="close"){closeShortsPanel();return;}
    if(act==="upload"){if(typeof svPickFile==="function")svPickFile();return;}
    if(act==="showall"){
      try{localStorage.setItem("rs_shorts_hidden","[]");}catch(err){}
      resetStale();renderSV();return;
    }
    if(act==="retry"){
      window.SV_SHARED_LOADED=false;
      const box=document.getElementById("svBox");if(box)box.innerHTML="";
      paintShell("loading");
      renderSV();
      setTimeout(ensureVisible,600);
      return;
    }
    if(act==="foryou"){resetStale();renderSV();return;}
  },true);
})();


/* ===== v165: Shorts slot must be VISIBLE (the real black-screen cause) =====
   v157 hid "#shortsPanel>div:first-child" (the old header div). Since v162
   the panel's only child is #shortsSlot, so that rule hid the ENTIRE feed:
   panel painted, dialog present, but slot computed display:none = solid
   black in a real browser, while textContent-based jsdom checks passed.
   The v157 rule is fixed above; this layer also pins slot/box visibility
   so no future layer can hide the feed again. */
(function(){
  if(!document.getElementById("ttVisibleStyle")){
    const st=document.createElement("style");st.id="ttVisibleStyle";
    st.textContent=`
#shortsPanel>#shortsSlot{display:block!important;height:100%}
#shortsSlot>#svBox{display:flex!important;height:100%}
`;
    document.head.appendChild(st);
  }
})();


/* ===== v166: bottom bar on EVERY screen + ?shorts=1 deep link + visibility pins =====
   Madusara: the bottom bar (Home, Shorts, Discover, Cricket, Travel,
   Settings) must show on any screen size, not only phones — on desktop
   there was no Shorts entry at all. Also: deep link ?shorts=1 / #shorts
   auto-opens the panel so anyone can verify directly; the whole panel
   chain is pinned visible (display/opacity/visibility/height) and the
   panel height is set in px from innerHeight, so no dvh/height-chain
   quirk on a real phone can leave a black screen; SW updates are
   checked on load/return/periodically and reload once per update
   (the v159 reload guard was a fixed session key, so later updates in
   the same session never reloaded onto the new code). */
(function(){
  if(!document.getElementById("ttEverywhereStyle")){
    const st=document.createElement("style");st.id="ttEverywhereStyle";
    st.textContent=`
/* Bottom bar: every screen size. Mobile keeps the existing full-width bar;
   wider screens get the same bar as a centered column that floats above
   the page, with body padding so it never covers content. */
.bnav{display:flex!important}
@media(min-width:721px){
  body{padding-bottom:104px}
  .bnav{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;width:min(620px,calc(100vw - 32px));z-index:65;background:var(--card,#fff);border:1px solid var(--bd,#ddd);border-radius:20px;box-shadow:0 10px 34px rgba(0,0,0,.18);padding:6px}
  .bn{flex:1;background:none;border:0;color:var(--mu,#666);display:flex;flex-direction:column;align-items:center;gap:2px;font-size:12px;min-height:54px;cursor:pointer;border-radius:14px;font-family:inherit}
  .bn .bi{font-size:20px;line-height:1}
  .bn:hover{background:rgba(127,127,127,.12)}
  .bn.on{color:var(--ac,#d81b60);font-weight:700}
  .pwab{bottom:104px}
}
/* Panel chain pinned visible: nothing in any layer may fade, hide,
   shrink or shift the feed off-screen while the panel is open. */
#shortsPanel{position:fixed!important;inset:0;z-index:9000!important;opacity:1!important;visibility:visible!important;transform:none!important;pointer-events:auto!important}
#shortsPanel>#shortsSlot{display:block!important;height:100%!important;opacity:1!important;visibility:visible!important}
#shortsSlot>#svBox{display:flex!important;height:100%!important;opacity:1!important;visibility:visible!important}
#svBox .tt-feed{height:100%!important;min-height:0;opacity:1!important;visibility:visible!important;color:#fff}
#svBox .tt-scroll{flex:1;min-height:0;opacity:1!important;visibility:visible!important}
#svBox .tt-slide{height:100%;min-height:100%;opacity:1!important;visibility:visible!important}
#svBox .tt-top,#svBox .tt-nav{opacity:1!important;visibility:visible!important;color:#fff}
#svBox .tt-backdrop:not(.open){opacity:0!important;pointer-events:none!important}
`;
    document.head.appendChild(st);
  }

  // Real px height for the panel: kills any 100dvh / %-chain collapse
  // (older iOS Safari, in-app webviews) that could leave a black box.
  function fixPanelHeight(){
    const panel=document.getElementById("shortsPanel");
    if(!panel||panel.style.display==="none")return;
    const h=(window.visualViewport&&window.visualViewport.height)||window.innerHeight;
    const px=Math.round(h);
    if(px>0&&Math.abs((parseFloat(panel.style.height)||0)-px)>1)panel.style.height=px+"px";
  }
  const _openV166=openShortsPanel;
  openShortsPanel=function(){
    _openV166.apply(this,arguments);
    fixPanelHeight();
    setTimeout(fixPanelHeight,350);
  };
  let fixRaf=0;const fixSoon=()=>{if(!fixRaf)fixRaf=requestAnimationFrame(()=>{fixRaf=0;fixPanelHeight();});};
  window.addEventListener("resize",fixSoon,{passive:true});
  window.addEventListener("orientationchange",()=>setTimeout(fixPanelHeight,250));
  if(window.visualViewport)window.visualViewport.addEventListener("resize",fixSoon,{passive:true});

  // Deep link: ?shorts=1 or #shorts opens the panel on load (and when the
  // hash is set later), so the feed can be verified directly on any device.
  function wantsShorts(){
    try{
      if(new URLSearchParams(location.search).get("shorts")==="1")return true;
    }catch(e){}
    return location.hash==="#shorts";
  }
  function maybeOpenShorts(){
    if(!wantsShorts())return;
    try{openShortsPanel();}catch(e){}
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(maybeOpenShorts,300));
  else setTimeout(maybeOpenShorts,300);
  window.addEventListener("hashchange",maybeOpenShorts);
  // Closing clears the deep link so a reload does not reopen the panel.
  const _closeV166=closeShortsPanel;
  closeShortsPanel=function(){
    _closeV166.apply(this,arguments);
    try{
      if(location.hash==="#shorts"||new URLSearchParams(location.search).get("shorts")==="1"){
        const u=new URL(location.href);
        u.searchParams.delete("shorts");
        if(u.hash==="#shorts")u.hash="";
        history.replaceState(null,"",u.pathname+u.search+u.hash);
      }
    }catch(e){}
  };

  // Cache freshness: re-register bypassing HTTP cache for sw.js, check for
  // updates on load, when the tab returns, and every 30 minutes; reload
  // once when a NEW worker takes control (timestamp guard, not a fixed
  // session key, so every release can land in the same session).
  if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol)){
    const hadController=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange",()=>{
      if(!hadController)return;
      try{
        const last=Number(sessionStorage.getItem("rs_sw_reloaded_at")||0);
        if(Date.now()-last<15000)return;
        sessionStorage.setItem("rs_sw_reloaded_at",String(Date.now()));
      }catch(e){return;}
      const busy=()=>{try{const vis=id=>{const e=document.getElementById(id);return e&&getComputedStyle(e).display!=="none"&&e.getAttribute("aria-hidden")!=="true"};return vis("shortsPanel")||vis("rsReader")||vis("javesPanel")}catch(e){return false}};
      if(busy()){const t=setInterval(()=>{if(!busy()){clearInterval(t);location.reload()}},2000);return;}
      location.reload();
    });
    const checkUpdate=()=>{
      navigator.serviceWorker.register("sw.js",{updateViaCache:"none"})
        .then(r=>r&&r.update()).catch(()=>{});
    };
    window.addEventListener("load",checkUpdate);
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkUpdate();});
    setInterval(checkUpdate,30*60*1000);
  }
})();

/* ===== v167: Shorts media cache-bust + playback error recovery =====
   Existing phones may hold the old invalid-206 media response in HTTP
   cache (max-age=86400) and/or a video element stuck in error state, so
   Shorts still won't play for them although the server is fixed and a
   fresh browser plays fine. Feed/grid srcs are built versioned (?mv=2,
   see svMediaUrl); this layer also rewrites any other /shorts/media/
   src that slips through unversioned, and retries a failed/stalled
   active video once with a cache-busted URL before showing ▶. Tapping
   ▶ on a broken video forces reload+play instead of play() on a dead
   element. */
(function(){
  function bust(url){
    if(!url||!url.includes("/shorts/media/"))return url;
    let u=url;
    if(!/[?&]mv=/.test(u))u+=(u.includes("?")?"&":"?")+"mv=2";
    return u;
  }
  function rewriteSrcs(root){
    (root||document).querySelectorAll("#svBox video[src],#svBox img[src]").forEach(el=>{
      const src=el.getAttribute("src")||"";
      if(src.includes("/shorts/media/")&&!/[?&]mv=/.test(src))el.setAttribute("src",bust(src));
    });
  }
  function panelOpen(){const p=document.getElementById("shortsPanel");return p&&p.style.display!=="none";}
  function isActive(v){
    const sl=v.closest(".tt-slide");if(!sl)return false;
    if(window.TT_ACTIVE_KEY)return sl.dataset.ttKey===window.TT_ACTIVE_KEY;
    const box=document.getElementById("svBox");
    const first=box&&[...box.querySelectorAll(".tt-slide")].find(x=>x.style.display!=="none");
    return sl===first;
  }
  function showBtn(v,show){
    const sl=v.closest(".tt-slide");const b=sl&&sl.querySelector(".tt-playbtn");
    if(b)b.classList.toggle("show",!!show);
  }
  function retry(v,force){
    if(!v||v.dataset.userPaused&&!force)return false;
    if(!force&&v.dataset.mvRetry)return false;
    v.dataset.mvRetry="1";
    const cur=v.getAttribute("src")||v.currentSrc||"";
    if(!cur.includes("/shorts/media/"))return false;
    const base=bust(cur).replace(/([?&])r=\d+&?/,"$1").replace(/[?&]$/,"");
    const fresh=base+(base.includes("?")?"&":"?")+"r="+Date.now();
    const t=v.currentTime||0;
    showBtn(v,false);
    v.setAttribute("src",fresh);
    try{v.load();}catch(e){}
    if(t>1)v.addEventListener("loadedmetadata",()=>{try{v.currentTime=t;}catch(e){}},{once:true});
    if(isActive(v)||force){
      v.muted=window.TT_MUTED!==false?true:v.muted;
      v.playsInline=true;
      try{const p=v.play();if(p&&p.catch)p.catch(()=>showBtn(v,true));}catch(e){showBtn(v,true);}
    }
    return true;
  }
  // Error on a media element: one silent cache-busted retry first;
  // ▶ only if that also fails. Capture phase: error doesn't bubble.
  document.addEventListener("error",e=>{
    const v=e.target;
    if(!v||v.tagName!=="VIDEO"||!v.closest||!v.closest("#svBox"))return;
    if(!v.dataset.mvRetry&&retry(v,false)){
      // v163's own error listener shows ▶ after this capture handler;
      // hide it again once that has run — retry is already in flight.
      setTimeout(()=>{if(!v.dataset.mvFailed)showBtn(v,false);},0);
      return;
    }
    v.dataset.mvFailed="1";
    showBtn(v,true);
  },true);
  // Stalled with no data on the active slide: same one-time retry.
  document.addEventListener("stalled",e=>{
    const v=e.target;
    if(!v||v.tagName!=="VIDEO"||!v.closest||!v.closest("#svBox"))return;
    if(v.dataset.mvRetry||v.readyState>=2||!isActive(v))return;
    setTimeout(()=>{if(v.readyState<2&&isActive(v)&&panelOpen())retry(v,false);},3000);
  },true);
  document.addEventListener("playing",e=>{
    const v=e.target;
    if(v&&v.tagName==="VIDEO"){delete v.dataset.mvRetry;delete v.dataset.mvFailed;showBtn(v,false);}
  },true);
  // Tap ▶ on a broken/empty video: force reload+play (v163's handler
  // only calls play(), which does nothing on an errored element).
  document.addEventListener("click",e=>{
    const b=e.target.closest&&e.target.closest(".tt-playbtn");
    if(!b)return;
    const sl=b.closest(".tt-slide");const v=sl&&sl.querySelector("video[data-tt-media]");
    if(!v)return;
    if(v.error||v.readyState===0||v.networkState===3){
      e.stopPropagation();e.preventDefault();
      delete v.dataset.userPaused;
      delete v.dataset.mvFailed;
      retry(v,true);
    }
  },true);
  const _renderSVMv=renderSV;
  renderSV=function(msg){
    _renderSVMv(msg);
    rewriteSrcs(document);
    // Active video already in error state from a previous open: retry now.
    const box=document.getElementById("svBox");
    const v=box&&[...box.querySelectorAll("video[data-tt-media]")].find(x=>isActive(x));
    if(v&&(v.error||v.networkState===3))retry(v,false);
  };
  if("MutationObserver" in window){
    let queued=false;
    const mo=new MutationObserver(()=>{
      if(queued)return;queued=true;
      requestAnimationFrame(()=>{queued=false;rewriteSrcs(document);});
    });
    mo.observe(document.body,{childList:true,subtree:true});
  }
  rewriteSrcs(document);
})();

/* ===== v168: TikTok-like sound (tap to unmute) =====
   Autoplay must start muted (browser policy), and v163 hid the rail
   mute button, so users had no obvious way to get sound. Now: a hint
   shows while muted, the first tap/interaction anywhere in Shorts
   unmutes (without pausing), the speaker button is visible and toggles
   correctly, the preference persists (rs_shorts_muted), future slides
   stay unmuted, and YouTube embeds get mute=0 after unmute. */
(function(){
  if(!document.getElementById("ttSoundStyle")){
    const st=document.createElement("style");st.id="ttSoundStyle";
    st.textContent=`
#svBox .tt-rail .tt-act:has([data-tt="mute"]){display:flex!important}
.tt-sound-hint{position:absolute;left:50%;bottom:96px;transform:translateX(-50%);z-index:6;background:rgba(0,0,0,.65);color:#fff;font-size:14px;font-weight:700;padding:9px 16px;border-radius:99px;pointer-events:none;white-space:nowrap}
`;
    document.head.appendChild(st);
  }
  const pref=()=>{try{return localStorage.getItem("rs_shorts_muted");}catch(e){return null;}};
  const savePref=()=>{try{localStorage.setItem("rs_shorts_muted",window.TT_MUTED?"1":"0");}catch(e){}};
  if(window.TT_MUTED==null)window.TT_MUTED=true; // autoplay starts muted
  function panelOpen(){const p=document.getElementById("shortsPanel");return p&&p.style.display!=="none";}
  function activeVideo(){
    const box=document.getElementById("svBox");if(!box)return null;
    const slides=[...box.querySelectorAll(".tt-slide")].filter(sl=>sl.style.display!=="none");
    const sl=slides.find(x=>x.dataset.ttKey===window.TT_ACTIVE_KEY)||slides[0];
    return sl&&sl.querySelector("video[data-tt-media]");
  }
  function updateUI(){
    document.querySelectorAll('#svBox [data-tt="mute"]').forEach(m=>{
      m.textContent=window.TT_MUTED?"🔇":"🔊";
      m.setAttribute("aria-pressed",window.TT_MUTED?"true":"false");
      const lab=m.parentElement&&m.parentElement.querySelector("small");
      if(lab)lab.textContent=window.TT_MUTED?"Muted":"Sound";
      const act=m.closest(".tt-act");if(act)act.style.display="";
    });
    document.querySelectorAll('#svBox [data-opt="mute"]').forEach(m=>{
      m.textContent=window.TT_MUTED?"🔇 Mute / unmute":"🔊 Sound on / mute";
    });
    const hint=document.querySelector("#svBox .tt-sound-hint");
    if(hint)hint.style.display=window.TT_MUTED?"":"none";
  }
  function applySound(){
    document.querySelectorAll("#svBox video[data-tt-media]").forEach(v=>{
      v.muted=!!window.TT_MUTED;
      v.volume=1;
      if(window.TT_MUTED)v.setAttribute("muted","");else v.removeAttribute("muted");
    });
    // YouTube embeds: sound follows the same toggle (TikTok embed has
    // no sound parameter).
    document.querySelectorAll("#svBox iframe[data-tt-frame]").forEach(f=>{
      const src=f.getAttribute("src")||"";
      if(src.includes("youtube.com/embed/")){
        const want=src.replace(/([?&])mute=[01]/,"$1mute="+(window.TT_MUTED?1:0));
        if(want!==src)f.setAttribute("src",want);
      }
    });
    updateUI();
  }
  function setMuted(muted,playActive){
    window.TT_MUTED=!!muted;
    savePref();
    applySound();
    if(!muted&&playActive!==false){
      const v=activeVideo();
      if(v&&v.paused&&!v.dataset.userPaused){
        try{const p=v.play();if(p&&p.catch)p.catch(()=>{});}catch(e){}
      }
    }
  }
  function ensureHint(){
    const feed=document.querySelector("#svBox .tt-feed");if(!feed)return;
    let hint=feed.querySelector(".tt-sound-hint");
    if(!hint){
      hint=document.createElement("div");
      hint.className="tt-sound-hint";
      hint.textContent="🔊 Sound on karanna tap karanna";
      feed.appendChild(hint);
    }
    hint.style.display=window.TT_MUTED&&panelOpen()?"":"none";
    if(window.TT_MUTED&&panelOpen()){
      clearTimeout(hint._t);
      hint._t=setTimeout(()=>{hint.style.display="none";},5000);
    }
  }
  let justUnmutedAt=0;
  // First interaction anywhere in Shorts unmutes.
  document.addEventListener("pointerdown",e=>{
    if(!window.TT_MUTED||!panelOpen())return;
    if(!e.target.closest||!e.target.closest("#shortsPanel"))return;
    if(e.target.closest('[data-tt="mute"],[data-opt="mute"]'))return; // toggle handles it
    justUnmutedAt=Date.now();
    setMuted(false);
  },true);
  // The tap that unmuted must not also tap-to-pause.
  document.addEventListener("click",e=>{
    if(!justUnmutedAt||Date.now()-justUnmutedAt>600)return;
    const sl=e.target.closest&&e.target.closest(".tt-slide");
    if(sl&&!e.target.closest(".tt-rail,.tt-cap,.tt-playbtn,.tt-nav,.tt-top,.tt-side,.tt-sheet,.tt-sheet2,.tt-overlay")){
      e.stopPropagation();e.preventDefault();
      justUnmutedAt=0;
    }
  },true);
  // Speaker / options mute toggle (capture: stop the older handlers
  // from toggling a second time).
  document.addEventListener("click",e=>{
    const b=e.target.closest&&e.target.closest('[data-tt="mute"],[data-opt="mute"]');
    if(!b||!panelOpen())return;
    e.stopPropagation();e.preventDefault();
    setMuted(!window.TT_MUTED);
  },true);
  // Returning user who left sound on: try unmuted autoplay once; if the
  // browser blocks it, fall back to muted + hint (first tap unmutes).
  let prefTried=false;
  function tryPref(){
    if(prefTried||pref()!=="0"||!panelOpen())return;
    const v=activeVideo();if(!v)return;
    prefTried=true;
    window.TT_MUTED=false;applySound();
    try{
      const p=v.play();
      if(p&&p.catch)p.catch(()=>{window.TT_MUTED=true;applySound();ensureHint();
        try{const q=v.play();if(q&&q.catch)q.catch(()=>{});}catch(e){}});
    }catch(e){window.TT_MUTED=true;applySound();ensureHint();}
  }
  const _renderSVSound=renderSV;
  renderSV=function(msg){
    _renderSVSound(msg);
    applySound();
    ensureHint();
    tryPref();
  };
  if("MutationObserver" in window){
    let queued=false;
    const mo=new MutationObserver(()=>{
      if(queued)return;queued=true;
      requestAnimationFrame(()=>{queued=false;updateUI();ensureHint();});
    });
    mo.observe(document.body,{childList:true,subtree:true});
  }
})();

/* ===== v169: sound directly on + real Messages + full Profile =====
   Madusara: "mute unmute oni na kelinma sound ena widihata hadanna.
   massage ha profile hadanna" — no mute button, sound comes directly;
   fix Messages and Profile.
   Sound: TT_MUTED defaults false; opening Shorts by tap is a gesture so
   the active video plays with sound. Deep-link/no-gesture autoplay is
   blocked by browsers with sound, so only then it falls back to muted
   + hint and the first tap anywhere unmutes (v168). No rail/options
   mute button. Messages: worker /messages + /inbox (login, participants
   only), thread view with polling. Profile: own (photo/name/bio edit,
   counts, Videos/Liked/Favorites grids, upload) and other-user
   (follow, message, their videos grid). */
(function(){
  try{localStorage.removeItem("rs_shorts_muted");}catch(e){}
  window.TT_MUTED=false;
  if(!document.getElementById("ttV169Style")){
    const st=document.createElement("style");st.id="ttV169Style";
    st.textContent=`
#svBox .tt-rail .tt-act:has([data-tt="mute"]),#svBox [data-opt="mute"]{display:none!important}
.tt-msg-list{display:flex;flex-direction:column}
.tt-msg-row{display:flex;align-items:center;gap:12px;width:100%;background:none;border:0;border-bottom:1px solid rgba(255,255,255,.08);color:#fff;text-align:left;padding:12px 4px;cursor:pointer;font-size:15px}
.tt-msg-row .tt-ava{width:46px;height:46px;font-size:18px;flex:none}
.tt-msg-row .tt-msg-main{flex:1;min-width:0}
.tt-msg-row small{display:block;color:rgba(255,255,255,.6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tt-msg-unread{background:#fe2c55;color:#fff;border-radius:99px;min-width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;padding:0 6px}
.tt-chat{display:flex;flex-direction:column;gap:8px;padding:8px 2px}
.tt-bubble{max-width:78%;padding:9px 13px;border-radius:18px;background:#262626;color:#fff;font-size:15px;line-height:1.4;align-self:flex-start;word-break:break-word}
.tt-bubble.me{background:#fe2c55;align-self:flex-end}
.tt-bubble small{display:block;font-size:11px;opacity:.65;margin-top:3px}
.tt-chat-row{display:flex;gap:8px;padding:10px 0 calc(6px + env(safe-area-inset-bottom))}
.tt-chat-row input{flex:1;background:#262626;border:0;border-radius:99px;color:#fff;padding:12px 16px;font-size:16px;min-width:0}
.tt-chat-row button{background:#fe2c55;color:#fff;border:0;border-radius:99px;padding:0 20px;font-weight:800;cursor:pointer}
.tt-prof-ava{width:96px;height:96px;border-radius:50%;background:#262626;color:#fff;display:flex;align-items:center;justify-content:center;font-size:38px;font-weight:800;margin:8px auto;overflow:hidden}
.tt-prof-ava img{width:100%;height:100%;object-fit:cover}
.tt-prof-actions{display:flex;gap:10px;justify-content:center;margin:12px 0;flex-wrap:wrap}
`;
    document.head.appendChild(st);
  }
  const lsGet=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||"null");return v==null?d:v;}catch(e){return d;}};
  const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
  const savedUser=()=>lsGet("rs_user",{});
  const myName=()=>{try{return (typeof me!=="undefined"&&me&&((me.user_metadata&&me.user_metadata.full_name)||me.username))||savedUser().username||"";}catch(e){return savedUser().username||"";}};
  const myId=()=>{try{return (typeof me!=="undefined"&&me&&me.id)||savedUser().id||savedUser().uid||"";}catch(e){return savedUser().id||"";}};
  const loggedIn=()=>typeof myLoggedIn==="function"&&myLoggedIn();
  const creator=it=>{if(!it)return null;const c=it.owner||it.username||it.channel||it.user||null;return c?String(c).replace(/^@/,""):null;};
  const isOwn=o=>!!o&&(o===myId()||o===myName());
  function panelOpen(){const p=document.getElementById("shortsPanel");return p&&p.style.display!=="none";}
  function feedEl(){const box=document.getElementById("svBox");return box&&box.querySelector(".tt-feed");}
  function overlayEl(){
    const feed=feedEl();if(!feed)return null;
    let ov=feed.querySelector(".tt-overlay");
    if(!ov){ov=document.createElement("div");ov.className="tt-overlay";feed.appendChild(ov);}
    return ov;
  }
  let pollTimer=null;
  function stopPoll(){if(pollTimer){clearInterval(pollTimer);pollTimer=null;}}
  function showOverlay(title,bodyHTML){
    const ov=overlayEl();if(!ov)return null;
    ov.innerHTML=`<div class="tt-ov-head"><button type="button" data-v169="ov-close" aria-label="Back">‹</button><b>${esc(title)}</b></div><div class="tt-ov-body">${bodyHTML}</div>`;
    ov.classList.add("open");
    return ov;
  }
  function closeOverlay(){stopPoll();const ov=document.querySelector("#svBox .tt-overlay");if(ov)ov.classList.remove("open");}
  function thumbHTML(it){
    if(it.p==="yt")return `<img loading="lazy" decoding="async" src="https://i.ytimg.com/vi/${encodeURIComponent(it.id)}/hqdefault.jpg" alt="">`;
    if(it.p==="up"&&it.kind!=="image")return `<video muted playsinline preload="metadata" src="${esc(svMediaUrl(it))}"></video>`;
    if(it.p==="up")return `<img loading="lazy" decoding="async" src="${esc(svMediaUrl(it))}" alt="">`;
    return `<span class="tt-gplay">▶</span>`;
  }
  function gridHTML(list){
    if(!list.length)return `<div class="tt-clean-empty" style="height:auto;padding:60px 20px"><div class="tt-big">🎬</div><p>No videos yet</p></div>`;
    return `<div class="tt-grid">${list.map(it=>`<button type="button" data-full-jump="${esc(igKey(it))}">${thumbHTML(it)}<span class="tt-gt">${esc(it.title||it.caption||"Video")}</span></button>`).join("")}</div>`;
  }

  /* ---------- Sound directly on ---------- */
  let hadGesture=false;
  document.addEventListener("pointerdown",()=>{hadGesture=true;},{capture:true,once:false});
  document.addEventListener("keydown",()=>{hadGesture=true;},{capture:true});
  function activeVideo(){
    const box=document.getElementById("svBox");if(!box)return null;
    const slides=[...box.querySelectorAll(".tt-slide")].filter(sl=>sl.style.display!=="none");
    const sl=slides.find(x=>x.dataset.ttKey===window.TT_ACTIVE_KEY)||slides[0];
    return sl&&sl.querySelector("video[data-tt-media]");
  }
  function soundOn(){
    window.TT_MUTED=false;
    document.querySelectorAll("#svBox video[data-tt-media]").forEach(v=>{
      v.muted=false;v.volume=1;v.removeAttribute("muted");
    });
    document.querySelectorAll("#svBox iframe[data-tt-frame]").forEach(f=>{
      const src=f.getAttribute("src")||"";
      if(src.includes("youtube.com/embed/"))f.setAttribute("src",src.replace(/([?&])mute=1/,"$1mute=0"));
    });
    const hint=document.querySelector("#svBox .tt-sound-hint");
    if(hint)hint.style.display="none";
  }
  function trySoundPlay(){
    if(!panelOpen())return;
    soundOn();
    const v=activeVideo();if(!v||v.dataset.userPaused)return;
    if(!v.paused)return;
    try{
      const p=v.play();
      if(p&&p.catch)p.catch(()=>{
        // No-gesture autoplay with sound blocked: muted fallback + hint,
        // first tap anywhere unmutes (v168 pointerdown).
        window.TT_MUTED=true;
        v.muted=true;v.setAttribute("muted","");
        const hint=document.querySelector("#svBox .tt-sound-hint");
        if(hint)hint.style.display="";
        try{const q=v.play();if(q&&q.catch)q.catch(()=>{});}catch(e){}
      });
    }catch(e){}
  }

  /* ---------- Messages ---------- */
  async function api(path,opts){
    const base=svWorkerBase();if(!base)throw new Error("no worker");
    const r=await fetch(base+path,{cache:"no-cache",...(opts||{}),
      headers:{"Content-Type":"application/json",...(typeof authHdr==="function"?authHdr():{}),...((opts&&opts.headers)||{})}});
    let d={};try{d=await r.json();}catch(e){}
    if(!r.ok)throw new Error(d.error||("HTTP "+r.status));
    return d;
  }
  function loginPrompt(title){
    showOverlay(title,`<div class="tt-clean-empty" style="height:auto;padding:60px 20px">
      <div class="tt-big">💬</div><p>Messages walata log in wenna ona.</p>
      <button type="button" class="tt-redbtn" data-v169="login">Log in</button></div>`);
  }
  async function openMessages(){
    stopPoll();
    if(!loggedIn()){loginPrompt("Messages");return;}
    const ov=showOverlay("Messages",`<div class="tt-msg-list"><p style="color:#aaa;padding:16px">Loading…</p></div>`);
    if(!ov)return;
    let threads=[];
    try{threads=(await api("/inbox")).threads||[];}catch(e){}
    const known=new Map(threads.map(t=>[t.with,t]));
    // Start-chat rows: people you follow + creators in the feed.
    const starters=new Set([...lsGet("rs_follows",[]),...svLoad().map(creator).filter(Boolean)]);
    starters.delete(myId());starters.delete(myName());
    const rows=[
      ...threads.map(t=>({with:t.with,name:t.name||t.with,last:t.last||"",unread:t.unread||0})),
      ...[...starters].filter(o=>!known.has(o)).map(o=>({with:o,name:o,last:"Message karanna tap karanna",unread:0})),
    ];
    const body=ov.querySelector(".tt-ov-body");if(!body)return;
    body.innerHTML=rows.length?`<div class="tt-msg-list">${rows.map(t=>`
      <button type="button" class="tt-msg-row" data-v169-thread="${esc(t.with)}" data-v169-name="${esc(t.name)}">
        <span class="tt-ava">${esc(String(t.name).slice(0,1).toUpperCase())}</span>
        <span class="tt-msg-main"><b>@${esc(t.name)}</b><small>${esc(t.last)}</small></span>
        ${t.unread?`<span class="tt-msg-unread">${t.unread}</span>`:""}
      </button>`).join("")}</div>`
      :`<div class="tt-clean-empty" style="height:auto;padding:60px 20px"><div class="tt-big">💬</div><p>No messages yet. Follow kenekge profile eken Message karanna.</p></div>`;
  }
  let chatWith=null,chatName="";
  function renderChat(messages){
    const ov=overlayEl();if(!ov)return;
    const list=ov.querySelector(".tt-chat");if(!list)return;
    list.innerHTML=messages.length?messages.map(m=>`
      <div class="tt-bubble ${m.from===myId()?"me":""}">${esc(m.text)}<small>${new Date(m.at).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})}</small></div>`).join("")
      :`<p style="color:#aaa;text-align:center">Message ekak yawanna 👋</p>`;
    const body=ov.querySelector(".tt-ov-body");if(body)body.scrollTop=body.scrollHeight;
  }
  async function refreshChat(){
    if(!chatWith)return;
    try{const d=await api("/messages?with="+encodeURIComponent(chatWith));renderChat(d.messages||[]);}catch(e){}
  }
  async function openThread(withId,name){
    stopPoll();
    if(!loggedIn()){loginPrompt("Messages");return;}
    chatWith=withId;chatName=name||withId;
    const ov=showOverlay("@"+chatName,`
      <div class="tt-chat"><p style="color:#aaa">Loading…</p></div>
      <div class="tt-chat-row"><input id="ttMsgIn" type="text" maxlength="1000" placeholder="Message…" aria-label="Message">
      <button type="button" data-v169="msg-send">Send</button></div>`);
    if(!ov)return;
    await refreshChat();
    const inp=ov.querySelector("#ttMsgIn");if(inp)inp.focus();
    pollTimer=setInterval(()=>{if(panelOpen()&&chatWith)refreshChat();else stopPoll();},5000);
  }
  async function sendMsg(){
    const inp=document.getElementById("ttMsgIn");
    const text=(inp&&inp.value||"").trim();
    if(!text||!chatWith)return;
    if(inp)inp.value="";
    try{
      const d=await api("/messages",{method:"POST",body:JSON.stringify({to:chatWith,text})});
      renderChat(d.messages||[]);
    }catch(e){
      if(inp)inp.value=text;
      const list=document.querySelector("#svBox .tt-chat");
      if(list)list.insertAdjacentHTML("beforeend",`<p style="color:#fe2c55;text-align:center">${esc(e.message||"Message eka giye na")}</p>`);
    }
  }

  /* ---------- Profile ---------- */
  let profTab="videos",profEditing=false;
  async function openOwnProfile(){
    stopPoll();
    const name=myName()||"you";
    const prof=lsGet("rs_profile",{});
    const follows=(()=>{const seen=new Set(),out=[];for(const x of lsGet("rs_follows",[])||[]){if(typeof x!=="string")continue;const id=x.trim().replace(/^@/,"");if(!id||seen.has(id.toLowerCase()))continue;seen.add(id.toLowerCase());out.push(id);}return out;})(); /* RS_BANK_FOLLOWERS_ACC6 @Madusara/madusara/MADUSARA counted once in Following/search */
    const liked=igSet("rs_shorts_likes"),saved=igSet("rs_shorts_saved");
    const all=svLoad();
    const mine=all.filter(it=>creator(it)===myId()||creator(it)===myName());
    const lists={videos:mine,liked:all.filter(it=>liked.has(igKey(it))),favorites:all.filter(it=>saved.has(igKey(it)))};
    const ov=showOverlay("Profile",`
      <div class="tt-profile-head">
        <div class="tt-prof-ava">${prof.avatar?`<img src="${esc(prof.avatar)}" alt="">`:esc((prof.name||name).slice(0,1).toUpperCase())}</div>
        <h3>${esc(prof.name||name)}</h3>
        <div style="color:#aaa">@${esc(name)}</div>
        ${prof.bio?`<div class="tt-bio">${esc(prof.bio)}</div>`:""}
        <div class="tt-stats">
          <div><b>${follows.filter(x=>![myId(),myName()].some(id=>id&&String(id).trim().replace(/^@/,"").toLowerCase()===x.toLowerCase())).length}</b><span>Following</span></div>
          <div><b id="ttFollowersCount2">–</b><span>Followers</span></div>
          <div><b>${liked.size}</b><span>Likes</span></div>
        </div>
        <div class="tt-prof-actions">
          <button type="button" class="tt-greybtn" data-v169="prof-edit">${profEditing?"Close edit":"Edit profile"}</button>
          <button type="button" class="tt-redbtn" data-v169="prof-upload">＋ Upload</button>
          ${loggedIn()?"":`<button type="button" class="tt-redbtn" data-v169="login">Log in</button>`}
        </div>
        ${profEditing?`<div class="tt-editrow">
          <input id="ttProfName2" placeholder="Display name" value="${esc(prof.name||"")}" aria-label="Display name">
          <input id="ttProfBio2" placeholder="Bio" value="${esc(prof.bio||"")}" aria-label="Bio">
          <label class="tt-greybtn" style="cursor:pointer">📷 Photo<input id="ttProfPhoto" type="file" accept="image/*" style="display:none"></label>
          ${prof.avatar?`<button type="button" class="tt-greybtn" data-rsprof="remove">Pic ain karanna</button>`:""}
          <button type="button" class="tt-greybtn" data-rsprof="backup">📁 Gmail backup</button>
          <button type="button" class="tt-greybtn" data-rsprof="restore">Gmail eken restore</button>
          <p style="color:#aaa;font-size:12px;line-height:1.5;margin:4px 2px">Profile pic eka oyage phone eketh save wenawa. Username gahala login unama pic/name/bio nawatha enawa. Gmail backup eka oyage ma Google Drive ekata yanawa.</p><!-- RS_SHORTS_PROFILE1 -->
          <button type="button" class="tt-redbtn" data-v169="prof-save">Save</button>
        </div>`:""}
      </div>
      <div class="tt-tabs">${[["videos","Videos"],["liked","Liked"],["favorites","Favorites"]].map(([k,l])=>`<button type="button" data-v169-tab="${k}" class="${profTab===k?"on":""}">${l}</button>`).join("")}</div>
      ${gridHTML(lists[profTab]||[])}`);
    if(!ov)return;
    const photo=ov.querySelector("#ttProfPhoto");
    if(photo)photo.addEventListener("change",()=>{
      const f=photo.files&&photo.files[0];if(!f)return;
      const img=new Image();
      img.onload=()=>{
        try{
          const c=document.createElement("canvas");c.width=c.height=256;
          const x=c.getContext("2d");
          const s=Math.min(img.width,img.height);
          x.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,256,256);
          const prof2=lsGet("rs_profile",{});prof2.avatar=c.toDataURL("image/jpeg",0.85);
          lsSet("rs_profile",prof2);if(window.rsProfSync)rsProfSync(false);if(typeof refreshAccountUI==="function")refreshAccountUI();openOwnProfile();/* RS_SHORTS_PROFILE1 */
        }catch(e){}
        URL.revokeObjectURL(img.src);
      };
      img.src=URL.createObjectURL(f);
    });
    const base=svWorkerBase(),profOwner=myId()||myName(); /* RS_BANK_FOLLOWERS_ACC7 capture owner: overlay is reused, a slow count must not land on another profile/account */
    if(base&&profOwner){
      try{
        const r=await fetch(base+"/followers?owner="+encodeURIComponent(profOwner),{cache:"no-cache"});
        if(r.ok){const d=await r.json();const n=Math.floor(+d.count);const el=ov.querySelector("#ttFollowersCount2");const hd=ov.querySelector(".tt-ov-head b");if(el&&hd&&hd.textContent==="Profile"&&(myId()||myName())===profOwner&&Number.isFinite(n)&&n>=0)el.textContent=n.toLocaleString(); /* RS_BANK_FOLLOWERS_ACC7 */}
      }catch(e){}
    }
  }
  async function openOtherProfile(owner){
    stopPoll();
    if(!owner)return;
    if(isOwn(owner)){openOwnProfile();return;}
    const mine=svLoad().filter(it=>creator(it)===owner);
    const following=(lsGet("rs_follows",[])||[]).some(x=>String(x).trim().replace(/^@/,"").toLowerCase()===String(owner).trim().replace(/^@/,"").toLowerCase()); /* RS_BANK_FOLLOWERS_ACC4 */
    const ov=showOverlay("@"+owner,`
      <div class="tt-profile-head">
        <div class="tt-prof-ava" id="ttOtherAva">${esc(owner.slice(0,1).toUpperCase())}</div><!-- RS_SHORTS_PROFILE1 -->
        <h3>@${esc(owner)}</h3>
        <div class="tt-stats">
          <div><b>${mine.length}</b><span>Videos</span></div>
          <div><b id="ttFollowersCount2">–</b><span>Followers</span></div>
        </div>
        <div class="tt-prof-actions">
          <button type="button" class="tt-follow-pill ${following?"following":""}" data-follow="${esc(owner)}" style="margin:0;padding:11px 34px">${following?"Following":"Follow"}</button>
          <button type="button" class="tt-greybtn" data-v169-thread="${esc(owner)}" data-v169-name="${esc(owner)}">Message</button>
        </div>
      </div>
      ${gridHTML(mine)}`);
    if(!ov)return;
    const base=svWorkerBase();
    if(base){
      try{
        const r=await fetch(base+"/followers?owner="+encodeURIComponent(owner),{cache:"no-cache"}); /* RS_BANK_FOLLOWERS_ACC5 stale-response guard: a slow count for the previous profile must not land on the profile now open */
        try{const pr=await fetch(base+"/profile?owner="+encodeURIComponent(owner),{cache:"no-cache"});if(pr.ok){const pd=await pr.json();const av=ov.querySelector("#ttOtherAva");if(av&&pd.profile&&pd.profile.avatar)av.innerHTML=`<img src="${esc(pd.profile.avatar)}" alt="">`;}}catch(e){}/* RS_SHORTS_PROFILE1 */
        if(r.ok){const d=await r.json();const el=ov.querySelector("#ttFollowersCount2");const h=ov.querySelector("h3");const n=Math.floor(+d.count);if(el&&(!h||h.textContent==="@"+owner)&&Number.isFinite(n)&&n>=0)el.textContent=n.toLocaleString(); /* RS_BANK_FOLLOWERS_ACC7 */}
      }catch(e){}
    }
  }

  /* ---------- Routing (capture, before v162/v160 handlers) ---------- */
  document.addEventListener("click",e=>{
    if(!panelOpen())return;
    const t=e.target;
    const thread=t.closest&&t.closest("[data-v169-thread]");
    if(thread){e.preventDefault();e.stopPropagation();openThread(thread.dataset.v169Thread,thread.dataset.v169Name);return;}
    const actEl=t.closest&&t.closest("[data-v169]");
    if(actEl){
      const act=actEl.dataset.v169;
      if(act==="ov-close"){e.preventDefault();e.stopPropagation();chatWith=null;closeOverlay();return;}
      if(act==="login"){e.preventDefault();e.stopPropagation();closeOverlay();if(typeof openAuthModal==="function")openAuthModal("login");return;}
      if(act==="msg-send"){e.preventDefault();e.stopPropagation();sendMsg();return;}
      if(act==="prof-edit"){e.preventDefault();e.stopPropagation();profEditing=!profEditing;openOwnProfile();return;}
      if(act==="prof-save"){
        e.preventDefault();e.stopPropagation();
        const prof=lsGet("rs_profile",{});
        prof.name=(document.getElementById("ttProfName2")||{}).value||"";
        prof.bio=(document.getElementById("ttProfBio2")||{}).value||"";
        lsSet("rs_profile",prof);if(window.rsProfSync)rsProfSync(false);profEditing=false;openOwnProfile();return;/* RS_SHORTS_PROFILE1 */
      }
      if(act==="prof-upload"){e.preventDefault();e.stopPropagation();closeOverlay();if(typeof svPickFile==="function")svPickFile();return;}
    }
    const tab=t.closest&&t.closest("[data-v169-tab]");
    if(tab){e.preventDefault();e.stopPropagation();profTab=tab.dataset.v169Tab;openOwnProfile();return;}
    const full=t.closest&&t.closest("[data-full]");
    if(full&&(full.dataset.full==="inbox-messages")){e.preventDefault();e.stopPropagation();openMessages();return;}
    if(full&&full.dataset.full==="message"){
      e.preventDefault();e.stopPropagation();
      const ps=t.closest(".tt-profile-sheet");
      const h=ps&&ps.querySelector("h4");
      const owner=h?h.textContent.replace(/^@/,"").trim():"";
      if(ps)ps.classList.remove("open");
      openThread(owner,owner);return;
    }
    const tt=t.closest&&t.closest("[data-tt]");
    if(tt&&tt.dataset.tt==="nav-profile"){e.preventDefault();e.stopPropagation();openOwnProfile();return;}
    const side=t.closest&&t.closest("[data-side]");
    if(side&&side.dataset.side==="profile"){e.preventDefault();e.stopPropagation();openOwnProfile();return;}
    // Avatar / @name -> other-user profile (but + badge = follow, pill = follow)
    const ava=t.closest&&t.closest("[data-follow-avatar]");
    if(ava&&!t.closest("i")){e.preventDefault();e.stopPropagation();openOtherProfile(ava.dataset.followAvatar);return;}
    const userRow=t.closest&&t.closest(".tt-cap .tt-user");
    if(userRow&&!t.closest("[data-follow]")){
      const sl=userRow.closest(".tt-slide");
      const it=sl&&svLoad().find(x=>igKey(x)===sl.dataset.ttKey);
      const owner=creator(it);
      if(owner){e.preventDefault();e.stopPropagation();openOtherProfile(owner);return;}
    }
    const srow=t.closest&&t.closest(".tt-suggest");
    if(srow&&!t.closest("[data-follow]")){
      const nameEl=srow.querySelector(".tt-sname");
      const owner=nameEl?nameEl.textContent.replace(/^@/,"").split("\n")[0].trim():"";
      if(owner){e.preventDefault();e.stopPropagation();openOtherProfile(owner);return;}
    }
  },true);
  document.addEventListener("keydown",e=>{
    if(e.target&&e.target.id==="ttMsgIn"&&e.key==="Enter"){e.preventDefault();sendMsg();}
  },true);

  const _renderSV169=renderSV;
  renderSV=function(msg){
    _renderSV169(msg);
    if(panelOpen())setTimeout(trySoundPlay,60);
  };
  const _open169=openShortsPanel;
  openShortsPanel=function(){
    _open169();
    setTimeout(trySoundPlay,80);
  };
})();

/* ===== v170: Google-like search — in-app reader, load more, real suggestions, term highlight ===== */
(function(){
  const css=document.createElement("style");css.textContent=`
  #rsReader{position:fixed;inset:0;z-index:9500;background:var(--bg,#fff);color:var(--tx,#111);display:none;flex-direction:column}
  #rsReader.on{display:flex}
  .rsr-bar{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid rgba(128,128,128,.25);position:sticky;top:0;background:inherit}
  .rsr-bar button{border:0;background:rgba(128,128,128,.15);color:inherit;border-radius:999px;padding:8px 14px;font-size:15px;cursor:pointer;min-height:40px}
  .rsr-site{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;opacity:.8}
  .rsr-body{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:18px 16px 60px}
  .rsr-in{max-width:720px;margin:0 auto}
  .rsr-in h1{font-size:26px;line-height:1.3;margin:6px 0 12px}
  .rsr-in h2{font-size:20px;margin:22px 0 8px}
  .rsr-in p{font-size:17px;line-height:1.65;margin:12px 0}
  .rsr-in li{font-size:16px;line-height:1.6;margin:6px 0}
  .rsr-in img{max-width:100%;height:auto;border-radius:12px;margin:12px 0}
  .rsr-links a{display:block;padding:10px 0;border-bottom:1px solid rgba(128,128,128,.2);color:#1a73e8;text-decoration:none;font-size:16px}
  .rsr-frame{width:100%;height:100%;min-height:100%;border:0;background:#fff;display:block}.rsr-body.site{padding:0;overflow:hidden;height:100%}.rsr-body.site .rsr-in{max-width:none;height:100%}
  .rsr-loadmore{display:block;margin:18px auto;padding:12px 28px;border-radius:999px;border:1px solid rgba(128,128,128,.4);background:transparent;color:inherit;font-size:16px;cursor:pointer;min-height:48px}
  .rc-s mark{background:rgba(255,213,79,.55);color:inherit;border-radius:2px;padding:0 1px}`;
  document.head.appendChild(css);
  const box=document.createElement("div");box.id="rsReader";box.setAttribute("role","dialog");box.setAttribute("aria-label","Reader");
  box.innerHTML=`<div class="rsr-bar"><button type="button" data-rsr="back">‹ Back</button><span class="rsr-site"></span></div><div class="rsr-body"><div class="rsr-in"></div></div>`;
  document.body.appendChild(box);
  const body=box.querySelector(".rsr-body"),inner=box.querySelector(".rsr-in"),siteEl=box.querySelector(".rsr-site");
  let stack=[],current="",metaByUrl={};
  /*RS_READER_FALLBACK*/ function rsMetaFor(url,el){try{const card=el&&el.closest?el.closest(".rc"):null;if(card){const t=card.querySelector(".rc-t"),sn=card.querySelector(".rc-s");if(t||sn)metaByUrl[url]={title:t?t.textContent.trim():"",snippet:sn?sn.textContent.trim():""};}if(!metaByUrl[url]&&typeof WEB_RS!=="undefined"&&Array.isArray(WEB_RS)){const r=WEB_RS.find(x=>x.url===url);if(r)metaByUrl[url]={title:r.title||"",snippet:String(r.snippet||"").trim()};}}catch(e){}return metaByUrl[url]||null;}
  const workerBase=()=>(typeof AI_WORKER_URL==="string"?AI_WORKER_URL.replace(/\/$/,""):"");
  let siteTimer=null,mode="site";
  function setMode(m){mode=m;body.classList.toggle("site",m==="site");}
  function openSite(url){
    setMode("site");body.scrollTop=0;
    inner.innerHTML=`<iframe class="rsr-frame" title="Site" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" referrerpolicy="no-referrer" src="${esc(workerBase())}/site?url=${encodeURIComponent(url)}"></iframe>`;
    clearTimeout(siteTimer);
    siteTimer=null;
  }
  async function openReader(url,push=true){
    if(!/^https?:\/\//i.test(url))return;
    if(push&&current)stack.push(current);
    current=url;box.classList.add("on");document.body.style.overflow="hidden";
    siteEl.textContent=(()=>{try{return new URL(url).hostname.replace(/^www\./,"")}catch(e){return url}})();
    openSite(url);
  }
  const decEnt=x=>{const t=document.createElement("textarea");t.innerHTML=String(x||"");return t.value};
  async function openReaderText(url){
    setMode("reader");clearTimeout(siteTimer);
    inner.innerHTML=`<p>Loading…</p>`;body.scrollTop=0;
    try{
      const r=await fetch(`${workerBase()}/read?url=${encodeURIComponent(url)}`);
      const d=await r.json().catch(()=>({}));
      if(current!==url)return;
      if(!r.ok||d.error||!(d.blocks||[]).length)throw new Error(d.error||"empty");
      siteEl.textContent=d.site||siteEl.textContent;
      inner.innerHTML=(d.note?`<p style="background:rgba(255,193,7,.18);padding:10px 12px;border-radius:10px">${esc(decEnt(d.note))}</p>`:"")+`<h1>${esc(decEnt(d.title||""))}</h1>`+(d.image?`<img src="${esc(d.image)}" alt="">`:"")
        +d.blocks.map(b=>b.t==="img"?`<img loading="lazy" decoding="async" src="${esc(b.src)}" alt="">`:b.t==="h"?`<h2>${esc(decEnt(b.text))}</h2>`:b.t==="li"?`<li>${esc(decEnt(b.text))}</li>`:`<p>${esc(decEnt(b.text))}</p>`).join("")
        +((d.links||[]).length?`<h2>Links</h2><div class="rsr-links">${d.links.map(l=>`<a href="${esc(l.url)}" data-rsr-link>${esc(l.text)}</a>`).join("")}</div>`:"");
    }catch(e){
      if(current!==url)return;
      const meta=rsMetaFor(url,null);
      inner.innerHTML=`<h1>${esc((meta&&meta.title)||siteEl.textContent)}</h1><p style="opacity:.75;font-size:14px">${esc(siteEl.textContent)}</p>`
        +((meta&&meta.snippet)?`<p style="background:rgba(128,128,128,.12);padding:12px 14px;border-radius:12px">${esc(meta.snippet)}</p><p style="opacity:.75;font-size:13px">Meeka search result eke summary eka. Full page eka site eken block karala wage.</p>`:`<p>Site eka athulen pennanna bari una (site eken block karala wage).</p>`)
        +`<p><button type="button" class="rsr-loadmore" data-rsr-retry="1">Aye try karanna</button></p><p style="text-align:center"><a href="${esc(url)}" target="_blank" rel="noopener" style="color:#1a73e8;font-size:16px">Original site eka open karanna \u2197</a></p>`;
    }
  }
  window.addEventListener("message",e=>{
    const d=e.data;if(!d||d.rsSite===undefined)return;
    if(d.rsSite==="loaded")clearTimeout(siteTimer);
    if(d.rsSite==="error"&&current&&mode==="site")openReaderText(current);
  });
  function closeReader(){box.classList.remove("on");document.body.style.overflow="";current="";stack=[];}
  box.addEventListener("click",e=>{
    const b=e.target.closest("[data-rsr]");
    if(b){if(b.dataset.rsr==="back"){const prev=stack.pop();if(prev)openReader(prev,false);else closeReader();}return;}
    if(e.target.closest("[data-rsr-retry]")){openReader(current,false);return;}
    const a=e.target.closest("a[data-rsr-link]");
    if(a){e.preventDefault();openReader(a.href);}
  });
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&box.classList.contains("on")){const prev=stack.pop();if(prev)openReader(prev,false);else closeReader();}});
  window.openReader=openReader;
  /* Result clicks open inside RESearch (reader), not straight out to the external site.
     Videos/maps/search-engine links keep their own behaviour. */
  document.addEventListener("click",e=>{
    if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey)return;
    const a=e.target.closest("#res a[href^='http']");if(!a)return;
    if(a.closest(".vid-card,.vid-row,#tabs")||a.dataset.q)return;
    let u;try{u=new URL(a.href)}catch(x){return}
    if(/(youtube\.com|youtu\.be|tiktok\.com|dailymotion\.com|vimeo\.com|google\.[a-z.]+\/(search|maps)|maps\.google|openstreetmap\.org)/i.test(u.hostname+u.pathname))return;
    if(/\.(pdf|zip|apk|exe|mp4|mp3)($|\?)/i.test(u.pathname))return;
    e.preventDefault();rsMetaFor(a.href,a);openReader(a.href);
  },true);
  /* Load more web results (page 2,3… from the worker) */
  let page=1,loading=false,forQ="";
  const mo=new MutationObserver(()=>{
    const wb=document.querySelector(".web-results");if(!wb||!wb.querySelector(".rc"))return;
    if(forQ!==Q){forQ=Q;page=1;}
    if(typeof WEB_HAS_MORE!=="undefined"&&!WEB_HAS_MORE){const old=wb.querySelector(".rsr-loadmore");if(old)old.remove();return;}
    if(wb.querySelector(".rsr-loadmore"))return;
    const btn=document.createElement("button");btn.type="button";btn.className="rsr-loadmore";btn.textContent="තවත් results / Load more";
    btn.onclick=async()=>{
      if(loading)return;loading=true;btn.textContent="Loading…";
      try{
        const d=await gj(`${workerBase()}?type=web&page=${page+1}&q=${encodeURIComponent(Q)}`);
        const rs=(d&&d.results)||[];
        const have=new Set([...wb.querySelectorAll("a.rc-t")].map(a=>rsCanonUrl(a.href)));
        const fresh=rsDedupeResults(rs).filter(x=>!have.has(rsCanonUrl(x.url)));
        if(fresh.length){page++;WEB_RS=WEB_RS.concat(fresh);btn.insertAdjacentHTML("beforebegin",fresh.map(x=>rcard(x.title||x.url,x.url,esc(x.snippet||""),x.source||null,x)).join(""));highlight();
          const st=wb.querySelector(".stats");if(st)st.textContent=rsStatsText(wb.querySelectorAll(":scope > .rc").length,d.hasMore);}
        WEB_HAS_MORE=!!d.hasMore&&fresh.length>0;
        btn.textContent=fresh.length?"තවත් results / Load more":"තවත් results නැහැ";
        if(!fresh.length||d.hasMore===false){btn.disabled=true;io.disconnect();}
      }catch(e){btn.textContent="ආයෙත් උත්සාහ කරන්න / Retry";}
      loading=false;
    };
    wb.appendChild(btn);highlight();
    /* Infinite scroll: auto-load next batch when the button nears the viewport. */
    const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)&&!btn.disabled)btn.click();},{rootMargin:"600px 0px"});
    io.observe(btn);
  });
  mo.observe(document.body,{childList:true,subtree:true});
  /* Bold the searched words inside snippets, Google-style */
  function highlight(){
    const terms=[...new Set(String(Q||"").toLowerCase().split(/\s+/).filter(t=>t.length>2))];
    if(!terms.length)return;
    document.querySelectorAll(".web-results .rc-s:not([data-hl])").forEach(el=>{
      el.dataset.hl="1";
      const walk=n=>{[...n.childNodes].forEach(c=>{
        if(c.nodeType===3){let html=esc(c.textContent);terms.forEach(t=>{html=html.replace(new RegExp("("+t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+")","ig"),"<mark>$1</mark>")});
          if(html!==esc(c.textContent)){const s=document.createElement("span");s.innerHTML=html;c.replaceWith(s);}}
        else if(c.nodeType===1&&c.tagName!=="MARK")walk(c);});};
      walk(el);
    });
  }
  /* Real search suggestions (Google suggest via worker) + history */
  try{
    const origBuild=buildAC;
    let acSeq=0,trendCache=null;
    buildAC=function(val){
      const seq=++acSeq;
      if(!val.trim()){
        // Zero-query state like Google: recent searches first, then trending
        // in Sri Lanka under them (or alone when there is no history yet).
        const hs=H.slice(0,5).map(h=>[h,1]);
        const showTrend=(list)=>{if(seq!==acSeq||$("#q").value.trim())return;
          const tr=(list||[]).filter(x=>!sugBlocked(x)).filter(x=>!hs.some(h=>h[0].toLowerCase()===x.toLowerCase())).slice(0,8-hs.length).map(x=>[x,2]);
          showAC([...hs,...tr],val);};
        if(trendCache)showTrend(trendCache);
        else{showAC(hs,val);gj(`${workerBase()}?type=suggest&q=`).then(d=>{trendCache=(d&&d.suggestions)||[];showTrend(trendCache);}).catch(()=>{});}
        return;
      }
      const hs=acHistRank(val,H).slice(0,3).map(h=>[h,1]);
      showAC(hs,val);clearTimeout(ti);
      ti=setTimeout(async()=>{
        try{
          const d=await gj(`${workerBase()}?type=suggest&q=${encodeURIComponent(val)}`);
          if(seq!==acSeq)return; // a newer keystroke already asked; drop this stale list
          const sug=acPersonalRank(val,((d&&d.suggestions)||[]).filter(x=>!sugBlocked(x)).filter(x=>!hs.some(h=>h[0].toLowerCase()===x.toLowerCase())),H).slice(0,7).map(x=>[x,0]);
          if(sug.length)showAC([...hs,...sug],val);else origBuild(val);
        }catch(e){if(seq===acSeq)origBuild(val);}
      },180);
    };
  }catch(e){}
})();

/* ===== v171: RESearchBot index stats + submit-a-site (under web results) ===== */
(function(){
  const css=document.createElement("style");css.textContent=`
  .rsbot-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;margin:14px auto 30px;font-size:13px;opacity:.85;text-align:center}
  .rsbot-bar button{border:1px solid rgba(128,128,128,.4);background:transparent;color:inherit;border-radius:999px;padding:7px 14px;font-size:13px;cursor:pointer;min-height:36px}`;
  document.head.appendChild(css);
  const workerBase=()=>(typeof AI_WORKER_URL==="string"?AI_WORKER_URL.replace(/\/$/,""):"");
  let statsCache=null;
  const mo=new MutationObserver(async()=>{
    const wb=document.querySelector(".web-results");if(!wb||wb.querySelector(".rsbot-bar"))return;
    const bar=document.createElement("div");bar.className="rsbot-bar";
    bar.innerHTML=`<span>🤖 RESearchBot index: <b data-rsbot-n>…</b></span><button type="button">ඔබේ site එක index කරන්න / Submit site</button>`;
    wb.appendChild(bar);
    try{
      if(!statsCache)statsCache=await gj(`${workerBase()}/crawl/stats`);
      const n=bar.querySelector("[data-rsbot-n]");
      if(n&&statsCache)n.textContent=`${statsCache.pages||0} pages${statsCache.filePages?` • 📄 ${statsCache.filePages} files`:""}${statsCache.imagePages?` • 🖼️ ${statsCache.imagePages} images`:""}${statsCache.lkDomains!=null?` • 🇱🇰 ${statsCache.lkDomains} LK sites`:""}${statsCache.teacherDomains!=null?` • 🎓 ${statsCache.teacherDomains} teacher sites`:""} • queue ${statsCache.queueSize||0} • ~${statsCache.pagesPerDay||0} pages/day • ${statsCache.robots||1} robots`;
    }catch(e){}
    bar.querySelector("button").onclick=async()=>{
      const url=prompt("Index karanna ona website link eka danna (https://...)");
      if(!url)return;
      try{
        const r=await fetch(`${workerBase()}/crawl/submit`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url})});
        const d=await r.json().catch(()=>({}));
        alert(r.ok?"Hari! RESearchBot eka site eka balala index karanawa 🤖":(d.error||"Submit karanna bari una"));
      }catch(e){alert("Submit karanna bari una");}
    };
  });
  mo.observe(document.body,{childList:true,subtree:true});
})();


/* ===== SERP pagination (Google-style, robot 4 run 8): summary box +
   REAL numbered pages — 10 result cards visible per page, Previous/Next,
   page-1-only features (summary/PAA/knowledge panel/entity strips) hidden
   on later pages. Replaces the v172 block that fleet merges had triplicated
   (3 observers + 3 click handlers, Next fired load-more 3x) and whose page
   buttons only scrolled while every card stayed visible. ===== */
(function(){
  const css=document.createElement("style");css.textContent=`
  .rc-sitewrap{display:flex;flex-direction:column;min-width:0;line-height:1.25}
  .rc-crumb{font-size:12px;color:var(--mu);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:78vw}
  .rc-date{color:var(--mu)}
  .rc-sitelinks{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;margin:8px 0 2px 14px}
  .rc-sitelinks a{color:var(--ac);text-decoration:none;font-size:15px;padding:4px 0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .rc-sitelinks a:hover{text-decoration:underline}
  @media(max-width:560px){.rc-sitelinks{grid-template-columns:1fr;margin-left:6px}}
  .rs-summary{border:1px solid var(--bd);border-radius:16px;padding:16px 18px;margin:10px 0 16px;background:var(--card)}
  .rs-summary h3{margin:0 0 8px;font-size:17px}
  .rs-summary p{margin:0;font-size:15px;line-height:1.6}
  .rs-summary .rs-src{margin-top:10px;font-size:13px;color:var(--mu)}
  .rs-summary img{float:right;width:96px;height:96px;object-fit:cover;border-radius:12px;margin:0 0 8px 12px}
  .rs-pages{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;margin:22px 0 8px}
  .rs-pages button{min-width:44px;min-height:44px;border-radius:999px;border:1px solid var(--bd);background:transparent;color:var(--ac);font-size:15px;cursor:pointer;padding:6px 12px}
  .rs-pages button.on{background:var(--ac);color:#fff;font-weight:700}
  .rs-pages .rs-logo{font-size:20px;font-weight:700;letter-spacing:1px;margin-right:8px}
  .web-results.rs-pg2>.rs-summary,.web-results.rs-pg2>.rs-paa,.web-results.rs-pg2>.rs-kpanel,.web-results.rs-pg2>.rs-ent,.web-results.rs-pg2>.rs-correction{display:none}
  .vid-meta{display:block;font-size:12px;color:var(--mu);margin-top:2px}`;
  document.head.appendChild(css);
  const PER=10;let curPage=1,lastK="",pending=0;
  /*RS_PAGES_START*/
  function rsPageSlice(total,page,per){const pages=Math.max(1,Math.ceil(total/per));const cur=Math.min(Math.max(1,page),pages);return{pages,cur,start:(cur-1)*per,end:Math.min(total,cur*per)};}
  /*RS_PAGES_END*/
  if(typeof window!=="undefined")window.RS_PAGE_SLICE=rsPageSlice;
  function apply(wb){
    const cards=[...wb.querySelectorAll(":scope > .rc")];
    const {pages,cur,start,end}=rsPageSlice(cards.length,curPage,PER);
    curPage=cur;
    cards.forEach((c,i)=>{c.style.display=(i>=start&&i<end)?"":"none";});
    wb.classList.toggle("rs-pg2",cur>1);
    const lm=wb.querySelector(".rsr-loadmore");
    if(lm)lm.style.display=cards.length>PER?"none":"";
    const host=wb.parentElement||wb; /*RS_SERP16 pagination-bottom*/
    let bar=host.querySelector(":scope > .rs-pages")||wb.querySelector(".rs-pages");
    if(cards.length>PER){
      if(!bar){bar=document.createElement("nav");bar.className="rs-pages";bar.setAttribute("aria-label","Result pages");}
      const hasMore=(typeof WEB_HAS_MORE!=="undefined"&&WEB_HAS_MORE);
      const sig=cards.length+"|"+cur+"|"+(hasMore?"1":"0");
      if(bar.dataset.sig!==sig){
        bar.dataset.sig=sig;
        bar.innerHTML=`<span class="rs-logo">RESearch</span>`
          +(cur>1?`<button type="button" data-rsprev="1">‹ Previous</button>`:"")
          +Array.from({length:pages},(_,i)=>`<button type="button" data-rspage="${i+1}" class="${i+1===cur?"on":""}"${i+1===cur?' aria-current="page"':""}>${i+1}</button>`).join("")
          +((cur<pages||hasMore)?`<button type="button" data-rsnext="1">Next ›</button>`:"");
      }
      const also=host.querySelector(":scope > .rs-also"); /*RS_SERP16 pagination-bottom*/
      if(also){if(bar.nextElementSibling!==also)host.insertBefore(bar,also);}
      else if(bar!==host.lastElementChild)host.appendChild(bar);
    }else if(bar)bar.remove();
    return{pages,cur};
  }

  /*RS_FEATURED_START*/
  /* Google featured-snippet shapes (robot 4 run 10): how-to/recipe queries
     get a numbered steps list extracted from sourced text (never invented);
     when no real steps are in the snippets, the box lists the step-by-step
     source pages instead of a definition. Definition queries get one short
     paragraph (~60 words), not four bullets. */
  function rsFeatured(q,sm,results){
    const raw=String(q||"").trim();
    const text=String((sm&&sm.text)||"").trim();
    const sents=t=>String(t||"").split(/(?<=[.!?])\s+/).map(x=>x.trim()).filter(x=>x.length>20);
    const howto=/^(how\s+(to|do\s+i|can\s+i)|steps?\s+to|recipe\s+for)\b/i.test(raw)||/\b(recipe|step[-\s]by[-\s]step|ingredients)\b/i.test(raw);
    const heading=howto?(raw.charAt(0).toUpperCase()+raw.slice(1)):((sm&&sm.title)||"Summary");
    if(howto){
      const verbs=/^(wash|rinse|soak|drain|add|pour|mix|stir|cook|boil|heat|preheat|place|put|cut|chop|combine|bring|reduce|cover|let|serve|open|click|select|choose|enter|fill|submit|visit|download|install|turn|press|set|remove|check|go\s+to|sign|create|upload|apply)\b/i;
      const seen=new Set(),steps=[];
      const pool=[text].concat((results||[]).filter(r=>!/youtube\.com|facebook\.com|instagram\.com|tiktok\.com/i.test(r.url||"")).map(r=>r.snippet||""));
      for(const chunk of pool){
        const parts=String(chunk).split(/(?<=[.!?])\s+|\s*;\s*|\s+\d+[.)]\s+/);
        for(let part of parts){
          part=part.replace(/^step\s*\d+\s*[:.\-]\s*/i,"").trim();
          if(part.length<15||part.length>190)continue;
          if(!verbs.test(part))continue;
          const key=part.toLowerCase().slice(0,60);
          if(seen.has(key))continue;
          seen.add(key);steps.push(part.replace(/\s+/g," "));
          if(steps.length>=8)break;
        }
        if(steps.length>=8)break;
      }
      const intro=sents(text).slice(0,2).join(" ").slice(0,340);
      if(steps.length>=3)return{kind:"steps",heading,intro,steps,sources:[]};
      const sources=(results||[]).filter(r=>r.url&&!/wikipedia\.org|youtube\.com|facebook\.com|instagram\.com|tiktok\.com/i.test(r.url)
        &&/recipe|how\s+to|step|ingredients|method|guide/i.test((r.title||"")+" "+(r.snippet||"")))
        .slice(0,4).map(r=>{let host="";try{host=new URL(r.url).hostname.replace(/^www\./,"");}catch(e){}return{title:r.title||r.url,url:r.url,host};});
      if(sources.length)return{kind:"howto-sources",heading,intro,steps:[],sources};
      return{kind:"para",heading,intro,steps:[],sources:[]};
    }
    if(/^(what\s+is|what\s+are|define|definition\s+of|meaning\s+of|explain)\b/i.test(raw)||/\b(definition|meaning)\s*$/.test(raw)){
      let para="",words=0;
      for(const sent of sents(text)){
        const w=sent.split(/\s+/).length;
        if(words&&words+w>70)break;
        para+=(para?" ":"")+sent;words+=w;
        if(words>=45)break;
      }
      return{kind:"para",heading,intro:para||text.slice(0,340),steps:[],sources:[]};
    }
    return{kind:"bullets",heading,intro:"",steps:[],sources:[],bullets:sents(text).filter(x=>x.length>30).slice(0,3)};
  }
  /*RS_FEATURED_END*/
  if(typeof window!=="undefined")window.RS_FEATURED=rsFeatured;
  const mo=new MutationObserver(()=>{
    const wb=document.querySelector(".web-results");if(!wb)return;
    if(wb.dataset.k&&wb.dataset.k!==lastK){lastK=wb.dataset.k;curPage=1;pending=0;}
    if(wb.querySelector(".rs-ent"))document.querySelectorAll(".img-strip,.vid-strip,.news-strip").forEach(el=>{el.style.display="none";});
    const aio=document.querySelector(".aio .thread"); /*RS_SERP16 one-summary*/
    const aioText=aio?aio.textContent.trim():"";
    const aioLive=aioText.length>120&&!/no reliable sources|no direct answer/i.test(aioText);
    if(aioLive)wb.querySelectorAll(".rs-summary").forEach(el=>{if(el.dataset.kind!=="steps"&&el.dataset.kind!=="howto-sources")el.style.display="none";});
    if(window.WEB_SUMMARY&&!wb.querySelector(".rs-summary")&&!aioLive){
      const sm=window.WEB_SUMMARY;
      const f=rsFeatured((typeof Q==="string"&&Q)||"",sm,(typeof WEB_RS!=="undefined"&&WEB_RS)||[]);
      const box=document.createElement("div");box.className="rs-summary";box.dataset.kind=f.kind;
      box.innerHTML=`<h3>${esc(f.heading)}</h3>${sm.image?`<img loading="lazy" decoding="async" alt="" src="${esc(sm.image)}">`:""}`
        +(f.intro?`<p>${esc(f.intro)}</p>`:"")
        +(f.kind==="steps"?`<ol style="margin:10px 0 0;padding-left:22px">${f.steps.map(x=>`<li style="margin:6px 0;line-height:1.55">${esc(x)}</li>`).join("")}</ol>`:"")
        +(f.kind==="howto-sources"?`<div style="margin-top:10px;font-weight:600">Step-by-step pages:</div><ol style="margin:6px 0 0;padding-left:22px">${f.sources.map(x=>`<li style="margin:6px 0;line-height:1.55"><a href="${esc(x.url)}">${esc(x.title)}</a>${x.host?` <span class="mu">— ${esc(x.host)}</span>`:""}</li>`).join("")}</ol>`:"")
        +(f.kind==="bullets"&&f.bullets.length>1?`<ul style="margin:0;padding-left:20px">${f.bullets.map(b=>`<li style="margin:6px 0;line-height:1.55">${esc(b)}</li>`).join("")}</ul>`:"")
        +(f.kind==="bullets"&&f.bullets.length<=1?`<p>${esc(sm.text||"")}</p>`:"")
        +`<div class="rs-src">Source: <a href="${esc(sm.url||"#")}">${esc(sm.source||sm.title||"")}</a></div>`;
      const stats=wb.querySelector(".stats");
      if(stats)stats.insertAdjacentElement("afterend",box);else wb.prepend(box);
    }
    const cards=wb.querySelectorAll(":scope > .rc").length;
    if(pending&&cards>(pending-1)*PER){curPage=pending;pending=0;}
    if(cards)apply(wb);
  });
  mo.observe(document.body,{childList:true,subtree:true});
  document.addEventListener("click",e=>{
    const wb=document.querySelector(".web-results");if(!wb)return;
    const go=n=>{curPage=n;apply(wb);wb.scrollIntoView({behavior:"smooth",block:"start"});};
    const pg=e.target.closest("[data-rspage]");
    if(pg){go(+pg.dataset.rspage);return;}
    if(e.target.closest("[data-rsprev]")){go(Math.max(1,curPage-1));return;}
    if(e.target.closest("[data-rsnext]")){
      const cards=wb.querySelectorAll(":scope > .rc").length;
      const pages=Math.max(1,Math.ceil(cards/PER));
      if(curPage<pages){go(curPage+1);return;}
      const btn=wb.querySelector(".rsr-loadmore");
      if(btn&&!btn.disabled){pending=curPage+1;btn.click();}
    }
  });
})();

/* ===== v167: Google-style "People also ask" (SERP feature) =====
   Google shows an expandable related-questions group mid-SERP; expanding a
   question shows an extracted answer passage with its source link, and more
   questions appear as you use it. RESearch version: questions are built from
   the query topic, each answer is the best-matching result snippet (quoted,
   never invented) with its source, and only questions with a genuinely
   on-topic snippet are shown — no snippet match, no block. Entity/site
   SERPs already carry their own blocks, so this is for informational
   queries. "Search this question" reuses the existing .paa-q handler. */
(function(){
  const css=document.createElement("style");css.textContent=`
  .rs-paa{border:1px solid var(--bd);border-radius:16px;padding:6px 18px 12px;margin:14px 0;background:var(--card)}
  .rs-paa h3{margin:12px 0 6px;font-size:18px}
  .rs-paa details{border-top:1px solid var(--bd);padding:4px 0}
  .rs-paa summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;gap:12px;align-items:center;padding:12px 2px;font-size:16px;min-height:44px}
  .rs-paa summary::-webkit-details-marker{display:none}
  .rs-paa summary::after{content:"⌄";color:var(--mu);font-size:20px;line-height:1}
  .rs-paa details[open] summary::after{content:"⌃"}
  .rs-paa .rs-paa-a{margin:2px 2px 12px;font-size:15px;line-height:1.6}
  .rs-paa .rs-paa-src{font-size:13px;color:var(--mu);margin:8px 0}
  .rs-paa .rs-paa-src a{color:var(--ac);text-decoration:none}
  .rs-paa .paa-q{border:1px solid var(--bd);background:transparent;color:var(--ac);border-radius:999px;padding:8px 14px;font-size:14px;cursor:pointer;min-height:40px}
  .rs-paa-more{width:100%;border:0;border-top:1px solid var(--bd);background:transparent;color:var(--ac);padding:13px;font-size:15px;cursor:pointer;min-height:44px}`;
  document.head.appendChild(css);
  /*RS_PAA_BUILD_START*/
  /* RS_PAA2 (robot 4 run 12): Google People also ask rows are real questions,
     and the expanded answer is the passage that addresses that question.
     Before: rows like "Photosynthesis in Sri Lanka" / "Photosynthesis past
     papers and answers" (not questions), "What does photosynthesis need?",
     "How to learn photosynthesis?", and the answer was the whole result
     snippet even when the keyword signal was only in the page title.
     Now: every row is a grammatical question (is/are by topic), the keyword
     must appear in the answer sentence itself, and the answer is that
     sentence (plus the next one when short), quoted from the snippet. */
  function rsPaaBuild(q,results){
    const raw=String(q||"").trim().replace(/\?+$/,"");
    if(raw.length<3||!Array.isArray(results)||results.length<3)return [];
    const topic=raw.replace(/^(what|how|why|when|where|who|which|can|could|is|are|do|does|explain|define|describe)\b\s*(is|are|was|were|do|does|did|to|the|a|an)?\s+/i,"").trim()||raw;
    const stop=new Set(["what","how","why","when","where","which","with","from","that","this","about","sri","lanka","the","and","for","are","does","work","works","important","examples","example"]);
    const terms=[...new Set(topic.toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>=4&&!stop.has(w)))];
    if(!terms.length||topic.split(/\s+/).length>5)return [];
    if(/\b(best|buy|price|prices|cheap|offer|offers|sale|login|download|near me|under \d|rs\.? ?\d)\b/i.test(raw))return [];
    const singularS=/\b(photosynthesis|physics|mathematics|maths|news|series|species|economics|politics|genetics|mechanics|optics|thermodynamics|business|process|gas|water|energy|electricity|gravity|friction|magnetism)$/i;
    const plural=/s$/i.test(topic)&&!/ss$/i.test(topic)&&!singularS.test(topic);
    const isAre=plural?"are":"is",doesDo=plural?"do":"does";
    const howto=/^how\s+(to|do\s+i|can\s+i)\b/i.test(raw)||/\brecipe\b/i.test(raw);
    const thing=topic.replace(/^(make|cook|prepare|bake|create|do)\s+/i,"").trim()||topic;
    const templates=howto?[
      {q:`What ingredients do you need for ${thing}?`,kw:["ingredients","ingredient","need","needs"]},
      {q:`How long does ${thing} take to make?`,kw:["minutes","minute","hours","hour","mins"]},
      {q:`What is ${thing} served with?`,kw:["served","serve with","serving"]},
      {q:`What is ${thing}?`,kw:["means","definition","traditional","is a ","is the "]},
      {q:`How is ${thing} made in Sri Lanka?`,kw:["sri lanka","lankan","sinhala"]},
    ]:[
      {q:`What ${isAre} ${topic}?`,kw:["means","definition","refers to","is a ","is the ","are the "]},
      {q:`Why ${isAre} ${topic} important?`,kw:["important","benefit","role","essential","helps","without"]},
      {q:`What is needed for ${topic}?`,kw:["need","needs","require","requires","necessary"]},
      {q:`What happens during ${topic}?`,kw:["during","converted","produces","produce","released","process"]},
      {q:`How ${doesDo} ${topic} work?`,kw:["process","works","steps","through"]},
      {q:`What are examples of ${topic}?`,kw:["example","examples","such as","including","types"]},
      {q:`How is ${topic} taught in Sri Lanka?`,kw:["sri lanka","lankan","colombo","syllabus","taught"]},
      {q:`How can you learn about ${topic}?`,kw:["learn","guide","tutorial","lessons","classes","course","unit","study"]},
      {q:`What are the types of ${topic}?`,kw:["types","kinds","categories","forms"]},
      {q:`Where can you find ${topic} past papers and answers?`,kw:["past paper","past papers","marking scheme","answers","exam"]},
    ];
    const usedUrl=new Set();const usedAns=new Set();const out=[];
    for(const t of templates){
      if(t.q.toLowerCase()===raw.toLowerCase()+"?")continue;
      if(/Sri Lanka/i.test(t.q)&&/sri lanka/i.test(topic))continue;
      let best=null,bestScore=0,bestAns="";
      for(const r of results){
        const snip=String(r.snippet||"").trim().replace(/\s+/g," ");
        if(snip.length<60||!r.url||usedUrl.has(r.url))continue;
        const sents=snip.split(/(?<=[.!?])\s+/).map(x=>x.trim()).filter(x=>x.length>=30);
        const pool=sents.length?sents:[snip];
        for(let i=0;i<pool.length;i++){
          const sent=pool[i],low=sent.toLowerCase();
          if(usedAns.has(low.slice(0,80)))continue;
          const kwHits=t.kw.filter(w=>low.includes(w)).length;
          if(!kwHits)continue;
          const termHits=terms.filter(w=>low.includes(w)).length;
          const snipTerm=terms.some(w=>snip.toLowerCase().includes(w));
          if(!snipTerm)continue;
          const score=kwHits*3+termHits*2+(sent.length<=260?1:0);
          if(score>bestScore){
            bestScore=score;best=r;
            bestAns=sent;
            if(!termHits&&i>0&&pool[i-1].length+sent.length<=420)bestAns=pool[i-1]+" "+sent;
            else if(sent.length<170&&pool[i+1]&&sent.length+pool[i+1].length<=420)bestAns=sent+" "+pool[i+1];
          }
        }
      }
      if(best&&bestScore>=4&&bestAns.length>=30){
        usedUrl.add(best.url);usedAns.add(bestAns.toLowerCase().slice(0,80));
        let ans=bestAns;if(ans.length>420){ans=ans.slice(0,420);const cut=Math.max(ans.lastIndexOf(". "),ans.lastIndexOf("! "),ans.lastIndexOf("? "));ans=cut>180?ans.slice(0,cut+1):ans.replace(/\s+\S*$/,"")+"\u2026";}
        out.push({question:t.q,answer:ans,title:best.title||best.url,url:best.url});
      }
    }
    return out.length>=2?out.slice(0,8):[];
  }
  /*RS_PAA_BUILD_END*/
  if(typeof window!=="undefined")window.RS_PAA_BUILD=rsPaaBuild;
  const mo=new MutationObserver(()=>{
    const wb=document.querySelector(".web-results");if(!wb)return;
    const q=(typeof Q==="string"&&Q)||"";
    const old=wb.querySelector(".rs-paa");
    if(old&&old.dataset.q!==q)old.remove();
    if(wb.querySelector(".rs-paa")||window.WEB_ENTITY)return;
    const cards=[...wb.querySelectorAll(":scope > .rc")];
    if(cards.length<3||typeof WEB_RS==="undefined"||!WEB_RS.length)return;
    const items=rsPaaBuild(q,WEB_RS);
    if(!items.length)return;
    const box=document.createElement("section");box.className="rs-paa";box.dataset.q=q;
    box.setAttribute("aria-label","People also ask");
    const itemHtml=(x,hidden)=>`<details${hidden?' class="rs-paa-extra" hidden':""}><summary>${esc(x.question)}</summary>`
      +`<div class="rs-paa-a">${esc(x.answer)}`
      +`<div class="rs-paa-src">Source: <a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a></div>`
      +`<button type="button" class="paa-q" data-sq="${esc(x.question)}">Search this question</button></div></details>`;
    box.innerHTML=`<h3>People also ask</h3>`
      +items.slice(0,4).map(x=>itemHtml(x,false)).join("")
      +items.slice(4).map(x=>itemHtml(x,true)).join("")
      +(items.length>4?`<button type="button" class="rs-paa-more">Show more questions ⌄</button>`:"");
    const more=box.querySelector(".rs-paa-more");
    if(more)more.addEventListener("click",()=>{
      box.querySelectorAll(".rs-paa-extra").forEach(el=>el.hidden=false);
      more.remove();
    });
    cards[2].insertAdjacentElement("afterend",box);
  });
  mo.observe(document.body,{childList:true,subtree:true});
})();

/* ===== Travel transport: flights, trains, buses, hotel prices, 7-day weather (Google Travel style, key-free) ===== */
/*RS_TRANSPORT_START*/
const TT_PLACES=[["Colombo",6.9271,79.8612],["Negombo",7.2008,79.8737],["Kandy",7.2906,80.6337],["Galle",6.0329,80.2168],["Ella",6.8667,81.0466],["Mirissa",5.9483,80.4716],["Hikkaduwa",6.1395,80.1063],["Sigiriya",7.957,80.7603],["Dambulla",7.8742,80.6511],["Nuwara Eliya",6.9497,80.7891],["Jaffna",9.6615,80.0255],["Trincomalee",8.5874,81.2152],["Anuradhapura",8.3114,80.4037],["Polonnaruwa",7.9403,81.0188],["Batticaloa",7.731,81.6747],["Matara",5.9549,80.555],["Arugam Bay",6.8404,81.8368],["Hambantota",6.1241,81.1185],["Dubai",25.2048,55.2708],["Singapore",1.3521,103.8198],["Bangkok",13.7563,100.5018],["Kuala Lumpur",3.139,101.6869],["Chennai",13.0827,80.2707],["Malé",4.1755,73.5093],["London",51.5074,-0.1278],["Tokyo",35.6762,139.6503]];
const TT_ROUTES=[["Colombo","Kandy","train"],["Colombo","Galle","train"],["Colombo","Ella","bus"],["Colombo","Jaffna","train"],["Colombo","Dubai","flights"],["Colombo","Singapore","flights"],["Kandy","Ella","bus"],["Colombo","Mirissa","bus"]];
function ttIsoPlus(n){const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function ttIsoAdd(ds,n){const[a,b,c]=String(ds).split("-").map(Number);const d=new Date(Date.UTC(a,b-1,c));d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function ttPlaceCoord(name){const q=String(name||"").trim().toLowerCase();if(!q)return null;const p=TT_PLACES.find(x=>x[0].toLowerCase()===q)||TT_PLACES.find(x=>q.includes(x[0].toLowerCase()));return p?{name:p[0],lat:p[1],lng:p[2]}:null;}
function ttFlightUrl(from,to,date,ret,pax,cabin){
  let q=`Flights from ${from} to ${to} on ${date}`;
  q+=ret?` returning ${ret}`:" one way";
  if(cabin==="business")q+=" business class";
  if(+pax>1)q+=` ${+pax} passengers`;
  return "https://www.google.com/travel/flights?q="+encodeURIComponent(q)+"&gl=LK&curr=LKR";
}
function ttHotelUrl(to,date,ret,pax,opts){
  opts=opts||{};
  const out=ret&&ret>date?ret:ttIsoAdd(date,1);
  let u="https://www.booking.com/searchresults.html?ss="+encodeURIComponent(to)+"&checkin="+date+"&checkout="+out+"&group_adults="+(+pax||1)+"&no_rooms="+(+opts.rooms||1)+"&selected_currency=LKR";
  if(+opts.children>0)u+="&group_children="+(+opts.children);
  if(["price","review_score","distance_from_search"].includes(opts.sort))u+="&order="+opts.sort;
  if(opts.freeCancel)u+="&nflt="+encodeURIComponent("fc=2");
  return u;
}
function ttGoogleHotelUrl(to,date,ret,pax){
  const q="hotels in "+to+(date?" check-in "+date:"")+(ret&&ret>date?" check-out "+ret:"")+(+pax>1?" "+(+pax)+" guests":"");
  return "https://www.google.com/travel/hotels?q="+encodeURIComponent(q)+"&gl=LK&curr=LKR";
}
function ttHotelState(){
  let st={};try{st=JSON.parse(localStorage.getItem("rs_hotel_search")||"{}");}catch(e){}
  const ci=st.checkin&&st.checkin>=ttIsoPlus(0)?st.checkin:ttIsoPlus(7);
  const co=st.checkout&&st.checkout>ci?st.checkout:ttIsoAdd(ci,1);
  return {dest:st.dest||"Kandy",checkin:ci,checkout:co,adults:+st.adults||2,rooms:+st.rooms||1,children:+st.children||0,sort:st.sort||"price",freeCancel:!!st.freeCancel};
}
function ttHotelCardUrl(name,area){
  const st=ttHotelState();
  return ttHotelUrl(name+" "+area+" Sri Lanka",st.checkin,st.checkout,st.adults,{rooms:st.rooms,children:st.children,sort:st.sort,freeCancel:st.freeCancel});
}
function ttHotelSearchCard(){
  const st=ttHotelState();
  const opts=TT_PLACES.slice(0,18).map(p=>`<option value="${esc(p[0])}">`).join("");
  const chips=["Kandy","Ella","Galle","Mirissa","Sigiriya","Colombo","Nuwara Eliya","Jaffna"].map(c=>`<button type="button" class="pill pill-btn" data-ht-city="${c}" style="margin:2px;font-size:12px">🏨 ${c}</button>`).join("");
  const sel=(id,label,vals,cur)=>`<label class="mu" style="font-size:12px">${label}<select id="${id}" class="ctl" style="display:block">${vals.map(n=>`<option value="${n}"${+cur===n?" selected":""}>${n}</option>`).join("")}</select></label>`;
  return `<div class="card" style="margin-top:10px"><b>🏨 Hotel මිල සොයන්න</b>
    <div class="mu" style="font-size:12px;margin:2px 0 6px">දිනය, අමුත්තන් සහ sort එක අනුව Booking.com / Google Hotels LKR මිල. මිල partner site එකෙන් confirm කරන්න.</div>
    <input id="ht-dest" class="fi" list="ht-places" value="${esc(st.dest)}" placeholder="ප්‍රදේශය හෝ hotel නම (උදා: Ella)" aria-label="Hotel destination" style="width:100%">
    <datalist id="ht-places">${opts}</datalist>
    <div style="margin-top:6px">${chips}</div>
    <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">
      <label class="mu" style="font-size:12px">Check-in<input id="ht-in" type="date" class="fi" value="${st.checkin}" min="${ttIsoPlus(0)}" style="display:block"></label>
      <label class="mu" style="font-size:12px">Check-out<input id="ht-out" type="date" class="fi" value="${st.checkout}" min="${ttIsoPlus(0)}" style="display:block"></label>
      ${sel("ht-adults","වැඩිහිටියන්",[1,2,3,4,5,6],st.adults)}
      ${sel("ht-rooms","කාමර",[1,2,3,4],st.rooms)}
      ${sel("ht-children","ළමයින්",[0,1,2,3],st.children)}
      <label class="mu" style="font-size:12px">Sort<select id="ht-sort" class="ctl" style="display:block">
        <option value="price"${st.sort==="price"?" selected":""}>💰 අඩු මිල මුලින්</option>
        <option value="review_score"${st.sort==="review_score"?" selected":""}>⭐ හොඳ review මුලින්</option>
        <option value="distance_from_search"${st.sort==="distance_from_search"?" selected":""}>📍 ළඟම මුලින්</option>
      </select></label>
      <label class="mu" style="font-size:12px;display:flex;align-items:center;gap:4px;padding-top:16px"><input id="ht-fc" type="checkbox"${st.freeCancel?" checked":""}> Free cancellation</label>
    </div>
    <button type="button" class="btn pri" data-ht-go style="margin-top:8px">🔎 මිල බලන්න</button>
    <div id="ht-result" role="status" style="margin-top:8px"></div>
  </div>`+ttFreshStripHtml();
}
function ttHotelGo(){
  const v=id=>((document.getElementById(id)||{}).value||"").trim();
  const dest=v("ht-dest"),ci=v("ht-in")||ttIsoPlus(7),co=v("ht-out"),adults=v("ht-adults")||2,rooms=v("ht-rooms")||1,children=v("ht-children")||0,sort=v("ht-sort")||"price";
  const fc=!!(document.getElementById("ht-fc")||{}).checked;
  const out=document.getElementById("ht-result");if(!out)return;
  if(!dest){out.innerHTML='<p class="mu" style="font-size:13px">ප්‍රදේශය හෝ hotel නම ලියන්න.</p>';return;}
  if(co&&co<=ci){out.innerHTML='<p class="mu" style="font-size:13px">Check-out දිනය, check-in දිනයට පස්සේ වෙන්න ඕන.</p>';return;}
  const checkout=co||ttIsoAdd(ci,1);
  const nights=Math.max(1,Math.round((new Date(checkout)-new Date(ci))/86400000));
  try{localStorage.setItem("rs_hotel_search",JSON.stringify({dest,checkin:ci,checkout,adults:+adults,rooms:+rooms,children:+children,sort,freeCancel:fc}));}catch(e){}ttStamp("hotel");
  document.querySelectorAll("[data-ht-price]").forEach(a=>{const[nm,ar]=a.dataset.htPrice.split("|");a.href=ttHotelCardUrl(nm,ar);});
  const card=(href,title,sub)=>`<a class="btn" style="display:block;text-decoration:none;margin:6px 0;text-align:left" target="_blank" rel="noopener" href="${esc(href)}"><b>${title}</b><div class="mu" style="font-size:12px">${sub}</div></a>`;
  out.innerHTML=`<b>${esc(dest)}</b> <span class="mu" style="font-size:12px">${esc(ci)} → ${esc(checkout)} · රාත්‍රී ${nights} · වැඩිහිටියන් ${esc(adults)} · කාමර ${esc(rooms)}${+children?` · ළමයින් ${esc(children)}`:""}</span>`
    +card(ttHotelUrl(dest,ci,checkout,adults,{rooms,children,sort,freeCancel:fc}),"🏨 Booking.com — "+esc(dest)+" මිල","LKR මිල, "+(sort==="price"?"අඩු මිල මුලින්":sort==="review_score"?"හොඳ review මුලින්":"ළඟම මුලින්")+(fc?", free cancellation":""))
    +card(ttGoogleHotelUrl(dest,ci,checkout,adults),"🏨 Google Hotels — මිල compare කරන්න","සියලු booking sites එකම තැනින්, LKR")
    +`<button type="button" class="btn" style="display:block;width:100%;text-align:left;margin:6px 0" data-tr-search="${esc("best hotels in "+dest+" Sri Lanka price")}">🔎 RESearch එකේ ${esc(dest)} hotels සොයන්න</button>`;
}
function ttMapsUrl(from,to,mode){return "https://www.google.com/maps/dir/?api=1&origin="+encodeURIComponent(from)+"&destination="+encodeURIComponent(to)+"&travelmode="+mode;}
function ttWxLabel(code){
  if(code===0)return "☀️ පැහැදිලි";if(code<=2)return "🌤️ අර්ධ වලාකුළු";if(code===3)return "☁️ වලාකුළු";
  if(code===45||code===48)return "🌫️ මීදුම";if(code>=51&&code<=57)return "🌦️ පොද වැස්ස";
  if(code>=61&&code<=67)return "🌧️ වැස්ස";if(code>=80&&code<=82)return "🌦️ වැසි වාර";
  if(code>=95)return "⛈️ අකුණු වැස්ස";return "🌡️";
}
function ttTransportTab(){
  let st={};try{st=JSON.parse(localStorage.getItem("rs_transport")||"{}");}catch(e){}
  const from=st.from||"Colombo",to=st.to||"Kandy",date=st.date&&st.date>=ttIsoPlus(0)?st.date:ttIsoPlus(7),ret=st.ret&&st.ret>=date?st.ret:"",pax=st.pax||1;
  const opts=TT_PLACES.map(p=>`<option value="${esc(p[0])}">`).join("");
  const chips=TT_ROUTES.map(r=>`<button type="button" class="pill pill-btn" data-tr-route="${esc(r[0])}|${esc(r[1])}|${r[2]}" style="margin:2px;font-size:12px">${r[2]==="flights"?"✈️":r[2]==="train"?"🚆":"🚌"} ${esc(r[0])} → ${esc(r[1])}</button>`).join("");
  return `<p class="mu" style="font-size:13px">ගුවන් ගමන්, දුම්රිය, බස්, හෝටල් මිල සහ දින 7 කාලගුණය එකම තැනින්. මිල සහ වේලා partner/official site එකෙන් confirm කරන්න.</p>
  <div class="card">
    <div class="row" style="flex-wrap:wrap;gap:6px">
      <input id="tr-from" class="fi" list="tr-places" value="${esc(from)}" placeholder="කොහෙන්ද? (Colombo)" aria-label="From" style="flex:1;min-width:130px">
      <button type="button" class="btn" data-tr-swap aria-label="Swap from and to">⇄</button>
      <input id="tr-to" class="fi" list="tr-places" value="${esc(to)}" placeholder="කොහෙටද? (Kandy)" aria-label="To" style="flex:1;min-width:130px">
      <datalist id="tr-places">${opts}</datalist>
    </div>
    <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">
      <label class="mu" style="font-size:12px">යන දිනය<input id="tr-date" type="date" class="fi" value="${date}" min="${ttIsoPlus(0)}" style="display:block"></label>
      <label class="mu" style="font-size:12px">එන දිනය (අවශ්‍ය නම්)<input id="tr-return" type="date" class="fi" value="${esc(ret)}" min="${ttIsoPlus(0)}" style="display:block"></label>
      <label class="mu" style="font-size:12px">මගීන්<select id="tr-pax" class="ctl" style="display:block">${[1,2,3,4,5,6].map(n=>`<option value="${n}"${+pax===n?" selected":""}>${n}</option>`).join("")}</select></label>
      <label class="mu" style="font-size:12px">Class<select id="tr-cabin" class="ctl" style="display:block"><option value="economy">Economy</option><option value="business">Business</option></select></label>
    </div>
    <div style="margin-top:8px">${chips}</div>
    <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:10px">
      <button type="button" class="btn pri" data-tr="flights">✈️ Flights මිල</button>
      <button type="button" class="btn pri" data-tr="train">🚆 දුම්රිය</button>
      <button type="button" class="btn pri" data-tr="bus">🚌 බස්</button>
      <button type="button" class="btn" data-tr="hotels">🏨 Hotel මිල</button>
      <button type="button" class="btn" data-tr="weather">🌤️ දින 7 කාලගුණය</button>
      <button type="button" class="btn" data-tr="maps">🧭 Map දිශා</button>
      <button type="button" class="btn" data-tr-save>⭐ ගමන save කරන්න</button>
    </div>
    <div id="tr-out" role="status" style="margin-top:10px"></div>
  </div>`+ttFreshStripHtml()+ttStationsHtml()+ttBusHtml()+ttSavedHtml();
}
function ttTransportGo(mode){
  const v=id=>((document.getElementById(id)||{}).value||"").trim();
  const from=v("tr-from"),to=v("tr-to"),date=v("tr-date")||ttIsoPlus(7),ret=v("tr-return"),pax=v("tr-pax")||1,cabin=v("tr-cabin");
  const out=document.getElementById("tr-out");if(!out)return;
  if(!from||!to){out.innerHTML='<p class="mu" style="font-size:13px">කොහෙන්ද සහ කොහෙටද කියලා දෙකම ලියන්න.</p>';return;}
  if(ret&&ret<date){out.innerHTML='<p class="mu" style="font-size:13px">එන දිනය, යන දිනයට පස්සේ දිනයක් වෙන්න ඕන.</p>';return;}
  try{localStorage.setItem("rs_transport",JSON.stringify({from,to,date,ret,pax}));}catch(e){}ttStamp(mode);window.__ttLastMode=mode;
  const card=(href,title,sub)=>`<a class="btn" style="display:block;text-decoration:none;margin:6px 0;text-align:left" target="_blank" rel="noopener" href="${esc(href)}"><b>${title}</b><div class="mu" style="font-size:12px">${sub}</div></a>`;
  const head=`<b>${esc(from)} → ${esc(to)}</b> <span class="mu" style="font-size:12px">${esc(date)}${ret?" → "+esc(ret):""} · මගීන් ${esc(pax)}</span>`+ttCheckedNote();
  if(mode==="flights"){
    out.innerHTML=head+card(ttFlightUrl(from,to,date,ret,pax,cabin),"✈️ Google Flights — මිල බලන්න","සියලු airlines, LKR මිල, දිනය අනුව")
      +card(ttFlightCalUrl(from,to),"📅 අඩු මිල දින බලන්න (price calendar)","Google Flights — දින අනුව අඩුම මිල, live")
      +card("https://www.srilankan.com","🇱🇰 SriLankan Airlines","Official site එකෙන් book කරන්න");
  }else if(mode==="train"){
    out.innerHTML=head+card("https://seatreservation.railway.gov.lk","🚆 දුම්රිය ආසන වෙන් කරන්න (official)","Seat reservation — දින 30කට කලින් සිට, ගමනට පැය 2කට කලින් දක්වා")
      +card("https://www.railway.gov.lk","🚉 Sri Lanka Railways","කාලසටහන සහ නිවේදන")
      +card(ttMapsUrl(from,to,"transit"),"🗺️ Google Maps — දුම්රිය/බස් දිශා","වේලා සහ මාර්ගය")
      +'<p class="mu" style="font-size:12px">දුම්රිය සේවා වෙනස් වෙන්න පුළුවන්. ගමනට කලින් official site එකෙන් confirm කරන්න.</p>';
  }else if(mode==="bus"){
    out.innerHTML=head+card(ttMapsUrl(from,to,"transit"),"🚌 Google Maps — බස් දිශා","බස් නැවතුම්, වේලා සහ මාර්ගය")
      +card("https://www.sltb.gov.lk","🚌 SLTB (ශ්‍රී ලංකා ගමනාගමන මණ්ඩලය)","Official බස් තොරතුරු")
      +`<button type="button" class="btn" style="display:block;width:100%;text-align:left;margin:6px 0" data-tr-search="${esc(from+" to "+to+" bus timetable Sri Lanka")}">🔎 RESearch එකේ බස් කාලසටහන සොයන්න</button>`;
  }else if(mode==="hotels"){
    out.innerHTML=head+card(ttHotelUrl(to,date,ret,pax),"🏨 Booking.com — "+esc(to)+" hotel මිල","දිනය සහ මගීන් ගණන අනුව LKR මිල")
      +card("https://www.google.com/travel/hotels?q="+encodeURIComponent("hotels in "+to)+"&gl=LK&curr=LKR","🏨 Google Hotels — මිල compare කරන්න","සියලු booking sites එකම තැනින්");
  }else if(mode==="maps"){
    out.innerHTML=head+card(ttMapsUrl(from,to,"driving"),"🚗 වාහනයෙන් දිශා","Google Maps driving route")
      +card(ttMapsUrl(from,to,"transit"),"🚌🚆 බස්/දුම්රිය දිශා","Google Maps transit route")
      +card(ttMapsUrl(from,to,"walking"),"🚶 පයින් දිශා","Google Maps walking route");
  }else if(mode==="weather"){
    const c=ttPlaceCoord(to);
    if(!c){out.innerHTML=head+'<p class="mu" style="font-size:13px">මේ ස්ථානයට කාලගුණය නැහැ. ලැයිස්තුවේ නගරයක් තෝරන්න (උදා: Kandy, Ella, Dubai).</p>';return;}
    ttWeather7(c,out,head,false);
  }
}
document.addEventListener("click",e=>{
  const sw=e.target.closest("[data-tr-swap]");
  if(sw){const a=document.getElementById("tr-from"),b=document.getElementById("tr-to");if(a&&b){const t=a.value;a.value=b.value;b.value=t;}return;}
  const chip=e.target.closest("[data-tr-route]");
  if(chip){const [f,t,m]=chip.dataset.trRoute.split("|");const a=document.getElementById("tr-from"),b=document.getElementById("tr-to");if(a)a.value=f;if(b)b.value=t;ttTransportGo(m);return;}
  const sr=e.target.closest("[data-tr-search]");
  if(sr){if(typeof doSearch==="function")doSearch(sr.dataset.trSearch);return;}
  const hc=e.target.closest("[data-ht-city]");
  if(hc){const d=document.getElementById("ht-dest");if(d)d.value=hc.dataset.htCity;ttHotelGo();return;}
  if(e.target.closest("[data-ht-go]")){ttHotelGo();return;}
  const b=e.target.closest("[data-tr]");if(b)ttTransportGo(b.dataset.tr);
});

/*RS_TRAVEL_FRESH_START Travel data freshness: weather + exchange rates cached on device,
   shown with an updated-at label, auto-refreshed at least hourly while Travel is open.
   Flight/hotel/train/bus prices live on the partner/official site: links are rebuilt
   fresh on every tap and stamped, so a stale price is never presented as current. */
const TT_FRESH_MS=3600000; /* 1 hour */
function ttAgeMin(at,now){return at?Math.max(0,Math.floor(((now||Date.now())-at)/60000)):null;}
function ttIsStale(at,now,ms){return !at||((now||Date.now())-at)>(ms||TT_FRESH_MS);}
function ttAgeLabel(at,now){
  const m=ttAgeMin(at,now);if(m==null)return "තවම load කරලා නැහැ";
  if(m<1)return "දැන්ම update වුණා";
  if(m<60)return "විනාඩි "+m+"කට කලින් update වුණා";
  const h=Math.floor(m/60);return "⚠️ පැය "+h+"කට කලින් update වුණේ — පරණයි, refresh කරන්න";
}
function ttClock(at){return at?new Date(at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"";}
function ttFreshGet(){try{return JSON.parse(localStorage.getItem("rs_travel_fresh")||"{}");}catch(e){return {};}}
function ttStamp(k){try{const f=ttFreshGet();f[k]=Date.now();if(k!=="fx"&&k!=="weather")f.last=Date.now();localStorage.setItem("rs_travel_fresh",JSON.stringify(f));}catch(e){}ttUpdateFresh();}
function ttPriceNote(f){ /* RS_TRAVEL_FRESH10: a price check older than 1h is not stale data - prices rebuild live on tap, so never show a stale warning for it */
  return (f&&f.last&&!ttIsStale(f.last))?`🔎 අන්තිම මිල check එක: ${esc(ttAgeLabel(f.last))} (${esc(ttClock(f.last))})`:"🔎 මිල ඔබන වෙලාවට partner site එකෙන් live අලුත් වෙනවා";
}
function ttCheckedNote(){const f=ttFreshGet();return f.last?` <span class="mu" style="font-size:11px">🕐 ${esc(ttClock(f.last))} ට check කළා · මිල partner site එකේ live, පැයකට වරක් නැවත බලන්න</span>`:"";}
function ttFxCache(){try{return JSON.parse(localStorage.getItem("rs_travel_fx")||"null");}catch(e){return null;}}
function ttFxRows(rates){
  if(!rates||!rates.LKR)return "";
  return ["USD","EUR","GBP","AED","SGD","INR"].filter(c=>rates[c]).map(c=>
    `<span style="display:inline-block;margin:2px 8px 2px 0;font-size:13px"><b>${c}</b> Rs ${(rates.LKR/rates[c]).toFixed(2)}</span>`).join("");
}
function ttFreshStripHtml(){
  const fx=ttFxCache(),f=ttFreshGet();
  const wx0=ttWxCache();if((!fx||ttIsStale(fx.at)||(wx0&&ttIsStale(wx0.at)))&&typeof setTimeout!=="undefined")setTimeout(()=>ttAutoFresh(),0); /* RS_TRAVEL_BUS7 weather stale triggers refresh even when FX fresh */
  const fxBody=fx&&fx.rates?ttFxRows(fx.rates):'<span class="mu" style="font-size:13px">මුදල් අනුපාත load වෙමින්…</span>';
  return `<div class="card" data-tt-fresh style="margin-top:10px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <b>💱 මුදල් අනුපාත (LKR)</b>
      <button type="button" class="btn" data-tt-refresh style="font-size:12px">↻ අලුත් කරන්න</button>
    </div>
    <div style="margin-top:4px">${fxBody}</div>
    <div class="mu" style="font-size:11px;margin-top:4px">🕐 Exchange: ${esc(ttAgeLabel(fx&&fx.at))}${fx&&fx.at?" ("+esc(ttClock(fx.at))+")":""} · source open.er-api.com · පැයකට වරක් auto-refresh වෙනවා</div>
    <div class="mu" style="font-size:11px">🌤️ කාලගුණය: ${esc(ttAgeLabel(f.weather))}${f.weather?" ("+esc(ttClock(f.weather))+")":""} · source Open-Meteo · ${ttPriceNote(f)} /* RS_TRAVEL_FRESH12 */</div>
    <div class="mu" style="font-size:11px">✈️🏨🚆🚌 මිල සහ වේලා partner/official site එකේ live — link එක ඔබන හැම වතාවෙම අලුතින් හැදෙනවා. 🗺️ Map/ස්ථාන Google Maps live, 📷 photo ඔබපුවම load වෙනවා.</div>
  </div>`;
}
function ttUpdateFresh(){
  if(typeof document==="undefined")return;
  document.querySelectorAll("[data-tt-fresh]").forEach(el=>{el.outerHTML=ttFreshStripHtml();});
}
let ttFxLoading=false,ttFxTriedAt=0;
async function ttLoadFx(force){
  const fx=ttFxCache();
  if(!force&&fx&&!ttIsStale(fx.at)){ttUpdateFresh();return fx;}
  if(ttFxLoading)return fx;
  if(!force&&Date.now()-ttFxTriedAt<300000)return fx; /* failed recently: retry in 5 min, not in a loop */
  ttFxLoading=true;
  try{
    const d=await gj("https://open.er-api.com/v6/latest/USD",9000);
    if(d&&d.rates&&d.rates.LKR){
      const rec={at:Date.now(),rates:d.rates};
      try{localStorage.setItem("rs_travel_fx",JSON.stringify(rec));}catch(e){}
      if(typeof RATES!=="undefined")RATES=d.rates;
      ttStamp("fx");return rec;
    }
  }catch(e){ttFxTriedAt=Date.now();}
  finally{ttFxLoading=false;ttUpdateFresh();}
  return fx;
}
function ttWxCache(){try{return JSON.parse(localStorage.getItem("rs_travel_wx")||"null");}catch(e){return null;}}
function ttRenderWx(c,dy,at,out,head){
  const rows=dy.time.map((t,i)=>{
    const day=new Date(t+"T00:00:00").toLocaleDateString("si-LK",{weekday:"short",day:"numeric",month:"short"});
    const rain=dy.precipitation_probability_max&&dy.precipitation_probability_max[i]!=null?` · 🌧️ ${dy.precipitation_probability_max[i]}%`:"";
    return `<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid var(--bd);font-size:13px"><span>${esc(day)}</span><span>${ttWxLabel(dy.weather_code[i])}</span><b>${Math.round(dy.temperature_2m_min[i])}°–${Math.round(dy.temperature_2m_max[i])}°C${rain}</b></div>`;
  }).join("");
  out.innerHTML=head+`<div style="margin-top:6px"><b>🌤️ ${esc(c.name)} — දින 7 කාලගුණය</b>${rows}<div class="mu" style="font-size:11px;margin-top:4px">🕐 ${esc(ttAgeLabel(at))} (${esc(ttClock(at))}) · Open-Meteo දත්ත · පැයකට වරක් auto-refresh වෙනවා</div></div>`;
}
let ttWxTriedAt=0;
async function ttWeather7(c,out,head,force){const show=!!out;
  const cache=ttWxCache();
  if(!force&&cache&&cache.place===c.name&&cache.daily&&!ttIsStale(cache.at)){if(show)ttRenderWx(c,cache.daily,cache.at,out,head);return;}
  if(show)out.innerHTML=head+'<p class="mu" style="font-size:13px">කාලගුණය load වෙමින්…</p>';
  try{
    const d=await gj(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`,9000);
    const dy=d&&d.daily;if(!dy||!dy.time)throw new Error("no daily");
    const rec={place:c.name,at:Date.now(),daily:dy};
    try{localStorage.setItem("rs_travel_wx",JSON.stringify(rec));}catch(e){}
    ttStamp("weather");if(show)ttRenderWx(c,dy,rec.at,out,head);else ttUpdateFresh();
  }catch(e){ttWxTriedAt=Date.now();
    if(cache&&cache.place===c.name&&cache.daily){if(show)ttRenderWx(c,cache.daily,cache.at,out,head);return;}
    if(show)out.innerHTML=head+'<p class="mu" style="font-size:13px">කාලගුණය load වුණේ නැහැ (internet එක බලන්න).</p>';
  }
}
function ttAutoFresh(){
  if(typeof document==="undefined"||document.hidden)return;
  if(!document.querySelector("[data-tt-fresh]")&&!document.querySelector("[data-tt-famous]")&&!document.getElementById("lk-news"))return; /* RS_TRAVEL_FRESH11 */
  const fx=ttFxCache();if(!fx||ttIsStale(fx.at))ttLoadFx(false);
  if(typeof ttPhotoAutoRefresh==="function")ttPhotoAutoRefresh(); /* RS_TRAVEL_FRESH10 stale famous photos refresh hourly */
  if(document.getElementById("lk-news")&&typeof ttLoadLkNews==="function"&&ttIsStale(ttLkNewsAt||null))ttLoadLkNews(); /* RS_TRAVEL_FRESH11 LK news hourly */
  const wx=ttWxCache();
  if(wx&&ttIsStale(wx.at)&&Date.now()-ttWxTriedAt>=300000){
    const c=ttPlaceCoord(wx.place);
    if(c)ttWeather7(c,window.__ttLastMode==="weather"?document.getElementById("tr-out"):null,"",true);
  }
}
if(typeof document!=="undefined"){
  document.addEventListener("click",e=>{
    if(!e.target.closest||!e.target.closest("[data-tt-refresh]"))return;
    ttLoadFx(true);
    const wx=ttWxCache();
    if(wx){const c=ttPlaceCoord(wx.place);
      if(c)ttWeather7(c,window.__ttLastMode==="weather"?document.getElementById("tr-out"):null,"",true);}
  });
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)ttAutoFresh();});
  setInterval(ttAutoFresh,15000); /* checks every 15s; only fetches when data is over an hour old */
}
/*RS_TRAVEL_FRESH_END*/
/*RS_TRAVEL_FAMOUS_START Famous Sri Lanka places: live Wikipedia photo (cached,
  refreshed when older than 1 hour), 7-day weather, hotel price + Maps links.
  Photo/weather are fetched on tap so the tab stays fast on phones. */
const TT_FAMOUS=[
  ["Sigiriya","සීගිරිය","Sigiriya",7.957,80.7603,"පැරණි පර්වත බලකොටුව සහ බිතුසිතුවම්"],
  ["Temple of the Tooth, Kandy","ශ්‍රී දළදා මාලිගාව","Sri_Dalada_Maligawa",7.2936,80.6413,"මහනුවර දළදා වහන්සේ වැඩ සිටින මාලිගාව"],
  ["Galle Fort","ගාලු කොටුව","Galle_Fort",6.0269,80.217,"ලන්දේසි කොටුව සහ මුහුදු බැම්ම"],
  ["Nine Arch Bridge, Ella","ඇල්ල ආරුක්කු නවය පාලම","Nine_Arches_Bridge,_Demodara",6.8768,81.0614,"ඇල්ල දුම්රිය පාලම"],
  ["Yala National Park","යාල ජාතික උද්‍යානය","Yala_National_Park",6.3728,81.5185,"දිවියන් සහ වන සතුන්"],
  ["Adam's Peak","ශ්‍රී පාදය","Adam's_Peak",6.8096,80.4994,"සිරිපා කරුණාව, හිරු උදාව"],
  ["Dambulla Cave Temple","දඹුල්ල ලෙන් විහාරය","Dambulla_cave_temple",7.8567,80.6492,"ලෙන් විහාර සහ බිතුසිතුවම්"],
  ["Polonnaruwa","පොළොන්නරුව","Polonnaruwa",7.9403,81.0188,"පැරණි රාජධානියේ නටබුන්"],
  ["Anuradhapura","අනුරාධපුරය","Anuradhapura",8.3114,80.4037,"ශ්‍රී මහා බෝධිය සහ ස්තූප"],
  ["Mirissa","මිරිස්ස","Mirissa",5.9483,80.4716,"මුහුදු වෙරළ සහ තල්මසුන් නැරඹීම"],
  ["Horton Plains","හෝර්ටන් තැන්න","Horton_Plains_National_Park",6.8028,80.8077,"ලෝකාන්තය (World's End)"],
  ["Pinnawala Elephant Orphanage","පින්නවල අලි අනාථාගාරය","Pinnawala_Elephant_Orphanage",7.3008,80.3873,"අලි රංචුව සහ කිරි දීම"]
];
function ttPhotoCache(){try{return JSON.parse(localStorage.getItem("rs_travel_photos")||"{}");}catch(e){return {};}}
const ttPhotoTried={};
function ttPhotoAutoRefresh(){ /* RS_TRAVEL_FRESH10: cached famous photos older than 1h reload on open + hourly, throttled per place */
  if(typeof document==="undefined")return;
  const cache=ttPhotoCache();
  document.querySelectorAll("[data-tt-famous]").forEach(card=>{
    const name=card.dataset.ttFamous,ph=cache[name];
    if(!ph||!ph.url||!ttIsStale(ph.at))return;
    if(Date.now()-(ttPhotoTried[name]||0)<300000)return;
    ttPhotoTried[name]=Date.now();
    const box=card.querySelector("[data-tt-famous-photo]");
    if(box)ttFamousPhoto(name,box);
  });
}
function ttFamousHtml(){
  const cache=ttPhotoCache();
  if(typeof setTimeout!=="undefined")setTimeout(()=>ttPhotoAutoRefresh(),0);
  return `<h4 style="margin:14px 0 6px;font-size:15px">📍 ප්‍රසිද්ධ ස්ථාන (Sri Lanka)</h4>
  <p class="mu" style="font-size:12px;margin:0 0 8px">📷 Photo Wikipedia එකෙන් live, පැයකට වඩා පරණ නම් නැවත load වෙනවා. 🌤️ කාලගුණය දින 7, පැයකට වරක් auto-refresh. 🏨 මිල partner site එකේ live.</p>`+
  TT_FAMOUS.map(([name,si,wiki,lat,lng,note])=>{
    const ph=cache[name];
    const img=ph&&ph.url?`<img src="${esc(ph.url)}" alt="${esc(name)}" loading="lazy" decoding="async" style="width:100%;border-radius:10px;margin:6px 0;max-height:200px;object-fit:cover"><div class="mu" style="font-size:11px">📷 ${esc(ttAgeLabel(ph.at))} (${esc(ttClock(ph.at))}) · Wikipedia</div>`:"";
    return `<div class="card" data-tt-famous="${esc(name)}" style="padding:10px 12px;margin:8px 0"><b style="font-size:14px">${esc(si)}</b> <span class="mu" style="font-size:12px">${esc(name)}</span>
    <div class="mu" style="font-size:12px">${esc(note)}</div><div data-tt-famous-photo>${img}</div>
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;font-size:13px">
      <button type="button" class="lnk" data-tt-famous-photo-btn="${esc(name)}">📷 Photo ${ph?"අලුත් කරන්න":"බලන්න"}</button>
      <button type="button" class="lnk" data-tt-famous-wx="${esc(name)}">🌤️ කාලගුණය</button>
      <a href="${esc(ttHotelCardUrl(name.split(",")[0],name.split(",")[1]?name.split(",")[1].trim():"Sri Lanka"))}" target="_blank" rel="noopener">🏨 ළඟ hotel මිල</a>
      <a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(name+" Sri Lanka")}" target="_blank" rel="noopener">🗺️ Google Maps</a>
      <button type="button" class="lnk" data-tt-famous-add="${esc(name)}">➕ මගේ ස්ථාන වලට</button>
    </div><div data-tt-famous-out></div></div>`;
  }).join("");
}
async function ttFamousPhoto(name,box){
  const place=TT_FAMOUS.find(x=>x[0]===name);if(!place||!box)return;
  const cache=ttPhotoCache(),ph=cache[name];
  if(ph&&ph.url&&!ttIsStale(ph.at))return; /* fresh within the hour */
  if(!(ph&&ph.url))box.innerHTML='<p class="mu" style="font-size:13px">📷 Photo load වෙමින්…</p>'; /* RS_TRAVEL_FRESH10 keep old photo visible while refreshing */
  try{
    const d=await gj("https://en.wikipedia.org/api/rest_v1/page/summary/"+encodeURIComponent(place[2]),9000);
    const url=d&&d.thumbnail&&d.thumbnail.source;
    if(!url)throw new Error("no photo");
    cache[name]={url,at:Date.now()};
    try{localStorage.setItem("rs_travel_photos",JSON.stringify(cache));}catch(e){}
    ttStamp("photo");
    box.innerHTML=`<img src="${esc(url)}" alt="${esc(name)}" loading="lazy" decoding="async" style="width:100%;border-radius:10px;margin:6px 0;max-height:200px;object-fit:cover"><div class="mu" style="font-size:11px">📷 දැන්ම update වුණා (${esc(ttClock(Date.now()))}) · Wikipedia</div>`;
  }catch(e){
    box.innerHTML=ph&&ph.url?`<img src="${esc(ph.url)}" alt="${esc(name)}" loading="lazy" style="width:100%;border-radius:10px;margin:6px 0;max-height:200px;object-fit:cover"><div class="mu" style="font-size:11px">⚠️ අලුත් photo එක load වුණේ නැහැ — ${esc(ttAgeLabel(ph.at))}</div>`:'<p class="mu" style="font-size:13px">Photo load වුණේ නැහැ (internet එක බලන්න).</p>';
  }
}
document.addEventListener("click",e=>{
  const pb=e.target.closest("[data-tt-famous-photo-btn]");
  if(pb){const card=pb.closest("[data-tt-famous]");ttFamousPhoto(pb.dataset.ttFamousPhotoBtn,card&&card.querySelector("[data-tt-famous-photo]"));return;}
  const wb=e.target.closest("[data-tt-famous-wx]");
  if(wb){const place=TT_FAMOUS.find(x=>x[0]===wb.dataset.ttFamousWx);const card=wb.closest("[data-tt-famous]");const out=card&&card.querySelector("[data-tt-famous-out]");
    if(place&&out)ttWeather7({name:place[0],lat:place[3],lng:place[4]},out,"");return;}
  const ab=e.target.closest("[data-tt-famous-add]");
  if(ab){const place=TT_FAMOUS.find(x=>x[0]===ab.dataset.ttFamousAdd);TT_TAB="mine";ttRender();
    const nm=document.getElementById("tp-name"),tp=document.getElementById("tp-type"),nt=document.getElementById("tp-note");
    if(nm)nm.value=ab.dataset.ttFamousAdd;if(tp)tp.value="place";if(nt&&place)nt.value=place[1]+" · "+place[5];
    const form=document.getElementById("tp-name");if(form)form.scrollIntoView({behavior:"smooth",block:"center"});return;}
});
/*RS_TRAVEL_FAMOUS_END*/
/*RS_TRAVEL_STATIONS_START LK train stations quick-pick + saved trips.
   Station list is static reference; train times/prices stay live on the
   official railway site, stamped on tap. Saved trips keep from/to/date on
   device; a past date is rolled forward on restore so stale data is never
   searched as current, and prices are re-fetched live from partner sites. */
const TT_STATIONS=[
  ["Colombo Fort","කොළඹ කොටුව","ප්‍රධාන ස්ථානය"],["Maradana","මරදාන","කොළඹ"],["Gampaha","ගම්පහ","ප්‍රධාන මාර්ගය"],
  ["Negombo","මීගමුව","පුත්තලම මාර්ගය"],["Kurunegala","කුරුණෑගල","උතුරු මාර්ගය"],["Kandy","මහනුවර","උඩරට මාර්ගය"],
  ["Peradeniya","පේරාදෙණිය","උඩරට මාර්ගය"],["Hatton","හැටන්","ශ්‍රී පාදයට"],["Nanu Oya","නානුඔය","නුවරඑළියට"],
  ["Haputale","හපුතලේ","උඩරට මාර්ගය"],["Ella","ඇල්ල","ආරුක්කු නවය පාලම"],["Badulla","බදුල්ල","උඩරට අවසානය"],
  ["Kalutara South","කළුතර දකුණ","වෙරළ මාර්ගය"],["Hikkaduwa","හික්කඩුව","වෙරළ මාර්ගය"],["Galle","ගාල්ල","වෙරළ මාර්ගය"],
  ["Matara","මාතර","වෙරළ අවසානය"],["Anuradhapura","අනුරාධපුරය","උතුරු මාර්ගය"],["Jaffna","යාපනය","උතුරු අවසානය"],
  ["Batticaloa","මඩකලපුව","නැගෙනහිර මාර්ගය"],["Trincomalee","ත්‍රිකුණාමලය","නැගෙනහිර මාර්ගය"]
];
function ttStationFilter(q){
  q=String(q||"").trim().toLowerCase();
  if(!q)return TT_STATIONS;
  return TT_STATIONS.filter(x=>x[0].toLowerCase().includes(q)||x[1].includes(q)||x[2].includes(q));
}
function ttStationsHtml(){
  const chips=TT_STATIONS.map(x=>`<button type="button" class="pill pill-btn" data-tt-station="${esc(x[0])}" style="margin:2px;font-size:12px">🚉 ${esc(x[1])} <span class="mu">${esc(x[0])}</span></button>`).join("");
  return `<div class="card" style="margin-top:10px"><b>🚉 දුම්රිය ස්ථාන (Sri Lanka)</b>
    <div class="mu" style="font-size:12px;margin:2px 0 6px">ස්ථානය ඔබන්න — යන තැනට (To) වැටෙනවා. වේලා සහ ආසන official railway site එකේ live, පැයකට වරක් නැවත බලන්න.</div>
    <input id="tt-st-q" class="fi" placeholder="ස්ථානය සොයන්න (උදා: Ella / ඇල්ල)" aria-label="Search station" style="width:100%">
    <div id="tt-st-list" style="margin-top:6px">${chips}</div></div>`;
}
function ttSavedList(){try{const a=JSON.parse(localStorage.getItem("rs_travel_saved")||"[]");return Array.isArray(a)?a:[];}catch(e){return[];}}
function ttSavedAdd(trip){
  let a=ttSavedList().filter(x=>!(x.from===trip.from&&x.to===trip.to&&x.date===trip.date));
  a.unshift({from:trip.from,to:trip.to,date:trip.date,ret:trip.ret||"",pax:+trip.pax||1,at:Date.now()});
  a=a.slice(0,8);
  try{localStorage.setItem("rs_travel_saved",JSON.stringify(a));}catch(e){}
  return a;
}
function ttSavedRestore(t){
  const date=t.date&&t.date>=ttIsoPlus(0)?t.date:ttIsoPlus(7);
  return {from:t.from,to:t.to,date,ret:t.ret&&t.ret>=date?t.ret:"",pax:+t.pax||1,stale:date!==t.date};
}
function ttSavedHtml(){
  const a=ttSavedList();
  if(!a.length)return `<div class="card" data-tt-saved style="margin-top:10px"><b>⭐ Save කළ ගමන්</b><div class="mu" style="font-size:12px">තවම නැහැ — උඩින් ගමන තෝරලා ⭐ ඔබන්න. මිල හැම වතාවෙම partner site එකෙන් live බලනවා.</div></div>`;
  const rows=a.map((t,i)=>`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--bd)">
    <button type="button" class="lnk" data-tt-saved-open="${i}" style="text-align:left;font-size:13px">⭐ ${esc(t.from)} → ${esc(t.to)} <span class="mu" style="font-size:11px">${esc(t.date)}${t.ret?" → "+esc(t.ret):""} · මගීන් ${esc(t.pax||1)} · ${esc(ttAgeLabel(t.at))}</span></button>
    <button type="button" class="lnk" data-tt-saved-del="${i}" aria-label="Delete saved trip">✕</button></div>`).join("");
  return `<div class="card" data-tt-saved style="margin-top:10px"><b>⭐ Save කළ ගමන්</b>${rows}<div class="mu" style="font-size:11px;margin-top:4px">ඔබපුවම අලුත්ම මිල/වේලා live බලන්න පුළුවන් — පරණ දිනයක් නම් අලුත් දිනයකට මාරු වෙනවා.</div></div>`;
}
function ttFlightCalUrl(from,to){
  return "https://www.google.com/travel/flights?q="+encodeURIComponent("Cheap flights from "+from+" to "+to)+"&gl=LK&curr=LKR";
}
document.addEventListener("click",e=>{
  const st=e.target.closest&&e.target.closest("[data-tt-station]");
  if(st){const b=document.getElementById("tr-to");if(b)b.value=st.dataset.ttStation;ttTransportGo("train");return;}
  if(e.target.closest&&e.target.closest("[data-tr-save]")){
    const v=id=>((document.getElementById(id)||{}).value||"").trim();
    const from=v("tr-from"),to=v("tr-to"),out=document.getElementById("tr-out");
    if(!from||!to){if(out)out.innerHTML='<p class="mu" style="font-size:13px">කොහෙන්ද සහ කොහෙටද කියලා දෙකම ලියලා save කරන්න.</p>';return;}
    ttSavedAdd({from,to,date:v("tr-date")||ttIsoPlus(7),ret:v("tr-return"),pax:v("tr-pax")||1});
    document.querySelectorAll("[data-tt-saved]").forEach(el=>{el.outerHTML=ttSavedHtml();});
    if(out)out.innerHTML=`<p style="font-size:13px">⭐ <b>${esc(from)} → ${esc(to)}</b> save කළා. පහළ ⭐ ලැයිස්තුවෙන් ඕන වෙලාවක අලුත්ම මිල බලන්න.</p>`;
    return;
  }
  const op=e.target.closest&&e.target.closest("[data-tt-saved-open]");
  if(op){const t=ttSavedList()[+op.dataset.ttSavedOpen];if(!t)return;const r=ttSavedRestore(t);
    const set=(id,val)=>{const el=document.getElementById(id);if(el)el.value=val;};
    set("tr-from",r.from);set("tr-to",r.to);set("tr-date",r.date);set("tr-return",r.ret);set("tr-pax",r.pax);
    ttTransportGo("flights");
    if(r.stale){const out=document.getElementById("tr-out");if(out)out.insertAdjacentHTML("afterbegin",'<p class="mu" style="font-size:12px">⚠️ Save කළ දිනය පරණයි — දින 7කින් ඉදිරියට දැම්මා. දිනය වෙනස් කරලා නැවත බලන්න.</p>');}
    return;}
  const del=e.target.closest&&e.target.closest("[data-tt-saved-del]");
  if(del){const a=ttSavedList();a.splice(+del.dataset.ttSavedDel,1);
    try{localStorage.setItem("rs_travel_saved",JSON.stringify(a));}catch(err){}
    document.querySelectorAll("[data-tt-saved]").forEach(el=>{el.outerHTML=ttSavedHtml();});return;}
});
document.addEventListener("input",e=>{
  if(!e.target||e.target.id!=="tt-st-q")return;
  const list=document.getElementById("tt-st-list");if(!list)return;
  const rows=ttStationFilter(e.target.value);
  list.innerHTML=rows.length?rows.map(x=>`<button type="button" class="pill pill-btn" data-tt-station="${esc(x[0])}" style="margin:2px;font-size:12px">🚉 ${esc(x[1])} <span class="mu">${esc(x[0])}</span></button>`).join(""):'<span class="mu" style="font-size:12px">ස්ථානය හම්බවුණේ නැහැ.</span>';
});
/*RS_TRAVEL_STATIONS_END*/
/*RS_TRAVEL_BUS7_START LK bus routes quick-pick. Route numbers are static
   reference; bus times/fares stay live on SLTB + Google Maps transit,
   rebuilt and stamped on every tap so stale times are never shown. */
const TT_BUS_ROUTES=[
  ["1","Colombo","Kandy","මහනුවර"],["2","Colombo","Matara","ගාල්ල හරහා මාතර"],
  ["15","Colombo","Anuradhapura","අනුරාධපුරය"],["32","Colombo","Kataragama","කතරගම"],
  ["48","Colombo","Kaduruwela","පොළොන්නරුවට කදුරුවෙල"],["49","Colombo","Trincomalee","ත්‍රිකුණාමලය"],
  ["87","Colombo","Jaffna","යාපනය"],["98","Colombo","Ampara","අම්පාර"],
  ["99","Colombo","Badulla","බණ්ඩාරවෙල හරහා බදුල්ල"],["122","Colombo","Ratnapura","රත්නපුරය"]
];
function ttBusFilter(q){
  q=String(q||"").trim().toLowerCase();
  if(!q)return TT_BUS_ROUTES;
  return TT_BUS_ROUTES.filter(x=>x[0]===q||x[1].toLowerCase().includes(q)||x[2].toLowerCase().includes(q)||x[3].includes(q));
}
function ttBusChips(rows){
  return rows.map(x=>`<button type="button" class="pill pill-btn" data-tt-bus="${esc(x[1])}|${esc(x[2])}" style="margin:2px;font-size:12px">🚌 ${esc(x[0])} ${esc(x[1])} → ${esc(x[2])} <span class="mu">${esc(x[3])}</span></button>`).join("");
}
function ttBusHtml(){
  return `<div class="card" style="margin-top:10px"><b>🚌 බස් මාර්ග (Sri Lanka)</b>
    <div class="mu" style="font-size:12px;margin:2px 0 6px">මාර්ගය ඔබන්න — වේලා සහ ගාස්තු SLTB / Google Maps එකේ live, පැයකට වරක් නැවත බලන්න.</div>
    <input id="tt-bus-q" class="fi" placeholder="මාර්ගය සොයන්න (උදා: 87 / Jaffna / යාපනය)" aria-label="Search bus route" style="width:100%">
    <div id="tt-bus-list" style="margin-top:6px">${ttBusChips(TT_BUS_ROUTES)}</div></div>`;
}
document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest("[data-tt-bus]");
  if(!b)return;
  const [f,t]=b.dataset.ttBus.split("|");
  const a=document.getElementById("tr-from"),c=document.getElementById("tr-to");
  if(a)a.value=f;if(c)c.value=t;ttTransportGo("bus");
});
document.addEventListener("input",e=>{
  if(!e.target||e.target.id!=="tt-bus-q")return;
  const list=document.getElementById("tt-bus-list");if(!list)return;
  const rows=ttBusFilter(e.target.value);
  list.innerHTML=rows.length?ttBusChips(rows):'<span class="mu" style="font-size:12px">මාර්ගය හම්බවුණේ නැහැ.</span>';
});
/*RS_TRAVEL_BUS7_END*/


if(typeof window!=="undefined")window.RS_TRANSPORT={ttFlightUrl,ttHotelUrl,ttGoogleHotelUrl,ttHotelState,ttHotelCardUrl,ttIsoAdd,ttMapsUrl,ttPlaceCoord,ttWxLabel,ttAgeLabel,ttIsStale,ttAgeMin,ttPriceNote,ttFxRows,ttFreshStripHtml,TT_FRESH_MS,TT_STATIONS,ttStationFilter,TT_BUS_ROUTES,ttBusFilter,ttBusHtml,ttSavedAdd,ttSavedRestore,ttFlightCalUrl};/*RS_HOTEL_SEARCH*/
/*RS_TRANSPORT_END*/

/* ===== BANK monetization (Discover wenuwata): wallet points, earnings, payout request.
   Points witharai — real money payout thama na, payment partner ekak set unama enable karanna. ===== */
const RS_BANK_KEY="rs_bank_v1",RS_BANK_MIN=1000,RS_BANK_DAILY=25;
function rsBankOwnerId(){/*RS_BANK_FIX6*/try{const u=JSON.parse(localStorage.getItem("rs_user")||"null")||{};return String(u.id||u.uid||u.username||"").trim().toLowerCase();}catch(e){return"";}}
function rsBankKeyFor(owner){return owner?RS_BANK_KEY+":"+owner:RS_BANK_KEY;}
function rsBankFresh(owner){return{owner:owner||"",points:0,total:0,rupees:0,claimedMilestones:[],card:null,history:[],payouts:[],lastClaim:"",creatorClaimed:0,bankAcct:null,serverPayouts:[],watch:{date:"",count:0,rs:0}};}
function rsBankClean(b,owner){const card=(b.card&&typeof b.card==="object"&&/^\d{4}$/.test(String(b.card.last4||"")))?{name:String(b.card.name||"").slice(0,60),bank:String(b.card.bank||"").slice(0,60),last4:String(b.card.last4),exp:/^(0[1-9]|1[0-2])\/\d{2}$/.test(String(b.card.exp||""))?String(b.card.exp):""}:null;return{owner:owner||"",points:Math.max(0,Math.floor(+b.points)||0),total:Math.max(0,Math.floor(+b.total)||0),rupees:Math.max(0,Math.floor(+b.rupees)||0),claimedMilestones:Array.isArray(b.claimedMilestones)?[...new Set(b.claimedMilestones.map(m=>Math.floor(+m)).filter(m=>m>0&&m%1000===0))].sort((x,y)=>x-y):[] /* RS_BANK_FOLLOWERS_ACC4 duplicate/junk milestones never inflate claimed Rs */,card:card,history:Array.isArray(b.history)?b.history.slice(0,30):[],payouts:Array.isArray(b.payouts)?b.payouts.slice(0,30):[],lastClaim:String(b.lastClaim||""),creatorClaimed:Math.max(0,Math.floor(+b.creatorClaimed)||0),bankAcct:(b.bankAcct&&typeof b.bankAcct==="object")?{name:String(b.bankAcct.name||"").slice(0,80),bank:String(b.bankAcct.bank||"").slice(0,60),branch:String(b.bankAcct.branch||"").slice(0,60),accountMasked:String(b.bankAcct.accountMasked||"").slice(0,40)}:null,serverPayouts:Array.isArray(b.serverPayouts)?b.serverPayouts.slice(0,30):[],watch:(b.watch&&typeof b.watch==="object")?{date:String(b.watch.date||""),count:Math.min(10,Math.max(0,Math.floor(+b.watch.count)||0)),rs:Math.max(0,Math.floor(+b.watch.rs)||0)}:{date:"",count:0,rs:0}};}
function rsBankLoad(){const owner=rsBankOwnerId();try{let raw=localStorage.getItem(rsBankKeyFor(owner));if(!raw&&owner){const legacy=localStorage.getItem(RS_BANK_KEY);if(legacy){const lb=JSON.parse(legacy);if(lb&&typeof lb==="object"&&(!lb.owner||String(lb.owner).toLowerCase()===owner)){raw=legacy;localStorage.setItem(rsBankKeyFor(owner),legacy);localStorage.removeItem(RS_BANK_KEY);}}}const b=JSON.parse(raw||"null");if(b&&typeof b==="object"){if(b.owner&&String(b.owner).toLowerCase()!==owner)return rsBankFresh(owner);return rsBankClean(b,owner);}}catch(e){}return rsBankFresh(owner);}
function rsBankSave(b){try{const owner=rsBankOwnerId();b.owner=owner;localStorage.setItem(rsBankKeyFor(owner),JSON.stringify(b));}catch(e){}}
function rsBankToday(){/*RS_BANK_FIX5*/try{const p=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Colombo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const g=t=>(p.find(x=>x.type===t)||{}).value;return g("year")+"-"+g("month")+"-"+g("day");}catch(e){return new Date().toISOString().slice(0,10);}}
function rsBankUser(){try{const u=JSON.parse(localStorage.getItem("rs_user")||"null")||{};return u.username||u.name||"";}catch(e){return"";}}
function rsBankUploads(){try{const a=JSON.parse(localStorage.getItem("rs_shorts_local")||"[]");return Array.isArray(a)?a.length:0;}catch(e){return 0;}}
function rsBankLevel(p){return p>=5000?"🥇 Gold":p>=2000?"🥈 Silver":"🥉 Bronze";}
function rsBankAdd(b,pts,label){b.points+=pts;b.total+=pts;b.history.unshift({at:Date.now(),pts:pts,label:label});b.history=b.history.slice(0,30);}
let rsBankFollowers=null,rsBankFollowersOwner="",rsBankFollowersSeq=0,rsBankFollowersErr=false;
let rsBankEntitlement=null,rsBankEntitlementOwner="";/*RS_BANK_PAYOUT_ACC3 entitlement owner-scoped*//*RS_BANK_PAYOUT_ACC2 server-verified entitlement, restored after fleet revert of FIX7 UI*/ /* RS_BANK_FOLLOWERS_ACC2 followers count accuracy: owner-scoped, race-safe, unknown != 0 (restored run 4 after fleet whole-file revert) */
async function rsBankFetchFollowers(){
  const seq=++rsBankFollowersSeq;
  try{const u=JSON.parse(localStorage.getItem("rs_user")||"null")||{};const owner=u.id||u.uid||u.username||"";const base=(typeof AI_WORKER_URL==="string"?AI_WORKER_URL:"").replace(/\/$/,"");
  if(owner!==rsBankFollowersOwner){rsBankFollowersOwner=owner;rsBankFollowers=null;rsBankFollowersErr=false;}
  if(!owner||!base||base.includes("PASTE_")){rsBankFollowers=0;rsBankFollowersErr=false;if(document.getElementById("bankFollowers"))rsBankRender();return;}
  const r=await fetch(base+"/followers?owner="+encodeURIComponent(owner),{cache:"no-cache"});
  if(seq!==rsBankFollowersSeq)return;
  if(r.ok){const d=await r.json();if(seq!==rsBankFollowersSeq)return;const n=Math.floor(+d.count);if(Number.isFinite(n)&&n>=0){rsBankFollowers=n;rsBankFollowersErr=false;}else if(rsBankFollowers===null)rsBankFollowersErr=true; /* RS_BANK_FOLLOWERS_ACC7 malformed count unknown, never fake 0 */}
  else if(rsBankFollowers===null)rsBankFollowersErr=true;
  if(document.getElementById("bankFollowers"))rsBankRender();
  }catch(e){if(seq===rsBankFollowersSeq&&rsBankFollowers===null){rsBankFollowersErr=true;if(document.getElementById("bankFollowers"))rsBankRender();}}
}

function rsBankBase(){return (typeof AI_WORKER_URL==="string"?AI_WORKER_URL:"").replace(/\/$/,"");}
async function rsBankApi(path,opts){const base=rsBankBase();if(!base||base.includes("PASTE_"))throw new Error("Server na");const r=await fetch(base+path,Object.assign({headers:Object.assign({"Content-Type":"application/json"},(typeof authHdr==="function"?authHdr():{}))},opts||{}));const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||("HTTP "+r.status));return d;}
async function rsBankFetchMe(){const owner0=rsBankOwnerId();try{const d=await rsBankApi("/bank/me");if(rsBankOwnerId()!==owner0)return;/*RS_BANK_PAYOUT_ACC3 account maru unoth parana entitlement eka danna ba*/const b=rsBankLoad();b.bankAcct=d.details||null;b.serverPayouts=d.payouts||[];rsBankEntitlement=d.entitlement||null;rsBankEntitlementOwner=owner0;rsBankSave(b);if(document.getElementById("bankMsg"))rsBankRender();}catch(e){}}
/* RS_BANK_SAFE5: masked Visa option, disabled buttons greyed (style.css) */
function rsBankRender(){
  if(String(rsBankFollowersOwner||"").toLowerCase()!==rsBankOwnerId()){rsBankFollowers=null;rsBankFollowersErr=false;} /* RS_BANK_FOLLOWERS_ACC6 account switched since the count was fetched: unknown until refetched, never the previous account followers/milestones */
  const b=rsBankLoad(),user=rsBankUser(),today=rsBankToday(),guest=!user;const ent=(rsBankEntitlement&&rsBankEntitlementOwner===rsBankOwnerId())?rsBankEntitlement:null;const payableRs=Math.min(Math.floor(b.rupees/1000)*1000,ent?Math.floor((+ent.availableRs||0)/1000)*1000:Infinity);/*RS_BANK_PAYOUT_ACC3 button label eka aththatama gewena gana; server verified cap ekata wada illanna ba*/const watchToday=b.watch&&b.watch.date===today?b.watch.count:0,watchRs=b.watch?b.watch.rs:0;
  const claimed=b.lastClaim===today,uploads=rsBankUploads(),creatorDue=Math.max(0,uploads*50-b.creatorClaimed);
  const pct=Math.min(100,Math.round(b.points/RS_BANK_MIN*100));
  const pending=b.payouts.filter(p=>p.status==="Pending"||p.status==="Review").reduce((s,p)=>s+(+p.points||0),0);/*rs-bank-safe3*/
  const followers=rsBankFollowers===null?0:rsBankFollowers;
  const milestones=[1000,2000,3000,4000,5000,Math.max(10000,(Math.floor(followers/1000)+1)*1000)]; /* RS_BANK_FIX1 RS_BANK_DESIGN5 */
  const nextMs=(Math.floor(followers/1000)+1)*1000;
  const msPct=Math.round((followers%1000)/10);
  const claimable=[];for(let mm=1000;mm<=followers;mm+=1000){if(!b.claimedMilestones.includes(mm))claimable.push(mm);}
  const claimRs=claimable.length*1000;
  const card=b.card;
  const claimedRs=[...new Set(b.claimedMilestones.map(m=>Math.floor(+m)).filter(m=>m>0&&m%1000===0))].length*1000; /* RS_BANK_FOLLOWERS_ACC4 claimed total counts each valid milestone once */let claimNowRs=0;for(let mm=1000;mm<=followers;mm+=1000){if(!b.claimedMilestones.includes(mm))claimNowRs+=1000;}
  const uploadEarned=uploads*50,ptsLeft=Math.max(0,RS_BANK_MIN-b.points),folLeft=Math.max(0,nextMs-followers); /* RS_BANK_DESIGN5 */const lvlNext=b.total>=5000?null:b.total>=2000?{name:"🥇 Gold",at:5000}:{name:"🥈 Silver",at:2000}; /* RS_BANK_DESIGN6 */const lvlFrom=b.total>=5000?5000:b.total>=2000?2000:0,lvlPct=lvlNext?Math.min(100,Math.round((b.total-lvlFrom)/(lvlNext.at-lvlFrom)*100)):100;
  const stat=(icon,label,val,sub)=>`<div style="border:1px solid var(--line,#3333);border-radius:14px;padding:12px;min-width:0"><div style="font-size:12px" class="mu">${icon} ${label}</div><div style="font-size:20px;font-weight:800;margin:3px 0;overflow-wrap:anywhere">${val}</div><div style="font-size:11px" class="mu">${sub}</div></div>`;
  const row=(icon,label,val)=>`<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--line,#3333);font-size:13px"><span>${icon} ${label}</span><b style="text-align:right">${val}</b></div>`;
  const hist=b.history.length?b.history.map(h=>`<div style="display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-bottom:1px solid var(--line,#3333);font-size:14px"><span>${esc(h.label)}<br><span class="mu" style="font-size:12px">${new Date(h.at).toLocaleDateString("en-GB")}</span></span><b style="color:${h.pts>=0?"#16a34a":"#dc2626"}">${h.pts>=0?"+":""}${(+h.pts||0).toLocaleString()}</b></div>`).join(""):`<p class="mu" style="font-size:13px">Thama earnings na. Daily check-in eken patan ganna.</p>`;
  const pays=b.payouts.length?b.payouts.map(p=>`<div style="display:flex;justify-content:space-between;padding:7px 0;font-size:14px"><span>${esc(p.method)} · ${new Date(p.at).toLocaleDateString("en-GB")}</span><span><b>${(p.kind==="rs"||String(p.method||"").startsWith("Visa"))?"Rs. "+(+p.points||0).toLocaleString():(+p.points||0).toLocaleString()+" pts"}</b> · ${esc(p.status)}</span></div>`).join(""):"";
  const mbd=document.getElementById("mbd");if(!mbd)return;
  mbd.innerHTML=`
  ${rsAdSlot("bankTop")}
  ${guest?`<p style="background:#fef9c3;color:#713f12;border-radius:12px;padding:10px 12px;font-size:13px;margin:0 0 10px">🔐 <b>Login karanna:</b> BANK earn/payout buttons wada karanne login unama witharai. Guest kenekta balanna witharai puluwan.</p>`:""}
  <div style="background:linear-gradient(135deg,#14532d,#16a34a);color:#fff;border-radius:16px;padding:18px;margin-bottom:14px">
    <div style="font-size:13px;opacity:.9">🏦 RESearch BANK Wallet ${user?"· @"+esc(user):"· Guest"}</div>
    <div style="font-size:34px;font-weight:800;margin:6px 0">${b.points.toLocaleString()} <span style="font-size:16px">points</span></div>
    <div style="font-size:20px;font-weight:700">Rs. ${b.rupees.toLocaleString()} <span style="font-size:13px;font-weight:400">reward balance</span></div><div style="font-size:13px;opacity:.95">${rsBankLevel(b.total)} · Total earned ${b.total.toLocaleString()} pts${pending?" · Payout pending "+pending.toLocaleString()+" pts":""}</div>
    <div role="progressbar" aria-label="Payout progress" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" style="background:#ffffff33;border-radius:99px;height:10px;margin-top:12px;overflow:hidden"><div style="background:#facc15;height:100%;width:${pct}%"></div></div>
    <div style="font-size:12px;margin-top:6px">Payout threshold: ${RS_BANK_MIN.toLocaleString()} points (${pct}%)${ptsLeft?" · thawa "+ptsLeft.toLocaleString()+" points ona":" · ✅ payout ready!"}</div>
  </div>
  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin:4px 0 8px"><h4 style="margin:0">🎬 Creator Earnings</h4><span style="font-size:12px;font-weight:700;border:1px solid var(--line,#3333);border-radius:99px;padding:4px 10px">${rsBankLevel(b.total)}</span></div>
  <div data-bank-design5="1" class="mu" style="font-size:12px;margin:-2px 0 8px">${lvlNext?lvlNext.name+" level ekata thawa "+(lvlNext.at-b.total).toLocaleString()+" total points ona (dan "+b.total.toLocaleString()+" · "+lvlPct+"%)" /* RS_BANK_DESIGN7 */:"🥇 Gold level eka labala thiyenne — hodama level eka!"}</div>
  <div data-bank-design6="1" role="progressbar" aria-label="Level progress" aria-valuenow="${lvlPct}" aria-valuemin="0" aria-valuemax="100" style="background:var(--line,#3333);border-radius:99px;height:8px;margin:0 0 10px;overflow:hidden"><div style="background:#facc15;height:100%;width:${lvlPct}%"></div></div>
  <div data-bank-design4="1" style="background:${(creatorDue||claimNowRs)?"#fef9c3":"var(--card,#8881)"};color:${(creatorDue||claimNowRs)?"#713f12":"inherit"};border:1px solid var(--line,#3333);border-radius:14px;padding:12px;margin-bottom:10px;font-size:14px">${(creatorDue||claimNowRs)?"💰 <b>Claim karanna thiyenne:</b> "+(creatorDue?creatorDue.toLocaleString()+" points":"")+(creatorDue&&claimNowRs?" · ":"")+(claimNowRs?"Rs. "+claimNowRs.toLocaleString():"")+" — pahala button eken claim karanna.":"🎯 <b>Next goal:</b> "+(folLeft?folLeft.toLocaleString()+" followers wadi unama +Rs. 1,000":"followers reward ready")+(ptsLeft?" · "+ptsLeft.toLocaleString()+" points payout ekata":" · payout ready ✅")}</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
    ${stat("👥","Followers",(rsBankFollowers===null&&user)?(rsBankFollowersErr?"—":"…"):followers.toLocaleString(),rsBankFollowersErr?"Count eka load une na":claimNowRs?"🎁 Rs. "+claimNowRs.toLocaleString()+" claim karanna puluwan":user?"Next +Rs. 1,000: "+nextMs.toLocaleString()+" followers":"Login unama followers penawa")}
    ${stat("🎬","Shorts uploads",uploads.toLocaleString(),uploads?"Upload ekakata +50 points":"Palaweni Short eka danna, +50 points")}
    ${stat("⭐","Points",b.points.toLocaleString(),ptsLeft?ptsLeft.toLocaleString()+" points payout ekata":"Payout ready ✅")}
    ${stat("💵","Rs. balance","Rs. "+b.rupees.toLocaleString(),card?"Visa •••• "+esc(card.last4):b.rupees>0?"Payout ekata Visa card add karanna":"Visa card add karanna")}
  </div>
  <div data-bank-design7="1" style="border:1px dashed var(--line,#3333);border-radius:14px;padding:10px 12px;margin-top:10px;font-size:13px">🧾 <b>Creator total:</b> uploads walin ${uploadEarned.toLocaleString()} pts · followers walin Rs. ${claimedRs.toLocaleString()} claim kala${claimNowRs?" · Rs. "+claimNowRs.toLocaleString()+" claim karanna thiyenawa":""} · next milestone ${msPct}%</div>
  <div style="border:1px solid var(--line,#3333);border-radius:14px;padding:6px 12px;margin-top:10px">
    ${row("📅","Daily check-in",claimed?"✅ Ada kala":"+"+RS_BANK_DAILY+" points ada")}
    ${row("🎬","Creator bonus (uploads)",uploadEarned.toLocaleString()+" pts"+(creatorDue?" · claim "+creatorDue.toLocaleString():uploads?" · claimed ✅":" · Shorts upload karanna"))}
    ${row("👥","Followers reward claimed","Rs. "+claimedRs.toLocaleString()+(claimNowRs?" · claim Rs. "+claimNowRs.toLocaleString():""))}
    ${row("🎯","Next milestone",nextMs.toLocaleString()+" followers = +Rs. 1,000" /*RS_BANK_FIX3*/+(folLeft?" (thawa "+folLeft.toLocaleString()+")":""))}
  </div>
  <p class="mu" style="font-size:12px;margin:8px 2px 0">1️⃣ Shorts upload karanna &nbsp; 2️⃣ Followers wadi karaganna &nbsp; 3️⃣ Rs. 1,000 gane claim karala Visa ekata payout karanna</p>
  ${user?"":`<p class="mu" style="font-size:13px">⚠️ Login unoth oyage BANK points account ekata save wenawa. Dan points me phone eke witharai.</p>`}
  <h4 style="margin:12px 0 6px">💰 Earn karanna</h4>
  <div style="display:grid;gap:8px">
    <button type="button" class="btn ${claimed||guest?"":"pri"}" data-bank-claim ${claimed||guest?"disabled":""} style="min-height:48px${guest?";opacity:.55":""}">${claimed?"✅ Ada check-in kala":"📅 Daily check-in +"+RS_BANK_DAILY+" points"}</button>
    <button type="button" class="btn" data-bank-creator ${creatorDue&&!guest?"":"disabled"} style="min-height:48px${guest?";opacity:.55":""}">${creatorDue?"🎬 Creator bonus claim karanna: "+creatorDue.toLocaleString()+" points (uploads "+uploads+")":uploads?"🎬 Creator bonus claim kala ✅ (uploads "+uploads+")":"🎬 Shorts upload karama +50 points claim karanna puluwan"}</button>
    <p class="mu" style="font-size:13px;margin:0">Shorts upload ekakata +50 points. Views/likes walin earnings ena system eka ilaga step eke.</p>
  </div>
  <div data-bank-watch-card="1" style="border:1px solid var(--line,#3333);border-radius:16px;padding:14px;margin-top:12px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h4 style="margin:0">🎬 Watch &amp; Earn</h4><span style="font-size:12px;font-weight:800">Rs. 100 / ad</span></div>
    <p class="mu" style="font-size:13px;margin:8px 0">Ad ekak baluwama <b>Rs. 100</b> · dawasata ads <b>10</b> max = <b>Rs. 1,000</b>. Ada: <b>${watchToday}/10</b> · Watch balance: <b>Rs. ${watchRs.toLocaleString()}</b></p>
    <div role="progressbar" aria-label="Watch and Earn progress" aria-valuenow="${watchToday*10}" aria-valuemin="0" aria-valuemax="100" style="background:#8883;border-radius:99px;height:10px;overflow:hidden"><div style="background:#16a34a;height:100%;width:${watchToday*10}%"></div></div>
    <button type="button" class="btn pri" data-bank-watch data-bank-safe8="1" ${guest||watchToday>=10?"disabled":""} style="min-height:48px;width:100%;margin-top:10px${guest||watchToday>=10?";opacity:.55":""}">${guest?"🔐 Login karala Watch &amp; Earn karanna":watchToday>=10?"✅ Ada ads 10 iwara yi — heta aye":"🎬 Watch &amp; Earn — Rs. 100"}</button>
    <p class="mu" style="font-size:12px;margin:8px 0 0">📱 Credit eka labenne <b>RESearch Android app</b> eke Google AdMob rewarded ad eka iwara kalama witharai. Web eke ad click/view walata salli denne na (Google policy). Rs. 1,000 unama bank details dala payout request karanna — admin ta Gmail notify wela, confirm karala athin gewanawa.</p>
  </div>
  <h4 style="margin:16px 0 6px">👥 Shorts Followers Reward</h4>
  <div style="background:linear-gradient(135deg,#1e3a8a,#2563eb);color:#fff;border-radius:16px;padding:16px">
    <div style="font-size:15px;font-weight:700">Followers 1,000 = +Rs. 1,000 🎉</div>
    <div id="bankFollowers" style="font-size:28px;font-weight:800;margin:6px 0">${(rsBankFollowers===null&&user)?(rsBankFollowersErr?"—":"…"):followers.toLocaleString()} <span style="font-size:14px">followers</span></div>
    <div role="progressbar" aria-label="Followers reward progress" aria-valuenow="${msPct}" aria-valuemin="0" aria-valuemax="100" style="background:#ffffff33;border-radius:99px;height:10px;overflow:hidden"><div style="background:#facc15;height:100%;width:${msPct}%"></div></div>
    <div style="font-size:12px;margin-top:6px">${claimRs?"🎁 Rs. "+claimRs.toLocaleString()+" claim karanna puluwan pahala button eken · ":""}Next reward: ${nextMs.toLocaleString()} followers (${msPct}%) · thawa ${Math.max(0,nextMs-followers).toLocaleString()} ona</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:6px;margin-top:12px">${milestones.map(m=>{const st=b.claimedMilestones.includes(m)?"claimed":followers>=m?"ready":"locked";return `<div style="background:${st==="ready"?"#facc15":st==="claimed"?"#22c55e":"#ffffff22"};color:${st==="locked"?"#fff":"#111827"};border-radius:12px;padding:9px 6px;text-align:center"><div style="font-size:16px">${st==="claimed"?"✅":st==="ready"?"🎁":"🔒"}</div><div style="font-size:12px;font-weight:700">${m.toLocaleString()}</div><div style="font-size:11px">followers</div><div style="font-size:12px;font-weight:800">+Rs. 1,000</div><div style="font-size:10px">${st==="claimed"?"claim kala ✅":st==="ready"?"claim karanna 🎁":"thawa "+(m-followers).toLocaleString()+" ona"}</div></div>`;}).join("")}</div>
    ${claimable.length?`<button type="button" class="btn pri" data-bank-milestone-all ${guest?"disabled":""} style="min-height:48px;width:100%;margin-top:10px${guest?";opacity:.55":""}">🎁 Claim Rs. ${claimRs.toLocaleString()} (${claimable.length} × 1,000 followers)</button>`:`<p style="font-size:12px;margin:10px 0 0;opacity:.9">Shorts videos dala followers wadi karaganna. 1,000 unama methanin Rs. 1,000 claim karanna puluwan.</p>`}
  </div>
  <h4 style="margin:16px 0 6px">💳 Visa / Bank Card</h4>
  ${card?`<div style="background:linear-gradient(135deg,#111827,#374151);color:#fff;border-radius:16px;padding:16px"><div style="font-size:13px;opacity:.85">${esc(card.bank||"Bank")} · VISA</div><div style="font-size:22px;letter-spacing:2px;margin:10px 0">•••• •••• •••• ${esc(card.last4)}</div><div style="font-size:13px">${esc(card.name)}${card.exp?" · "+esc(card.exp):""}</div></div>
  <button type="button" class="btn" data-bank-card-remove ${guest?"disabled":""} style="min-height:48px;margin-top:8px${guest?";opacity:.55":""}">Card eka ain karanna</button>`
  :`<div style="display:grid;gap:8px">
    <input id="bankCardName" class="fi" ${guest?"disabled":""} placeholder="Card eke nama (cardholder name)" style="min-height:48px" autocomplete="off" data-bank-safe9="1">
    <input id="bankCardBank" class="fi" ${guest?"disabled":""} placeholder="Bank eke nama (BOC / People's / Sampath…)" style="min-height:48px" autocomplete="off">
    <div class="row" style="gap:8px"><input id="bankCardLast4" class="fi" ${guest?"disabled":""} placeholder="Card anthima digits 4 witharai" inputmode="numeric" maxlength="19" style="flex:1;min-height:48px" aria-label="Card last 4 digits" autocomplete="off"><input id="bankCardExp" class="fi" ${guest?"disabled":""} placeholder="MM/YY (optional)" inputmode="numeric" maxlength="5" style="flex:1;min-height:48px" aria-label="Expiry MM/YY" autocomplete="off"></div>
    <button type="button" class="btn pri" data-bank-card-add ${guest?"disabled":""} style="min-height:48px${guest?";opacity:.55":""}">💳 Visa card eka add karanna</button>
    <p class="mu" style="font-size:12px;margin:0">🔒 Safety: full card number, CVV, PIN, OTP methana danna epa — anthima digits 4 witharai save wenne. Real Visa payout eka payment partner set unama enable wenawa.</p>
  </div>`}
  <h4 style="margin:16px 0 6px">🏦 Bank Account (athin gewanna)</h4>
  ${b.bankAcct?`<div style="background:linear-gradient(135deg,#14532d,#166534);color:#fff;border-radius:16px;padding:16px"><div style="font-size:13px;opacity:.85">${esc(b.bankAcct.bank)}${b.bankAcct.branch?" · "+esc(b.bankAcct.branch):""}</div><div style="font-size:22px;letter-spacing:2px;margin:10px 0">${esc(b.bankAcct.accountMasked)}</div><div style="font-size:13px">${esc(b.bankAcct.name)}</div></div>
  <button type="button" class="btn" data-bank-acct-remove ${guest?"disabled":""} style="min-height:48px;margin-top:8px${guest?";opacity:.55":""}">Bank account eka ain karanna</button>`
  :`<div style="display:grid;gap:8px">
    <input id="bankAcctName" class="fi" ${guest?"disabled":""} placeholder="Account eke nama (account holder name)" style="min-height:48px" autocomplete="off">
    <div class="row" style="gap:8px"><input id="bankAcctBank" class="fi" ${guest?"disabled":""} placeholder="Bank eka (BOC / People's…)" style="flex:1;min-height:48px" autocomplete="off"><input id="bankAcctBranch" class="fi" ${guest?"disabled":""} placeholder="Branch eka" style="flex:1;min-height:48px" autocomplete="off"></div>
    <input id="bankAcctNumber" class="fi" ${guest?"disabled":""} placeholder="Account number eka" inputmode="numeric" style="min-height:48px" aria-label="Bank account number" autocomplete="off">
    <button type="button" class="btn pri" data-bank-acct-add ${guest?"disabled":""} style="min-height:48px${guest?";opacity:.55":""}">🏦 Bank account eka add karanna</button>
    <p class="mu" style="font-size:12px;margin:0">🔒 Account details server eke save wela admin ta witharai pennanawa, athin gewanna. Card number/CVV/PIN/OTP danna epa. Login wenna ona.</p>
  </div>`}
  <h4 style="margin:16px 0 6px">💸 Payout request</h4>
  <div class="row" style="gap:8px;flex-wrap:wrap">
    <select id="bankMethod" class="fi" ${guest?"disabled":""} data-bank-safe10="1" style="flex:1;min-width:160px;min-height:48px" aria-label="Payout method"><option value="Visa card">Visa card${b.card?" \u2022\u2022\u2022\u2022 "+esc(b.card.last4):" (card eka add karanna)"}</option><option>Bank transfer</option><option disabled>eZ Cash (thama na)</option><option disabled>mCash (thama na)</option></select>
    <button type="button" class="btn pri" data-bank-payout ${!guest&&b.points>=RS_BANK_MIN?"":"disabled"} style="min-height:48px${!guest&&b.points>=RS_BANK_MIN?"":";opacity:.55"}">${guest?"🔐 Login karala payout request karanna":"Request payout"}</button>
    <button type="button" class="btn pri" data-bank-rupee-payout ${!guest&&payableRs>=1000&&b.bankAcct?"":"disabled"} style="min-height:48px${!guest&&payableRs>=1000&&b.bankAcct?"":";opacity:.55"}">🏦 Bank account ekata Rs. ${(payableRs>=1000?payableRs:Math.floor(b.rupees/1000)*1000).toLocaleString()} payout request</button>
  </div>
  ${ent?`<p class="mu" data-bank-entitlement style="font-size:12px">🔐 Server verified: ${(+ent.followers||0).toLocaleString()} followers · earn kala Rs. ${(+ent.earnedRs||0).toLocaleString()} · payout karanna puluwan Rs. ${(+ent.availableRs||0).toLocaleString()}</p>`:""}
  <p class="mu" style="font-size:12px">${b.points>=RS_BANK_MIN?"Payout request eka yawanna puluwan.":"Points "+RS_BANK_MIN.toLocaleString()+" unama payout request karanna puluwan."} Rs. 1,000 reward balance ekai bank account ekai thiyanawanam payout request karanna puluwan. Admin ta notify wela, bank app eken athin gewanawa.</p>
  <div id="bankMsg" role="status" style="font-size:13px;min-height:18px"></div>
  ${pays?`<h4 style="margin:12px 0 4px">Payout requests</h4>${pays}`:""}
  ${b.serverPayouts&&b.serverPayouts.length?`<h4 style="margin:12px 0 4px">🏦 Bank payout requests</h4>`+b.serverPayouts.map(p=>`<div style="display:flex;justify-content:space-between;padding:7px 0;font-size:14px"><span>${esc(p.bank)} ${esc(p.accountMasked)} · ${new Date(p.at).toLocaleDateString("en-GB")}</span><span><b>Rs. ${(+p.amount).toLocaleString()}</b> · ${p.status==="Paid"?"✅ Paid":"⏳ Pending"}</span></div>`).join(""):""}
  <details style="margin-top:14px"><summary style="font-size:13px;cursor:pointer">🔐 Admin (Madusara witharai)</summary>
    <div style="display:grid;gap:8px;margin-top:8px">
      <input id="bankAdminToken" class="fi" type="password" placeholder="Admin token eka" style="min-height:48px" autocomplete="off">
      <button type="button" class="btn" data-bank-admin-load style="min-height:48px">Payout requests balanna</button>
      <div id="bankAdminList" style="font-size:13px"></div>
    </div>
  </details>
  <h4 style="margin:14px 0 4px">📜 History</h4>${hist}
  ${rsAdSlot("bankBottom")}`;
  rsAdsMount();
}
function openBank(){openM("🏦 BANK — Monetization","",()=>{rsBankRender();rsBankFetchFollowers();rsBankFetchMe();});}
if(typeof window!=="undefined")window.openBank=openBank;
document.addEventListener("click",e=>{
  const c=e.target.closest&&e.target.closest("[data-bank-claim],[data-bank-creator],[data-bank-watch],[data-bank-payout],[data-bank-milestone],[data-bank-milestone-all],[data-bank-card-add],[data-bank-card-remove],[data-bank-rupee-payout],[data-bank-acct-add],[data-bank-acct-remove],[data-bank-admin-load],[data-bank-admin-paid]");if(!c)return;
  const b=rsBankLoad(),today=rsBankToday();
  if(c.hasAttribute("data-bank-watch")){const msg=document.getElementById("bankMsg");const t=!rsBankUser()?"🔐 Issella login karanna. Watch & Earn credit eka RESearch Android app eke AdMob rewarded ad eka iwara kalama Rs. 100 gane labenawa (dawasata 10 max). Web eke credit denne na.":"📱 Watch & Earn wada karanne RESearch Android app eken: AdMob rewarded ad eka iwara kalama Rs. 100 credit wenawa, dawasata ads 10 max (Rs. 1,000). Web eke ad click/view walata credit denne na — Google policy eka rakaganna. Rs. 1,000 unama bank details dala payout request karanna, admin Gmail confirm karala athin gewanawa.";if(msg){msg.textContent=t;msg.scrollIntoView({behavior:"smooth",block:"center"});}return;}
  if(!rsBankUser()&&!c.hasAttribute("data-bank-admin-load")&&!c.hasAttribute("data-bank-admin-paid")){const msg=document.getElementById("bankMsg");if(msg)msg.textContent="🔐 Issella login karanna. Guest kenekta BANK earn/payout karanna ba.";return;}
  if(c.hasAttribute("data-bank-claim")){if(b.lastClaim!==today){b.lastClaim=today;rsBankAdd(b,RS_BANK_DAILY,"Daily check-in");rsBankSave(b);}rsBankRender();return;}
  if(c.hasAttribute("data-bank-creator")){const due=Math.max(0,rsBankUploads()*50-b.creatorClaimed);if(due>0){b.creatorClaimed+=due;rsBankAdd(b,due,"Creator bonus (Shorts uploads)");rsBankSave(b);}rsBankRender();return;}
  if(c.hasAttribute("data-bank-milestone-all")){if(c.disabled)return;c.disabled=true;(async()=>{const claimOwner=rsBankOwnerId();await rsBankFetchFollowers();if(rsBankOwnerId()!==claimOwner||String(rsBankFollowersOwner||"").toLowerCase()!==claimOwner){rsBankRender();const m9=document.getElementById("bankMsg");if(m9)m9.textContent="⚠️ Account eka maru wela. Aye claim karanna.";return;} /* RS_BANK_FOLLOWERS_ACC6 claim pays only the account whose fresh count was fetched */ /* RS_BANK_FOLLOWERS_ACC3: claim on a fresh server count, never the stale count from when BANK was opened */ const bb=rsBankLoad();if(rsBankFollowers===null){rsBankRender();const m0=document.getElementById("bankMsg");if(m0)m0.textContent="⚠️ Followers count eka load une na. Aye try karanna.";return;}const due=[];for(let mm=1000;mm<=rsBankFollowers;mm+=1000){if(!bb.claimedMilestones.includes(mm))due.push(mm);}if(due.length){due.forEach(mm=>bb.claimedMilestones.push(mm));const amt=due.length*1000;bb.rupees+=amt;bb.history.unshift({at:Date.now(),pts:amt,label:"Followers reward Rs. "+amt.toLocaleString()+" ("+due.length+" x 1,000 followers)"});bb.history=bb.history.slice(0,30);rsBankSave(bb);rsBankRender();const msg=document.getElementById("bankMsg");if(msg)msg.textContent="🎉 Rs. "+amt.toLocaleString()+" reward eka BANK balance ekata add kala!";}else{rsBankRender();const msg=document.getElementById("bankMsg");if(msg)msg.textContent="Followers count eka "+rsBankFollowers.toLocaleString()+" — claim karanna milestone ekak na.";}})();return;}
  if(c.hasAttribute("data-bank-milestone")){const m=+c.getAttribute("data-bank-milestone")||0;if(c.disabled)return;c.disabled=true;(async()=>{const claimOwner=rsBankOwnerId();await rsBankFetchFollowers();if(rsBankOwnerId()!==claimOwner||String(rsBankFollowersOwner||"").toLowerCase()!==claimOwner){rsBankRender();const m9=document.getElementById("bankMsg");if(m9)m9.textContent="⚠️ Account eka maru wela. Aye claim karanna.";return;}const bb=rsBankLoad();if(m&&m%1000===0&&!bb.claimedMilestones.includes(m)&&rsBankFollowers!==null&&rsBankFollowers>=m){bb.claimedMilestones.push(m);bb.rupees+=1000;bb.history.unshift({at:Date.now(),pts:1000,label:"Followers reward Rs. 1,000 ("+m.toLocaleString()+" followers)"});bb.history=bb.history.slice(0,30);rsBankSave(bb);rsBankRender();const msg=document.getElementById("bankMsg");if(msg)msg.textContent="🎉 Rs. 1,000 reward eka BANK balance ekata add kala!";}else{rsBankRender();const msg=document.getElementById("bankMsg");if(msg)msg.textContent=rsBankFollowers===null?"⚠️ Followers count eka load une na. Aye try karanna.":"Followers count eka "+rsBankFollowers.toLocaleString()+" — me milestone eka thawa na.";}})();return;}
  if(c.hasAttribute("data-bank-card-add")){/* RS_BANK_SAFE10 */if(!rsBankUser()){const m=document.getElementById("bankMsg");if(m)m.textContent="\u26a0\ufe0f Issella login wenna. Visa card eka (anthima digits 4 witharai) oyage account ekata save wenne.";return;}const name=((document.getElementById("bankCardName")||{}).value||"").trim(),bank=((document.getElementById("bankCardBank")||{}).value||"").trim(),last4=((document.getElementById("bankCardLast4")||{}).value||"").replace(/\D/g,""),exp=((document.getElementById("bankCardExp")||{}).value||"").trim();const fail=t=>{const msg=document.getElementById("bankMsg");if(msg)msg.textContent=t;};const digits=(name+" "+bank).replace(/\D/g,"");if(digits.length>=9){fail("⛔ Full card number eka danna epa! Nama, bank eka, anthima digits 4 witharai danna. CVV/PIN kawadawath danna epa.");return;}/* RS_BANK_SAFE7 */if(last4.length>4){fail("⛔ Full card number eka danna epa! Anthima digits 4 witharai danna. CVV/PIN/OTP kawadawath danna epa.");return;}if(!name||!bank||last4.length!==4){fail("⚠️ Card eke nama, bank eke nama, anthima digits 4 danna.");return;}let expOk="";if(exp){const mm=exp.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);if(!mm){fail("⚠️ Expiry eka MM/YY widihata danna (nathnam his thiyanna).");return;}const now=new Date(),ey=2000+ +mm[2],em=+mm[1];if(ey<now.getFullYear()||(ey===now.getFullYear()&&em<now.getMonth()+1)){fail("⚠️ Me card eka expire wela. Wena card ekak danna.");return;}/* RS_BANK_SAFE9 */if(ey>now.getFullYear()+10){fail("⚠️ Expiry year eka waradi wage. Card eke MM/YY eka aye balala danna.");return;}expOk=exp;}/* RS_BANK_SAFE7 */if(!confirm(bank+" Visa \u2022\u2022\u2022\u2022 "+last4+" ("+name+") add karannada?\nAnthima digits 4 witharai save wenne. Full number/CVV/PIN/OTP save wenne na."))return;b.card={name:name.slice(0,60),bank:bank.slice(0,60),last4:last4,exp:expOk};rsBankSave(b);rsBankRender();const msg=document.getElementById("bankMsg");if(msg)msg.textContent="✅ Visa card eka add kala (•••• "+last4+"). Full number eka save une na.";return;}
  if(c.hasAttribute("data-bank-card-remove")){/* RS_BANK_SAFE11 */if(c.disabled)return;if(!confirm("Visa card eka (•••• "+((b.card||{}).last4||"")+") ain karannada?"))return;b.card=null;rsBankSave(b);rsBankRender();return;}
  if(c.hasAttribute("data-bank-acct-add")){/* RS_BANK_SAFE6 */const name=((document.getElementById("bankAcctName")||{}).value||"").trim(),bank=((document.getElementById("bankAcctBank")||{}).value||"").trim(),branch=((document.getElementById("bankAcctBranch")||{}).value||"").trim(),account=((document.getElementById("bankAcctNumber")||{}).value||"").replace(/[\s-]/g,"");const msg=document.getElementById("bankMsg");const fail6=t=>{if(msg)msg.textContent=t;};if(!rsBankUser()){fail6("\u26a0\ufe0f Issella login wenna. Bank account eka oyage account ekata save wenne.");return;}/* RS_BANK_SAFE8 */if((name+" "+bank+" "+branch).replace(/\D/g,"").length>=9){fail6("\u26d4 Full card number eka danna epa! Nama, bank ekai branch ekai witharai methana danna. CVV/PIN/OTP kawadawath danna epa.");return;}if(!name||!bank||!/^\d{5,20}$/.test(account)){fail6("\u26a0\ufe0f Nama, bank ekai hari account number ekai (digits 5-20) danna. Card number/CVV/PIN/OTP danna epa.");return;}/* RS_BANK_SAFE9 */if(account.length>=13&&account.length<=19&&account.split("").reverse().reduce((s,d,i)=>{let n=+d;if(i%2){n*=2;if(n>9)n-=9;}return s+n;},0)%10===0&&!confirm("\u26a0\ufe0f Me number eka card number ekak wage penawa! Bank account number eka nam witharak OK karanna. Card number nam Cancel karala, Visa section eke anthima digits 4 witharai danna. CVV/PIN/OTP kawadawath danna epa."))return;if(!confirm(bank+" \u2022\u2022\u2022\u2022"+account.slice(-4)+" ("+name+") bank account eka save karannada?\nMeeka card number eka newei, bank account number eka kiyala sure karaganna. Admin ta witharai pennanawa."))return;if(msg)msg.textContent="⏳ Save karanawa…";c.disabled=true;c.style.opacity=".55";rsBankApi("/bank/details",{method:"POST",body:JSON.stringify({name:name,bank:bank,branch:branch,account:account})}).then(d=>{const bb=rsBankLoad();bb.bankAcct=d.details;rsBankSave(bb);rsBankRender();const m=document.getElementById("bankMsg");if(m)m.textContent="✅ Bank account eka add kala ("+d.details.accountMasked+").";}).catch(e=>{c.disabled=false;c.style.opacity="";const m=document.getElementById("bankMsg");if(m)m.textContent="⚠️ "+e.message;});return;}
  if(c.hasAttribute("data-bank-acct-remove")){/* RS_BANK_SAFE7 */if(c.disabled)return;if(!confirm("Bank account eka ("+((b.bankAcct&&b.bankAcct.bank)||"Bank")+" "+((b.bankAcct&&b.bankAcct.accountMasked)||"")+") ain karannada? Payout walata aye add karanna wenawa."))return;c.disabled=true;c.style.opacity=".55";const msg=document.getElementById("bankMsg");if(msg)msg.textContent="⏳ Ain karanawa…";rsBankApi("/bank/details",{method:"DELETE"}).then(()=>{const bb=rsBankLoad();bb.bankAcct=null;rsBankSave(bb);rsBankRender();const m=document.getElementById("bankMsg");if(m)m.textContent="✅ Bank account eka ain kala.";}).catch(e=>{c.disabled=false;c.style.opacity="";const m=document.getElementById("bankMsg");if(m)m.textContent="⚠️ Ain karanna bari una: "+e.message+" Account eka thama thiyanawa.";});return;}
  if(c.hasAttribute("data-bank-admin-load")){const tok=((document.getElementById("bankAdminToken")||{}).value||"").trim();const box=document.getElementById("bankAdminList");/* RS_BANK_SAFE9 */if(!tok){if(box)box.textContent="⚠️ Admin token eka danna.";return;}if(box)box.textContent="⏳ Load karanawa…";fetch(rsBankBase()+"/bank/admin/payouts",{headers:{"x-admin-token":tok}}).then(r=>r.json()).then(d=>{if(!box)return;if(d.error){box.textContent="⚠️ "+d.error;return;}box.innerHTML=(d.payouts||[]).length?d.payouts.map(p=>`<div style="border:1px solid var(--line,#3333);border-radius:12px;padding:10px;margin:6px 0"><b>Rs. ${(+p.amount).toLocaleString()}</b> · @${esc(p.username||p.uid)} · ${esc(p.status)}<br>${esc(p.details.bank)}${p.details.branch?" · "+esc(p.details.branch):""}<br>${esc(p.details.name)}<br>Account: <b>${esc(p.details.account)}</b><br><span class="mu">${new Date(p.at).toLocaleString()}</span>${p.status!=="Paid"?`<br><button type="button" class="btn pri" data-bank-admin-paid="${esc(p.id)}" style="min-height:48px;margin-top:8px">✅ Gewuwa — Paid mark karanna</button>`:""}</div>`).join(""):"Payout requests na.";}).catch(e=>{if(box)box.textContent="⚠️ "+e.message;});return;}
  if(c.hasAttribute("data-bank-admin-paid")){/* RS_BANK_SAFE6 RS_BANK_SAFE10 */if(c.disabled)return;if(!((document.getElementById("bankAdminToken")||{}).value||"").trim()){const m=document.getElementById("bankMsg");if(m)m.textContent="\u26a0\ufe0f Admin token eka danna.";return;}if(!confirm("Me payout eka athin gewala iwaraida? Paid mark kalama aye wenas karanna ba."))return;c.disabled=true;c.style.opacity=".55";const tok=((document.getElementById("bankAdminToken")||{}).value||"").trim();const id=c.getAttribute("data-bank-admin-paid");fetch(rsBankBase()+"/bank/admin/paid",{method:"POST",headers:{"Content-Type":"application/json","x-admin-token":tok},body:JSON.stringify({id:id})}).then(r=>r.json()).then(d=>{if(d.error){c.disabled=false;c.style.opacity="";}const m=document.getElementById("bankMsg");if(m)m.textContent=d.error?("⚠️ "+d.error):"✅ Paid mark kala.";const lb=document.querySelector("[data-bank-admin-load]");if(lb&&!d.error)lb.click();}).catch(e=>{c.disabled=false;c.style.opacity="";const m=document.getElementById("bankMsg");if(m)m.textContent="⚠️ "+e.message;});return;}
  if(c.hasAttribute("data-bank-rupee-payout")){/* RS_BANK_SAFE6 RS_BANK_SAFE11 RS_BANK_PAYOUT_ACC3 */if(c.disabled)return;if(!rsBankUser()){const m=document.getElementById("bankMsg");if(m)m.textContent="\u26a0\ufe0f Issella login wenna. Payout request eka oyage account eken yanna ona.";return;}if(b.rupees<1000||!b.bankAcct)return;const entH=(rsBankEntitlement&&rsBankEntitlementOwner===rsBankOwnerId())?rsBankEntitlement:null;const amt=Math.min(Math.floor(b.rupees/1000)*1000,entH?Math.floor((+entH.availableRs||0)/1000)*1000:Infinity);if(amt<1000){const m9=document.getElementById("bankMsg");if(m9)m9.textContent="🔐 Server verified: payout karanna puluwan Rs. "+((+entH.availableRs||0)).toLocaleString()+" witharai (followers 1,000 gane Rs. 1,000). Balance eka nathi wenne na.";return;}if(!confirm("Rs. "+amt.toLocaleString()+" payout request eka "+((b.bankAcct.bank||"Bank")+" "+(b.bankAcct.accountMasked||""))+" ekata yawannada?\n"+(b.rupees-amt>0?"Ithiri Rs. "+(b.rupees-amt).toLocaleString()+" balance eke thiyanawa. ":"")+"Admin review ekata yanawa."))return;const msg=document.getElementById("bankMsg");if(msg)msg.textContent="⏳ Payout request eka yawanawa…";c.disabled=true;c.style.opacity=".55";rsBankApi("/bank/payout",{method:"POST",body:JSON.stringify({amount:amt})}).then(()=>{const bb=rsBankLoad();/*RS_BANK_PAYOUT_ACC2 fresh reload: payout flight eke claim kala reward eka overwrite wenna ba*/bb.rupees=Math.max(0,bb.rupees-amt);bb.history.unshift({at:Date.now(),pts:-amt,label:"Bank payout request Rs. "+amt.toLocaleString()});bb.history=bb.history.slice(0,30);rsBankSave(bb);rsBankRender();rsBankFetchMe();const m=document.getElementById("bankMsg");if(m)m.textContent="✅ Rs. "+amt.toLocaleString()+" payout request eka yawwa. Admin review karala athin gewanawa.";}).catch(e=>{c.disabled=false;c.style.opacity="";const m=document.getElementById("bankMsg");if(m)m.textContent="⚠️ "+e.message;});return;}
  if(c.hasAttribute("data-bank-payout")){/* RS_BANK_SAFE10 RS_BANK_SAFE11 */if(c.disabled)return;if(!rsBankUser()){const m=document.getElementById("bankMsg");if(m)m.textContent="\u26a0\ufe0f Issella login wenna. Payout request eka oyage account eken yanna ona.";return;}
    if(b.points<RS_BANK_MIN)return;
    const m=(document.getElementById("bankMethod")||{}).value||"Bank transfer";const pmsg=document.getElementById("bankMsg");if(m.startsWith("Visa")&&!b.card){if(pmsg)pmsg.textContent="⚠️ Issella Visa card eka add karanna (anthima digits 4 witharai), ita passe payout request karanna.";return;}if(m==="Bank transfer"&&!b.bankAcct){if(pmsg)pmsg.textContent="⚠️ Issella bank account eka add karanna, ita passe payout request karanna.";return;}
    /* RS_BANK_SAFE6 */if(m==="eZ Cash"||m==="mCash"){if(pmsg)pmsg.textContent="\u26a0\ufe0f "+m+" payout thama enable na (number eka ganna thanak na). Points nathi wenne na — Visa card hari Bank transfer hari thoranna.";return;}const dest=m.startsWith("Visa")&&b.card?("Visa •••• "+b.card.last4):m==="Bank transfer"&&b.bankAcct?((b.bankAcct.bank||"Bank")+" "+(b.bankAcct.accountMasked||"")):m;if(!confirm(b.points.toLocaleString()+" points payout request eka "+dest+" ekata yawannada?\nPoints balance eka 0 wenawa, admin review ekata yanawa."))return;
    const pamt=b.points;/*RS_BANK_PAYOUT_ACC2 payout eken lifetime total/level adu wenna ba: points witharai adu wenne, total earned eka ehemama*/
    b.payouts.unshift({at:Date.now(),points:pamt,method:m,status:"Pending"});
    b.points=0;b.history.unshift({at:Date.now(),pts:-pamt,label:"Payout request ("+m+")"});b.history=b.history.slice(0,30);rsBankSave(b);rsBankRender();
    const msg=document.getElementById("bankMsg");if(msg)msg.textContent="✅ Payout request eka save kala. Admin review eken passe kiyannam.";
  }
});

/* Search page clean (Madusara 2026-12-21): searching kota Colombo weather
   pill ekai back/forward arrows ekai ain karanna. Home eke weather thiyanawa. */
(function(){try{
  var st=document.createElement("style");
  st.textContent="/* rs-searchclean2: back/forward arrows search page eke pennanna (Madusara 2026-12-21), weather pill witharak hide */body.rs-searching #wx{display:none!important}";
  document.head.appendChild(st);
  var res=document.getElementById("res");if(!res)return;
  var sync=function(){document.body.classList.toggle("rs-searching",res.style.display==="block");};
  new MutationObserver(sync).observe(res,{attributes:true,attributeFilter:["style"]});
  sync();
}catch(e){}})();

/* RS_SHORTS_GUARD1 (Madusara 2026-12-21, storage plan): broken-link fallback
   + per-user daily upload quota. Drive file eka delete/revoke unoth Shorts
   eke kalu screen / "Unable to play" wenuwata pahadili message ekak pennanawa.
   Upload quota: dawasata 10k (spam + storage rakaganna). */
(function(){try{
  var st=document.createElement("style");
  st.textContent=".rs-broken{position:absolute;inset:0;z-index:6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:rgba(0,0,0,.82);color:#fff;text-align:center;padding:24px}.rs-broken p{font-size:15px;line-height:1.6;margin:0;max-width:320px}.rs-broken button{background:#fe2c55;color:#fff;border:0;border-radius:999px;padding:12px 26px;font-size:15px;font-weight:700;cursor:pointer}";
  document.head.appendChild(st);
  function showBroken(sl){
    if(!sl||sl.querySelector(".rs-broken"))return;
    var d=document.createElement("div");d.className="rs-broken";
    d.innerHTML="<div style='font-size:44px'>🎬</div><p>Me video eka dan play karanna ba.<br>File eka delete wela hari link eka wada nathuwa athi.</p>";
    var b=document.createElement("button");b.type="button";b.textContent="Ilanga video eka ↓";
    b.addEventListener("click",function(ev){ev.stopPropagation();var n=sl.nextElementSibling;if(n)n.scrollIntoView({behavior:"smooth",block:"start"});});
    d.appendChild(b);sl.appendChild(d);
    var ld=sl.querySelector("[data-tt-load]");if(ld)ld.style.display="none";
  }
  function bind(m){
    if(m.dataset.rsGuard)return;m.dataset.rsGuard="1";
    m.addEventListener("error",function(){if(m.getAttribute("src"))showBroken(m.closest(".tt-slide"));},true);/* RS_SHORTS_FIX1924 */
    if(m.tagName==="VIDEO"){
      var t=setTimeout(function(){if(m.getAttribute("src")&&(m.error||m.networkState===3))showBroken(m.closest(".tt-slide"));},12000);/* RS_SHORTS_FIX1924 lazy no-src slides are not broken */
      m.addEventListener("canplay",function(){clearTimeout(t);var s=m.closest(".tt-slide");var x=s&&s.querySelector(".rs-broken");if(x)x.remove();});/* RS_SHORTS_FIX1924 */
      m.addEventListener("playing",function(){clearTimeout(t);var s=m.closest(".tt-slide");var x=s&&s.querySelector(".rs-broken");if(x)x.remove();});
    }
    if(m.complete&&m.naturalWidth===0&&m.getAttribute("src"))showBroken(m.closest(".tt-slide"));
  }
  function scan(){document.querySelectorAll(".tt-slide video[data-tt-media],.tt-slide img[data-tt-media]").forEach(bind);}
  new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
  scan();
  var MAXDAY=10;
  function quota(){
    var day=new Date().toISOString().slice(0,10),q={day:day,count:0};
    try{var s=JSON.parse(localStorage.getItem("rs_upload_quota")||"null");if(s&&s.day===day)q=s;}catch(e){}
    return q;
  }
  document.addEventListener("click",function(ev){
    var b=ev.target.closest&&ev.target.closest('[data-full="upload-post"],[data-full="upload-drive"]');
    if(!b)return;
    var q=quota();
    if(q.count>=MAXDAY){
      ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation();
      var msg="Ada upload limit eka iwara yi (dawasata "+MAXDAY+"). Heta aye upload karanna puluwan.";
      if(typeof toast==="function")toast(msg);else alert(msg);
      return;
    }
    q.count++;try{localStorage.setItem("rs_upload_quota",JSON.stringify(q));}catch(e){}
  },true);
}catch(e){}})();


/* ===== RS_TRAVEL_CRICKET_DESIGN1 (Madusara 2026-12-21 18:12: Travel + Cricket
   tab design only; anith ewayi design nawaththanna) =====
   Scoped strictly inside the Travel/Cricket modal body (#mbd.rs-travel /
   #mbd.rs-cricket). Main screen, BANK, Shorts, search, JAVES, STARK untouched.
   Phone-first clean cards like Google Travel / Google cricket scores. */
(function(){
try{
  var st=document.createElement("style");st.id="rs-tc-design1";
  st.textContent=[
  /* shared */
  "#mbd.rs-travel,#mbd.rs-cricket{--tc-r:16px;--tc-sh:0 1px 3px rgba(0,0,0,.08),0 4px 14px rgba(0,0,0,.06)}",
  "#mbd.rs-travel .rs-tc-hero,#mbd.rs-cricket .rs-tc-hero{border-radius:18px;padding:16px;margin:0 0 12px;color:#fff}",
  "#mbd.rs-travel .rs-tc-hero{background:linear-gradient(135deg,#0b57d0,#0e7c86)}",
  "#mbd.rs-cricket .rs-tc-hero{background:linear-gradient(135deg,#137333,#0b57d0)}",
  "#mbd .rs-tc-hero b{font-size:19px;display:block;line-height:1.25}",
  "#mbd .rs-tc-hero span{font-size:13px;opacity:.92;display:block;margin-top:3px;line-height:1.4}",
  "#mbd.rs-travel h4,#mbd.rs-cricket h4{font-size:16px!important;margin:18px 0 8px!important;letter-spacing:.1px}",
  "#mbd.rs-travel .btn,#mbd.rs-cricket .btn{min-height:44px;border-radius:12px;padding:10px 14px;font-size:14px;display:inline-flex;align-items:center;justify-content:center;gap:6px}",
  "#mbd.rs-travel a.btn,#mbd.rs-cricket a.btn{text-decoration:none}",
  /* Travel */
  "#mbd.rs-travel [role=tablist]{flex-wrap:wrap!important;overflow:visible;gap:8px;padding:2px 2px 8px;margin-bottom:6px!important}", /* RS_TRAVEL_PILL1 */
  "#mbd.rs-travel [role=tablist]::-webkit-scrollbar{display:none}",
  "#mbd.rs-travel .pill-btn{flex:0 1 auto;max-width:100%;min-height:44px;padding:10px 16px;border-radius:999px;font-size:14px;font-weight:600}",
  "#mbd.rs-travel .pill-btn.on{background:var(--ac,#0b57d0);color:#fff;border-color:transparent}",
  "#mbd.rs-travel .card{border-radius:var(--tc-r);padding:14px;margin:10px 0;box-shadow:var(--tc-sh)}",
  "#mbd.rs-travel .card img{border-radius:14px!important;object-fit:cover}",
  "#mbd.rs-travel .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}",
  "#mbd.rs-travel .grid .btn{width:100%;text-align:center}",
  "#mbd.rs-travel .fi,#mbd.rs-travel .ctl,#mbd.rs-travel select{min-height:44px;border-radius:12px;font-size:15px}",
  "#mbd.rs-travel .row{gap:8px}",
  "#mbd.rs-travel table{font-size:14px}",
  /* Cricket */
  "#mbd.rs-cricket [data-ck-filter],#mbd.rs-cricket #ck-refresh{min-height:44px;border-radius:999px;padding:10px 16px;font-weight:600}",
  "#mbd.rs-cricket #ck-status{font-size:12px;margin:8px 2px 0!important}",
  "#mbd.rs-cricket #ck-matches>.ck-card{border-radius:var(--tc-r)!important;padding:14px!important;margin:10px 0!important;box-shadow:var(--tc-sh)}",
  "#mbd.rs-cricket #ck-matches>.ck-card>div:nth-child(2){font-size:16px!important;margin-top:8px!important;line-height:1.45}",
  "#mbd.rs-cricket #ck-matches>.ck-card>div:nth-child(2) img{width:32px!important;height:32px!important;vertical-align:-10px!important}",
  "#mbd.rs-cricket #ck-matches h4{display:flex;align-items:center;gap:6px}",
  "#mbd.rs-cricket [data-ck-more]{min-height:44px;border-radius:12px;width:100%}",
  "#mbd.rs-cricket table td{padding:10px 6px!important}",
  "@media(max-width:480px){#mbd.rs-travel .grid{grid-template-columns:1fr 1fr}#mbd .rs-tc-hero b{font-size:18px}}"
  ].join("\n");
  document.head.appendChild(st);
  function hero(kind){
    var mbd=document.getElementById("mbd");if(!mbd||mbd.querySelector(".rs-tc-hero"))return;
    var d=document.createElement("div");d.className="rs-tc-hero";
    d.innerHTML=kind==="travel"
      ?"<b>🧭 Travel</b><span>Hotels · flights · trains · buses · weather · salli maru — serama ekama thana</span>"
      :"<b>🏏 Live cricket</b><span>World live matches · scores · Sri Lanka matches mulin</span>";
    mbd.insertBefore(d,mbd.firstChild);
  }
  if(typeof openM==="function"){
    var _openM=openM;
    openM=function(title,html,init){
      var r=_openM(title,html,init);
      var mbd=document.getElementById("mbd");
      if(mbd){
        mbd.classList.toggle("rs-travel",/Travel/.test(title||""));
        mbd.classList.toggle("rs-cricket",/cricket/i.test(title||""));
        if(mbd.classList.contains("rs-cricket"))hero("cricket");
      }
      return r;
    };
  }
  if(typeof ttRender==="function"){
    var _ttRender=ttRender;
    ttRender=function(){
      var r=_ttRender();
      var mbd=document.getElementById("mbd");
      if(mbd){mbd.classList.add("rs-travel");mbd.classList.remove("rs-cricket");hero("travel");}
      return r;
    };
  }
}catch(e){}
})();
/* RS_SHORTS_FIX1924 (Madusara 2026-12-21 19:24, JAVES command: shorts eke
   wada karannathi siyalla hadanna): items 3-5 "Unable to play" root cause =
   lazy far slides have no src yet, but the broken-guard 12s timeout marked
   them broken (networkState 3 = no source) and every slide showed a loading
   spinner until ready. Guard now only fires on real load failures, spinner
   only on the active slide, stale broken overlays on no-src videos cleared,
   raw u_ uid handles shown as a friendly name. Design unchanged. */
(function(){try{
  var st=document.createElement("style");st.id="rsShortsFix1924";
  st.textContent=".tt-slide:not(.rs-active) .tt-load{display:none!important}.tt-slide.rs-active.rs-ready .tt-load{display:none!important}";
  document.head.appendChild(st);
  function clean(){document.querySelectorAll(".tt-slide .rs-broken").forEach(function(x){
    var sl=x.closest(".tt-slide"),v=sl&&sl.querySelector("video[data-tt-media]");
    if(v&&(!v.getAttribute("src")||v.readyState>=3))x.remove();});}
  new MutationObserver(clean).observe(document.body,{childList:true,subtree:true});clean();
}catch(e){}})();

/* ===== RS_SHORTS_PROFILE1 (Madusara 2026-12-21 19:37): Shorts profile pic
   add/change/remove; pic copy eka user ge phone eke IndexedDB save wenawa
   (username ekata); cloud copy server eke, username gahala login unama
   pic/name/bio nawatha restore wenawa; Gmail (Google Drive) backup +
   restore. Design wenas na, main screen allanne na. ===== */
(function(){
  "use strict";
  var DBN="rs-profile-phone",STORE="profile";
  function uname(){try{var u=JSON.parse(localStorage.getItem("rs_user")||"null")||{};return String(u.username||"").toLowerCase();}catch(e){return "";}}
  function prof(){try{return JSON.parse(localStorage.getItem("rs_profile")||"{}")||{};}catch(e){return {};}}
  function setProf(p){try{localStorage.setItem("rs_profile",JSON.stringify(p));}catch(e){}}
  function base(){try{return (typeof svWorkerBase==="function"&&svWorkerBase())||"";}catch(e){return "";}}
  function hdr(){try{return (typeof authHdr==="function"&&authHdr())||{};}catch(e){return {};}}
  function logged(){try{return typeof myLoggedIn==="function"&&myLoggedIn();}catch(e){return false;}}
  function toast2(m){try{if(typeof toast==="function")toast(m);}catch(e){}}
  function idb(){return new Promise(function(res,rej){
    if(!window.indexedDB)return rej(new Error("no-idb"));
    var r=indexedDB.open(DBN,1);
    r.onupgradeneeded=function(){r.result.createObjectStore(STORE,{keyPath:"user"});};
    r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error);};
  });}
  function idbPut(rec){return idb().then(function(db){return new Promise(function(res,rej){
    var tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).put(rec);
    tx.oncomplete=function(){res(true);};tx.onerror=function(){rej(tx.error);};
  });});}
  function idbGet(user){return idb().then(function(db){return new Promise(function(res,rej){
    var q=db.transaction(STORE).objectStore(STORE).get(user);
    q.onsuccess=function(){res(q.result||null);};q.onerror=function(){rej(q.error);};
  });});}
  function idbDel(user){return idb().then(function(db){return new Promise(function(res){
    var tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).delete(user);
    tx.oncomplete=function(){res(true);};tx.onerror=function(){res(false);};
  });}).catch(function(){return false;});}
  /* Phone copy: username ekata save; space madi nam aththa kiyala false */
  window.rsProfPhoneSave=function(p){
    var u=uname();if(!u)return Promise.resolve(false);
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});
    return idbPut({user:u,name:p.name||"",bio:p.bio||"",avatar:p.avatar||"",at:Date.now()})
      .then(function(){return true;})
      .catch(function(){toast2("Phone eke space madi, profile pic eka phone eke save une na. Cloud eke thiyanawa.");return false;});
  };
  /* Server sync: owner witharai (x-id-token server check) */
  window.rsProfSync=function(removePic){
    var p=prof();
    if(removePic){p.avatar="";setProf(p);idbDel(uname());}
    else rsProfPhoneSave(p);
    if(!logged()||!base()){if(!removePic)toast2("Profile pic eka phone eke save una. Login unama cloud ekata yanawa.");return Promise.resolve(false);}
    return fetch(base()+"/my/profile",{method:"POST",headers:{"Content-Type":"application/json",...hdr()},
      body:JSON.stringify({name:p.name||"",bio:p.bio||"",avatar:removePic?"":(p.avatar||""),removeAvatar:!!removePic})})
      .then(function(r){return r.json().catch(function(){return {};}).then(function(d){
        if(r.ok){toast2(removePic?"Profile pic eka ain kala ✓":"Profile pic eka phone eketh cloud eketh save una ✓");return true;}
        toast2(d.error||"Profile eka cloud ekata giye na.");return false;});})
      .catch(function(){toast2("Internet na, profile pic eka phone eke witharai save une.");return false;});
  };
  /* Restore: username login unama server eken pic/name/bio aye enawa */
  var restoredFor="";
  window.rsProfRestore=function(force){
    var u=uname();
    if(!logged()||!base()||!u)return Promise.resolve(false);
    if(!force&&restoredFor===u)return Promise.resolve(false);
    restoredFor=u;
    return fetch(base()+"/my/profile",{headers:{...hdr()},cache:"no-cache"})
      .then(function(r){return r.ok?r.json():null;})
      .then(function(d){
        if(!d||!d.profile)return false;
        var p=prof(),s=d.profile,changed=false;
        if(s.avatar&&s.avatar!==p.avatar){p.avatar=s.avatar;changed=true;}
        if(s.name&&!p.name){p.name=s.name;changed=true;}
        if(s.bio&&!p.bio){p.bio=s.bio;changed=true;}
        if(changed){setProf(p);rsProfPhoneSave(p);
          try{if(typeof refreshAccountUI==="function")refreshAccountUI();}catch(e){}
          toast2("Profile eka restore una ✓");}
        return changed;
      }).catch(function(){return false;});
  };
  setInterval(function(){if(logged())rsProfRestore(false);else restoredFor="";},2500);
  /* ---- Gmail (Google Drive) backup / restore ---- */
  var dTok=null,dExp=0;
  function loadGis(){return new Promise(function(res,rej){
    if(window.google&&google.accounts&&google.accounts.oauth2)return res();
    var s=document.createElement("script");s.src="https://accounts.google.com/gsi/client";s.async=true;s.defer=true;
    s.onload=function(){res();};s.onerror=function(){rej(new Error("Google load une na."));};
    document.head.appendChild(s);});}
  function driveToken(){
    if(dTok&&Date.now()<dExp-60000)return Promise.resolve(dTok);
    var cid=(window.RS_CONFIG||{}).googleClientId||"";
    if(!cid)return Promise.reject(new Error("Google setup karala na, Gmail backup thama ba."));
    return loadGis().then(function(){return new Promise(function(res,rej){
      var tc=google.accounts.oauth2.initTokenClient({client_id:cid,
        scope:"openid email profile https://www.googleapis.com/auth/drive.file",
        callback:function(r){if(r&&r.access_token){dTok=r.access_token;dExp=Date.now()+(Number(r.expires_in)||3600)*1000;res(dTok);}
          else rej(new Error("Google login eka cancel una."));},
        error_callback:function(){rej(new Error("Google login eka wada kale na."));}});
      tc.requestAccessToken({prompt:dTok?"":"consent"});});});
  }
  function driveApi(tok,path,opts){
    return fetch("https://www.googleapis.com"+path,Object.assign({},opts||{},{headers:Object.assign({Authorization:"Bearer "+tok},(opts&&opts.headers)||{})}))
      .then(function(r){return r.json().catch(function(){return {};}).then(function(d){
        if(!r.ok){var m=(d.error&&d.error.message)||"";
          if(/has not been used|is disabled|SERVICE_DISABLED/i.test(m))throw new Error("Google Drive API eka thama enable karala na. Admin ta kiyanna, backup eka thama wada na.");
          throw new Error(m||"Google Drive error ekak awa.");}
        return d;});});
  }
  function backupName(){return "research-profile-backup-"+(uname()||"user")+".json";}
  window.rsProfDriveBackup=function(){
    var p=prof();
    var phoneList=[];try{phoneList=JSON.parse(localStorage.getItem("rs_phone_library_index")||"[]");}catch(e){}
    var payload={app:"RESearch",kind:"profile-backup",version:1,username:uname(),at:new Date().toISOString(),
      profile:{name:p.name||"",bio:p.bio||"",avatar:p.avatar||""},phoneLibrary:phoneList};
    return driveToken().then(function(tok){
      var q=encodeURIComponent("name='"+backupName()+"' and trashed=false");
      return driveApi(tok,"/drive/v3/files?q="+q+"&spaces=drive&fields=files(id,name)").then(function(found){
        var meta={name:backupName(),mimeType:"application/json"};
        var boundary="rsprof"+Date.now();
        var body="--"+boundary+"\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n"+JSON.stringify(meta)+
          "\r\n--"+boundary+"\r\nContent-Type: application/json\r\n\r\n"+JSON.stringify(payload)+"\r\n--"+boundary+"--";
        var id=found.files&&found.files[0]&&found.files[0].id;
        var url=id?"/upload/drive/v3/files/"+encodeURIComponent(id)+"?uploadType=multipart"
                  :"/upload/drive/v3/files?uploadType=multipart";
        return driveApi(tok,url,{method:id?"PATCH":"POST",
          headers:{"Content-Type":"multipart/related; boundary="+boundary},body:body});
      });
    }).then(function(){toast2("Gmail Drive ekata profile backup una ✓");return true;})
      .catch(function(e){toast2(e&&e.message?e.message:"Gmail backup eka wada kale na.");return false;});
  };
  window.rsProfDriveRestore=function(){
    return driveToken().then(function(tok){
      var q=encodeURIComponent("name='"+backupName()+"' and trashed=false");
      return driveApi(tok,"/drive/v3/files?q="+q+"&spaces=drive&fields=files(id,name,modifiedTime)").then(function(found){
        var id=found.files&&found.files[0]&&found.files[0].id;
        if(!id)throw new Error("Gmail Drive eke backup ekak na. Mulima backup karanna.");
        return fetch("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(id)+"?alt=media",
          {headers:{Authorization:"Bearer "+tok}}).then(function(r){
            if(!r.ok)throw new Error("Backup eka ganna ba una.");return r.json();});
      });
    }).then(function(d){
      if(!d||d.kind!=="profile-backup"||!d.profile)throw new Error("Backup file eka hari na.");
      var p=prof();
      if(d.profile.avatar)p.avatar=d.profile.avatar;
      if(d.profile.name)p.name=d.profile.name;
      if(d.profile.bio)p.bio=d.profile.bio;
      setProf(p);rsProfPhoneSave(p);
      return rsProfSync(false).then(function(){toast2("Gmail backup eken profile eka restore una ✓");return true;});
    }).catch(function(e){toast2(e&&e.message?e.message:"Gmail restore eka wada kale na.");return false;});
  };
  /* Edit-row buttons (remove pic / Gmail backup / restore) + other-user pic */
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-rsprof]");
    if(b){var a=b.dataset.rsprof;
      if(a==="remove"){rsProfSync(true).then(function(){try{openOwnProfile();}catch(err){}});}
      if(a==="backup")rsProfDriveBackup();
      if(a==="restore")rsProfDriveRestore().then(function(ok){if(ok)try{openOwnProfile();}catch(err){}});
    }
  },true);
})();


/* ===== RS_SHORTS_PHONE1 (Madusara 2026-12-21 18:58): Shorts upload karana
   videos/photos 20k (wissak) dakwa e user ge ma phone eke save wenawa (IndexedDB).
   Cloud copy eka (R2/Gmail Drive) anith ayata balanna thiyanawa; phone copy
   eka user ge witharai, offline play karanna puluwan. Phone space/quota madi
   nam boru save karanne na: metadata + cloud copy witharai, "space madi"
   kiyala pennanawa. Main screen/design wenas na; Shorts athule panel witharai. */
(function(){try{
var RS_PHONE_MAX=20,RS_PHONE_DB="rs_shorts_phone",RS_PHONE_ST="items";
function rsPhoneOwner(){try{var u=JSON.parse(localStorage.getItem("rs_user")||"null")||{};return String(u.username||u.id||u.uid||"guest").toLowerCase()||"guest";}catch(e){return "guest";}}
function rsPhoneEsc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function rsPhoneFmt(n){n=+n||0;if(n<1024)return n+" B";if(n<1048576)return (n/1024).toFixed(1)+" KB";if(n<1073741824)return (n/1048576).toFixed(1)+" MB";return (n/1073741824).toFixed(2)+" GB";}
function rsPhoneDedupe(owner,f){return owner+"|"+(f.name||"")+"|"+f.size+"|"+(f.lastModified||0)+"|"+f.type;}
function rsPhoneDb(){return new Promise(function(res,rej){
  if(!window.indexedDB)return rej(new Error("IndexedDB na"));
  var r=indexedDB.open(RS_PHONE_DB,1);
  r.onupgradeneeded=function(){var db=r.result;if(!db.objectStoreNames.contains(RS_PHONE_ST)){var s=db.createObjectStore(RS_PHONE_ST,{keyPath:"id"});s.createIndex("owner","owner",{unique:false});s.createIndex("dedupe","dedupe",{unique:false});}};
  r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error);};
});}
function rsPhoneReq(make){return rsPhoneDb().then(function(db){return new Promise(function(res,rej){
  var t=db.transaction(RS_PHONE_ST,make.mode||"readonly"),s=t.objectStore(RS_PHONE_ST),rq;
  try{rq=make.fn(s);}catch(e){rej(e);return;}
  if(rq){rq.onsuccess=function(){res(rq.result);};rq.onerror=function(){rej(rq.error);};}
  else t.oncomplete=function(){res(true);};
  t.onerror=function(){rej(t.error);};
});});}
function rsPhoneAll(owner){return rsPhoneReq({fn:function(s){return s.index("owner").getAll(owner);}}).then(function(a){return (a||[]).sort(function(x,y){return y.at-x.at;});});}
function rsPhoneCount(owner){return rsPhoneReq({fn:function(s){return s.index("owner").count(owner);}});}
function rsPhonePut(item){return rsPhoneReq({mode:"readwrite",fn:function(s){return s.put(item);}});}
function rsPhoneGet(id){return rsPhoneReq({fn:function(s){return s.get(id);}});}
function rsPhoneDel(id){return rsPhoneReq({mode:"readwrite",fn:function(s){return s.delete(id);}});}
function rsPhoneToast(msg){try{if(typeof toast==="function"){toast(msg);return;}}catch(e){}try{alert(msg);}catch(e){}}
async function rsPhoneEstimate(){try{if(navigator.storage&&navigator.storage.estimate){var e=await navigator.storage.estimate();return {usage:e.usage||0,quota:e.quota||0};}}catch(e){}return {usage:0,quota:0};}
/* Upload ekedi phone copy eka save karanawa. Return: item id (promise). */
window.rsPhoneSave=async function(f,caption){
  try{
    if(!f)return null;
    var owner=rsPhoneOwner(),dedupe=rsPhoneDedupe(owner,f);
    var existing=await rsPhoneReq({fn:function(s){return s.index("dedupe").getAll(dedupe);}});
    if(existing&&existing.length){
      var old=existing[0];
      if(caption&&!old.caption){old.caption=String(caption).slice(0,300);await rsPhonePut(old);}
      rsPhoneToast("📱 Me file eka phone eke kalin save wela thiyanawa.");
      return old.id;
    }
    var count=await rsPhoneCount(owner);
    if(count>=RS_PHONE_MAX){rsPhoneToast("📱 Phone library eka full ("+RS_PHONE_MAX.toLocaleString()+" / "+RS_PHONE_MAX.toLocaleString()+"). Cloud copy eka witharai save wenne.");return null;}
    try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist();}catch(e){}
    var est=await rsPhoneEstimate();
    var spaceMadi=!!(est.quota&&est.usage+f.size>est.quota*0.95);
    var item={id:"ph_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,9),
      owner:owner,dedupe:dedupe,name:String(f.name||"RESearch Short").slice(0,160),type:f.type,
      kind:String(f.type).indexOf("video/")===0?"video":"image",size:f.size,
      caption:String(caption||"").slice(0,300),at:Date.now(),
      blob:spaceMadi?null:f,localState:spaceMadi?"space-madi":"saved",
      cloudState:"upload wenawa",cloudId:"",cloudUrl:""};
    try{await rsPhonePut(item);}
    catch(e){
      /* Quota iwara nam metadata witharak thiyagannawa, boru save na */
      item.blob=null;item.localState="space-madi";await rsPhonePut(item);spaceMadi=true;
    }
    if(spaceMadi)rsPhoneToast("📱 Phone eke space madi — file eka phone eke save une na. Cloud copy eka thiyanawa.");
    else rsPhoneToast("📱 Phone eke save una ("+(count+1).toLocaleString()+" / "+RS_PHONE_MAX.toLocaleString()+")");
    return item.id;
  }catch(e){return null;}
};
window.rsPhoneCloud=async function(idP,info,ok){
  try{
    var id=await idP;if(!id)return;
    var item=await rsPhoneGet(id);if(!item)return;
    item.cloudState=ok===false?"cloud upload une na":"cloud eke thiyanawa";
    if(info){item.cloudId=String(info.id||info.key||info.fileId||item.cloudId||"");item.cloudUrl=String(info.src||info.url||item.cloudUrl||"");}
    await rsPhonePut(item);
  }catch(e){}
};
/* ---- Library panel: "Mage phone eke save una" ---- */
var rsPhoneUrls=[];
function rsPhoneClose(){var o=document.getElementById("rsPhoneLib");if(o)o.remove();rsPhoneUrls.forEach(function(u){try{URL.revokeObjectURL(u);}catch(e){}});rsPhoneUrls=[];}
async function rsPhoneOpen(){
  rsPhoneClose();
  var owner=rsPhoneOwner();
  var ov=document.createElement("div");ov.id="rsPhoneLib";
  ov.style.cssText="position:fixed;inset:0;z-index:99999;background:#000;color:#fff;overflow:auto;padding:16px;font-family:inherit";
  ov.innerHTML="<div style='display:flex;align-items:center;gap:12px'><button type='button' id='rsPhoneBack' style='background:none;border:0;color:#fff;font-size:24px;cursor:pointer'>‹</button><h3 style='margin:0;font-size:18px'>📱 Mage phone eke save una</h3></div><p id='rsPhoneMeta' style='color:#aaa;font-size:13px;line-height:1.6'>Balamin…</p><div id='rsPhoneGrid'></div>";
  document.body.appendChild(ov);
  ov.querySelector("#rsPhoneBack").onclick=rsPhoneClose;
  var items=[],est=await rsPhoneEstimate();
  try{items=await rsPhoneAll(owner);}catch(e){}
  var total=items.reduce(function(a,x){return a+(x.blob?x.size:0);},0);
  var meta=ov.querySelector("#rsPhoneMeta");
  meta.innerHTML="<b style='color:#fff'>"+items.length.toLocaleString()+" / "+RS_PHONE_MAX.toLocaleString()+"</b> items · phone eke "+rsPhoneFmt(total)
    +(est.quota?" · browser storage "+rsPhoneFmt(est.usage)+" / "+rsPhoneFmt(est.quota):"")
    +"<br>Me copy eka oyage phone eke witharai — internet nathuwath play karanna puluwan. Anith aya balanne cloud copy eka (RESearch storage / oyage Gmail Drive)."
    +"<br>iPhone eke: app eka godak kal use kale nathnam Safari eken me data makanna puluwan. Cloud copy eka nathi wenne na.";
  var grid=ov.querySelector("#rsPhoneGrid");
  if(!items.length){grid.innerHTML="<p style='color:#aaa;text-align:center;padding:50px 10px'>Thama mukuth na.<br>Shorts upload kalama copy ekak me phone eketh save wenawa.</p>";return;}
  var show=items.slice(0,20);
  grid.innerHTML=show.map(function(x){
    var state=x.localState==="space-madi"?"⚠️ phone eke space madi (cloud copy witharai)":"📱 phone eke thiyanawa";
    return "<div data-ph='"+rsPhoneEsc(x.id)+"' style='border:1px solid #333;border-radius:14px;padding:12px;margin:10px 0'>"
      +"<div class='rs-ph-thumb' style='background:#111;border-radius:10px;min-height:120px;display:flex;align-items:center;justify-content:center;font-size:40px'>"+(x.kind==="video"?"🎬":"🖼️")+"</div>"
      +"<div style='font-size:14px;margin-top:8px;word-break:break-word'>"+rsPhoneEsc(x.caption||x.name)+"</div>"
      +"<div style='color:#aaa;font-size:12px;margin-top:4px'>"+new Date(x.at).toLocaleString()+" · "+rsPhoneFmt(x.size)+"<br>"+state+" · ☁️ "+rsPhoneEsc(x.cloudState||"")+"</div>"
      +"<div style='display:flex;gap:8px;flex-wrap:wrap;margin-top:10px'>"
      +(x.blob?"<button type='button' data-ph-act='play' style='background:#fe2c55;color:#fff;border:0;border-radius:999px;padding:10px 18px;font-weight:700;cursor:pointer'>▶ Play / balanna</button>":"")
      +(x.blob?"<button type='button' data-ph-act='share' style='background:#222;color:#fff;border:1px solid #444;border-radius:999px;padding:10px 16px;cursor:pointer'>Share</button>":"")
      +(x.blob?"<button type='button' data-ph-act='reup' style='background:#222;color:#fff;border:1px solid #444;border-radius:999px;padding:10px 16px;cursor:pointer'>Aye upload</button>":"")
      +"<button type='button' data-ph-act='del' style='background:#222;color:#ff8fa3;border:1px solid #444;border-radius:999px;padding:10px 16px;cursor:pointer'>Phone copy eka makanna</button>"
      +"</div><div class='rs-ph-view'></div></div>";
  }).join("")+(items.length>show.length?"<p style='color:#aaa;text-align:center'>Thawa "+(items.length-show.length).toLocaleString()+"k thiyanawa (palaweni 20 pennanne).</p>":"");
  show.forEach(function(x){
    if(!x.blob||x.kind!=="image")return;
    var card=grid.querySelector("[data-ph='"+x.id+"'] .rs-ph-thumb");if(!card)return;
    var u=URL.createObjectURL(x.blob);rsPhoneUrls.push(u);
    card.innerHTML="<img src='"+u+"' alt='' style='max-width:100%;max-height:220px;border-radius:10px'>";
  });
  grid.onclick=async function(ev){
    var b=ev.target.closest("[data-ph-act]");if(!b)return;
    var card=b.closest("[data-ph]"),id=card&&card.getAttribute("data-ph");
    var item=show.filter(function(x){return x.id===id;})[0];if(!item)return;
    var act=b.getAttribute("data-ph-act");
    if(act==="del"){
      if(!confirm("Phone copy eka makannada? Cloud copy eka nathi wenne na."))return;
      await rsPhoneDel(id);rsPhoneOpen();return;
    }
    if(!item.blob)return;
    if(act==="play"){
      var u=URL.createObjectURL(item.blob);rsPhoneUrls.push(u);
      card.querySelector(".rs-ph-view").innerHTML=item.kind==="video"
        ?"<video src='"+u+"' controls playsinline autoplay style='width:100%;margin-top:10px;border-radius:10px;background:#000'></video>"
        :"<img src='"+u+"' alt='' style='width:100%;margin-top:10px;border-radius:10px'>";
      return;
    }
    if(act==="share"){
      try{
        var file=new File([item.blob],item.name,{type:item.type});
        if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:item.caption||item.name});return;}
      }catch(e){}
      rsPhoneToast("Me phone eke share karanna ba. Play karala balanna puluwan.");
      return;
    }
    if(act==="reup"){
      if(typeof svUploadFile==="function"){rsPhoneClose();svUploadFile(new File([item.blob],item.name,{type:item.type}));}
      else rsPhoneToast("Aye upload karanna ba dan.");
    }
  };
}
window.rsPhoneOpen=rsPhoneOpen;
/* Upload panel + Profile ekata library button eka (functional witharai) */
function rsPhoneInject(){
  var choose=document.querySelector('[data-full="upload-choose"]');
  if(choose&&!document.querySelector("[data-rs-phone-lib]")){
    var b=document.createElement("button");b.type="button";b.className="tt-greybtn";
    b.setAttribute("data-rs-phone-lib","1");b.textContent="📱 Mage phone eke save una (20 dakwa)";
    choose.parentNode.appendChild(b);
    var note=document.createElement("p");
    note.style.cssText="color:#aaa;font-size:12px;line-height:1.5;margin:8px 2px";
    note.textContent="Upload karana video/photo eke copy ekak oyage phone eketh save wenawa (20 dakwa, phone space thiyana tharam). Anith aya balanne cloud copy eka.";
    choose.parentNode.appendChild(note);
  }
  var head=document.querySelector(".tt-profile-head");
  if(head&&!head.querySelector("[data-rs-phone-lib]")){
    var pb=document.createElement("button");pb.type="button";pb.className="tt-greybtn";
    pb.setAttribute("data-rs-phone-lib","1");pb.textContent="📱 Mage phone eke save una";
    head.appendChild(pb);
  }
}
document.addEventListener("click",function(ev){
  var b=ev.target.closest&&ev.target.closest("[data-rs-phone-lib]");
  if(b){ev.preventDefault();rsPhoneOpen();}
},true);
try{new MutationObserver(rsPhoneInject).observe(document.body,{childList:true,subtree:true});rsPhoneInject();}catch(e){}
window.rsPhoneTest={MAX:RS_PHONE_MAX,fmt:rsPhoneFmt,dedupe:rsPhoneDedupe,owner:rsPhoneOwner,all:rsPhoneAll,count:rsPhoneCount,setMax:function(n){RS_PHONE_MAX=n;}};
}catch(e){}})();
