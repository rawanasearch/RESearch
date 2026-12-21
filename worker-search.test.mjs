import assert from "node:assert";
import { parseBingHtml, parseBingImages, decodeBingUrl, rankResults, slugTitle, cleanSitelinks } from "./searchEntireWeb.js";
// reader helpers are exported from worker.js but importing it pulls kb.js only; safe in node
const { readerUrlAllowed, extractReadable } = await import("./worker.js");
let n=0; const t=(name,fn)=>{fn();n++;console.log("ok",name)};

const enc="a1"+Buffer.from("https://www.srilankacricket.lk/news").toString("base64url");
t("bing redirect decode",()=>assert.equal(decodeBingUrl(`https://www.bing.com/ck/a?!&&p=x&u=${enc}&ntb=1`),"https://www.srilankacricket.lk/news"));
const html=`<li class="b_algo"><h2><a href="https://www.bing.com/ck/a?u=${enc}">Sri Lanka <strong>Cricket</strong></a></h2><div class="b_caption"><p>Latest &amp; news</p></div></li>
<li class="b_algo"><h2><a href="https://example.com/a">Example</a></h2><p class="b_lineclamp2">Snippet here</p></li>`;
t("parse bing html",()=>{const r=parseBingHtml(html);assert.equal(r.length,2);assert.equal(r[0].title,"Sri Lanka Cricket");assert.equal(r[0].snippet,"Latest & news");assert.equal(r[1].url,"https://example.com/a")});
t("parse bing images",()=>{const r=parseBingImages(`{&quot;purl&quot;:&quot;https://site.example/page&quot;,&quot;murl&quot;:&quot;https://img.example/x.jpg&quot;,&quot;turl&quot;:&quot;https://tse.example/t.jpg&quot;,&quot;md5&quot;:&quot;abc&quot;,&quot;t&quot;:&quot;Sigiriya &amp; Rock&quot;}`);assert.equal(r.length,1);assert.equal(r[0].thumb,"https://tse.example/t.jpg")});
t("ranking lk+title boost",()=>{const r=rankResults([{title:"Random",url:"https://example.com/",snippet:""},{title:"Sri Lanka cricket news",url:"https://news.lk/cricket",snippet:"sri lanka cricket"}], "sri lanka cricket");assert.equal(r[0].url,"https://news.lk/cricket")});
t("ssrf blocks",()=>{for(const u of ["http://127.0.0.1/admin","http://10.0.0.5/","http://192.168.1.1/","http://169.254.169.254/latest/meta-data/","http://localhost:8080/","file:///etc/passwd","https://metadata.google.internal/","http://[::1]/","https://user:pass@example.com/","https://example.com:8443/"])assert.equal(readerUrlAllowed(u),null,u)});
t("ssrf allows public",()=>{assert.ok(readerUrlAllowed("https://www.bbc.com/news"));assert.ok(readerUrlAllowed("https://adaderana.lk/news.php"))});
t("extract readable",()=>{const d=extractReadable(`<html><head><title>Test &amp; Title</title><meta property="og:image" content="/img.jpg"></head><body><nav>menu junk</nav><article><h1>Head</h1><p>${"Long paragraph text here. ".repeat(4)}</p><script>alert(1)</script><p><a href="/next">Next story link</a></p></article></body></html>`,"https://example.com/a/b");
 assert.equal(d.title,"Test & Title");assert.equal(d.image,"https://example.com/img.jpg");
 assert.ok(d.blocks.some(b=>b.t==="p"&&b.text.includes("Long paragraph")));assert.ok(!JSON.stringify(d).includes("alert"));
 assert.equal(d.links[0].url,"https://example.com/next")});
console.log(n+" passed");
// Google search operators: site:/filetype:/intitle:/-word/"phrase" are filters
const { parseOperators, applyOperators, relevanceTerms: relTermsOps, queryVariants: qvOps } = await import("./searchEntireWeb.js");
t("operators parse+filter",()=>{
  const items=[
    {title:"Passport Sri Lanka",url:"https://www.immigration.gov.lk/passport",snippet:"apply"},
    {title:"Passport USA",url:"https://travel.state.gov/passports",snippet:"apply"},
    {title:"Sri Lanka Cricket Wikipedia",url:"https://en.wikipedia.org/wiki/Sri_Lanka_cricket",snippet:"team"},
    {title:"Sri Lanka Cricket official",url:"https://srilankacricket.lk/",snippet:"team"},
    {title:"Physics past paper",url:"https://notes.lk/a.pdf",snippet:"a level"},
    {title:"Physics notes",url:"https://notes.lk/a",snippet:"a level"}];
  assert.deepEqual(applyOperators(items,"site:gov.lk passport").map(x=>x.url),["https://www.immigration.gov.lk/passport"]);
  assert.ok(!applyOperators(items,"sri lanka cricket -wikipedia").some(x=>x.url.includes("wikipedia")));
  assert.deepEqual(applyOperators(items,"filetype:pdf physics").map(x=>x.url),["https://notes.lk/a.pdf"]);
  assert.ok(applyOperators(items,"intitle:cricket sri lanka").every(x=>/cricket/i.test(x.title)));
  assert.equal(parseOperators("sri lanka cricket").has,false);
  assert.deepEqual(relTermsOps("sri lanka cricket -wikipedia"),["cricket"]);
  assert.ok(qvOps("site:gov.lk passport").some(x=>x.includes("site:gov.lk")));
});
console.log("operators "+n+" passed");
const { coreTopic, curatedFoodResults } = await import("./searchEntireWeb.js");
t("core topic + curated food",()=>{
  assert.equal(coreTopic("how to make kiribath"),"kiribath");
  assert.equal(coreTopic("pol sambol recipe"),"pol sambol");
  const f=curatedFoodResults("how to make kiribath");
  assert.equal(f.length,2); assert.ok(f[0].url.includes("hungrylankan.com/?s=kiribath"));
  assert.equal(curatedFoodResults("best phone sri lanka").length,0);
  assert.equal(curatedFoodResults("how to make money").length,0);
});

// v172: relevance gate, domain queries, query variants
const { isRelevant, domainOfQuery, queryVariants } = await import("./searchEntireWeb.js");
t("domain query detected",()=>{assert.equal(domainOfQuery("rwphysics.com"),"rwphysics.com");assert.equal(domainOfQuery("sri lanka cricket"),null);assert.equal(domainOfQuery("127.0.0.1"),null)});
t("crossref junk dropped for domain query",()=>assert.equal(isRelevant({title:"Las Vegas Sands case",url:"https://doi.org/10.1/x",snippet:"casino law",source:"Crossref"},"rwphysics.com"),false));
t("exact domain relevant",()=>assert.ok(isRelevant({title:"RW PHYSICS",url:"https://rwphysics.com/courses/",snippet:"classes"},"rwphysics.com")));
t("snippet-only match dropped",()=>assert.equal(isRelevant({title:"Microsoft",url:"https://microsoft.com/",snippet:"phone under 50000 sri lanka"},"best phone under 50000 sri lanka"),false));
t("variants expand",()=>{const v=queryVariants("sri lanka cricket",1);assert.ok(v.length>=5);assert.ok(queryVariants("rwphysics.com",1).some(x=>x.includes("site:rwphysics.com")))});
t("official site ranks first",()=>{const r=rankResults([{title:"RW PHYSICS courses",url:"https://rwphysics.com/courses/",snippet:""},{title:"RW PHYSICS",url:"https://rwphysics.com/",snippet:"",source:"official-site"}],"rwphysics.com");assert.equal(r[0].url,"https://rwphysics.com/")});
console.log("v172 "+n+" passed");

// v173: domain query = many strictly-related results only
const { extractSiteLinks, parseSitemapLocs, parseYouTubeFeed, brandSpaced } = await import("./searchEntireWeb.js");
t("spaced brand relevant, generic physics dropped",()=>{
  assert.ok(isRelevant({title:"Roshan Wickramaarachchi (RW PHYSICS) - YouTube",url:"https://www.youtube.com/@roshandeshapriya1215",snippet:""},"rwphysics.com"));
  assert.equal(isRelevant({title:"Physics - Wikipedia",url:"https://en.wikipedia.org/wiki/Physics",snippet:"rw physics classes"},"rwphysics.com"),false);
  assert.equal(isRelevant({title:"RW - Wikipedia",url:"https://en.wikipedia.org/wiki/RW",snippet:""},"rwphysics.com"),false);
  assert.ok(isRelevant({title:"කාර්ය හා ශක්තිය|Roshan wickramaarachchi",url:"https://www.youtube.com/watch?v=x",snippet:""},"rwphysics.com",["roshan","wickramaarachchi"]));
  assert.equal(brandSpaced("rwphysics.com"),"rw physics");
});
t("site links: pages+social, junk dropped",()=>{
  const {pages,social}=extractSiteLinks(`<a href="/classes-list/">Classes</a><a href="/cart-2/">Cart</a><a href="https://www.youtube.com/@rw">YT</a><a href="https://web.facebook.com/rw">FB</a><a href="https://example.com/x">Other</a>`,"rwphysics.com");
  assert.equal(pages.length,1);assert.equal(pages[0].url,"https://rwphysics.com/classes-list/");
  assert.equal(social.length,2);
});
t("sitemap + youtube feed parse",()=>{
  assert.deepEqual(parseSitemapLocs(`<loc>https://rwphysics.com/courses/a/</loc><loc>https://rwphysics.com/about-us/</loc>`).length,2);
  const v=parseYouTubeFeed(`<entry><yt:videoId>abc123</yt:videoId><title>Work &amp; Energy</title><published>2026-12-18T00:00:00Z</published></entry>`,"RW PHYSICS");
  assert.equal(v.length,1);assert.equal(v[0].thumb,"https://i.ytimg.com/vi/abc123/hqdefault.jpg");
});
console.log("v173 "+n+" passed");
t("microsoft junk dropped for domain query",()=>{
  for(const junk of [
    {title:"Microsoft - Official Home Page",url:"https://www.microsoft.com/en-us/",snippet:"rwphysics.com site search",source:"bing"},
    {title:"Download Microsoft Authenticator | Microsoft Support",url:"https://support.microsoft.com/en-us/authenticator/download-microsoft-authenticator",snippet:"",source:"bing"},
    {title:"HIBACHI HOFFMAN ESTATES",url:"https://www.kyotosteakandsushi.com/copy-of-hibachi",snippet:"",source:"bing"},
  ]) assert.equal(isRelevant(junk,"rwphysics.com",["roshan","wickramaarachchi"]),false,junk.title);
});
console.log("v173 microsoft fixture "+n+" passed");

// v174: teacher/person/site-name queries (echem lk amila dasanayake)
const { entityOfQuery, relevantOnly } = await import("./searchEntireWeb.js");
t("teacher entity detected",()=>{
  assert.equal(entityOfQuery("echem lk amila dasanayake").dom,"echem.lk");
  assert.deepEqual(entityOfQuery("echem lk amila dasanayake").person,["amila","dasanayake"]);
  assert.equal(entityOfQuery("amila dasanayake chemistry").dom,"echem.lk");
  assert.equal(entityOfQuery("somebrand lk kasun perera").dom,"somebrand.lk");
  assert.equal(entityOfQuery("sri lanka cricket").dom,"srilankacricket.lk"); // knowledge-panel entity
  assert.ok(queryVariants("echem lk amila dasanayake",1).some(x=>x.includes("site:echem.lk")));
  // Knowledge-panel name variants: spaced/squashed brand, surname, name+subject
  assert.equal(entityOfQuery("RW Physics").dom,"rwphysics.com");
  assert.equal(entityOfQuery("rw physics classes").dom,"rwphysics.com");
  assert.equal(entityOfQuery("e chem").dom,"echem.lk");
  assert.equal(entityOfQuery("wickramaarachchi").dom,"rwphysics.com");
  assert.equal(entityOfQuery("dasanayake chemistry").dom,"echem.lk");
  assert.equal(entityOfQuery("roshan physics").dom,"rwphysics.com");
  assert.equal(entityOfQuery("physics classes"),null);
  assert.equal(entityOfQuery("chemistry past papers"),null);
});
t("teacher relevance strict, movie junk dropped",()=>{
  const q="echem lk amila dasanayake";
  assert.ok(isRelevant({title:"Echem.lk | Amila Dasanayake - Chemistry",url:"https://echem.lk/",snippet:""},q));
  assert.ok(isRelevant({title:"Amila Dasanayake - YouTube",url:"https://www.youtube.com/@AmilaDasanayake",snippet:""},q));
  assert.ok(isRelevant({title:"Amila Chemistry",url:"https://www.facebook.com/AmilaChemistry",snippet:""},q));
  assert.equal(isRelevant({title:"Sarungal (2018) - Part 03 | Sinhala Movie",url:"https://www.dailymotion.com/video/x",snippet:""},q),false);
  assert.equal(isRelevant({title:"Chemistry - Wikipedia",url:"https://en.wikipedia.org/wiki/Chemistry",snippet:"amila"},q),false);
  const vids=relevantOnly([
    {title:"Sarungal (2018) - Part 03 | Sinhala Movie",url:"https://www.dailymotion.com/video/x"},
    {title:"2027 A/L Chemistry | Amila Dasanayake",url:"https://www.youtube.com/watch?v=y"},
  ],q);
  assert.equal(vids.length,1);
});
console.log("v174 teacher "+n+" passed");

// v174: Google-style entity SERP blocks (images row from official site)
const { extractSiteImages } = await import("./searchEntireWeb.js");
t("site images: og first, logo/icon dropped",()=>{
  const imgs=extractSiteImages(`<meta property="og:image" content="/img/amila.jpg"><img src="/img/logo.png" alt="logo"><img src="/uploads/class-photo.jpg" alt="Amila Dasanayake class" width="800"><img src="/img/icon-32.png" width="32">`,"echem.lk","Echem.lk");
  assert.equal(imgs.length,2);
  assert.equal(imgs[0].thumb,"https://echem.lk/img/amila.jpg");
  assert.equal(imgs[1].title,"Amila Dasanayake class");
});
console.log("v174 entity "+n+" passed");

