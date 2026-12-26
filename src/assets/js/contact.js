(() => {
  const form = document.querySelector("#project-form");
  if (!form) return;
  const fields = document.querySelector("#contact-fields");
  const button = form.querySelector('[type="submit"]');
  const status = document.querySelector("#form-status");
  const fallback = "The online form is unavailable. Please call or email us using the contact information on this page.";
  let token = "";
  let widget;
  let submitting = false;
  let ready = false;

  function announce(message, state = "", focus = false) {
    status.textContent = message;
    status.dataset.state = state;
    if (focus) status.focus();
  }

  function updateButton() {
    button.disabled = !ready || !token || submitting;
    button.textContent = submitting ? "Sending…" : "Send inquiry";
  }

  function resetVerification() {
    token = "";
    updateButton();
    try {
      if (widget !== undefined) window.turnstile.reset(widget);
    } catch {
      announce("Please reload this page to complete the security check, or call or email us.", "error");
    }
  }

  async function requestApi(options = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 28000);
    try {
      const response = await fetch("/api/contact", {
        cache: "no-store", credentials: "same-origin", ...options, signal: controller.signal
      });
      return { response, data: await response.json() };
    } finally {
      clearTimeout(timer);
    }
  }

  function loadTurnstile() {
    return new Promise((resolve, reject) => {
      if (window.turnstile && typeof window.turnstile.render === "function") {
        resolve();
        return;
      }
      const script = document.createElement("script");
      // The asynchronous API invokes this callback when ready. Do not call
      // turnstile.ready() with an async/deferred Turnstile script.
      const callbackName = "dixonContactTurnstileLoaded";
      let settled = false;
      const finish = error => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        // On timeout, keep a harmless callback in case the script loads late.
        window[callbackName] = () => {};
        if (error) reject(error);
        else resolve();
      };
      const timer = setTimeout(() => finish(new Error("Turnstile unavailable")), 12000);
      window[callbackName] = () => {
        finish(window.turnstile && typeof window.turnstile.render === "function"
          ? null : new Error("Turnstile unavailable"));
      };
      script.setAttribute("data-cfasync", "false");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=" + callbackName;
      script.async = true;
      script.onerror = () => finish(new Error("Turnstile unavailable"));
      document.head.appendChild(script);
    });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!ready || submitting || !token || !form.reportValidity()) return;
    const formData = new FormData(form);
    const payload = {};
    for (const key of ["name", "email", "phone", "project", "location", "message", "company_website"]) {
      payload[key] = String(formData.get(key) ?? "");
    }
    payload.token = token;
    submitting = true;
    fields.disabled = true;
    updateButton();
    announce("Sending your inquiry…");
    try {
      const { response, data } = await requestApi({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (response.ok && data.success === true) {
        form.reset();
        announce("Thank you! Your inquiry was submitted. We’ll be in touch.", "success", true);
      } else if (response.status === 429) {
        announce("Please wait a moment before trying again.", "error", true);
      } else if (response.status === 403) {
        announce("Please complete the security check again and retry.", "error", true);
      } else if (response.status === 400 || response.status === 413) {
        announce("Please check your details and try again.", "error", true);
      } else {
        announce("We couldn’t confirm your inquiry was submitted. Please try again, or call or email us.", "error", true);
      }
    } catch {
      announce("We couldn’t confirm your inquiry was submitted. Please try again, or call or email us.", "error", true);
    } finally {
      submitting = false;
      fields.disabled = false;
      resetVerification();
    }
  });

  async function initialize() {
    announce("Checking form availability…");
    try {
      const { response, data } = await requestApi();
      if (!response.ok || !data.enabled || typeof data.siteKey !== "string" || !data.siteKey) throw new Error("Disabled");
      await loadTurnstile();
      fields.hidden = false;
      widget = window.turnstile.render("#contact-turnstile", {
        sitekey: data.siteKey,
        action: "contact_estimate",
        appearance: "interaction-only",
        size: document.querySelector("#contact-turnstile").clientWidth < 300 ? "compact" : "flexible",
        language: "auto",
        callback: value => {
          token = value;
          updateButton();
          if (!submitting && status.dataset.state === "verification") announce("");
        },
        "expired-callback": () => {
          token = "";
          updateButton();
        },
        "error-callback": () => {
          token = "";
          updateButton();
          if (!submitting) announce("The security check is unavailable. Please retry or call or email us.", "verification");
        }
      });
      if (widget === undefined || widget === null) throw new Error("Turnstile unavailable");
      ready = true;
      fields.disabled = false;
      updateButton();
      if (status.dataset.state !== "verification") announce("");
    } catch {
      ready = false;
      fields.hidden = true;
      fields.disabled = true;
      updateButton();
      announce(fallback);
    }
  }
  initialize();
})();
