/** Opt-in smoke only: generates two new, unfunded accounts, uses their own records, revokes both sessions. */
import assert from "node:assert/strict";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { createSiweMessage } from "viem/siwe";

const origin = "https://veydara-app.vercel.app";
if (process.env.VEYDARA_QA_DEDICATED_ACCOUNTS !== "confirmed") {
  console.error("Not run: dedicated-account production writes require explicit authorization.");
  process.exit(2);
}

async function create() {
  const wallet = privateKeyToAccount(generatePrivateKey());
  const cookies = new Map();
  let viewer, policy;
  async function call(path, opts = {}) {
    const headers = { ...opts.headers, origin, cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join("; ") };
    if (opts.body) headers["content-type"] = "application/json";
    if (viewer) headers["x-veydara-viewer"] = viewer;
    if (cookies.has("__Host-veydara_csrf")) headers["x-csrf-token"] = cookies.get("__Host-veydara_csrf");
    const res = await fetch(origin + path, { ...opts, headers, redirect: "error", signal: AbortSignal.timeout(20000) });
    for (const raw of res.headers.getSetCookie()) {
      const [pair] = raw.split(";");
      const i = pair.indexOf("=");
      if (i > 0) cookies.set(pair.slice(0, i), pair.slice(i + 1));
    }
    return res;
  }
  async function ok(path, opts) {
    const r = await call(path, opts);
    assert.equal(r.ok, true, `${path}: HTTP ${r.status}`);
    return r;
  }
  return {
    async login() {
      const n = await (await ok("/api/auth/nonce")).json();
      assert.equal(n.uri, origin);
      assert.equal(n.domain, new URL(origin).host);
      const message = createSiweMessage({ address: wallet.address, chainId: 8453, domain: n.domain, uri: n.uri,
        nonce: n.nonce, version: "1", statement: n.statement, issuedAt: new Date() });
      const signed = await ok("/api/auth/verify", { method: "POST", body: JSON.stringify({ message, signature: await wallet.signMessage({ message }) }) });
      const values = signed.headers.getSetCookie();
      for (const [name, httpOnly] of [["session", true], ["csrf", false]]) {
        const header = values.find(line => line.startsWith(`__Host-veydara_${name}=`));
        assert(!!header, `Expected the HTTPS ${name} cookie`);
        const attrs = header.split(";").slice(1).map(v => v.trim().toLowerCase());
        for (const value of ["secure", "samesite=strict", "path=/"]) assert(attrs.includes(value), `Missing ${value} on ${name}`);
        assert.equal(attrs.includes("httponly"), httpOnly);
        assert(!attrs.some(v => v.startsWith("domain=")));
      }
      const response = await ok("/api/auth/session");
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.match(response.headers.get("vary") ?? "", /cookie/i);
      const session = await response.json();
      assert(session.authenticated && session.wallets.length === 1 && session.wallets[0].address.toLowerCase() === wallet.address.toLowerCase(),
        "Dedicated wallet session did not have precisely its own address");
      viewer = session.userId;
      return viewer;
    },
    async save(id, threshold) {
      policy = { id, threshold, enabled: true, kind: "hf-below", mode: "monitor" };
      await ok("/api/guardian/policies", { method: "PUT", body: JSON.stringify({ policies: [policy] }) });
    },
    async check() {
      const value = await (await ok("/api/guardian/policies")).json();
      assert(JSON.stringify(value.policies) === JSON.stringify([policy]) ||
        (value.policies?.length === 1 && value.policies[0].id === policy.id && value.policies[0].threshold === policy.threshold),
      "Dedicated account policy did not remain isolated");
      const response = await ok("/api/proof/records");
      assert.match(response.headers.get("vary") ?? "", /cookie/i);
      assert.equal(response.headers.get("cache-control"), "no-store");
      const proof = await response.json();
      assert(proof.viewer === viewer && proof.intents.length === 0, "Unexpected dedicated-account proof state");
    },
    async cleanup() {
      if (viewer && policy) await ok("/api/guardian/policies", { method: "PUT", body: JSON.stringify({ policies: [] }) });
      if (viewer) {
        await ok("/api/auth/logout", { method: "POST", body: "{}" });
        const session = await (await ok("/api/auth/session")).json();
        assert.equal(session.authenticated, false);
      }
    },
  };
}
const a = await create();
const b = await create();
try {
  const first = await a.login();
  const second = await b.login();
  assert(first !== second, "Dedicated accounts must have separate server IDs");
  await a.save("qa-smoke-a", 1.25);
  await b.save("qa-smoke-b", 1.65);
  await a.check(); await b.check();
} finally {
  const results = await Promise.allSettled([a.cleanup(), b.cleanup()]);
  assert(results.every(result => result.status === "fulfilled"), "Dedicated account cleanup requires review");
}
console.log("Two dedicated HTTPS sessions, distinct monitor policies, cache isolation, and logout passed.");
