<script setup lang="ts">
/** Ticking the roles someone has. */
import type { IMemberRole } from '@/types/member.types'

defineProps<{ roles: IMemberRole[]; disabled?: boolean }>()
const chosen = defineModel<string[]>({ required: true })
</script>

<template>
  <ul class="-mx-3">
    <li v-for="role in roles" :key="role.id">
      <label class="flex items-start gap-3.5 min-h-11 px-3 py-2.5 rounded-lg text-base" :class="disabled ? '' : 'cursor-pointer hover:bg-gray-300'">
        <input v-model="chosen" type="checkbox" :value="role.id" :disabled="disabled" class="mt-px" />
        <span class="min-w-0"><b class="block">{{ role.name }}</b><span v-if="role.description" class="block text-gray-700">{{ role.description }}</span></span>
      </label>
    </li>
  </ul>
</template>
