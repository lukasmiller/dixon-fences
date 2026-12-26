// Test the contact browser script with a simulated async Turnstile API.
// The mock deliberately throws from ready() as the real async API does.
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "../src/assets/js/contact.js"), "utf8");
const flush = () => new Promise(resolve => setImmediate(resolve));
async function setup({ unavailable = false, blocked = false, width = 400 } = {}) {
  const fields = { hidden: true, disabled: true };
  const button = { disabled: true };
  const status = { dataset: {}, textContent: "", focus() {} };
  const form = {
    querySelector: () => button,
    addEventListener() {},
    reportValidity: () => true
  };
  let renderOptions;
  let script;
  const window = {};
  const document = {
    querySelector(selector) {
      return ({
        "#project-form": form, "#contact-fields": fields, "#form-status": status,
        "#contact-turnstile": { clientWidth: width }
      })[selector];
    },
    createElement() { return { setAttribute() {} }; },
    head: { appendChild(tag) {
      script = tag;
      if (blocked) {
        tag.onerror();
        return;
      }
      window.turnstile = {
        ready() { throw new Error("Remove async/defer before calling ready()"); },
        render(selector, options) {
          assert.equal(selector, "#contact-turnstile");
          assert.equal(fields.hidden, false);
          renderOptions = options;
          return "widget-id";
        }
      };
      const callback = new URL(tag.src).searchParams.get("onload");
      assert.equal(typeof window[callback], "function");
      window[callback]();
    } }
  };
  vm.runInNewContext(source, {
    window, document, setTimeout, clearTimeout, AbortController,
    fetch: async () => ({
      ok: !unavailable,
      json: async () => unavailable ? { enabled: false } : { enabled: true, siteKey: "test-key" }
    })
  });
  await flush();
  return { fields, button, status, renderOptions, script };
}
test("async callback renders widget and enables submission only after verification", async () => {
  const { fields, button, renderOptions, script } = await setup();
  assert.ok(script.async);
  assert.equal(fields.hidden, false);
  assert.equal(fields.disabled, false);
  assert.equal(button.disabled, true);
  assert.equal(renderOptions.sitekey, "test-key");
  assert.equal(renderOptions.action, "contact_estimate");
  renderOptions.callback("verified-token");
  assert.equal(button.disabled, false);
  renderOptions["expired-callback"]();
  assert.equal(button.disabled, true);
});
test("narrow screens render compact widget", async () => {
  const { renderOptions } = await setup({ width: 250 });
  assert.equal(renderOptions.size, "compact");
});
test("disabled endpoint does not load Turnstile", async () => {
  const { fields, button, script, status } = await setup({ unavailable: true });
  assert.equal(script, undefined);
  assert.equal(fields.hidden, true);
  assert.equal(button.disabled, true);
  assert.match(status.textContent, /unavailable/);
});
test("blocked Turnstile script preserves contact fallback", async () => {
  const { fields, button, status } = await setup({ blocked: true });
  assert.equal(fields.hidden, true);
  assert.equal(fields.disabled, true);
  assert.equal(button.disabled, true);
  assert.match(status.textContent, /unavailable/);
});
