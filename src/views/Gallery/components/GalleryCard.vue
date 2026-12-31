<template>
  <!-- The card holds a shimmer placeholder until its lead image resolves. The
       fallback below mirrors the real card's proportions so the swap does not
       shift the grid. Bones per card live in src/bones/. -->
  <Skeleton
    :name="skeletonName"
    :loading="isCardLoading"
    animate="shimmer"
    class="gallery-card-shell h-full w-full"
  >
    <template #fallback>
      <div class="gallery-card-frame">
        <article class="flex h-full min-h-[30rem] flex-col overflow-hidden rounded-[12px] bg-white shadow-[0_12px_32px_-4px_rgba(14,20,27,0.08)] ring-1 ring-slate-900/5">
          <div class="flex items-start justify-between gap-4 px-4 pt-4">
            <div class="flex min-w-0 w-3/10 items-center gap-2">
              <div class="h-7 w-7 rounded-[6px] bg-slate-200" />
              <div class="flex min-w-0 flex-1 flex-col gap-2">
                <div class="h-3 w-20 rounded-full bg-slate-200" />
                <div class="h-3 w-16 rounded-full bg-slate-100" />
              </div>
            </div>
            <div class="flex w-7/10 shrink-0 flex-col items-end gap-2">
              <div class="h-3 w-24 rounded-full bg-slate-200" />
              <div class="h-3 w-28 rounded-full bg-slate-100" />
            </div>
          </div>

          <div class="mt-5 h-[240px] bg-slate-100 sm:h-[260px]" />

          <div class="flex flex-1 flex-col gap-4 p-4 sm:p-6">
            <div class="space-y-2">
              <div class="h-5 w-4/5 rounded-full bg-slate-200" />
              <div class="h-5 w-3/5 rounded-full bg-slate-100" />
            </div>
            <div class="space-y-2">
              <div class="h-3 w-full rounded-full bg-slate-100" />
              <div class="h-3 w-11/12 rounded-full bg-slate-100" />
              <div class="h-3 w-3/4 rounded-full bg-slate-100" />
            </div>
            <div class="mt-auto flex gap-2">
              <div class="h-6 w-16 rounded-[5px] bg-blue-100/60" />
              <div class="h-6 w-20 rounded-[5px] bg-blue-100/40" />
            </div>
          </div>
        </article>
      </div>
    </template>

    <div class="gallery-card-frame">
  <article
    class="group relative flex h-full flex-col overflow-hidden rounded-[12px] bg-white shadow-[0_12px_32px_-4px_rgba(14,20,27,0.08)] ring-1 ring-slate-900/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_42px_-10px_rgba(14,20,27,0.14)]"
    :class="[
      compactLayout ? 'min-h-[28rem]' : 'min-h-[30rem]',
      { 'ring-primary/20 shadow-[0_18px_42px_-12px_rgba(24,128,230,0.2)]': item.featured },
    ]">
    <div class="flex items-start justify-between gap-4 px-4 pt-4">
      <div class="flex min-w-0 w-3/10 items-center gap-2">
        <div v-if="platformIcon"
          class="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-white shadow-[0_10px_24px_-16px_rgba(14,20,27,0.75)]"
          :class="platformBadgeClass">
          <v-icon size="18">{{ platformIcon }}</v-icon>
        </div>

        <div class="min-w-0">
          <p class="truncate leading-tight text-xs font-semibold text-base_black block">
            <span class="block">{{ platformLabel }}</span>
            <span v-if="formattedDate" class="text-[11px] font-medium text-slate-600/80">
              {{ formattedDate }}
            </span>
          </p>
        </div>
      </div>
      <div class="flex w-7/10 shrink-0 self-stretch flex-col items-end justify-end gap-1">
        <span v-if="item.event" class="inline-flex w-full items-center justify-end rounded-[6px] text-[11px] text-right text-slate-600/80">
          <v-icon size="14" class="mr-1 shrink-0 text-grey-500">mdi-pillar</v-icon>
          <span class="truncate">{{ item.event }}</span>
        </span>
        <span v-if="item.location" class="inline-flex w-full items-center justify-end rounded-[6px] text-[11px] text-right text-slate-600/80">
          <v-icon size="14" class="mr-1 shrink-0 text-grey-500">mdi-map-marker</v-icon>
          <span class="truncate">{{ item.location }}</span>
        </span>
      </div>
    </div>

    <div class="relative mt-5 h-[240px] overflow-hidden bg-slate-100 sm:h-[260px]">
      <span
        v-if="item.featured"
        class="absolute right-3 top-3 z-10 inline-flex items-center justify-center rounded-[8px] bg-white/90 p-2 shadow-[0_12px_24px_-14px_rgba(14,20,27,0.65)] ring-1 ring-slate-900/10 backdrop-blur-sm">
        <v-icon size="16" class="text-yellow-500">mdi-star</v-icon>
      </span>
      <button
        type="button"
        class="absolute bottom-3 right-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-white/70 bg-white/90 p-0 text-slate-700 shadow-[0_12px_24px_-14px_rgba(14,20,27,0.65)] backdrop-blur-sm transition-colors hover:border-white hover:bg-white hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
        :aria-label="`Zoom image: ${item.title || 'gallery item'}`"
        @click="openZoom"
      >
        <v-icon size="20">mdi-magnify-plus-outline</v-icon>
      </button>
      <Transition :name="slideTransitionName">
        <div :key="currentIndex" class="absolute inset-0">
          <img :src="currentImage" :alt="resolvedAlt"
            class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" loading="lazy"
            @load="handleSlideLoad"
            @error="handleImageError">
        </div>
      </Transition>

      <template v-if="hasMultipleImages">
        <button
          type="button"
          class="absolute left-3 top-1/2 z-10 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 p-0 text-slate-700 shadow-[0_12px_24px_-14px_rgba(14,20,27,0.65)] backdrop-blur-sm transition-colors hover:border-white hover:bg-white hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary"
          aria-label="Previous image"
          @click="showPrevImage"
        >
          <v-icon size="22">mdi-chevron-left</v-icon>
        </button>
        <button
          type="button"
          class="absolute right-3 top-1/2 z-10 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 p-0 text-slate-700 shadow-[0_12px_24px_-14px_rgba(14,20,27,0.65)] backdrop-blur-sm transition-colors hover:border-white hover:bg-white hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary"
          aria-label="Next image"
          @click="showNextImage"
        >
          <v-icon size="22">mdi-chevron-right</v-icon>
        </button>
        <div class="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-slate-950/40 px-2 py-1 backdrop-blur-sm">
          <button
            v-for="(image, index) in images"
            :key="index"
            type="button"
            class="relative h-1.5 overflow-hidden rounded-full p-0 transition-all"
            :class="index === currentIndex ? 'w-5 bg-[#fff]/40' : 'w-1.5 bg-[#fff]/60 hover:bg-[#fff]/80'"
            :aria-label="`Show image ${index + 1} of ${images.length}`"
            :aria-current="index === currentIndex"
            @click="showImageAt(index)"
          >
            <span
              v-if="index === currentIndex"
              :key="`dot-progress-${isZoomOpen}`"
              class="gallery-dot-progress absolute inset-0 rounded-full bg-[#fff]"
              :style="dotProgressStyle"
            />
          </button>
        </div>
      </template>
    </div>

    <div
      class="relative flex flex-1 flex-col p-4 sm:p-6"
      :class="compactLayout ? 'gap-3' : 'gap-4'"
    >
      <h2
        class="font-serif font-semibold leading-tight tracking-[-0.02em] text-base_black"
        :class="compactLayout ? 'min-h-[2.65rem] text-[1.05rem]' : 'min-h-[3.125rem] text-[1.25rem]'"
      >
        {{ item.title }}
      </h2>

      <!-- Justified on phones too, unlike the content-justify helper: a phone card
           is about as wide as a tablet card, so it holds up just as well. -->
      <div
        class="text-justify text-slate-500"
        :class="compactLayout ? 'min-h-[7.5rem] text-[0.82rem] leading-6' : 'min-h-[8.75rem] text-[0.90rem] leading-7'"
      >
        <CaptionContent v-if="hasCaption" :text="item.caption" />
      </div>
      <!-- Each action is a fixed 40px target, so the tag list takes the
           remaining space rather than a 90/10 split that overflows on a narrow
           card. The row always renders now: every card is shareable, even one
           with no tags and no external link. -->
      <div class="mt-auto flex w-full items-end gap-4">
        <div class="min-w-0 flex-1">
          <ul v-if="visibleTags.length" class="flex flex-wrap gap-2" aria-label="Gallery item tags">
            <li v-for="tag in visibleTags" :key="tag"
              class="rounded-[5px] bg-blue-100/50 px-1.5 py-1 text-[10px] font-semibold uppercase tracking-[0.10em] text-slate-600">
              {{ tag }}
            </li>
          </ul>
        </div>

        <div class="flex shrink-0 items-center justify-end">
          <ShareMenu
            :content="shareContent"
            :trigger-class="ACTION_BUTTON_CLASS"
            :trigger-label="`Share: ${item.title || 'gallery item'}`"
            heading="Share this moment"
            :icon-size="18"
          />
          <a v-if="item.externalUrl" :href="item.externalUrl" target="_blank" rel="noopener noreferrer"
            :class="`${ACTION_BUTTON_CLASS} no-underline`"
            aria-label="Open milestone">
            <AnimatedIcon name="external-link" :size="18" />
          </a>
        </div>
      </div>
    </div>
  </article>
    </div>
  </Skeleton>

  <Teleport to="body">
    <Transition name="gallery-zoom-fade">
      <div
        v-if="isZoomOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 dark:bg-black/80 px-4 py-6"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="zoomTitleId"
        @click.self="closeZoom"
      >
        <div class="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-lg bg-slate-950 shadow-2xl">
          <header class="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3">
            <h2 :id="zoomTitleId" class="truncate text-base font-semibold text-white">
              {{ item.title || 'Gallery image' }}
            </h2>

            <button
              type="button"
              class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] bg-[#fff]/10 p-0 text-white transition-colors hover:bg-[#fff]/20 focus:outline-none focus:ring-2 focus:ring-white/70"
              aria-label="Close image zoom"
              @click="closeZoom"
            >
              <v-icon size="22">mdi-close</v-icon>
            </button>
          </header>

          <div class="relative flex min-h-0 flex-1 items-center justify-center bg-black">
            <img
              :src="currentImage"
              :alt="resolvedAlt"
              class="max-h-[82vh] w-full object-contain"
            >

            <template v-if="hasMultipleImages">
              <button
                type="button"
                class="absolute left-4 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#fff]/10 p-0 text-white transition-colors hover:bg-[#fff]/20 focus:outline-none focus:ring-2 focus:ring-white/70"
                aria-label="Previous image"
                @click="showPrevImage"
              >
                <v-icon size="26">mdi-chevron-left</v-icon>
              </button>
              <button
                type="button"
                class="absolute right-4 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#fff]/10 p-0 text-white transition-colors hover:bg-[#fff]/20 focus:outline-none focus:ring-2 focus:ring-white/70"
                aria-label="Next image"
                @click="showNextImage"
              >
                <v-icon size="26">mdi-chevron-right</v-icon>
              </button>
              <div class="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-[#fff]/10 px-3 py-1 text-xs font-medium text-white">
                {{ currentIndex + 1 }} / {{ images.length }}
              </div>
            </template>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import Skeleton from 'boneyard-js/vue'
import '@/bones/gallery'
import CaptionContent from '@/components/CaptionContent.vue'
import ShareMenu from '@/components/ShareMenu.vue'
import AnimatedIcon from '@/components/ui/AnimatedIcon.vue'
import { captionPlainText } from '@/utils/captionText'
import { galleryItemShareUrl } from '@/utils/shareLinks'
import galleryFallbackSample from '@shared/assets/gallery-fallback-sample.svg'

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
  compactLayout: {
    type: Boolean,
    default: false,
  },
})

