# CMS deployment and authentication

## Existing infrastructure

- Website repository: `lukasmiller/dixon-fences`, branch `main`.
- Website host: Cloudflare Pages.
- OAuth authenticator: `https://dixon-fences-cms-auth.lukas-miller.workers.dev`.
- Sveltia CMS: pinned npm package, self-hosted under `/admin/cms/`.
- CMS settings: `src/admin/config.yml`.
- Authentication: GitHub OAuth through Sveltia CMS Authenticator; no shared passwords, personal access token or OAuth client secret in the site.

No new repository or authentication Worker is needed for this update. The previously deployed authenticator must have the GitHub OAuth/GitHub App configuration and allowed domains entered correctly. Do not add the secret to this repository or CMS config. Keep the Worker endpoint publicly reachable for the OAuth flow; authentication and authorization are handled by GitHub, and the Worker must restrict permitted website hosts.

## First deployment

1. Back up any local uncommitted work and make sure the local branch is current.
2. Extract the updated files into the existing repository, keeping its `.git` directory. Remove the old `src/_data/projects.json` if present; projects now live under `src/content/projects/`.
3. Run `npm ci`, then `npm run build`. Confirm the build validation passes. Use `npm run start` to inspect the public site and local CMS login page.
4. Commit all changes and push to `main`. Cloudflare Pages should rebuild using the settings in the README.
5. Open the production Pages URL with `/admin/` appended (for example, https://dixon-quality-fences.pages.dev/admin/). Select **Sign in with GitHub** and complete the GitHub authorization with your own account.
6. Check that all projects, site information and editable collections appear. Make a harmless edit, save it, confirm a new GitHub commit and successful Cloudflare Pages deployment, then verify the public website. Undo the test change if needed.
7. Invite the owner as a repository collaborator on GitHub. He must accept the invitation, use his own GitHub account with two-factor authentication, and authorize the installed app. Repository write access is needed to publish; this is not restricted to CMS content folders. Grant access only to people you trust to edit the entire repository.

The CMS admin page itself is publicly reachable, but committing requires authorized GitHub access. It does not rely on hiding the admin URL. Do not protect only the OAuth Worker with Cloudflare Access, which would interfere with the login exchange. Review the GitHub App installation and restrict it to the intended repository.

## When the permanent domain is ready

1. Connect the new custom domain to Cloudflare Pages and confirm HTTPS works.
2. Add the new domain's hostname (and any other hostname used for direct CMS access) to the authenticator's `ALLOWED_DOMAINS` configuration, following the authenticator's expected format. Keep only intentional trusted domains; avoid wildcard entries. Keep the existing Pages domain until testing succeeds.
3. If applicable, update the GitHub App's homepage website URL. Its callback should continue pointing to the authenticator's callback endpoint, not the new Pages domain.
4. In **Website content → Business information**, set Website address to the final HTTPS origin (e.g. `https://example.com`). This generates canonical URLs, social metadata and the sitemap. It is intentionally blank until a domain is chosen.
5. Test `https://your-domain/admin/` and publish a small edit. Once you are satisfied, remove any unnecessary allowed origins.

If Cloudflare displays “Update your Wrangler configuration with these changes to keep deployments in sync,” it means dashboard settings may diverge from source-controlled Wrangler configuration. Keep non-secret variables in the Worker repository's Wrangler config when appropriate; keep credentials as encrypted Worker secrets, not in Git. Do not replace the working authenticator or commit its secrets to the website repository.

## Maintenance

- Pull the latest GitHub changes before working locally (the owner can publish from the CMS).
- Use the CMS to add or edit project files; do not rename a published slug.
- Unpublish instead of deleting projects. Some photos may appear on the homepage or other pages independently of the project.
- Photo uploads are processed into WebP, with unique filenames and a 25 MiB source upload limit. At build time, source images are validated and converted into responsive WebP variants. Never upload private images or customer addresses without permission; Git retains commit history.
- Publish only authentic customer reviews with permission, accurate business facts and owner-approved warranty language.
- If a build fails, inspect Cloudflare build logs. GitHub contains all content changes and lets you revert a commit.
- Keep Sveltia CMS, Eleventy and Sharp updated. Test the admin and the production build after upgrades.
- The contact form is a separate future task.
