<template>
  <v-dialog v-model="isOpen" max-width="90vw" scrollable>
    <v-card>
      <!-- Header -->
      <div class="px-4 sm:px-6 pt-5 pb-4">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-[#0e141b] text-lg font-bold leading-tight">Course Curriculum</p>
            <p v-if="degreeName || category" class="text-[#4e7397] text-sm mt-0.5">
              <span v-if="category">{{ category }}</span>
              <v-icon v-if="category && degreeName" size="6" class="mx-1.5">mdi-circle</v-icon>
              <span v-if="degreeName">{{ degreeName }}</span>
            </p>
          </div>
          <v-btn icon variant="text" density="compact" @click="isOpen = false">
            <v-icon size="20">mdi-close</v-icon>
          </v-btn>
        </div>
      </div>

      <v-divider :style="{ borderColor: '#3b82f6' }" />

      <!-- Course sections -->
      <v-card-text class="px-4 sm:px-6 py-4 overflow-y-auto" style="max-height: 62vh;">
        <div v-for="(courses, section) in sections" :key="section" class="mb-6 last:mb-0">
          <p class="text-[#4e7397] text-[11px] font-semibold uppercase tracking-widest mb-2">
            {{ formatSection(section) }}
          </p>
          <!-- Two columns inside a 90vw dialog gives each course ~140px on a
               phone, which breaks the titles into one word per line. -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            <CourseCard
              v-for="(course, idx) in courses"
              :key="idx"
              :course="course"
              :section="section"
            />
          </div>
        </div>
      </v-card-text>

      <v-divider :style="{ borderColor: '#3b82f6' }" />

      <!-- Footer -->
      <div class="px-6 py-4 flex justify-end gap-2 text-sm">
        <v-btn v-if="curriculumLink"
          variant="flat"
          :href="curriculumLink"
          target="_blank"
          rel="noopener noreferrer"
          style="text-transform: none;"
          @mouseenter="linkIcon?.startAnimation()"
          @mouseleave="linkIcon?.stopAnimation()"
        >
          See in Details <AnimatedIcon name="external-link" ref="linkIcon" :size="14" class="ml-1 inline-block align-middle" />
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { computed, useTemplateRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import CourseCard from './CourseCard.vue'
import AnimatedIcon from '@/components/ui/AnimatedIcon.vue'

const linkIcon = useTemplateRef('linkIcon')

const TRANSFER_SECTIONS = new Set(['transfered_credits', 'transferred_credits'])

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  cirriculum: { type: Object, default: () => ({}) },
  degreeName: { type: String, default: '' },
  category: { type: String, default: '' }
})

const emit = defineEmits(['update:modelValue'])

const isOpen = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

// A course can link to its project on another page; close on the way out so
// the dialog and its scroll lock don't outlive the navigation.
const route = useRoute()
watch(() => route.fullPath, () => { isOpen.value = false })

const sections = computed(() => {
  if (Array.isArray(props.cirriculum)) {
    return props.cirriculum.length ? { curriculum: props.cirriculum } : {}
  }

  const entries = Object.entries(props.cirriculum || {}).filter(
    ([key, courses]) => key !== 'link' && Array.isArray(courses) && courses.length
  )

  // Transferred credits lead the modal; the rest keep their YAML order.
  return Object.fromEntries([
    ...entries.filter(([key]) => TRANSFER_SECTIONS.has(key)),
    ...entries.filter(([key]) => !TRANSFER_SECTIONS.has(key))
  ])
})

const curriculumLink = computed(() => Array.isArray(props.cirriculum) ? '' : props.cirriculum?.link || '')

function formatSection(key) {
  return key.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase())
}

</script>
