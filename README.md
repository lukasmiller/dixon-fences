# Dixon’s Quality Fences — website rebuild

A responsive, static website concept rebuilt from the supplied site archive. The original logo and available image assets are retained; the visual system, content structure, page layouts, and navigation have been redesigned.

## Stack

- [Eleventy 3](https://www.11ty.dev/) for build-time templates and data-driven pages
- Nunjucks layouts and partials for shared header, footer, page hero, service detail, and project detail templates
- Plain CSS and a small amount of vanilla JavaScript
- Static output in `_site/`, suitable for Cloudflare Pages

No server-side runtime is required in production.

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run start
```

Eleventy serves the site locally and rebuilds when files change.

Create a production build:

```bash
npm run build
```

The finished static site is written to `_site/`.

## Deploy to Cloudflare Pages

For a Git-connected Cloudflare Pages project:

- Build command: `npm run build`
- Build output directory: `_site`
- Node version: 20 or newer

For a manual upload, run `npm run build` and upload the contents of `_site/`.

## Where to edit content

- `src/_data/site.json` — business name, email, location, service area, and global description
- `src/_data/services.json` — service summaries, details, and feature lists
- `src/_data/projects.json` — project concepts and project-page content
- `src/_data/navigation.json` — primary navigation

## Shared templates

- `src/_includes/layouts/base.njk` — document shell and shared assets
- `src/_includes/partials/header.njk` — shared navigation/header
- `src/_includes/partials/footer.njk` — shared call-to-action and footer
- `src/_includes/partials/page-hero.njk` — shared interior-page hero
- `src/_includes/layouts/service.njk` — one shared template for all service detail pages
- `src/_includes/layouts/project.njk` — one shared template for all project detail pages

The service and project detail pages are generated from the JSON data collections. Add another item to the relevant JSON file to generate another page from the same template.

## Contact form

The contact form is intentionally a non-submitting front-end stub. It does not send, store, or transmit form data. The submit action only displays a clear demo message. Connect a form provider or backend before launch.

## Important content review before publishing

All copy is illustrative and must be reviewed by the business owner. The project portfolio entries are explicitly marked as concepts, not completed jobs. The testimonial section is a prompt for a real customer quote, not a fabricated review. Confirm:
- Exact service offerings and material types
- Service area and travel radius
- Business phone number and preferred contact method
- Business history, licensing/insurance claims, warranties, and any guarantees
- Real project photos, details, and customer testimonials
- Any applicable local permitting or property-line guidance

## Original assets

The supplied horizontal logo and fencing photographs are preserved under `src/assets/img/`. The supplied square logo is used in the footer, and a matching fence-emblem crop is used for the favicon and app icon. Portfolio photos are not represented as verified completed jobs; replace the concept entries with approved, project-specific photos and details before launch.