// The two card actions in the footer -- share, and the external link -- so the
// pair keeps one hit area and one colour treatment.
const ACTION_BUTTON_CLASS = 'inline-flex h-10 w-10 shrink-0 items-center justify-center bg-transparent p-0 text-blue-500 hover:text-blue-800 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2'

const formatter = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

const visibleTags = computed(() => (
  Array.isArray(props.item.tags)
    ? props.item.tags
      .filter(tag => typeof tag === 'string' && tag.trim())
    : []
))
const hasCaption = computed(() => (
  typeof props.item.caption === 'string' && props.item.caption.trim().length > 0
))
const AUTO_ROTATE_INTERVAL = 6000
const failedIndices = ref(new Set())
const currentIndex = ref(0)
const slideDirection = ref('next')
const isZoomOpen = ref(false)
// The slide on screen has loaded (or failed). Rotation counts its interval from
// then, so a slow photo is shown late rather than skipped before it appears.
const isSlideReady = ref(false)
let autoRotateTimer = null
const images = computed(() => {
  if (Array.isArray(props.item.images) && props.item.images.length) {
    return props.item.images
  }

  const remoteImage = typeof props.item.image === 'string'
    ? props.item.image.trim()
    : ''

  return remoteImage ? [remoteImage] : []
})
const hasMultipleImages = computed(() => images.value.length > 1)

