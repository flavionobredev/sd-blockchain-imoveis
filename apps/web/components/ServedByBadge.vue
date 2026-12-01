<script setup lang="ts">
// RF07: always shows which web instance answered and, when present, which node provided the data.
const props = defineProps<{
  servedBy: string;
  nodeId?: string | null;
  fallback?: boolean;
}>();
</script>

<template>
  <div class="flex flex-wrap items-center gap-2" data-testid="served-by-badge">
    <UBadge color="primary" variant="subtle" icon="i-lucide-server">
      Requisição atendida pelo servidor {{ props.servedBy }}
    </UBadge>
    <UBadge v-if="props.nodeId" color="neutral" variant="subtle" icon="i-lucide-database">
      Dados do nó: {{ props.nodeId }}<template v-if="props.fallback"> (fallback)</template>
    </UBadge>
  </div>
</template>
