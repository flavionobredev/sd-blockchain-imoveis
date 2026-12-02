<script setup lang="ts">
// RF07: always on screen, says which web instance answered and which node provided the data.
// Rendered after <main> in the layout: during SSR it waits for the page fetches, so the first
// HTML already names the node that actually answered.
await waitForServedByFetches();
const servedBy = useServedBy();

const tone = computed(() => instanceTone(servedBy.value.servedBy));
const state = computed(() => (servedBy.value.fallback ? 'degraded' : 'valid'));
</script>

<template>
  <div
    class="fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-default bg-default/95 py-2 pl-3 pr-4 text-sm shadow-[0_6px_20px_-8px_rgb(0_0_0/0.35)]"
    :class="servedBy.fallback ? 'border-warning/60' : ''"
    data-testid="telemetry-pill"
    :data-state="state"
    role="status"
    aria-live="polite"
  >
    <span class="flex items-center gap-2">
      <span
        class="size-2.5 shrink-0 rounded-full"
        :class="{ 'bg-(--instance-a)': tone === 'a', 'bg-(--instance-b)': tone === 'b', 'bg-(--instance-other)': tone === 'other' }"
        aria-hidden="true"
      />
      <span class="font-medium text-highlighted">Requisição atendida pelo servidor {{ servedBy.servedBy }}</span>
    </span>
    <span v-if="servedBy.nodeId" class="flex items-center gap-1.5" :class="servedBy.fallback ? 'text-warning' : 'text-muted'">
      <UIcon :name="servedBy.fallback ? 'i-lucide-triangle-alert' : 'i-lucide-database'" class="size-4 shrink-0" />
      <span>Dados do nó: {{ servedBy.nodeId }}<template v-if="servedBy.fallback"> (fallback)</template></span>
    </span>
  </div>
</template>
