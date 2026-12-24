import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin, type Rollup } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'
import yaml from '@modyfi/vite-plugin-yaml'
import { visualizer } from 'rollup-plugin-visualizer'
import { parse as parseYaml } from 'yaml'
import { fileURLToPath, URL } from 'url'
import { isPageEnabled } from './src/config/featureFlags'
import {
  BLOG_URL,
  OG_IMAGE_PATH,
  SITE_NAME,
  SITE_URL,
  pageTitle,
  routeMetadata,
} from './src/router/routes'
import {
  absoluteUrl,
  buildSitemap,
  writeSeoOutput,
  type SeoPage,
  type SeoPreload,
  type SeoPrerenderOptions,
} from './scripts/seo-build'

// Which deployment this build is for, declared by the host's build settings
// rather than by anything in the tree -- so it survives V1 -> main tree
// replacement, exactly like the hostname check in src/config/siteEnvironment.ts.
//
// Cloudflare: set VITE_SITE_ENV=beta on the V1 deployment's build variables.
// The main deployment can set 'stable' or leave it unset; only 'beta' changes
// what is emitted. The browser reads the same variable at runtime.
const IS_BETA_BUILD = (process.env.VITE_SITE_ENV ?? '').trim().toLowerCase() === 'beta'

// Routes whose feature flag is off redirect to Home at runtime, so they are
// neither prerendered nor listed in the sitemap.
const publicRoutes = routeMetadata.filter(
  (route) =>
    (!route.betaOnly || IS_BETA_BUILD) &&
    isPageEnabled(route.flagPath, route.flagMode),
)

interface Profile {
  profile?: { name?: string; about?: string; footer?: string; betaVersionUrl?: string; heroImage?: string }
  socials?: Record<string, string>
}

function readProfile(): Profile {
  const raw = fs.readFileSync(
    fileURLToPath(new URL('./src/content/profile_info/profile.yml', import.meta.url)),
    'utf8',
  )
  return (parseYaml(raw) ?? {}) as Profile
}

const profile = readProfile()
const DEPLOYMENT_URL = IS_BETA_BUILD
  ? new URL(profile.profile?.betaVersionUrl ?? `https://beta.${new URL(SITE_URL).hostname}`).origin
  : SITE_URL

const PERSON_ID = `${SITE_URL}/#person`
const WEBSITE_ID = `${DEPLOYMENT_URL}/#website`

// The sameAs list is what ties this site, the blog, and every academic and
// social profile to one entity — it is the single strongest signal available
// for getting an author knowledge panel to resolve correctly.
const person = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  '@id': PERSON_ID,
  name: profile.profile?.name ?? SITE_NAME,
  url: `${SITE_URL}/`,
  description: profile.profile?.about,
  jobTitle: profile.profile?.footer,
  sameAs: Object.values(profile.socials ?? {}),
}

const website = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  url: `${DEPLOYMENT_URL}/`,
  name: SITE_NAME,
  inLanguage: 'en',
  publisher: { '@id': PERSON_ID },
}

