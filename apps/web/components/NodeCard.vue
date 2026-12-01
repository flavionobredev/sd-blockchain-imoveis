<script setup lang="ts">
import type { NodeView } from '#shared/types/api';

const props = defineProps<{ node: NodeView }>();

const state = computed(() => nodeVisualState(props.node));
const role = computed(() => nodeRole(props.node));
const tampered = computed(() => (props.node.online && props.node.integrity && !props.node.integrity.valid ? props.node.integrity : null));

const integrityLabel = computed(() => {
  if (state.value === 'offline') return 'Fora do ar';
  if (!tampered.value) return 'Íntegra';
  if (tampered.value.invalidIndex === null) return 'Cadeia ilegível';
  return `Cadeia adulterada — bloco nº ${tampered.value.invalidIndex}`;
});
</script>

<template>
  <article
    class="flex flex-col rounded-lg border-2 p-5"
    :class="{
      'border-success/50 bg-success/5': state === 'valid',
      'border-error bg-error/8': state === 'tampered',
      'border-dashed border-error/60 bg-muted': state === 'offline',
    }"
    :data-state="state"
    :data-testid="`node-card-${node.nodeId}`"
  >
    <header class="flex items-start justify-between gap-3">
      <div class="flex items-center gap-3">
        <span
          class="grid size-10 shrink-0 place-items-center rounded-full border"
          :class="role === 'coordinator' ? 'border-primary bg-primary text-inverted' : 'border-accented text-highlighted'"
          aria-hidden="true"
        >
          <UIcon :name="role === 'coordinator' ? 'i-lucide-stamp' : 'i-lucide-book-copy'" class="size-5" />
        </span>
        <div>
          <h2 class="font-serif text-lg font-semibold leading-tight text-highlighted">{{ roleLabel(role) }}</h2>
          <p class="font-mono text-sm text-muted">{{ node.nodeId }}</p>
        </div>
      </div>
      <UBadge
        :color="node.online ? 'success' : 'error'"
        variant="subtle"
        size="lg"
        :icon="node.online ? 'i-lucide-circle-check' : 'i-lucide-server-off'"
      >
        {{ node.online ? 'Disponível' : 'Indisponível' }}
      </UBadge>
    </header>

    <p class="mt-2 text-sm text-muted">{{ roleDescription(role) }}</p>

    <div
      class="mt-4 flex items-start gap-2 font-medium"
      :class="{ 'text-success': state === 'valid', 'text-error': state !== 'valid' }"
      data-testid="node-integrity"
    >
      <UIcon :name="stateIcon(state)" class="mt-0.5 size-5 shrink-0" />
      <span>{{ integrityLabel }}</span>
    </div>
    <p v-if="tampered" class="mt-1 text-sm text-error">
      {{ integrityReasonLabel(tampered.reason) }} <span class="font-mono">({{ tampered.reason }})</span>
    </p>
    <p v-if="tampered" class="mt-1 text-sm text-toned">{{ tampered.message }}</p>
    <p v-if="!node.online && node.error" class="mt-1 text-sm text-toned">{{ node.error }}</p>

    <dl v-if="node.online || node.latencyMs !== undefined" class="mt-4 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1.5 text-sm">
      <template v-if="node.online">
        <dt class="text-muted">Blocos</dt>
        <dd class="font-semibold tabular text-highlighted">{{ node.length }}</dd>
        <dt class="text-muted">Último hash</dt>
        <dd class="min-w-0"><HashText :value="node.lastHash" /></dd>
      </template>
      <template v-if="node.latencyMs !== undefined">
        <dt class="text-muted">Latência</dt>
        <dd class="tabular">{{ node.latencyMs }} ms</dd>
      </template>
    </dl>

    <footer class="mt-auto pt-4">
      <span class="break-all font-mono text-xs text-muted">{{ node.url }}</span>
    </footer>
  </article>
</template>
