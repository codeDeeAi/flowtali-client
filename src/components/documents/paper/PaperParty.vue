<script setup lang="ts">
import type { PaperDoc } from './model'

withDefaults(defineProps<{ doc: PaperDoc; contact?: boolean }>(), { contact: true })
</script>

<template>
  <div class="party">
    <b>{{ doc.to.name }}</b>
    <span v-if="doc.to.company">{{ doc.to.company }}</span>
    <span v-if="doc.to.address" class="pre">{{ doc.to.address }}</span>
    <template v-if="contact">
      <span v-if="doc.to.email">{{ doc.to.email }}</span>
      <span v-if="doc.to.phone">{{ doc.to.phone }}</span>
    </template>
  </div>
</template>
