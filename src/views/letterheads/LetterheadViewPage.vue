<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { useNotification } from '@/composables/notification'
import LetterSheet from '@/components/documents/paper/LetterSheet.vue'
import ShareLinkModal from '@/components/modals/ShareLinkModal.vue'
import { useAuthStore } from '@/stores/auth'
import { LetterheadService, type ILetterhead } from '@/services/letterhead.service'
import { SharedLinksService, type ISharedLink } from '@/services/shared-links.service'

const router    = useRouter()
const route     = useRoute()
const { t, locale } = useI18n()
const authStore = useAuthStore()
const { notify } = useNotification()
const orgId     = computed(() => authStore.getCurrentOrganization?.id ?? '')

const stampColor: Record<string, string> = {
  DRAFT: '#9ca3af', CONFIDENTIAL: '#f87171', APPROVED: '#4ade80', FINAL: '#60a5fa',
}

// ── State ─────────────────────────────────────────────────────────────────────
const lh       = ref<ILetterhead | null>(null)
const loading  = ref(true)
const notFound = ref(false)
const showDeleteConfirm = ref(false)
const showShareModal    = ref(false)
const isDeleting        = ref(false)

const links = ref<ISharedLink[]>([])

onMounted(async () => {
  if (!orgId.value) { notFound.value = true; loading.value = false; return }
  try {
    const id  = String(route.params.id)
    const [lhRes, linksRes] = await Promise.all([
      LetterheadService.get(orgId.value, id),
      SharedLinksService.list(orgId.value, id),
    ])
    lh.value    = lhRes.data.data
    links.value = linksRes.data.data
  } catch {
    notFound.value = true
  } finally {
    loading.value = false
  }
})

// ── Links analytics ───────────────────────────────────────────────────────────
const sortedLinks  = computed(() => [...links.value].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()))
const totalViews   = computed(() => links.value.reduce((s, l) => s + l.views, 0))
const activeLinks  = computed(() => links.value.filter(l => l.is_active && !isExpired(l)).length)
const privateLinks = computed(() => links.value.filter(l => l.visibility === 'private').length)

// ── Helpers ───────────────────────────────────────────────────────────────────
const templateLabel = (theme: string) => t(`designs.names.${theme}`)
const templateBadgeClass: Record<string, string> = {
  classic:   'bg-green-700/10 text-green-700 border-green-700/20',
  modern:    'bg-blue-500/10 text-blue-400 border-blue-500/20',
  bold:      'bg-red-500/10 text-red-400 border-red-500/20',
  minimal:   'bg-green-500/10 text-green-400 border-green-500/20',
  legal:     'bg-purple-500/10 text-purple-400 border-purple-500/20',
  executive: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
}


function handlePrint() { window.print() }

async function handleDelete() {
  if (!lh.value || !orgId.value) return
  isDeleting.value = true
  try {
    await LetterheadService.delete(orgId.value, lh.value.id)
    notify(t('letterheads.toasts.deleted'), 'success')
    router.push({ name: 'letterheads' })
  } catch {
    notify(t('letterheads.toasts.deleteFailed'), 'error')
    isDeleting.value = false
  }
}

