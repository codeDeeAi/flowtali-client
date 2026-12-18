<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import { useAuthStore } from '@/stores/auth'
import { NotificationInboxService, type IInboxNotification } from '@/services/notification-inbox.service'

const { t, locale } = useI18n()
const router = useRouter()
const authStore = useAuthStore()
const orgId     = computed(() => authStore.getCurrentOrganization?.id ?? '')

const open          = ref(false)
const notifications = ref<IInboxNotification[]>([])
const unreadCount   = ref(0)
const isLoading     = ref(false)

// ─── Type meta ────────────────────────────────────────────────────────────────

const typeMeta: Record<string, { icon: string; color: string }> = {
  invoice_paid:    { icon: 'lucide:circle-check',  color: '#4ade80' },
  'invoice.paid':  { icon: 'lucide:circle-check',  color: '#4ade80' },
  invoice_overdue: { icon: 'lucide:alert-triangle', color: '#f87171' },
  invoice_sent:    { icon: 'lucide:send',           color: '#60a5fa' },
  invoice_viewed:  { icon: 'lucide:eye',            color: '#a78bfa' },
  member_joined:   { icon: 'lucide:user-plus',      color: '#00c853' },
  role_changed:    { icon: 'lucide:shield',         color: '#38bdf8' },
  subscription_expiring:   { icon: 'lucide:clock',        color: '#fbbf24' },
  subscription_ended:      { icon: 'lucide:alert-circle', color: '#fb923c' },
  subscription_downgraded: { icon: 'lucide:arrow-down-circle', color: '#f87171' },
  trial_ending:            { icon: 'lucide:hourglass',    color: '#fbbf24' },
  trial_ended:             { icon: 'lucide:lock',         color: '#f87171' },
  subscription_bonus_granted: { icon: 'lucide:gift',      color: '#22c55e' },
  subscription_renewed:       { icon: 'lucide:credit-card', color: '#4ade80' },
  subscription_renewal_failed: { icon: 'lucide:credit-card', color: '#f87171' },
}

function meta(type: string) {
  return typeMeta[type] ?? { icon: 'lucide:bell', color: '#9ca3af' }
}

// ─── Time formatting ──────────────────────────────────────────────────────────

function timeAgo(iso: string): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000)
  const ago = new Intl.RelativeTimeFormat(locale.value, { numeric: 'auto' })
  if (minutes < 1) return ago.format(0, 'second')
  if (minutes < 60) return ago.format(-minutes, 'minute')
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return ago.format(-hours, 'hour')
  const days = Math.floor(hours / 24)
  if (days < 30) return ago.format(-days, 'day')
  return new Date(iso).toLocaleDateString(locale.value, { month: 'short', day: 'numeric' })
}

// ─── Data loading ─────────────────────────────────────────────────────────────

async function fetchCount() {
  if (!orgId.value) return
  try {
    const res = await NotificationInboxService.unreadCount(orgId.value)
    unreadCount.value = res.data.data.count
  } catch {}
}

async function fetchList() {
  if (!orgId.value) return
  isLoading.value = true
  try {
    const res = await NotificationInboxService.list(orgId.value)
    notifications.value = res.data.data.data
    unreadCount.value   = notifications.value.filter(n => !n.read_at).length
  } catch {} finally { isLoading.value = false }
}

async function onOpen() {
  open.value = !open.value
  if (open.value) await fetchList()
}

function openNotification(n: IInboxNotification) {
  markRead(n)
  if (typeof n.data?.invoice_id !== 'string') return
  open.value = false
  router.push({ name: 'invoices.view', params: { id: n.data.invoice_id } })
}

async function markRead(n: IInboxNotification) {
  if (n.read_at) return
  n.read_at = new Date().toISOString()
  unreadCount.value = Math.max(0, unreadCount.value - 1)
  try { await NotificationInboxService.markRead(orgId.value, n.id) } catch {}
}

async function markAllRead() {
  if (!orgId.value) return
  notifications.value.forEach(n => { n.read_at = n.read_at ?? new Date().toISOString() })
  unreadCount.value = 0
  try { await NotificationInboxService.markAllRead(orgId.value) } catch {}
}

// ─── Click outside ────────────────────────────────────────────────────────────

const dropdownRef = ref<HTMLElement | null>(null)

function handleOutsideClick(e: MouseEvent) {
  if (dropdownRef.value && !dropdownRef.value.contains(e.target as Node)) {
    open.value = false
  }
}

