<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import { useAuthStore } from '@/stores/auth'
import { usePermissions } from '@/composables/usePermissions'
import { SettingsService, type IOrgSettings, type INotificationPrefs } from '@/services/settings.service'
import { useRoute, useRouter } from 'vue-router'
import AiCredentialsSection from './AiCredentialsSection.vue'
import SaveRow from './SaveRow.vue'

const { t } = useI18n()
const authStore = useAuthStore()
const orgId     = computed(() => authStore.getCurrentOrganization?.id ?? '')
const org       = computed(() => authStore.getCurrentOrganization)

const { can, isBusinessOrg } = usePermissions()

type Tab = 'general' | 'notifications' | 'security' | 'api' | 'ai'
const route = useRoute()
const router = useRouter()
// The open section lives in the URL (?tab=ai), so it can be linked to and survives a reload.
const activeTab = computed<Tab>(() => tabs.value.find(x => x.key === route.query.tab)?.key ?? 'general')
const openTab = (tab: Tab) => router.replace({ query: { ...route.query, tab } })

const tabs = computed(() => [
  { key: 'general'       as Tab, label: t('settings.tabs.general'),       icon: 'lucide:building-2'   },
  { key: 'ai'            as Tab, label: t('settings.tabs.ai'),            icon: 'lucide:messages-square' },
  { key: 'notifications' as Tab, label: t('settings.tabs.notifications'), icon: 'lucide:bell'         },
  { key: 'security'      as Tab, label: t('settings.tabs.security'),      icon: 'lucide:shield-check' },
  ...(isBusinessOrg.value ? [{ key: 'api' as Tab, label: t('settings.tabs.api'), icon: 'lucide:key-round' }] : []),
])

// ─── General / Security settings ─────────────────────────────────────────────

const settings = ref<IOrgSettings>({
  industry: null, company_size: null, address: null,
  default_currency: 'USD', payment_terms: 'Net 30', default_tax_rate: 0,
  require_mfa: false, ip_allowlist: [],
})
const orgName        = ref('')
const orgLogoUrl     = ref<string | null>(null)
const logoInput      = ref<HTMLInputElement | null>(null)
const isUploadingLogo = ref(false)
const isDeletingLogo  = ref(false)
const isSavingGen = ref(false)
const isSavingSec = ref(false)
const genSaved    = ref(false)
const secSaved    = ref(false)
const loading     = ref(true)
/** Saving over values we never managed to read would wipe them, so forms stay shut. */
const loadFailed  = ref(false)
const saveFailed  = ref<Tab | null>(null)
const logoFailed  = ref(false)

async function loadSettings() {
  if (!orgId.value) return
  try {
    const res = await SettingsService.getOrgSettings(orgId.value)
    settings.value = res.data.data
  } catch { loadFailed.value = true }
}

async function handleLogoChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file || !orgId.value) return
  isUploadingLogo.value = true
  logoFailed.value = false
  try {
    const res = await SettingsService.uploadOrgLogo(orgId.value, file)
    orgLogoUrl.value = res.data.data.logo
    authStore.updateCurrentOrgLogo(res.data.data.logo)
  } catch { logoFailed.value = true } finally {
    isUploadingLogo.value = false
    if (logoInput.value) logoInput.value.value = ''
  }
}

async function deleteLogo() {
  if (!orgId.value) return
  isDeletingLogo.value = true
  logoFailed.value = false
  try {
    await SettingsService.deleteOrgLogo(orgId.value)
    orgLogoUrl.value = null
    authStore.updateCurrentOrgLogo(null)
  } catch { logoFailed.value = true } finally { isDeletingLogo.value = false }
}

