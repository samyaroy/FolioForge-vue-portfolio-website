<template>
  <div class="min-w-0 overflow-hidden bg-white lg:rounded-r-lg">
    <Transition name="resource-slide" mode="out-in">
      <section
        v-if="subject"
        :key="activeIndex"
        class="min-h-[260px] p-6"
        aria-label="Contents"
      >
        <p v-if="subject.description" class="content-justify mb-6 text-gray-600">
          {{ subject.description }}
        </p>

        <div v-if="materials.length" class="flex flex-col gap-8">
          <section v-for="group in materialGroups" :key="group.id" :aria-label="group.title || undefined">
            <!-- Same look as the year dividers on the conferences page. -->
            <div v-if="group.title" class="mb-6 flex items-center gap-4">
              <h2 class="text-lg font-semibold text-gray-400">{{ group.title }}</h2>
              <div class="h-px flex-1 bg-gray-200"></div>
            </div>
            <ul class="flex flex-col gap-4">
              <li v-for="(material, index) in group.materials" :key="`${material.title}-${index}`">
                <ResourceMaterialCard :material="material" />
              </li>
            </ul>
          </section>
        </div>

        <div
          v-else
          class="border border-dashed border-slate-300 px-4 py-10 text-center text-sm text-gray-500"
        >
          <span class="inline-flex items-end gap-2 border-b-2 border-slate-300 pb-0.5">
            <AnimatedIcon name="dino" :size="28" class="-mb-0.5 shrink-0" />
            <span>Nothing here yet — content for this section is coming soon.</span>
          </span>
        </div>
      </section>
    </Transition>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AnimatedIcon from '@/components/ui/AnimatedIcon.vue'
import ResourceMaterialCard from './ResourceMaterialCard.vue'

const props = defineProps({
  subject: {
    type: Object,
    default: null,
  },
  materials: {
    type: Array,
    default: () => [],
  },
  activeIndex: {
    type: Number,
    default: 0,
  },
})

// The headings a material's `level` in resources.yml can put it under.
const LEVELS = [
  { id: 'beginner', title: 'Beginner Friendly' },
  { id: 'advanced', title: 'Advanced' },
]

// Materials with no level, or one not listed above, lead without a heading, so
// a subject that uses no levels stays a single plain list.
const materialGroups = computed(() => {
  const isLevel = level => LEVELS.some(({ id }) => id === level)

  return [
    { id: 'none', title: '', materials: props.materials.filter(({ level }) => !isLevel(level)) },
    ...LEVELS.map(level => ({
      ...level,
      materials: props.materials.filter(material => material.level === level.id),
    })),
  ].filter(group => group.materials.length)
})
</script>

<style scoped>
.resource-slide-enter-active,
.resource-slide-leave-active {
  transition:
    opacity 180ms ease,
    transform 220ms ease;
}

.resource-slide-enter-from {
  opacity: 0;
  transform: translateX(1.25rem);
}

.resource-slide-leave-to {
  opacity: 0;
  transform: translateX(-1.25rem);
}
</style>
