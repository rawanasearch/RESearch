// BANK+Shorts robot 2: followers count accuracy. Run: node --test worker-followers.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

const store = new Map();
const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))]
  .map((b) => b.toString(16).padStart(2, "0")).join("");
async function seed() {
  store.clear();
  for (const [name, uid] of [["alice", "u_alice"], ["bob", "u_bob"], ["eve", "u_eve"]]) {
    store.set("auth:user:" + name, JSON.stringify({ uid, username: name }));
    store.set("auth:sess:" + await sha("rs1." + name + "tok"), JSON.stringify({ uid, username: name, exp: Date.now() + 1e9 }));
  }
}
const env = { POSTS_KV: {
  async get(k, type) { const v = store.get(k); if (v == null) return null; return type === "json" ? JSON.parse(v) : v; },
  async put(k, v) { store.set(k, v); },
  async delete(k) { store.delete(k); },
} };
const req = (path, tok, body) => new Request("https://research.example" + path, {
  method: body ? "POST" : "GET",
  headers: { "Content-Type": "application/json", ...(tok ? { "x-id-token": tok } : {}) },
  body: body ? JSON.stringify(body) : undefined,
});
const count = async (owner) => (await (await worker.fetch(req("/followers?owner=" + encodeURIComponent(owner)), env, {})).json()).count;
const follow = async (tok, owner, following) =>
  worker.fetch(req("/follow", tok, { owner, following }), env, {});

test("username, @Case and uid are one creator with one count", async () => {
  await seed();
  const r = await follow("rs1.bobtok", "Alice", true); // follow by capitalised username
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.owner, "u_alice");
  assert.equal(d.followersCount, 1);
  assert.equal(await count("alice"), 1);      // BANK asks by username
  assert.equal(await count("@ALICE"), 1);
  assert.equal(await count("u_alice"), 1);    // Shorts/profile asks by uid
  await follow("rs1.bobtok", "u_alice", true); // duplicate via uid: still 1
  assert.equal(await count("alice"), 1);
  await follow("rs1.evetok", "u_alice", true);
  assert.equal(await count("alice"), 2);
  assert.equal(await count("u_alice"), 2);
});

test("legacy split lists merge; duplicates, junk and self never count", async () => {
  await seed();
  store.set("followers:alice", JSON.stringify(["u_bob", "u_bob", 42, "", "alice"]));
  store.set("followers:u_alice", JSON.stringify(["u_bob", "u_eve", "u_alice"]));
  assert.equal(await count("alice"), 2);
  assert.equal(await count("u_alice"), 2); // reverse index written by the lookup above
});

test("unfollow by any alias decrements; stale sides are repaired", async () => {
  await seed();
  await follow("rs1.bobtok", "alice", true);
  assert.equal(await count("u_alice"), 1);
  await follow("rs1.bobtok", "u_alice", false); // unfollow by uid
  assert.equal(await count("alice"), 0);
  // Partial earlier write: follows says yes, followers list lost it.
  store.set("follows:u_bob", JSON.stringify(["u_alice"]));
  store.set("followers:u_alice", JSON.stringify([]));
  await follow("rs1.bobtok", "alice", true); // idempotent re-follow repairs count
  assert.equal(await count("alice"), 1);
  // Opposite stale side: followers has bob, follows does not.
  store.set("follows:u_bob", JSON.stringify([]));
  await follow("rs1.bobtok", "alice", false);
  assert.equal(await count("alice"), 0);
});

test("self-follow rejected by username and by uid", async () => {
  await seed();
  assert.equal((await follow("rs1.alicetok", "alice", true)).status, 400);
  assert.equal((await follow("rs1.alicetok", "@Alice", true)).status, 400);
  assert.equal((await follow("rs1.alicetok", "u_alice", true)).status, 400);
  assert.equal(await count("alice"), 0);
});

