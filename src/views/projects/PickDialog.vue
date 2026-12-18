<script setup lang="ts" generic="T extends { id: string }">
/** Search for something that already exists and pick it. */
import { onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import AppDialog from '@/components/ui/AppDialog.vue'

const props = defineProps<{ title: string; empty: string; busy: boolean; find: (search: string) => Promise<T[]> }>()
defineEmits<{ pick: [item: T] }>()
const open = defineModel<boolean>({ required: true })
const { t } = useI18n()

const search = ref('')
const items = ref<T[]>([])
const loading = ref(false)
const failed = ref(false)
let latest = 0
let timer: ReturnType<typeof setTimeout>

async function load() {
  clearTimeout(timer)
  const mine = ++latest
  loading.value = true
  failed.value = false
  try {
    const found = await props.find(search.value.trim())
    if (mine === latest) items.value = found as typeof items.value
  } catch {
    if (mine === latest) failed.value = true
  } finally {
    if (mine === latest) loading.value = false
  }
}
watch(open, (now) => { if (now) { search.value = ''; items.value = []; load() } })
watch(search, () => { clearTimeout(timer); timer = setTimeout(load, 250) })
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <AppDialog v-model="open" :title="title" @submit="load">
    <div class="relative">
      <Icon icon="lucide:search" class="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-700 pointer-events-none" aria-hidden="true" />
      <input v-model="search" type="search" class="app-inp !pl-11" :placeholder="t('common.field.search')" :aria-label="t('common.field.search')" />
    </div>
    <ul class="mt-3 -mx-3 h-72 overflow-y-auto" :aria-busy="loading">
      <li v-for="item in items" :key="item.id">
        <button type="button" class="w-full flex items-center gap-4 min-h-14 px-3 py-2 rounded-lg text-left text-base hover:bg-gray-300 disabled:opacity-50" :disabled="busy" @click="$emit('pick', item as T)">
          <slot :item="item as T" />
        </button>
      </li>
      <li v-if="failed" role="alert" class="px-3 py-4 text-base">{{ t('projects.searchFailed') }}</li>
      <li v-else-if="!items.length && !loading" class="px-3 py-4 text-base text-gray-700">{{ empty }}</li>
    </ul>
  </AppDialog>
</template>
