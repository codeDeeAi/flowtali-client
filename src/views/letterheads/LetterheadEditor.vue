<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import LetterSheet, { type LetterDoc } from '@/components/documents/paper/LetterSheet.vue'
import DesignPicker from '@/components/documents/paper/DesignPicker.vue'
import { ACCENT_SWATCHES, DEFAULT_ACCENT, DESIGN_FONT_VALUE, FONT_CHOICES } from '@/components/documents/paper/designs'
import { Icon } from '@iconify/vue'
import AppSelect from '@/components/form/AppSelect.vue'
import AppDate from '@/components/form/AppDate.vue'
import { useLoaders } from '@/composables/loaders.ts'
import { useNotification } from '@/composables/notification.ts'
import ShareLinkModal from '@/components/modals/ShareLinkModal.vue'
import { useAuthStore } from '@/stores/auth'
import { LetterheadService, type ILetterheadDraftData } from '@/services/letterhead.service'
import DesignFields from '@/components/documents/DesignFields.vue'
import { MediaService } from '@/services/media.service'
import { AiService } from '@/services/ai.service'
import type { AiTone, AiLength, AiTransformAction } from '@/types/ai.types'

interface Props {
  mode: 'create' | 'edit'
  initialData?: Record<string, any>
  projectId?: string
}
const props = withDefaults(defineProps<Props>(), { mode: 'create' })

const route     = useRoute()
const authStore = useAuthStore()
const orgId     = computed(() => authStore.getCurrentOrganization?.id ?? '')

const router = useRouter()
const { t, locale } = useI18n()
const { notify } = useNotification()
const { initLoaders, setLoader, getLoader } = useLoaders()
initLoaders({ isSaving: false })

// ─── Form ──────────────────────────────────────────────────────────────────────
const form = ref({
  name: 'Agency Proposal',

  // From / Company
  company:    'ACME STUDIO',
  tagline:    'Creative Agency & Digital Studio',
  email:      'hello@acme.studio',
  phone:      '+1 415 555 0199',
  website:    'www.acme.studio',
  address:    '123 Design Street\nSan Francisco, CA 94105',
  regNumber:  '',
  vatNumber:  '',
  logoUrl:    '',
  signatureUrl: '',

  // Content
  subject:    '',
  salutation: 'Dear [Client Name],',
  body:       'We are pleased to present our proposal for your upcoming project.\n\nPlease find attached the relevant details for your review. Should you have any questions or require further clarification, please do not hesitate to reach out.\n\nWe look forward to working with you.',
  closing:    'Yours sincerely,',
  signerName: 'James Holloway',
  signerTitle:'Creative Director',
  footerLeft: '',
  footerCenter: '',
  footerRight: 'Page {page} of {total}',

  // Facts only the chosen design prints
  details:      {} as Record<string, string | null>,

  // Design
  theme:        'classic' as string,
  accentColor:  DEFAULT_ACCENT,
  fontFamily:   "var(--font-sans)",
  headerLayout: 'left' as 'left' | 'center' | 'right' | 'split',
  watermark:    '',
  showWatermark:false,
  watermarkColor: '#000000',
  stamp:        '' as string,
  showTopBar:   true,
  showBottomBar:false,
  showLogo:     true,
  showDivider:  true,
  showFooter:   true,
  showLineNumbers: false,
  paperSize:    'A4' as 'A4' | 'Letter' | 'Legal',
  orientation:  'portrait' as 'portrait' | 'landscape',

  // Date & Reference
  date:         new Date().toISOString().slice(0, 10),
  refNumber:    'REF-001',
  showDate:     true,
  showRef:      true,
})

// ─── Draft data (clients, logos, signatures) ───────────────────────────────────
const draftData = ref<ILetterheadDraftData | null>(null)
const isDraftLoading = ref(false)

const clientPresets = computed(() =>
  draftData.value?.clients ?? []
)
const savedLogos = computed(() => draftData.value?.logos ?? [])
const savedSignatures = computed(() => draftData.value?.signatures ?? [])

onMounted(async () => {
  if (props.initialData) Object.assign(form.value, props.initialData)
  if (orgId.value) {
    isDraftLoading.value = true
    try {
      const res = await LetterheadService.draftData(orgId.value)
      draftData.value = res.data.data
      // Pre-fill company from org if creating and no initial data
      if (props.mode === 'create' && !props.initialData && draftData.value?.organization) {
        const org = draftData.value.organization
        if (org.name && !form.value.company) form.value.company = org.name
      }
    } catch {
      // non-critical
    } finally {
      isDraftLoading.value = false
    }
  }
})

// ─── Tabs ──────────────────────────────────────────────────────────────────────
type Tab = 'Company' | 'Content' | 'Design' | 'Settings' | 'Preview'
const tab  = ref<Tab>('Company')
const tabs: Tab[] = ['Company', 'Content', 'Design', 'Settings', 'Preview']
const tabLabelKeys: Record<Tab, string> = {
  Company: 'company', Content: 'content', Design: 'design', Settings: 'settings', Preview: 'preview',
}
const tabLabel = (tb: Tab) => t(`letterheadEditor.tabs.${tabLabelKeys[tb]}`)

// ─── AI drafting (Content tab) ─────────────────────────────────────────────────
// "Draft with AI" fills the four Content fields from a brief; the body toolbar
// runs cheap rewrite/translate transforms. Output is always draft → user edits.
const showAiPanel   = ref(false)
const aiBrief       = ref('')
const aiTone        = ref<AiTone>('formal')
const aiLength      = ref<AiLength>('standard')
const aiRecipient   = ref('')
const aiDrafting    = ref(false)
const aiBusyAction  = ref<AiTransformAction | null>(null)
const toneOptions:   AiTone[]   = ['formal', 'friendly', 'firm', 'persuasive']
const lengthOptions: AiLength[] = ['short', 'standard', 'detailed']
const bodyActions:   AiTransformAction[] = ['rewrite_shorter', 'rewrite_formal', 'fix_grammar', 'translate']

