<script setup lang="ts">
import type { ClusterSummary } from '#shared/types/api';

const props = defineProps<{ summary: ClusterSummary; total: number }>();

const invalidLabel = computed(() => {
  const count = props.summary.invalidCount;
  if (count === 0) return 'Todas as cadeias íntegras';
  return `Cadeia inválida em ${count} ${count === 1 ? 'nó' : 'nós'}`;
});
</script>

<template>
  <div class="flex flex-wrap gap-2" data-testid="cluster-summary">
    <UBadge color="neutral" variant="subtle" icon="i-lucide-server">
      Nós disponíveis: {{ summary.onlineCount }} de {{ total }}
    </UBadge>
    <UBadge :color="summary.readsAvailable ? 'success' : 'error'" variant="subtle" icon="i-lucide-book-open">
      {{ summary.readsAvailable ? 'Leituras disponíveis' : 'Leituras indisponíveis' }}
    </UBadge>
    <UBadge :color="summary.writesAvailable ? 'success' : 'error'" variant="subtle" icon="i-lucide-pencil">
      {{ summary.writesAvailable ? 'Escritas disponíveis' : 'Escritas bloqueadas' }}
    </UBadge>
    <UBadge :color="summary.invalidCount === 0 ? 'success' : 'error'" variant="subtle" icon="i-lucide-shield-check">
      {{ invalidLabel }}
    </UBadge>
  </div>
</template>