async function saveGeneral() {
  if (!orgId.value) return
  isSavingGen.value = true
  saveFailed.value = null
  genSaved.value    = false
  try {
    const res = await SettingsService.updateGeneralSettings(orgId.value, {
      name:             orgName.value,
      industry:         settings.value.industry,
      company_size:     settings.value.company_size,
      address:          settings.value.address,
      default_currency: settings.value.default_currency,
      payment_terms:    settings.value.payment_terms,
      default_tax_rate: settings.value.default_tax_rate,
    })
    settings.value = res.data.data
    if (res.data.data.name) orgName.value = res.data.data.name
    const currentOrg = authStore.getCurrentOrganization
    if (currentOrg) authStore.updateOrganization({ ...currentOrg, name: orgName.value })
    genSaved.value = true
    setTimeout(() => { genSaved.value = false }, 2500)
  } catch { saveFailed.value = 'general' } finally { isSavingGen.value = false }
}

async function saveSecurity() {
  if (!orgId.value) return
  isSavingSec.value = true
  saveFailed.value = null
  secSaved.value    = false
  try {
    // ip_allowlist is left out on purpose: nothing enforces it yet, so the page doesn't
    // offer it. Omitting it keeps whatever an organization saved earlier.
    const res = await SettingsService.updateSecuritySettings(orgId.value, {
      require_mfa:  settings.value.require_mfa,
    })
    settings.value = res.data.data
    // Keep the auth store in sync so ProfileView reflects the updated require_mfa immediately
    const currentOrg = authStore.getCurrentOrganization
    if (currentOrg) {
      authStore.updateOrganization({ ...currentOrg, require_mfa: settings.value.require_mfa })
    }
    secSaved.value = true
    setTimeout(() => { secSaved.value = false }, 2500)
  } catch { saveFailed.value = 'security' } finally { isSavingSec.value = false }
}

// Stored values stay in English; only the labels are translated.
const industries = computed(() => ([
  ['Design & Creative', 'design'], ['Technology', 'tech'], ['Finance', 'finance'], ['Consulting', 'consulting'], ['Marketing', 'marketing'],
  ['Legal', 'legal'], ['Healthcare', 'health'], ['Education', 'education'], ['Other', 'other'],
] as const).map(([value, key]) => ({ value, label: t(`settings.industries.${key}`) })))
const sizes = computed(() => [{ value: '1 (Just me)', label: t('settings.sizes.one') }, ...['2–10', '11–50', '50+'].map(v => ({ value: v, label: v }))])
const terms = computed(() => [
  { value: 'Due on receipt', label: t('settings.terms.receipt') },
  ...[15, 30, 60, 90].map(n => ({ value: `Net ${n}`, label: t('settings.terms.days', { n }) })),
])

// ─── Notification prefs ───────────────────────────────────────────────────────

const notifPrefs = ref<INotificationPrefs>({
  invoice_paid:    { email: true,  in_app: true  },
  invoice_overdue: { email: true,  in_app: true  },
  invoice_viewed:  { email: false, in_app: true  },
  member_joined:   { email: true,  in_app: false },
  role_changed:    { email: true,  in_app: true  },
  marketing_emails: { email: true, in_app: false },
})
const isSavingNotif = ref(false)
const notifSaved    = ref(false)

async function loadNotifPrefs() {
  try {
    const res = await SettingsService.getNotificationPrefs()
    notifPrefs.value = res.data.data
  } catch { loadFailed.value = true }
}

async function load() {
  loadFailed.value = false
  loading.value = true
  await Promise.all([loadSettings(), loadNotifPrefs()])
  loading.value = false
}

async function saveNotifPrefs() {
  isSavingNotif.value = true
  saveFailed.value = null
  notifSaved.value    = false
  try {
    const res = await SettingsService.updateNotificationPrefs(notifPrefs.value)
    notifPrefs.value = res.data.data
    notifSaved.value = true
    setTimeout(() => { notifSaved.value = false }, 2500)
  } catch { saveFailed.value = 'notifications' } finally { isSavingNotif.value = false }
}

