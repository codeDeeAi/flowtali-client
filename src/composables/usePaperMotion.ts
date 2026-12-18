/**
 * The few movements Flowtali has: a stamp lands, a receipt prints, a money bar
 * fills. Each one shows something that just happened. The markup is always
 * correct without them, so when motion is unwanted they simply do not run.
 */
import { animate, stagger, type JSAnimation } from 'animejs'
import { onBeforeUnmount } from 'vue'

export function usePaperMotion() {
  const running = new Set<JSAnimation>()

  const allowed = () =>
    typeof window !== 'undefined'
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    && !document.hidden

  function play(target: Parameters<typeof animate>[0] | null | undefined, options: Parameters<typeof animate>[1]) {
    if (!target || !allowed()) return
    const a = animate(target, options)
    running.add(a)
    a.then(() => running.delete(a))
  }

  /** Finish, never freeze half way, if the page goes away or is hidden. */
  const finish = () => { running.forEach(a => a.complete()); running.clear() }
  const onHide = () => { if (document.hidden) finish() }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onHide)
  onBeforeUnmount(() => { document.removeEventListener('visibilitychange', onHide); finish() })

  return {
    allowed,
    /** A rubber stamp coming down, then the paper giving a little. */
    stampLands(stamp: HTMLElement | null, paper?: HTMLElement | null, delay = 0) {
      play(stamp, { opacity: [0, 1], scale: [1.5, 1], duration: 260, delay, ease: 'in(3)' })
      play(paper, { translateY: [0, 5, 0], duration: 240, delay: delay + 250, ease: 'out(2)' })
    },
    /** Paper leaving a printer, a line at a time. */
    receiptPrints(slip: HTMLElement | null, from: number, delay = 0) {
      play(slip, { translateY: [from, 0], duration: 800, delay, ease: 'steps(8)' })
    },
    barFills(parts: ArrayLike<Element> | null) {
      if (parts?.length) play(Array.from(parts) as HTMLElement[], { scaleX: [0, 1], duration: 400, delay: stagger(70), ease: 'out(3)' })
    },
  }
}
