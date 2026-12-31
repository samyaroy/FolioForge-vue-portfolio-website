<template>
  <!-- Each card takes two rows of the modal's grid, the title and the rest, and
       passes them down by subgrid to the title. The title row is then as tall as
       the longest title in that row of cards, so the lines under every title
       start level. A card with child courses needs more rows than two, so it
       keeps a plain column instead. -->
  <div :class="childCourses.length ? 'flex h-full flex-col' : 'row-span-2 grid grid-rows-subgrid gap-y-0'">
    <div
      class="relative row-span-2 grid flex-1 grid-rows-subgrid gap-x-3 gap-y-0 px-3 py-2.5 rounded-md"
      :class="[
        course.credit ? 'grid-cols-[85fr_15fr]' : 'grid-cols-1',
        section === 'transfered_credits' ? 'bg-white' : 'bg-slate-50',
        showRibbon ? 'pl-9' : ''
      ]"
      :style="{ border: `1px solid ${isCC(course.type) ? 'var(--course-core)' : 'var(--course-other)'}` }"
    >
      <span
        v-if="showRibbon"
        class="absolute left-0 top-1/2 z-10 -translate-x-[calc(50%-0.625rem)] -translate-y-1/2 -rotate-90 whitespace-nowrap bg-[#2563eb] px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm [clip-path:polygon(0_0,100%_0,100%_100%,calc(100%-7px)_76%,calc(100%-14px)_100%,0_100%)]"
      >
        {{ ribbonLabel }}
      </span>

      <div class="row-span-2 grid min-w-0 grid-rows-subgrid gap-y-0">
        <div class="flex min-w-0 items-center gap-1.5 self-start">
          <p class="min-w-0 text-base_black text-sm font-medium leading-snug">{{ course.course_name }}</p>
          <v-tooltip v-if="issuerLabel" :text="issuerLabel" location="top">
            <template #activator="{ props: tooltipProps }">
              <v-icon
                v-bind="tooltipProps"
                size="14"
                class="inline-flex shrink-0 cursor-help items-center self-center text-steel transition-colors hover:text-brand"
              >
                mdi-office-building
              </v-icon>
            </template>
          </v-tooltip>
          <DocumentViewer v-if="course.cred_link" :src="course.cred_link" :size="14" class="inline-flex shrink-0 items-center self-center" />
        </div>
        <div class="min-w-0">
          <p v-if="hasCourseMeta(course)" class="text-steel text-xs mt-0.5 font-mono">
            <span v-if="course.type">{{ course.type }}</span>
            <v-icon v-if="course.type && course.course_code" size="6" class="mx-1">mdi-circle</v-icon>
            <span v-if="course.course_code">{{ formatCourseCode(course.course_code) }}</span>
          </p>
          <p v-if="course.topic" class="text-steel text-xs mt-1 flex items-start gap-1">
            <v-icon size="12" class="mt-0.5 shrink-0">mdi-presentation</v-icon>
            <span class="min-w-0">
            <span class="font-semibold">Topic:</span>
              {{ course.topic }}
            </span>
          </p>
          <!-- `project` names a project by its title in projects.yml, optionally
               with a `label` to show instead. It links to that card when a page
               shows it, and is plain text otherwise. -->
          <p v-if="projectTitle" class="text-steel text-xs mt-1 flex items-start gap-1">
            <v-icon size="12" class="mt-0.5 shrink-0">mdi-flask-outline</v-icon>
            <span class="min-w-0">
              <span class="font-semibold">Project:</span>{{ ' ' }}
              <RouterLink v-if="projectLink" :to="projectLink" class="text-brand hover:underline">{{ projectTitle }}</RouterLink>
              <template v-else>{{ projectTitle }}</template>
            </span>
          </p>
          <p v-if="courseTimePeriodLabel" class="text-steel text-xs mt-0.5 flex items-center gap-1">
            <v-icon size="12" class="shrink-0">mdi-calendar</v-icon>
            <span>{{ courseTimePeriodLabel }}</span>
          </p>
          <p v-if="facultyList.length" class="text-steel text-xs mt-0.5 flex items-start gap-1">
            <v-icon size="12" class="mt-0.5 shrink-0">mdi-account-tie</v-icon>
            <span class="min-w-0">
              <template v-for="(member, fi) in facultyList" :key="fi">
                <span class="whitespace-nowrap">
                  <SmartLink
                    type="Person"
                    :text="member.name"
                    :href="member.link || null"
                    prefer-href
                  />
                </span>
                <span v-if="fi < facultyList.length - 1">, </span>
              </template>
            </span>
          </p>
          <div
            v-if="course.logo"
            class="flex items-center justify-end gap-0.5 dark:gap-2"
            :class="hasCourseMeta(course) ? 'mt-2' : 'mt-1'"
          >
            <template v-for="(logo, li) in normalizedLogos(course.logo)" :key="logo">
              <LogoImage
                :logo="logo"
                class="h-6 w-auto object-contain opacity-95 [--logo-margin:3px]"
                @error="handleLogoError" />
              <span v-if="li < normalizedLogos(course.logo).length - 1" class="text-xs font-semibold">&bull;</span>
            </template>
          </div>
        </div>
      </div>
      <div v-if="course.credit" class="row-span-2 flex flex-col items-center justify-center border-l border-timeline pl-2">
        <p class="text-base_black text-xl font-bold leading-none">{{ course.credit }}</p>
        <p class="text-steel text-[10px] font-semibold uppercase leading-tight mt-1">Credit</p>
      </div>
    </div>

    <div v-if="childCourses.length" class="mt-2 grid gap-2 pl-3 border-l border-timeline">
      <CourseCard
        v-for="(childCourse, idx) in childCourses"
        :key="idx"
        :course="childCourse"
        :section="section"
      />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { projectCardRoute } from '@/config/projectAnchors'
