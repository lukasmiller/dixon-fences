# Dixon’s Quality Fences

A static, responsive website for a family-owned fence business serving Northwest Florida and nearby southern Alabama communities. Built with Eleventy 3, shared Nunjucks layouts, JSON content, CSS and lightweight JavaScript.

## Local development

Node.js 20 or newer is required.

```bash
npm ci
npm run build
npm run check
npm run start
```

Open http://localhost:8080. Stop the development server with Ctrl+C.

For a production build use `npm run clean && npm run build && npm run check`. The check script verifies internal URLs, local images, page output and deployment files without any extra dependencies. Eleventy generates `_site/` (16 HTML pages at release, plus images and assets). Project and service pages are generated from centralized data; only add entries to the JSON files rather than duplicating pages.

## Deployment (existing Cloudflare Pages project)

Keep your existing GitHub repository and Cloudflare Pages project:
- Production branch: `main`
- Build command: `npm run build`
- Build output directory: `_site`
- Root directory: repository root
- Node.js: 20 or newer

Commit the source files (including `src/_headers` and `src/_redirects`), `scripts/`, `package.json`, `package-lock.json`, `.eleventy.js` and documentation. Do not commit `node_modules/` or `_site/`. A push to the connected branch triggers a new Cloudflare Pages build.

## Maintain the site

Start with **OWNER-HANDOFF.md** for the verification checklist and where to edit content.

- `src/_data/site.json`: business details, canonical URL, homepage hero photo and featured project slugs.
- `src/_data/projects.json`: project portfolio and specifications. Each entry gets a detail page with a photo gallery. Its first photo is automatically the card and detail-page cover. The homepage project selection is controlled by `site.homepage.featuredProjects` in `site.json`, independently of the portfolio order.
- `src/_data/services.json`: fencing services and generated service detail pages.
- `src/_data/testimonials.json`: approved real customer reviews, displayed when populated; no fictional testimonials are published.
- `src/_includes/`: shared HTML layouts and components.
- `src/assets/css/site.css`: responsive design and brand colors.
- `src/assets/js/site.js`: mobile navigation, project photo viewer, and contact form protection.
- `src/_redirects`: Cloudflare redirects for retired portfolio URLs.
- `src/robots.11ty.js` and `src/sitemap.11ty.js`: generated crawler files.
- `src/_headers`: basic static-site response headers.
- `scripts/check-build.cjs`: production output checks.

The online inquiry form is intentionally disabled until a backend is connected. The email links remain available. The owner should verify all public business details before launching.

## Final public domain

Once the final public domain is connected, set `url` in `src/_data/site.json` to the complete HTTPS origin, such as `https://example.com` (replace with your actual domain). That enables canonical links, social preview image URLs, a generated sitemap and the sitemap reference in robots.txt. Leave it blank until the domain has been confirmed. After changing the domain, run a clean build so no stale sitemap is left behind. The site already has unique page titles and descriptions and basic business structured data, without any invented review ratings.

## Photos

The homepage hero uses the close-up of the finished picket face from the 8-foot backyard privacy fence project. The homepage features the cedar privacy fence and gate, black aluminum fence, and dual-height stained cedar fence; all project entries are available in the portfolio. All portfolio photos came from the supplied project archive and are exported as optimized WebP images. Full-size web files fit within 1800 pixels; thumbnails fit within 740 pixels. Embedded metadata was removed. Keep the original high-resolution photos separately. New gallery photos should follow the same organization and include descriptive captions.
