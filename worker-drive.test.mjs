// RS_DRIVE1: Gmail Drive upload register + playback proxy tests.
// Run: node --test worker-drive.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { driveFileIdValid, driveDownloadUrl, cleanDriveRegister } from "./worker.js";

const FILE_ID = "1AbC_dEf-GhIjKlMnOpQrStUv";
function mockEnv() {
  const kvStore = new Map();
  const env = {
    SHORTS_AUTO_APPROVE: "1",
    GOOGLE_CLIENT_ID: "test-client",
    POSTS_KV: {
      async get(k, type) {
        const v = kvStore.get(k);
        if (v === undefined) return null;
        return type === "json" ? JSON.parse(v) : v;
      },
      async put(k, v) { kvStore.set(k, v); },
    },
  };
  return { env, kvStore };
}
function mockGoogle() {
  const calls = [];
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    calls.push({ u, opts });
    if (u.includes("oauth2.googleapis.com/tokeninfo")) {
      return Response.json({ audience: "test-client", scope: "openid https://www.googleapis.com/auth/drive.file", expires_in: 3000 });
    }
    if (u.includes("/oauth2/v3/userinfo")) return Response.json({ sub: "12345", name: "Test User" });
    if (u.includes("googleapis.com/drive/v3/files/")) {
      return Response.json({ id: FILE_ID, name: "clip.mp4", mimeType: "video/mp4", size: "2048", trashed: false });
    }
    if (u.includes("drive.usercontent.google.com/download")) {
      const range = (opts.headers || {}).Range;
      if (range) {
        return new Response(new Uint8Array(100), {
          status: 206,
          headers: { "Content-Type": "video/mp4", "Content-Range": "bytes 0-99/2048", "Content-Length": "100" },
        });
      }
      return new Response(new Uint8Array(2048), { status: 200, headers: { "Content-Type": "video/mp4", "Content-Length": "2048" } });
    }
    return new Response("not found", { status: 404 });
  };
  return calls;
}
function registerReq(token = "good-token") {
  return new Request("https://research.example/shorts/drive/register", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify({ fileId: FILE_ID, caption: "mage short eka", type: "video/mp4", size: 2048, channel: "Test User" }),
  });
}

test("drive id/url/register validation", () => {
  assert.equal(driveFileIdValid(FILE_ID), true);
  assert.equal(driveFileIdValid("../etc/passwd"), false);
  assert.equal(driveFileIdValid("short"), false);
  assert.ok(driveDownloadUrl(FILE_ID).startsWith("https://drive.usercontent.google.com/download?id=" + FILE_ID));
  assert.equal(cleanDriveRegister({ fileId: FILE_ID, type: "video/mp4", size: 10 }, 100).kind, "video");
  assert.equal(cleanDriveRegister({ fileId: FILE_ID, type: "application/pdf", size: 10 }, 100), null);
  assert.equal(cleanDriveRegister({ fileId: FILE_ID, type: "video/mp4", size: 101 }, 100), null);
  assert.equal(cleanDriveRegister({ fileId: "bad/id", type: "video/mp4", size: 10 }, 100), null);
});

test("register publishes Drive short to feed, proxy streams range", async () => {
  mockGoogle();
  const { env, kvStore } = mockEnv();
  const r = await worker.fetch(registerReq(), env, {});
  assert.equal(r.status, 201);
  const d = await r.json();
  assert.equal(d.status, "approved");
  assert.equal(d.storage, "drive");
  const approved = JSON.parse(kvStore.get("shorts:approved"));
  assert.equal(approved[0].src, "/shorts/drive/" + FILE_ID);
  assert.equal(approved[0].owner, "g_12345");
  assert.equal(approved[0].storage, "drive");

  const p = await worker.fetch(new Request("https://research.example/shorts/drive/" + FILE_ID, {
    headers: { Range: "bytes=0-99" },
  }), env, {});
  assert.equal(p.status, 206);
  assert.equal(p.headers.get("content-range"), "bytes 0-99/2048");
  assert.equal(p.headers.get("content-type"), "video/mp4");
  assert.equal((await p.arrayBuffer()).byteLength, 100);
});

test("proxy refuses unregistered and invalid ids", async () => {
  mockGoogle();
  const { env } = mockEnv();
  const a = await worker.fetch(new Request("https://research.example/shorts/drive/" + FILE_ID), env, {});
  assert.equal(a.status, 404);
  const b = await worker.fetch(new Request("https://research.example/shorts/drive/..%2f..%2fetc"), env, {});
  assert.equal(b.status, 404);
});

test("register without valid Google token is refused", async () => {
  globalThis.fetch = async () => new Response("bad", { status: 400 });
  const { env } = mockEnv();
  const r = await worker.fetch(registerReq("bad-token"), env, {});
  assert.equal(r.status, 401);
});
