<script setup lang="ts">
// T03: fires sequential requests through HAProxy and counts which web instance answered each one.
const REQUESTS = 10;

const running = ref(false);
const counts = ref<Record<string, number>>({});
const sequence = ref<string[]>([]);
const errorMessage = ref<string | null>(null);

async function probe() {
  running.value = true;
  errorMessage.value = null;
  counts.value = {};
  sequence.value = [];
  try {
    for (let i = 0; i < REQUESTS; i++) {
      const { serverName } = await $fetch<{ serverName: string }>('/api/instance', { query: { probe: `${Date.now()}-${i}` } });
      counts.value = { ...counts.value, [serverName]: (counts.value[serverName] ?? 0) + 1 };
      sequence.value = [...sequence.value, serverName];
    }
  } catch (error) {
    errorMessage.value = toApiError(error).message;
  } finally {
    running.value = false;
  }
}
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-medium">Balanceamento de carga (HAProxy)</h2>
        <UButton icon="i-lucide-send" :label="`Disparar ${REQUESTS} requisições`" :loading="running" @click="probe" />
      </div>
    </template>
    <UAlert v-if="errorMessage" color="error" variant="subtle" :title="errorMessage" class="mb-3" />
    <p v-if="sequence.length === 0" class="text-sm text-muted">
      Cada requisição passa pelo HAProxy, que alterna entre as instâncias web (Round Robin).
    </p>
    <div v-else class="space-y-2">
      <div class="flex flex-wrap gap-2">
        <UBadge v-for="(count, name) in counts" :key="name" color="primary" variant="subtle">
          {{ name }}: {{ count }} {{ count === 1 ? 'requisição' : 'requisições' }}
        </UBadge>
      </div>
      <p class="text-xs text-muted font-mono">{{ sequence.join(' → ') }}</p>
    </div>
  </UCard>
</template>
