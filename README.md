# Ryan Scott | Data Operations & Business Intelligence

[RyanScott.org](https://ryanscott.org/) is a static portfolio built with Node.js 24, semantic HTML, CSS, and plain JavaScript. The page leads with expertise and professional work, followed by experience, independent projects, technical capabilities, education, and contact. The public professional focus is Data Operations & Business Intelligence. The current job title is Data Operations Coordinator at SEMA.

## Local review

The portfolio itself requires no package installation.

```sh
node --test scripts/site.test.mjs
node scripts/build.mjs
node scripts/validate-site.mjs
node scripts/serve.mjs
```

Open [the local preview](http://127.0.0.1:8000/). The server builds once on startup. After making changes, rebuild and refresh. Use the local HTTP server to access the two project apps at their production paths.

The build updates the tracked root `index.html` and creates an ignored `dist/` directory. Include the generated HTML with source changes. Validation detects stale output, broken internal links, malformed data, metadata mismatches, and missing or unexpected build files.

## Editing the portfolio

| File | Purpose |
| --- | --- |
| `data/site.json` | Identity, navigation, section content, professional links, and search and social metadata |
| `templates/index.html` | Document shell, theme initialization, header, and footer |
| `scripts/render-site.mjs` | Escaped HTML, native disclosures, icons, and structured data |
| `css/styles.css` | Theme colors, typography, layout, keyboard focus, and responsive styles |
| `js/script.js` | Theme preference, mobile menu, section navigation, case links, and year |
| `assets/` | Reporting illustration, project previews, and social sharing image |
| `scripts/validate-content.mjs` | Content, link, privacy, and asset checks |
| `scripts/site.test.mjs` | Rendering and content regression tests |

- Keep section IDs stable so bookmarks and the apps’ return links continue working.
- Edit the four areas in `expertise.items`. Each uses an icon key, title, and description. The seven case studies live in `selectedWork.items`. See the [case study guide](docs/PROFESSIONAL_CASE_STUDIES.md).
- Each entry in `experience.items` has a date range, job title, organization, and a list of `responsibilities`. Use `type` for the employment arrangement and `note` for additional context. The first role must match `person.currentRole` and `seo.jobTitle`.
- Edit `skills.groups` to update the three capability lists. Use `education.items` for the degree and certification. The Salesforce link points to a public Trailblazer profile.
- See [PROJECTS.md](PROJECTS.md) for project links, preview assets, and app updates.
- The browser receives complete HTML and does not load the source JSON. Navigation, case studies, email, and résumé remain usable without JavaScript. With JavaScript, manual theme preferences persist locally.
- Keep `seo.title`, descriptions, image alt text, and the preview aligned. The editable `assets/social-preview.svg` references the sibling `data-layers.svg`. Render the SVG as a standalone document over HTTP at 1200 × 630 and export the result to `assets/social-preview.png`. Only the PNG is used in social tags.

## Public résumé and privacy

The published PDF is `data/Ryan Scott Resume.pdf`. Replace it only with a public copy. Check its appearance, extracted text, metadata, and links for private contact information and unapproved metrics. If the path changes, update `person.resume`, the navigation entry, and the hero action. Contact reads the configured path directly.

Keep private notes, alternate résumés, business records, internal URLs, queries, and screenshots out of the repository. The build includes the configured résumé, public page assets, and linked local project directories. Source JSON, templates, scripts, and documentation stay outside the Pages artifact.

## Deployment

Review changes locally before publishing. A push to `main` triggers GitHub Pages. The [deployment guide](DEPLOY.md) describes verification, project refreshes, and domain settings.
