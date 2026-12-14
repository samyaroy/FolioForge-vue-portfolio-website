# FolioForge Vue Portfolio Website

A template for a personal academic and professional portfolio, built with Vue 3, Vite, Vuetify, Tailwind CSS, Vue Router, and YAML-backed content. The site presents education, experience, research interests, projects, publications, teaching work, certifications, professional activities, affiliations, a gallery, and contact details through a static frontend that can be hosted on GitHub Pages, Cloudflare Pages, or another static host.

For a deeper architecture and maintenance guide, see [CONTEXT.md](CONTEXT.md).

## Tech Stack

- Vue 3 with single-file components
- Vite 7 for development and production builds
- Vue Router 4 with hash-based routing
- Vuetify 3 and Material Design Icons
- Tailwind CSS 3 with custom theme colors
- Font Awesome Vue support for selected brand icons
- YAML content imports through `@modyfi/vite-plugin-yaml`
- Shared build-time sitemap generation and page metadata through `scripts/seo-build.ts`

## Customize The Template

The `V1_template` branch uses fictional sample content and enables all portfolio and blog feature flags. Replace the YAML in `src/content/profile_info/` and `blogs/src/content/` with your own entries. Review the CV samples in `src/content/cv/`, image and link metadata in `src/metadata/`, and browser-friendly names and URLs in `src/router/routes.ts` and `blogs/src/lib/seo.ts`.

Replace the example links, avatars, and blog artwork before publishing your copy. Use your own hosting and integration settings. The deployment scripts and Worker configuration elsewhere in the repository are for the upstream project.

## Getting Started

Install dependencies:

```bash
npm install
```

Start the local development server:

```bash
npm run dev
```

Build the production bundle:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

Run lint checks:

```bash
npm run lint
```

## Available Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run lint` | Run ESLint across the project. |
| `npm run sync:gallery-manifest` | Regenerate `src/content/galleryImageManifest.yml` from gallery content. |
| `npm run og:build` | Re-render both social cards from `config/og-card.yml`. |
| `npm run build` | Sync the gallery manifest and build static assets into `dist/`. |
| `npm run preview` | Preview the built `dist/` output locally. |

## Project Structure

```text
.
├── config/                         Build-tool configuration (social card content)
├── public/                         Static files copied directly into the build
├── scripts/                        Maintenance scripts
├── services/credly-badges/         Cloudflare Worker serving the Credly badge count
├── shared/                         Framework-free modules used by both this app and blogs/
├── src/
│   ├── components/                 Shared layout and reusable UI components
│   ├── config/                     Feature flags and runtime display settings
│   ├── content/                    Gallery content and generated gallery manifest
│   ├── metadata/                   Link, tag, logo, and people metadata
│   ├── router/                     Vue Router setup
│   ├── views/                      Route-level pages
│   ├── App.vue                     Root app shell
│   ├── main.js                     Vue/Vuetify/router bootstrap
│   ├── profile_info.yml            Main portfolio content source
│   └── style.css                   Global styles and Tailwind directives
├── CONTEXT.md                      Detailed project context for maintainers and AI agents
├── vite.config.ts                  Vite, YAML, sitemap, and path alias config
├── tailwind.config.js              Tailwind theme and content scan config
├── wrangler.jsonc                  Cloudflare static asset deployment config
└── package.json                    Dependencies and npm scripts
```

## Content Editing

Most portfolio content lives in [src/profile_info.yml](src/profile_info.yml). Update this file for profile text, contact information, socials, research interests, education, experience, projects, publications, workshops, teaching, affiliations, certifications, and other profile sections.

Gallery items live in [src/content/gallery.yml](src/content/gallery.yml). The gallery uses tag metadata from [src/metadata/galleryTags.yml](src/metadata/galleryTags.yml), hyperlink metadata from [src/metadata/hyperlinkMetadata.yml](src/metadata/hyperlinkMetadata.yml), and an auxiliary generated manifest at [src/content/galleryImageManifest.yml](src/content/galleryImageManifest.yml).

After editing gallery entries, run:

```bash
npm run sync:gallery-manifest
```

The production build runs this automatically through the `prebuild` script.

### Social cards