import DocumentViewer from '@/components/DocumentViewer.vue'
import SmartLink from '@/components/SmartLink.vue'
import LogoImage from '@/components/ui/LogoImage.vue'

defineOptions({ name: 'CourseCard' })

const props = defineProps({
  course: { type: Object, required: true },
  section: { type: String, default: '' }
})

const childCourses = computed(() => {
  const possibleChildren = [
    props.course?.children,
    props.course?.courses,
    props.course?.items,
    props.course?.sub_courses
  ].find(Array.isArray)

  return possibleChildren || []
})

const courseTags = computed(() => {
  const tags = props.course?.tags ?? props.course?.tag
  if (!tags) return []
  return Array.isArray(tags) ? tags : [tags]
})

const showRibbon = computed(() => sectionIsTransferCredits() && courseTags.value.length > 0)

const ribbonLabel = computed(() => courseTags.value.join(' / '))

// `project` is either the project's title, or `{ title, label }` when the card
// should show other text (a version, say) than the title the link looks up.
const projectRef = computed(() => {
  const project = props.course?.project
  const isObject = project && typeof project === 'object'
  const title = String((isObject ? project.title : project) ?? '').trim()
  const label = isObject ? String(project.label ?? '').trim() : ''
  return { title, label: label || title }
})

const projectTitle = computed(() => projectRef.value.label)

const projectLink = computed(() => (projectRef.value.title ? projectCardRoute(projectRef.value.title) : null))

const courseTimePeriod = computed(() => {
  const timePeriod = props.course?.time_period
  if (timePeriod == null) return ''
  return String(timePeriod).trim()
})

const courseDuration = computed(() => {
  const duration = props.course?.duration
  if (duration == null) return ''
  return String(duration).trim()
})

const courseTimePeriodLabel = computed(() => {
  if (!courseTimePeriod.value) {
    return courseDuration.value ? `(${courseDuration.value})` : ''
  }

  return courseDuration.value
    ? `${courseTimePeriod.value} (${courseDuration.value})`
    : courseTimePeriod.value
})

const issuerLabel = computed(() => {
  const issuer = props.course?.issuer
  if (!issuer) return ''

  if (typeof issuer === 'string') {
    return issuer.trim()
  }

  const details = [
    issuer.institution,
    issuer.platform,
    issuer.location
  ]
    .map(value => value == null ? '' : String(value).trim())
    .filter(Boolean)

  return details.join(' - ')
})

const facultyList = computed(() => {
  const faculty = props.course?.faculty
  if (!faculty) return []
  const entries = Array.isArray(faculty) ? faculty : [faculty]
  return entries
    .flatMap(entry => {
      if (entry && typeof entry === 'object') {
        const names = Array.isArray(entry.name) ? entry.name : [entry.name]
        return names.map(name => ({ name, link: entry.link }))
      }
      return [{ name: entry }]
    })
    .filter(entry => entry.name != null && entry.name !== '')
    .map(entry => ({ ...entry, name: String(entry.name) }))
})

function formatCourseCode(code) {
  if (Array.isArray(code)) return code.join(' / ')
  return String(code)
}

function isCC(type) {
  if (!type) return false
  return String(type).split('/').every(t => ['CC', 'PCC'].includes(t.trim()))
}

function hasCourseMeta(course) {
  return Boolean(course?.type || course?.course_code)
}

function sectionIsTransferCredits() {
  return props.section === 'transfered_credits'
}

function normalizedLogos(logo) {
  if (!logo) return []
  return Array.isArray(logo) ? logo : [logo]
}


function handleLogoError(event) {
  event.target.remove()
}
</script>