test("ACC8 legacy follower forms are one person; unfollow removes all forms", async () => {
  await seed();
  // Same follower bob stored 4 ways + eve once + self in legacy form.
  store.set("followers:u_alice", JSON.stringify(["bob", "@Bob", "BOB", "u_bob", "u_eve", "@alice", "U_ALICE"]));
  assert.equal(await count("alice"), 2);
  await follow("rs1.bobtok", "alice", false); // unfollow must drop every bob form
  assert.equal(await count("alice"), 1);
  assert.equal(await count("u_alice"), 1);
});

test("ACC9 uppercase/@ uid owner is the same creator with the same count", async () => {
  await seed();
  store.set("auth:user:carol", JSON.stringify({ uid: "u_abc123def456", username: "carol" }));
  store.set("auth:sess:" + await sha("rs1.caroltok"), JSON.stringify({ uid: "u_abc123def456", username: "carol", exp: Date.now() + 1e9 }));
  await follow("rs1.bobtok", "carol", true);
  await follow("rs1.evetok", "U_ABC123DEF456", true); // follow by uppercase uid
  assert.equal(await count("carol"), 2);
  assert.equal(await count("u_abc123def456"), 2);
  assert.equal(await count("U_ABC123DEF456"), 2); // was 0 before ACC9
  assert.equal(await count("@U_Abc123Def456"), 2);
  assert.equal((await follow("rs1.caroltok", "U_ABC123DEF456", true)).status, 400); // self by uppercase uid
  await follow("rs1.bobtok", "U_ABC123DEF456", false); // unfollow by uppercase uid
  assert.equal(await count("carol"), 1);
});

test("ACC10 @@handle is same creator; BANK entitlement unions uid+username lists", async () => {
  await seed();
  store.set("followers:u_alice", JSON.stringify(["u_bob", "@@eve", "BOB"]));
  store.set("followers:alice", JSON.stringify(["u_eve"]));
  assert.equal(await count("@@alice"), 2); // was 400 Invalid owner live
  assert.equal(await count("@ alice"), 2);
  // auth:user lookup misses (stale KV): profile-by-uid still shows 2,
  // BANK entitlement must not drop to the username list alone.
  store.delete("auth:user:alice");
  const r = await worker.fetch(req("/bank/me", "rs1.alicetok"), env, {});
  assert.equal(r.status, 200);
  const me = await r.json();
  assert.equal(me.entitlement.followers, 2);
  await follow("rs1.bobtok", "@@alice", false); // unfollow via @@handle
  assert.equal(await count("alice"), 1);
});

test("ACC11 dotted handle/uid owner and follower forms are one person", async () => {
  await seed();
  store.set("followers:u_alice", JSON.stringify(["bob.", "@eve..", "u_bob", "alice."]));
  assert.equal(await count("alice"), 2);
  assert.equal(await count("alice."), 2); // was 0 live
  assert.equal(await count("@alice.."), 2);
  assert.equal(await count(".alice"), 2);
  assert.equal(await count("u_alice."), 2);
  assert.equal((await follow("rs1.alicetok", "alice.", true)).status, 400); // self via dotted handle
  await follow("rs1.bobtok", "alice.", false); // unfollow via dotted handle
  assert.equal(await count("alice"), 1);
});

test("ACC12 punctuated handle/uid owner and follower forms are one person", async () => {
  await seed();
  store.set("followers:u_alice", JSON.stringify(["(bob)", "\"eve,\"", "u_bob", "(alice)"]));
  assert.equal(await count("alice"), 2);
  assert.equal(await count("@alice,"), 2); // was HTTP 400 live
  assert.equal(await count("(@alice)"), 2);
  assert.equal(await count("\"alice\""), 2);
  assert.equal(await count("alice!"), 2);
  assert.equal(await count("[u_alice]"), 2);
  assert.equal((await follow("rs1.alicetok", "(@alice)", true)).status, 400); // self via punctuated handle
  await follow("rs1.bobtok", "@alice,", false); // unfollow via punctuated handle
  assert.equal(await count("alice"), 1);
});
