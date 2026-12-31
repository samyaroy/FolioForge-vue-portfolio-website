<template>
  <!-- A rendered tooltip rather than a native `title`: that one only appears
       after the cursor rests on the logo, and never in some embedded browsers. -->
  <v-tooltip :text="label" location="top" :disabled="!label" content-class="!text-[0.8125rem]">
    <template #activator="{ props: activator }">
      <img v-bind="mergeProps($attrs, activator)" :src="src || logoUrl(logo)" :alt="label" class="logo-image">
    </template>
  </v-tooltip>
</template>

<script setup>
// An institute logo that shows the institute's full name on hover. Names come
// from src/metadata/logoMetadata.yml through logoName().
import { computed, mergeProps } from 'vue'
import { logoName, logoUrl } from '@/config/mediaAssets'

// Classes and listeners (@error, @load) belong on the <img>, not the tooltip.
defineOptions({ inheritAttrs: false })

const props = defineProps({
  // Bare logo name from content, e.g. 'IITM'.
  logo: { type: String, default: '' },
  // For images not served from the logo host (favicons, society logos).
  src: { type: String, default: '' },
  // Tooltip text when the logo is not listed in logoMetadata.yml.
  name: { type: String, default: '' }
})

const label = computed(() => props.name || logoName(props.logo))
</script>

<style scoped>
/* Most institute logos are dark artwork on a transparent ground, so in dark mode
   they keep the white they were drawn for. The margin around the artwork is a
   shadow because that takes no layout space: padding would shrink the logo inside
   the height each page gives it. Set --logo-margin where 5px does not suit, and
   leave at least twice that between neighbouring logos. */
:global(html.dark .logo-image) {
  border-radius: 4px;
  background: #ffffff;
  box-shadow: 0 0 0 var(--logo-margin, 5px) #ffffff;
}
</style>
