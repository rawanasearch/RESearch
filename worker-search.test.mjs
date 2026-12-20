import assert from "node:assert";
import { parseBingHtml, parseBingImages, decodeBingUrl, rankResults } from "./searchEntireWeb.js";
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
