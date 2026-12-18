<script setup lang="ts">
import { ref, computed } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Icon } from '@iconify/vue';
import { useAuthStore } from '@/stores/auth';
import { usePermissions } from '@/composables/usePermissions';
import { OrgService } from '@/services/org.service';
import { useFeedbackStore } from '@/stores/feedback';
import FlowtaliLogo from '@/components/ui/FlowtaliLogo.vue';
import type { IOrganization } from '@/types/auth.types';

defineProps<{
  mobileOpen: boolean;
  collapsed: boolean;
}>();

defineEmits<{
  close: [];
  toggleCollapse: [];
}>();
const route = useRoute();
const { t } = useI18n();
const authStore      = useAuthStore();
const feedbackStore  = useFeedbackStore();
const { can, isBusinessOrg } = usePermissions();

// ── Org switcher ──────────────────────────────────────────────
const organizations = computed(() => authStore.getOrganizations);
const currentOrg = computed(() => authStore.getCurrentOrganization);

const orgDropOpen = ref(false);
const showCreateModal = ref(false);
const newOrgName = ref('');
const newOrgType = ref<'business' | 'personal'>('business');
const isCreating = ref(false);

function orgInitials(name: string): string {
  return name.split(' ').slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('');
}

function orgRole(org: IOrganization): string {
  if (org.is_owner) return 'Owner';
  return org.roles[0]?.name ?? 'Member';
}

function switchOrg(org: IOrganization) {
  authStore.setCurrentOrganization(org);
  window.location.reload();
}

async function createOrg() {
  if (!newOrgName.value.trim() || isCreating.value) return;
  isCreating.value = true;
  try {
    const res = await OrgService.create({
      name: newOrgName.value.trim(),
      type: newOrgType.value,
    });
    authStore.addOrganization(res.data.data);
    newOrgName.value = '';
    newOrgType.value = 'business';
    showCreateModal.value = false;
    orgDropOpen.value = false;
  } finally {
    isCreating.value = false;
  }
}

// v-click-outside directive (local) — uses WeakMap to avoid patching HTMLElement
const clickOutsideHandlers = new WeakMap<HTMLElement, (e: Event) => void>();
const vClickOutside = {
  mounted(el: HTMLElement, binding: { value: () => void }) {
    const handler = (e: Event) => {
      if (!el.contains(e.target as Node)) binding.value();
    };
    clickOutsideHandlers.set(el, handler);
    document.addEventListener('click', handler, true);
  },
  unmounted(el: HTMLElement) {
    const handler = clickOutsideHandlers.get(el);
    if (handler) document.removeEventListener('click', handler, true);
  },
};

interface NavItem {
  name: string;
  icon: string;
  to: string;
  badge?: string;
  dataTour?: string;
}

interface NavSection {
  label?: string;
  items: NavItem[];
}

const navSections = computed<NavSection[]>(() => {
  const sections: NavSection[] = []

  const main: NavItem[] = [
    { name: t('app.nav.dashboard'), icon: 'lucide:house', to: '/app/dashboard', dataTour: 'nav-dashboard' },
  ]
  if (can('invoices.read'))    main.push({ name: t('app.nav.invoices'),    icon: 'lucide:file-text',    to: '/app/invoices', dataTour: 'nav-invoices' })
  if (can('receipts.read'))    main.push({ name: t('app.nav.receipts'),    icon: 'lucide:receipt-text', to: '/app/receipts' })
  if (can('letterheads.read')) main.push({ name: t('app.nav.letterheads'), icon: 'lucide:mail',         to: '/app/letterheads' })
  if (isBusinessOrg.value && can('projects.read')) main.push({ name: t('app.nav.projects'), icon: 'lucide:folder', to: '/app/projects', dataTour: 'nav-projects' })
  if (can('clients.read'))     main.push({ name: t('app.nav.clients'),     icon: 'lucide:users',        to: '/app/clients', dataTour: 'nav-clients' })
  if (can('analytics.read'))   main.push({ name: t('app.nav.analytics'),   icon: 'lucide:chart-line',   to: '/app/analytics', dataTour: 'nav-analytics' })
  main.push({ name: t('app.nav.ai'), icon: 'lucide:messages-square', to: '/app/ai', dataTour: 'nav-ai' })
  sections.push({ items: main })

  const org: NavItem[] = []
  if (isBusinessOrg.value && can('members.read')) org.push({ name: t('app.nav.members'), icon: 'lucide:user-plus', to: '/app/members', dataTour: 'nav-members' })
  if (isBusinessOrg.value && can('roles.read'))   org.push({ name: t('app.nav.roles'),   icon: 'lucide:key-round', to: '/app/roles', dataTour: 'nav-roles' })
  org.push({ name: t('app.nav.orgPreferences'), icon: 'lucide:building-2',  to: '/app/org-preferences', dataTour: 'nav-org-preferences' })
  org.push({ name: t('app.nav.auditLogs'),      icon: 'lucide:scroll-text', to: '/app/audit-logs' })
  org.push({ name: t('app.nav.billing'),        icon: 'lucide:credit-card', to: '/app/billing' })
  if (can('settings.read')) org.push({ name: t('app.nav.settings'), icon: 'lucide:settings', to: '/app/settings' })
  sections.push({ label: isBusinessOrg.value ? t('app.sections.organization') : t('app.sections.workspace'), items: org })

  return sections
})

