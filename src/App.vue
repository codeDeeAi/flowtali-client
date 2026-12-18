<script setup lang="ts">
import type { Component } from 'vue';
import { useRoute } from 'vue-router'
import { shallowRef, watch } from 'vue';
import AppLayout from '@/layout/AppLayout.vue';
import { layouts, type TLayout } from './types/layout';
import DefaultLayout from '@/layout/DefaultLayout.vue';
import PublicLayout from '@/layout/PublicLayout.vue';
import EmbedLayout from '@/layout/EmbedLayout.vue';
import { useGlobalLoaderStore } from '@/stores/global-loaders';
import { useThemeStore } from '@/stores/theme';
import BasicPageLoader from '@/components/loaders/BasicPageLoader.vue';
import OfflineBanner from '@/components/layout/OfflineBanner.vue';
import AppUpdateBanner from '@/components/layout/AppUpdateBanner.vue';
import ToastStack from '@/components/ui/ToastStack.vue';
import PwaInstallBanner from '@/components/layout/PwaInstallBanner.vue';

const route = useRoute();
const loaders = useGlobalLoaderStore();
const theme = useThemeStore();

const currentLayout = shallowRef<Component>(DefaultLayout);

watch(
  () => route.meta.layout,
  (layoutMeta) => {
    const layoutKey = (layoutMeta || layouts.Default) as TLayout;
    // Embeds start dark (useEmbedTheme switches to light for a light host
    // background); every other page outside the app is always light.
    theme.forced = layoutKey === layouts.App ? null : layoutKey === layouts.Embed ? 'dark' : 'light';
    switch (layoutKey) {
      case layouts.App:
        currentLayout.value = AppLayout;
        break;
      case layouts.Public:
        currentLayout.value = PublicLayout;
        break;
      case layouts.Embed:
        currentLayout.value = EmbedLayout;
        break;
      default:
        currentLayout.value = DefaultLayout;
    }
  },
  { immediate: true }
);
</script>

<template>
  <!-- Global overlays — rendered above all layouts -->
  <OfflineBanner />
  <AppUpdateBanner />
  <PwaInstallBanner />
  <ToastStack />

  <BasicPageLoader v-if="loaders.isAnyLoaderActive" />

  <component :is="currentLayout" />
</template>

<style scoped></style>
