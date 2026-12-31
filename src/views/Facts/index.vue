<template>
  <div class="min-h-screen bg-panel py-8">
    <div class="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
      <div class="mb-12">
        <h1 class="text-3xl sm:text-4xl font-black text-base_black tracking-[-0.033em]"
          :class="{ 'mb-4': showPageDescription }">
          Did you know?
        </h1>
        <p v-if="showPageDescription" class="text-lg text-gray-600 max-w-4xl">
          {{ pageDescription }}
        </p>
      </div>

      <div
        v-if="facts.length"
        class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      >
        <div
          v-for="(fact, index) in facts"
          :key="index"
          class="flex flex-col rounded-xl bg-white p-6 shadow-sm ring-1 ring-hairline transition-shadow duration-200 hover:shadow-md"
        >
          <div class="mb-4 flex size-12 items-center justify-center rounded-full bg-[#e7f0fb] dark:bg-hairline text-brand">
            <v-icon size="24">{{ fact.icon || DEFAULT_FACT_ICON }}</v-icon>
          </div>
          <h2 class="mb-2 text-lg font-bold text-base_black">{{ fact.title }}</h2>
          <p class="text-slate-600">{{ fact.description }}</p>
        </div>
      </div>

      <div v-else class="mx-auto max-w-2xl text-center text-gray-500">
        <span class="inline-flex items-end gap-2 border-b-2 border-slate-300 pb-0.5">
          <AnimatedIcon name="dino" :size="28" class="-mb-0.5 shrink-0" />
          <span>No facts are available right now.</span>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
import AnimatedIcon from '@/components/ui/AnimatedIcon.vue'
import { computed } from 'vue'
import factsContent from '@/content/profile_info/facts.yml'
import descriptions from '@/content/profile_info/description.yml'
import { isPageDescriptionEnabled } from '@/config/featureFlags'

defineOptions({
  name: 'FactsPage',
})

const DEFAULT_FACT_ICON = 'mdi-lightbulb-on-outline'

const pageDescription = descriptions.facts
const showPageDescription = isPageDescriptionEnabled('facts')

const facts = computed(() => {
  const rawFacts = Array.isArray(factsContent?.facts) ? factsContent.facts : []
  return rawFacts
    .filter(fact => Boolean(fact) && typeof fact === 'object')
    .map(fact => ({
      title: fact.title || 'Untitled',
      description: fact.description || '',
      icon: fact.icon || DEFAULT_FACT_ICON,
    }))
})
</script>
