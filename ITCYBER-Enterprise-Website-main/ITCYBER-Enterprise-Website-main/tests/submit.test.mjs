import test from "node:test";
import assert from "node:assert/strict";
import handler from "../api/submit.mjs";
import { readFileSync } from "node:fs";

const origin = "https://preview.example.test";
const env = { SUPABASE_URL: "https://database.example.test", SUPABASE_SERVICE_ROLE_KEY: "mock-key", SUBMISSION_RATE_SECRET: "mock-secret-not-for-use", SITE_ORIGIN: origin };
const body = { kind: "contact", name: "Test", email: "test@example.test", message: "Synthetic test enquiry", consent: true };
function request(payload = body, headers = {}) {
  return new Request(origin + "/api/submit", { method: "POST", headers: { origin, "content-type": "application/json", "x-vercel-forwarded-for": "192.0.2.1", ...headers }, body: typeof payload === "string" ? payload : JSON.stringify(payload) });
}
async function isolated(fn) {
  const before = Object.fromEntries(Object.keys(env).map(k => [k, process.env[k]]));
  Object.assign(process.env, env);
  const fetchBefore = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({url, init});
    if (url.endsWith("/rpc/enterprise_take_rate_slot")) return Response.json(true);
    if (url.endsWith("/enterprise_submissions?select=id")) return Response.json([{id: "mock-reference"}], {status: 201});
    throw new Error("Unexpected outbound request");
  };
  try { await fn(calls); }
  finally {
    globalThis.fetch = fetchBefore;
    for (const [k,v] of Object.entries(before)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
}
test("routing preserves all fixed pages and excludes the API", () => {
  const config = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  const routes = config.rewrites.map(r => r.source);
  for (const path of ["/research","/projects","/products","/services","/industries","/about","/work","/solutions","/collaborate","/ideas","/contact","/careers","/privacy","/admin","/admin/login","/research/:slug"]) assert.ok(routes.includes(path), path);
  assert.ok(config.rewrites.every(r => r.destination === "/index.html" && !r.source.startsWith("/api")));
});
test("Vercel submission handler rejects invalid requests without database access", async () => isolated(async calls => {
  const cases = [
    [new Request(origin + "/api/submit"), 405],
    [request(body, {origin: "https://wrong.example.test"}), 403],
    [request(body, {"content-type": "text/plain"}), 415],
    [request("{"), 400],
    [request("x".repeat(24001)), 413],
    [request({...body, consent: false}), 400],
    [request({...body, website: "bot"}), 400],
    [request({...body, email: "invalid"}), 400],
    [request({...body, kind: "idea"}), 400],
    [request(body, {"x-vercel-forwarded-for": ""}), 503]
  ];
  for (const [req, status] of cases) {
    const res = await handler.fetch(req);
    assert.equal(res.status, status);
    assert.equal(res.headers.get("cache-control"), "no-store");
  }
  assert.equal(calls.length, 0);
}));
test("missing configuration fails closed", async () => isolated(async calls => {
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  assert.equal((await handler.fetch(request())).status, 503);
  assert.equal(calls.length, 0);
}));
test("all three form types return a reference only after a successful write", async () => isolated(async calls => {
  for (const kind of ["contact","collaboration","idea"]) {
    const res = await handler.fetch(request({...body, kind, title: "Example idea"}));
    assert.equal(res.status, 201);
    assert.deepEqual(await res.json(), {reference: "mock-reference"});
  }
  assert.equal(calls.length, 9);
  for (const call of calls.filter(c => c.url.includes("/rpc/"))) assert.match(JSON.parse(call.init.body).p_fingerprint, /^[a-f0-9]{64}$/);
  for (const call of calls.filter(c => c.url.includes("enterprise_submissions?"))) assert.equal(JSON.parse(call.init.body).consent, undefined);
}));
test("rate limiting prevents writes", async () => isolated(async () => {
  let count = 0;
  globalThis.fetch = async () => { count++; return Response.json(false); };
  assert.equal((await handler.fetch(request())).status, 429);
  assert.equal(count, 1);
}));
test("database failure is reported without exposing internals", async () => isolated(async () => {
  globalThis.fetch = async () => { throw new Error("private detail"); };
  const res = await handler.fetch(request());
  assert.equal(res.status, 503);
  assert.doesNotMatch(await res.text(), /private detail/);
}));
