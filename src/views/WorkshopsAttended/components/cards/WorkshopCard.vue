<template>
  <div :class="borderClass" class="border-l-4 pl-5 py-3 hover:shadow-md transition-shadow duration-200 rounded-lg bg-white text-sm">
    <!-- HEADER. The 85/15 split leaves the meta column ~40px on a phone, so the
         two stack there and only sit side by side from `sm` up. -->
    <div class="flex flex-col sm:flex-row pr-4">
      <!-- LEFT (80%) -->
      <div class="w-full sm:w-[85%] min-w-0">
        <div>
          <h3 class="text-md font-semibold text-base_black">
            {{ workshop.title }}
            <span v-if="credentialLink" class="inline-block ml-1 align-middle">
              <DocumentViewer :src="credentialLink" />
            </span>
          </h3>
        </div>
        <div>
          <!-- INSTRUCTOR -->
          <div v-if="instructors.length" class="text-gray-600 mb-1 mt-2 flex items-start">
            <v-icon size="16" class="mr-2 mt-0.5">mdi-account</v-icon>

            <div class="min-w-0 flex-1 flex flex-col sm:flex-row items-start">
              <div class="font-medium mb-0.5 shrink-0">
                <span>Instructor<span v-if="instructors.length > 1">s</span>:&nbsp;</span>
              </div>

              <div>
                <div v-for="(instructor, index) in instructors" :key="`${instructor.name}-${index}`">
                  <SmartLink :text="instructor.name" type="Person" />
                  <span v-if="instructor.title">, {{ instructor.title }}</span>
                  <span v-if="instructor.department">, {{ instructor.department }}</span>
                  <span v-if="instructor.institution">, <SmartLink :text="instructor.institution" type="Institute" /></span>
                </div>
              </div>
            </div>
          </div>

          <!-- INSTITUTIONS -->
          <div v-if="institutions.length" class="text-gray-600 mb-1 flex items-start">
            <v-icon size="16" class="mr-2 mt-0.5">
              mdi-office-building
            </v-icon>

            <div class="min-w-0 flex-1 flex flex-col sm:flex-row items-start">
              <div class="font-medium mb-0.5 shrink-0">
                <span>Institution(s):</span>
              </div>

              <div class="sm:ml-2 min-w-0">
                <div v-for="(inst, index) in institutions" :key="`${inst.name}-${index}`">
                  <span v-if="inst.department">
                    {{ inst.department }},
                  </span>

                  <SmartLink v-if="inst.name" :text="inst.name" />

                  <span v-if="inst.role">
                    ({{ inst.role }})
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- DURATION -->
          <p v-if="workshop.duration" class="text-gray-600 mb-1 flex items-center">
            <v-icon size="16" class="mr-2">mdi-timer-outline</v-icon>
            <span class="font-medium">Duration:&nbsp;</span>
            <span>{{ workshop.duration }}</span>
          </p>
        </div>
      </div>

      <!-- RIGHT (20%) -->
      <div :class="metaColumnClass">
        <!-- Date -->
        <span>{{ workshop.date }}</span>

        <!-- Mode + Location -->
        <div class="flex flex-col items-start mt-1">
          <span class="flex items-center gap-1">
            <v-icon v-if="workshop.mode === 'Online'" size="14">mdi-web</v-icon>

            <v-img v-else-if="workshop.mode === 'Offline'" :src="inPersonIcon" alt="In-Person Icon"
              width="14" height="14" class="d-inline-block" contain />

            <v-icon v-else-if="workshop.mode === 'Hybrid'" size="14">mdi-source-branch</v-icon>

            {{ workshop.mode }}
          </span>

          <span v-if="displayLocation" class="flex items-center gap-1 mt-1">
            <v-icon size="14">mdi-map-marker</v-icon> {{ displayLocation }}
          </span>
        </div>

        <!-- The workshop's gallery post, if it has one; only this icon is
             pushed to the right, as on the conference and bootcamp cards. -->
        <div v-if="workshop.gallery" class="flex w-full justify-end pt-1 pr-4">
          <GalleryLink :item-id="workshop.gallery" />
        </div>
      </div>
    </div>


  </div>
</template>

<script setup>
import { computed } from 'vue'
import SmartLink from '@/components/SmartLink.vue'
import DocumentViewer from '@/components/DocumentViewer.vue'
import GalleryLink from '@/components/GalleryLink.vue'

import inPersonIcon from '@/assets/icons/persons-in-a-class-by-flaticon.webp'

const props = defineProps({
  workshop: {
    type: Object,
    required: true
  },
  compactMetaText: {
    type: Boolean,
    default: false
  },
  // The left border's colour, in place of the special/steel choice below.
  // Written out in full where it is passed, so Tailwind finds the class.
  accentClass: {
    type: String,
    default: ''
  }
})

// A workshop marked `special: true` gets navy; every other one gets steel.
const borderClass = computed(() => (
  props.accentClass || (props.workshop?.special === true ? 'border-blue-900 dark:border-blue-400' : 'border-[#4e7397]')
))

const metaColumnClass = [
  'w-full sm:w-[15%] mt-2 sm:mt-0 shrink-0 text-gray-500 flex flex-col items-start',
  props.compactMetaText ? 'text-xs' : 'text-sm'
]

const credentialLink = computed(() => {
  return props.workshop?.cred_link || props.workshop?.details_cred || props.workshop?.link || ''
})

function normalizeInstructor(entry) {
  if (!entry) return null
  if (typeof entry === 'string') return { name: entry, title: '', department: '', institution: '' }
  if (!entry.name) return null

  return {
    name: entry.name,
    title: entry.title || entry.position || entry.designation || '',
    department: entry.department || '',
    institution: entry.institution || '',
  }
}

const instructors = computed(() => {
  const instructor = props.workshop?.instructor
  const entries = Array.isArray(instructor) ? instructor : [instructor]
  return entries.map(normalizeInstructor).filter(Boolean)
})

function normalizeInstitution(entry) {
  if (!entry) return null
  if (typeof entry === 'string') return { name: entry, department: '', role: '', location: '' }
  if (!entry.name) return null
  return {
    name: entry.name,
    department: entry.department || '',
    role: entry.role || '',
    location: entry.location || '',
  }
}

const institutions = computed(() => {
  const institution = props.workshop?.institution
  const entries = Array.isArray(institution) ? institution : [institution]
  return entries.map(normalizeInstitution).filter(Boolean)
})

const displayLocation = computed(() => {
  return props.workshop?.location || institutions.value.find(institution => institution.location)?.location || ''
})
</script>

<style scoped>
/* intentionally empty */
</style>