/** Home → the profile itself; every other page → a WebPage under it. */
function jsonLdFor(route: (typeof routeMetadata)[number]): unknown[] {
  if (route.path === '/') {
    return [
      person,
      website,
      {
        '@context': 'https://schema.org',
        '@type': 'ProfilePage',
        url: `${DEPLOYMENT_URL}/`,
        mainEntity: { '@id': PERSON_ID },
        isPartOf: { '@id': WEBSITE_ID },
      },
    ]
  }

  const url = absoluteUrl(DEPLOYMENT_URL, route.path)
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      url,
      name: route.title,
      description: route.description,
      isPartOf: { '@id': WEBSITE_ID },
      about: { '@id': PERSON_ID },
      inLanguage: 'en',
    },
    // Breadcrumbs are what let Google render "Home › Projects & Publications"
    // in place of a bare URL in the result.
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${DEPLOYMENT_URL}/` },
        { '@type': 'ListItem', position: 2, name: route.title, item: url },
      ],
    },
  ]
}

const pages: SeoPage[] = publicRoutes.map((route): SeoPage => ({
  path: route.path,
  title: pageTitle(route.title),
  socialTitle: route.title ?? SITE_NAME,
  description: route.description,
  image: OG_IMAGE_PATH,
  imageSize: { width: 1200, height: 630 },
  imageAlt: `${SITE_NAME} — portfolio`,
  jsonLd: jsonLdFor(route),
  // The hero portrait is Home's largest element and HeroSection only asks for
  // it once the app has booted. Preloading it from the page head starts the
  // download alongside the entry script instead.
  preloads:
    route.path === '/' && profile.profile?.heroImage
      ? [{ rel: 'preload', as: 'image', href: profile.profile.heroImage, fetchPriority: 'high' }]
      : undefined,
}))

// Every view is a lazy chunk, so a first visit to a page used to fetch its
// chunk only after the entry script had run and the router asked for it.
// Naming each prerendered page's own chunk (plus the shared chunks and CSS it
// pulls in) in that page's head fetches them in parallel with the entry. The
// entry chunk itself is skipped: its <script> tag is already in the shell.
const ROUTE_VIEW_MODULES: Record<string, string> = {
  '/': '/src/views/Home/index.vue',
}

function routeChunkPreloads(bundle: Rollup.OutputBundle, moduleSuffix: string): SeoPreload[] {
  const chunks = Object.values(bundle).filter(
    (item): item is Rollup.OutputChunk => item.type === 'chunk',
  )
  const view = chunks.find((chunk) => chunk.facadeModuleId?.endsWith(moduleSuffix))
  if (!view) return []

  const byFile = new Map(chunks.map((chunk) => [chunk.fileName, chunk]))
  const scripts = new Set<string>()
  const styles = new Set<string>()
  const visit = (chunk: Rollup.OutputChunk) => {
    if (chunk.isEntry || scripts.has(chunk.fileName)) return
    scripts.add(chunk.fileName)
    chunk.viteMetadata?.importedCss.forEach((css) => styles.add(css))
    chunk.imports.forEach((file) => {
      const imported = byFile.get(file)
      if (imported) visit(imported)
    })
  }
  visit(view)

  return [
    ...[...styles].map((file): SeoPreload => ({ rel: 'preload', as: 'style', href: `/${file}` })),
    ...[...scripts].map((file): SeoPreload => ({ rel: 'modulepreload', href: `/${file}` })),
  ]
}

// Thin wrapper so the shared implementation never has to import Vite's types;
// see scripts/seo-build.ts.
function seoPrerender(options: SeoPrerenderOptions): Plugin {
  let outDir = 'dist'
  const chunkPreloads = new Map<string, SeoPreload[]>()
  return {
    name: 'seo-prerender',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    generateBundle(_output, bundle) {
      for (const [routePath, moduleSuffix] of Object.entries(ROUTE_VIEW_MODULES)) {
        chunkPreloads.set(routePath, routeChunkPreloads(bundle, moduleSuffix))
      }
    },
    closeBundle() {
      writeSeoOutput(outDir, {
        ...options,
        pages: options.pages.map((page) => {
          const extra = chunkPreloads.get(page.path)
          return extra?.length ? { ...page, preloads: [...(page.preloads ?? []), ...extra] } : page
        }),
      })
    },
  }
}

// `vite dev` has no dist/ to serve sitemap.xml from, so the link to it on
// /sitemap would fall through to the app's 404. Build it on request instead,
// from the same pages the production build writes it from.
function devSitemapPlugin(options: SeoPrerenderOptions): Plugin {
  return {
    name: 'sitemap-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== '/sitemap.xml') return next()
        res.setHeader('Content-Type', 'application/xml; charset=utf-8')
        res.end(buildSitemap(options))
      })
    },
  }
}

const seoOptions: SeoPrerenderOptions = {
  siteName: SITE_NAME,
  siteUrl: DEPLOYMENT_URL,
  pages,
  sitemap: true,
  sitemapOnNoindex: IS_BETA_BUILD,
  // The beta site is a byte-identical copy of production on another host,
  // and the stable footer links to it, so it is both duplicate content and
  // genuinely reachable. Runtime hostname checks cannot help here: this
  // <head> is stamped at build time, when there is no hostname.
  noindex: IS_BETA_BUILD,
  // The portfolio has no dated content of its own; the feed lives on the blog.
  rssUrl: `${BLOG_URL}/rss.xml`,
  rssTitle: `${SITE_NAME} · Blog`,
  notFound: {
    path: '/404',
    title: `Page Not Found · ${SITE_NAME}`,
    description: 'This page does not exist.',
    noindex: true,
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    // Resolves each <v-*> component and its styles from the templates that use
    // them, instead of main.ts registering the whole library.
    vuetify({ autoImport: true }),
    yaml(),
    // Opt-in, because the report costs build time and nobody needs it on a
    // deploy: `npm run analyze`. Deliberately written outside dist/ -- a report
    // emitted into dist/ would be published with the site and hand a reader a
    // complete map of the bundle.
    ...(process.env.ANALYZE
      ? [
          visualizer({
            filename: 'bundle-report.html',
            gzipSize: true,
            brotliSize: true,
            // `open: true` breaks any headless or CI build.
            open: false,
          }) as Plugin,
        ]
      : []),
    seoPrerender(seoOptions),
    devSitemapPlugin(seoOptions),
  ],
  base: '/',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // Framework-free modules this app shares with the blog under blogs/.
      '@shared': fileURLToPath(new URL('./shared', import.meta.url))
    }
  }
})
