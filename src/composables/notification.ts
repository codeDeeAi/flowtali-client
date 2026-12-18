import { ref } from 'vue'

export type ToastType = 'success' | 'error' | 'warning' | 'info'
export interface Toast {
  id: number
  type: ToastType
  message: string
  /** Goes up when the same message comes again, so its time starts over. */
  times: number
}

const MOST = 3
let nextId = 1

/** What ToastStack shows, newest first. */
export const toasts = ref<Toast[]>([])

/** Long enough to read; problems stay longer because people need to act on them. */
export const readingTime = ({ type, message }: Pick<Toast, 'type' | 'message'>) =>
  Math.min(12000, (type === 'error' || type === 'warning' ? 6000 : 3500) + message.length * 35)

export function dismissToast(id: number) {
  toasts.value = toasts.value.filter((t) => t.id !== id)
}

export function useNotification() {
  function notify(message: string, type: ToastType = 'success') {
    if (!message) return
    const same = toasts.value.find((t) => t.message === message && t.type === type)
    if (same) same.times++
    else toasts.value = [{ id: nextId++, type, message, times: 1 }, ...toasts.value].slice(0, MOST)
  }
  return { notify }
}
