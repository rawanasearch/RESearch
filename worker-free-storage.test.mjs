// RS_FREE_STORAGE1: R2 free-tier guard + dedupe tests.
// Run: node --test worker-free-storage.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

function mockEnv(limitBytes) {
  const kvStore = new Map();
  const objects = new Map();
  const env = {
    SHORTS_AUTO_APPROVE: "1",
    SHORTS_FREE_LIMIT_BYTES: String(limitBytes),
    POSTS_KV: {
      async get(k, type) {
        const v = kvStore.get(k);
        if (v === undefined) return null;
        return type === "json" ? JSON.parse(v) : v;
      },
      async put(k, v) { kvStore.set(k, v); },
    },
    SHORTS_BUCKET: {
      async put(key, body) { objects.set(key, { size: body.byteLength }); },
      async head(key) { return objects.get(key) || null; },
      async list() {
        return { objects: [...objects.entries()].map(([key, o]) => ({ key, size: o.size })), truncated: false };
      },
    },
  };
  return { env, objects };
}

function upload(bytes, ip) {
  return new Request("https://research.example/shorts/upload", {
    method: "POST",
    headers: { "Content-Type": "video/mp4", "cf-connecting-ip": ip },
    body: new Uint8Array(bytes).fill(7),
  });
}

test("upload under free limit succeeds, same file dedupes", async () => {
  const { env, objects } = mockEnv(1000);
  const r1 = await worker.fetch(upload(100, "1.1.1.1"), env, {});
  assert.equal(r1.status, 201);
  const d1 = await r1.json();
  assert.equal(d1.deduped, false);
  const r2 = await worker.fetch(upload(100, "1.1.1.2"), env, {});
  assert.equal(r2.status, 201);
  const d2 = await r2.json();
  assert.equal(d2.deduped, true);
  assert.equal(d2.key, d1.key);
  assert.equal(objects.size, 1);
});

test("upload past free limit is stopped with storage_full, no bill", async () => {
  const { env, objects } = mockEnv(150);
  const r1 = await worker.fetch(upload(100, "2.2.2.1"), env, {});
  assert.equal(r1.status, 201);
  // different content (different length) would pass the 150-byte limit
  const r2 = await worker.fetch(upload(60, "2.2.2.2"), env, {});
  assert.equal(r2.status, 507);
  const d2 = await r2.json();
  assert.equal(d2.code, "storage_full");
  assert.equal(objects.size, 1);
});

test("GET /shorts/storage reports usage vs limit", async () => {
  const { env } = mockEnv(1000);
  await worker.fetch(upload(100, "3.3.3.1"), env, {});
  const r = await worker.fetch(new Request("https://research.example/shorts/storage"), env, {});
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.usedBytes, 100);
  assert.equal(d.objects, 1);
  assert.equal(d.full, false);
});
