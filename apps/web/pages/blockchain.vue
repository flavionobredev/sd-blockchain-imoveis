<script setup lang="ts">
import type { Block, BffSuccess, ClusterStatus } from '#shared/types/api';

useHead({ title: 'Blockchain' });

const AUTO = 'auto';
const selectedNode = ref<string>(AUTO);
const query = computed(() => {
  const params: Record<string, string> = {};
  if (selectedNode.value !== AUTO) params.node = selectedNode.value;
  return params;
});

// Node ids come from the BFF registry (coordinator, replica-1, …), not hardcoded.
// Both requests start before awaiting, so the SSR badge can wait for the blocks one.
const [{ data: cluster }, { data, error, status }] = await Promise.all([
  useApiFetch<BffSuccess<ClusterStatus>>('/api/cluster/status', { updateBadge: false }),
  useApiFetch<BffSuccess<Block[]>>('/api/blocks', { query }),
]);

const nodeOptions = computed(() => [
  { label: 'Automático (primeiro nó disponível)', value: AUTO },
  ...(cluster.value?.data.nodes ?? []).map((node) => ({ label: node.nodeId, value: node.nodeId })),
]);
const blocks = computed(() => data.value?.data ?? []);
const errorMessage = computed(() => (error.value ? toApiError(error.value).message : null));
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold">Blockchain</h1>
        <p class="text-muted text-sm">
          Blocos crus do nó escolhido. Escolha um nó para ver a cópia dele, inclusive se estiver adulterada.
        </p>
      </div>
      <UFormField label="Nó">
        <USelect v-model="selectedNode" :items="nodeOptions" class="w-72" />
      </UFormField>
    </div>
    <UAlert v-if="errorMessage" color="error" variant="subtle" icon="i-lucide-circle-alert" :title="errorMessage" />
    <p v-if="data" class="text-sm text-muted">
      {{ blocks.length }} blocos lidos do nó {{ data.meta.nodeId ?? '—' }}<template v-if="data.meta.fallback"> (fallback)</template>.
    </p>
    <UProgress v-if="status === 'pending'" />
    <BlockList :blocks="blocks" />
  </div>
</template>
