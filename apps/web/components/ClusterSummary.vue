<script setup lang="ts">
import type { ClusterSummary } from '#shared/types/api';

const props = defineProps<{ summary: ClusterSummary; total: number }>();

const items = computed(() => {
  const { summary, total } = props;
  const invalid = summary.invalidCount;
  return [
    {
      key: 'nodes',
      icon: 'i-lucide-server',
      color: summary.onlineCount === total ? 'success' : summary.onlineCount === 0 ? 'error' : 'warning',
      label: `Nós disponíveis: ${summary.onlineCount} de ${total}`,
    },
    {
      key: 'reads',
      icon: 'i-lucide-book-open',
      color: summary.readsAvailable ? 'success' : 'error',
      label: summary.readsAvailable ? 'Leituras disponíveis' : 'Leituras indisponíveis',
    },
    {
      key: 'writes',
      icon: summary.writesAvailable ? 'i-lucide-pencil' : 'i-lucide-pencil-off',
      color: summary.writesAvailable ? 'success' : 'warning',
      label: summary.writesAvailable ? 'Escritas disponíveis' : 'Escritas bloqueadas',
    },
    {
      key: 'integrity',
      icon: invalid === 0 ? 'i-lucide-shield-check' : 'i-lucide-shield-alert',
      color: invalid === 0 ? 'success' : 'error',
      label: invalid === 0 ? 'Todas as cadeias íntegras' : `Cadeia inválida em ${invalid} ${invalid === 1 ? 'nó' : 'nós'}`,
    },
  ] as const;
});
</script>

<template>
  <ul class="grid gap-2 sm:grid-cols-2 lg:grid-cols-4" data-testid="cluster-summary">
    <li
      v-for="item in items"
      :key="item.key"
      class="flex items-center gap-2 rounded-lg border px-3 py-2.5 font-medium"
      :class="{
        'border-success/40 bg-success/5 text-success': item.color === 'success',
        'border-warning/50 bg-warning/8 text-warning': item.color === 'warning',
        'border-error/60 bg-error/8 text-error': item.color === 'error',
      }"
      :data-state="item.color"
    >
      <UIcon :name="item.icon" class="size-5 shrink-0" />
      <span>{{ item.label }}</span>
    </li>
  </ul>
</template>
