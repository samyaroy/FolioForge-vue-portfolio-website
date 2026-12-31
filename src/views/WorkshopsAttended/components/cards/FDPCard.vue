<template>
  <div class="border-l-4 border-[#a82eff] pl-5 py-3 hover:shadow-md transition-shadow duration-200 rounded-lg bg-white text-sm">
    <!-- HEADER. The 85/15 split leaves the meta column ~40px on a phone, so the
         two stack there and only sit side by side from `sm` up. -->
    <div class="flex flex-col sm:flex-row pr-4">
      <!-- LEFT (80%) -->
      <div class="w-full sm:w-[85%] min-w-0">
        <div>
          <h3 class="text-md font-semibold text-base_black">
            {{ fdp.title }}
            <span v-if="fdp.cred_link" class="inline-block ml-1 align-middle">
              <DocumentViewer :src="fdp.cred_link" />
            </span>
          </h3>
        </div>
        <div>
          <!-- INSTRUCTOR -->
          <p v-if="fdp.instructor" class="text-gray-600 mb-1 mt-2 flex items-center">
            <v-icon size="16" class="mr-2">mdi-account</v-icon>
            <span class="font-medium">Instructor:&nbsp;</span>
            <SmartLink :text="fdp.instructor" type="Person" />
          </p>

          <!-- INSTITUTIONS -->
          <div v-if="fdp.institution && fdp.institution.length" class="text-gray-600 mb-1 flex items-start">
            <v-icon size="16" class="mr-2 mt-0.5">
              mdi-office-building
            </v-icon>

            <div class="min-w-0 flex-1 flex flex-col sm:flex-row items-start">
              <div class="font-medium mb-0.5 shrink-0">
                <span>Institution(s):</span>
              </div>

              <div class="sm:ml-2 min-w-0">
                <div v-for="(inst, index) in fdp.institution" :key="index">
                  <span v-if="inst.department">
                    {{ inst.department }},
                  </span>

                  <SmartLink :text="inst.name" />

                  <span v-if="inst.role">
                    ({{ inst.role }})
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- DURATION -->
          <p v-if="fdp.duration" class="text-gray-600 mb-1 flex items-center">
            <v-icon size="16" class="mr-2">mdi-timer-outline</v-icon>
            <span class="font-medium">Duration:&nbsp;</span>
            <span>{{ fdp.duration }}</span>
          </p>
        </div>
      </div>

      <!-- RIGHT (20%) -->
      <div class="w-full sm:w-[15%] mt-2 sm:mt-0 shrink-0 text-sm text-gray-500 flex flex-col items-start">
        <!-- Date -->
        <span>{{ fdp.date }}</span>

        <!-- Mode + Location -->
        <div class="flex flex-col items-start mt-1">
          <span class="flex items-center gap-1">
            <v-icon v-if="fdp.mode === 'Online'" size="14">mdi-web</v-icon>

            <v-img v-else-if="fdp.mode === 'Offline'" :src="inPersonIcon" alt="In-Person Icon"
              width="14" height="14" class="d-inline-block" contain />

            <v-icon v-else-if="fdp.mode === 'Hybrid'" size="14">mdi-source-branch</v-icon>

            {{ fdp.mode }}
          </span>

          <span v-if="fdp.institution?.length && fdp.institution[0].location" class="flex items-center gap-1 mt-1">
            <v-icon size="14">mdi-map-marker</v-icon> {{ fdp.institution[0].location }}
          </span>
        </div>
      </div>
    </div>


  </div>
</template>

<script setup>
import SmartLink from '@/components/SmartLink.vue'
import DocumentViewer from '@/components/DocumentViewer.vue'

import inPersonIcon from '@/assets/icons/persons-in-a-class-by-flaticon.webp'

defineProps({
  fdp: {
    type: Object,
    required: true
  }
})
</script>

<style scoped>
/* intentionally empty */
</style>