const notifGroups = computed(() => [
  {
    group: t('settings.notifications.groups.invoices'),
    items: [
      { key: 'invoice_paid'    as keyof INotificationPrefs, label: t('settings.notifications.items.invoice_paid.label'),    desc: t('settings.notifications.items.invoice_paid.desc')    },
      { key: 'invoice_overdue' as keyof INotificationPrefs, label: t('settings.notifications.items.invoice_overdue.label'), desc: t('settings.notifications.items.invoice_overdue.desc') },
      { key: 'invoice_viewed'  as keyof INotificationPrefs, label: t('settings.notifications.items.invoice_viewed.label'),  desc: t('settings.notifications.items.invoice_viewed.desc')  },
    ],
  },
  {
    group: t('settings.notifications.groups.team'),
    items: [
      { key: 'member_joined' as keyof INotificationPrefs, label: t('settings.notifications.items.member_joined.label'), desc: t('settings.notifications.items.member_joined.desc') },
      { key: 'role_changed'  as keyof INotificationPrefs, label: t('settings.notifications.items.role_changed.label'),  desc: t('settings.notifications.items.role_changed.desc')  },
    ],
  },
  {
    group: t('settings.notifications.groups.marketing'),
    items: [
      { key: 'marketing_emails' as keyof INotificationPrefs, label: t('settings.notifications.items.marketing_emails.label'), desc: t('settings.notifications.items.marketing_emails.desc'), emailOnly: true },
    ],
  },
])

onMounted(async () => {
  orgName.value    = org.value?.name ?? ''
  orgLogoUrl.value = org.value?.logo ?? null
  await load()
})
</script>

