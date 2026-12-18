<script setup lang="ts">
/**
 * Holds one sheet. The sheet is always laid out at its natural size and then
 * scaled, so the editor, the shared link and print render the same markup.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import './fonts'
import './paper.css'
import { displayFont, paperSize } from './designs'

const props = withDefaults(defineProps<{
  design: string
  width?: number
  height?: number
  zoom?: number
  /** Scale down to the width the container gives us. */
  fit?: boolean
  /** Also scale up past natural size when fitting. */
  grow?: boolean
  /** A picture of the document, not the one to print. */
  thumbnail?: boolean
  accent: string
  accentText: string
  onAccent: string
  font: string
  watermark?: string
  watermarkColour?: string
}>(), { zoom: 1, fit: false, grow: false, thumbnail: false, width: undefined, height: undefined, watermark: '', watermarkColour: '' })

const size = computed(() => {
  const s = paperSize(props.design)
  return { width: props.width ?? s.width, height: props.height ?? s.height }
})

const frame = ref<HTMLElement | null>(null)
const page = ref<HTMLElement | null>(null)
const available = ref(0)
const pageHeight = ref(0)
let ro: ResizeObserver | null = null
let frameId = 0

const measure = () => {
  if (frame.value) available.value = frame.value.clientWidth
  if (page.value) pageHeight.value = page.value.offsetHeight
}
onMounted(() => {
  measure()
  if (typeof ResizeObserver === 'undefined') return
  // Next frame, because measuring changes our own height.
  ro = new ResizeObserver(() => { cancelAnimationFrame(frameId); frameId = requestAnimationFrame(measure) })
  if (frame.value) ro.observe(frame.value)
  if (page.value) ro.observe(page.value)
})
onBeforeUnmount(() => { ro?.disconnect(); cancelAnimationFrame(frameId) })

const scale = computed(() => {
  if (!props.fit) return props.zoom
  if (!available.value) return 1
  const s = available.value / size.value.width
  return props.grow ? s : Math.min(1, s)
})
const frameStyle = computed(() => ({
  ...(pageHeight.value ? { height: `${pageHeight.value * scale.value}px` } : {}),
  ...(props.fit ? {} : { width: `${size.value.width * scale.value}px` }),
  maxWidth: props.grow ? undefined : `${size.value.width * (props.fit ? 1 : props.zoom)}px`,
}))
const pageStyle = computed(() => ({
  width: `${size.value.width}px`,
  minHeight: size.value.height ? `${size.value.height}px` : undefined,
  transform: scale.value === 1 ? undefined : `scale(${scale.value})`,
  transformOrigin: 'top left',
  fontFamily: props.font,
  '--display': displayFont(props.design, props.font),
  '--a': props.accent,
  '--at': props.accentText,
  '--on': props.onAccent,
}))
</script>

<template>
  <div ref="frame" class="paper-frame" :style="frameStyle">
    <article
      ref="page"
      :class="['sheet', `sheet-${design}`, thumbnail ? 'paper' : 'print-document']"
      :style="pageStyle"
    >
      <div v-if="watermark" class="sheet-watermark" aria-hidden="true" :style="watermarkColour ? { color: watermarkColour } : {}">{{ watermark }}</div>
      <slot />
    </article>
  </div>
</template>
