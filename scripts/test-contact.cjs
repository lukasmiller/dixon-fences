// Offline unit tests; no network requests, real addresses, tokens or emails sent.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const code = fs.readFileSync(path.join(__dirname, "../functions/api/contact.js"));
const handler = import("data:text/javascript;base64," + code.toString("base64"));
const origin = "https://dixonsqualityfences.com";
const url = origin + "/api/contact";
const env = {
  CONTACT_FORM_ENABLED: "true",
  CF_ACCOUNT_ID: "a".repeat(32),
  CF_EMAIL_API_TOKEN: "test-email-secret",
  TURNSTILE_SITE_KEY: "test-public-key",
  TURNSTILE_SECRET_KEY: "test-turnstile-secret",
};
const sample = {
  name: "Test Customer",
  email: "customer@example.com",
  phone: "",
  project: "Fence installation",
  location: "Pensacola",
  message: "Interested in a new privacy fence.\nPlease contact me.",
  company_website: "",
  token: "test-verification"
};
const verification = { success: true, hostname: "dixonsqualityfences.com", action: "contact_estimate" };
const emailResult = {
  success: true,
  result: { message_id: "<test@example.com>", delivered: ["dixonsqualityfences@gmail.com"], queued: [], permanent_bounces: [], suppressed_recipients: [] }
};
function post(body = sample, extra = {}) {
  return new Request(url, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { Origin: origin, "Content-Type": "application/json" },
    ...extra
  });
}
async function handle(request, options = {}) {
  const calls = [];
  const { handleContact } = await handler;
  const response = await handleContact(request, options.env || env, async (url, init) => {
    calls.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    const step = calls.length === 1 ? options.verify : options.email;
    if (step === "throw") throw new Error("Network error");
    if (step instanceof Response) return step;
    return Response.json(step ?? (calls.length === 1 ? verification : emailResult));
  });
  return { response, data: await response.json(), calls };
}
test("config endpoint returns only public key", async () => {
  const { response, data, calls } = await handle(new Request(url));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(data, { enabled: true, siteKey: env.TURNSTILE_SITE_KEY });
  assert.equal(calls.length, 0);
});
test("disabled or incomplete config cannot send", async () => {
  for (const badEnv of [
    { ...env, CONTACT_FORM_ENABLED: "false" },
    { ...env, CF_EMAIL_API_TOKEN: "" },
    { ...env, CF_ACCOUNT_ID: "missing" },
    { ...env, TURNSTILE_SECRET_KEY: "" },
  ]) {
    for (const request of [new Request(url), post()]) {
      const { response, calls } = await handle(request, { env: badEnv });
      assert.equal(response.status, 503);
      assert.equal(calls.length, 0);
    }
  }
});
test("reject previews, incorrect methods, and cross-origin posts", async () => {
  for (const [request, expected] of [
    [new Request("https://dixon-fences.pages.dev/api/contact"), 404],
    [new Request("https://www.dixonsqualityfences.com/api/contact"), 404],
    [new Request(url, { method: "OPTIONS" }), 405],
    [post(sample, { headers: { Origin: "https://evil.example", "Content-Type": "application/json" } }), 403],
    [post(sample, { headers: { "Content-Type": "application/json" } }), 403],
    [post(sample, { headers: { Origin: origin, "Content-Type": "text/plain" } }), 415]
  ]) {
    const { response, calls } = await handle(request);
    assert.equal(response.status, expected);
    assert.equal(calls.length, 0);
  }
});
test("reject malformed, injected, bot or huge input before contacting providers", async () => {
  const samples = [
    { ...sample, name: "" }, { ...sample, token: "" },
    { ...sample, token: "x".repeat(2049) }, { ...sample, message: "x".repeat(3001) },
    { ...sample, email: "person@example.com\nBcc: unwanted@example.com" },
    { ...sample, email: "person@example.com,another@example.com" },
    { ...sample, email: "person@not-a-domain" },
    { ...sample, name: "Hey\nEmail: fake@example.com" },
    { ...sample, company_website: "https://spam.example" }, null, [],
  ];
  for (const body of samples) {
    const { response, calls } = await handle(post(body));
    assert.equal(response.status, 400);
    assert.equal(calls.length, 0);
  }
  const oversized = await handle(post({ ...sample, message: "x".repeat(17000) }));
  assert.equal(oversized.response.status, 413);
  assert.equal(oversized.calls.length, 0);
  const malformed = await handle(post(sample, { body: "not JSON" }));
  assert.equal(malformed.response.status, 400);
  assert.equal(malformed.calls.length, 0);
});
test("failed or mismatched challenge cannot reach email service", async () => {
  for (const verify of [
    { success: false }, { ...verification, hostname: "other.example" },
    { ...verification, action: "wrong" },
    Response.json({ success: true }, { status: 500 }),
    "throw"
  ]) {
    const { response, calls } = await handle(post(), { verify });
    assert.equal(response.status, verify === "throw" || verify instanceof Response ? 503 : 403);
    assert.equal(calls.length, 1);
  }
});
test("valid inquiry sets fixed delivery addresses and sanitized reply-to", async () => {
  const { response, data, calls } = await handle(post({
    ...sample, to: "unwanted@example.com", from: "spoof@example.com", subject: "Unwanted"
  }));
  assert.equal(response.status, 200);
  assert.deepEqual(data, { success: true });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
  assert.equal(calls[0].body.secret, env.TURNSTILE_SECRET_KEY);
  assert.equal(calls[0].body.response, sample.token);
  assert.equal(calls[1].url, "https://api.cloudflare.com/client/v4/accounts/" + env.CF_ACCOUNT_ID + "/email/sending/send");
  assert.equal(calls[1].headers.Authorization, "Bearer " + env.CF_EMAIL_API_TOKEN);
  assert.equal(calls[1].body.from, "estimates@dixonsqualityfences.com");
  assert.equal(calls[1].body.to, "dixonsqualityfences@gmail.com");
  assert.equal(calls[1].body.reply_to, sample.email);
  assert.equal(calls[1].body.subject, "New website estimate request");
  assert.ok(calls[1].body.text.includes(sample.message));
  assert.equal(calls[1].body.html, undefined);
});
test("queued email is accepted; bounces, suppressed recipients and failures are not", async () => {
  const queued = await handle(post(), { email: { success: true, result: { message_id: "test", queued: ["dixonsqualityfences@gmail.com"] } } });
  assert.equal(queued.response.status, 200);
  for (const email of [
    { success: false },
    { success: true },
    { success: true, result: { message_id: "test", permanent_bounces: ["dixonsqualityfences@gmail.com"] } },
    { success: true, result: { message_id: "test", suppressed_recipients: ["dixonsqualityfences@gmail.com"] } },
    Response.json(emailResult, { status: 500 }),
    "throw"
  ]) {
    const { response, data } = await handle(post(), { email });
    assert.equal(response.status, 502);
    assert.deepEqual(data, { error: "delivery" });
  }
});

test("production entry point preserves the Workers global fetch receiver", async () => {
  const { onRequest } = await handler;
  const originalFetch = globalThis.fetch;
  let calls = 0;
  try {
    globalThis.fetch = async function (url, init) {
      "use strict";
      if (this !== globalThis) throw new TypeError("Illegal invocation");
      calls++;
      assert.equal(init.method, "POST");
      return Response.json(calls === 1 ? verification : emailResult);
    };
    const response = await onRequest({ request: post(), env });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true });
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