// Each card looks up a bone by id (src/bones/gallery-card-*.bones.json) and
// shows it until the lead image lands. A card with no image has nothing to wait
// for, so it never enters the loading state.
const imageLoaded = ref(false)
const skeletonName = computed(() => `gallery-card-${props.item.id || 'default'}`)
const isCardLoading = computed(() => Boolean(images.value.length) && !imageLoaded.value)

function handleImageLoad() {
  imageLoaded.value = true
}

// A card with no bone yet (a new entry before `npm run boneyard:build`) gets
// only boneyard's #fallback slot, so the <img> never mounts and its load/error
// never fire. Probe the lead image off-DOM so the card is released either way;
// on failure the real <img> then mounts, errors, and shows the sample artwork.
watch(() => images.value[0], (source) => {
  if (!source || typeof Image === 'undefined') return

  const probe = new Image()
  const release = () => {
    if (images.value[0] === source) handleImageLoad()
  }
  probe.onload = release
  probe.onerror = release
  probe.src = source
}, { immediate: true })
const slideTransitionName = computed(() => `gallery-slide-${slideDirection.value}`)
const dotProgressStyle = computed(() => ({
  animationDuration: `${AUTO_ROTATE_INTERVAL}ms`,
  animationPlayState: isZoomOpen.value || !isSlideReady.value ? 'paused' : 'running',
}))
const currentImage = computed(() => {
  const source = images.value[currentIndex.value]

  return !source || failedIndices.value.has(currentIndex.value)
    ? galleryFallbackSample
    : source
})
// A new source on screen (another slide, or the fallback after a failure) has
// to load before rotation moves on from it.
watch(currentImage, () => {
  isSlideReady.value = false
  stopAutoRotate()
})
// The image on screen, but only when it is a real one — the fallback artwork is
// a local placeholder, and there is nothing worth handing Instagram in it.
const shareImageUrl = computed(() => {
  const source = images.value[currentIndex.value]

  return source && !failedIndices.value.has(currentIndex.value) ? source : ''
})

