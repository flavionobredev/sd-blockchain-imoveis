<script setup lang="ts">
// T03: fires sequential requests through HAProxy and counts which web instance answered each one.
const REQUESTS = 10;

const emit = defineEmits<{ probed: [sequence: string[]] }>();

const running = ref(false);
const sequence = ref<string[]>([]);
const errorMessage = ref<string | null>(null);

const verdict = computed(() => {
  if (running.value || sequence.value.length === 0) return null;
  const names = [...new Set(sequence.value)];
  if (names.length === 1) return { tone: 'warning' as const, text: `Todas as requisições foram atendidas por ${names[0]}: a outra instância está fora da rotação.` };
  const alternating = sequence.value.every((name, i) => i === 0 || name !== sequence.value[i - 1]);
  if (alternating) return { tone: 'success' as const, text: 'Round Robin: as instâncias se alternaram a cada requisição.' };
  return { tone: 'neutral' as const, text: 'As requisições foram divididas entre as instâncias.' };
});

async function probe() {
  running.value = true;
  errorMessage.value = null;
  sequence.value = [];
  try {
    for (let i = 0; i < REQUESTS; i++) {
      const { serverName } = await $fetch<{ serverName: string }>('/api/instance', { query: { probe: `${Date.now()}-${i}` } });
      sequence.value = [...sequence.value, serverName];
    }
    emit('probed', sequence.value);
  } catch (error) {
    errorMessage.value = toApiError(error).message;
  } finally {
    running.value = false;
  }
}
</script>

<template>
  <section class="space-y-4 border-t border-default pt-6" aria-labelledby="probe-title">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 id="probe-title" class="font-serif text-xl font-semibold text-highlighted">Balanceamento de carga (HAProxy)</h2>
        <p class="text-sm text-muted">Cada requisição passa pelo HAProxy, que alterna entre as instâncias web (Round Robin).</p>
      </div>
      <UButton icon="i-lucide-send" size="lg" :label="`Disparar ${REQUESTS} requisições`" :loading="running" @click="probe" />
    </div>
    <UAlert v-if="errorMessage" color="error" variant="subtle" icon="i-lucide-circle-alert" :title="errorMessage" />
    <RequestSplitBar :sequence="sequence" :total="REQUESTS" />
    <p
      v-if="verdict"
      class="flex items-center gap-2 font-medium"
      :class="{ 'text-success': verdict.tone === 'success', 'text-warning': verdict.tone === 'warning', 'text-highlighted': verdict.tone === 'neutral' }"
      data-testid="probe-verdict"
    >
      <UIcon :name="verdict.tone === 'warning' ? 'i-lucide-triangle-alert' : 'i-lucide-check'" class="size-5 shrink-0" />
      {{ verdict.text }}
    </p>
  </section>
</template>
