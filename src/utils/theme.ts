// The site's light/dark theme.
//
// `html.dark` is the single switch: Tailwind's `dark:` variants, the colour
// variables in src/style.css and the skeletons all key off it, and main.ts
// mirrors it into Vuetify. The inline script in index.html sets the class
// before the first paint, so a reload never flashes the wrong theme; this module
// takes over from there. Keep STORAGE_KEY in step with that script.
//
// Light is the default for everyone, whatever their device is set to; dark is
// only ever the visitor's own choice.
import { readonly, ref } from 'vue'

type Theme = 'light' | 'dark'

const STORAGE_KEY = 'theme'
const root = document.documentElement

const dark = ref(root.classList.contains('dark'))
export const isDark = readonly(dark)

/** The visitor's own choice, or null if they have not made one. */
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
  apply(storedTheme() === 'dark')
}

// Keep other open tabs in step. `key` is null when storage is cleared.
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY || event.key === null) syncTheme()
})