// Follows the visible image, so sharing a multi-image card offers whichever
// photo the visitor is actually looking at.
const shareContent = computed(() => ({
  url: galleryItemShareUrl(props.item.id),
  title: props.item.title || props.item.event || 'Gallery moment',
  text: captionPlainText(props.item.caption),
  hashtags: visibleTags.value,
  imageUrl: shareImageUrl.value || undefined,
}))

const platformKey = computed(() => getPlatformKey(props.item.type))
const platformLabel = computed(() => getPlatformLabel(platformKey.value))

const platformIcon = computed(() => {
  if (platformKey.value === 'instagram') return 'mdi-instagram'
  if (platformKey.value === 'linkedin') return 'mdi-linkedin'
  if (platformKey.value === 'youtube') return 'mdi-youtube'
  if (platformKey.value === 'zoom') return 'mdi-video'
  if (platformKey.value === 'twitter') return 'mdi-twitter'
  return 'mdi-image-outline'
})

const platformBadgeClass = computed(() => {
  if (platformKey.value === 'instagram') return 'bg-gradient-to-br from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]'
  if (platformKey.value === 'linkedin') return 'bg-[#0a66c2]'
  if (platformKey.value === 'youtube') return 'bg-[#ff0000]'
  if (platformKey.value === 'zoom') return 'bg-[#0b5cff]'
  if (platformKey.value === 'twitter') return 'bg-[#0f172a]'
  return 'bg-[#004f9a]'
})

const resolvedAlt = computed(() => (
  props.item.alt || props.item.title || 'Gallery item preview'
))
const zoomTitleId = computed(() => {
  const itemId = props.item.id || props.item.title || 'item'
  const normalizedId = String(itemId)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return `gallery-zoom-title-${normalizedId || 'item'}`
})

const formattedDate = computed(() => formatDate(props.item.date))

watch(() => props.item.id, () => {
  currentIndex.value = 0
  failedIndices.value = new Set()
  closeZoom()
  startAutoRotate()
})

watch(isZoomOpen, (isOpen) => {
  if (isOpen) stopAutoRotate()
  else startAutoRotate()

  if (typeof document === 'undefined') return

  if (isOpen) {
    document.addEventListener('keydown', handleZoomKeydown)
    document.body.style.overflow = 'hidden'
    return
  }

  document.removeEventListener('keydown', handleZoomKeydown)
  document.body.style.overflow = ''
})

onBeforeUnmount(() => {
  stopAutoRotate()

  if (typeof document === 'undefined') return

  document.removeEventListener('keydown', handleZoomKeydown)
  document.body.style.overflow = ''
})

function formatDate(value) {
  if (!value) return ''

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number)
    return formatter.format(new Date(year, month - 1, day))
  }

  const parsedDate = new Date(value)
  if (Number.isNaN(parsedDate.getTime())) return value

  return formatter.format(parsedDate)
}

