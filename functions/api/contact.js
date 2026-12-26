// Production-only estimate requests. Secrets are injected by Cloudflare Pages.
const HOST = "dixonsqualityfences.com";
const ORIGIN = "https://" + HOST;
const FROM = "estimates@" + HOST;
const TO = "dixonsqualityfences@gmail.com";
const ACTION = "contact_estimate";
const MAX_BODY = 16384;

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
      ...extra
    }
  });
}

function configured(env) {
  return env.CONTACT_FORM_ENABLED === "true" &&
    /^[a-f0-9]{32}$/i.test(env.CF_ACCOUNT_ID || "") &&
    Boolean(env.CF_EMAIL_API_TOKEN && env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY);
}

async function readBody(request) {
  const length = request.headers.get("Content-Length");
  if (length && Number(length) > MAX_BODY) throw new RangeError("body");
  if (!request.body) throw new Error("body");
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY) {
        await reader.cancel();
        throw new RangeError("body");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}

function field(value, min, max, multiline = false) {
  if (typeof value !== "string") throw new Error("field");
  const text = value.replace(/\r\n?/g, "\n").trim();
  if (text.length < min || text.length > max ||
      /[\x00-\x08\x0b-\x1f\x7f]/.test(text) ||
      (!multiline && /[\n\t]/.test(text))) throw new Error("field");
  return text;
}

function validate(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("fields");
  if (data.company_website !== "") throw new Error("honeypot");
  const email = field(data.email, 3, 254);
  // Accept a single conventional mailbox; never allow address lists or headers.
  if (!/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.[a-zA-Z]{2,63}$/.test(email) ||
      email.includes("..") || email.startsWith(".") || email.includes(".@")) throw new Error("email");
  return {
    name: field(data.name, 1, 100),
    email,
    phone: field(data.phone, 0, 50),
    project: field(data.project, 1, 120),
    location: field(data.location, 1, 150),
    message: field(data.message, 5, 3000, true),
    token: field(data.token, 1, 2048)
  };
}

// Log only a fixed classification, never request details, secrets or tokens.
function failureKind(error) {
  if (error?.name === "AbortError" || error?.name === "TimeoutError") return "timeout";
  if (typeof error?.message === "string" && error.message.includes("Illegal invocation")) return "illegal_invocation";
  if (error?.name === "TypeError") return "network_or_runtime";
  return "unexpected";
}

async function postJson(fetcher, url, body, headers = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetcher(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
      redirect: "manual"
    });
    let data;
    try {
      data = await response.json();
    } catch {
      // Do not log or return raw upstream content.
      return { ok: false, status: response.status, malformed: true, data: null };
    }
    return { ok: response.ok, status: response.status, data };
  } finally {
    clearTimeout(timer);
  }
}

// Keep the runtime's global fetch receiver attached. Calling an extracted
// Workers fetch function can throw "Illegal invocation".
export async function handleContact(request, env, fetcher = (url, init) => globalThis.fetch(url, init)) {
  const url = new URL(request.url);
  if (url.origin !== ORIGIN || url.pathname !== "/api/contact") {
    return json({ error: "not_found" }, 404);
  }
  if (request.method !== "GET" && request.method !== "POST") {
    return json({ error: "method" }, 405, { Allow: "GET, POST" });
  }
  if (!configured(env)) return json({ enabled: false }, 503);
  if (request.method === "GET") {
    return json({ enabled: true, siteKey: env.TURNSTILE_SITE_KEY });
  }
  if (request.headers.get("Origin") !== ORIGIN) return json({ error: "origin" }, 403);
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("Content-Type") || "")) {
    return json({ error: "content_type" }, 415);
  }
  let inquiry;
  try {
    inquiry = validate(await readBody(request));
  } catch (error) {
    return error instanceof RangeError ? json({ error: "too_large" }, 413) : json({ error: "invalid" }, 400);
  }

  try {
    const ip = request.headers.get("CF-Connecting-IP");
    const verification = await postJson(fetcher, "https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      secret: env.TURNSTILE_SECRET_KEY,
      response: inquiry.token,
      ...(ip ? { remoteip: ip } : {})
    });
    if (!verification.ok) {
      console.warn("Contact form: Turnstile upstream failure", {
        status: verification.status, malformed: Boolean(verification.malformed)
      });
      return json({ error: "verification_unavailable" }, 503);
    }
    if (verification.data?.success !== true ||
        verification.data.hostname !== HOST || verification.data.action !== ACTION) {
      const knownCodes = ["missing-input-secret", "invalid-input-secret", "missing-input-response",
        "invalid-input-response", "bad-request", "timeout-or-duplicate", "internal-error"];
      const codes = Array.isArray(verification.data?.["error-codes"])
        ? verification.data["error-codes"].filter(code => knownCodes.includes(code)) : [];
      console.warn("Contact form: Turnstile rejected verification", {
        codes,
        hostnameMatched: verification.data?.hostname === HOST,
        actionMatched: verification.data?.action === ACTION
      });
      return json({ error: "verification" }, 403);
    }
  } catch (error) {
    console.warn("Contact form: Turnstile request failed", { reason: failureKind(error) });
    return json({ error: "verification_unavailable" }, 503);
  }

  const message = [
    "New estimate request from " + HOST,
    "",
    "Name: " + inquiry.name,
    "Email: " + inquiry.email,
    "Phone: " + (inquiry.phone || "Not provided"),
    "Project type: " + inquiry.project,
    "Location: " + inquiry.location,
    "",
    "Project details:",
    inquiry.message,
    "",
    "Reply to this email to respond to the customer."
  ].join("\n");
  try {
    const delivery = await postJson(fetcher,
      "https://api.cloudflare.com/client/v4/accounts/" + env.CF_ACCOUNT_ID + "/email/sending/send",
      { from: FROM, to: TO, subject: "New website estimate request", text: message, reply_to: inquiry.email },
      { Authorization: "Bearer " + env.CF_EMAIL_API_TOKEN }
    );
    const result = delivery.data?.result;
    const accepted = [result?.delivered, result?.queued].some(list =>
      Array.isArray(list) && list.includes(TO));
    if (!delivery.ok || delivery.data?.success !== true ||
        !result?.message_id || !accepted) {
      const errorCodes = Array.isArray(delivery.data?.errors)
        ? delivery.data.errors.map(error => error?.code).filter(Number.isInteger).slice(0, 5) : [];
      console.warn("Contact form: email API rejected request", {
        status: delivery.status, malformed: Boolean(delivery.malformed), errorCodes
      });
      return json({ error: "delivery" }, 502);
    }
  } catch (error) {
    console.warn("Contact form: email API unavailable", { reason: failureKind(error) });
    return json({ error: "delivery" }, 502);
  }
  return json({ success: true });
}

export function onRequest({ request, env }) {
  return handleContact(request, env);
}
