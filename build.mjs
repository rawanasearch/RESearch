// Build: copies app.js and login.js into index.html (the only place they run from).
// Run after editing app.js / login.js:  node build.mjs
import fs from "fs";
const root = new URL(".", import.meta.url).pathname;
const read = (f) => fs.readFileSync(root + f, "utf8").replace(/<\/script>/g, "<\\/script>");
let html = fs.readFileSync(root + "index.html", "utf8");
const app = read("app.js"), login = read("login.js");
const s0 = html.indexOf('src="config.js"');
const st = html.indexOf("<script>\n", s0) + "<script>\n".length;
const en = html.indexOf("\n</script>", st);
html = html.slice(0, st) + app + html.slice(en);
const start = html.indexOf("/* ===== RESearch accounts (Supabase + Google login) =====");
const st2 = html.lastIndexOf("<script>", start) + "<script>\n".length;
const en2 = html.indexOf("\n</script>", start);
html = html.slice(0, st2) + login + html.slice(en2);
fs.writeFileSync(root + "index.html", html);
console.log("built index.html from app.js and login.js");
