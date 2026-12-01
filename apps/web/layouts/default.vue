<script setup lang="ts">
const links = [
  { label: 'Imóveis', to: '/', icon: 'i-lucide-house' },
  { label: 'Blockchain', to: '/blockchain', icon: 'i-lucide-link' },
  { label: 'Cluster', to: '/cluster', icon: 'i-lucide-network' },
];
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <header class="border-b border-default bg-default">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3">
        <NuxtLink to="/" class="flex items-center gap-3 rounded-md" aria-label="Cartório Digital Distribuído, início">
          <span class="grid size-10 place-items-center rounded-full border-2 border-primary text-primary" aria-hidden="true">
            <UIcon name="i-lucide-stamp" class="size-5" />
          </span>
          <span class="font-serif text-xl font-semibold leading-tight text-highlighted">Cartório Digital Distribuído</span>
        </NuxtLink>
        <div class="flex items-center gap-2">
          <nav class="flex gap-1" aria-label="Seções">
            <UButton
              v-for="link in links"
              :key="link.to"
              :to="link.to"
              :icon="link.icon"
              :label="link.label"
              size="lg"
              variant="ghost"
              color="neutral"
              active-color="primary"
              active-variant="soft"
            />
          </nav>
          <span class="mx-1 h-6 w-px bg-(--ui-border-accented)" aria-hidden="true" />
          <ThemeToggle />
        </div>
      </div>
    </header>
    <main class="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-8">
      <slot />
    </main>
    <footer class="border-t border-default pb-24 pt-5">
      <!-- Left-aligned on purpose: the bottom-right corner belongs to the TelemetryPill. -->
      <div class="mx-auto flex max-w-6xl flex-col gap-1 px-4 text-sm text-muted">
        <span class="font-medium text-toned">Cluster de Alta Disponibilidade com Armazenamento em Blockchain</span>
        <span>Sistemas Distribuídos · HAProxy, 2 instâncias web e 3 nós</span>
      </div>
    </footer>
    <!-- After <main> on purpose: see TelemetryPill. -->
    <TelemetryPill />
  </div>
</template>