<template>
  <div class="px-4 sm:px-8 xl:px-10 py-7 sm:py-9 max-w-[1760px] mx-auto text-gray-1000">
    <h1 class="page-title">{{ t('settings.title') }}</h1>
    <p class="page-subtitle">{{ t('settings.subtitle') }}</p>

    <div class="mt-7 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)] gap-6 lg:gap-10 items-start">
      <nav :aria-label="t('settings.title')" class="lg:sticky lg:top-6 flex flex-wrap lg:flex-col lg:flex-nowrap gap-1">
        <button
          v-for="tab in tabs" :key="tab.key" type="button" :aria-current="activeTab === tab.key ? 'page' : undefined"
          class="shrink-0 flex items-center gap-3 min-h-11 px-4 rounded-full text-base text-left whitespace-nowrap transition-colors"
          :class="activeTab === tab.key ? 'bg-gray-300 font-bold' : 'font-medium hover:bg-gray-200'"
          @click="openTab(tab.key)"
        >
          <Icon :icon="tab.icon" class="w-5 h-5 shrink-0" aria-hidden="true" />{{ tab.label }}
        </button>
      </nav>

      <AiCredentialsSection v-if="activeTab === 'ai'" :org-id="orgId" :org-name="orgName || org?.name || ''" />

      <section v-else-if="activeTab === 'api'">
        <h2 class="heading">{{ t('settings.api.title') }}</h2>
        <p class="hint max-w-[65ch]">{{ t('settings.api.text') }}</p>
        <div class="mt-5 flex flex-wrap gap-3">
          <RouterLink :to="{ name: 'org-preferences', hash: '#api-keys' }" class="btn-primary">{{ t('settings.api.manage') }}</RouterLink>
          <RouterLink :to="{ name: 'docs.embed' }" class="btn-ghost">{{ t('settings.api.docs') }}</RouterLink>
        </div>
      </section>

      <div v-else-if="loading" class="space-y-5 animate-pulse" aria-hidden="true">
        <div class="h-40 rounded-xl bg-gray-200" /><div class="h-64 rounded-xl bg-gray-200" />
      </div>

      <div v-else-if="loadFailed" role="alert" class="flex flex-wrap items-center gap-4">
        <p class="text-base">{{ t('settings.loadFailed') }}</p>
        <button type="button" class="btn-ghost" @click="load">{{ t('settings.retry') }}</button>
      </div>

      <form v-else-if="activeTab === 'general'" class="stack" @submit.prevent="saveGeneral">
        <p v-if="!can('settings.update')" class="text-base">{{ t('settings.readOnly') }}</p>
        <section class="panel">
          <div>
            <h2 class="heading">{{ t('settings.general.orgDetails') }}</h2>
            <p class="hint">{{ t('settings.general.orgHint') }}</p>
          </div>
          <fieldset :disabled="!can('settings.update')" class="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
            <div class="col-span-full flex flex-wrap items-center gap-x-5 gap-y-3">
              <div class="w-20 h-20 rounded-lg overflow-hidden bg-gray-100 grid place-items-center shrink-0">
                <img v-if="orgLogoUrl" :src="orgLogoUrl" :alt="orgName" class="w-full h-full object-contain" />
                <Icon v-else icon="lucide:building-2" class="w-8 h-8 text-gray-700" aria-hidden="true" />
              </div>
              <div>
                <p class="app-label">{{ t('settings.general.logoTitle') }}</p>
                <div v-if="can('settings.update')" class="flex flex-wrap gap-2">
                  <input ref="logoInput" type="file" accept="image/png,image/jpeg,image/webp" class="hidden" @change="handleLogoChange" />
                  <button type="button" class="btn-ghost" :disabled="isUploadingLogo" @click="logoInput?.click()">{{ isUploadingLogo ? t('settings.general.uploading') : t('settings.general.uploadLogo') }}</button>
                  <button v-if="orgLogoUrl" type="button" class="btn-ghost" :disabled="isDeletingLogo" @click="deleteLogo">{{ isDeletingLogo ? t('settings.general.removing') : t('settings.general.remove') }}</button>
                </div>
                <p v-if="logoFailed" role="alert" class="mt-2 text-sm font-semibold text-[var(--color-late)]">{{ t('settings.logoFailed') }}</p>
                <p v-else class="mt-2 text-sm text-gray-700">{{ t('settings.general.logoHint') }}</p>
              </div>
            </div>
            <div>
              <label for="org-name" class="app-label">{{ t('settings.general.orgName') }}</label>
              <input id="org-name" v-model="orgName" class="app-inp" required maxlength="255" autocomplete="organization" />
            </div>
            <div>
              <label for="org-industry" class="app-label">{{ t('settings.general.industry') }}</label>
              <select id="org-industry" v-model="settings.industry" class="app-select">
                <option :value="null">{{ t('settings.general.selectIndustry') }}</option>
                <option v-for="o in industries" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>
            </div>
            <div>
              <label for="org-size" class="app-label">{{ t('settings.general.companySize') }}</label>
              <select id="org-size" v-model="settings.company_size" class="app-select">
                <option :value="null">{{ t('settings.general.selectSize') }}</option>
                <option v-for="o in sizes" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>
            </div>
            <div class="col-span-full">
              <label for="org-address" class="app-label">{{ t('settings.general.businessAddress') }}</label>
              <textarea id="org-address" v-model="settings.address" class="app-inp" rows="3" maxlength="500" :placeholder="t('settings.general.addressPlaceholder')" />
            </div>
          </fieldset>
        </section>

        <section class="panel">
          <div>
            <h2 class="heading">{{ t('settings.general.defaultInvoiceSettings') }}</h2>
            <p class="hint">{{ t('settings.general.invoiceHint') }}</p>
          </div>
          <fieldset :disabled="!can('settings.update')" class="grid gap-5 sm:grid-cols-3">
            <div>
              <label for="org-currency" class="app-label">{{ t('settings.general.defaultCurrency') }}</label>
              <select id="org-currency" v-model="settings.default_currency" class="app-select">
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="NGN">NGN (₦)</option>
                <option value="CAD">CAD (C$)</option>
                <option value="AUD">AUD (A$)</option>
              </select>
            </div>
            <div>
              <label for="org-terms" class="app-label">{{ t('settings.general.paymentTerms') }}</label>
              <select id="org-terms" v-model="settings.payment_terms" class="app-select">
                <option v-for="o in terms" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>
            </div>
            <div>
              <label for="org-tax" class="app-label">{{ t('settings.general.defaultTaxRate') }}</label>
              <input id="org-tax" v-model.number="settings.default_tax_rate" class="app-inp tabular-nums" type="number" inputmode="decimal" min="0" max="100" step="0.01" />
            </div>
          </fieldset>
        </section>
        <SaveRow v-if="can('settings.update')" :label="t('settings.general.saveChanges')" :saving="isSavingGen" :saved="genSaved" :failed="saveFailed === 'general'" />
      </form>

      <form v-else-if="activeTab === 'notifications'" class="stack" @submit.prevent="saveNotifPrefs">
        <section class="panel">
          <div>
            <h2 class="heading">{{ t('settings.notifications.title') }}</h2>
            <p class="hint">{{ t('settings.notifications.hint') }}</p>
          </div>
          <table class="w-full text-base">
            <thead>
              <tr class="text-sm text-gray-700">
                <th scope="col" class="pb-2 text-left font-medium">{{ t('settings.notifications.event') }}</th>
                <th scope="col" class="pb-2 w-20 sm:w-28 font-medium">{{ t('settings.notifications.email') }}</th>
                <th scope="col" class="pb-2 w-20 sm:w-28 font-medium">{{ t('settings.notifications.inApp') }}</th>
              </tr>
            </thead>
            <tbody v-for="group in notifGroups" :key="group.group">
              <tr><th scope="colgroup" colspan="3" class="pt-5 pb-1 text-left text-lg font-bold">{{ group.group }}</th></tr>
              <tr v-for="item in group.items" :key="item.key">
                <th scope="row" class="py-3 pr-3 text-left font-semibold">{{ item.label }}<span class="block text-sm font-normal text-gray-700">{{ item.desc }}</span></th>
                <td class="text-center">
                  <label class="switch"><span class="app-toggle"><input v-model="notifPrefs[item.key].email" type="checkbox" role="switch" :aria-label="`${item.label}: ${t('settings.notifications.email')}`" /><span class="app-toggle-track" /></span></label>
                </td>
                <td class="text-center">
                  <label v-if="!('emailOnly' in item)" class="switch"><span class="app-toggle"><input v-model="notifPrefs[item.key].in_app" type="checkbox" role="switch" :aria-label="`${item.label}: ${t('settings.notifications.inApp')}`" /><span class="app-toggle-track" /></span></label>
                </td>
              </tr>
            </tbody>
          </table>
        </section>
        <SaveRow :label="t('settings.notifications.save')" :saving="isSavingNotif" :saved="notifSaved" :failed="saveFailed === 'notifications'" />
      </form>

      <form v-else class="stack" @submit.prevent="saveSecurity">
        <p v-if="!can('settings.security')" class="text-base">{{ t('settings.readOnly') }}</p>
        <section class="panel">
          <div>
            <h2 class="heading">{{ t('settings.security.twoFactor') }}</h2>
            <p class="hint">{{ t('settings.security.twoFactorDesc') }}</p>
          </div>
          <fieldset :disabled="!can('settings.security')" class="lg:justify-self-end self-center">
            <label class="switch"><span class="app-toggle"><input v-model="settings.require_mfa" type="checkbox" role="switch" :aria-label="t('settings.security.twoFactor')" /><span class="app-toggle-track" /></span></label>
          </fieldset>
        </section>
        <SaveRow v-if="can('settings.security')" :label="t('settings.security.save')" :saving="isSavingSec" :saved="secSaved" :failed="saveFailed === 'security'" />
      </form>
    </div>
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 20px; min-width: 0; }
.panel { display: grid; gap: 20px 40px; padding: 20px; border-radius: var(--radius-xl); background: var(--color-gray-200); }
.panel > * { min-width: 0; }
.heading { font-size: 22px; line-height: 1.2; font-weight: 800; letter-spacing: -0.02em; }
.hint { margin-top: 6px; font-size: 16px; color: var(--color-gray-700); text-wrap: pretty; }
.switch { display: inline-grid; place-items: center; min-width: 44px; min-height: 44px; cursor: pointer; }
fieldset:disabled { opacity: 0.7; }
@media (min-width: 640px) { .panel { padding: 28px; } }
@media (min-width: 1280px) { .panel { grid-template-columns: 280px minmax(0, 1fr); } }
</style>
