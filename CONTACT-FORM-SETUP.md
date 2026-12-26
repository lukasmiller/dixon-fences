# Website contact form

The form sends a plain-text estimate inquiry to the owner's verified Gmail address using Cloudflare Email Sending and Turnstile. There is no new repository, standalone Worker, database, or paid email plan required. It is independent of the incoming email forwarding and Gmail custom-sender setup.

## 1. Enable Email Sending

1. In Cloudflare, open **Compute > Email Service > Email Sending**.
2. Select **Onboard Domain**, choosing `dixonsqualityfences.com`.
3. Review its DNS setup and confirm. Cloudflare adds sending records (on the `cf-bounce` subdomain and its DKIM selector); keep the existing Email Routing MX and TXT records and do not create duplicate DMARC records.
4. Confirm the domain is onboarded and `dixonsqualityfences@gmail.com` is a verified destination in this same Cloudflare account. Stay on the Workers Free plan.

Verified destinations can be emailed for free. The site will not automatically email customers. Their email is used only as Reply-To so the owner can respond using Gmail. If the account's verified destination changes, update the fixed server-side recipient in `functions/api/contact.js`.

Docs: https://developers.cloudflare.com/email-service/get-started/send-emails/

## 2. Create a Turnstile widget

1. Open **Turnstile** in the Cloudflare account dashboard.
2. Select **Add widget**, name it `Dixon Fences Contact Form`, and add hostname `dixonsqualityfences.com` (no protocol or path).
3. Select **Managed** mode. Leave pre-clearance off.
4. Copy the site key and secret key separately. Only the site key is public.

Docs: https://developers.cloudflare.com/turnstile/get-started/

## 3. Create a narrowly scoped API token

Create a custom Cloudflare API token (prefer an account-owned token if available) with only **Account > Email Sending > Edit** scoped to the Cloudflare account that owns the sending domain. Copy its value and the account ID (from the dashboard account overview or domain overview). Do not use a global API key, and do not commit credentials to GitHub.

Docs: https://developers.cloudflare.com/email-service/api/send-emails/rest-api/

## 4. Configure the existing Pages project

Open **Workers & Pages > dixon-fences > Settings > Variables and Secrets**. Use the **Production** environment, not the CMS authenticator or Preview environment. Add the following runtime settings before the next deployment:

| Name | Type | Value |
| --- | --- | --- |
| CF_ACCOUNT_ID | Text | Your 32-character account ID |
| CF_EMAIL_API_TOKEN | Secret (encrypted) | Email Sending token from step 3 |
| TURNSTILE_SITE_KEY | Text | Public Turnstile site key |
| TURNSTILE_SECRET_KEY | Secret (encrypted) | Private Turnstile secret key |
| CONTACT_FORM_ENABLED | Text | true |

Do not put these credentials in source code or the CMS. A new deployment is necessary for changes to the runtime settings to take effect. The form remains unavailable when any setting is missing or the enabled variable is not exactly `true`.

Docs: https://developers.cloudflare.com/pages/functions/bindings/

## 5. Deploy the changes

Apply the contact form patch to a clean, up-to-date local checkout of the existing repository. If the patch check fails, stop and resolve the conflict instead of replacing the repository. The patch does not edit any CMS data, projects or site settings.

Run:

```bash
node --test scripts/test-contact.cjs
npm run build
git status
git diff --check
```

The build should produce `_site/_routes.json`, restricting the Pages Function to `/api/contact`. Keep the Pages build command `npm run build`, output directory `_site`, and repository root unchanged. Commit and push normally to the main branch. Do not force-push.

The local Eleventy server and preview domains will deliberately show the alternate contact instructions rather than send live email.

## 6. Test on the production domain

1. Open https://dixonsqualityfences.com/api/contact in a browser. It should return JSON with `"enabled":true` and a public `siteKey`. Never expect to see private keys in this response.
2. Open https://dixonsqualityfences.com/contact/ and submit a test inquiry with a real email you control. Check the displayed success message, then confirm it reaches the owner's Gmail inbox (or spam folder).
3. Open the message and click Reply. The recipient should be the test customer's email, not the business's address.
4. Confirm the site navigation, project pages and CMS still work. Check the mobile form, keyboard navigation, validation and direct-contact fallback.
5. Verify the Email Sending activity log in Cloudflare for accepted and delivered messages. A success from the form means the email API accepted or queued the email, not a guarantee of final delivery.

If the form is unavailable, check Production runtime variable names and values, deployment status, and hostname. If the security check fails, confirm the widget's exact hostname and paired keys. If email fails, confirm the sending domain, token permissions, verified destination and Email Sending activity. Logs record generic errors rather than storing inquiry contents. Inquiries are not saved to a database; email is the only delivery channel.

## 7. Optional additional abuse protection

In the domain's Security / WAF dashboard, add a rate limiting rule matching POST requests to the exact path `/api/contact`, counted per source IP. A conservative starting threshold is 5 requests in 10 seconds, with a short block period, if those settings are available on your plan. Avoid rules that affect other website pages or CMS paths. Turnstile and server-side validation remain mandatory regardless of this rule.

## Administration and security

- Set `CONTACT_FORM_ENABLED` to `false` in Production and redeploy to disable submissions. The phone/email fallback stays available. Revoke the API token immediately if it is exposed.
- The API accepts only the production root hostname and same-origin JSON requests, validates field sizes and Turnstile server-side, rejects bot-trap submissions, and always sends to a fixed verified address; visitors cannot choose recipients or supply arbitrary sender headers.
- Only trusted collaborators should have write access to the deployment branch. Anyone able to deploy modified server-side code could potentially read its runtime secrets; keep your owner collaborator trusted and require review of code changes if that trust boundary changes.
- Do not add automatic customer confirmation emails without a separate decision about sending limits, abuse protection, and costs.
- No live sending was performed during development. Offline tests mock both providers; the production test above is required before relying on the form.
