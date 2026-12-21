/* ===== RESearch settings: fill in the values below, then save and redeploy.
   Only the first column of values is secret-free: all of these are PUBLIC values.
   Never put API secrets (Brave, Google API key, Gemini, Safe Browsing) here: use Cloudflare Secrets. ===== */
window.RS_CONFIG = {
  workerUrl:       "https://research.amindamadusara93.workers.dev", // https://xxxx.workers.dev
  wishlistCsvUrl: "",   // Google Sheet → File → Share → Publish to web → CSV link (leave empty to show setup help)
  googleClientId:  "930980341937-5ec79oagqaq7a4anf1b7ujgotvu6h6aa.apps.googleusercontent.com",    // Gmail login (Web application)
  supabaseUrl:     "https://YOUR-PROJECT-REF.supabase.co",         // optional: sync
  supabaseAnonKey: "YOUR-ANON-PUBLIC-KEY",                         // optional: sync (anon key only)
  supportEmail:    "support@research.lk",                          // feedback / report links
  // Affiliate: paste your program's search URL with {q} where the product word goes (empty = plain Daraz search)
  affiliate:       { darazBase: "" },
  // Ads: ONLY Cricket + BANK tabs have ad slots. Empty IDs = placeholder boxes, no Google script loads.
  // Web/PWA ads = AdSense. AdMob works only inside a native Android/iOS app (no web SDK):
  // its IDs are kept here ready for that app; the website never loads them.
  adsenseClient:   "", // legacy spot, ads.adsenseClient below wins
  ads: {
    adsenseClient: "", // AdSense publisher id: ca-pub-XXXXXXXXXXXXXXXX
    adsenseSlots: {    // AdSense > Ads > By ad unit > Display ads: numeric slot id per box
      cricketTop: "", cricketBottom: "", bankTop: "", bankBottom: ""
    },
    admob: {           // AdMob app ids ca-app-pub-XXXXXXXXXXXXXXXX~NNNN, banner units ca-app-pub-XXXXXXXXXXXXXXXX/NNNN
      androidAppId: "", iosAppId: "", cricketBanner: "", bankBanner: "", androidRewarded: "", iosRewarded: "" // Watch & Earn rewarded units (native app only)
    },
    // AD PLAN (Madusara 2026-12-21): wadi purama ads Watch & Earn ekata.
    plan: {
      watchEarnPerDay: 10,       // Watch & Earn: dawasata ads 10k per user
      watchEarnRewardLkr: 100,   // ad ekakata Rs.100, max Rs.1,000/day
      slotPerDay: 2,             // Cricket/BANK slot ekakata keti ads 2k/day
      slotFormat: "short-display" // keti display ads witharai anith than wala
    }
    // GOOGLE ADS SEPARATION: web AdSense ads kawadawath Rs. reward ekata
    // bandinna ba (Google policy). Watch & Earn credit eka labenne RESearch
    // Android app eke AdMob rewarded ad eka iwara kalama witharai.
  },
  // Posts (monthly subscription). postsApi = your Worker route for posts (empty = posts not connected yet)
  postsApi:        "https://research.amindamadusara93.workers.dev",
  subscriptionLKR: 800,
  // Manual payment until a payment gateway is connected. Fill these in with your own details.
  payment: {
    bankName:   "",              // e.g. "Bank of Ceylon"
    accountName:"",              // account holder name
    accountNo:  "",              // account number
    ezcash:     "",              // optional mobile wallet number
    note:       "Reference: put your Gmail address in the transfer note"
  },
  maxUploadMB:     50,
  // Moderation (strict). Enforced on the server once postsApi is connected; the app also checks text before sending.
  moderation: {
    hideAfterReports: 2,        // a post is hidden for everyone after this many reports
    reviewFirstPosts: 3,        // a new account's first posts wait for admin approval
    blockedWords: ["rape", "murder", "ahmadinejad", "mamdani", "ghazni"]   // suggestions AND posts containing these are hidden/blocked (lowercase)
  }
};


/* Owner-only diagnostics: add ?debug=1 to the page address to see setup details and console logs. */
window.RS_DEBUG = /[?&]debug=1/.test(location.search);
window.rsLog = function(){ if (window.RS_DEBUG) console.warn.apply(console, arguments); };
