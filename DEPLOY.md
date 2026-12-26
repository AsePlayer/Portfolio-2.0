# Deploying to GitHub Pages

The site is hosted at [ryanscott.org](https://ryanscott.org/). A push to `main` publishes the site. Complete the local review before pushing or manually starting the Pages workflow.

## Review before release

1. Run the [portfolio tests, build, validation, and preview](README.md#local-review) with Node.js 24. In `So-What-We-Eating-Web/`, use `npm ci` and `npm run verify` to check the embedded app from source.
2. Review desktop and mobile layouts in both themes. Check the skip link, visible focus, menu controls, Escape, direct section links, and keyboard operation of all seven disclosures. Disable JavaScript to check the static page and navigation.
3. Open the résumé from the header, introduction, and contact section. Verify the correct public PDF, links, and privacy of its text and metadata.
4. Check the contact address, LinkedIn, GitHub, Salesforce Trailblazer profile, and AsePlayer channel. Launch both local apps and use their return links.
5. Check the canonical URL, social tags, 1200 × 630 preview image, and structured data. Inspect the public artifact for accidental private files.
6. After review and authorization to publish, commit the changes including the generated root `index.html`, then push to `main`. Confirm that the workflow passes and repeat the link checks on the public site.

## Workflow

Use GitHub Actions as the Pages source. The workflow checks JavaScript syntax and portfolio tests, refreshes the configured project apps, builds and validates the static page, and publishes only `dist/`. See [PROJECTS.md](PROJECTS.md) for the scheduled stretch finder refresh and project sources.

## Custom domain

The root `CNAME` remains `ryanscott.org` and is copied into `dist/`.

1. Confirm `ryanscott.org` under Settings → Pages → Custom domain.
2. Keep DNS pointed to GitHub Pages.
3. After DNS verification, enable Enforce HTTPS.
4. If the domain changes, update `CNAME`, the workflow environment URL, and `seo.url` in `data/site.json`, then rebuild. Canonical and social metadata URLs are generated from `seo.url`.
