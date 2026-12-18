<script setup lang="ts">
/** One ECharts drawing with Flowtali's type, tooltip and motion settings. */
import { computed, onMounted, ref } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { BarChart, HeatmapChart, LineChart } from 'echarts/charts'
import { CalendarComponent, GridComponent, TooltipComponent, VisualMapPiecewiseComponent } from 'echarts/components'
import { SVGRenderer } from 'echarts/renderers'
import type { EChartsCoreOption } from 'echarts/core'
import { CHART_FONT, useChartInk } from './ink'

use([BarChart, HeatmapChart, LineChart, CalendarComponent, GridComponent, TooltipComponent, VisualMapPiecewiseComponent, SVGRenderer])

const props = defineProps<{
  option: EChartsCoreOption
  /** What the chart says, for people who cannot see it. */
  label: string
  height: number
}>()

const ink = useChartInk()
const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Labels are measured when drawn, so wait for the face they are drawn in.
const ready = ref(false)
onMounted(async () => {
  try { await Promise.all(['400', '700'].map(w => document.fonts.load(`${w} 15px "Overpass Variable"`))) } catch { /* fall back to the system face */ }
  ready.value = true
})

const full = computed<EChartsCoreOption>(() => ({
  animation: !still,
  animationDuration: 400,
  animationDurationUpdate: 300,
  animationEasing: 'cubicOut' as const,
  textStyle: { fontFamily: CHART_FONT, fontSize: 15, color: ink.value.muted },
  ...props.option,
  tooltip: {
    backgroundColor: ink.value.tip,
    borderWidth: 0,
    padding: [10, 14],
    confine: true,
    transitionDuration: 0.12,
    textStyle: { color: ink.value.tipInk, fontSize: 15, fontFamily: CHART_FONT },
    extraCssText: 'border-radius:4px;box-shadow:none;font-variant-numeric:tabular-nums',
    ...(props.option.tooltip as object | undefined),
  },
}))
</script>

<template>
  <div role="img" :aria-label="label" :style="{ height: `${height}px` }">
    <VChart v-if="ready" :option="full" :init-options="{ renderer: 'svg' }" :update-options="{ notMerge: true }" autoresize />
  </div>
</template>
