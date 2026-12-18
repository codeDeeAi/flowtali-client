import { beforeEach, describe, expect, it } from 'vitest'
import { dismissToast, readingTime, toasts, useNotification } from '@/composables/notification'

describe('toasts', () => {
  const { notify } = useNotification()
  beforeEach(() => { toasts.value = [] })

  it('shows the newest first and at most three', () => {
    for (const m of ['one', 'two', 'three', 'four']) notify(m)
    expect(toasts.value.map((t) => t.message)).toEqual(['four', 'three', 'two'])
    dismissToast(toasts.value[0]!.id)
    expect(toasts.value.map((t) => t.message)).toEqual(['three', 'two'])
  })
  it('does not stack the same message, and ignores empty ones', () => {
    notify('Saved'); notify('Saved'); notify('')
    expect(toasts.value).toHaveLength(1)
    expect(toasts.value[0]!.times).toBe(2)
  })
  it('keeps problems up longer', () => {
    expect(readingTime({ type: 'error', message: 'x' })).toBeGreaterThan(readingTime({ type: 'success', message: 'x' }))
  })
})
