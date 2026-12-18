import { beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import App from '../App.vue'
import { i18n } from '@/i18n'
import AppLayout from '@/layout/AppLayout.vue'
import DefaultLayout from '@/layout/DefaultLayout.vue'
import PublicLayout from '@/layout/PublicLayout.vue'
import { useThemeStore } from '@/stores/theme'
import { layouts } from '@/types/layout'

const page = { template: '<div />' }

const mountAt = async (path: string) => {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: page },
      { path: '/app', component: page, meta: { layout: layouts.App } },
      { path: '/share', component: page, meta: { layout: layouts.Public } },
    ],
  })
  await router.push(path)
  const wrapper = shallowMount(App, { global: { plugins: [pinia, router, i18n] } })
  await flushPromises()
  return { wrapper, theme: useThemeStore() }
}

describe('App', () => {
  beforeEach(() => localStorage.clear())

  it.each([
    ['/', DefaultLayout],
    ['/app', AppLayout],
    ['/share', PublicLayout],
  ])('uses the layout the route %s asks for', async (path, layout) => {
    const { wrapper } = await mountAt(path)
    expect(wrapper.findComponent(layout).exists()).toBe(true)
  })

  it('lets people choose dark in the app, and keeps public pages light', async () => {
    expect((await mountAt('/app')).theme.forced).toBeNull()
    expect((await mountAt('/share')).theme.forced).toBe('light')
  })
})
