<script setup lang="ts">
import type { BffSuccess, ClusterStatus } from '#shared/types/api';

useHead({ title: 'Cluster' });

const REFRESH_INTERVAL_MS = 5000;

const { data, error, refresh, status } = await useApiFetch<BffSuccess<ClusterStatus>>('/api/cluster/status');
const cluster = computed(() => data.value?.data ?? null);
const errorMessage = computed(() => (error.value ? toApiError(error.value).message : null));
const servedBy = useServedBy();
const probeSequence = ref<string[]>([]);

const autoRefresh = ref(true);
let timer: ReturnType<typeof setInterval> | undefined;

function stopTimer() {
  if (timer) clearInterval(timer);
  timer = undefined;
}

function startTimer() {
  stopTimer();
  timer = setInterval(() => refresh(), REFRESH_INTERVAL_MS);
}

watch(autoRefresh, (enabled) => (enabled ? startTimer() : stopTimer()));
onMounted(() => autoRefresh.value && startTimer());
onBeforeUnmount(stopTimer);

/** "Verificar integridade": asks the 3 nodes again right now. */
async function checkIntegrity() {
  await refresh();
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="space-y-1">
        <h1 class="font-serif text-3xl font-semibold text-highlighted">Cluster</h1>
        <p v-if="cluster" class="text-muted tabular">Última verificação: {{ formatDateTime(cluster.checkedAt) }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-4">
        <USwitch v-model="autoRefresh" size="lg" label="Atualizar automaticamente (5 s)" />
        <UButton
          icon="i-lucide-shield-check"
          size="lg"
          label="Verificar integridade"
          :loading="status === 'pending'"
          @click="checkIntegrity"
        />
      </div>
    </div>
    <UAlert v-if="errorMessage" color="error" variant="subtle" icon="i-lucide-circle-alert" :title="errorMessage" />
    <template v-if="cluster">
      <ClusterSummary :summary="cluster.summary" :total="cluster.nodes.length" />
      <div class="grid gap-4 md:grid-cols-3">
        <NodeCard v-for="node in cluster.nodes" :key="node.nodeId" :node="node" />
      </div>
      <ClusterTopology :nodes="cluster.nodes" :served-by="servedBy.servedBy" :probe-sequence="probeSequence" />
    </template>
    <LoadBalancerProbe @probed="probeSequence = $event" />
  </div>
</template>
