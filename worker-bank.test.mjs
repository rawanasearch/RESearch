// BANK+Shorts robot 1: server-verified followers payout entitlement. Run: node --test worker-bank.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { bankEntitlement } from "./worker.js";
const store = new Map();
const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const env = { POSTS_KV: {
  async get(k, type) { const v = store.get(k); if (v == null) return null; return type === "json" ? JSON.parse(v) : v; },
  async put(k, v) { store.set(k, v); },
  async delete(k) { store.delete(k); },
} };
const req = (path, body) => new Request("https://research.example" + path, {
  method: body ? "POST" : "GET",
  headers: { "Content-Type": "application/json", "x-id-token": "rs1.alicetok" },
  body: body ? JSON.stringify(body) : undefined,
});
async function seed(followers) {
  store.clear();
  store.set("auth:user:alice", JSON.stringify({ uid: "u_alice", username: "alice" }));
  store.set("auth:sess:" + await sha("rs1.alicetok"), JSON.stringify({ uid: "u_alice", username: "alice", exp: Date.now() + 1e9 }));
  store.set("followers:u_alice", JSON.stringify(Array.from({ length: followers }, (_, i) => "u_f" + i)));
  store.set("bank:details:u_alice", JSON.stringify({ name: "Alice A", bank: "BOC", branch: "", account: "123456789" }));
}
test("entitlement math: per-1000, pending+paid deducted, others ignored", () => {
  const e = bankEntitlement(2500, [
    { uid: "u_alice", amount: 1000, status: "Paid" },
    { uid: "u_bob", amount: 5000, status: "Paid" },
    { uid: "u_alice", amount: 9000, status: "Rejected" },
  ], "u_alice");
  assert.deepEqual(e, { followers: 2500, earnedRs: 2000, requestedRs: 1000, availableRs: 1000 });
  assert.equal(bankEntitlement(999, [], "u_alice").availableRs, 0);
});
test("payout amount cannot exceed server-verified followers entitlement", async () => {
  await seed(2500);
  let r = await worker.fetch(req("/bank/payout", { amount: 100000 }), env, {});
  assert.equal(r.status, 403);
  r = await worker.fetch(req("/bank/payout", { amount: 1500 }), env, {});
  assert.equal(r.status, 400);
  r = await worker.fetch(req("/bank/me"), env, {});
  const me = await r.json();
  assert.equal(me.entitlement.followers, 2500);
  assert.equal(me.entitlement.availableRs, 2000);
  r = await worker.fetch(req("/bank/payout", { amount: 2000 }), env, {});
  assert.equal(r.status, 201);
  const saved = JSON.parse(store.get("bank:payouts"));
  assert.equal(saved[0].followers, 2500);
  assert.equal(saved[0].earnedRs, 2000);
  // pending exists -> second request blocked; after Paid, entitlement is spent
  r = await worker.fetch(req("/bank/payout", { amount: 1000 }), env, {});
  assert.equal(r.status, 409);
  saved[0].status = "Paid"; store.set("bank:payouts", JSON.stringify(saved));
  r = await worker.fetch(req("/bank/payout", { amount: 1000 }), env, {});
  assert.equal(r.status, 403);
});
test("no followers = no payout, even with bank details", async () => {
  await seed(0);
  const r = await worker.fetch(req("/bank/payout", { amount: 1000 }), env, {});
  assert.equal(r.status, 403);
});
