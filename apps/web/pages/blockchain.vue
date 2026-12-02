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
const [{ data: cluster, refresh: refreshCluster }, { data, error, status }] = await Promise.all([
  useApiFetch<BffSuccess<ClusterStatus>>('/api/cluster/status', { updateBadge: false }),
  useApiFetch<BffSuccess<Block[]>>('/api/blocks', { query }),
]);

// Switching node also re-reads the cluster status, so the seals reflect the node's current integrity.
watch(selectedNode, () => refreshCluster());

const nodeOptions = computed(() => [
  { label: 'Automático (primeiro nó disponível)', value: AUTO },
  ...(cluster.value?.data.nodes ?? []).map((node) => ({ label: `${node.nodeId} · ${roleLabel(nodeRole(node))}`, value: node.nodeId })),
]);
const blocks = computed(() => data.value?.data ?? []);
const errorMessage = computed(() => (error.value ? toApiError(error.value).message : null));

/** The node whose copy is on screen and what it says about its own chain (from `/status`). */
const shownNode = computed(() => cluster.value?.data.nodes.find((node) => node.nodeId === data.value?.meta.nodeId) ?? null);
const integrity = computed(() => (shownNode.value?.online ? shownNode.value.integrity ?? null : null));
const tampered = computed(() => (integrity.value && !integrity.value.valid ? integrity.value : null));
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="max-w-2xl space-y-1">
        <h1 class="font-serif text-3xl font-semibold text-highlighted">Blockchain</h1>
        <p class="text-muted">
          Cada bloco é um selo numerado, do mais recente (no topo) até o gênese. O previousHash de cada selo repete o
          hash do selo de baixo: alterar um bloco quebra o elo. Escolha um nó para ver a cópia dele, inclusive se
          estiver adulterada.
        </p>
      </div>
      <UFormField label="Nó" size="lg">
        <USelect v-model="selectedNode" :items="nodeOptions" size="lg" class="w-80" />
      </UFormField>
    </div>

    <UAlert v-if="errorMessage" color="error" variant="subtle" icon="i-lucide-circle-alert" :title="errorMessage" />

    <div v-if="data" class="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-default bg-muted px-4 py-3">
      <p class="text-highlighted">
        {{ blocks.length }} blocos lidos do nó <strong class="font-mono font-medium">{{ data.meta.nodeId ?? '—' }}</strong><template v-if="data.meta.fallback"> (fallback)</template>.
      </p>
      <UBadge
        v-if="integrity"
        :color="tampered ? 'error' : 'success'"
        variant="subtle"
        size="lg"
        :icon="stateIcon(tampered ? 'tampered' : 'valid')"
        data-testid="chain-integrity"
      >
        <template v-if="!tampered">Cadeia íntegra</template>
        <template v-else-if="tampered.invalidIndex === null">Cadeia ilegível</template>
        <template v-else>Cadeia adulterada — bloco nº {{ tampered.invalidIndex }}</template>
      </UBadge>
      <span v-if="tampered" class="text-sm text-error">{{ integrityReasonLabel(tampered.reason) }} ({{ tampered.reason }})</span>
    </div>

    <UProgress v-if="status === 'pending'" />
    <BlockLedger :blocks="blocks" :integrity="integrity" />
  </div>
</template>
