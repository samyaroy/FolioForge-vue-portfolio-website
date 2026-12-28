// The site's light/dark theme.
//
// `html.dark` is the single switch: Tailwind's `dark:` variants, the colour
// variables in src/style.css and the skeletons all key off it, and main.ts
// mirrors it into Vuetify. The inline script in index.html sets the class
// before the first paint, so a reload never flashes the wrong theme; this module
// takes over from there. Keep STORAGE_KEY in step with that script.
import { readonly, ref } from 'vue'

type Theme = 'light' | 'dark'

const STORAGE_KEY = 'theme'
const root = document.documentElement
const systemDark = window.matchMedia('(prefers-color-scheme: dark)')

const dark = ref(root.classList.contains('dark'))
export const isDark = readonly(dark)

/** The visitor's own choice, or null while they are following their system. */
function storedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    // Storage can be blocked outright; the toggle still works for this visit.
    return null
  }
}

function apply(next: boolean): void {
  dark.value = next
  root.classList.toggle('dark', next)
  root.style.colorScheme = next ? 'dark' : 'light'
}

export function toggleTheme(): void {
  const next = !dark.value
  apply(next)
  try {
    localStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light')
  } catch {
    // See storedTheme().
  }
}

function syncTheme(): void {
  const stored = storedTheme()
  apply(stored ? stored === 'dark' : systemDark.matches)
}

// Follow the system only until the visitor chooses for themselves.
systemDark.addEventListener('change', () => {
  if (!storedTheme()) syncTheme()
})

// Keep other open tabs in step. `key` is null when storage is cleared.
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY || event.key === null) syncTheme()
})
