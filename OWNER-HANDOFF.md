# Dixon’s Quality Fences | Owner handoff

This file is maintenance documentation, not a public page. It is outside `src/` and will not be included in the Cloudflare Pages build.

## Before publishing publicly

- [ ] Confirm exact legal business name (including LLC), branding, and family-owned description.
- [ ] Confirm public email currently shown: **dixonsqualityfences@gmail.com**. Replace it in `src/_data/site.json` if necessary.
- [ ] Supply a preferred public phone number. Set `phone` to a dialable E.164 number (e.g. +1 followed by the number) and `phoneDisplay` to its formatted display version. The phone appears on the contact page and footer when present; the main menu continues to use the estimate button.
- [ ] Confirm the service area as described: Northwest Florida and nearby southern Alabama communities, generally within about an hour's drive of Pensacola, depending on the project. Add approved cities, counties or ZIP codes if desired.
- [ ] Confirm four service offerings: installation, replacement, repair, removal. Confirm wood privacy, ornamental aluminum and custom gates, and whether you also offer vinyl, chain link, commercial work or other materials.
- [ ] Confirm the estimate process, whether estimates are free, availability, hours, expected response times and how the work is scheduled. Only add promises that match how the business actually operates.
- [ ] Add a personal owner/family story, names and an approved owner or crew photo if desired. Confirm any license, insurance, warranty, experience, certifications or years-in-business facts before stating them. None were invented.
- [ ] Review all six project entries in `src/_data/projects.json`: city, fence heights, material, gate width/hardware, framing, finish, and layout details. Project descriptions were adapted from the supplied documents and photographed work; precise engineering claims, compliance with codes or HOA rules, speculative post depths, exact footage, and guaranteed lifespan were deliberately omitted. The waterfront wood species was unspecified, so the site says exterior-grade wood.
- [ ] Confirm you have homeowner permission to publish every project photo. Photos show properties, and some include vehicles or people in the distance. Check for private information and crop/remove any images that should not be public.
- [ ] Collect real customer testimonials and permission to display them; use first name/initial or another approved attribution. See the writing examples below. The public testimonials section stays hidden until real entries are added to `src/_data/testimonials.json`.
- [ ] Confirm where contact inquiries should go. The online form is intentionally disabled until the backend is connected; the email link is the live contact method. Do not activate the form until submissions, spam protection, validation, privacy notice, and error/success messages are working.
- [ ] Confirm the final public domain and connect it to Cloudflare Pages if desired. Set the `url` field in `src/_data/site.json` to the final HTTPS origin (no path); canonical URLs, social-preview images, sitemap.xml and the sitemap reference in robots.txt will be generated automatically. Leave this blank until confirmed.
- [ ] Review privacy policy based on the actual form, analytics, cookies and third-party services in use; add links when applicable. This site currently loads Google Fonts, but no analytics or tracking scripts are installed.
- [ ] Run `npm run clean && npm run build && npm run check` and preview mobile and desktop before the owner approves. Confirm the external email links are correct and the published domain is serving the newest deployment.

## Testimonial writing examples — fictional, for owner review only

These are examples of the *kind* of customer feedback that would suit the business voice. They are not actual reviews, and must not be posted as customer quotes unless a real customer provides and approves equivalent wording.

1. **Privacy fence:** “We wanted a little more privacy in the backyard and Dixon’s helped us figure out the right fence. The finished yard looks great, and we really appreciated how easy it was to talk through everything.”
2. **Aluminum fence:** “We wanted to keep the open look of our front yard while having a clear boundary. The black aluminum fence turned out just how we pictured it.”
3. **Gate/repair:** “Our gate was giving us trouble, and they took the time to explain what needed to be fixed. We appreciated the straightforward communication and care they put into the job.”

After receiving real customer feedback, populate `src/_data/testimonials.json` using this structure (replace every value with approved customer feedback and attribution):

```json
[
  {
    "quote": "The actual approved customer quote.",
    "name": "Approved customer name or initials",
    "project": "Cedar privacy fence"
  }
]
```

The reusable testimonial section will appear on the homepage automatically, supports multiple reviews, and should be populated only with genuine approved quotations.

## Where things live

| Item | Edit |
|---|---|
| Business details, email, phone, area, public domain, homepage hero and featured projects | `src/_data/site.json` |
| Services | `src/_data/services.json` |
| Projects, photo order, descriptions, specs | `src/_data/projects.json` |
| Project card/detail cover | The first item in each project’s `photos` array |
| Project photo files | `src/assets/img/projects/<project-slug>/` |
| Customer reviews | `src/_data/testimonials.json` |
| Homepage | `src/index.njk` |
| Owner story | `src/about.njk` |
| Contact form | `src/contact.njk` and `src/assets/js/site.js` |
| Header/footer/navigation | `src/_includes/partials/` and `src/_data/navigation.json` |
| Shared typography, palette, and spacing | `src/assets/css/site.css` |

## New project checklist

1. Create a unique folder and slug under `src/assets/img/projects/`.
2. Export web-optimized images and smaller thumbnails; remove embedded GPS/EXIF metadata.
3. Add a project object to `src/_data/projects.json` following an existing entry. Specify all gallery photos, descriptive captions, and confirmed specifications. The first photo automatically becomes the cover, so place your preferred photo first.
4. Run `npm run clean && npm run build && npm run check`. Eleventy generates its detail page automatically and the full project list updates. To feature the project on the homepage, update `homepage.featuredProjects` in `site.json` with its slug. Keep the list at three for the existing layout.

## Portfolio and image notes

The six supplied projects replace the three former illustration-only entries. The old project URLs redirect to the new relevant page or the portfolio overview using Cloudflare’s `_redirects` file. The full-width homepage hero uses the close-up of the finished picket face from the supplied 8-foot backyard privacy fence project. Confirm permission to publish the supplied project photos. The original logos and favicon remain, with a reduced-size version of the header logo for faster loading. All 21 supplied photos have been retained as optimized full-size web images plus small thumbnails, with their metadata removed from the exported images.

## Final technical handoff

The original branding, current homepage photography and featured projects are retained. The forms remain disabled until an endpoint is configured. Customer reviews appear only after approved quotations are provided. The build includes basic Cloudflare response headers and migration redirects for old project URLs. The site loads Google Fonts with local system-font fallbacks. No analytics, tracking, form submission service or third-party map is installed.