async function draftWithAi() {
  if (!aiBrief.value.trim() || aiDrafting.value) return
  aiDrafting.value = true
  try {
    const { data } = await AiService.draftLetterhead(orgId.value, {
      brief: aiBrief.value.trim(),
      tone: aiTone.value,
      length: aiLength.value,
      language: locale.value,
      recipient: aiRecipient.value.trim() || undefined,
    })
    const d = data.data.draft
    if (d.subject)    form.value.subject    = d.subject
    if (d.salutation) form.value.salutation = d.salutation
    if (d.body)       form.value.body       = d.body
    if (d.closing)    form.value.closing    = d.closing
    notify(t('letterheadEditor.ai.drafted'), 'success')
  } catch (e) {
    handleAiError(e)
  } finally {
    aiDrafting.value = false
  }
}

async function transformBody(action: AiTransformAction) {
  if (!form.value.body.trim() || aiBusyAction.value) return
  aiBusyAction.value = action
  try {
    const { data } = await AiService.transformText(orgId.value, {
      action,
      text: form.value.body,
      language: locale.value,
      context: 'letter',
    })
    if (data.data.text) form.value.body = data.data.text
  } catch (e) {
    handleAiError(e)
  } finally {
    aiBusyAction.value = null
  }
}

function handleAiError(e: unknown) {
  const err = e as { response?: { status?: number; data?: { data?: { not_configured?: boolean; invalid_model?: boolean }; message?: string } } }
  const b = err.response?.data
  if (err.response?.status === 409 && b?.data?.not_configured) {
    notify(t('letterheadEditor.ai.notConfigured'), 'error')
    router.push({ name: 'settings', query: { tab: 'ai' } })
  } else if (b?.data?.invalid_model && b.message) {
    notify(b.message, 'error')
  } else {
    notify(t('letterheadEditor.ai.error'), 'error')
  }
}

// ─── Zoom ──────────────────────────────────────────────────────────────────────
const zoom    = ref(0.75)
const zoomIn  = () => { zoom.value = Math.min(1.5, +(zoom.value + 0.1).toFixed(1)) }
const zoomOut = () => { zoom.value = Math.max(0.3, +(zoom.value - 0.1).toFixed(1)) }
const zoomFit = () => { zoom.value = 0.75 }

// ─── Logo / Signature upload ───────────────────────────────────────────────────
const isUploadingLogo = ref(false)
const isUploadingSig  = ref(false)

async function handleLogoUpload(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  isUploadingLogo.value = true
  try {
    const fd = new FormData()
    fd.append('files[0][type]', 'org_logo')
    fd.append('files[0][file]', file)
    const res = await MediaService.upload(fd)
    const uploaded = res.data.data[0]
    if (uploaded) {
      form.value.logoUrl = uploaded.url
      if (draftData.value) draftData.value.logos.unshift({ id: uploaded.id, url: uploaded.url })
    }
  } catch {
    notify(t('invoiceEditor.toasts.logoUploadFailed'), 'error')
  } finally {
    isUploadingLogo.value = false
  }
}

async function handleSignatureUpload(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  isUploadingSig.value = true
  try {
    const fd = new FormData()
    fd.append('files[0][type]', 'org_signature')
    fd.append('files[0][file]', file)
    const res = await MediaService.upload(fd)
    const uploaded = res.data.data[0]
    if (uploaded) {
      form.value.signatureUrl = uploaded.url
      if (draftData.value) draftData.value.signatures.unshift({ id: uploaded.id, url: uploaded.url })
    }
  } catch {
    notify(t('invoiceEditor.toasts.signatureUploadFailed'), 'error')
  } finally {
    isUploadingSig.value = false
  }
}

// ─── Client presets (from draft-data) ─────────────────────────────────────────
const fillCompany = (p: { name: string; company: string | null; email: string | null; phone: string | null; address: string | null }) => {
  form.value.company = p.company ?? p.name
  form.value.email   = p.email ?? ''
  form.value.phone   = p.phone ?? ''
  form.value.address = p.address ?? ''
}

// ─── Themes ────────────────────────────────────────────────────────────────────
const accentPresets = ACCENT_SWATCHES

const fonts = computed(() => [{ value: DESIGN_FONT_VALUE, label: t('designs.ownFont') }, ...FONT_CHOICES])

const orgStamps = computed(() => draftData.value?.organization?.stamps ?? [])
const stampColorFor = (label: string) =>
  orgStamps.value.find(s => s.text === label)?.color ?? '#9ca3af'

const orgBrandColors = computed(() => draftData.value?.organization?.brand_colors ?? [])

