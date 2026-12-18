import { nextTick, onBeforeUnmount, ref, type Ref } from 'vue'

const GAP = 6
const EDGE = 8

/**
 * A panel attached to a field. It uses the browser's top layer, so dialogs and
 * scrolling panes can't cut it off, and it stays next to the field as things move.
 */
export function usePopover(anchor: Ref<HTMLElement | null>, panel: Ref<HTMLElement | null>) {
  const open = ref(false)

  function place() {
    const a = anchor.value?.getBoundingClientRect()
    const p = panel.value
    if (!a || !p) return
    // Scrolled out of sight: leave with the field.
    if (a.bottom < 0 || a.top > window.innerHeight) return hide()
    p.style.minWidth = `${Math.min(a.width, window.innerWidth - EDGE * 2)}px`
    const below = window.innerHeight - a.bottom - GAP - EDGE
    const above = a.top - GAP - EDGE
    const up = p.scrollHeight > below && above > below
    p.style.maxHeight = `${Math.max(160, up ? above : below)}px`
    const box = { w: p.offsetWidth, h: p.offsetHeight }
    const left = Math.max(EDGE, Math.min(a.left, window.innerWidth - box.w - EDGE))
    const top = up ? a.top - GAP - box.h : a.bottom + GAP
    p.style.left = `${left}px`
    p.style.top = `${Math.max(EDGE, Math.min(top, window.innerHeight - box.h - EDGE))}px`
  }

  function onPointer(e: PointerEvent) {
    const target = e.target as Node
    if (!anchor.value?.contains(target) && !panel.value?.contains(target)) hide()
  }
  function onScroll(e: Event) {
    if (!panel.value?.contains(e.target as Node)) place()
  }

  async function show() {
    if (open.value) return
    open.value = true
    anchor.value?.scrollIntoView({ block: 'nearest' })
    document.addEventListener('pointerdown', onPointer, true)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', place)
    await nextTick()
    panel.value?.showPopover?.()
    place()
  }

  function hide() {
    open.value = false
    document.removeEventListener('pointerdown', onPointer, true)
    window.removeEventListener('scroll', onScroll, true)
    window.removeEventListener('resize', place)
  }

  onBeforeUnmount(hide)
  return { open, show, hide, place }
}
