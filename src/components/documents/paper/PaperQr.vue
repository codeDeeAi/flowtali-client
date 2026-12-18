<script setup lang="ts">
import { computed } from 'vue'
import qrcode from 'qrcode-generator'

const props = withDefaults(defineProps<{ value: string; size?: number; label: string }>(), { size: 96 })

const code = computed(() => {
  const qr = qrcode(0, 'M')
  qr.addData(props.value)
  qr.make()
  const n = qr.getModuleCount()
  let d = ''
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`
  return { n, d }
})
</script>

<template>
  <!-- Always black on white with a quiet margin, whatever it sits on, so phones can read it. -->
  <svg role="img" :aria-label="label" :width="size" :height="size" :viewBox="`-2 -2 ${code.n + 4} ${code.n + 4}`" shape-rendering="crispEdges" class="paper-qr">
    <path :d="`M-2 -2h${code.n + 4}v${code.n + 4}h-${code.n + 4}z`" fill="#fff" />
    <path :d="code.d" fill="#111" />
  </svg>
</template>
