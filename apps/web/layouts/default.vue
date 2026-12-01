<script setup lang="ts">
const links = [
  { label: 'Imóveis', to: '/', icon: 'i-lucide-house' },
  { label: 'Blockchain', to: '/blockchain', icon: 'i-lucide-blocks' },
  { label: 'Cluster', to: '/cluster', icon: 'i-lucide-network' },
];
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <header class="border-b border-default">
      <div class="mx-auto max-w-6xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-4">
          <NuxtLink to="/" class="font-semibold">Blockchain Imóveis</NuxtLink>
          <nav class="flex gap-1">
            <UButton
              v-for="link in links"
              :key="link.to"
              :to="link.to"
              :icon="link.icon"
              :label="link.label"
              variant="ghost"
              color="neutral"
              active-color="primary"
              active-variant="soft"
            />
          </nav>
        </div>
      </div>
    </header>
    <main class="mx-auto w-full max-w-6xl px-4 pt-6 pb-24 flex-1">
      <slot />
    </main>
    <!-- After <main> on purpose: see ServedByIndicator. -->
    <ServedByIndicator />
  </div>
</template>