function getPlatformKey(value) {
  const normalizedType = typeof value === 'string'
    ? value.trim().toLowerCase()
    : ''

  if (normalizedType === 'instagram') return 'instagram'
  if (normalizedType === 'linkedin') return 'linkedin'
  if (normalizedType === 'youtube') return 'youtube'
  if (normalizedType === 'zoom') return 'zoom'
  if (normalizedType === 'twitter') return 'twitter'
  return 'gallery'
}

function getPlatformLabel(value) {
  if (value === 'instagram') return 'Instagram'
  if (value === 'linkedin') return 'LinkedIn'
  if (value === 'youtube') return 'YouTube'
  if (value === 'zoom') return 'Zoom'
  if (value === 'twitter') return 'Twitter'
  return 'Uploaded'
}

function handleSlideLoad() {
  handleImageLoad()
  markSlideReady()
}

function markSlideReady() {
  isSlideReady.value = true
  startAutoRotate()
}

function handleImageError() {
  // Release the skeleton on failure too, otherwise a dead image URL leaves the
  // card shimmering forever instead of falling back to the sample artwork.
  imageLoaded.value = true
  // Likewise release rotation. When the fallback artwork takes over, the
  // currentImage watcher holds rotation again until that has loaded.
  markSlideReady()

  if (failedIndices.value.has(currentIndex.value)) return

  const nextFailedIndices = new Set(failedIndices.value)
  nextFailedIndices.add(currentIndex.value)
  failedIndices.value = nextFailedIndices
}

function stopAutoRotate() {
  if (autoRotateTimer) {
    clearTimeout(autoRotateTimer)
    autoRotateTimer = null
  }
}

// One timeout per slide rather than an interval: the next slide's load starts
// the timer again.
function startAutoRotate() {
  stopAutoRotate()

  if (!hasMultipleImages.value || isZoomOpen.value || !isSlideReady.value) return

  autoRotateTimer = setTimeout(() => {
    autoRotateTimer = null
    slideDirection.value = 'next'
    currentIndex.value = (currentIndex.value + 1) % images.value.length
  }, AUTO_ROTATE_INTERVAL)
}

function showImageAt(index, direction = '') {
  const total = images.value.length
  if (total === 0) return

  const nextIndex = ((index % total) + total) % total
  slideDirection.value = direction || (nextIndex >= currentIndex.value ? 'next' : 'prev')
  currentIndex.value = nextIndex
  startAutoRotate()
}

function showPrevImage() {
  showImageAt(currentIndex.value - 1, 'prev')
}

function showNextImage() {
  showImageAt(currentIndex.value + 1, 'next')
}

function openZoom() {
  isZoomOpen.value = true
}

function closeZoom() {
  isZoomOpen.value = false
}

function handleZoomKeydown(event) {
  if (event.key === 'Escape') {
    closeZoom()
    return
  }

  if (!hasMultipleImages.value) return

  if (event.key === 'ArrowRight') showNextImage()
  else if (event.key === 'ArrowLeft') showPrevImage()
}
</script>

<style scoped>
.gallery-dot-progress {
  transform-origin: left;
  animation: gallery-dot-fill linear both;
}

@keyframes gallery-dot-fill {
  from {
    transform: scaleX(0);
  }

  to {
    transform: scaleX(1);
  }
}

.gallery-slide-next-enter-active,
.gallery-slide-next-leave-active,
.gallery-slide-prev-enter-active,
.gallery-slide-prev-leave-active {
  transition: transform 450ms ease;
}

.gallery-slide-next-enter-from {
  transform: translateX(100%);
}

.gallery-slide-next-leave-to {
  transform: translateX(-100%);
}

.gallery-slide-prev-enter-from {
  transform: translateX(-100%);
}

.gallery-slide-prev-leave-to {
  transform: translateX(100%);
}

.gallery-zoom-fade-enter-active,
.gallery-zoom-fade-leave-active {
  transition: opacity 160ms ease;
}

.gallery-zoom-fade-enter-from,
.gallery-zoom-fade-leave-to {
  opacity: 0;
}

/* boneyard-js wraps both the fallback and the real content in its own element.
   Without these the wrapper collapses to content height and the card stops
   filling its grid row, so cards in a row no longer match height. */
.gallery-card-shell :deep([data-boneyard-content="true"]) {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 100%;
}

.gallery-card-shell :deep(.gallery-card-frame) {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 100%;
}

.gallery-card-shell :deep(.gallery-card-frame > article) {
  flex: 1 1 auto;
}
</style>