// The preview, the view page and the shared link all render through LetterSheet.
const previewDoc = computed<LetterDoc>(() => ({
  text: form.value.body,
  company: form.value.company,
  tagline: form.value.tagline,
  email: form.value.email,
  phone: form.value.phone,
  website: form.value.website,
  address: form.value.address,
  reg_number: form.value.regNumber,
  vat_number: form.value.vatNumber,
  logo_url: form.value.logoUrl,
  signature_url: form.value.signatureUrl,
  subject: form.value.subject,
  salutation: form.value.salutation,
  body: form.value.body,
  closing: form.value.closing,
  signer_name: form.value.signerName,
  signer_title: form.value.signerTitle,
  footer_left: form.value.footerLeft,
  footer_center: form.value.footerCenter,
  footer_right: form.value.footerRight,
  date: form.value.date,
  ref_number: form.value.refNumber,
  show_date: form.value.showDate,
  show_ref: form.value.showRef,
  details: form.value.details,
  theme: form.value.theme,
  accent_color: form.value.accentColor,
  font_family: form.value.fontFamily,
  header_layout: form.value.headerLayout,
  watermark: form.value.watermark,
  show_watermark: form.value.showWatermark,
  watermark_color: form.value.watermarkColor,
  stamp: form.value.stamp,
  show_top_bar: form.value.showTopBar,
  show_bottom_bar: form.value.showBottomBar,
  show_logo: form.value.showLogo,
  show_divider: form.value.showDivider,
  show_footer: form.value.showFooter,
  show_line_numbers: form.value.showLineNumbers,
  paper_size: form.value.paperSize,
  orientation: form.value.orientation,
  stamp_color: stampColorFor(form.value.stamp),
}))

const toggleFields = computed(() => [
  { key: 'showTopBar',       label: t('letterheadEditor.toggles.topBar') },
  { key: 'showBottomBar',    label: t('letterheadEditor.toggles.bottomBar') },
  { key: 'showLogo',         label: t('letterheadEditor.toggles.companyLogo') },
  { key: 'showDivider',      label: t('letterheadEditor.toggles.headerDivider') },
  { key: 'showFooter',       label: t('letterheadEditor.toggles.footer') },
  { key: 'showDate',         label: t('letterheadEditor.toggles.date') },
  { key: 'showRef',          label: t('letterheadEditor.toggles.refNumber') },
  { key: 'showLineNumbers',  label: t('letterheadEditor.toggles.lineNumbers') },
])

// ─── Header-layout / orientation display labels ─────────────────────────────────
const layoutLabel = (l: string) => t(`letterheadEditor.design.layout${l.charAt(0).toUpperCase()}${l.slice(1)}`)
const orientationLabel = (o: string) => t(`letterheadEditor.settings.${o}`)

// ─── Print ─────────────────────────────────────────────────────────────────────
const handlePrint = () => window.print()

// ─── Share ─────────────────────────────────────────────────────────────────────
const showShareModal    = ref(false)
const savedLetterheadId = ref<string>('')

// ─── Save ──────────────────────────────────────────────────────────────────────
const handleSave = async () => {
  if (!orgId.value) return
  setLoader('isSaving', true)
  try {
    const payload = {
      name:             form.value.name,
      company:          form.value.company,
      tagline:          form.value.tagline,
      email:            form.value.email,
      phone:            form.value.phone,
      website:          form.value.website,
      address:          form.value.address,
      reg_number:       form.value.regNumber,
      vat_number:       form.value.vatNumber,
      logo_url:         form.value.logoUrl || null,
      signature_url:    form.value.signatureUrl || null,
      subject:          form.value.subject,
      salutation:       form.value.salutation,
      body:             form.value.body,
      closing:          form.value.closing,
      signer_name:      form.value.signerName,
      signer_title:     form.value.signerTitle,
      footer_left:      form.value.footerLeft,
      footer_center:    form.value.footerCenter,
      footer_right:     form.value.footerRight,
      date:             form.value.date,
      ref_number:       form.value.refNumber,
      show_date:        form.value.showDate,
      show_ref:         form.value.showRef,
      details:          form.value.details,
      theme:            form.value.theme,
      accent_color:     form.value.accentColor,
      font_family:      form.value.fontFamily,
      header_layout:    form.value.headerLayout,
      watermark:        form.value.watermark || null,
      show_watermark:   form.value.showWatermark,
      watermark_color:  form.value.watermarkColor,
      stamp:            form.value.stamp || null,
      show_top_bar:     form.value.showTopBar,
      show_bottom_bar:  form.value.showBottomBar,
      show_logo:        form.value.showLogo,
      show_divider:     form.value.showDivider,
      show_footer:      form.value.showFooter,
      show_line_numbers:form.value.showLineNumbers,
      paper_size:       form.value.paperSize,
      orientation:      form.value.orientation,
    }

    if (props.mode === 'create') {
      const res = await LetterheadService.create(orgId.value, { ...payload, ...(props.projectId ? { project_id: props.projectId } : {}) } as any)
      savedLetterheadId.value = res.data.data.id
    } else {
      const id = String(route.params.id)
      await LetterheadService.update(orgId.value, id, payload as any)
      savedLetterheadId.value = id
    }

    notify(props.mode === 'create' ? t('letterheadEditor.toasts.created') : t('letterheadEditor.toasts.saved'), 'success')
    if (props.projectId && props.mode === 'create') {
      router.push({ name: 'projects.view', params: { id: props.projectId } })
    } else {
      router.push({ name: 'letterheads' })
    }
  } catch {
    notify(t('letterheadEditor.toasts.saveFailed'), 'error')
  } finally {
    setLoader('isSaving', false)
  }
}
</script>

