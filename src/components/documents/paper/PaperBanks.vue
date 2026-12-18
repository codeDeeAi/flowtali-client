<script setup lang="ts">
import type { PaperDoc } from './model'

withDefaults(defineProps<{ doc: PaperDoc; stack?: boolean }>(), { stack: false })
</script>

<template>
  <div v-if="doc.banks.length || doc.links.length" class="banks" :class="{ stack }">
    <div v-for="(bank, i) in doc.banks" :key="i">
      <b>{{ bank.heading }}</b>
      <div v-for="(row, r) in bank.rows" :key="r">
        <span v-if="row.mono" class="mut lab">{{ row.label }}</span><span class="val">{{ row.value }}</span>
      </div>
    </div>
    <div v-if="doc.links.length">
      <div v-for="(l, i) in doc.links" :key="i"><b>{{ l.label }}</b><br><span class="val">{{ l.value }}</span></div>
    </div>
  </div>
</template>
