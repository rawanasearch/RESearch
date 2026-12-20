// RS_UPLOAD_PANEL1: Upload/+ opens a visible panel first (guest: login +
// Gmail Drive option), Drive frontend restored after fleet revert.
import fs from "fs";
import assert from "assert";
const app=fs.readFileSync(new URL("./app.js",import.meta.url),"utf8");
assert(app.includes("RS_UPLOAD_PANEL1"),"panel marker");
assert(app.includes("function openUploadPanel()"),"panel fn");
assert(app.includes('svPickFile=function(){openUploadPanel();};'),"upload opens panel not hidden picker");
assert(app.includes('data-full="upload-choose"'),"choose button");
assert(app.includes('data-full="upload-drive-first"'),"drive button in panel");
assert(app.includes('data-full="upload-drive"'),"drive button in preview");
assert(app.includes("Gmail Drive ekata upload"),"drive label");
assert(app.includes("Upload karanna mulin login wenna"),"guest login message");
assert(app.includes("function postUploadDrive()"),"drive upload fn restored");
assert(app.includes("drive.file"),"drive.file scope");
assert(app.includes('if(act==="upload-choose")'),"choose routing");
assert(app.includes('if(act==="upload-drive")'),"drive routing");
console.log("upload-panel.test.mjs OK");
