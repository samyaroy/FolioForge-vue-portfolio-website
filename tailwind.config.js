import colors from 'tailwindcss/colors'
import plugin from 'tailwindcss/plugin'

// Dark mode swaps the values behind the utilities rather than asking every
// template for a `dark:` twin, so `bg-slate-50` or `text-gray-600` in new code is
// already themed. Light values are Tailwind's own.

// Neutrals flip end for end. 950 is left out: it is only used for scrims, which
// stay dark in both themes.
const DARK_NEUTRALS = {
  50: '#0b1118',
  100: '#1b2634',
  200: '#263445',
  300: '#35465a',
  400: '#7d90a6',
  500: '#93a5ba',
  600: '#b0bfd0',
  700: '#cbd5e1',
  800: '#e2e8f0',
  900: '#f1f5f9',
}

// Tinted chips: pale fills go deep, and the dark text on them goes pale. The
// mid shades (borders, icons) read on either background and are not touched.
const HUES = ['red', 'amber', 'green', 'emerald', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'pink', 'rose']
const DARK_FILLS = { 50: 950, 100: 900 }
const DARK_TEXT = { 600: 400, 700: 300, 800: 200 }

const channels = (hex) => hex.match(/[0-9a-f]{2}/gi).map((part) => parseInt(part, 16)).join(' ')
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`
const scale = (name, shades) =>
  Object.fromEntries(Object.keys(shades).map((shade) => [shade, token(`${name}-${shade}`)]))
const hueScales = (shades) => Object.fromEntries(HUES.map((hue) => [hue, scale(hue, shades)]))

const lightVars = {}
const darkVars = {}
for (const name of ['slate', 'gray']) {
  for (const [shade, hex] of Object.entries(DARK_NEUTRALS)) {
    lightVars[`--${name}-${shade}`] = channels(colors[name][shade])
    darkVars[`--${name}-${shade}`] = channels(hex)
  }
}
for (const hue of HUES) {
  for (const [shade, darkShade] of Object.entries({ ...DARK_FILLS, ...DARK_TEXT })) {
    lightVars[`--${hue}-${shade}`] = channels(colors[hue][shade])
    darkVars[`--${hue}-${shade}`] = channels(colors[hue][darkShade])
  }
}

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      gridTemplateColumns: {
        20: 'repeat(20, minmax(0, 1fr))',
      },
      // The site's own palette. shadcn-vue's init replaced primary/secondary/
      // accent with hsl(var(--*)) from its neutral theme, which recoloured the
      // ~15 existing text-primary/bg-primary/border-primary usages. The brand
      // values are authoritative here; `foreground` is kept so shadcn-vue
      // components that pair bg-primary with text-primary-foreground still work.
      colors: {
        slate: scale('slate', DARK_NEUTRALS),
        gray: scale('gray', DARK_NEUTRALS),
        // Themed site colours; values are in src/style.css.
        steel: token('steel'),
        brand: token('brand'),
        link: token('link'),
        hairline: token('hairline'),
        timeline: token('timeline'),
        panel: token('panel'),
        base_black: {
          DEFAULT: token('ink'),
          700: '#1565c0',
        },
        primary: {
          DEFAULT: '#1980e6',
          700: '#0d47a1',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: '#0e141b',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        accent: {
          DEFAULT: '#10b981',
          foreground: 'hsl(var(--accent-foreground))',
        },

        // shadcn-vue's remaining tokens: none of these names existed before, so
        // they add capability without changing any current utility.
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        chart: {
          1: 'hsl(var(--chart-1))',
          2: 'hsl(var(--chart-2))',
          3: 'hsl(var(--chart-3))',
          4: 'hsl(var(--chart-4))',
          5: 'hsl(var(--chart-5))',
        },
      },
      // Per-property, so `text-white` on a blue button stays white while
      // `bg-white` becomes the dark card surface.
      backgroundColor: {
        white: token('surface'),
        ...hueScales(DARK_FILLS),
      },
      textColor: {
        primary: { DEFAULT: token('brand') },
        ...hueScales(DARK_TEXT),
      },
      // No borderRadius override: the init remapped lg/md/sm to var(--radius),
      // which resized every rounded-md (18 uses) and rounded-sm (2) in the app.
      // shadcn-vue components fall back to Tailwind's defaults, which match.
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    plugin(({ addBase }) => addBase({ ':root': lightVars, 'html.dark': darkVars })),
  ],
}