The image LinkedIn, X, WhatsApp and Slack show for a shared link is generated,
not hand-drawn. Edit the wording, palette or portrait in
[config/og-card.yml](config/og-card.yml), then run:

```bash
npm run og:build
```

That re-renders both cards — `public/og-image.jpg` for the portfolio and
`blogs/public/og-image.jpg` for the blog — and both are committed, so a build
and deploy never runs the generator. Rendering is `sharp` end to end, so there
is nothing to install by hand and it works on any platform.

Running it by hand is usually unnecessary: the pre-commit hook re-renders and
stages the cards whenever a commit touches `config/og-card.yml` or the
generator itself. Activate the hooks once per clone with:

```bash
git config core.hooksPath scripts/hooks
```

Keep the output at 1200×630. The size is declared to crawlers in
`vite.config.ts` and `blogs/vite.config.ts`, and a declared size that disagrees
with the file is worse than declaring none — see the note in
[scripts/seo-build.ts](scripts/seo-build.ts).

A blog post can override the card with a `cover:` in its frontmatter. The
portfolio has no per-route override: every page, including a shared gallery
card, uses the one image.

Social networks cache scrapes aggressively. After changing a card, force a
re-scrape through LinkedIn's Post Inspector, X's Card Validator, or Facebook's
Sharing Debugger.

## Routes

The app uses `createWebHashHistory()` for static hosting compatibility. Main routes are:

- `/`
- `/projects-publications`
- `/affiliation-memberships`
- `/ongoing-projects`
- `/cocurricular`
- `/workshops-bootcamps-attended`
- `/teachings`
- `/internships-certifications`
- `/professional-activity`
- `/gallery`
- `/contact`

Some pages support tab deep links through query parameters, for example `/projects-publications?tab=articles`.

## Feature Flags

Section visibility is controlled in [src/config/featureFlags.ts](src/config/featureFlags.ts). Route guards, header links, footer links, page tabs, and several page sections read from these flags through `isFeatureEnabled()`.

Use feature flags when temporarily hiding content or when a section should not appear until its YAML content is ready.

## Deployment

The app builds to a static `dist/` directory, which also works on any static host. The live sites are served from Cloudflare, and each one deploys from a single branch:

| Site | Branch |
|---|---|
| Production (`samyabrata.codeium.xyz`) | `main` |
| Beta, blog and admin | `V1` |

Production has no manual path: it deploys when `main` is pushed. To upload another site by hand, run its script from `V1`: `npm run deploy:beta` at the root, or `npm run deploy` in `blogs/` or `admin/`. Each one builds first and refuses to run from any other branch, using [scripts/require-deploy-branch.mjs](scripts/require-deploy-branch.mjs). Running `wrangler deploy` directly skips that check and uploads `dist/` as it stands.

The Credly badge count on the Certifications tab comes from a separate Worker in [services/credly-badges](services/credly-badges/README.md), deployed on its own with `npm run deploy` from that folder. The site works without it; the banner then shows the plain Credly link.

Sitemaps are generated on every production build, rather than edited as XML:

- Portfolio: run `npm run build` to regenerate `dist/sitemap.xml` from the enabled routes in [src/router/routes.ts](src/router/routes.ts). Its canonical origin is defined there.
- Blog: run `npm --prefix blogs run build` to regenerate `blogs/dist/sitemap.xml` from enabled pages, published posts, and visible travel stories in [blogs/vite.config.ts](blogs/vite.config.ts). Its canonical origin is defined in [blogs/src/lib/seo.ts](blogs/src/lib/seo.ts).

- Beta portfolio: run `npm run build:beta` to generate a separate `dist-beta/sitemap.xml`, including enabled beta-only routes. Its hostname comes from `profile.betaVersionUrl` in `src/content/profile_info/profile.yml`. Deployments already using `VITE_SITE_ENV=beta npm run build` generate the same beta sitemap in `dist/`.

The production portfolio's and the blog's generated `robots.txt` each advertise their own sitemap. Beta's does not: the beta sitemap stays reachable at `/sitemap.xml`, but every page in it carries `noindex`, so it is not offered to crawlers. The private admin portal also remains non-indexable.

## License

This project is open source under the [MIT License](LICENSE).

