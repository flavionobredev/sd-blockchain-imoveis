<script setup lang="ts">
// Q1: light by default (projector), dark on demand. The choice is remembered by @nuxtjs/color-mode.
const colorMode = useColorMode();
const isDark = computed(() => colorMode.value === 'dark');

function toggle() {
  colorMode.preference = isDark.value ? 'light' : 'dark';
}
</script>

<template>
  <ClientOnly>
    <UButton
      :icon="isDark ? 'i-lucide-sun' : 'i-lucide-moon'"
      color="neutral"
      variant="ghost"
      :aria-label="isDark ? 'Ativar tema claro' : 'Ativar tema escuro'"
      :title="isDark ? 'Tema claro' : 'Tema escuro'"
      data-testid="theme-toggle"
      @click="toggle"
    />
    <template #fallback>
      <span class="inline-block size-8" aria-hidden="true" />
    </template>
  </ClientOnly>
</template>
