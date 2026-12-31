<template>
    <div class="bg-white rounded-lg shadow-sm p-4 sm:p-8">
        <h2 class="text-2xl font-bold text-base_black mb-6">
            Other Teaching Activities
        </h2>

        <div v-if="items && items.length" class="space-y-6">
            <div v-for="item in items" :key="item.title"
                class="border-l-4 border-blue-500 bg-gray-50 pl-6 py-4 rounded-lg ">
                <!-- Header -->
                <div class="flex items-start justify-between mb-2">
                    <h3 class="text-lg font-bold text-base_black">
                        {{ item.title }}
                    </h3>

                    <span v-if="item.duration" class="text-xs font-medium px-4 py-1 rounded">
                        {{ item.duration }}
                    </span>
                </div>

                <!-- Meta -->
                <div class="space-y-1 text-slate-600 text-sm">
                    <div class="flex items-center space-x-4">
                        <div>
                            <p v-if="item.institution.name" class="flex items-center">
                                <v-icon size="18" class="mr-2">mdi-domain</v-icon>
                                <SmartLink :href="item.link" :text="item.institution.name"></SmartLink>
                            </p>
                        </div>
                        <div v-if="item.institution.location"
                            class="ml-auto flex items-center justify-end gap-1 px-4 text-right text-sm text-gray-800/70">
                            <v-icon size="16" class="shrink-0">mdi-map-marker</v-icon>
                            <span class="leading-none">{{ item.institution.location }}</span>
                        </div>
                    </div>
                    <p v-if="item.role" class="flex items-center">
                        <v-icon size="18" class="mr-2">mdi-account-tie</v-icon>
                        <span class="font-medium">Role:</span>&nbsp;
                        {{ item.role }}
                    </p>

                    <p v-if="item.audience" class="flex items-center">
                        <v-icon size="18" class="mr-2">mdi-account-group</v-icon>
                        <span class="font-medium">Audience:</span>&nbsp;
                        {{ item.audience }}
                    </p>

                    <p v-if="item.students" class="flex items-center">
                        <v-icon size="18" class="mr-2">mdi-counter</v-icon>
                        {{ item.students }}
                    </p>
                </div>

                <!-- Description -->
                <p v-if="item.description" class="content-justify text-slate-700 leading-relaxed mt-2">
                    {{ item.description }}
                </p>
            </div>
        </div>

        <div v-else class="text-center text-gray-500 italic">
            <span class="inline-flex items-end gap-2 border-b-2 border-slate-300 pb-0.5">
              <AnimatedIcon name="dino" :size="28" class="-mb-0.5 shrink-0" />
              <span>No additional teaching activities listed</span>
            </span>
        </div>
    </div>
</template>

<script setup>
import AnimatedIcon from '@/components/ui/AnimatedIcon.vue'
import SmartLink from '@/components/SmartLink.vue'

defineProps({
    items: {
        type: Array,
        default: () => []
    }
})
</script>
