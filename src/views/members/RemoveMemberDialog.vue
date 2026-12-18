<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { useNotification } from '@/composables/notification'
import { MemberService } from '@/services/member.service'
import type { IMember } from '@/types/member.types'
import AppDialog from '@/components/ui/AppDialog.vue'

const props = defineProps<{ member: IMember | null }>()
const emit = defineEmits<{ removed: [] }>()
const open = defineModel<boolean>({ required: true })
const { t } = useI18n()
const { notify } = useNotification()
const authStore = useAuthStore()
const name = computed(() => props.member?.user?.full_name ?? t('members.toasts.memberFallback'))
const removing = ref(false)

async function remove() {
  if (!props.member || removing.value) return
  removing.value = true
  try {
    await MemberService.remove(authStore.currentOrganization?.id ?? '', props.member.id)
    notify(t('members.toasts.memberRemoved', { name: name.value }), 'success')
    open.value = false
    emit('removed')
  } catch (e) {
    const err = e as { response?: { data?: { message?: string } } }
    notify(err.response?.data?.message ?? t('members.toasts.removeFailed'), 'error')
  } finally {
    removing.value = false
  }
}
</script>

<template>
  <AppDialog v-model="open" :title="t('members.removeModal.title', { name })" :text="t('members.removeModal.text')" @submit="remove">
    <template #actions>
      <button type="button" class="btn-ghost" @click="open = false">{{ t('members.cancel') }}</button>
      <button type="submit" class="btn-error" :disabled="removing">{{ removing ? t('members.removeModal.removing') : t('members.removeModal.remove') }}</button>
    </template>
  </AppDialog>
</template>
