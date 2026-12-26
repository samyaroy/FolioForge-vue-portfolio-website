<template>
  <nav class="lg:sticky lg:top-8 lg:self-start" aria-label="Resource subjects">
    <!-- Where the columns stack, the list would push the material off screen,
         so it becomes a dropdown. -->
    <div class="relative lg:hidden">
      <v-icon size="20" class="subject-select-icon left-4 text-[#1980e6]">
        {{ subjects[activeIndex]?.icon || defaultIcon }}
      </v-icon>
      <select
        class="w-full cursor-pointer appearance-none truncate rounded-lg border border-slate-200 bg-white py-3 pl-12 pr-12 text-base font-bold text-[#1980e6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1980e6]"
        aria-label="Choose a subject"
        :value="activeIndex"
        @change="$emit('select', Number($event.target.value))"
      >
        <option v-for="(subject, index) in subjects" :key="subject.id" :value="index">
          {{ subject.title }}
        </option>
      </select>
      <v-icon size="20" class="subject-select-icon right-4 text-gray-400">mdi-chevron-down</v-icon>
    </div>

    <ul class="hidden flex-col gap-2 lg:flex">
      <li v-for="(subject, index) in subjects" :key="subject.id">
        <v-tooltip
          :text="subject.description || subject.title"
          location="right"
        >
          <template #activator="{ props }">
            <button
              v-bind="props"
              type="button"
              class="resource-tab flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition-colors"
              :class="index === activeIndex
                ? 'bg-white text-base font-bold text-[#1980e6] lg:rounded-l-lg'
                : 'font-medium text-gray-600 hover:text-[#1980e6]'"
              :aria-current="index === activeIndex ? 'page' : undefined"
              @click="$emit('select', index)"
            >
              <v-icon
                size="20"
                :class="index === activeIndex ? 'text-[#1980e6]' : 'text-gray-400'"
              >
                {{ subject.icon || defaultIcon }}
              </v-icon>
              <span class="truncate">{{ subject.title }}</span>
            </button>
          </template>
        </v-tooltip>
      </li>
    </ul>
  </nav>
</template>

<script setup>
defineProps({
  subjects: {
    type: Array,
    default: () => [],
  },
  activeIndex: {
    type: Number,
    default: 0,
  },
  defaultIcon: {
    type: String,
    required: true,
  },
})

defineEmits(['select'])
</script>

<style scoped>
/* Scoped so they win over Vuetify's own `position: relative` on icons. */
.subject-select-icon {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
}

.resource-tab,
.resource-tab:hover,
.resource-tab:focus,
.resource-tab:focus-visible {
  border-color: transparent !important;
  border-top-right-radius: 0 !important;
  border-bottom-right-radius: 0 !important;
  outline: none;
}
</style>