function isActive(to: string) {
  return route.path.startsWith(to);
}
</script>

<template>
  <!-- Sidebar: fixed overlay on mobile, static in flex on desktop -->
  <aside
    :class="[
      'flex flex-col bg-bg-200 shrink-0 transition-[width] duration-200 relative md:m-3 md:mr-0 md:rounded-xl',
      'fixed md:relative inset-y-0 left-0 z-30',
      mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0 hidden md:flex',
      collapsed ? 'w-[68px]' : 'w-[248px]',
    ]"
  >
    <!-- Mobile close button (floating, top-right) -->
    <button
      class="md:hidden absolute top-3 right-3 z-50 flex items-center justify-center w-11 h-11 rounded-full text-gray-700 hover:text-gray-1000 hover:bg-gray-400 transition-colors"
      @click="$emit('close')"
      :aria-label="t('app.sidebar.close')"
    >
      <Icon icon="lucide:x" class="w-4 h-4" />
    </button>

    <RouterLink to="/app/dashboard" :class="['shrink-0 flex items-center min-h-11 mt-3 mb-1', collapsed ? 'justify-center' : 'px-6']" aria-label="Flowtali">
      <FlowtaliLogo :variant="collapsed ? 'icon' : 'full'" :size="26" />
    </RouterLink>

    <!-- Workspace switcher -->
    <div
      data-org-switcher
      :class="['mx-3 mb-1 shrink-0 relative mt-1', collapsed ? 'px-0' : '']"
      v-click-outside="() => (orgDropOpen = false)"
    >
      <!-- Trigger button -->
      <button
        :class="[
          'w-full flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors group border',
          orgDropOpen
            ? 'bg-gray-400 border-transparent'
            : 'hover:bg-gray-400 border-transparent',
          collapsed ? 'justify-center' : '',
        ]"
        :title="collapsed ? (currentOrg?.name ?? '') : undefined"
        @click="orgDropOpen = !orgDropOpen"
      >
        <div
          v-if="currentOrg"
          class="w-8 h-8 rounded-sm overflow-hidden shrink-0 flex items-center justify-center text-xs font-bold bg-green-700 text-bg-100"
        >
          <img v-if="currentOrg.logo" :src="currentOrg.logo" :alt="currentOrg.name" class="w-full h-full object-cover" />
          <span v-else>{{ orgInitials(currentOrg.name) }}</span>
        </div>
        <div
          :class="['flex-1 min-w-0 text-left overflow-hidden transition-all duration-300', collapsed ? 'w-0 opacity-0' : 'w-auto opacity-100']"
        >
          <div class="text-sm font-medium text-gray-1000 truncate leading-tight">{{ currentOrg?.name ?? t('app.sidebar.selectOrg') }}</div>
          <div class="flex items-center gap-1.5 mt-0.5">
            <span class="text-xs text-gray-700 capitalize">{{ currentOrg?.type ?? '' }}</span>
          </div>
        </div>
        <Icon
          v-if="!collapsed"
          icon="lucide:chevrons-up-down"
          :class="['w-3.5 h-3.5 shrink-0 transition-colors', orgDropOpen ? 'text-green-700' : 'text-gray-700 group-hover:text-gray-900']"
        />
      </button>

      <!-- Dropdown -->
      <Transition name="drop">
        <div
          v-if="orgDropOpen && !collapsed"
          class="absolute top-full left-0 right-0 mt-1.5 bg-gray-100 border border-gray-400 rounded-md shadow-popover z-50 overflow-hidden"
        >
          <!-- Header label -->
          <div class="px-3 pt-3 pb-1.5">
            <span class="text-xs font-semibold text-gray-700">{{ t('app.sidebar.yourOrgs') }}</span>
          </div>

          <!-- Org list -->
          <div class="px-1.5 pb-1.5 space-y-0.5">
            <button
              v-for="org in organizations"
              :key="org.id"
              class="w-full flex items-center gap-2.5 px-2.5 py-2 min-h-11 rounded-sm transition-colors group/item"
              :class="currentOrg?.id === org.id ? 'bg-gray-200' : 'hover:bg-gray-400'"
              @click="switchOrg(org)"
            >
              <div
                class="w-8 h-8 rounded-sm overflow-hidden shrink-0 flex items-center justify-center text-xs font-bold bg-green-700 text-bg-100"
              >
                <img v-if="org.logo" :src="org.logo" :alt="org.name" class="w-full h-full object-cover" />
                <span v-else>{{ orgInitials(org.name) }}</span>
              </div>
              <div class="flex-1 min-w-0 text-left">
                <div class="text-xs font-medium text-gray-1000 truncate leading-tight">{{ org.name }}</div>
                <div class="text-xs text-gray-700">{{ orgRole(org) }}</div>
              </div>
              <Icon
                v-if="currentOrg?.id === org.id"
                icon="lucide:check"
                class="w-3.5 h-3.5 text-green-700 shrink-0"
              />
            </button>
          </div>

          <!-- Divider + Create button -->
          <div class="mx-3 h-px bg-gray-400 my-1"></div>
          <div class="px-1.5 pb-2">
            <button
              class="w-full flex items-center gap-2.5 px-2.5 py-2 min-h-11 rounded-full text-green-700 hover:bg-gray-200 transition-colors"
              @click="orgDropOpen = false; showCreateModal = true"
            >
              <div class="w-7 h-7 rounded-md border border-dashed border-green-700/40 flex items-center justify-center shrink-0">
                <Icon icon="lucide:plus" class="w-3.5 h-3.5" />
              </div>
              <span class="text-xs font-medium">{{ t('app.sidebar.createOrg') }}</span>
            </button>
          </div>
        </div>
      </Transition>
    </div>

    <!-- Create Org Modal -->
    <Teleport to="body">
      <Transition name="modal">
        <div
          v-if="showCreateModal"
          class="fixed inset-0 bg-black/70 z-200 flex items-center justify-center p-4"
          @click.self="showCreateModal = false"
        >
          <div class="bg-gray-100 rounded-lg p-6 w-full max-w-sm shadow-popover">
            <h2 class="font-sans text-xl font-semibold text-gray-1000 mb-1">{{ t('app.createOrg.title') }}</h2>
            <p class="text-xs text-gray-700 mb-5">{{ t('app.createOrg.subtitle') }}</p>

            <div class="space-y-4 mb-5">
              <div>
                <label class="app-label">{{ t('app.createOrg.nameLabel') }}</label>
                <input
                  v-model="newOrgName"
                  class="app-inp"
                  placeholder="Acme Studio Inc."
                  @keydown.enter="createOrg"
                />
              </div>

              <div>
                <label class="app-label">{{ t('app.createOrg.typeLabel') }}</label>
                <div class="grid grid-cols-2 gap-2 mt-1.5">
                  <button
                    :class="[
                      'p-3 rounded-lg border text-left transition-colors',
                      newOrgType === 'business' ? 'border-green-700/40 bg-green-700/6' : 'border-gray-500 hover:border-gray-500',
                    ]"
                    @click="newOrgType = 'business'"
                  >
                    <div class="text-xs font-semibold" :class="newOrgType === 'business' ? 'text-green-700' : 'text-gray-900'">{{ t('app.createOrg.business') }}</div>
                    <div class="text-xs text-gray-700 mt-0.5">{{ t('app.createOrg.businessDesc') }}</div>
                  </button>
                  <button
                    :class="[
                      'p-3 rounded-lg border text-left transition-colors',
                      newOrgType === 'personal' ? 'border-green-700/40 bg-green-700/6' : 'border-gray-500 hover:border-gray-500',
                    ]"
                    @click="newOrgType = 'personal'"
                  >
                    <div class="text-xs font-semibold" :class="newOrgType === 'personal' ? 'text-green-700' : 'text-gray-900'">{{ t('app.createOrg.personal') }}</div>
                    <div class="text-xs text-gray-700 mt-0.5">{{ t('app.createOrg.personalDesc') }}</div>
                  </button>
                </div>
              </div>
            </div>

            <div class="flex gap-2">
              <button
                class="flex-1 py-2 rounded-lg bg-gray-400 hover:bg-gray-500 text-gray-900 hover:text-gray-1000 text-sm transition-colors"
                @click="showCreateModal = false"
              >
                {{ t('app.createOrg.cancel') }}
              </button>
              <button
                class="flex-1 py-2 rounded-lg bg-green-700 hover:bg-green-800 text-bg-100 font-semibold text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                :disabled="!newOrgName.trim() || isCreating"
                @click="createOrg"
              >
                <svg v-if="isCreating" class="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />
                </svg>
                <span>{{ isCreating ? t('app.createOrg.creating') : t('app.createOrg.create') }}</span>
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- The open section is cut from the same paper as the page. -->
    <nav :aria-label="t('app.sidebar.menu')" class="flex-1 overflow-y-auto overflow-x-hidden px-3 py-2">
      <div v-for="(section, i) in navSections" :key="i" :class="i ? 'mt-5' : ''">
        <h2 v-if="section.label && !collapsed" class="px-3 mb-1 text-sm font-medium text-gray-700">{{ section.label }}</h2>
        <RouterLink
          v-for="item in section.items" :key="item.to" :to="item.to" :data-tour="item.dataTour"
          :aria-current="isActive(item.to) ? 'page' : undefined" :aria-label="collapsed ? item.name : undefined" :title="collapsed ? item.name : undefined"
          :class="['tab', isActive(item.to) ? 'font-extrabold bg-gray-100' : 'font-medium hover:bg-gray-400', collapsed ? 'justify-center' : 'px-4']"
          @click="$emit('close')"
        >
          <Icon :icon="item.icon" class="w-5 h-5 shrink-0" aria-hidden="true" />
          <span v-if="!collapsed" class="flex-1 truncate">{{ item.name }}</span>
        </RouterLink>
      </div>
    </nav>

    <div class="px-3 py-3 shrink-0">
      <button type="button" :class="['tab w-full font-medium hover:bg-gray-400', collapsed ? 'justify-center' : 'px-4']" :aria-label="collapsed ? t('app.sidebar.shareFeedback') : undefined" :title="collapsed ? t('app.sidebar.shareFeedback') : undefined" @click="feedbackStore.open()">
        <Icon icon="lucide:message-square-plus" class="w-5 h-5 shrink-0" aria-hidden="true" /><span v-if="!collapsed">{{ t('app.sidebar.feedback') }}</span>
      </button>
      <button type="button" :class="['tab w-full max-md:hidden! font-medium hover:bg-gray-400', collapsed ? 'justify-center' : 'px-4']" :aria-label="collapsed ? t('app.sidebar.expand') : undefined" :title="collapsed ? t('app.sidebar.expand') : undefined" @click="$emit('toggleCollapse')">
        <Icon :icon="collapsed ? 'lucide:panel-left-open' : 'lucide:panel-left-close'" class="w-5 h-5 shrink-0" aria-hidden="true" /><span v-if="!collapsed">{{ t('app.sidebar.collapse') }}</span>
      </button>
    </div>
  </aside>
</template>

<style scoped>
.tab { display: flex; align-items: center; gap: 12px; min-height: 44px; border-radius: var(--radius-full); font-size: 16px; color: var(--color-gray-1000); text-align: left; transition: background-color 0.15s; }

/* Org dropdown (opens downward) */
.drop-enter-active { transition: opacity 0.15s ease, transform 0.15s ease; }
.drop-leave-active { transition: opacity 0.1s ease, transform 0.1s ease; }
.drop-enter-from, .drop-leave-to { opacity: 0; transform: translateY(-6px); }

/* Create org modal */
.modal-enter-active { transition: opacity 0.2s ease; }
.modal-leave-active { transition: opacity 0.15s ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
</style>
