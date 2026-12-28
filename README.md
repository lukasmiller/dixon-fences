# Dixon’s Quality Fences LLC

Owner-operated fencing business website. Static Eleventy 3 + Nunjucks, deployed to Cloudflare Pages from GitHub. Version 2 adds Sveltia CMS, content validation and responsive image generation.

## Local development

Requires Node.js 20.9+ (Node 22 LTS recommended), npm and Git.

```bash
npm ci
npm run build
npm run start
```

Open the URL printed by Eleventy. Stop with Ctrl+C. Build output is `_site/`. Production builds clean old output, optimize photographs and verify links/assets/pages. Do not commit `node_modules/`, `_site/` or `.cache/`. The first build may take a little longer while photographs are processed.

## Cloudflare Pages

- Git repository: `lukasmiller/dixon-fences`
- Production branch: `main`
- Root directory: repository root
- Build command: `npm run build`
- Output directory: `_site`
- Node version: 22 (or a compatible newer supported version)

## Content management

See [CMS-SETUP.md](CMS-SETUP.md) for deploying and configuring authentication, and [OWNER-HANDOFF.md](OWNER-HANDOFF.md) for the business owner's instructions.

- `src/admin/`: CMS shell and configuration; no private credentials.
- `src/content/projects/*.json`: one file per project; filename defines the stable URL.
- `src/_data/`: shared business information and editable website content.
- `src/assets/img/projects/`: project originals and CMS photo uploads.
- `src/_includes/`: shared layouts and partials.
- `src/assets/css/`, `src/assets/js/`: public site's design and interactions.
- `lib/content.cjs`: validates content and creates optimized image variants.
- `scripts/check-build.cjs`: verifies static build.

The npm-pinned Sveltia CMS distribution is copied into the build output. It is not fetched from a third-party CDN at runtime. Keep dependencies current and test upgrades before deploying. The CMS makes GitHub commits rather than directly changing live Cloudflare files. If a build fails, the previous successful deployment stays live.

The contact form uses a Cloudflare Pages Function, server-side validation and Turnstile. See CONTACT-FORM-SETUP.md for production settings; email and phone remain available as fallbacks.

## SEO and search indexing

The production sitemap includes all service, project and service-area pages.
The business schema and breadcrumbs are generated from shared website data.
Maintain the owner-editable business details through Sveltia CMS; additional
long-form service sections are editable in the Services collection. Keep location
claims accurate and only publish additional city pages when there is distinct,
verified local content. No residential address or fictitious reviews are published.

- Verify Google Search Console and Bing Webmaster Tools using the production domain;
  submit `https://dixonsqualityfences.com/sitemap.xml` to each.
- Claim Google Business Profile, Bing Places and Apple Business Connect separately.
- In Cloudflare, redirect the production `*.pages.dev` hostname to the custom
  domain using a permanent Bulk Redirect preserving path and query. Confirm
  preview deployment noindex headers and verify HTTP/WWW redirects. Dashboard
  rules cannot be applied by this repository.
- Fonts are served locally from pinned Fontsource packages (SIL OFL licenses are
  included in the output); generated image variants have content-hashed names and
  long-lived cache headers.

The IndexNow workflow uses a public domain-verification key (not a secret),
compares current and previous sitemap HTML outputs on pushes to main, and waits
for Cloudflare’s production commit marker before submitting added/changed/removed
URLs. It never submits from a pull request or preview. A manual run on main
submits the current sitemap if a previous automatic submission failed or was
superseded. If a previous build fails, resolve that failure or use the manual
workflow. IndexNow notifications do not guarantee indexing. No Cloudflare
credentials or new paid services are required.
