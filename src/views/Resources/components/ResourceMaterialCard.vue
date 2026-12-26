<template>
  <!-- The title's link is stretched over the whole card, rather than the card
       being the link, so the instructor's name can carry a link of its own. -->
  <div
    class="group relative flex flex-wrap items-stretch gap-x-4 gap-y-2 border-b border-slate-200 pb-4 no-underline last:border-b-0"
  >
    <div class="flex w-12 shrink-0 justify-center pt-1">
      <div class="flex size-10 items-center justify-center overflow-hidden rounded-full bg-[#1980e6]/10 text-[#1980e6]">
        <LogoImage
          v-if="showImage"
          :src="logoSrc"
          :name="logoTitle"
          class="size-5 object-contain"
          loading="lazy"
          @error="imageFailed = true"
          @load="handleImageLoad"
        />
        <v-icon v-else size="20">{{ fallbackIcon }}</v-icon>
      </div>
    </div>

    <div class="min-w-0 flex-1 basis-40">
      <div class="flex items-start justify-between gap-3">
        <h3
          class="font-semibold text-[#0e141b]"
          :class="material.url ? 'group-hover:text-[#1980e6]' : ''"
        >
          <a
            v-if="material.url"
            :href="material.url"
            target="_blank"
            rel="noopener noreferrer"
            class="font-semibold text-inherit no-underline hover:text-[#1980e6] after:absolute after:inset-0 after:content-['']"
          >{{ material.title }}</a>
          <template v-else>{{ material.title }}</template>
        </h3>
      </div>
      <p v-if="material.description" class="content-justify mt-2 text-sm leading-6 text-gray-600">
        {{ material.description }}
      </p>
      <p
        v-if="material.instructor || material.distributor"
        class="mt-2 text-xs leading-5 text-gray-500"
      >
        <span v-if="material.instructor" class="[&_a]:relative [&_a]:z-10">
          <SmartLink :text="material.instructor" type="Person" />
        </span>
        <span v-if="material.instructor && material.distributor"> · </span>
        <span v-if="material.distributor">{{ material.distributor }}</span>
      </p>
    </div>

    <!-- Wraps under the text on a narrow pane instead of stealing ~60px from
         the title, which is the wider column of the two. -->
    <div v-if="material.paid || material.url" class="flex shrink-0 items-center ml-16 sm:ml-0">
      <!-- Paid material swaps "Visit" for a rupee badge, whether or not it
           links anywhere; a link still opens from the card as a whole. -->
      <span
        v-if="material.paid"
        class="inline-flex items-center text-gray-400"
        title="Paid: not available for free"
      >
        <v-icon size="20" aria-hidden="true">mdi-currency-inr</v-icon>
        <span class="sr-only">Paid, not available for free</span>
      </span>
      <span v-else class="inline-flex items-center gap-1 whitespace-nowrap text-sm font-semibold text-[#1980e6]">
        Visit
        <v-icon size="16" class="arrow-jiggle">
          mdi-arrow-right
        </v-icon>
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import LogoImage from '@/components/ui/LogoImage.vue'
import SmartLink from '@/components/SmartLink.vue'
import { logoName, logoUrl } from '@/config/mediaAssets'

const props = defineProps({
  material: {
    type: Object,
    required: true,
  },
})

// Set when a logo image fails to load (or resolves to a generic default),
// so we fall back to an mdi icon.
const imageFailed = ref(false)

const normalizedMeta = computed(() => String(props.material.meta || '').trim().toLowerCase())

// mdi icon chosen from `meta` — the final fallback when no logo image renders.
const metaIcon = computed(() => {
  const iconsByMeta = {
    book: 'mdi-book-open-variant',
    course: 'mdi-school-outline',
    guide: 'mdi-map-outline',
    tutorial: 'mdi-lightbulb-on-outline',
    video: 'mdi-play-circle-outline',
    'video series': 'mdi-play-box-multiple-outline',
    'workshop playlist': 'mdi-play-box-multiple-outline',
  }

  return iconsByMeta[normalizedMeta.value] || 'mdi-file-document-outline'
})

// Optional `logo` from content overrides the auto source icon. It accepts an
// mdi-* token, a full URL, an absolute path, or a bare logo name ('NPTEL'),
// which mediaAssets resolves against the hosted logo base.
const overrideLogo = computed(() => String(props.material.logo || '').trim())
const overrideIsMdi = computed(() => overrideLogo.value.startsWith('mdi-'))

// Favicon of the link's domain (e.g. a youtube.com link -> the YouTube mark).
const faviconSrc = computed(() => {
  if (!props.material.url) return ''
  try {
    const { hostname } = new URL(props.material.url)
    return `https://www.google.com/s2/favicons?domain=${hostname}&sz=64`
  } catch {
    return ''
  }
})

// Metas whose mdi icon beats the link's favicon. A book has no meaningful
// domain, and a workshop playlist should read as video whichever university
// happens to host it -- otherwise the badge shows that host's favicon and the
// card gives no hint that it is something to watch.
const META_PREFERS_ICON = new Set(['book', 'workshop playlist'])

// The image shown in the badge: an explicit logo wins; otherwise the favicon,
// except for the metas above, which always fall back to their mdi icon.
const logoSrc = computed(() => {
  const override = overrideLogo.value
  if (override) {
    if (overrideIsMdi.value) return ''
    if (/^https?:\/\//.test(override) || override.startsWith('/')) return override
    return logoUrl(override)
  }

  if (META_PREFERS_ICON.has(normalizedMeta.value)) return ''
  return faviconSrc.value
})

// Hover text for the badge: a named logo ('NPTEL') shows the institute's full
// name; a favicon or image URL shows the distributor it stands for.
const logoTitle = computed(() => {
  const override = overrideLogo.value
  if (override && !overrideIsMdi.value && !/^https?:\/\//.test(override) && !override.startsWith('/')) {
    return logoName(override)
  }
  return props.material.distributor || ''
})

const usingFavicon = computed(() => Boolean(logoSrc.value) && logoSrc.value === faviconSrc.value)

const showImage = computed(() => Boolean(logoSrc.value) && !imageFailed.value)
const fallbackIcon = computed(() => (overrideIsMdi.value ? overrideLogo.value : metaIcon.value))

// Google's favicon service returns a generic 16x16 globe when a domain has no
// real favicon. Detect that undersized result and fall back to the mdi icon
// instead. Only applies to the auto favicon, never to explicit `logo` overrides.
function handleImageLoad(event) {
  if (!usingFavicon.value) return
  if (event.target?.naturalWidth && event.target.naturalWidth < 32) {
    imageFailed.value = true
  }
}
</script>