// v175: web response must pass entity blocks through (frontend renders
// site/channel/videos/images/social from it); D1 binding stays in config
import { readFileSync } from "node:fs";
t("entity passthrough in web response + D1 config",()=>{
  const worker=readFileSync(new URL("./worker.js",import.meta.url),"utf8");
  assert.ok(worker.includes("entity: web.entity || null"),"web response drops entity");
  const wrangler=readFileSync(new URL("./wrangler.jsonc",import.meta.url),"utf8");
  assert.ok(/"d1_databases":\s*\[\s*\{\s*"binding":\s*"DB",\s*"database_name":\s*"research-index",\s*"database_id":\s*"[0-9a-f-]{36}"/.test(wrangler),"D1 binding missing from wrangler.jsonc");
});
console.log("v175 entity-passthrough "+n+" passed");

// v176: YouTube videos keyless (Videos tab was empty: no YOUTUBE_API_KEY,
// Bing /videos/search unparseable from Worker)
const { fetchYouTubeVideos, youtubeIdOf } = await import("./searchEntireWeb.js");
t("youtube id parse",()=>{assert.equal(youtubeIdOf("https://www.youtube.com/watch?v=8e7Uyj97tNI"),"8e7Uyj97tNI");assert.equal(youtubeIdOf("https://youtu.be/7XrbdDzD7V8"),"7XrbdDzD7V8");assert.equal(youtubeIdOf("https://www.youtube.com/@AmilaDasanayake"),"")});
{
  const realFetch=globalThis.fetch;
  globalThis.fetch=async(url)=>{
    const u=String(url);
    const body=u.includes("/videos/search")?"<html>no parseable videos</html>"
      :`<li class="b_algo"><h2><a href="https://www.youtube.com/watch?v=abc123XYZ_-">Sri Lanka Cricket Highlights - YouTube</a></h2><div class="b_caption"><p>Sri Lanka Cricket channel</p></div></li><li class="b_algo"><h2><a href="https://www.youtube.com/watch?v=junkjunk123">Sarungal Movie</a></h2><div class="b_caption"><p>film</p></div></li>`;
    return {ok:true,status:200,url:u,text:async()=>body};
  };
  try{
    const vids=await fetchYouTubeVideos("sri lanka cricket");
    assert.equal(vids.length,1,JSON.stringify(vids));
    assert.equal(vids[0].thumb,"https://i.ytimg.com/vi/abc123XYZ_-/hqdefault.jpg");
    assert.equal(vids[0].title,"Sri Lanka Cricket Highlights");
    n++;console.log("ok youtube videos via bing web, junk dropped");
  }finally{globalThis.fetch=realFetch}
}
t("worker video endpoint uses keyless youtube",()=>{
  const worker=readFileSync(new URL("./worker.js",import.meta.url),"utf8");
  assert.ok(worker.includes("fetchYouTubeVideos(query)"));
  assert.ok(worker.includes('type === "videos"'));
});
console.log("v176 youtube "+n+" passed");

// v156: search completeness (news/videos/images/related, strict relevance)
const { parseNewsRss, parseYouTubeSearch, parseOgImage, relatedFor, queryIntent, parseDurationSec, relativeAgeToIso, extractPageImages } = await import("./searchEntireWeb.js");
t("intent + related",()=>{
  assert.equal(queryIntent("sri lanka news today"),"news");
  assert.equal(queryIntent("best phone under 50000 sri lanka"),"shopping");
  assert.equal(queryIntent("physics past papers"),"exam");
  assert.ok(relatedFor("sri lanka cricket").some(x=>x.includes("live score")));
  // Google-style related searches also for teacher/site entity queries
  assert.ok(relatedFor("amila dasanayake").some(x=>x.includes("chemistry classes")));
  assert.ok(relatedFor("rwphysics.com").some(x=>x.includes("rw physics classes")));
  assert.ok(relatedFor("rwphysics.com").every(x=>/rw|roshan|physics/.test(x)));
  assert.ok(queryVariants("best phone under 50000 sri lanka",1).some(x=>x.includes("daraz")));
  assert.ok(!queryVariants("best phone under 50000 sri lanka",1).some(x=>x.includes("news")));
});
t("junk dropped: travel/thesaurus/wiki/own-index",()=>{
  const q="best phone under 50000 sri lanka";
  assert.equal(isRelevant({title:"16 best things to do in Colombo, Sri Lanka",url:"https://www.lonelyplanet.com/articles/best",snippet:"phone 50000",source:"research-index"},q),false);
  assert.equal(isRelevant({title:"BEST Synonyms",url:"https://www.thesaurus.com/browse/best",snippet:"phone"},q),false);
  assert.ok(isRelevant({title:"Samsung Galaxy phone Rs 49,990",url:"https://www.daraz.lk/products/x",snippet:"phone price sri lanka"},q));
  assert.equal(isRelevant({title:"Physics - Wikipedia",url:"https://en.wikipedia.org/wiki/Physics",snippet:"past papers"}, "physics past papers"),false);
  assert.ok(isRelevant({title:"Physics past papers with answers",url:"https://example.lk/physics-past-papers",snippet:"a/l"}, "physics past papers"));
});
t("news rss parse (bing apiclick + image)",()=>{
  const r=parseNewsRss(`<item><title>Sri Lanka win &amp; celebrate</title><link>http://www.bing.com/news/apiclick.aspx?url=https%3a%2f%2fexample.lk%2fstory</link><description>Match report</description><pubDate>Sun, 20 Dec 2026 05:54:29 GMT</pubDate><News:Source>Ada Derana</News:Source><News:Image>http://img.example/x.jpg?a=1&amp;b=2</News:Image></item>`);
  assert.equal(r.length,1);assert.equal(r[0].url,"https://example.lk/story");assert.equal(r[0].source,"Ada Derana");assert.ok(r[0].thumb.includes("a=1&b=2"));
});
t("youtube search scrape parse",()=>{
  const html=`{"videoRenderer":{"videoId":"abc123XYZ_-","title":{"runs":[{"text":"Sri Lanka Cricket Highlights"}]},"ownerText":{"runs":[{"text":"Sri Lanka Cricket"}]},"publishedTimeText":{"simpleText":"2 days ago"}}}`;
  const v=parseYouTubeSearch(html);assert.equal(v.length,1);assert.equal(v[0].channel,"Sri Lanka Cricket");assert.ok(v[0].thumb.includes("abc123XYZ_-"));
  assert.equal(parseDurationSec("12:34"),754);assert.equal(parseDurationSec("1:02:03"),3723);assert.equal(parseDurationSec(""),0);
  assert.ok(Math.abs(Date.parse(relativeAgeToIso("3 days ago",1700000000000))-(1700000000000-3*864e5))<1000);
  const vd=parseYouTubeSearch(`"videoRenderer":{"videoId":"abc123XYZ_-","title":{"runs":[{"text":"Sri Lanka cricket highlights"}]},"ownerText":{"runs":[{"text":"Sri Lanka Cricket"}]},"publishedTimeText":{"simpleText":"2d ago"},"lengthText":{"accessibility":{"accessibilityData":{"label":"12 minutes, 34 seconds"}},"simpleText":"12:34"}}`);
  assert.equal(vd[0].duration,"12:34");assert.equal(vd[0].durationSec,754);assert.ok(vd[0].date);
  const pi=extractPageImages(`<img src="/img/logo.png" width="800"><img src="/photos/team.jpg" alt="Sri Lanka team" width="800" height="450"><img src="/photos/small.jpg" width="80">`,"https://example.lk/news","News");
  assert.equal(pi.length,1);assert.ok(pi[0].thumb.endsWith("/photos/team.jpg"));assert.equal(pi[0].title,"Sri Lanka team");
});
t("og:image parse",()=>{
  assert.equal(parseOgImage(`<meta property="og:image" content="/img/a.jpg">`,"https://example.lk/page"),"https://example.lk/img/a.jpg");
});
console.log("v156 "+n+" passed");

// ranking: official authority + host diversity (Google-style)
const { diversifyHosts, curatedIntentResults, lkLocalResults } = await import("./searchEntireWeb.js");
t("cricket official site curated + ranks first",()=>{
  const cur=curatedIntentResults("sri lanka cricket");
  assert.equal(cur[0].url,"https://srilankacricket.lk/");
  const r=rankResults([{title:"Sri Lanka Cricket - YouTube",url:"https://www.youtube.com/srilankacricket",snippet:"",source:"youtube"},...cur],"sri lanka cricket");
  assert.equal(r[0].url,"https://srilankacricket.lk/");
});
t("host diversity caps wikipedia in top 10",()=>{
  const items=[{title:"SLC",url:"https://srilankacricket.lk/"},
    ...Array.from({length:8},(_,i)=>({title:"Wiki "+i,url:"https://en.wikipedia.org/wiki/X"+i})),
    {title:"News",url:"https://adaderana.lk/cricket"},{title:"ESPN",url:"https://espncricinfo.com/x"},...Array.from({length:6},(_,i)=>({title:"Site "+i,url:"https://site"+i+".lk/cricket"}))];
  const r=diversifyHosts(items,"sri lanka cricket");
  assert.ok(r.slice(0,10).filter(x=>x.url.includes("wikipedia")).length<=2);
  assert.equal(r.length,items.length);
  assert.ok(r.slice(0,10).some(x=>x.url.includes("adaderana")));
});
t("entity query keeps official pages together",()=>{
  const items=Array.from({length:6},(_,i)=>({title:"RW "+i,url:"https://rwphysics.com/p"+i}));
  assert.equal(diversifyHosts(items,"rwphysics.com").length,6);
});
console.log("diversity "+n+" passed");

// AI Overview grounding (Google-style: ranked sources, fan-out, citations)
const { overviewSources, fanOutQueries, isSensitiveQuery, extractiveOverview, validCitations, cleanSnippet } = await import("./searchEntireWeb.js");
t("overview sources diverse + snippet required",()=>{
  const r=overviewSources([
    {title:"A",url:"https://en.wikipedia.org/wiki/X",snippet:"Photosynthesis is how plants make food from sunlight and water."},
    {title:"B",url:"https://si.wikipedia.org/wiki/X",snippet:"Photosynthesis gana wisthara methana thiyenawa godak durata."},
    {title:"C",url:"https://khanacademy.org/x",snippet:"Jul 17, 2016 · Light energy becomes chemical energy in plants."},
    {title:"D",url:"https://example.com/short",snippet:"tiny"},
    {title:"E",url:"https://khanacademy.org/y",snippet:"Chlorophyll absorbs sunlight mainly in blue and red wavelengths."},
    {title:"F",url:"https://khanacademy.org/z",snippet:"Oxygen is released when water molecules are split apart here."},
  ]);
  assert.equal(r.filter(x=>x.host.includes("wikipedia")).length,1);
  assert.equal(r.filter(x=>x.host==="khanacademy.org").length,2);
  assert.ok(!r.some(x=>x.url.includes("example.com")));
  assert.deepEqual(r.map(x=>x.n),r.map((_,i)=>i+1));
  assert.ok(!cleanSnippet("Jul 17, 2016 · Hello world").includes("2016"));
});
t("fan-out subqueries",()=>{
  assert.deepEqual(fanOutQueries("iphone vs samsung"),["iphone pros and cons","samsung pros and cons"]);
  assert.ok(fanOutQueries("how to make kiribath").some(x=>x.includes("steps")));
  assert.ok(fanOutQueries("what is photosynthesis").some(x=>x.includes("examples")));
  assert.deepEqual(fanOutQueries("rwphysics.com"),[]);
});
t("extractive overview cites every bullet",()=>{
  const src=overviewSources([
    {title:"A",url:"https://a.lk/x",snippet:"Plants need carbon dioxide, water and sunlight for photosynthesis. Oxygen comes out."},
    {title:"B",url:"https://b.lk/y",snippet:"Chlorophyll in leaves captures light energy for the plant cells."},
  ]);
  const out=extractiveOverview(src);
  assert.ok(out.includes("[1]")&&out.includes("[2]"));
  assert.deepEqual(validCitations("Claim [1] and [9] and [2]",2),[1,2]);
  assert.equal(validCitations("No citations here",3).length,0);
});
t("sensitive query detection",()=>{
  assert.ok(isSensitiveQuery("dengue symptoms treatment"));
  assert.ok(isSensitiveQuery("best loan interest rate"));
  assert.ok(!isSensitiveQuery("sri lanka cricket"));
});
console.log("ai-overview "+n+" passed");
t("overview snippet must mention query",()=>{
  const r=overviewSources([
    {title:"Intro to photosynthesis",url:"https://khanacademy.org/a",snippet:"For our most up-to-date, mastery-enabled courses, check out Biology."},
    {title:"Photosynthesis",url:"https://a.lk/b",snippet:"Photosynthesis turns sunlight, water and carbon dioxide into sugar."},
  ],6,"what is photosynthesis");
  assert.equal(r.length,1);assert.equal(r[0].host,"a.lk");
});
console.log("ai-overview2 "+n+" passed");
// LK teacher seeds + exam results (2026-12-20)
t("exam curated many + junk dropped",()=>{
  const r=curatedIntentResults("o/l maths past papers");
  assert.ok(r.length>=8, "exam curated >=8, got "+r.length);
  assert.ok(r.some(x=>x.url.includes("notes.lk")));
  assert.ok(r.some(x=>x.url.includes("pastpaper.com.lk")));
  assert.equal(queryIntent("2024 a/l results"),"exam");
  assert.equal(isRelevant({title:"2024 Calendar – United States",url:"https://timeanddate.com/calendar/?year=2024",snippet:"2024 results"},"2024 a/l results"),false);
  assert.equal(isRelevant({title:"Chemistry Highest Results",url:"https://echem.lk/images/banner.png",snippet:"2024 a/l results"},"2024 a/l results"),false);
});

// ranking: wikipedia pool cap (site diversity at the source)
const _fs = await import("node:fs");
t("wikipedia fetch capped per language", () => {
  const src = _fs.readFileSync(new URL("./searchEntireWeb.js", import.meta.url), "utf8");
  assert.ok(src.includes("srlimit=4"));
  assert.ok(src.includes("topHosts.size <= 3"));
});
console.log("wiki-cap " + n + " passed");

// LK official/local coverage (2026-12-20): navigational local-service queries
const { lkOfficialResults } = await import("./searchEntireWeb.js");
t("lk official directory surfaces official sites",()=>{
  assert.ok(lkOfficialResults("sri lanka railway timetable")[0].url.includes("railway.gov.lk"));
  assert.ok(lkOfficialResults("a level results 2025 sri lanka")[0].url.includes("doenets.lk"));
  assert.ok(lkOfficialResults("university admission sri lanka")[0].url.includes("ugc.ac.lk"));
  assert.ok(lkOfficialResults("water board sri lanka")[0].url.includes("waterboard.lk"));
  assert.ok(lkOfficialResults("immigration sri lanka")[0].url.includes("immigration.gov.lk"));
  assert.ok(lkOfficialResults("colombo weather")[0].url.includes("meteo.gov.lk"));
  assert.ok(curatedIntentResults("sri lanka railway timetable").length>=1);
  assert.equal(lkOfficialResults("weather in london").length,0);
  assert.equal(lkOfficialResults("indian passport").length,0);
  assert.equal(lkOfficialResults("ugc.ac.lk").length,0); // domain query uses site itself
});
t("spelled a/o level + scholarship are exam intent",()=>{
  assert.equal(queryIntent("a level results 2025 sri lanka"),"exam");
  assert.equal(queryIntent("o level results sri lanka"),"exam");
  assert.equal(queryIntent("grade 5 scholarship past papers sinhala"),"exam");
  assert.ok(curatedIntentResults("a level results 2025 sri lanka").some(x=>x.url.includes("doenets.lk")));
});
t("lk domain query drops same-brand foreign junk",()=>{
  assert.equal(isRelevant({title:"UGC",url:"https://ugc.com/",snippet:"user-generated content"},"ugc.ac.lk"),false);
  assert.equal(isRelevant({title:"What is a UGC Creator?",url:"https://blog.example.com/ugc",snippet:""},"ugc.ac.lk"),false);
  assert.ok(isRelevant({title:"University Grants Commission",url:"https://www.ugc.ac.lk/",snippet:""},"ugc.ac.lk"));
  assert.ok(isRelevant({title:"Amila Chemistry",url:"https://www.facebook.com/AmilaChemistry",snippet:""},"echem.lk"));
  assert.ok(isRelevant({title:"RW PHYSICS",url:"https://www.youtube.com/@rwphysics",snippet:""},"rwphysics.com"));
});
console.log("lk-official "+n+" passed");
t("lk utility token-alias + gold/lottery/cbsl (run7)",()=>{
  assert.ok(lkOfficialResults("passport application sri lanka")[0].url.includes("immigration.gov.lk"));
  assert.ok(lkOfficialResults("electricity bill check sri lanka")[0].url.includes("ceb.lk"));
  assert.ok(lkOfficialResults("gold price sri lanka today")[0].url.includes("goldpricetoday.lk"));
  assert.ok(lkOfficialResults("lottery results sri lanka")[0].url.includes("nlb.lk"));
  assert.ok(lkOfficialResults("dollar rate sri lanka today")[0].url.includes("cbsl.gov.lk"));
  assert.ok(lkOfficialResults("train ticket booking sri lanka").some(x=>x.url.includes("seatreservation.railway.gov.lk")));
  assert.equal(queryIntent("gold price sri lanka today"),"");
  assert.equal(queryIntent("lottery results today"),"");
  assert.equal(queryIntent("sri lanka news today"),"news");
  assert.equal(lkOfficialResults("gold price in india").length,0);
  assert.equal(lkOfficialResults("us passport application").length,0);
});
console.log("lk-run7 "+n+" passed");

// autocomplete: LK-localised ranking + trending (Google-style)
const { rankSuggestions, parseTrendingRss, rankTrending, suggestLang, isSinglish, singlishCore, singlishSuggestions, lkExamSuggestions, suggestVariantFix, wordCompletionSuggestions, tanglishSuggestions, brandSuggestions, lkUtilitySuggestions, lkTrendingFill } = await import("./worker.js");
t("suggest ranking: agreement + LK + prefix win, deterministic",()=>{
  const r=rankSuggestions("best phone",[
    ["best phone in sri lanka","best phone mart negombo","best phones 2026"],
    ["best phone plans","best phones 2026","best phone cases"],
    []]);
  assert.equal(r[0],"best phones 2026"); // both sources agree
  assert.ok(r.indexOf("best phone in sri lanka")<r.indexOf("best phone cases"));
  assert.ok(!r.includes("best phone"));
});
t("suggest ranking drops urls and exact query",()=>{
  assert.deepEqual(rankSuggestions("cricket",[["cricket","https://x.lk","cricket live"]]),["cricket live"]);
});
t("trending rss parse",()=>{
  const r=parseTrendingRss("<rss><channel><title>Daily Search Trends</title><item><title>Sri Lanka Cricket</title></item><item><title><![CDATA[gold price &amp; lk]]></title></item></channel></rss>");
  assert.deepEqual(r,["sri lanka cricket","gold price & lk"]);
});
t("suggest junk filter + typed words kept + LK over US plans",()=>{
  const ada=rankSuggestions("ada news",[["ada news sinhala","ada derana sinhala news"],[],["ada newspaper ada ok","ada newsletter","ada news crypto","ada news today"]]);
  assert.ok(!ada.some(x=>/ada ok|newsletter|crypto/.test(x)), ada.join("|"));
  assert.equal(ada[0],"ada news sinhala");
  const al=rankSuggestions("a level results balanna",[["a level results balanna online","a level results balanna sri lanka"],[],["a level sri lanka","a level results sri lanka"]]);
  assert.ok(al.indexOf("a level results sri lanka")<al.indexOf("a level sri lanka"), al.join("|"));
  const bp=rankSuggestions("best phone",[[],["best phone plans","best phone sri lanka","best phone in sri lanka under 50000"],[]]);
  assert.ok(bp.indexOf("best phone sri lanka")<bp.indexOf("best phone plans"), bp.join("|"));
});
t("trending LK-weighted, nothing dropped",()=>{
  const r=rankTrending(["arsenal vs man utd","al-nassr vs al kholood","දිවයින","bigg boss tamil season 10","harshitha samarawickrama","sl w vs aus w"]);
  assert.equal(r.length,6);
  assert.equal(r[0],"දිවයින");
  assert.ok(r.indexOf("sl w vs aus w")<r.indexOf("arsenal vs man utd"), r.join("|"));
  assert.ok(r.indexOf("bigg boss tamil season 10")>r.indexOf("harshitha samarawickrama"), r.join("|"));
});
t("suggest run8: newsday junk out, LK exam first, teacher prefix kept",()=>{
  const ada=rankSuggestions("ada news",[[],["ada news sinhala","ada newsday resort and spa","ada newday resort hotel","ada news today"],[]]);
  assert.ok(!ada.some(x=>/newsday|newday|resort/.test(x)), ada.join("|"));
  assert.equal(ada[0],"ada news sinhala");
  const ex=rankSuggestions("a level result",[lkExamSuggestions("a level result"),["a level results day 2026","a level results 2026","a level results day 2026 sri lanka"],[]]);
  assert.ok(/sri lanka|doenets/.test(ex[0]), ex.join("|"));
  assert.ok(ex.indexOf("a level results day 2026")>2, ex.join("|"));
  assert.deepEqual(lkExamSuggestions("best phone"),[]);
  const rw=rankSuggestions("rwphysics",[[],["rw physics","physics","rw physical therapy","rw physics classes"],[]]);
  assert.equal(rw[0],"rw physics", rw.join("|"));
  assert.ok(!rw.includes("physics")||rw.indexOf("physics")>rw.indexOf("rw physics classes"), rw.join("|")); // run10: bare suffix dropped
  assert.ok(!rw.includes("rw physical therapy")||rw.indexOf("rw physical therapy")>rw.indexOf("rw physics classes"), rw.join("|")); // run10: non-brand dropped
  const bp=rankSuggestions("best phone",[[],["best phone plans","best phones 2026","best phone in sri lanka"],[]]);
  assert.equal(bp[bp.length-1],"best phone plans", bp.join("|"));
});
t("suggest run9: Singlish variants, word completion, exact token",()=>{
  assert.equal(suggestVariantFix("a level results balana"),"a level results balanna");
  assert.equal(suggestVariantFix("ada puvath"),"ada puwath");
  assert.ok(isSinglish("a level results balana"));
  const bal=singlishSuggestions("a level results balana");
  assert.ok(bal.some(x=>x.includes("balanna")), bal.join("|"));
  assert.ok(!bal.some(x=>/\bbalana\b/.test(x)), bal.join("|"));
  assert.ok(tanglishSuggestions("indru sethigal").some(x=>x.includes("seithigal")));
  assert.deepEqual(wordCompletionSuggestions("sri lanka cric")[0],"sri lanka cricket");
  assert.ok(wordCompletionSuggestions("sri lanka cric").includes("sri lanka cricket live score"));
  assert.deepEqual(wordCompletionSuggestions("cricket"),[]);
  assert.deepEqual(wordCompletionSuggestions("best phone"),[]);
  const rw=rankSuggestions("rwphysics",[[],["rw physics","physics","rwphysics.com login","rw physics classes","roshan wickramaarachchi physics classes"],[]]);
  assert.ok(!rw.includes("physics")||rw.indexOf("physics")>rw.indexOf("rw physics classes"), rw.join("|")); // run10: bare suffix dropped
  assert.ok(!rw.includes("physics")||rw.indexOf("rwphysics.com login")<rw.indexOf("physics"), rw.join("|"));
  const tr=rankTrending(["avengers doomsday movie","sri lanka icc odi ranking","දිවයින"]);
  assert.equal(tr[tr.length-1],"avengers doomsday movie", tr.join("|"));
});
t("suggest run10: brand rows lead, lookalikes dropped, foreign places sink, LK trending fill",()=>{
  const rw=rankSuggestions("rwphysics",[brandSuggestions("rwphysics"),["rw physics","physics","roshan wickramaarachchi physics classes","rw physics classes","rwphysics.com login"],[]]);
  assert.ok(!rw.includes("physics"), rw.join("|"));
  assert.ok(/rwphysics|rw physics/.test(rw[0]), rw.join("|"));
  const ec=rankSuggestions("echem",[brandSuggestions("echem"),["echemportal","echem lk login","echemistry","echem lk","echem login","echem supplies","ecchymosis"],[]]);
  assert.ok(!ec.some(x=>/echemistry|ecchymosis/.test(x)), ec.join("|"));
  assert.ok(/echem\.lk|echem lk/.test(ec[0]), ec.join("|"));
  const eb=rankSuggestions("electricity bill chek",[lkUtilitySuggestions("electricity bill chek"),["electricity bill check","electricity bill check online in sri lanka","electricity bill check ksa","electricity bill check oman","electricity bill check fesco","electricity bill check online pakistan"],[]]);
  assert.ok(/sri lanka|ceb/.test(eb[0]), eb.join("|"));
  assert.ok(eb.indexOf("electricity bill check ksa")>eb.indexOf("electricity bill check online in sri lanka"), eb.join("|"));
  const pt=rankSuggestions("physic teacher",[[],["physics teacher","physics teacher sg","physics teachers in sri lanka"],[]]);
  assert.ok(pt.indexOf("physics teachers in sri lanka")<pt.indexOf("physics teacher sg"), pt.join("|"));
  const am=rankSuggestions("amila dasanayake phys",[wordCompletionSuggestions("amila dasanayake phys"),["amila dasanayake physics","amila dasanayake physical classes","amila dasanayake physical chemistry"],[]]);
  assert.equal(am[0],"amila dasanayake physics", am.join("|"));
  assert.ok(am.indexOf("amila dasanayake physical classes")>0, am.join("|"));
  const tr=lkTrendingFill(["දිවයින","sl w vs aus w","sri lanka icc odi ranking","lhuan-dre pretorius","u19 women asia cup 2026","new zealand national cricket team vs australia national cricket team","arsenal vs man utd","al-nassr vs al kholood"]);
  assert.equal(tr.length,8);
  assert.ok(tr.slice(0,4).every(x=>/දිවයින|sri lanka|sl w|ada derana|a level|gold price|weather colombo|usd to lkr/.test(x)), tr.join("|"));
  assert.ok(tr.indexOf("arsenal vs man utd")>=4, tr.join("|"));
  assert.deepEqual(brandSuggestions("best phone"),[]);
  assert.deepEqual(lkUtilitySuggestions("best phone"),[]);
});
console.log("autocomplete "+n+" passed");

// AI Overview quality: entity grounding, follow-up questions, kb gate (res-v170)
const { overviewFollowups } = await import("./searchEntireWeb.js");
const { kbSearch } = await import("./kb.js");
t("entity overview drops first-name-only junk",()=>{
  const r=overviewSources([
    {title:"Classes List | RW PHYSICS",url:"https://rwphysics.com/classes-list/",snippet:"RW PHYSICS (rwphysics.com) — Classes List"},
    {title:"Hrithik Roshan - Wikipedia",url:"https://en.wikipedia.org/wiki/Hrithik_Roshan",snippet:"Roshan was born in Bombay, Maharashtra, India into the Roshan family."},
    {title:"Roshan - Dota 2 Wiki",url:"https://dota2.fandom.com/wiki/Roshan",snippet:"Roshan is a powerful neutral creep boss in Dota 2 games."},
  ],6,"rwphysics.com");
  assert.equal(r.length,1); assert.equal(r[0].host,"rwphysics.com");
  const out=extractiveOverview(r);
  assert.ok(out.includes("Classes List")&&out.includes("[1]"), out);
});
t("extractive lead first, Read more stripped",()=>{
  const src=overviewSources([
    {title:"A",url:"https://a.lk/x",snippet:"Photosynthesis turns sunlight and water into sugar in plants. Read more"},
    {title:"B",url:"https://b.lk/y",snippet:"In photosynthesis, chlorophyll in leaves captures light energy for plant cells."},
  ],6,"what is photosynthesis");
  const out=extractiveOverview(src);
  assert.ok(!out.startsWith("•")&&out.includes("[1]")&&out.includes("•"), out);
  assert.ok(!out.includes("Read more"), out);
});
t("follow-ups are questions, not related searches",()=>{
  const f=overviewFollowups("what is photosynthesis");
  assert.ok(f.length===4&&f.every(x=>!x.includes("youtube")&&!x.includes("facebook")), f.join("|"));
  assert.ok(overviewFollowups("how to make kiribath").some(x=>x.includes("mistakes")));
  assert.ok(overviewFollowups("dengue symptoms").some(x=>x.includes("doctor")));
  assert.ok(overviewFollowups("rwphysics.com").some(x=>x.includes("youtube")));
});
t("kb gate: domain query gets no hotel junk, real topic still hits",()=>{
  assert.equal(kbSearch("rwphysics.com").length,0);
  assert.ok(kbSearch("hotels in trincomalee").length>0);
});
console.log("ai-overview3 "+n+" passed");
// AI Overview topic gate (res-v177): intent words are not topic terms
t("overview topic gate drops intent-only + foreign duplicates",()=>{
  const r=overviewSources([
    {title:"How to Make Your Own Beer",url:"https://popularmechanics.com/beer",snippet:"Learn how to make beer at home with simple steps and basic equipment today."},
    {title:"Kiribath",url:"https://en.wikipedia.org/wiki/Kiribath",snippet:"Kiribath is a traditional Sri Lankan dish made from rice and coconut milk."},
  ],6,"how to make kiribath");
  assert.equal(r.length,1); assert.ok(r[0].url.includes("Kiribath"));
  const d=overviewSources([
    {title:"Dengue fever - Mayo Clinic",url:"https://mayoclinic.org/diseases-conditions/dengue-fever/syc-1",snippet:"Dengue fever is an illness from mosquito bites in tropical areas of the world."},
    {title:"Dengue - Mayo Clinic",url:"https://mayoclinic.org/es/diseases-conditions/dengue-fever/syc-1",snippet:"El dengue es una enfermedad transmitida por picaduras de mosquitos que ocurre en areas tropicales."},
    {title:"Dengue - Otro",url:"https://example.es/dengue",snippet:"El dengue es una enfermedad transmitida por picaduras de mosquitos en areas tropicales y subtropicales."},
  ],6,"dengue symptoms");
  assert.equal(d.length,1); assert.ok(!d[0].url.includes("/es/"));
});
t("extractive drops truncated + date-prefixed bullets",()=>{
  const src=overviewSources([
    {title:"A",url:"https://a.lk/x",snippet:"2 days ago \u00b7 Photosynthesis transforms light energy into chemical"},
    {title:"B",url:"https://b.lk/y",snippet:"Photosynthesis turns sunlight, water and carbon dioxide into sugar and oxygen."},
  ],6,"what is photosynthesis");
  const out=extractiveOverview(src);
  assert.ok(!out.includes("days ago")&&!out.includes("into chemical ["), out);
  assert.ok(out.includes("sugar and oxygen"), out);
});
console.log("ai-overview4 "+n+" passed");

// media2: Google News publisher diversity + thumbs, Images junk/dims, Videos gate
const { rankNews, isJunkImageUrl, imageDims } = await import("./searchEntireWeb.js");
t("news rss thumb from img-in-description, snippet not title",()=>{
  const r=parseNewsRss(`<item><title>Big story</title><link>https://www.newswire.lk/x/</link><description><![CDATA[<p><img src="https://www.newswire.lk/wp-content/uploads/a-494x300.jpg" /></p><p>Real summary here.</p>]]></description><pubDate>Sun, 20 Dec 2026 14:05:54 +0000</pubDate></item><item><title>Same headline</title><link>https://adaderana.lk/news/1</link><description>Same headline</description><pubDate>Sun, 20 Dec 2026 14:00:00 GMT</pubDate></item>`,"Newswire");
  assert.equal(r[0].thumb,"https://www.newswire.lk/wp-content/uploads/a-494x300.jpg");
  assert.ok(r[0].snippet.includes("Real summary")); assert.equal(r[1].snippet,"");
  const m=parseNewsRss(`<item><title>T</title><link>https://x.lk/a</link><media:content url="https://x.lk/i.jpg" medium="image"/><pubDate>Sun, 20 Dec 2026 14:00:00 GMT</pubDate></item>`);
  assert.equal(m[0].thumb,"https://x.lk/i.jpg");
});
t("news rank: publisher cap + stale drop",()=>{
  const now=Date.parse("2026-12-20T15:00:00Z");
  const mk=(src,h)=>({title:src+h,url:"https://x.lk/"+src+h,source:src,date:new Date(now-h*36e5).toISOString()});
  const items=[...Array(10)].map((_,i)=>mk("Ada Derana",i)).concat([...Array(6)].map((_,i)=>mk("Newswire",i+1)),[mk("Old",24*90)]);
  const r=rankNews(items,now);
  assert.ok(r.slice(0,10).filter(x=>x.source==="Ada Derana").length<=5);
  assert.ok(r.some(x=>x.source==="Newswire")); assert.ok(!r.some(x=>x.source==="Old"));
});
t("image junk + dims",()=>{
  assert.ok(isJunkImageUrl("https://adaderana.lk/images/meta/social-card-v3.webp"));
  assert.ok(isJunkImageUrl("https://ssl.gstatic.com/onebox/weather/48/partly_cloudy.png"));
  assert.ok(!isJunkImageUrl("https://rwphysics.com/wp-content/uploads/RICH-ZONE-1024x573.png"));
  assert.deepEqual(imageDims("https://x.lk/a-1024x573.png"),{w:1024,h:573});
  const pi=extractPageImages(`<img src="/img/social-card.png" width="1200"><img src="/photos/team-800x450.jpg" alt="Team">`,"https://example.lk/news","News");
  assert.equal(pi.length,1); assert.equal(pi[0].w,800); assert.equal(pi[0].h,450);
});
console.log("media2 "+n+" passed");

t("suggest language follows the script typed (si/ta/en)",()=>{
  assert.equal(suggestLang("ක්‍රිකට්"),"si");
  assert.equal(suggestLang("கிரிக்கெட்"),"ta");
  assert.equal(suggestLang("cricket"),"en");
  const r=rankSuggestions("ක්‍රිකට්",[["cricket live score","ක්‍රිකට් තොරතුරු"]]);
  assert.equal(r[0],"ක්‍රිකට් තොරතුරු"); // same-language prediction first
});
console.log("autocomplete-lang "+n+" passed");

// Ranking/relevance: intent words are not topic terms (2026-12-20 robot 3)
t("how-to junk matching only intent words dropped",()=>{
  assert.equal(isRelevant({title:"How to Make Anything - Popular Mechanics",url:"https://popularmechanics.com/how-to-make-anything-diy/",snippet:"how to make diy projects"},"how to make kiribath"),false);
  assert.ok(isRelevant({title:"Kiribath Recipe | Sri Lankan Milk Rice",url:"https://example.lk/kiribath-recipe",snippet:"ingredients and steps"},"how to make kiribath"));
  assert.ok(isRelevant({title:"Pol sambol",url:"https://en.wikipedia.org/wiki/Pol_sambol",snippet:"coconut relish"},"how to make pol sambol"));
  const v=queryVariants("how to make kiribath",1);
  assert.ok(v.some(x=>x==="kiribath recipe"), v.join("|"));
  assert.ok(v.some(x=>x.includes("sri lanka")));
  assert.ok(queryVariants("how to reset router",1).some(x=>x==="reset router guide"));
  const r=rankResults([
    {title:"How to Make Anything",url:"https://popularmechanics.com/x",snippet:"how to make"},
    {title:"Kiribath recipe",url:"https://example.com/kiribath",snippet:"kiribath ingredients"},
  ],"how to make kiribath");
  assert.equal(r[0].url,"https://example.com/kiribath");
});
console.log("howto-ranking "+n+" passed");

t("singlish predictions: romanised Sinhala stays LK, foreign junk sinks",()=>{
  assert.ok(isSinglish("a level results balanna"));
  assert.ok(isSinglish("mata ona"));
  assert.ok(!isSinglish("best phone price"));
  assert.equal(singlishCore("a level results balanna"),"a level results");
  const s=singlishSuggestions("a level results balanna");
  assert.ok(s.includes("a level results balanna online"), s.join("|"));
  assert.ok(s.some(x=>x.includes("doenets.lk")), s.join("|"));
  assert.ok(singlishSuggestions("ada news").some(x=>x.includes("derana")));
  assert.ok(singlishSuggestions("eka").includes("ada news eka"));
  assert.deepEqual(singlishSuggestions("best phone"),[]);
  const r=rankSuggestions("mata ona",[singlishSuggestions("mata ona"),["mata onaji yume wo miteita","mata ona deyak lyrics"]]);
  assert.ok(r.indexOf("mata ona deyak lyrics")<r.indexOf("mata onaji yume wo miteita"), r.join("|"));
});
console.log("autocomplete-singlish "+n+" passed");

// media3: query language drives media (Google: result language follows the
// language typed). Sinhala/Tamil Images+News were 0, Videos thin.
const { queryLang, termMatches } = await import("./searchEntireWeb.js");
t("media language follows script typed",()=>{
  assert.equal(queryLang("අලියා"),"si");
  assert.equal(queryLang("யானை"),"ta");
  assert.equal(queryLang("elephant"),"en");
});
t("sinhala inflected headline matches stem, junk does not",()=>{
  assert.ok(termMatches("අලියෙකු දුම්රියේ ගැටී මියයයි","අලියා"));
  assert.ok(termMatches("අලින් රංචුවක්","අලියා"));
  assert.equal(termMatches("ක්‍රිකට් තරගය අද","අලියා"),false);
  assert.ok(termMatches("blue whale","whale"));
  assert.equal(termMatches("blue orange wave","whale"),false);
  const rows=relevantOnly([
    {title:"අලියෙකු දුම්රියේ ගැටී",url:"https://sinhala.adaderana.lk/a"},
    {title:"ක්‍රිකට් තරගය",url:"https://sinhala.adaderana.lk/b"},
  ],"අලියා");
  assert.equal(rows.length,1);
});
console.log("media3 "+n+" passed");
// media4: Google News publisher page + weather gate + freshness/clustering
const { newsPublisherOf, newsFromPublisher, newsWeatherOk } = await import("./searchEntireWeb.js");
t("publisher query matches source, not headline",()=>{
  assert.equal(newsPublisherOf("ada derana news").name,"Ada Derana");
  assert.equal(newsPublisherOf("ada derana news today").name,"Ada Derana");
  assert.equal(newsPublisherOf("hiru news").name,"Hiru News");
  assert.equal(newsPublisherOf("ada derana cricket news"),null);
  assert.ok(newsFromPublisher({source:"Ada Derana",url:"https://adaderana.lk/news/1"},newsPublisherOf("ada derana news")));
  assert.equal(newsFromPublisher({source:"Ada Derana Sinhala",url:"https://sinhala.adaderana.lk/x"},newsPublisherOf("ada derana news")),false);
  assert.ok(newsFromPublisher({source:"",url:"https://www.hirunews.lk/1"},newsPublisherOf("hiru news")));
});
t("weather news must be about weather, not just the place",()=>{
  assert.equal(newsWeatherOk({title:"Colombo stock market rises",snippet:"shares up"},"colombo weather"),false);
  assert.ok(newsWeatherOk({title:"Heavy rain expected in Colombo",snippet:""},"colombo weather"));
  assert.ok(newsWeatherOk({title:"Kandy, Sri Lanka",snippet:"monthly weather forecast for Kandy"},"kandy weather"));
  assert.ok(newsWeatherOk({title:"Anything",snippet:""},"sri lanka cricket"));
});
t("news freshness floor + same-story clustering",()=>{
  const now=Date.parse("2026-12-20T15:00:00Z");
  const mk=(title,src,h)=>({title,url:"https://x.lk/"+src+title,source:src,date:new Date(now-h*36e5).toISOString()});
  const r=rankNews([mk("Kandy weather today","A",1),mk("Rain in Kandy","B",2),mk("Old Asia Cup weather","C",24*1000)],now);
  assert.equal(r.length,2);
  const dup=rankNews([mk("Sri Lanka wins cricket match against India today","A",1),mk("Cricket team announced for tour","B",2),mk("Fuel prices revised from midnight","C",3),mk("Exam results released online now","D",4),mk("Sri Lanka wins cricket match against India","E",5),mk("Weather warning issued for coastal areas","F",6)],now);
  assert.equal(dup[4].source,"F"); assert.equal(dup[5].source,"E");
});
console.log("media4 "+n+" passed");

// Ranking: word-boundary relevance + LK transport route intent (robot 3)
const { transportMode, termHit } = await import("./searchEntireWeb.js");
t("partial-match junk dropped: pol sambol is not POL Clothing / IRS",()=>{
  assert.equal(isRelevant({title:". Login - POL Clothing",url:"https://polclothing.com/login",snippet:"POL Clothing is a wholesale-only platform for registered retailers"}, "pol sambol"),false);
  assert.equal(isRelevant({title:"Instructions for Form 1120- POL (2026) - Internal Revenue Service",url:"https://irs.gov/instructions/i1120pol",snippet:"Political organizations file Form 1120-POL"}, "pol sambol"),false);
  assert.ok(isRelevant({title:"Pol sambol",url:"https://en.wikipedia.org/wiki/Pol_sambol",snippet:"coconut relish"}, "pol sambol"));
  assert.equal(termHit("registered retailers","rs"),false);
  assert.ok(termHit("phone rs 49,990","rs"));
  assert.equal(termHit("political organizations","pol"),false);
});
t("LK train/bus route queries get the official operator first",()=>{
  assert.equal(transportMode("colombo to kandy train"),"train");
  assert.equal(transportMode("kandy bus timetable"),"bus");
  assert.equal(transportMode("london to paris train"),"");
  assert.equal(transportMode("train movies"),"");
  assert.ok(lkOfficialResults("colombo to kandy train")[0].url.includes("railway.gov.lk"));
  assert.ok(lkOfficialResults("colombo to galle bus")[0].url.includes("sltb.gov.lk"));
  assert.equal(lkOfficialResults("london to paris train").length,0);
  assert.ok(queryVariants("colombo to kandy train",1).some(x=>x.includes("site:railway.gov.lk")));
  assert.ok(relatedFor("colombo to kandy train").some(x=>x.includes("timetable")));
});
console.log("ranking-word-boundary-transport "+n+" passed");


// Spelling correction (Google Showing results for / Search instead for)
const { correctSpelling } = await import("./searchEntireWeb.js");
t("spelling: transposition + dropped letters corrected",()=>{
  assert.equal(correctSpelling("physcis").corrected,"physics");
  assert.equal(correctSpelling("physiscs past papres").corrected,"physics past papers");
  assert.equal(correctSpelling("sri lanka cricet").corrected,"sri lanka cricket");
  assert.equal(correctSpelling("amila dasanayke").corrected,"amila dasanayake");
  assert.equal(correctSpelling("what is fotosynthesis").corrected,"what is photosynthesis");
  assert.equal(correctSpelling("colombo wether").corrected,"colombo weather");
});
t("spelling: correct, entity, domain, quoted and Sinhala queries untouched",()=>{
  for(const q of ["physics past papers","sri lanka cricket","rwphysics.com","amila dasanayake","kiribath recipe",'"physcis"',"site:echem.lk physcis","ශ්‍රී ලංකා"])
    assert.equal(correctSpelling(q),null,q);
});
console.log("spelling "+n+" passed");

// AI Overview run5: re-apply topic/lang gate reverted by stale push + LK sources + no repeated claims
t("overview LK gate + lang dedupe + complete sentences",()=>{
  const r=overviewSources([
    {title:"Mobile phones | Daraz.lk",url:"https://daraz.lk/smartphones/",snippet:"Buy smartphones online in Sri Lanka — prices, offers and delivery on Daraz.lk."},
    {title:"Cell Phones | Verizon",url:"https://verizon.com/smartphones/",snippet:"Get the latest phone model when you upgrade after a year or even earlier."},
  ],6,"best phone in sri lanka");
  assert.equal(r.length,1); assert.ok(r[0].host.endsWith(".lk"));
  const d=overviewSources([
    {title:"Dengue fever - Mayo Clinic",url:"https://mayoclinic.org/diseases-conditions/dengue-fever/syc-1",snippet:"Dengue fever is an illness from mosquito bites in tropical areas of the world."},
    {title:"Dengue - Mayo Clinic",url:"https://mayoclinic.org/es/diseases-conditions/dengue-fever/syc-1",snippet:"El dengue es una enfermedad transmitida por picaduras de mosquitos que ocurre en areas tropicales."},
  ],6,"dengue symptoms");
  assert.equal(d.length,1);
  const src=overviewSources([
    {title:"A",url:"https://a.lk/x",snippet:"2 days ago \u00b7 Photosynthesis transforms light energy into chemical"},
    {title:"B",url:"https://b.lk/y",snippet:"Photosynthesis turns sunlight, water and carbon dioxide into sugar and oxygen."},
    {title:"C",url:"https://c.lk/z",snippet:"Photosynthesis turns sunlight water and carbon dioxide into sugar and oxygen in plants."},
  ],6,"what is photosynthesis");
  const out=extractiveOverview(src);
  assert.ok(!out.includes("days ago")&&!out.includes("into chemical"), out);
  assert.equal((out.match(/sugar and oxygen/g)||[]).length,1,out);
});
console.log("ai-overview5 "+n+" passed");

// Overall robot: -site:/inurl:/after:/before: (Google Refine searches)
t("operators date inurl exclude-site",()=>{
  const items=[
    {title:"Sri Lanka Cricket Wikipedia",url:"https://en.wikipedia.org/wiki/Sri_Lanka_cricket",snippet:"team",date:"2026-12-20T00:00:00Z"},
    {title:"Sri Lanka Cricket official",url:"https://srilankacricket.lk/",snippet:"team",date:""},
    {title:"Cricket score today",url:"https://news.lk/cricket/score-live",snippet:"score",date:"2026-12-19"},
    {title:"Old cricket story",url:"https://news.lk/2019/05/01/cricket",snippet:"cricket",date:""},
    {title:"Cricket 2020 report",url:"https://news.lk/cricket-report",snippet:"cricket",date:"Jun 3, 2020"}];
  assert.ok(!applyOperators(items,"sri lanka cricket -site:wikipedia.org").some(x=>x.url.includes("wikipedia")));
  assert.equal(parseOperators("sri lanka cricket -site:wikipedia.org").site,null);
  assert.deepEqual(parseOperators("sri lanka cricket -site:wikipedia.org").excludeSites,["wikipedia.org"]);
  assert.deepEqual(applyOperators(items,"cricket inurl:score").map(x=>x.url),["https://news.lk/cricket/score-live"]);
  assert.deepEqual(applyOperators(items,"cricket after:2026-12-01").map(x=>x.url),
    ["https://en.wikipedia.org/wiki/Sri_Lanka_cricket","https://news.lk/cricket/score-live"]);
  assert.deepEqual(applyOperators(items,"cricket before:2020-01-01").map(x=>x.url),["https://news.lk/2019/05/01/cricket"]);
  assert.deepEqual(applyOperators(items,"cricket after:2020 before:2021").map(x=>x.url),["https://news.lk/cricket-report"]);
  assert.equal(parseOperators("cricket after:2026/12/01").rest,"cricket");
  assert.ok(qvOps("cricket inurl:score").every(x=>!x.includes("inurl:")));
  assert.ok(qvOps("sri lanka cricket -site:wikipedia.org").length>=3);
});
console.log("operators2 "+n+" passed");

t("exclude word backtrack: -site: is not -sit",()=>{
  assert.deepEqual(parseOperators("sri lanka cricket -site:wikipedia.org").exclude,[]);
  assert.deepEqual(parseOperators("cricket -wikipedia").exclude,["wikipedia"]);
  const items=[{title:"Sri Lanka Cricket official website",url:"https://srilankacricket.lk/",snippet:"official website"},
               {title:"Sri Lanka Cricket Wikipedia",url:"https://en.wikipedia.org/wiki/Sri_Lanka_cricket",snippet:"team"}];
  assert.deepEqual(applyOperators(items,"sri lanka cricket -site:wikipedia.org").map(x=>x.url),["https://srilankacricket.lk/"]);
});
console.log("operators3 "+n+" passed");
// Overall robot run 7: OR / allintitle / allinurl / allintext (Google operators)
t("operators OR + allin",()=>{
  const items=[
    {title:"Kiribath recipe",url:"https://hungrylankan.com/kiribath",snippet:"milk rice"},
    {title:"Pol sambol recipe",url:"https://islandsmile.org/pol-sambol",snippet:"coconut sambol"},
    {title:"Chicken curry recipe",url:"https://example.com/curry",snippet:"spicy"},
    {title:"Sri Lanka Cricket official",url:"https://srilankacricket.lk/",snippet:"team news"},
    {title:"Cricket news",url:"https://news.lk/cricket",snippet:"sri lanka team"}];
  assert.deepEqual(applyOperators(items,"kiribath OR pol sambol").map(x=>x.url),
    ["https://hungrylankan.com/kiribath","https://islandsmile.org/pol-sambol"]);
  assert.deepEqual(applyOperators(items,'"kiribath" OR "pol sambol"').length,2);
  assert.deepEqual(applyOperators(items,"kiribath | pol sambol").length,2);
  assert.equal(parseOperators("kiribath or pol sambol").orGroups.length,0); // lowercase or = word
  assert.deepEqual(applyOperators(items,"allintitle:sri lanka cricket").map(x=>x.url),["https://srilankacricket.lk/"]);
  assert.deepEqual(applyOperators(items,"allinurl:pol sambol").map(x=>x.url),["https://islandsmile.org/pol-sambol"]);
  assert.deepEqual(applyOperators(items,"allintext:coconut sambol").map(x=>x.url),["https://islandsmile.org/pol-sambol"]);
  assert.equal(parseOperators("allintitle:sri lanka cricket").rest,"sri lanka cricket");
  assert.ok(qvOps("kiribath OR pol sambol recipe").some(x=>x.includes("kiribath")));
  assert.ok(qvOps("kiribath OR pol sambol recipe").some(x=>x.includes("pol sambol")));
  assert.ok(!qvOps("kiribath OR pol sambol recipe").some(x=>/\bOR\b/.test(x)));
  assert.ok(isRelevant(items[0],"kiribath OR pol sambol recipe"));
  assert.ok(isRelevant(items[1],"kiribath OR pol sambol recipe"));
  assert.equal(isRelevant(items[2],"kiribath OR pol sambol recipe"),false);
  const food=curatedFoodResults("kiribath OR pol sambol recipe");
  assert.equal(food.length,4); assert.ok(food.some(x=>x.title.startsWith("Kiribath"))); assert.ok(food.some(x=>x.title.startsWith("Pol Sambol")));
});
console.log("operators-or-allin "+n+" passed");
const { normalizeQuery: nq2 } = await import("./searchEntireWeb.js");
t("OR survives normalize + curated strips operators",()=>{
  assert.equal(nq2("Kiribath OR Pol Sambol"),"kiribath OR pol sambol");
  assert.equal(nq2("kiribath | pol sambol"),"kiribath OR pol sambol");
  assert.equal(nq2("kiribath or pol sambol"),"kiribath or pol sambol");
  assert.equal(parseOperators(nq2("kiribath OR pol sambol")).orGroups.length,2);
  assert.ok(curatedFoodResults("allinurl:pol sambol")[0].title.startsWith("Pol Sambol"));
});
console.log("operators-or-normalize "+n+" passed");
// Overall robot run 8: number range .. / AROUND(n) / date title-year
t("operators range + around + date-year",()=>{
  const items=[
    {title:"Mobile phones Rs 40,000 - 60,000 in Sri Lanka",url:"https://daraz.lk/smartphones",snippet:"phones"},
    {title:"Mobile phones under Rs 20,000",url:"https://ikman.lk/phones",snippet:"cheap"},
    {title:"2011 Cricket World Cup final",url:"https://en.wikipedia.org/wiki/2011_Cricket_World_Cup",snippet:"Sri Lanka vs India"},
    {title:"Sri Lanka Cricket official",url:"https://srilankacricket.lk/",snippet:"team news fixtures"},
    {title:"Cricket news from around the world of sport in Sri Lanka today",url:"https://news.lk/x",snippet:"report"}];
  assert.deepEqual(parseOperators("phone price 40000..60000 sri lanka").range,{lo:40000,hi:60000});
  assert.equal(parseOperators("phone price 40000..60000 sri lanka").rest,"phone price sri lanka");
  assert.deepEqual(applyOperators(items,"phone 40000..60000").map(x=>x.url),["https://daraz.lk/smartphones"]);
  assert.deepEqual(applyOperators(items,"cricket 2011..2014").map(x=>x.url),["https://en.wikipedia.org/wiki/2011_Cricket_World_Cup"]);
  assert.equal(nq2("Cricket AROUND(3) Sri Lanka"),"cricket AROUND(3) sri lanka");
  assert.equal(parseOperators("cricket around(3) sri").around,null); // lowercase ignored
  const ar=applyOperators(items,"cricket AROUND(3) sri lanka").map(x=>x.url);
  assert.ok(ar.includes("https://srilankacricket.lk/"));
  assert.ok(!ar.includes("https://news.lk/x")); // terms far apart
  assert.deepEqual(applyOperators(items,"cricket before:2015").map(x=>x.url),
    ["https://en.wikipedia.org/wiki/2011_Cricket_World_Cup"]); // title year = old content
  assert.ok(qvOps("phone price 40000..60000 sri lanka").some(x=>x.includes("between 40000 and 60000")));
  assert.ok(qvOps("sri lanka cricket before:2015").some(x=>x.includes("2014")));
  const cur=curatedIntentResults("best phone 40000..60000 sri lanka");
  assert.ok(cur.length && cur[0].title.includes("40,000 - 60,000") && !/under Rs 40/.test(cur[0].title));
});
console.log("operators-range-around "+n+" passed");
// Overall robot run 10: wildcard * = one whole word (Google exact-phrase wildcard)
t("operators wildcard",()=>{
  const items=[
    {title:"Best phone in Sri Lanka 2026",url:"https://daraz.lk/best-phone",snippet:"top picks"},
    {title:"Best in Sri Lanka awards",url:"https://news.lk/best",snippet:"winners"},
    {title:"Best phones deals in Sri Lanka",url:"https://ikman.lk/deals",snippet:"offers"},
    {title:"Sri Lanka cricket team news",url:"https://srilankacricket.lk/",snippet:"fixtures"},
    {title:"Sri Lanka team wins",url:"https://news.lk/team",snippet:"match"}];
  assert.equal(nq2('"Best * in Sri Lanka"'),'"best * in sri lanka"'); // * survives normalize
  assert.deepEqual(parseOperators('"best * in sri lanka"').wildcardPhrases,["best * in sri lanka"]);
  assert.deepEqual(parseOperators('"best * in sri lanka"').phrases,[]); // not exact-phrase filter
  assert.equal(parseOperators('"best * in sri lanka"').rest,"best in sri lanka"); // fan-out topic, no *
  assert.deepEqual(applyOperators(items,'"best * in sri lanka"').map(x=>x.url),
    ["https://daraz.lk/best-phone"]); // one word only: not zero, not two
  assert.deepEqual(applyOperators(items,"sri lanka * team").map(x=>x.url),
    ["https://srilankacricket.lk/"]); // unquoted wildcard too
  assert.equal(parseOperators("*").has,false); // bare * = no operator, no crash
  assert.deepEqual(parseOperators("sculpt*").wildcardPhrases,[]); // partial-word star not wildcard
  assert.ok(qvOps('"best * in sri lanka"').every(x=>!x.includes("*"))); // Bing fan-out clean
  assert.ok(qvOps('"best * in sri lanka"').includes('"best" "in sri lanka"')); // quoted-parts pool
  assert.equal(parseOperators("sri lanka * team").wildcardLoose,true);
  assert.ok(applyOperators([{title:"Sri Lanka national cricket team",url:"https://en.wikipedia.org/x",snippet:""}],
    "sri lanka * team").length===1); // unquoted * = one or more words
  assert.equal(correctSpelling("sri lanka * team"),null); // operator query never corrected
});
console.log("operators-wildcard "+n+" passed");

// ai-overview6: meta bullets + question follow-ups without duplication
t("extractive drops meta sentences",()=>{
  const src=overviewSources([
    {title:"A",url:"https://a.com/x",snippet:"Learn about photosynthesis with a definition, diagram, and glossary today."},
    {title:"B",url:"https://b.com/y",snippet:"Photosynthesis turns sunlight water and carbon dioxide into sugar and oxygen."},
  ],6,"photosynthesis");
  const out=extractiveOverview(src);
  assert.ok(!out.includes("Learn about")&&out.includes("sugar and oxygen"),out);
});
t("followups are questions without duplication",()=>{
  assert.ok(overviewFollowups("photosynthesis").filter(x=>x.endsWith("?")).length>=3);
  assert.ok(!overviewFollowups("best phone in sri lanka").some(x=>/in sri lanka.*in sri lanka/i.test(x)));
  assert.ok(overviewFollowups("dengue symptoms treatment").some(x=>x==="How is dengue treated?"));
});
console.log("ai-overview6 "+n+" passed");

const { siteHtml } = await import("./worker.js");
t("site html proxy",()=>{const h=siteHtml(`<html><head><meta http-equiv="Content-Security-Policy" content="frame-ancestors none"><title>Echem</title></head><body><a href="/classes">Classes</a></body></html>`,"https://echem.lk/","https://research.example");assert.ok(h.includes('<base href="https://echem.lk/">'));assert.ok(!/frame-ancestors/.test(h));assert.ok(h.includes("/site?url="));assert.ok(h.includes("Echem"))});
console.log("site ok");

// Robot 3 ranking run 5: today!=news for price, order-free LK official
// aliases, model-price LK shops, thin-pool fan-out
const { curatedFoodResults: cfr5, lkOfficialResults: lor5, curatedIntentResults: cir5, isRelevant: ir5, queryIntent: qi5 } = await import("./searchEntireWeb.js");
t("ranking5 food + official alias meaning match",()=>{
  assert.ok(cfr5("how to make kiribath").some(x=>x.url.includes("hungrylankan.com")));
  assert.equal(lor5("electricity bill check sri lanka")[0].url,"https://www.ceb.lk/");
  assert.equal(lor5("dialog data packages")[0].url,"https://www.dialog.lk/");
  assert.equal(lor5("water bill check sri lanka")[0].url,"https://www.waterboard.lk/");
  assert.ok(lor5("lottery results sri lanka").some(x=>x.url.includes("nlb.lk")));
  assert.equal(lor5("gold price sri lanka today")[0].url,"https://www.goldpricetoday.lk/");
  assert.equal(lor5("best phone sri lanka").length,0);
});
t("ranking5 today price is shopping not news; model price LK shops, no model junk",()=>{
  assert.equal(qi5("gold price sri lanka today"),"");
  assert.equal(qi5("sri lanka news today"),"news");
  assert.equal(qi5("lottery results sri lanka"),"");
  const shops=cir5("samsung galaxy a55 price sri lanka");
  assert.ok(shops[0].url.includes("daraz.lk/catalog")&&shops[0].url.includes("a55"),shops[0].url);
  assert.ok(shops.some(x=>x.url.includes("ikman.lk")));
  assert.ok(!cir5("gold price sri lanka today").some(x=>/adaderana|newsfirst/.test(x.url)));
  assert.equal(ir5({title:"Samsung Galaxy M series",url:"https://en.wikipedia.org/wiki/Samsung_Galaxy_M_series",snippet:"galaxy phones"},"samsung galaxy a55 price sri lanka"),false);
  assert.equal(ir5({title:"Samsung Galaxy A55 price",url:"https://www.daraz.lk/catalog/?q=samsung+galaxy+a55",snippet:"a55"},"samsung galaxy a55 price sri lanka"),true);
  assert.equal(ir5({title:"Daraz Pakistan",url:"https://www.daraz.pk/",snippet:"daraz sri lanka shopping"},"daraz sri lanka"),false);
});
console.log("ranking5 "+n+" passed");

// Entity robot run 5: teacher panel name/type, sibling deferral, image junk
const { peopleAlsoSearchFor, deferSiblingResults, isSiblingResult } = await import("./searchEntireWeb.js");
t("entity5 teacher panel name/type",()=>{
  assert.equal(entityOfQuery("amila dasanayake").name,"Amila Dasanayake");
  assert.match(entityOfQuery("amila dasanayake").type,/Chemistry teacher/);
  assert.equal(entityOfQuery("rwphysics.com").name,"Roshan Wickramaarachchi");
  assert.equal(entityOfQuery("RW Physics").name,"Roshan Wickramaarachchi");
  assert.equal(entityOfQuery("hirosh mendis").name,"Hirosh Mendis");
  assert.ok(peopleAlsoSearchFor(entityOfQuery("amila dasanayake")).some(x=>/Roshan/.test(x)));
  assert.ok(peopleAlsoSearchFor(entityOfQuery("university of colombo")).some(x=>/Peradeniya/.test(x)));
});
t("entity5 sibling deferral deep pool only",()=>{
  const mk=(h,i)=>({title:"Daraz item "+i,url:"https://"+h+"/p"+i,snippet:"daraz",source:"web"});
  const ranked=[mk("daraz.lk",0),mk("daraz.pk",1),mk("daraz.com.np",2),
    ...Array.from({length:10},(_,i)=>mk("shop"+i+".lk",i+3))];
  const out=deferSiblingResults(ranked,"daraz");
  assert.ok(!out.slice(0,10).some(x=>/daraz\.(pk|com)/.test(x.url)));
  assert.equal(out.length,ranked.length);
  const thin=ranked.slice(0,6);
  assert.deepEqual(deferSiblingResults(thin,"daraz"),thin);
  assert.ok(isSiblingResult(entityOfQuery("university of peradeniya"),"https://jfn.ac.lk/"));
  assert.ok(!isSiblingResult(entityOfQuery("daraz"),"https://daraz.lk/shop/x"));
});
t("entity5 panel image junk dropped",()=>{
  const imgs=extractSiteImages(`<meta property="og:image" content="https://www.bw2023.lk/vote4us.png"><img src="/og-default.jpg" width="800"><img src="/team-photo.jpg" width="800" alt="Team">`,"srilankacricket.lk","Sri Lanka Cricket");
  assert.deepEqual(imgs.map(i=>i.thumb),["https://srilankacricket.lk/team-photo.jpg"]);
});
console.log("entity5 "+n+" passed");
// Entity robot run 6: PASF peers, gibberish shop deferral, Google-order blocks
const { isGibberishShop } = await import("./searchEntireWeb.js");
t("entity6 people also search for peers",()=>{
  assert.ok(peopleAlsoSearchFor(entityOfQuery("daraz")).some(x=>/ikman/i.test(x)));
  assert.ok(peopleAlsoSearchFor(entityOfQuery("sri lanka cricket")).length>=3);
  assert.ok(peopleAlsoSearchFor(entityOfQuery("ikman")).some(x=>/daraz/i.test(x)));
  assert.ok(peopleAlsoSearchFor(entityOfQuery("university of colombo")).some(x=>/Peradeniya/.test(x)));
  assert.ok(isSiblingResult(entityOfQuery("daraz"),"https://ikman.lk/"));
  assert.ok(!isSiblingResult(entityOfQuery("daraz"),"https://daraz.lk/shop/british-cosmetics"));
});
t("entity6 gibberish shop deferral",()=>{
  assert.ok(isGibberishShop("https://daraz.lk/shop/pqnokyo2"));
  assert.ok(isGibberishShop("https://daraz.lk/shop/ln1mvc9w"));
  assert.ok(isGibberishShop("https://daraz.lk/shop/qtpjrwuq"));
  assert.ok(!isGibberishShop("https://daraz.lk/shop/british-cosmetics"));
  assert.ok(!isGibberishShop("https://daraz.lk/"));
  const mk=(u,i)=>({title:"Daraz "+i,url:u,snippet:"daraz",source:"official-page"});
  const ranked=[mk("https://daraz.lk/",0),mk("https://daraz.lk/shop/pqnokyo2",1),
    ...Array.from({length:10},(_,i)=>mk("https://daraz.lk/cat"+i,i+2))];
  const out=deferSiblingResults(ranked,"daraz");
  assert.ok(!out.slice(0,10).some(x=>/pqnokyo2/.test(x.url)));
  assert.equal(out.length,ranked.length);
});
console.log("entity6 "+n+" passed");
// Entity robot run 7: official pages stay in Google order for panel entities
// (diversifyHosts was deferring them), panel description nav-junk/curated.
const { panelDescription } = await import("./searchEntireWeb.js");
t("entity7 panel official pages not deferred by host diversity",()=>{
  const mk=(u,src)=>({title:u,url:u,snippet:"university of colombo",source:src});
  const items=[mk("https://cmb.ac.lk/","official-site"),mk("https://cmb.ac.lk/contact-us/","official-page"),
    mk("https://cmb.ac.lk/about-us/","official-page"),mk("https://cmb.ac.lk/certificate/","official-page"),
    mk("https://youtube.com/watch?v=x","youtube"),mk("https://facebook.com/university.colombo","official-social"),
    mk("https://en.wikipedia.org/wiki/University_of_Colombo","wikipedia"),
    ...Array.from({length:4},(_,i)=>mk("https://site"+i+".lk/colombo","bing")),
    ...Array.from({length:5},(_,i)=>mk("https://en.wikipedia.org/wiki/X"+i,"wikipedia"))];
  const r=diversifyHosts(items,"university of colombo");
  assert.deepEqual(r.slice(0,4).map(x=>x.url),items.slice(0,4).map(x=>x.url));
  assert.ok(r.slice(0,10).filter(x=>x.url.includes("wikipedia")).length<=2);
  assert.equal(r.length,items.length);
  const dz=[mk("https://daraz.lk/","official-site"),mk("https://daraz.lk/contact-us/","official-page"),
    mk("https://daraz.lk/about-us/","official-page"),mk("https://daraz.lk/mobile-apps/","official-page"),
    mk("https://facebook.com/Daraz.lk","official-social")];
  assert.deepEqual(diversifyHosts(dz,"daraz").slice(0,4).map(x=>x.url),dz.slice(0,4).map(x=>x.url));
});
t("entity7 panel description clean + curated",()=>{
  assert.ok(!/^login/i.test(panelDescription("Login Welcome To RW LMS Power Of Physics \u201cAll of physics is either impossible or trivial.",entityOfQuery("rwphysics.com"))));
  assert.ok(/oldest institution/i.test(panelDescription("Buddhi Sarvathra Bhrajate",entityOfQuery("university of colombo"))));
  assert.ok(/Premium Online Shopping/i.test(panelDescription("Daraz.lk the Premium Online Shopping Site in Sri Lanka. Shop for Trendy Clothes and Electronics.",entityOfQuery("daraz"))));
});
console.log("entity7 "+n+" passed");


// ai-overview7: canonical duplicate + cited-card reconciliation + meta labels
{
  const { reconcileCitedSources } = await import("./searchEntireWeb.js");
  t("overview dedupes www/non-www + tracking variants",()=>{
    const r=overviewSources([
      {title:"Island Smile",url:"https://islandsmile.org/?s=kiribath",snippet:"Authentic Sri Lankan kiribath recipe, ingredients and cooking tips."},
      {title:"Island Smile",url:"https://www.islandsmile.org/?s=kiribath&utm_source=x",snippet:"Authentic Sri Lankan kiribath recipe, ingredients and cooking tips."},
      {title:"Hungry Lankan",url:"http://hungrylankan.com/?s=kiribath",snippet:"Sri Lankan kiribath recipe with ingredients and step-by-step method."},
    ],6,"how to make kiribath");
    assert.equal(r.length,2,r.map(x=>x.url).join("|"));
  });
  t("displayed sources are only the cited ones, renumbered",()=>{
    const src=overviewSources([
      {title:"A",url:"https://a.com/x",snippet:"Photosynthesis converts sunlight into chemical energy in plants."},
      {title:"B",url:"https://b.com/y",snippet:"Photosynthesis definition formula process diagram explained here."},
      {title:"C",url:"https://c.com/z",snippet:"Photosynthesis is a critical process that makes life possible."},
    ],6,"photosynthesis");
    const rec=reconcileCitedSources("Lead claim. [1]\n\u2022 Second claim. [3]",src);
    assert.equal(rec.sources.length,2);
    assert.deepEqual(rec.sources.map(x=>x.n),[1,2]);
    assert.ok(rec.answer.includes("[2]")&&!rec.answer.includes("[3]"),rec.answer);
    assert.equal(rec.sources[1].host,"c.com");
  });
  t("extractive strips Key points / PDF infographic furniture",()=>{
    const src=overviewSources([
      {title:"CDC",url:"https://cdc.gov/dengue",snippet:"Key points About 1 in 4 people infected with dengue will get sick."},
      {title:"NatGeo",url:"https://natgeo.org/p",snippet:"PDF Photosynthesis Infographic Photosynthesis is a critical process for life."},
    ],6,"dengue photosynthesis");
    const out=extractiveOverview(src);
    assert.ok(!/key points|pdf|infographic/i.test(out),out);
    assert.ok(out.includes("1 in 4 people"),out);
  });
  t("entity followups are questions",()=>{
    const f=overviewFollowups("rwphysics.com");
    assert.ok(f.filter(x=>x.endsWith("?")).length>=3,f.join("|"));
    assert.ok(f.some(x=>x.includes("youtube")),f.join("|"));
  });
  console.log("ai-overview7 "+n+" passed");
}

// echem login: navigational intent promotes student login, PAA junk gate data
const { entityIntent, isIntentPage, extractSiteLinks: esl2 } = await import("./searchEntireWeb.js");
t("echem login intent",()=>{
  assert.equal(entityIntent("echem login")?.key,"login");
  assert.equal(entityIntent("amila dasanayake"),null);
  assert.ok(isIntentPage({title:"Student Login",url:"https://student.echem.lk/student/login"},"echem login"));
  assert.equal(isIntentPage({title:"Echem",url:"https://echem.lk/"},"echem login"),false);
  const r=rankResults([
    {title:"Echem.lk | Amila Dasanayake",url:"https://echem.lk/",snippet:"chemistry",source:"official-site"},
    {title:"2026 Revision | Amila Dasanayake",url:"https://echem.lk/2026_revision/",snippet:"",source:"official-page"},
    {title:"Amila Dasanayake on Facebook",url:"https://facebook.com/AmilaChemistry",snippet:"",source:"official-social"},
    {title:"Instructor Login",url:"https://echem.lk/instructor/login",snippet:"",source:"bing"},
    {title:"Student Login",url:"https://student.echem.lk/student/login",snippet:"",source:"bing"},
  ],"echem login");
  assert.equal(r[0].url,"https://student.echem.lk/student/login");
  assert.equal(r[1].url,"https://echem.lk/instructor/login");
  assert.ok(r.findIndex(x=>x.url.includes("facebook"))>r.findIndex(x=>x.url==="https://echem.lk/"));
  // no intent: homepage still first
  const r2=rankResults([
    {title:"Student Login",url:"https://student.echem.lk/student/login",snippet:"",source:"bing"},
    {title:"Echem.lk | Amila Dasanayake",url:"https://echem.lk/",snippet:"chemistry",source:"official-site"},
  ],"amila dasanayake");
  assert.equal(r2[0].url,"https://echem.lk/");
  const {pages}=esl2(`<a href="https://student.echem.lk/student/login">Login</a><a href="/classes/">Classes</a>`,"echem.lk",true);
  assert.equal(pages[0].url,"https://student.echem.lk/student/login");
});
console.log("echem-login "+n+" passed");

// LK robot run 8: official site first over YouTube; lotteries/Tamil results
const { lkOfficialResults: lk8, curatedIntentResults: cir8, queryIntent: qi8 } = await import("./searchEntireWeb.js");
t("lk8 official curated beats generic youtube",()=>{
  const yt={title:"How to make railway timetables",url:"https://youtube.com/watch?v=x",snippet:"railway timetable",source:"youtube"};
  const off=lk8("railway timetable")[0];
  assert.ok(off.url.includes("railway.gov.lk"));
  assert.equal(rankResults([yt,off],"railway timetable")[0].url,off.url);
  const meteo=lk8("colombo weather forecast")[0];
  assert.ok(meteo.url.includes("meteo.gov.lk"));
  assert.equal(rankResults([{title:"Weather Forecast",url:"https://youtube.com/watch?v=y",snippet:"colombo weather forecast",source:"youtube"},meteo],"colombo weather forecast")[0].url,meteo.url);
  assert.ok(lk8("විදුලි බිල")[0].url.includes("ceb.lk"));
  assert.ok(lk8("දුම්රිය කාලසටහන")[0].url.includes("railway.gov.lk"));
});
t("lk8 lotteries plural + generic utility + foreign guard",()=>{
  assert.equal(qi8("sri lanka lotteries results"),"");
  assert.ok(cir8("sri lanka lotteries results")[0].url.includes("nlb.lk"));
  assert.ok(lk8("electricity bill check")[0].url.includes("ceb.lk"));
  assert.ok(lk8("water bill check")[0].url.includes("waterboard.lk"));
  assert.equal(lk8("electricity bill check india").length,0);
  assert.equal(lk8("train timetable london").length,0);
  assert.equal(lk8("gold price in india").length,0);
});
t("lk8 tamil a/l results pins doenets first",()=>{
  assert.ok(cir8("க.பொ.த உயர்தர பெறுபேறுகள்")[0].url.includes("doenets.lk"));
  assert.ok(cir8("අපොස උසස් පෙළ ප්‍රතිඵල")[0].url.includes("doenets.lk"));
});
console.log("lk-run8 "+n+" passed");

// serp7 reapply: Google date presentation (fleet v18 whole-file reverted #142)
const { tidySnippetDate, relativeTimeLabel, stripTags: stripTags6, parseNewsRss: parseNews6 } = await import("./searchEntireWeb.js");
t("snippet date not duplicated, absolute date ISO",()=>{
  assert.deepEqual(tidySnippetDate("2 days ago · Photosynthesis is the process","2 days ago"),
    {snippet:"Photosynthesis is the process",date:"2 days ago"});
  assert.deepEqual(tidySnippetDate("Sep 15, 2026 · Plants use sunlight","Sep 15, 2026"),
    {snippet:"Plants use sunlight",date:"2026-09-15"});
  assert.deepEqual(tidySnippetDate("3 hours ago — Breaking story text",""),
    {snippet:"Breaking story text",date:"3 hours ago"});
  assert.deepEqual(tidySnippetDate("15 Sep 2026 - Plants use sunlight",""),
    {snippet:"Plants use sunlight",date:"2026-09-15"});
  assert.deepEqual(tidySnippetDate("In 2026 · a year of physics",""),
    {snippet:"In 2026 · a year of physics",date:""});
  const r=parseBingHtml(`<li class="b_algo"><h2><a href="https://example.com/p">Photosynthesis</a></h2><div class="b_caption"><p><span class="news_dt">2 days ago</span> · Green plants convert light</p></div></li>`);
  assert.equal(r[0].date,"2 days ago"); assert.ok(!r[0].snippet.includes("2 days ago"),r[0].snippet);
});
t("news relative time, no raw GMT, no markup snippet",()=>{
  const now=Date.parse("Sun, 20 Dec 2026 17:02:00 GMT");
  assert.equal(relativeTimeLabel("Sun, 20 Dec 2026 16:11:05 GMT",now),"50 minutes ago");
  assert.equal(relativeTimeLabel("Sun, 20 Dec 2026 15:02:00 GMT",now),"2 hours ago");
  assert.equal(relativeTimeLabel("Sat, 19 Dec 2026 17:02:00 GMT",now),"1 day ago");
  assert.equal(relativeTimeLabel("Mon, 01 Dec 2026 10:00:00 GMT",now),"Dec 1, 2026");
  const r=parseNews6(`<item><title>ETCA talks resume</title><link>https://example.lk/a</link><description>&lt;a href="https://news.google.com/rss/articles/CBMi"&gt;ETCA talks&lt;/a&gt;</description><pubDate>Sun, 20 Dec 2026 15:59:57 GMT</pubDate></item>`);
  assert.ok(!/href=|<a /.test(r[0].snippet),r[0].snippet);
  assert.ok(/minutes? ago|hours? ago|days? ago/.test(r[0].age),r[0].age);
  assert.equal(stripTags6("&lt;b&gt;Bold &amp;amp; bright&lt;/b&gt;"),"Bold & bright");
});
console.log("serp7-reapply "+n+" passed");

// ai-overview9: facet coverage (definition once, symptoms/prevention),
// food follow-ups + fan-out, card snippet furniture/truncation
const { isFoodQuery } = await import("./searchEntireWeb.js");
t("overview facet coverage: dengue definition once + symptoms + prevention",()=>{
  const src=overviewSources([
    {title:"Dengue fever",url:"https://en.wikipedia.org/wiki/Dengue_fever",snippet:"Dengue fever is a mosquito-borne disease caused by dengue virus. Most cases result in either no or mild symptoms. Symptoms typically begin 3 to 14 days after infection. They may include a high fever, headache, vomiting, muscle and joint pains, and a characteristic skin rash."},
    {title:"Dengue | CDC",url:"https://cdc.gov/dengue/index.html",snippet:"Use repellent, control mosquitoes, and take steps to prevent mosquito bites that spread dengue."},
    {title:"Dengue Fever",url:"https://my.clevelandclinic.org/health/diseases/17753-dengue-fever",snippet:"Dengue fever is an illness spread by the bite of a mosquito infected with one of four dengue viruses."},
    {title:"Dengue fever",url:"https://mayoclinic.org/diseases-conditions/dengue-fever/syc-1",snippet:"Dengue fever is an illness from mosquito bites that happen in tropical and subtropical areas of the world."},
  ],6,"dengue");
  const out=extractiveOverview(src);
  assert.ok(out.includes("high fever, headache"), out);
  assert.ok(out.includes("prevent mosquito bites"), out);
  assert.ok(!out.includes("Cleveland")&&!out.includes("illness spread")&&!out.includes("illness from mosquito"), out);
  assert.equal((out.match(/\[1\]/g)||[]).length,1,out);
});
t("food follow-ups + fan-out, no how-does-it-work",()=>{
  assert.ok(isFoodQuery("kiribath")&&!isFoodQuery("photosynthesis"));
  const f=overviewFollowups("kiribath");
  assert.ok(f.some(x=>x.includes("ingredients"))&&f.some(x=>x.includes("step by step")), f.join("|"));
  assert.ok(!f.some(x=>x.includes("How does kiribath work")), f.join("|"));
  assert.ok(overviewFollowups("how to make kiribath").some(x=>x.includes("mistakes")));
  assert.deepEqual(fanOutQueries("kiribath"),["kiribath recipe ingredients","how to make kiribath"]);
});
t("curated stub is not a bullet; card snippet cleaned + not mid-word",()=>{
  const src=overviewSources([
    {title:"Kiribath",url:"https://en.wikipedia.org/wiki/Kiribath",snippet:"Kiribath is a traditional Sri Lankan dish made from rice. It is prepared by cooking rice with coconut milk, hence this name."},
    {title:"Kiribath recipe | Hungry Lankan",url:"https://hungrylankan.com/?s=kiribath",snippet:"Sri Lankan kiribath recipe with ingredients and step-by-step method — Hungry Lankan."},
  ],6,"kiribath");
  const out=extractiveOverview(src);
  assert.ok(out.includes("coconut milk")&&!out.includes("Hungry Lankan"), out);
  const card=overviewSources([
    {title:"Photosynthesis",url:"https://education.nationalgeographic.org/resource/photosynthesis-infographic/",snippet:"PDF Photosynthesis Infographic Photosynthesis is a critical process that makes life on Earth possible. National"},
  ],6,"photosynthesis");
  assert.ok(card[0].snippet.startsWith("Photosynthesis is a critical"), card[0].snippet);
});
console.log("ai-overview9 "+n+" passed");

// Media run 6: Images host diversity + Videos channel name + News thumb/source
const { diversifyImages, channelFromSnippet, parseNewsRss: parseNewsRss6 } = await import("./searchEntireWeb.js");
t("images diversify: one host cannot fill first screen, entity exempt",()=>{
  const mk=(h,i)=>({title:h+i,url:`https://${h}/p${i}`,thumb:`https://${h}/i${i}.jpg`});
  const pool=[...Array(8)].map((_,i)=>mk("srilankacricket.lk",i))
    .concat([...Array(4)].map((_,i)=>mk("cricbuzz.com",i)))
    .concat([mk("en.wikipedia.org",1),mk("dailymirror.lk",1),mk("commons.wikimedia.org",1),mk("news.lk",1),mk("adaderana.lk",1),mk("hirunews.lk",1),mk("espncricinfo.com",1),mk("icc-cricket.com",1),mk("newswire.lk",1),mk("thepapare.com",1)]);
  const out=diversifyImages(pool,"sri lanka cricket");
  assert.equal(out.length,pool.length);
  const top12=out.slice(0,12);
  assert.ok(top12.filter(x=>x.url.includes("srilankacricket")).length<=2);
  assert.ok(top12.some(x=>x.url.includes("dailymirror")));
  const ent=[...Array(6)].map((_,i)=>mk("rwphysics.com",i));
  assert.deepEqual(diversifyImages(ent,"rwphysics.com"),ent);
});
t("video channel recovered from snippet, junk rejected",()=>{
  assert.equal(channelFromSnippet("Sri Lanka Cricket · YouTube · Streamed 4h ago","LIVE ODI"),"Sri Lanka Cricket");
  assert.equal(channelFromSnippet("YouTube · Echem.lk · 2 days ago","Amila class"),"Echem.lk");
  assert.equal(channelFromSnippet("Watch the full lesson by RW Physics · 1.2M views","Physics"),"RW Physics");
  assert.equal(channelFromSnippet("YouTube","Some title"),"");
  assert.equal(channelFromSnippet("3 days ago · YouTube","Some title"),"");
});
t("news rss: itunes/image thumbs + publisher source tag",()=>{
  const xml=`<rss><channel><item><title>Story one</title><link>https://bbc.com/a</link><source url="https://www.bbc.com">BBC News</source><itunes:image href="https://img.example/a.jpg"/><pubDate>Sun, 20 Dec 2026 10:00:00 GMT</pubDate></item><item><title>Story two</title><link>https://news.lk/b</link><image><url>https://img.example/b.jpg</url></image><pubDate>Sun, 20 Dec 2026 09:00:00 GMT</pubDate></item></channel></rss>`;
  const r=parseNewsRss6(xml,"Google News");
  assert.equal(r[0].thumb,"https://img.example/a.jpg"); assert.equal(r[0].source,"BBC News");
  assert.equal(r[1].thumb,"https://img.example/b.jpg");
});
console.log("media6 "+n+" passed");

// AI Overview run 10: furniture claims out, symptom list leads symptoms query
t("overview10: primer/et-al furniture never a bullet, Read more off cards",()=>{
  const src=overviewSources([
    {title:"Dengue fever",url:"https://en.wikipedia.org/wiki/Dengue_fever",snippet:"Dengue fever is a mosquito-borne disease caused by dengue virus. They may include a high fever, headache, vomiting, muscle and joint pains, and a characteristic skin rash."},
    {title:"Dengue virus infection",url:"https://nature.com/articles/x",snippet:"Dengue is an acute febrile disease caused by the Aedes mosquito-borne dengue viruses. In this Primer, Ooi et al. Read more"},
    {title:"Symptoms of Dengue",url:"https://cdc.gov/dengue/signs-symptoms/index.html",snippet:"Symptoms of dengue can become severe within a few hours. Severe dengue is a medical emergency. Read more"},
  ],6,"dengue");
  const out=extractiveOverview(src,4,"dengue");
  assert.ok(!/Primer|et al|Read more/i.test(out), out);
  assert.ok(src.every(x=>!/read more/i.test(x.snippet)), JSON.stringify(src));
  assert.ok(out.includes("high fever, headache"), out);
});
t("overview10: symptoms query leads with symptom list, not a statistic",()=>{
  const src=overviewSources([
    {title:"Symptoms of Dengue and Testing",url:"https://cdc.gov/dengue/signs-symptoms/index.html",snippet:"About 1 in 4 people infected with dengue will get sick. Symptoms typically begin 3 to 14 days after infection."},
    {title:"Dengue fever",url:"https://en.wikipedia.org/wiki/Dengue_fever",snippet:"Dengue fever is a mosquito-borne disease caused by dengue virus. They may include a high fever, headache, vomiting, muscle and joint pains, and a characteristic skin rash."},
    {title:"Dengue fever symptoms",url:"https://mayoclinic.org/dengue",snippet:"Mild dengue fever causes a high fever and flu-like symptoms. Most people recover within a week or so."},
  ],6,"dengue symptoms");
  const out=extractiveOverview(src,4,"dengue symptoms");
  assert.ok(out.split("\n")[0].includes("high fever, headache"), out);
});
t("overview10: bare topic follow-ups do not re-ask the definition",()=>{
  const f=overviewFollowups("photosynthesis");
  assert.ok(!f.some(x=>x==="What is photosynthesis?"), JSON.stringify(f));
  assert.ok(f.filter(x=>x.endsWith("?")).length>=3, JSON.stringify(f));
});
console.log("ai-overview10 "+n+" passed");

// restore lk9: fleet whole-file push reverted LK9 teacher directory
// LK robot run 9: meteo/z-score official aliases + subject-teacher directory
const { lkTeacherResults } = await import("./searchEntireWeb.js");
t("lk9 meteo + z score official first",()=>{
  assert.ok(lkOfficialResults("meteo sri lanka")[0].url.includes("meteo.gov.lk"));
  assert.ok(lkOfficialResults("sri lanka meteo")[0].url.includes("meteo.gov.lk"));
  assert.ok(lkOfficialResults("කාලගුණ දෙපාර්තමේන්තුව")[0].url.includes("meteo.gov.lk"));
  assert.ok(lkOfficialResults("z score sri lanka")[0].url.includes("ugc.ac.lk"));
  assert.ok(lkOfficialResults("z-score sri lanka 2025")[0].url.includes("ugc.ac.lk"));
  assert.equal(lkOfficialResults("meteo italia").length,0);
  assert.equal(lkOfficialResults("z score calculator").length,0);
});
t("lk9 subject teacher directory, teacher site first",()=>{
  assert.ok(lkTeacherResults("physics teacher sri lanka")[0].url.includes("rwphysics.com"));
  assert.ok(lkTeacherResults("best chemistry teacher sri lanka")[0].url.includes("echem.lk"));
  assert.ok(lkTeacherResults("maths classes sri lanka")[0].url.includes("vertexaca.lk"));
  assert.ok(lkTeacherResults("භෞතික විද්‍යා ගුරුවරයා").length>=1);
  assert.ok(curatedIntentResults("physics teacher sri lanka")[0].url.includes("rwphysics.com"));
  assert.equal(lkTeacherResults("physics past papers sri lanka").length,0);
  assert.equal(lkTeacherResults("physics teacher india").length,0);
  assert.ok(lkTeacherResults("biology teacher sri lanka")[0].url.includes("panthi.lk"));
  assert.equal(lkTeacherResults("rwphysics.com").length,0);
});
console.log("lk-run9 "+n+" passed");

// ranking6 (robot 3 run 6): foreign utility junk sink, shops above
// YouTube on price intent, budget category shopping beyond phones.
const { curatedIntentResults: curated6 } = await import("./searchEntireWeb.js");
t("ranking6 foreign utility junk sinks below LK official",()=>{
  const r=rankResults([
    {title:"how to check electricity bill online on mobile in pakistan 2024",url:"https://youtube.com/watch?v=x",snippet:"pesco fesco bijli",source:"youtube"},
    {title:"Ceylon Electricity Board | CEB Sri Lanka",url:"https://www.ceb.lk/",snippet:"electricity bills Sri Lanka",source:"curated-lk"},
    {title:"Average Electric Bill in Dallas, TX",url:"https://powerwizard.com/electricity-costs/tx/dallas/",snippet:"electricity bill dallas texas",source:"web"},
  ],"electricity bill check");
  assert.equal(r[0].url,"https://www.ceb.lk/");
  assert.ok(!r.some(x=>x.url.includes("youtube")), r.map(x=>x.url).join("|")); // ranking7: pakistan junk dropped
  const lot=rankResults([
    {title:"Pennsylvania (PA) Lottery Results",url:"https://lotterypost.com/results/pa",snippet:"lottery results pennsylvania",source:"web"},
    {title:"SLAS Open Exam Results 2021",url:"https://notes.lk/slas-open-exam-results",snippet:"exam results",source:"web"},
    {title:"National Lotteries Board Sri Lanka | Lottery Results",url:"https://www.nlb.lk/results",snippet:"lottery results sri lanka",source:"curated-lk"},
  ],"lottery results sri lanka");
  assert.equal(lot[0].url,"https://www.nlb.lk/results");
  assert.equal(lot[lot.length-1].url.includes("lotterypost")||lot[lot.length-1].url.includes("notes.lk"),true);
  // explicit foreign query untouched: no LK utility sink
  const pk=rankResults([
    {title:"Pakistan electricity bill check pesco",url:"https://example.pk/bill",snippet:"pakistan electricity bill",source:"web"},
    {title:"Random page",url:"https://example.com/",snippet:"electricity",source:"web"},
  ],"electricity bill check pakistan");
  assert.equal(pk[0].url,"https://example.pk/bill");
});
t("ranking6 price intent: LK shops above YouTube review",()=>{
  const r=rankResults([
    {title:"Samsung Galaxy A55 5G Review Price",url:"https://youtube.com/watch?v=y",snippet:"samsung galaxy a55 price",source:"youtube"},
    {title:"Samsung Galaxy A55 price in Sri Lanka | Daraz.lk",url:"https://www.daraz.lk/catalog/?q=samsung%20galaxy%20a55",snippet:"samsung galaxy a55 price sri lanka",source:"curated-lk"},
    {title:"Samsung Galaxy A55 for sale in Sri Lanka | ikman.lk",url:"https://ikman.lk/en/ads/sri-lanka/mobile-phones?query=a55",snippet:"samsung galaxy a55 sri lanka",source:"curated-lk"},
  ],"samsung galaxy a55 price sri lanka");
  assert.ok(r[0].url.includes("daraz.lk"), r.map(x=>x.url).join("|"));
  assert.ok(r.findIndex(x=>x.url.includes("ikman"))<r.findIndex(x=>x.url.includes("youtube")));
});
t("ranking6 budget laptop/tv shopping curated LK shops",()=>{
  const lap=curated6("best laptop under 200000 sri lanka");
  assert.ok(lap.length>=3 && lap[0].url.includes("daraz.lk") && /laptop/i.test(lap[0].title), JSON.stringify(lap));
  assert.ok(lap.some(x=>x.url.includes("ikman.lk")));
  const tv=curated6("best tv under 100000 sri lanka");
  assert.ok(tv.length>=3 && /tv/i.test(tv[0].title), JSON.stringify(tv));
  // phone budget unchanged
  assert.ok(curated6("best phone under 50000 sri lanka")[0].url.includes("daraz.lk/smartphones"));
});
console.log("ranking6 "+n+" passed");
// ranking7 (robot 3 run 7): foreign junk dropped on LK utility lookups,
// official first for reload/bill/passport-renewal, DLB second lottery.
t("ranking7 foreign junk dropped, LK rows kept, explicit foreign kept",()=>{
  const lot=rankResults([
    {title:"Lottery Results | Lottery Post",url:"https://lotterypost.com/results",snippet:"lottery results",source:"web"},
    {title:"National Lotteries Board Sri Lanka | Lottery Results",url:"https://www.nlb.lk/results",snippet:"lottery results sri lanka",source:"curated-lk"},
    {title:"Lottery USA : Lottery Numbers, Results",url:"https://lotteryusa.com/",snippet:"lottery usa results",source:"web"},
    {title:"Sri Lanka lottery results today Ada Derana",url:"https://adaderana.lk/lottery",snippet:"sri lanka lottery results",source:"web"},
  ],"lottery results sri lanka");
  assert.equal(lot[0].url,"https://www.nlb.lk/results");
  assert.ok(!lot.some(x=>/lotterypost|lotteryusa/.test(x.url)), lot.map(x=>x.url).join("|"));
  assert.ok(lot.some(x=>x.url.includes("adaderana.lk")));
  const pp=rankResults([
    {title:"U.S. Passports - Travel",url:"https://travel.state.gov/content/travel/en/passports.html",snippet:"u.s. passports",source:"web"},
    {title:"Department of Immigration & Emigration Sri Lanka | Passport",url:"https://www.immigration.gov.lk/",snippet:"passport sri lanka",source:"curated-lk"},
    {title:"Sri Lankan passport",url:"https://en.wikipedia.org/wiki/Sri_Lankan_passport",snippet:"sri lankan passport",source:"wikipedia"},
  ],"passport sri lanka");
  assert.equal(pp[0].url,"https://www.immigration.gov.lk/");
  assert.ok(!pp.some(x=>x.url.includes("state.gov")), pp.map(x=>x.url).join("|"));
  assert.ok(pp.some(x=>x.url.includes("wikipedia")));
  const vs=rankResults([
    {title:"Visa Inc. - Wikipedia",url:"https://en.wikipedia.org/wiki/Visa_Inc.",snippet:"visa inc payment",source:"web"},
    {title:"Sri Lanka ETA | Electronic Travel Authorization",url:"https://www.eta.gov.lk/",snippet:"sri lanka visa eta",source:"curated-lk"},
    {title:"Apply for a U.S. Visa",url:"https://www.ustraveldocs.com/lk/",snippet:"us visa sri lanka",source:"web"},
  ],"us visa sri lanka");
  assert.ok(vs.some(x=>x.url.includes("ustraveldocs")), vs.map(x=>x.url).join("|")); // explicit US intent kept
  const ck=rankResults([
    {title:"Cricket Wireless | Unlimited Phone Plans",url:"https://www.cricketwireless.com/",snippet:"cricket wireless phone plans",source:"web"},
    {title:"Sri Lanka Cricket | Official Website",url:"https://srilankacricket.lk/",snippet:"sri lanka cricket",source:"curated-lk"},
  ],"crickett sri lanka");
  assert.ok(!ck.some(x=>x.url.includes("cricketwireless")), ck.map(x=>x.url).join("|"));
  assert.equal(ck[0].url,"https://srilankacricket.lk/");
});
t("ranking7 official aliases: reload/bill/passport renewal/DLB",()=>{
  assert.ok(lkOfficialResults("dialog reload")[0].url.includes("dialog.lk"));
  assert.ok(lkOfficialResults("mobitel reload")[0].url.includes("sltmobitel.lk"));
  assert.ok(lkOfficialResults("slt bill")[0].url.includes("slt.lk"));
  assert.ok(lkOfficialResults("passport renewal")[0].url.includes("immigration.gov.lk"));
  assert.equal(lkOfficialResults("indian passport renewal").length,0);
  const lot=lkOfficialResults("lottery results sri lanka");
  assert.ok(lot[0].url.includes("nlb.lk") && lot.some(x=>x.url.includes("dlb.lk")), JSON.stringify(lot));
});
console.log("ranking7 "+n+" passed");

// AI Overview run 11: intent fan-out + warning-sign/method lead.
// Live before: "dengue warning signs" = "About 1 in 4 people..." stat,
// follow-up "What causes dengue warning signs?"; "how to make
// kiribath" = definition only; "photosynthesis" = 2 sources, no fan.
t("overview11 intent fan-out: warning signs, cook, sensitive + bare topic",()=>{
  assert.ok(fanOutQueries("dengue warning signs").some(x=>x.includes("severe symptoms")));
  assert.ok(fanOutQueries("dengue warning signs").some(x=>x.includes("seek medical care")));
  assert.ok(fanOutQueries("dengue symptoms").some(x=>x.includes("warning signs")));
  assert.deepEqual(fanOutQueries("how to make kiribath"),["kiribath recipe ingredients","how to make kiribath steps"]);
  assert.deepEqual(fanOutQueries("dengue"),["dengue symptoms","dengue prevention"]);
  assert.ok(fanOutQueries("photosynthesis").some(x=>x.includes("explained")));
  assert.deepEqual(fanOutQueries("rwphysics.com"),[]); // entity: no fan, unchanged
});
t("overview11 warning-signs query leads with severe signs, not a stat",()=>{
  const src=overviewSources([
    {title:"Symptoms of Dengue and Testing",url:"https://cdc.gov/dengue/signs-symptoms/index.html",snippet:"About 1 in 4 people infected with dengue will get sick. Warning signs of severe dengue include abdominal pain, persistent vomiting and bleeding from the gums. Severe dengue is a medical emergency."},
    {title:"Dengue fever",url:"https://en.wikipedia.org/wiki/Dengue_fever",snippet:"Dengue fever is a mosquito-borne disease caused by dengue virus. They may include a high fever, headache, vomiting, muscle and joint pains, and a characteristic skin rash."},
  ],6,"dengue warning signs");
  const out=extractiveOverview(src,4,"dengue warning signs");
  assert.ok(!out.split("\n")[0].includes("1 in 4"), out);
  assert.ok(/abdominal pain|medical emergency/.test(out.split("\n")[0]), out);
  const f=overviewFollowups("dengue warning signs");
  assert.ok(!f.some(x=>x.includes("causes dengue warning")), f.join("|"));
  assert.ok(f.some(x=>x.includes("hospital for dengue")), f.join("|"));
});
t("overview11 how-to-cook leads with method, not definition",()=>{
  const src=overviewSources([
    {title:"Kiribath",url:"https://en.wikipedia.org/wiki/Kiribath",snippet:"Kiribath is a traditional Sri Lankan dish made from rice. It is prepared by cooking rice with coconut milk, hence this name."},
    {title:"Kiribath recipe",url:"https://islandsmile.org/kiribath-recipe/",snippet:"To make kiribath, wash the rice and cook it with water until soft. Then stir in thick coconut milk and salt, simmer on low heat, and serve hot with lunu miris."},
  ],6,"how to make kiribath");
  const out=extractiveOverview(src,4,"how to make kiribath");
  assert.ok(/cook it with water|stir in thick coconut milk/.test(out.split("\n")[0]), out);
});
console.log("ai-overview11 "+n+" passed");

// AI Overview run 11b: passage grounding + stat never a bullet.
// Snippet heads truncate before the warning-sign list, so the worker
// reads the source page; overviewPassage picks the answering sentences.
const { overviewPassage } = await import("./searchEntireWeb.js");
t("overview11b passage picks warning-sign sentences from page text",()=>{
  const page="Dengue is spread by mosquitoes. About 1 in 4 people infected will get sick. Warning signs of severe dengue include abdominal pain, persistent vomiting, and bleeding from the nose or gums. Severe dengue is a medical emergency and needs hospital care. Read more about our cookie privacy policy here today.";
  const out=overviewPassage(page,"dengue warning signs");
  assert.ok(out.includes("abdominal pain"), out);
  assert.ok(!out.includes("1 in 4")&&!/cookie/i.test(out), out);
  const recipe=overviewPassage("Kiribath is a traditional dish. Wash the rice, add water and cook until soft, then stir in thick coconut milk and simmer. Serve hot with lunu miris.","how to make kiribath");
  assert.ok(/stir in thick coconut milk/.test(recipe), recipe);
});
t("overview11b stat sentence is never a bullet",()=>{
  const src=overviewSources([
    {title:"Dengue fever",url:"https://en.wikipedia.org/wiki/Dengue_fever",snippet:"Dengue fever is a mosquito-borne disease caused by dengue virus. They may include a high fever, headache, vomiting, muscle and joint pains, and a characteristic skin rash."},
    {title:"Symptoms of Dengue",url:"https://cdc.gov/dengue/signs-symptoms/index.html",snippet:"About 1 in 4 people infected with dengue will get sick. Use repellent and control mosquitoes to prevent dengue bites."},
  ],6,"dengue");
  const out=extractiveOverview(src,4,"dengue");
  assert.ok(!out.includes("1 in 4"), out);
  assert.ok(out.includes("prevent dengue bites"), out);
});
console.log("ai-overview11b "+n+" passed");

// media7 (robot 6 run 7): news thumb og:image backfill, video completeness rank
const { backfillNewsThumbs, rankVideos: rankVideos7, parseOgImage: parseOg7 } = await import("./searchEntireWeb.js");
const media7Items=await (async()=>{
  const items=[
    {title:"A",url:"https://adaderana.lk/news/1",thumb:""},
    {title:"B",url:"https://www.bbc.com/sinhala/articles/x",thumb:""},
    {title:"C",url:"https://news.google.com/rss/articles/CBMi",thumb:""},
    {title:"D",url:"https://newswire.lk/y",thumb:"https://img.example/d.jpg"},
    {title:"E",url:"https://adaderana.lk/news/2",thumb:""},
  ];
  const pages={"https://adaderana.lk/news/1":"https://media.adaderana.lk/a.jpg",
    "https://www.bbc.com/sinhala/articles/x":"https://ichef.bbci.co.uk/b.jpg",
    "https://adaderana.lk/news/2":"https://media.adaderana.lk/a.jpg"};
  const out=await backfillNewsThumbs(items, async(u)=>pages[u]||"");
  assert.equal(out[0].thumb,"https://media.adaderana.lk/a.jpg");
  assert.equal(out[1].thumb,"https://ichef.bbci.co.uk/b.jpg");
  assert.equal(out[2].thumb,""); // google redirector never fetched
  assert.equal(out[3].thumb,"https://img.example/d.jpg");
  assert.equal(out[4].thumb,""); // repeated publisher default not duplicated
  return out;
})();
t("media7 news thumbs backfilled from article og:image, redirectors skipped",()=>{
  assert.equal(media7Items[0].thumb,"https://media.adaderana.lk/a.jpg");
  assert.equal(media7Items[2].thumb,"");
});
t("media7 og parser accepts twitter:image",()=>{
  assert.equal(parseOg7('<meta name="twitter:image" content="https://x.lk/t.jpg">',"https://x.lk/a"),"https://x.lk/t.jpg");
});
t("media7 videos: complete rows above bare rows, trusted first",()=>{
  const bare={title:"අලියා song",url:"https://www.youtube.com/watch?v=aaaaaaaaaaa",channel:"YouTube"};
  const full={title:"අලියා documentary",url:"https://www.youtube.com/watch?v=bbbbbbbbbbb",channel:"Derana",duration:"12:30",date:"2026-12-19T00:00:00Z"};
  const out=rankVideos7([bare,full],"අලියා");
  assert.equal(out[0].url,full.url);
  const trusted=new Set(["aaaaaaaaaaa"]);
  assert.equal(rankVideos7([full,bare],"අලියා",trusted)[0].url,bare.url);
});
console.log("media7 "+n+" passed");

t("lk9b teacher curated beats generic youtube in rank",()=>{
  const r=rankResults([
    {title:"When a physics teacher knows his stuff",url:"https://youtube.com/watch?v=x",snippet:"physics teacher sri lanka",source:"youtube"},
    {title:"RW PHYSICS | Roshan Wickramaarachchi — A/L Physics Classes",url:"https://rwphysics.com/",snippet:"A/L Physics classes Sri Lanka",source:"curated-lk"},
  ],"physics teacher sri lanka");
  assert.ok(r[0].url.includes("rwphysics.com"), r.map(x=>x.url).join("|"));
  assert.ok(lkOfficialResults("cut off marks sri lanka")[0].url.includes("ugc.ac.lk"));
});
console.log("lk-run9b "+n+" passed");

// ranking6b: no-LK-signal foreign filler sinks on LK utility lookups
t("ranking6b saudi/lotterypost/durham junk sinks, LK youtube kept",()=>{
  const r=rankResults([
    {title:"How To Check Saudi Electric Bill",url:"https://youtube.com/watch?v=s",snippet:"saudi electric bill check",source:"youtube"},
    {title:"Ceylon Electricity Board | CEB Sri Lanka",url:"https://www.ceb.lk/",snippet:"electricity bill sri lanka",source:"curated-lk"},
    {title:"How to check electricity bill online Sri Lanka CEB",url:"https://youtube.com/watch?v=l",snippet:"ceb electricity bill sri lanka sinhala",source:"youtube"},
  ],"electricity bill check");
  assert.equal(r[0].url,"https://www.ceb.lk/");
  assert.ok(r.some(x=>x.url.includes("v=l")) && !r.some(x=>x.url.includes("v=s")), r.map(x=>x.url).join("|")); // ranking7: saudi junk dropped, LK kept
  const lot=rankResults([
    {title:"Lottery Post",url:"https://lotterypost.com/",snippet:"lottery results",source:"web"},
    {title:"National Lotteries Board Sri Lanka | Lottery Results",url:"https://www.nlb.lk/results",snippet:"lottery results sri lanka",source:"curated-lk"},
    {title:"Sri Lanka lottery results today Ada Derana",url:"https://adaderana.lk/lottery",snippet:"sri lanka lottery results",source:"web"},
  ],"lottery results sri lanka");
  assert.equal(lot[0].url,"https://www.nlb.lk/results");
  assert.ok(!lot.some(x=>x.url.includes("lotterypost")), lot.map(x=>x.url).join("|")); // ranking7: dropped, not sunk
});
console.log("ranking6b "+n+" passed");
console.log("ranking6b "+n+" passed");
// Anuradha Perera physics login: ap.lk entity, sign-in intent page first
const { entityOfQuery: eoqAp } = await import("./searchEntireWeb.js");
t("anuradha perera physics login entity",()=>{
  assert.equal(eoqAp("anuradha perera physics login")?.dom,"ap.lk");
  assert.equal(entityIntent("anuradha perera physics login")?.key,"login");
  assert.ok(isIntentPage({title:"Sign in",url:"https://ap.lk/sign-in"},"anuradha perera physics login"));
  const links=esl2('<a href="https://ap.lk/sign-in">Sign in</a><a href="https://ap.lk/classes">Classes</a>',"ap.lk",true);
  assert.equal(links.pages[0].url,"https://ap.lk/sign-in");
});
console.log(n+" passed total");

// AI Overview run 12: asked-facet lead/passage/fan-out + follow-up
// grammar + geo gate. Live before: "dengue prevention" and "kiribath
// ingredients" led with the definition, "how does photosynthesis
// work" follow-ups read "What do I need to how does...?", prevention
// follow-up re-asked prevention, US-traveller bullets could ground.
t("overview12 prevention query leads with prevention, fans to prevention",()=>{
  assert.ok(fanOutQueries("dengue prevention").some(x=>x.includes("prevention tips")));
  assert.ok(!fanOutQueries("dengue prevention").some(x=>x.includes("warning signs")));
  assert.ok(fanOutQueries("dengue treatment").some(x=>x.includes("treatment")));
  const src=overviewSources([
    {title:"Dengue Fever",url:"https://my.clevelandclinic.org/health/diseases/dengue",snippet:"Dengue fever is an illness spread by the bite of a mosquito infected with dengue virus. Use repellent, control mosquitoes, and remove standing water to prevent dengue bites."},
    {title:"Dengue",url:"https://who.int/health-topics/dengue",snippet:"Dengue is a self-limiting febrile illness with symptoms ranging from mild to severe."},
  ],6,"dengue prevention");
  const out=extractiveOverview(src,4,"dengue prevention");
  assert.ok(/repellent|standing water/.test(out.split("\n")[0]), out);
  const f=overviewFollowups("dengue prevention");
  assert.ok(!f.some(x=>x.includes("be prevented")), f.join("|"));
  assert.ok(f.some(x=>x.includes("warning signs of dengue")), f.join("|"));
  const page=overviewPassage("Dengue is spread by mosquitoes. To prevent dengue, use repellent, wear long sleeves and remove standing water around the home.","dengue prevention");
  assert.ok(page.includes("repellent"), page);
});
t("overview12 symptoms lead is the symptom list, not bare emergency",()=>{
  const src=overviewSources([
    {title:"Symptoms of Dengue",url:"https://cdc.gov/dengue/signs-symptoms/index.html",snippet:"Severe dengue is a medical emergency. Symptoms may include high fever, headache, vomiting, muscle and joint pains, and a skin rash."},
  ],6,"dengue symptoms");
  const out=extractiveOverview(src,4,"dengue symptoms");
  assert.ok(out.split("\n")[0].includes("high fever"), out);
});
t("overview12 process follow-ups + lead, ingredients follow-ups",()=>{
  const f=overviewFollowups("how does photosynthesis work");
  assert.ok(!f.some(x=>/need to how|take to how/.test(x)), f.join("|"));
  assert.ok(f.some(x=>x==="Why is photosynthesis important?"), f.join("|"));
  const src=overviewSources([
    {title:"How Does Photosynthesis Work",url:"https://sciencing.com/photosynthesis",snippet:"The photosynthesis process is the primary way oxygen enters the atmosphere. Plants absorb sunlight and convert light energy into chemical energy stored as glucose."},
  ],6,"how does photosynthesis work");
  const out=extractiveOverview(src,4,"how does photosynthesis work");
  assert.ok(out.split("\n")[0].includes("convert light energy"), out);
  const kf=overviewFollowups("kiribath ingredients");
  assert.ok(!kf.some(x=>x.includes("ingredients do I need")), kf.join("|"));
  assert.ok(kf.some(x=>x.includes("step by step")), kf.join("|"));
});
t("overview12 geo gate + curated search stub not a source",()=>{
  const src=overviewSources([
    {title:"Dengue fever",url:"https://en.wikipedia.org/wiki/Dengue_fever",snippet:"Dengue fever is a mosquito-borne disease caused by dengue virus. Most dengue cases in the United States occur in travellers returning from abroad."},
    {title:"Dengue | CDC",url:"https://cdc.gov/dengue/index.html",snippet:"Use repellent, control mosquitoes, and take steps to prevent mosquito bites that spread dengue."},
  ],6,"dengue");
  const out=extractiveOverview(src,4,"dengue");
  assert.ok(!out.includes("United States"), out);
  const food=overviewSources([
    {title:"Kiribath",url:"https://en.wikipedia.org/wiki/Kiribath",snippet:"Kiribath is a traditional Sri Lankan dish made from rice and coconut milk."},
    {title:"Kiribath recipe | Hungry Lankan",url:"https://hungrylankan.com/?s=kiribath",snippet:"Sri Lankan kiribath recipe with ingredients and step-by-step method.",source:"curated-lk"},
  ],6,"kiribath ingredients");
  assert.equal(food.length,1, food.map(x=>x.url).join("|"));
});
console.log("ai-overview12 "+n+" passed");

// AI Overview run 12b: facet word in a nav snippet is not coverage.
const { overviewFacetMissing } = await import("./searchEntireWeb.js");
t("overview12b facetMissing needs a claim, not the facet word",()=>{
  assert.equal(overviewFacetMissing([{snippet:"Find information on dengue, including signs and symptoms, transmission, prevention, and treatment."}],"dengue prevention"),true);
  assert.equal(overviewFacetMissing([{snippet:"Use repellent and remove standing water to prevent dengue bites."}],"dengue prevention"),false);
  assert.equal(overviewFacetMissing([{snippet:"Kiribath recipe with ingredients and step-by-step method."}],"kiribath ingredients"),true);
  assert.equal(overviewFacetMissing([{snippet:"You will need 2 cups of rice and 1 cup of coconut milk."}],"kiribath ingredients"),false);
  assert.equal(overviewFacetMissing([{snippet:"Dengue is a febrile illness ranging from mild to severe."}],"dengue warning signs"),true);
});
console.log("ai-overview12b "+n+" passed");

// Overall robot run 11 (RS_WILD2): wildcard pool depth + loose fallback.
// Live before: "best * in sri lanka" n=0 (shopping rest-variants flooded
// the pool; exact-one filter then dropped everything, no retry).
t("wildcard loose fallback + filler fan-out",()=>{
  const items=[
    {title:"Best luxury hotels in Sri Lanka",url:"https://example.lk/hotels",snippet:"stays"},
    {title:"Band Sealer for Sale in Sri Lanka",url:"https://ikman.lk/x",snippet:"best price on ikman, the largest marketplace in Sri Lanka"},
    {title:"Best in Sri Lanka awards",url:"https://news.lk/best",snippet:"winners"}];
  // exact-one empty -> loose one-or-more (capped): hotels page in, ikman
  // sentence-span and zero-word gap out.
  assert.deepEqual(applyOperators(items,'"best * in sri lanka"').map(x=>x.url),
    ["https://example.lk/hotels"]);
  // exact-one present -> precision kept, loose rows not added.
  const exact=[{title:"Best bank in Sri Lanka",url:"https://nsb.lk/",snippet:""},
    {title:"Best luxury hotels in Sri Lanka",url:"https://example.lk/hotels",snippet:""}];
  assert.deepEqual(applyOperators(exact,'"best * in sri lanka"').map(x=>x.url),
    ["https://nsb.lk/"]);
  const v=qvOps('"best * in sri lanka"');
  assert.ok(v.includes('"best" "in sri lanka"'));
  assert.ok(v.includes("best hotels in sri lanka") && v.includes("best bank in sri lanka"));
  assert.ok(!v.some(x=>/daraz|ikman|price/.test(x))); // no shopping junk variants
  assert.ok(v.every(x=>!x.includes("*")));
  // non-superlative wildcard keeps its rest variants (cricket team pool).
  assert.ok(qvOps("sri lanka * team").length>=4);
});
console.log("wildcard2 "+n+" passed");

// lk13: biology/english teacher directory (was n=0 / Wikipedia only live)
t("lk13 biology+english teacher lk sites first, guards",()=>{
  assert.ok(lkTeacherResults("biology teacher sri lanka")[0].url.includes("panthi.lk"));
  assert.ok(lkTeacherResults("a/l biology classes sri lanka").some(x=>x.url.includes("esiphala.lk")));
  assert.ok(lkTeacherResults("english teacher sri lanka")[0].url.includes("mackenzieenglish.lk"));
  assert.ok(lkTeacherResults("english classes sri lanka").some(x=>x.url.includes("rainbowenglish.lk")));
  assert.equal(lkTeacherResults("biology teacher india").length,0);
  assert.equal(lkTeacherResults("english past papers sri lanka").length,0);
});
console.log("lk13 "+n+" passed");

// AI Overview run 12d: passage reference furniture + US-states geo.
t("overview12d passage strips [n] furniture, geo gate covers US states",()=>{
  const page=overviewPassage("[6][7] Ingredients and preparation Kiribath is typically prepared from four basic components: white short-grain rice, thick coconut milk [clarification needed], water and salt to taste.","kiribath ingredients");
  assert.ok(!page.includes("[6]")&&!page.includes("clarification"), page);
  assert.ok(page.includes("coconut milk"), page);
  const src=overviewSources([
    {title:"Dengue fever",url:"https://en.wikipedia.org/wiki/Dengue_fever",snippet:"Dengue fever is a mosquito-borne disease caused by dengue virus. They may include a high fever, headache, vomiting, and a skin rash."},
    {title:"Dengue | CDC",url:"https://cdc.gov/dengue/index.html",snippet:"Most dengue cases in the 49 continental US states occur in travelers, but local spread is possible. Use repellent and control mosquitoes to prevent dengue bites."},
  ],6,"dengue");
  const out=extractiveOverview(src,4,"dengue");
  assert.ok(!out.includes("continental US"), out);
});
console.log("ai-overview12d "+n+" passed");

// ranking8 (robot 3 run 8): residual foreign utility/gold/visa junk dropped.
t("ranking8 WBSEDCL/K-Electric/gold-spot/visa.ca dropped, LK kept",()=>{
  const el=rankResults([
    {title:"WBSEDCL Bill Download Kaise Kare? West Bengal Electricity Bill Check",url:"https://www.youtube.com/watch?v=wb1",snippet:"electricity bill check",source:"youtube"},
    {title:"How to check K-Electric bill online",url:"https://www.youtube.com/watch?v=ke1",snippet:"electricity bill check",source:"youtube"},
    {title:"Ceylon Electricity Board | CEB Sri Lanka",url:"https://www.ceb.lk/",snippet:"electricity bill check sri lanka",source:"curated-lk"},
  ],"electricity bill check");
  assert.equal(el[0].url,"https://www.ceb.lk/");
  assert.ok(!el.some(x=>x.url.includes("youtube")), el.map(x=>x.url).join("|"));
  const gd=rankResults([
    {title:"Gold Price Today - Live Gold Spot Price Charts | JM Bullion",url:"https://www.jmbullion.com/charts/gold-price/",snippet:"gold price",source:"web"},
    {title:"XAUUSD Chart Gold Spot Price TradingView",url:"https://www.tradingview.com/symbols/XAUUSD/",snippet:"gold price",source:"web"},
    {title:"Live Gold Price Chart",url:"https://goldprice.org/live-gold-price.html",snippet:"gold price",source:"web"},
    {title:"Gold Price Today in Sri Lanka | 22K & 24K Rate",url:"https://www.goldpricetoday.lk/",snippet:"gold price sri lanka",source:"curated-lk"},
  ],"gold price sri lanka");
  assert.deepEqual(gd.map(x=>x.url),["https://www.goldpricetoday.lk/"]);
  const vs=rankResults([
    {title:"Visa, a trusted leader in digital payments | Visa",url:"https://www.visa.ca/en_CA",snippet:"visa",source:"web"},
    {title:"Sri Lanka ETA | Electronic Travel Authorization",url:"https://www.eta.gov.lk/",snippet:"visa sri lanka eta",source:"curated-lk"},
  ],"visa sri lanka");
  assert.deepEqual(vs.map(x=>x.url),["https://www.eta.gov.lk/"]);
  const card=rankResults([
    {title:"Visa card payment Sri Lanka",url:"https://www.visa.ca/en_CA",snippet:"visa card payment sri lanka",source:"web"},
  ],"visa card payment sri lanka");
  assert.equal(card.length,1); // card intent keeps payment rows
});
t("ranking8 bare gold price localises LK, explicit foreign does not",()=>{
  const g=lkOfficialResults("gold price today");
  assert.ok(g[0].url.includes("goldpricetoday.lk") && g.some(x=>x.url.includes("findit.lk")), JSON.stringify(g));
  assert.equal(lkOfficialResults("gold price india").length,0);
  assert.equal(lkOfficialResults("gold price usa").length,0);
});
console.log("ranking8 "+n+" passed");

// lk14: ict/accounting teacher (was n=0 live), combined maths + chemistry depth
t("lk14 ict+accounting+combined maths teacher lk sites first, guards",()=>{
  assert.ok(lkTeacherResults("ict teacher sri lanka")[0].url.includes("ictworld.lk"));
  assert.ok(lkTeacherResults("a/l ict classes sri lanka").some(x=>x.url.includes("hitict.com")));
  assert.ok(lkTeacherResults("accounting teacher sri lanka")[0].url.includes("tharindukrishantha.lk"));
  assert.ok(lkTeacherResults("combined maths teacher sri lanka")[0].url.includes("aimaths.lk"));
  assert.ok(lkTeacherResults("chemistry classes sri lanka").some(x=>x.url.includes("rchem.lk")));
  assert.ok(lkTeacherResults("ගිණුම්කරණ ගුරුවරයා").length>=1);
  assert.equal(lkTeacherResults("ict teacher india").length,0);
  assert.equal(lkTeacherResults("accounting past papers sri lanka").length,0);
});
console.log("lk14 "+n+" passed");

// ranking9 (robot 3 run 9): US by-state electricity, foreign gold spot,
// state.gov visa and Wikipedia-film teacher junk dropped; LK kept.
t("ranking9 by-state/gold-spot/state.gov/wiki-film dropped, LK kept",()=>{
  const el=rankResults([
    {title:"Electricity Rates by State: Average Price and Monthly Bill",url:"https://energyfactbook.com/electricity-rates/",snippet:"electricity bill check",source:"bing"},
    {title:"Average Electricity Bills by State - SaveOnEnergy",url:"https://www.saveonenergy.com/resources/electricity-bills-by-state/",snippet:"electricity bill check",source:"bing"},
    {title:"Ceylon Electricity Board | CEB Sri Lanka",url:"https://www.ceb.lk/",snippet:"electricity bill check sri lanka",source:"curated-lk"},
  ],"electricity bill check");
  assert.deepEqual(el.map(x=>x.url),["https://www.ceb.lk/"]);
  const gd=rankResults([
    {title:"Gold Price - Live Gold Price Chart | GOLD .co.uk",url:"https://www.gold.co.uk/gold-price/",snippet:"gold price today",source:"bing"},
    {title:"Live Gold Price Chart USD | BullionVault",url:"https://www.bullionvault.com/gold-price-chart.do",snippet:"gold price today",source:"bing"},
    {title:"Gold - Price - Chart - Historical Data | TRADING ECONOMICS",url:"https://tradingeconomics.com/commodity/gold",snippet:"gold price today",source:"bing"},
    {title:"Gold Price Today in Sri Lanka | 22K & 24K Rate",url:"https://www.goldpricetoday.lk/",snippet:"gold price today sri lanka",source:"curated-lk"},
  ],"gold price today");
  assert.deepEqual(gd.map(x=>x.url),["https://www.goldpricetoday.lk/"]);
  const vs=rankResults([
    {title:"Visas - United States Department of State",url:"https://state.gov/visas/",snippet:"visa",source:"bing"},
    {title:"Visa policy of Sri Lanka",url:"https://en.wikipedia.org/wiki/Visa_policy_of_Sri_Lanka",snippet:"visa sri lanka policy",source:"wikipedia"},
    {title:"Sri Lanka ETA | Electronic Travel Authorization",url:"https://www.eta.gov.lk/",snippet:"visa sri lanka eta",source:"curated-lk"},
  ],"visa sri lanka");
  assert.ok(!vs.some(x=>x.url.includes("state.gov")), vs.map(x=>x.url).join("|"));
  assert.equal(vs[0].url,"https://www.eta.gov.lk/");
  assert.ok(vs.some(x=>x.url.includes("Visa_policy_of_Sri_Lanka"))); // LK wiki kept
  const en=rankResults([
    {title:"The English Teacher",url:"https://en.wikipedia.org/wiki/The_English_Teacher",snippet:"english teacher film",source:"wikipedia"},
    {title:"Online English & Literature Classes | Mackenzie English",url:"https://mackenzieenglish.lk/",snippet:"english teacher sri lanka classes",source:"curated-lk"},
  ],"english teacher sri lanka");
  assert.deepEqual(en.map(x=>x.url),["https://mackenzieenglish.lk/"]);
});
console.log("ranking9 "+n+" passed");

// Entity robot run 8: curated panel fallback (slow cmb.ac.lk), divider
// image dropped, tracking-junk daraz URL deferred.
const { isTrackingJunkUrl, NAME_ENTITIES, cleanTrackingParams } = await import("./searchEntireWeb.js");
t("entity8 tracking junk + divider image",()=>{
  assert.ok(isTrackingJunkUrl("https://daraz.lk/classical-music?up_id=226950172&clickTrackInfo=ctr--0.0__pvid--abc&item_id=226950172&src=hp_categories&q=classical&version=v2&params=%7B%22catId%22%3A%223374%22%7D"));
  assert.ok(!isTrackingJunkUrl("https://daraz.lk/about-us/"));
  assert.ok(!isTrackingJunkUrl("https://cmb.ac.lk/contact-us/"));
  const imgs=extractSiteImages(`<img alt="" class="divider-image" data-src="https://srilankacricket.lk/storage/2023/02/Line-4-1.png"><img src="data:image/png;base64,AAAA" data-src="/team-photo.jpg" width="800" alt="Team">`,"srilankacricket.lk","Sri Lanka Cricket");
  assert.deepEqual(imgs.map(i=>i.thumb),["https://srilankacricket.lk/team-photo.jpg"]);
  const mk=(u,i)=>({title:"Daraz "+i,url:u,snippet:"daraz",source:"bing"});
  const ranked=[mk("https://daraz.lk/",0),mk("https://daraz.lk/classical-music?up_id=1&clickTrackInfo=ctr--0.0__pvid--0123456789abcdef&item_id=1&src=hp&q=classical&version=v2&params=%7B%22a%22%3A1%7D",1),
    ...Array.from({length:10},(_,i)=>mk("https://daraz.lk/cat"+i,i+2))];
  const out=deferSiblingResults(ranked,"daraz");
  assert.ok(!out.slice(0,10).some(x=>/classical/.test(x.url)));
  assert.equal(out.length,ranked.length);
});
t("entity8 colombo curated fallback data",()=>{
  const cmb=NAME_ENTITIES.find(e=>e.dom==="cmb.ac.lk");
  assert.ok(cmb.image.includes("cmb.ac.lk"));
  assert.ok(cmb.social.some(u=>u.includes("facebook.com/university.colombo")));
  assert.ok(cmb.social.some(u=>u.includes("youtube.com/c/universitycolombo")));
  assert.ok(cmb.pages.some(([u])=>u==="https://cmb.ac.lk/contact-us/"));
  const slc=NAME_ENTITIES.find(e=>e.dom==="srilankacricket.lk");
  assert.ok(!/Line-/.test(slc.image));
});
console.log("entity8 "+n+" passed");

t("entity9 sitelink tracking params cleaned",()=>{
  assert.equal(cleanTrackingParams("https://daraz.lk/contact-us/?scm=1003.4.icms-zebra-1.OTHER_2"),
    "https://daraz.lk/contact-us/");
  assert.equal(cleanTrackingParams("https://cmb.ac.lk/?s=admission&utm_source=x"),
    "https://cmb.ac.lk/?s=admission");
});
console.log("entity9 "+n+" passed");

// lk15: economics/business/sinhala/etc teacher (was n=0 / YouTube-only /
// exam-set live), anuradha login + ap.lk login entity (was n=0)
t("lk15 commerce+arts teacher lk sites first, login entities, guards",()=>{
  assert.ok(lkTeacherResults("economics teacher sri lanka")[0].url.includes("econlanka.com"), "econlanka official first v5");
  assert.ok(lkTeacherResults("economics teacher sri lanka").some((r) => r.url.includes("panthi.lk")), "panthi still listed v5");
  assert.ok(lkTeacherResults("accounting teacher sri lanka").some((r) => r.url.includes("faizanjiffry.lk")), "faizanjiffry listed v5");
  assert.ok(lkTeacherResults("geography teacher sri lanka")[0].url.includes("pixeliskole.lk"), "pixeliskole geography first v6");
  assert.ok(lkTeacherResults("history teacher sri lanka").some((r) => r.url.includes("pixeliskole.lk")), "pixeliskole history listed v6");
  assert.ok(lkTeacherResults("agriculture teacher sri lanka").some((r) => r.url.includes("pixeliskole.lk")), "pixeliskole agriculture listed v6");
  assert.ok(lkTeacherResults("buddhism teacher sri lanka")[0].url.includes("advancedlevel.lk"), "advancedlevel buddhism first v7");
  assert.ok(lkTeacherResults("political science teacher sri lanka")[0].url.includes("advancedlevel.lk"), "advancedlevel political first v7");
  assert.ok(lkTeacherResults("art teacher sri lanka")[0].url.includes("pixeliskole.lk"), "pixeliskole art first v7");
  assert.ok(lkTeacherResults("dancing teacher sri lanka")[0].url.includes("pixeliskole.lk"), "pixeliskole dancing first v7");
  assert.ok(lkTeacherResults("drama teacher sri lanka")[0].url.includes("pixeliskole.lk"), "pixeliskole drama first v7");
  assert.ok(lkTeacherResults("music teacher sri lanka")[0].url.includes("pixeliskole.lk"), "pixeliskole music first v7");
  assert.ok(lkTeacherResults("business studies teacher sri lanka")[0].url.includes("mrbs.lk"));
  assert.ok(lkTeacherResults("sinhala teacher sri lanka").length>=1);
  assert.ok(lkTeacherResults("geography teacher sri lanka").length>=1);
  assert.ok(lkTeacherResults("agriculture teacher sri lanka").length>=1);
  assert.ok(lkTeacherResults("history teacher sri lanka").length>=1);
  assert.ok(lkTeacherResults("tamil teacher sri lanka").length>=1);
  assert.ok(lkTeacherResults("ආර්ථික විද්‍යා ගුරුවරයා").length>=1);
  assert.ok(lkTeacherResults("physics teacher sinhala medium sri lanka")[0].url.includes("rwphysics.com"));
  assert.equal(lkTeacherResults("economics teacher india").length,0);
  assert.equal(lkTeacherResults("economics past papers sri lanka").length,0);
  assert.equal(entityOfQuery("anuradha login").dom,"ap.lk");
  assert.equal(entityOfQuery("ap.lk login").dom,"ap.lk");
  assert.equal(entityOfQuery("echem.lk login").dom,"echem.lk");
  assert.equal(entityOfQuery("ugc.ac.lk login").dom,"ugc.ac.lk");
  assert.equal(entityOfQuery("anuradha"),null);
});
console.log("lk15 "+n+" passed");

// ranking13b: foreign gov/utility junk on LK utility queries (live gswater/nyc/passportindia).
{
  const { isRankingJunk } = await import("./searchEntireWeb.js");
  assert.equal(isRankingJunk({title:"Pay Your Bill - Golden State Water Company",url:"https://gswater.com/pay-your-bill",snippet:"pay your bill",source:"bing"},"water bill check sri lanka"), true);
  assert.equal(isRankingJunk({title:"About PASSPort | MOCS - NYC.gov",url:"https://nyc.gov/site/mocs/passport/about-passport.page",snippet:"passport",source:"bing"},"passport sri lanka"), true);
  assert.equal(isRankingJunk({title:"Passport Seva",url:"https://passportindia.gov.in/",snippet:"passport seva",source:"bing"},"passport sri lanka"), true);
  assert.equal(isRankingJunk({title:"Immigration",url:"https://immigration.gov.lk/",snippet:"passport",source:"bing"},"passport sri lanka"), false);
  assert.equal(isRankingJunk({title:"Passport Seva",url:"https://passportindia.gov.in/",snippet:"passport",source:"bing"},"india passport"), false);
}

const { isRankingJunk: irj16 } = await import("./searchEntireWeb.js");
// lk16: bare meteo official, filetype:pdf variants+apply, official wiki/yt junk
t("lk16 meteo bare + filetype + official junk gate",()=>{
  assert.ok(lkOfficialResults("meteo")[0].url.includes("meteo.gov.lk"));
  assert.equal(lkOfficialResults("meteo italia").length,0);
  assert.ok(queryVariants("filetype:pdf a level physics").some(v=>v.includes("filetype:pdf")));
  assert.ok(queryVariants("filetype:pdf a level physics").some(v=>v.includes("site:.lk")));
  assert.deepEqual(applyOperators([{title:"P",url:"https://notes.lk/a.pdf?dl=1"},{title:"Q",url:"https://notes.lk/b"},{title:"R",url:"https://x.lk/c",kind:"pdf"}],"filetype:pdf physics").map(x=>x.url),["https://notes.lk/a.pdf?dl=1","https://x.lk/c"]);
  assert.equal(irj16({title:"Immigration",url:"https://en.wikipedia.org/wiki/Immigration",snippet:"immigration"},"immigration sri lanka"),true);
  assert.equal(irj16({title:"Train",url:"https://youtube.com/watch?v=x",snippet:"railway timetable"},"railway timetable"),true);
  assert.equal(irj16({title:"Sri Lanka Railways",url:"https://railway.gov.lk/",snippet:"timetable"},"railway timetable"),false);
});
console.log("lk16 "+n+" passed");

// Entity robot run 11: entity10 restore (fleet revert) + sitelink junk + images fallback
t("entity11 pvid/params tracking junk + clean",()=>{
  assert.ok(isTrackingJunkUrl("https://daraz.lk/classical-music?from=hp_categories&version=v2&q=classical&params=%7B%22catIdLv1%22%3A%223374%22%2C%22pvid%22%3A%225a038486-7b75-476e-8c0a-af674a1c03bd%22%7D&src=hp_categories"));
  assert.ok(!isTrackingJunkUrl("https://daraz.lk/contact-us/"));
  assert.ok(!isTrackingJunkUrl("https://cmb.ac.lk/?s=admission"));
  assert.equal(cleanTrackingParams("https://daraz.lk/classical-music?pvid=abc&params=%7B%7D&q=classical"),
    "https://daraz.lk/classical-music?q=classical");
  const mk=(u,i)=>({title:"Daraz "+i,url:u,snippet:"daraz",source:"bing"});
  const ranked=[mk("https://daraz.lk/",0),mk("https://daraz.lk/classical-music?from=hp_categories&params=%7B%22pvid%22%3A%225a038486%22%7D&src=hp_categories",1),
    ...Array.from({length:10},(_,i)=>mk("https://daraz.lk/cat"+i,i+2))];
  const out=deferSiblingResults(ranked,"daraz");
  assert.ok(!out.slice(0,10).some(x=>/classical/.test(x.url)));
});
console.log("entity11 "+n+" passed");

t("lk16b curated hubs survive filetype, official yt/wiki sink",()=>{
  assert.equal(applyOperators([{title:"P",url:"https://pastpaper.lk/",source:"curated-lk"}],"filetype:pdf physics").length,1);
  const r=rankResults([{title:"Railway timetable video",url:"https://youtube.com/watch?v=x",snippet:"railway timetable sri lanka",source:"youtube"},
    {title:"Sri Lanka Railways",url:"https://railway.gov.lk/",snippet:"train timetable",source:"curated-lk"},
    {title:"Railway news",url:"https://notes.lk/railway",snippet:"railway timetable sri lanka"}],"railway timetable");
  assert.equal(r[0].url,"https://railway.gov.lk/");
  assert.ok(r.findIndex(x=>x.url.includes("youtube"))>r.findIndex(x=>x.url.includes("notes.lk")));
});
console.log("lk16b "+n+" passed");

// Entity robot run 12: cleaned hp_categories URL (search len 60) slipped >60 gate
t("entity12 hp_categories junk at any length",()=>{
  const cleaned="https://daraz.lk/classical-music?from=hp_categories&version=v2&q=classical&src=hp_categories";
  assert.ok(isTrackingJunkUrl(cleaned));
  assert.ok(isTrackingJunkUrl(cleanTrackingParams("https://daraz.lk/classical-music?from=hp_categories&version=v2&q=classical&params=%7B%22pvid%22%3A%225a038486%22%7D&src=hp_categories")));
  assert.ok(!isTrackingJunkUrl("https://daraz.lk/contact-us/"));
  assert.ok(!isTrackingJunkUrl("https://cmb.ac.lk/?s=admission"));
  assert.ok(!isTrackingJunkUrl("https://echem.lk/2026_revision/"));
  const mk=(u,i)=>({title:"Daraz "+i,url:u,snippet:"daraz",source:"official-page"});
  const ranked=[{title:"Daraz",url:"https://daraz.lk/",snippet:"daraz",source:"official-site"},mk(cleaned,1),
    ...Array.from({length:10},(_,i)=>mk("https://daraz.lk/cat"+i,i+2))];
  const out=deferSiblingResults(ranked,"daraz");
  assert.ok(!out.slice(0,10).some(x=>/classical/.test(x.url)));
});
console.log("entity12 "+n+" passed");

// ranking16: subject-teacher index junk (live english teacher/classes 2026-12-21).
{
  const { isRankingJunk, teacherIndexJunk, rankResults } = await import("./searchEntireWeb.js");
  const q = "english teacher sri lanka";
  const junk = [
    {title:"HND English Diploma Teaching Appointment List 2025 (Stage 2) | Notes.lk",url:"https://notes.lk/hnd-english-diploma-teaching-appointment-list-2025-stage-2",snippet:"appointment list",source:"research-index"},
    {title:"English",url:"https://tamilguru.lk/wp-content/uploads/2025/06/hnd-gazette-notice-english-2025.pdf",snippet:"English",source:"research-index"},
    {title:"The Island - Daily English Language Newspaper in Sri Lanka",url:"https://island.lk/",snippet:"newspaper",source:"research-index"},
    {title:"Hiru News Official Web Site",url:"https://hirunews.lk/",snippet:"news",source:"research-index"},
    {title:"RCHEM.LK | English Medium Chemistry",url:"https://rchem.lk/",snippet:"chemistry",source:"research-index"},
    {title:"A/L ICT Classes & 2027 Exam Prep — Sinhala & English | ICT Campus",url:"https://ictcampus.lk/",snippet:"ict",source:"research-index"},
    {title:"Accounting Classes in Colombo",url:"https://panthi.lk/tuition-classes/Colombo/15-38/a-l-commerce-local-accounting",snippet:"accounting",source:"research-index"},
    {title:"French Classes in Gampaha",url:"https://panthi.lk/tuition-classes/Gampaha/26-28/languages-french",snippet:"french",source:"research-index"},
  ];
  for (const j of junk) { assert.equal(teacherIndexJunk(j, q), true, j.url); assert.equal(isRankingJunk(j, q), true, j.url); }
  const keep = [
    {title:"Online English & Literature Classes | Mackenzie English",url:"https://mackenzieenglish.lk/",snippet:"english",source:"curated-lk"},
    {title:"English Classes in Colombo [O/L (Grade 6-11)]",url:"https://panthi.lk/tuition-classes/Colombo/19-84/o-l-grade-6-11-english",snippet:"english",source:"research-index"},
    {title:"English Literature Classes in Colombo",url:"https://panthi.lk/tuition-classes/Colombo/19-95/o-l-grade-6-11-english-literature",snippet:"english literature",source:"research-index"},
  ];
  for (const k of keep) assert.equal(teacherIndexJunk(k, q), false, k.url);
  // Intent guards: appointment/news queries keep those rows.
  assert.equal(teacherIndexJunk(junk[0], "english teacher appointment list sri lanka"), false);
  assert.equal(teacherIndexJunk(junk[2], "english news sri lanka"), false);
  // Right-subject specialist kept; wrong-subject dropped.
  assert.equal(teacherIndexJunk(junk[4], "chemistry teacher sri lanka"), false);
  assert.equal(teacherIndexJunk(junk[5], "ict teacher sri lanka"), false);
  const ranked = rankResults([...keep, ...junk], q).map((r) => r.url);
  assert.ok(ranked.includes("https://mackenzieenglish.lk/"), "mackenzie kept");
  assert.ok(!ranked.some((u) => /island\.lk|hirunews|tamilguru|rchem|ictcampus|accounting|french/.test(u)), "junk dropped in rankResults: " + ranked.join(","));
}

// Entity robot run 14: sitelink titles must not be raw filenames
t("entity14 slugTitle strips extensions + index fallback",()=>{
  assert.equal(slugTitle("https://echem.lk/2025_results.php"),"2025 Results");
  assert.equal(slugTitle("https://rwphysics.com/classes/index.php"),"Classes");
  assert.equal(slugTitle("https://echem.lk/2026_revision/"),"2026 Revision");
  assert.equal(slugTitle("https://cmb.ac.lk/admission.html"),"Admission");
  assert.equal(slugTitle("https://daraz.lk/"),"");
});
console.log("entity14 "+n+" passed");

const { isRankingJunk: irj19 } = await import("./searchEntireWeb.js");
t("lk19 curated teacher order kept, university junk sinks",()=>{
  const r=rankResults([
    {title:"RW PHYSICS | Roshan Wickramaarachchi — A/L Physics Classes",url:"https://rwphysics.com/",snippet:"A/L Physics theory and revision classes by Roshan Wickramaarachchi, Sri Lanka — RW PHYSICS (rwphysics.com).",source:"curated-lk"},
    {title:"Physics, Chemistry & Maths Tuition in Wattala | Vertex Academy",url:"https://vertexaca.lk/",snippet:"A/L Physics, Chemistry and Maths tuition classes in Wattala, Sri Lanka — Vertex Academy.",source:"curated-lk"},
    {title:"Montessori Teacher Training Workshop | VAU",url:"https://vau.ac.lk/workshop",snippet:"teacher training sri lanka"}],
    "best physics teacher in sri lanka");
  assert.equal(r[0].url,"https://rwphysics.com/");
  assert.equal(r[1].url,"https://vertexaca.lk/");
  assert.ok(!r.some((x)=>x.url.includes("vau.ac.lk"))); /* lk20 dropped */
  assert.equal(irj19({title:"Graduate studies",url:"https://grad.jfn.ac.lk/",snippet:"economics teacher sri lanka"},"best economics teacher in sri lanka"),true);
  assert.equal(irj19({title:"Economics lecturer",url:"https://pdn.ac.lk/",snippet:"university economics lecturer sri lanka"},"university economics lecturer sri lanka"),false);
});
console.log("lk19 "+n+" passed");

// Entity robot run 16: sitelinks never repeat homepage title / same page
t("entity16 cleanSitelinks dedupes + relabels login",()=>{
  const top={title:"Echem.lk | Amila Dasanayake - Chemistry",url:"https://echem.lk/"};
  const links=cleanSitelinks([top,
    {title:"2026 Revision | Amila Dasanayake",url:"https://echem.lk/2026_revision/"},
    {title:"2025 Results Web | Amila Dasanayake",url:"https://echem.lk/2025-results-web/"},
    {title:"2025 Results | Amila Dasanayake",url:"https://echem.lk/2025-results-web/2025_results.php"},
    {title:"Echem.lk | Amila Dasanayake - Chemistry",url:"https://echem.lk/login"},
    {title:"Echem.lk | Amila Dasanayake - Chemistry",url:"https://echem.lk/"},
    {title:"Other",url:"https://youtube.com/watch?v=x"},
  ]);
  assert.deepEqual(links.map(x=>x.title),
    ["2026 Revision | Amila Dasanayake","2025 Results Web | Amila Dasanayake","Login"]);
});
console.log("entity16 "+n+" passed");

t("lk20 ac.lk dropped on teacher query, kept for lecturer",()=>{
  const pool=[
    {title:"A/L Economics Classes Sri Lanka",url:"https://panthi.lk/",snippet:"economics teacher sri lanka",source:"curated-lk"},
    {title:"Teacher Day Celebration",url:"https://grad.jfn.ac.lk/?p=1",snippet:"economics teacher sri lanka"}];
  const r=rankResults(pool,"best economics teacher in sri lanka");
  assert.equal(r.length,1); assert.equal(r[0].url,"https://panthi.lk/");
  const r2=rankResults(pool,"university economics lecturer sri lanka");
  assert.ok(r2.some((x)=>x.url.includes("jfn.ac.lk")));
});
console.log("lk20 "+n+" passed");

// ranking24: wrong-subject panthi tail + montessori/diploma junk (live 2026-12-21).
{
  const { teacherIndexJunk, rankResults } = await import("./searchEntireWeb.js");
  const q = "best english teacher classes sri lanka online";
  const junk = [
    {title:"Western Music Classes in Colombo",url:"https://panthi.lk/tuition-classes/Colombo/20-10/a-l-arts-local-western-music",snippet:"music",source:"research-index"},
    {title:"Civics Classes in Kandy",url:"https://panthi.lk/tuition-classes/Kandy/21-11/o-l-grade-6-11-civics",snippet:"civics",source:"research-index"},
    {title:"Dancing Classes in Galle",url:"https://panthi.lk/tuition-classes/Galle/22-12/o-l-grade-6-11-dancing",snippet:"dancing",source:"research-index"},
    {title:"Montessori Teacher Training Workshop | VAU",url:"https://vau.ac.lk/montessori-teacher-training-workshop",snippet:"preschool teachers",source:"research-index"},
    {title:"Grade 3/4/5 Classes in Colombo [Primary (Grade 1-5)]",url:"https://panthi.lk/tuition-classes/Colombo/1-2/primary-grade-1-5",snippet:"primary",source:"research-index"},
    {title:"London A/L Classes in Colombo [London A/L]",url:"https://panthi.lk/tuition-classes/Colombo/3-4/london-a-l",snippet:"london",source:"research-index"},
  ];
  for (const j of junk) assert.equal(teacherIndexJunk(j, q), true, j.url);
  assert.equal(teacherIndexJunk({title:"Teacher's Day Celebration – Master of Education Batch XV",url:"https://grad.jfn.ac.lk/teachers-day-celebration-master-of-education",snippet:"celebration",source:"research-index"}, "english teacher sri lanka"), true);
  assert.equal(teacherIndexJunk({title:"University of Kelaniya Diploma Program: Sinhala for Tamil Speakers",url:"https://notes.lk/diploma-sinhala",snippet:"diploma",source:"research-index"}, "sinhala teacher sri lanka"), true);
  assert.equal(teacherIndexJunk({title:"The English Teacher (1945 novel)",url:"https://en.wikipedia.org/wiki/The_English_Teacher_(1945_novel)",snippet:"novel",source:"wikipedia"}, "english teacher sri lanka"), true);
  assert.equal(teacherIndexJunk({title:"The English Teacher (1945 novel)",url:"https://en.wikipedia.org/wiki/The_English_Teacher_(1945_novel)",snippet:"novel",source:"wikipedia"}, "english teacher novel book"), false);
  // Guards: right subject / explicit intent kept.
  assert.equal(teacherIndexJunk(junk[0], "western music teacher sri lanka"), false);
  assert.equal(teacherIndexJunk(junk[3], "montessori teacher training sri lanka"), false);
  assert.equal(teacherIndexJunk({title:"English Classes in Colombo",url:"https://panthi.lk/tuition-classes/Colombo/19-84/o-l-grade-6-11-english",snippet:"english",source:"research-index"}, q), false);
  const ranked = rankResults(junk, q).map((r)=>r.url);
  assert.equal(ranked.length, 0, "all ranking24 junk dropped: "+ranked.join(","));
}

// ranking25: live stripped title "The English Teacher" (snippet/path carry novel).
{
  const { teacherIndexJunk } = await import("./searchEntireWeb.js");
  const live = {title:"The English Teacher",url:"https://en.wikipedia.org/wiki/The_English_Teacher_(1945_novel)",snippet:"The English Teacher is a 1945 novel by Indian writer R. K. Narayan",source:"wikipedia"};
  assert.equal(teacherIndexJunk(live, "english teacher sri lanka"), true);
  assert.equal(teacherIndexJunk(live, "english teacher novel book"), false);
  assert.equal(teacherIndexJunk({title:"English Classes in Colombo",url:"https://panthi.lk/tuition-classes/Colombo/19-84/o-l-grade-6-11-english",snippet:"english classes, book your seat",source:"research-index"}, "english teacher sri lanka"), false);
}

t("lk21 local curated hotel/restaurant/beach/hospital, foreign untouched",()=>{
  assert.equal(lkLocalResults("best hotel in sri lanka")[0].url,"https://www.booking.com/country/lk.html");
  assert.ok(lkLocalResults("best restaurant in colombo").some((x)=>x.url.includes("yamu.lk")));
  assert.ok(lkLocalResults("best beach in sri lanka").some((x)=>x.url.includes("srilanka.travel")));
  assert.equal(lkLocalResults("best hospital in sri lanka")[0].url,"https://www.health.gov.lk/");
  assert.equal(lkLocalResults("best hotel in dubai").length,0);
  assert.equal(lkLocalResults("hotel jobs sri lanka").length,0);
  assert.ok(curatedIntentResults("best restaurant in colombo").length>=3);
});
console.log("lk21 "+n+" passed");

t("lk22 physics curated order rwphysics>ap.lk>vertex",()=>{
  const r=lkTeacherResults("best physics teacher in sri lanka");
  assert.equal(r[0].url,"https://rwphysics.com/");
  assert.equal(r[1].url,"https://ap.lk/");
  assert.equal(r[2].url,"https://vertexaca.lk/");
  assert.equal(curatedIntentResults("best physics teacher in sri lanka")[0].url,"https://rwphysics.com/");
});
console.log("lk22 "+n+" passed");

t("lk23 filetype subject curated hubs not empty",()=>{
  const r=curatedIntentResults("filetype:pdf physics sri lanka");
  assert.ok(r.length>=5, "filetype physics curated empty");
  assert.equal(r[0].url,"https://pastpaper.lk/");
  assert.ok(r.some(x=>x.url==="https://rwphysics.com/"));
  assert.ok(applyOperators(r,"filetype:pdf physics sri lanka").length>=5);
  assert.equal(curatedIntentResults("filetype:pdf railway timetable").some(x=>x.url==="https://pastpaper.lk/"),false);
});
console.log("lk23 "+n+" passed");

t("lk24 best subject teacher without LK suffix still LK curated",()=>{
  const r=lkTeacherResults("best physics teacher");
  assert.equal(r[0].url,"https://rwphysics.com/");
  assert.equal(r[1].url,"https://ap.lk/");
  assert.equal(r[2].url,"https://vertexaca.lk/");
  assert.equal(lkTeacherResults("physics teacher")[0].url,"https://rwphysics.com/");
  assert.equal(lkTeacherResults("best chemistry teacher")[0].url,"https://echem.lk/");
  assert.equal(lkTeacherResults("english teacher")[0].url,"https://mackenzieenglish.lk/");
  assert.equal(curatedIntentResults("best physics teacher")[0].url,"https://rwphysics.com/");
  assert.equal(lkTeacherResults("best physics teacher india").length,0);
  assert.equal(lkTeacherResults("physics teacher jobs").length,0);
  assert.equal(lkTeacherResults("physics teacher vacancy").length,0);
  const ranked=rankResults([...r,
    {title:"Teacher's Day Celebration",url:"https://grad.jfn.ac.lk/?p=9",snippet:"best physics teacher",source:"research-index"}],
    "best physics teacher");
  assert.equal(ranked[0].url,"https://rwphysics.com/");
  assert.ok(!ranked.some((x)=>x.url.includes("jfn.ac.lk")),"ac.lk junk dropped lk24");
});
console.log("lk24 "+n+" passed");