function linkUrl(token: string): string {
  return `${window.location.origin}/share/l/${token}`
}
function copyLink(token: string) {
  navigator.clipboard.writeText(linkUrl(token)).catch(() => {})
  notify(t('invoiceView.toasts.linkCopied'), 'success')
}
function isExpired(link: ISharedLink): boolean {
  if (!link.expires_at) return false
  return new Date(link.expires_at) < new Date()
}
function statusLabel(link: ISharedLink) {
  if (!link.is_active)  return { text: t('invoiceView.links.statusRevoked'), cls: 'text-red-400 bg-red-500/10 border-red-500/20' }
  if (isExpired(link))  return { text: t('invoiceView.links.statusExpired'), cls: 'text-amber-400 bg-amber-500/10 border-amber-500/20' }
  return { text: t('invoiceView.links.statusActive'), cls: 'text-green-400 bg-green-500/10 border-green-500/20' }
}
function fmtDate(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString(locale.value, { month: 'short', day: 'numeric', year: 'numeric' })
}
function fmtDateTime(iso: string | null) {
  if (!iso) return t('invoiceView.links.never')
  return new Date(iso).toLocaleDateString(locale.value, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}
function expiryLabel(link: ISharedLink) {
  if (!link.expires_at) return t('invoiceView.links.neverExpires')
  if (isExpired(link))  return t('invoiceView.links.expiredOn', { date: fmtDate(link.expires_at) })
  return t('invoiceView.links.expiresOn', { date: fmtDate(link.expires_at) })
}

function lastUsedLabel(): string {
  if (!lh.value?.last_used_at) return t('letterheads.lastUsed.never')
  const d = new Date(lh.value.last_used_at)
  const days = Math.floor((Date.now() - d.getTime()) / 86_400_000)
  if (days === 0) return t('letterheads.lastUsed.today')
  if (days === 1) return t('letterheads.lastUsed.dayAgo')
  if (days < 7)  return t('letterheads.lastUsed.daysAgo', { n: days })
  if (days < 14) return t('letterheads.lastUsed.weekAgo')
  if (days < 30) return t('letterheads.lastUsed.weeksAgo', { n: Math.floor(days / 7) })
  return t('letterheads.lastUsed.monthsAgo', { n: Math.floor(days / 30) })
}
</script>

<template>
  <div class="p-4 md:p-6 space-y-5 min-h-full">

    <!-- Loading -->
    <div v-if="loading" class="flex items-center justify-center py-24">
      <Icon icon="lucide:loader-2" class="w-6 h-6 text-gray-700 animate-spin" />
    </div>

    <!-- Not found -->
    <div v-else-if="notFound" class="flex flex-col items-center justify-center py-24 text-center">
      <p class="text-gray-700">{{ t('letterheads.notFound') }}</p>
      <button @click="router.push({ name: 'letterheads' })" class="mt-4 text-green-700 text-sm hover:underline">{{ t('letterheads.back') }}</button>
    </div>

    <template v-else-if="lh">

      <!-- ── Header ──────────────────────────────────────────────────────────── -->
      <div class="flex flex-col gap-4">
        <div class="flex items-center gap-3">
          <button @click="router.push({ name: 'letterheads' })" class="p-1.5 rounded-lg hover:bg-gray-400 text-gray-700 hover:text-gray-1000 transition-colors shrink-0">
            <Icon icon="lucide:arrow-left" class="w-4 h-4" />
          </button>
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <h1 class="page-title">{{ lh.name }}</h1>
              <span :class="['text-[9px] px-1.5 py-0.5 rounded border font-medium', templateBadgeClass[lh.theme] ?? 'bg-gray-400 text-gray-700 border-gray-500']">
                {{ templateLabel(lh.theme) }}
              </span>
              <span v-if="lh.stamp" class="text-[9px] px-1.5 py-0.5 rounded border font-medium" :style="{ color: stampColor[lh.stamp], borderColor: stampColor[lh.stamp] + '60', backgroundColor: stampColor[lh.stamp] + '15' }">
                {{ lh.stamp }}
              </span>
            </div>
            <p class="page-subtitle">{{ t('letterheadView.subtitle', { company: lh.company, uses: lh.uses, lastUsed: lastUsedLabel() }) }}</p>
          </div>
        </div>
        <div class="flex items-center gap-2 ">
          <button @click="handlePrint" class="flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[var(--color-control)] hover:bg-gray-200 text-gray-1000 rounded-full transition-colors">
            <Icon icon="lucide:printer" class="w-3.5 h-3.5" /> {{ t('invoiceView.actions.print') }}
          </button>
          <button
            @click="showShareModal = true"
            class="flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[var(--color-control)] hover:bg-gray-200 text-gray-1000 rounded-full transition-colors"
          >
            <Icon icon="lucide:share-2" class="w-3.5 h-3.5" /> {{ t('invoiceView.actions.share') }}
            <span v-if="activeLinks > 0" class="ml-0.5 px-1.5 py-0.5 bg-green-700/20 text-green-700 text-[9px] font-bold rounded-full">{{ activeLinks }}</span>
          </button>
          <button
            @click="router.push({ name: 'letterheads.edit', params: { id: lh.id } })"
            class="flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-green-700 hover:bg-green-700/90 text-bg-100 font-semibold rounded-full transition-colors"
          >
            <Icon icon="lucide:pencil" class="w-3.5 h-3.5" /> {{ t('invoiceView.actions.edit') }}
          </button>
          <button @click="showDeleteConfirm = true" class="flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 rounded-full transition-colors">
            <Icon icon="lucide:trash-2" class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <!-- ── Two-column: document + analytics ───────────────────────────────── -->
      <div class="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-5">

        <!-- Document preview -->
        <div class="bg-gray-400/30 rounded-xl p-6 flex justify-center">

          <LetterSheet :doc="lh" :stamp-colour="stampColor[lh.stamp ?? '']" fit class="mx-auto" />
        </div><!-- /document preview -->

        <!-- ── Analytics / Links sidebar ──────────────────────────────────── -->
        <div class="space-y-4">

          <!-- Info card -->
          <div class="bg-gray-200 border border-gray-400 rounded-xl p-4 space-y-3">
            <p class="text-[10px] uppercase tracking-wider text-gray-700 font-semibold">{{ t('letterheadView.details.title') }}</p>
            <div class="grid grid-cols-2 gap-2">
              <div class="bg-gray-100/50 rounded-lg p-2.5 text-center">
                <div class="text-lg font-bold text-gray-1000">{{ lh.uses }}</div>
                <div class="text-[9px] text-gray-700 uppercase tracking-wide mt-0.5">{{ t('letterheadView.details.totalUses') }}</div>
              </div>
              <div class="bg-gray-100/50 rounded-lg p-2.5 text-center">
                <div class="text-lg font-bold text-gray-1000">{{ sortedLinks.length }}</div>
                <div class="text-[9px] text-gray-700 uppercase tracking-wide mt-0.5">{{ t('invoiceView.links.title') }}</div>
              </div>
            </div>
            <div class="space-y-1.5 text-xs text-gray-700 pt-0.5">
              <div class="flex items-center justify-between">
                <span>{{ t('letterheadView.details.lastUsed') }}</span><span class="text-gray-900">{{ lastUsedLabel() }}</span>
              </div>
              <div class="flex items-center justify-between">
                <span>{{ t('letterheadView.details.template') }}</span>
                <span :class="['text-[9px] px-1.5 py-0.5 rounded border font-medium', templateBadgeClass[lh.theme] ?? '']">{{ templateLabel(lh.theme) }}</span>
              </div>
              <div class="flex items-center justify-between">
                <span>{{ t('letterheadView.details.watermark') }}</span>
                <span class="text-gray-900 font-mono text-[10px]">{{ lh.watermark || '—' }}</span>
              </div>
            </div>
          </div>

          <!-- Link stats -->
          <div class="bg-gray-200 border border-gray-400 rounded-xl p-4 space-y-3">
            <div class="flex items-center justify-between">
              <p class="text-[10px] uppercase tracking-wider text-gray-700 font-semibold">{{ t('invoiceView.links.title') }}</p>
              <button
                @click="showShareModal = true"
                class="flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-green-700 hover:text-green-700/80 bg-green-700/10 hover:bg-green-700/15 rounded-full transition-colors"
              >
                <Icon icon="lucide:plus" class="w-3 h-3" /> {{ t('invoiceView.links.newLink') }}
              </button>
            </div>
            <div class="grid grid-cols-3 gap-2">
              <div class="bg-gray-100/50 rounded-lg p-2.5 text-center">
                <div class="text-lg font-bold text-gray-1000">{{ sortedLinks.length }}</div>
                <div class="text-[9px] text-gray-700 uppercase tracking-wide mt-0.5">{{ t('invoiceView.links.total') }}</div>
              </div>
              <div class="bg-gray-100/50 rounded-lg p-2.5 text-center">
                <div class="text-lg font-bold text-green-400">{{ activeLinks }}</div>
                <div class="text-[9px] text-gray-700 uppercase tracking-wide mt-0.5">{{ t('invoiceView.links.active') }}</div>
              </div>
              <div class="bg-gray-100/50 rounded-lg p-2.5 text-center">
                <div class="text-lg font-bold text-gray-1000">{{ totalViews }}</div>
                <div class="text-[9px] text-gray-700 uppercase tracking-wide mt-0.5">{{ t('invoiceView.links.views') }}</div>
              </div>
            </div>
            <div class="flex items-center gap-3 text-xs text-gray-700">
              <span class="flex items-center gap-1"><Icon icon="lucide:lock" class="w-3 h-3" /> {{ t('invoiceView.links.private', { count: privateLinks }) }}</span>
              <span class="flex items-center gap-1"><Icon icon="lucide:globe" class="w-3 h-3" /> {{ t('invoiceView.links.public', { count: sortedLinks.length - privateLinks }) }}</span>
            </div>
          </div>

          <!-- Link list -->
          <div v-if="sortedLinks.length > 0" class="space-y-2">
            <div
              v-for="link in sortedLinks" :key="link.id"
              class="bg-gray-200 border border-gray-400 rounded-xl p-3.5 space-y-2.5"
            >
              <!-- Top -->
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-xs font-semibold text-gray-1000 truncate">{{ link.label || t('invoiceView.links.defaultLabel') }}</span>
                    <span :class="['text-[9px] px-1.5 py-0.5 rounded border font-medium', statusLabel(link).cls]">{{ statusLabel(link).text }}</span>
                  </div>
                  <p class="text-[10px] text-gray-700 mt-0.5">{{ expiryLabel(link) }}</p>
                </div>
                <span class="text-[9px] px-1.5 py-0.5 rounded border font-medium text-gray-700 border-gray-500 bg-gray-400 shrink-0">
                  {{ link.visibility === 'private' ? t('invoiceView.links.visibilityPrivate') : t('invoiceView.links.visibilityPublic') }}
                </span>
              </div>
              <!-- URL -->
              <div class="flex items-center gap-1.5">
                <div class="flex-1 min-w-0 bg-gray-100/60 border border-gray-400 rounded px-2 py-1">
                  <p class="text-[10px] font-mono text-gray-700 truncate">{{ linkUrl(link.token) }}</p>
                </div>
                <button
                  @click="copyLink(link.token)"
                  :disabled="!link.is_active || isExpired(link)"
                  class="p-1 rounded bg-gray-400 hover:bg-gray-500 border border-gray-500 text-gray-700 hover:text-gray-1000 transition-colors disabled:opacity-40"
                ><Icon icon="lucide:copy" class="w-3 h-3" /></button>
              </div>
              <!-- Access code -->
              <div v-if="link.visibility === 'private' && link.access_code" class="flex items-center gap-1.5">
                <Icon icon="lucide:key-round" class="w-3 h-3 text-green-700 shrink-0" />
                <span class="text-[10px] font-mono text-green-700 tracking-widest">{{ link.access_code }}</span>
              </div>
              <!-- Stats -->
              <div class="flex items-center gap-3 text-[10px] text-gray-700 border-t border-gray-400/50 pt-2">
                <span class="flex items-center gap-1"><Icon icon="lucide:eye" class="w-3 h-3" /> {{ t('letterheadView.viewsCount', { n: link.views }) }}</span>
                <span class="flex items-center gap-1 ml-auto"><Icon icon="lucide:clock" class="w-3 h-3" /> {{ fmtDateTime(link.last_viewed_at) }}</span>
              </div>
              <!-- View log -->
              <div v-if="link.view_log.length > 0" class="space-y-1 border-t border-gray-400/50 pt-2">
                <p class="text-[9px] uppercase tracking-wider text-gray-700">{{ t('invoiceView.links.recentViews') }}</p>
                <div v-for="(entry, i) in link.view_log.slice(0, 5)" :key="i" class="flex items-center justify-between text-[10px] text-gray-700">
                  <span>{{ entry.browser }}</span>
                  <span>{{ fmtDateTime(entry.timestamp) }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Empty state -->
          <div v-else-if="sortedLinks.length === 0" class="bg-gray-200 border border-dashed border-gray-500 rounded-xl p-6 flex flex-col items-center text-center gap-2">
            <Icon icon="lucide:share-2" class="w-8 h-8 text-gray-700" />
            <p class="text-xs font-medium text-gray-900">{{ t('invoiceView.links.emptyTitle') }}</p>
            <p class="text-[11px] text-gray-700">{{ t('letterheadView.linksEmptyBody') }}</p>
            <button
              @click="showShareModal = true"
              class="mt-2 flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-green-700/10 hover:bg-green-700/15 border border-green-700/20 text-green-700 rounded-full transition-colors"
            >
              <Icon icon="lucide:plus" class="w-3.5 h-3.5" /> {{ t('invoiceView.links.createLink') }}
            </button>
          </div>

        </div><!-- /sidebar -->

      </div><!-- /two-column grid -->

    </template>

    <!-- ── Delete confirm ──────────────────────────────────────────────────── -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showDeleteConfirm && lh" class="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4" @click.self="showDeleteConfirm = false">
          <div class="bg-gray-200 border border-gray-400 rounded-2xl p-6 w-full max-w-sm shadow-2xl space-y-4">
            <div class="flex items-start gap-3">
              <div class="w-9 h-9 rounded-lg bg-red-500/10 flex items-center justify-center shrink-0">
                <Icon icon="lucide:trash-2" class="w-4 h-4 text-red-400" />
              </div>
              <div>
                <h3 class="text-sm font-semibold text-gray-1000">{{ t('letterheadView.deleteTitle', { name: lh.name }) }}</h3>
                <p class="text-xs text-gray-700 mt-1 leading-relaxed">{{ t('letterheadView.deleteBody') }}</p>
              </div>
            </div>
            <div class="flex justify-end gap-2">
              <button @click="showDeleteConfirm = false" class="px-4 py-2 text-xs font-medium text-gray-700 hover:text-gray-1000 bg-gray-400 hover:bg-gray-500 border border-gray-500 rounded-full transition-colors">{{ t('letterheads.deleteModal.cancel') }}</button>
              <button @click="handleDelete" :disabled="isDeleting" class="px-4 py-2 text-xs font-semibold text-white bg-red-500 hover:bg-red-600 rounded-full transition-colors disabled:opacity-60">
                <Icon v-if="isDeleting" icon="lucide:loader-2" class="w-3 h-3 animate-spin inline mr-1" />
                {{ t('letterheads.deleteModal.delete') }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Share modal -->
    <ShareLinkModal
      v-if="showShareModal && lh"
      resource-type="letterhead"
      :resource-id="lh.id"
      :resource-name="lh.name"
      :org-id="orgId"
      @close="showShareModal = false"
    />

  </div>
</template>

<style scoped>
.modal-enter-active, .modal-leave-active { transition: opacity 0.2s ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
</style>