<template>
  <div class="flex flex-col h-dvh overflow-hidden bg-gray-100">

    <!-- Top bar -->
    <div class="flex items-center justify-between px-4 md:px-5 h-13 border-b border-gray-400 bg-gray-100/90 backdrop-blur-md shrink-0 z-20">
      <div class="flex items-center gap-3">
        <button @click="router.push({ name: 'letterheads' })" class="flex items-center gap-2 text-gray-900 hover:text-gray-1000 text-sm transition-colors">
          <Icon icon="lucide:arrow-left" class="w-4 h-4" />
          <span class="hidden sm:inline">{{ t('letterheadEditor.toolbar.letterheads') }}</span>
        </button>
        <span class="text-gray-500">/</span>
        <div class="flex items-center gap-2">
          <div class="w-5 h-5 rounded bg-green-700/10 border border-green-700/25 flex items-center justify-center">
            <Icon icon="lucide:file-text" class="w-3 h-3 text-green-700" />
          </div>
          <span class="font-semibold text-gray-1000 text-sm">{{ mode === 'create' ? t('letterheadEditor.toolbar.new') : t('letterheadEditor.toolbar.edit') }}</span>
          <span class="text-xs text-gray-700 hidden sm:inline">{{ form.name }}</span>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <button @click="handlePrint" class="flex items-center gap-1.5 px-2 sm:px-3 py-2 text-xs font-medium bg-gray-400 hover:bg-gray-500 border border-gray-500 text-gray-900 hover:text-gray-1000 rounded-full transition-colors" :title="t('invoiceEditor.toolbar.print')">
          <Icon icon="lucide:printer" class="w-3.5 h-3.5" /><span class="hidden sm:inline"> {{ t('invoiceEditor.toolbar.print') }}</span>
        </button>
        <button @click="showShareModal = true" class="flex items-center gap-1.5 px-2 sm:px-3 py-2 text-xs font-medium bg-gray-400 hover:bg-gray-500 border border-gray-500 text-gray-900 hover:text-gray-1000 rounded-full transition-colors" :title="t('invoiceEditor.toolbar.share')">
          <Icon icon="lucide:share-2" class="w-3.5 h-3.5" /><span class="hidden sm:inline"> {{ t('invoiceEditor.toolbar.share') }}</span>
        </button>
        <button
          @click="handleSave"
          :disabled="getLoader('isSaving')"
          class="flex items-center gap-1.5 px-2 sm:px-3 py-2 text-xs font-semibold rounded-full transition-colors bg-green-700 hover:bg-green-700/90 text-bg-100 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Icon v-if="getLoader('isSaving')" icon="lucide:loader-2" class="w-3.5 h-3.5 animate-spin" />
          <Icon v-else icon="lucide:check" class="w-3.5 h-3.5" />
          <span class="hidden sm:inline">{{ getLoader('isSaving') ? t('invoiceEditor.toolbar.saving') : (mode === 'create' ? t('letterheadEditor.toolbar.create') : t('invoiceEditor.toolbar.saveChanges')) }}</span>
        </button>
      </div>
    </div>

    <!-- Split layout -->
    <div class="flex flex-1 overflow-hidden">

      <!-- ── Sidebar ──────────────────────────────────────────────────────────── -->
      <aside :class="['md:w-[360px] md:shrink-0 border-r border-gray-400 bg-gray-200/60 flex flex-col overflow-hidden', tab === 'Preview' ? 'hidden md:flex' : 'w-full']">
        <!-- Tabs -->
        <div class="flex border-b border-gray-400 shrink-0">
          <button
            v-for="t in tabs" :key="t"
            @click="tab = t"
            :class="[
              'flex-1 py-2.5 text-xs font-medium transition-colors border-b-2',
              t === 'Preview' ? 'md:hidden' : '',
              tab === t ? 'border-green-700 text-green-700' : 'border-transparent text-gray-700 hover:text-gray-1000'
            ]"
          >
            <template v-if="t === 'Preview'">
              <Icon icon="lucide:eye" class="w-3.5 h-3.5 mx-auto" />
            </template>
            <template v-else>{{ tabLabel(t) }}</template>
          </button>
        </div>

        <div class="flex-1 overflow-y-auto p-4 space-y-4">

          <!-- ══════════════════════════ COMPANY TAB ══════════════════════════ -->
          <template v-if="tab === 'Company'">

            <!-- Client presets -->
            <div>
              <p class="text-[10px] uppercase tracking-wider text-gray-700 mb-2">{{ t('letterheadEditor.company.quickFillClients') }}</p>
              <div v-if="isDraftLoading" class="flex items-center gap-2 text-xs text-gray-700 py-2">
                <Icon icon="lucide:loader-2" class="w-3.5 h-3.5 animate-spin" /> Loading clients…
              </div>
              <div v-else-if="clientPresets.length === 0" class="text-xs text-gray-700 py-2">
                No clients yet. <a class="text-green-700 underline" href="/app/clients/create">{{ t('letterheadEditor.company.addOne') }}</a>
              </div>
              <div v-else class="space-y-2 max-h-48 overflow-y-auto">
                <button
                  v-for="client in clientPresets" :key="client.id"
                  @click="fillCompany(client)"
                  class="w-full text-left p-3 rounded-lg border border-gray-500 bg-gray-400/40 hover:border-green-700/50 hover:bg-gray-400 transition-colors group"
                >
                  <p class="text-xs font-medium text-gray-1000 group-hover:text-green-700 transition-colors">{{ client.company ?? client.name }}</p>
                  <p class="text-[10px] text-gray-700 mt-0.5">{{ client.email ?? '—' }}</p>
                </button>
              </div>
            </div>

            <div class="h-px bg-gray-400"></div>

            <!-- Logo upload -->
            <div>
              <p class="text-[10px] uppercase tracking-wider text-gray-700 mb-2">{{ t('letterheadEditor.company.companyLogo') }}</p>
              <div v-if="form.logoUrl" class="mb-2 flex items-center gap-3">
                <img :src="form.logoUrl" alt="Logo" class="h-10 w-auto rounded border border-gray-500 bg-gray-400 object-contain p-1" />
                <button @click="form.logoUrl = ''" class="text-xs text-gray-700 hover:text-red-400 transition-colors flex items-center gap-1">
                  <Icon icon="lucide:trash-2" class="w-3 h-3" /> Remove
                </button>
              </div>
              <label class="flex items-center gap-2 cursor-pointer px-3 py-2 rounded-lg border border-dashed border-gray-500 hover:border-green-700/50 text-xs text-gray-700 hover:text-gray-1000 transition-colors">
                <Icon v-if="isUploadingLogo" icon="lucide:loader-2" class="w-3.5 h-3.5 animate-spin" />
                <Icon v-else icon="lucide:upload" class="w-3.5 h-3.5" />
                {{ form.logoUrl ? 'Replace logo' : 'Upload logo' }}
                <input type="file" accept="image/*" class="hidden" @change="handleLogoUpload" :disabled="isUploadingLogo" />
              </label>
              <!-- Previously uploaded logos -->
              <div v-if="savedLogos.length" class="mt-2 flex gap-2 flex-wrap">
                <button
                  v-for="logo in savedLogos" :key="logo.id"
                  @click="form.logoUrl = logo.url"
                  :class="['rounded border p-0.5 transition-colors', form.logoUrl === logo.url ? 'border-green-700' : 'border-gray-500 hover:border-green-700/50']"
                  :title="t('letterheadEditor.company.useThisLogo')"
                >
                  <img :src="logo.url" class="h-8 w-auto max-w-[60px] object-contain" />
                </button>
              </div>
            </div>

            <div class="h-px bg-gray-400"></div>

            <!-- Fields -->
            <div class="space-y-3">
              <div class="space-y-1">
                <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.company.companyName') }}</label>
                <input v-model="form.company" class="app-inp text-sm" :placeholder="t('letterheadEditor.company.companyNamePlaceholder')" />
              </div>
              <div class="space-y-1">
                <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.company.tagline') }}</label>
                <input v-model="form.tagline" class="app-inp text-sm" :placeholder="t('letterheadEditor.company.taglinePlaceholder')" />
              </div>
              <div class="space-y-1">
                <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('invoiceEditor.from.email') }}</label>
                <input v-model="form.email" type="email" class="app-inp text-sm" />
              </div>
              <div class="space-y-1">
                <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('invoiceEditor.from.phone') }}</label>
                <input v-model="form.phone" class="app-inp text-sm" />
              </div>
              <div class="space-y-1">
                <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('invoiceEditor.from.website') }}</label>
                <input v-model="form.website" class="app-inp text-sm" />
              </div>
              <div class="space-y-1">
                <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('invoiceEditor.from.address') }}</label>
                <textarea v-model="form.address" class="app-inp text-sm resize-none" rows="3" />
              </div>
              <div class="grid grid-cols-2 gap-2">
                <div class="space-y-1">
                  <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.company.regNumber') }}</label>
                  <input v-model="form.regNumber" class="app-inp text-sm font-mono" placeholder="12345678" />
                </div>
                <div class="space-y-1">
                  <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.company.vatNumber') }}</label>
                  <input v-model="form.vatNumber" class="app-inp text-sm font-mono" placeholder="GB123456789" />
                </div>
              </div>
            </div>

            <div class="h-px bg-gray-400"></div>

            <!-- Signature -->
            <div>
              <p class="text-[10px] uppercase tracking-wider text-gray-700 mb-2">{{ t('letterheadEditor.company.signatureImage') }}</p>
              <div v-if="form.signatureUrl" class="mb-2 flex items-center gap-3">
                <img :src="form.signatureUrl" alt="Sig" class="h-10 w-auto rounded border border-gray-500 bg-gray-400 object-contain p-1" />
                <button @click="form.signatureUrl = ''" class="text-xs text-gray-700 hover:text-red-400 transition-colors flex items-center gap-1">
                  <Icon icon="lucide:trash-2" class="w-3 h-3" /> Remove
                </button>
              </div>
              <label class="flex items-center gap-2 cursor-pointer px-3 py-2 rounded-lg border border-dashed border-gray-500 hover:border-green-700/50 text-xs text-gray-700 hover:text-gray-1000 transition-colors">
                <Icon v-if="isUploadingSig" icon="lucide:loader-2" class="w-3.5 h-3.5 animate-spin" />
                <Icon v-else icon="lucide:pen-line" class="w-3.5 h-3.5" />
                {{ form.signatureUrl ? 'Replace signature' : 'Upload signature' }}
                <input type="file" accept="image/*" class="hidden" @change="handleSignatureUpload" :disabled="isUploadingSig" />
              </label>
              <!-- Previously uploaded signatures -->
              <div v-if="savedSignatures.length" class="mt-2 flex gap-2 flex-wrap">
                <button
                  v-for="sig in savedSignatures" :key="sig.id"
                  @click="form.signatureUrl = sig.url"
                  :class="['rounded border p-0.5 transition-colors', form.signatureUrl === sig.url ? 'border-green-700' : 'border-gray-500 hover:border-green-700/50']"
                  :title="t('letterheadEditor.company.useThisSignature')"
                >
                  <img :src="sig.url" class="h-8 w-auto max-w-[80px] object-contain" />
                </button>
              </div>
            </div>
          </template>

          <!-- ══════════════════════════ CONTENT TAB ══════════════════════════ -->
          <template v-if="tab === 'Content'">
            <!-- Draft with AI -->
            <div class="rounded-lg border border-green-700/30 bg-green-700/[0.04] overflow-hidden">
              <button
                type="button"
                class="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left"
                @click="showAiPanel = !showAiPanel"
              >
                <span class="flex items-center gap-2 text-[12px] font-medium text-gray-1000">
                  <Icon icon="lucide:sparkles" class="w-4 h-4 text-green-700" />
                  {{ t('letterheadEditor.ai.title') }}
                </span>
                <Icon :icon="showAiPanel ? 'lucide:chevron-up' : 'lucide:chevron-down'" class="w-4 h-4 text-gray-700" />
              </button>

              <div v-if="showAiPanel" class="px-3 pb-3 space-y-2.5 border-t border-green-700/20 pt-3">
                <textarea
                  v-model="aiBrief"
                  rows="3"
                  class="app-inp text-sm resize-none"
                  :placeholder="t('letterheadEditor.ai.briefPlaceholder')"
                />
                <input v-model="aiRecipient" class="app-inp text-sm" :placeholder="t('letterheadEditor.ai.recipientPlaceholder')" />

                <div class="space-y-1">
                  <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.ai.tone') }}</label>
                  <div class="flex flex-wrap gap-1">
                    <button
                      v-for="o in toneOptions" :key="o" type="button"
                      class="px-2.5 py-1 rounded-full text-[11px] border transition"
                      :class="aiTone === o ? 'bg-green-700 text-bg-100 border-green-700' : 'border-gray-400 text-gray-700 hover:text-gray-1000'"
                      @click="aiTone = o"
                    >{{ t(`letterheadEditor.ai.tones.${o}`) }}</button>
                  </div>
                </div>

                <div class="space-y-1">
                  <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.ai.length') }}</label>
                  <div class="flex flex-wrap gap-1">
                    <button
                      v-for="o in lengthOptions" :key="o" type="button"
                      class="px-2.5 py-1 rounded-full text-[11px] border transition"
                      :class="aiLength === o ? 'bg-green-700 text-bg-100 border-green-700' : 'border-gray-400 text-gray-700 hover:text-gray-1000'"
                      @click="aiLength = o"
                    >{{ t(`letterheadEditor.ai.lengths.${o}`) }}</button>
                  </div>
                </div>

                <button
                  type="button"
                  class="btn-primary w-full inline-flex items-center justify-center gap-1.5 text-[12px] py-2 disabled:opacity-50"
                  :disabled="!aiBrief.trim() || aiDrafting"
                  @click="draftWithAi"
                >
                  <Icon :icon="aiDrafting ? 'lucide:loader-2' : 'lucide:sparkles'" class="w-3.5 h-3.5" :class="aiDrafting && 'animate-spin'" />
                  {{ aiDrafting ? t('letterheadEditor.ai.drafting') : t('letterheadEditor.ai.generate') }}
                </button>
                <p class="text-[10px] text-gray-700/70 leading-snug">{{ t('letterheadEditor.ai.disclaimer') }}</p>
              </div>
            </div>

            <div class="space-y-1">
              <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.settings.templateName') }}</label>
              <input v-model="form.name" class="app-inp text-sm" :placeholder="t('letterheadEditor.content.templateNamePlaceholder')" />
            </div>
            <div class="space-y-1">
              <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.content.subjectRe') }}</label>
              <input v-model="form.subject" class="app-inp text-sm" :placeholder="t('letterheadEditor.content.subjectPlaceholder')" />
            </div>
            <div class="space-y-1">
              <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.content.salutation') }}</label>
              <input v-model="form.salutation" class="app-inp text-sm" :placeholder="t('letterheadEditor.content.salutationPlaceholder')" />
            </div>
            <div class="space-y-1">
              <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.content.bodyText') }}</label>
              <textarea v-model="form.body" class="app-inp text-sm resize-none" rows="10" :placeholder="t('letterheadEditor.content.bodyPlaceholder')" />
              <div v-if="form.body.trim()" class="flex flex-wrap items-center gap-1 pt-0.5">
                <span class="text-[10px] text-gray-700/70 inline-flex items-center gap-1 mr-0.5">
                  <Icon icon="lucide:sparkles" class="w-3 h-3 text-green-700" />{{ t('letterheadEditor.ai.rewriteWith') }}
                </span>
                <button
                  v-for="a in bodyActions" :key="a" type="button"
                  class="px-2 py-0.5 rounded-full text-[10.5px] border border-gray-400 text-gray-700 hover:text-gray-1000 hover:border-gray-500 transition disabled:opacity-50 inline-flex items-center gap-1"
                  :disabled="!!aiBusyAction"
                  @click="transformBody(a)"
                >
                  <Icon v-if="aiBusyAction === a" icon="lucide:loader-2" class="w-3 h-3 animate-spin" />
                  {{ t(`letterheadEditor.ai.actions.${a}`) }}
                </button>
              </div>
            </div>
            <div class="space-y-1">
              <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.content.closing') }}</label>
              <input v-model="form.closing" class="app-inp text-sm" :placeholder="t('letterheadEditor.content.closingPlaceholder')" />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div class="space-y-1">
                <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.content.signerName') }}</label>
                <input v-model="form.signerName" class="app-inp text-sm" />
              </div>
              <div class="space-y-1">
                <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.content.signerTitle') }}</label>
                <input v-model="form.signerTitle" class="app-inp text-sm" />
              </div>
            </div>

            <div class="h-px bg-gray-400"></div>

            <p class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.content.footerColumns') }}</p>
            <p class="text-[10px] text-gray-700/60">{{ t('letterheadEditor.content.use') }} <code class="text-green-700">&#123;page&#125;</code> and <code class="text-green-700">&#123;total&#125;</code> for page numbers</p>
            <div class="space-y-2">
              <div class="space-y-1">
                <label class="text-[10px] text-gray-700">{{ t('letterheadEditor.content.left') }}</label>
                <input v-model="form.footerLeft" class="app-inp text-sm" :placeholder="form.website || 'www.yourstudio.com'" />
              </div>
              <div class="space-y-1">
                <label class="text-[10px] text-gray-700">{{ t('letterheadEditor.content.center') }}</label>
                <input v-model="form.footerCenter" class="app-inp text-sm" :placeholder="form.company || 'Company Name'" />
              </div>
              <div class="space-y-1">
                <label class="text-[10px] text-gray-700">{{ t('letterheadEditor.content.right') }}</label>
                <input v-model="form.footerRight" class="app-inp text-sm" placeholder="Page {page} of {total}" />
              </div>
            </div>
          </template>

          <!-- ══════════════════════════ DESIGN TAB ══════════════════════════ -->
          <template v-if="tab === 'Design'">

            <!-- Theme picker -->
            <div>
              <p class="text-[10px] uppercase tracking-wider text-gray-700 mb-2">{{ t('invoiceEditor.design.theme') }}</p>
              <DesignPicker v-model:design="form.theme" v-model:accent="form.accentColor" kind="letterhead" :brand-colours="orgBrandColors" />
            </div>
            <DesignFields v-model="form.details" :design="form.theme" />

            <div class="h-px bg-gray-400"></div>

            <!-- Accent color -->
            <div>
              <p class="text-[10px] uppercase tracking-wider text-gray-700 mb-2">{{ t('invoiceEditor.design.accentColor') }}</p>
              <div class="flex items-center gap-2 mb-2">
                <input type="color" v-model="form.accentColor" class="w-9 h-9 rounded cursor-pointer border border-gray-500 bg-gray-200 p-0.5" />
                <input v-model="form.accentColor" class="app-inp text-sm flex-1 font-mono" />
              </div>
              <!-- Brand colors from org -->
              <template v-if="orgBrandColors.length">
                <p class="text-[9px] uppercase tracking-wider text-gray-700/60 mb-1.5">{{ t('invoiceEditor.design.brand') }}</p>
                <div class="flex gap-1.5 flex-wrap mb-2">
                  <button
                    v-for="c in orgBrandColors" :key="c"
                    @click="form.accentColor = c"
                    class="w-6 h-6 rounded-full border-2 transition-transform hover:scale-110"
                    :class="form.accentColor === c ? 'border-gray-1000' : 'border-transparent'"
                    :style="{ background: c }"
                  />
                </div>
                <p class="text-[9px] uppercase tracking-wider text-gray-700/60 mb-1.5">{{ t('letterheadEditor.design.palette') }}</p>
              </template>
              <div class="flex gap-1.5 flex-wrap">
                <button
                  v-for="c in accentPresets" :key="c"
                  @click="form.accentColor = c"
                  class="w-6 h-6 rounded-full border-2 transition-transform hover:scale-110"
                  :class="form.accentColor === c ? 'border-gray-1000' : 'border-transparent'"
                  :style="{ background: c }"
                />
              </div>
            </div>

            <!-- Font -->
            <div class="space-y-1">
              <p class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('invoiceEditor.design.fontFamily') }}</p>
              <AppSelect v-model="form.fontFamily" :options="fonts" :aria-label="t('invoiceEditor.design.fontFamily')" />
            </div>

            <!-- Header layout -->
            <div>
              <p class="text-[10px] uppercase tracking-wider text-gray-700 mb-2">{{ t('letterheadEditor.design.headerLayout') }}</p>
              <div class="grid grid-cols-4 gap-1.5">
                <button
                  v-for="layout in (['left','center','right','split'] as const)" :key="layout"
                  @click="form.headerLayout = layout"
                  :class="[
                    'py-2 rounded border text-[9px] font-medium capitalize transition-colors',
                    form.headerLayout === layout ? 'border-green-700 bg-green-700/10 text-green-700' : 'border-gray-500 text-gray-700 hover:border-gray-500'
                  ]"
                >{{ layoutLabel(layout) }}</button>
              </div>
            </div>

            <div class="h-px bg-gray-400"></div>

            <!-- Stamp -->
            <div>
              <p class="text-[10px] uppercase tracking-wider text-gray-700 mb-2">{{ t('letterheadEditor.design.stamp') }}</p>
              <div class="grid grid-cols-3 gap-1.5">
                <!-- None option -->
                <button
                  type="button"
                  @click="form.stamp = ''"
                  :class="[
                    'py-1.5 rounded border text-xs font-semibold transition-colors',
                    form.stamp === '' ? 'border-green-700 bg-green-700/10 text-green-700' : 'border-gray-500 text-gray-700 hover:border-gray-500'
                  ]"
                >{{ t('invoiceEditor.design.none') }}</button>
                <!-- Org stamps from draft-data -->
                <button
                  v-for="s in orgStamps" :key="s.text"
                  type="button"
                  @click="form.stamp = s.text"
                  :class="[
                    'py-1.5 rounded border text-xs font-semibold transition-colors',
                    form.stamp === s.text ? 'border-green-700 bg-green-700/10 text-green-700' : 'border-gray-500 hover:border-gray-500'
                  ]"
                  :style="form.stamp !== s.text ? { color: s.color + 'cc', borderColor: s.color + '40' } : {}"
                >{{ s.text }}</button>
              </div>
            </div>

            <!-- Watermark -->
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <p class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.design.watermark') }}</p>
                <label class="flex items-center gap-1.5 cursor-pointer">
                  <span class="text-[10px] text-gray-700">{{ form.showWatermark ? t('invoiceEditor.design.visible') : t('invoiceEditor.design.hidden') }}</span>
                  <div class="relative">
                    <input type="checkbox" v-model="form.showWatermark" class="sr-only" />
                    <div :class="['w-8 h-4 rounded-full transition-colors', form.showWatermark ? 'bg-green-700' : 'bg-gray-500']"></div>
                    <div :class="['absolute top-0.5 w-3 h-3 rounded-full transition-all', form.showWatermark ? 'left-4 bg-bg-100' : 'left-0.5 bg-white']"></div>
                  </div>
                </label>
              </div>
              <input v-model="form.watermark" class="app-inp text-sm" placeholder="CONFIDENTIAL" />
              <div class="flex items-center gap-2">
                <input type="color" v-model="form.watermarkColor" class="w-8 h-8 rounded cursor-pointer border border-gray-500 bg-gray-200 p-0.5 shrink-0" />
                <span class="text-xs text-gray-700">{{ t('letterheadEditor.design.watermarkColor') }}</span>
              </div>
            </div>

            <div class="h-px bg-gray-400"></div>

            <!-- Show / hide toggles -->
            <div>
              <p class="text-[10px] uppercase tracking-wider text-gray-700 mb-3">{{ t('invoiceEditor.design.showHide') }}</p>
              <div class="space-y-2.5">
                <div v-for="field in toggleFields" :key="field.key" class="flex items-center justify-between">
                  <span class="text-xs text-gray-900">{{ field.label }}</span>
                  <label class="flex items-center cursor-pointer">
                    <div class="relative">
                      <input type="checkbox" v-model="(form as any)[field.key]" class="sr-only" />
                      <div :class="['w-8 h-4 rounded-full transition-colors', (form as any)[field.key] ? 'bg-green-700' : 'bg-gray-500']"></div>
                      <div :class="['absolute top-0.5 w-3 h-3 rounded-full transition-all', (form as any)[field.key] ? 'left-4 bg-bg-100' : 'left-0.5 bg-white']"></div>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </template>

          <!-- ══════════════════════════ SETTINGS TAB ══════════════════════════ -->
          <template v-if="tab === 'Settings'">
            <div class="space-y-3">
              <div class="space-y-1">
                <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.settings.templateName') }}</label>
                <input v-model="form.name" class="app-inp text-sm" :placeholder="t('letterheadEditor.content.templateNamePlaceholder')" />
              </div>
              <div class="space-y-1">
                <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadView.doc.date') }}</label>
                <AppDate v-model="form.date" :aria-label="t('common.table.date')" />
              </div>
              <div class="space-y-1">
                <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.settings.refNumber') }}</label>
                <input v-model="form.refNumber" class="app-inp text-sm font-mono" placeholder="REF-001" />
              </div>
              <div class="space-y-1">
                <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.settings.paperSize') }}</label>
                <AppSelect v-model="form.paperSize" :options="['A4', 'Letter', 'Legal']" :aria-label="t('letterheadEditor.settings.paperSize')" />
              </div>
              <div class="space-y-1">
                <label class="text-[10px] uppercase tracking-wider text-gray-700">{{ t('letterheadEditor.settings.orientation') }}</label>
                <div class="grid grid-cols-2 gap-2">
                  <button
                    v-for="o in (['portrait','landscape'] as const)" :key="o"
                    @click="form.orientation = o"
                    :class="['py-1.5 rounded border text-xs capitalize transition-colors', form.orientation === o ? 'border-green-700 bg-green-700/10 text-green-700' : 'border-gray-500 text-gray-700 hover:border-gray-500']"
                  >{{ orientationLabel(o) }}</button>
                </div>
              </div>
            </div>
          </template>

        </div>
      </aside>

      <!-- ── Preview ──────────────────────────────────────────────────────────── -->
      <main :class="['flex-col flex-1 bg-gray-100/50 overflow-y-auto items-center', tab === 'Preview' ? 'flex' : 'hidden md:flex']">

        <!-- Zoom bar -->
        <div class="sticky top-0 z-10 w-full flex items-center justify-end gap-2 px-6 py-2 bg-gray-100/80 backdrop-blur-sm border-b border-gray-300">
          <span class="text-xs text-gray-700 mr-2">{{ Math.round(zoom * 100) }}%</span>
          <button @click="zoomOut" class="p-1.5 rounded bg-gray-400 hover:bg-gray-500 border border-gray-500 text-gray-900 hover:text-gray-1000 transition-colors"><Icon icon="lucide:minus" class="w-3.5 h-3.5" /></button>
          <button @click="zoomIn"  class="p-1.5 rounded bg-gray-400 hover:bg-gray-500 border border-gray-500 text-gray-900 hover:text-gray-1000 transition-colors"><Icon icon="lucide:plus" class="w-3.5 h-3.5" /></button>
          <button @click="zoomFit" class="px-2.5 py-1 rounded bg-gray-400 hover:bg-gray-500 border border-gray-500 text-gray-900 hover:text-gray-1000 text-xs transition-colors">{{ t('invoiceEditor.zoom.fit') }}</button>
        </div>

        <!-- Document -->
        <div class="py-8 px-6 w-full flex justify-center">
          <div
            class="origin-top print-zoom-wrapper"
            :style="{ transform: `scale(${zoom})`, transformOrigin: 'top center', width: '794px', marginBottom: `${(zoom - 1) * -100}%` }"
          >

            <LetterSheet :doc="previewDoc" :zoom="1" />
          </div>
        </div>
      </main>
    </div>
  </div>

  <!-- Share modal -->
  <ShareLinkModal
    v-if="showShareModal"
    resource-type="letterhead"
    :org-id="orgId"
    :resource-id="savedLetterheadId"
    :resource-name="form.name"
    @close="showShareModal = false"
  />
</template>