onMounted(() => {
  fetchCount()
  document.addEventListener('mousedown', handleOutsideClick)
  // Poll unread count every 60s
  const timer = setInterval(fetchCount, 60_000)
  onUnmounted(() => {
    clearInterval(timer)
    document.removeEventListener('mousedown', handleOutsideClick)
  })
})

watch(orgId, () => { fetchCount(); notifications.value = []; unreadCount.value = 0 })
</script>

<template>
  <div ref="dropdownRef" class="relative">
    <!-- Bell button -->
    <button
      class="relative flex items-center justify-center w-11 h-11 rounded-full text-gray-900 hover:text-gray-1000 hover:bg-gray-400 transition-colors"
      @click="onOpen"
      :aria-label="unreadCount ? t('app.inbox.unread', { count: unreadCount }) : t('app.inbox.title')"
      :aria-expanded="open"
    >
      <Icon icon="lucide:bell" class="w-5 h-5" aria-hidden="true" />
      <!-- Unread badge -->
      <span
        v-if="unreadCount > 0"
        class="absolute top-0.5 left-[22px] min-w-5 h-5 px-[5px] grid place-items-center rounded-full bg-green-700 text-bg-100 text-[12px] font-bold leading-none tabular-nums"
        aria-hidden="true"
      >{{ unreadCount > 99 ? '99+' : unreadCount }}</span>
    </button>

    <!-- Dropdown panel -->
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 scale-95 translate-y-1"
      enter-to-class="opacity-100 scale-100 translate-y-0"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 scale-100 translate-y-0"
      leave-to-class="opacity-0 scale-95 translate-y-1"
    >
      <div
        v-if="open"
        class="absolute right-0 top-full mt-2 w-[min(380px,calc(100vw-32px))] max-sm:-right-12 bg-gray-200 border border-gray-400 rounded-xl shadow-2xl z-50 overflow-hidden origin-top-right"
      >
        <!-- Header -->
        <div class="flex flex-wrap items-center justify-between gap-x-3 min-h-14 px-4 py-1 border-b border-gray-400">
          <div class="flex items-center gap-2">
            <span class="text-base font-bold text-gray-1000">{{ t('app.inbox.title') }}</span>
            <span v-if="unreadCount > 0" class="inline-flex items-center min-h-6 px-2.5 rounded-full bg-gray-400 text-gray-1000 text-sm font-semibold leading-none">{{ t('app.inbox.new', { count: unreadCount }) }}</span>
          </div>
          <button
            v-if="unreadCount > 0"
            class="min-h-11 text-sm font-semibold text-gray-1000 underline underline-offset-4"
            @click="markAllRead"
          >
            {{ t('app.inbox.markAll') }}
          </button>
        </div>

        <!-- List -->
        <div class="max-h-[380px] overflow-y-auto">
          <!-- Loading -->
          <div v-if="isLoading" class="flex items-center justify-center py-10">
            <Icon icon="lucide:loader-2" class="w-5 h-5 text-green-700 animate-spin" />
          </div>

          <!-- Empty -->
          <div v-else-if="notifications.length === 0" class="flex flex-col items-center justify-center py-10 gap-2 text-gray-700">
            <Icon icon="lucide:bell-off" class="w-8 h-8 opacity-40" />
            <span class="text-sm">{{ t('app.inbox.empty') }}</span>
          </div>

          <!-- Items -->
          <button
            v-else
            v-for="n in notifications"
            :key="n.id"
            class="w-full flex items-start gap-3 px-4 py-3 border-b border-gray-400 last:border-0 hover:bg-gray-400/50 transition-colors text-left"
            :class="{ 'bg-green-700/5': !n.read_at }"
            @click="openNotification(n)"
          >
            <!-- Type icon -->
            <div
              class="w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-0.5"
              :style="{ backgroundColor: meta(n.type).color + '18' }"
            >
              <Icon :icon="meta(n.type).icon" class="w-3.5 h-3.5" :style="{ color: meta(n.type).color }" />
            </div>

            <!-- Text -->
            <div class="flex-1 min-w-0">
              <div class="text-sm font-medium text-gray-1000 leading-snug" :class="{ 'font-semibold': !n.read_at }">
                {{ n.title }}
              </div>
              <div v-if="n.body" class="text-sm text-gray-700 mt-0.5 truncate">{{ n.body }}</div>
              <div class="text-sm text-gray-700 mt-1">{{ timeAgo(n.created_at) }}</div>
            </div>

            <!-- Unread dot -->
            <div v-if="!n.read_at" class="w-1.5 h-1.5 rounded-full bg-green-700 shrink-0 mt-1.5"></div>
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>
