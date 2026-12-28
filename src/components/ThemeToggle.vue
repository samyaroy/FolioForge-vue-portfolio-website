<template>
  <!-- The icon shows where the button leads: a moon while light, a sun while
       dark. The colour comes from the text, so it follows the theme. -->
  <button
    type="button"
    class="theme-toggle"
    :aria-label="label"
    :title="label"
    @click="toggleTheme"
  >
    <v-icon size="20">{{ isDark ? 'mdi-white-balance-sunny' : 'mdi-weather-night' }}</v-icon>
  </button>
</template>

<script setup>
import { computed } from 'vue'
import { isDark, toggleTheme } from '@/utils/theme'

const label = computed(() => (isDark.value ? 'Switch to light theme' : 'Switch to dark theme'))
</script>

<style scoped>
/* Scoped so it outweighs the global `button` rule in style.css. */
.theme-toggle {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  padding: 0;
  border: 0;
  border-radius: 9999px;
  background: transparent;
  color: rgb(var(--ink));
  transition: background-color 200ms ease, color 200ms ease;
}

.theme-toggle:hover {
  background: rgb(var(--slate-100));
  color: rgb(var(--brand));
}
</style>
