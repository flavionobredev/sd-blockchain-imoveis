<script setup lang="ts">
import type { NodeView } from '#shared/types/api';

const props = defineProps<{ node: NodeView }>();

const integrityLabel = computed(() => {
  const { node } = props;
  if (!node.online) return 'Indisponível';
  if (!node.integrity || node.integrity.valid) return 'Íntegra';
  const block = node.integrity.invalidIndex ?? '?';
  return `Adulterada — bloco ${block} (${node.integrity.reason})`;
});

const color = computed(() => {
  if (!props.node.online) return 'neutral' as const;
  return props.node.integrity?.valid === false ? ('error' as const) : ('success' as const);
});
</script>

<template>
  <UCard :data-testid="`node-card-${node.nodeId}`">
    <template #header>
      <div class="flex items-center justify-between gap-2">
        <h2 class="font-medium">{{ node.nodeId }}</h2>
        <UBadge :color="node.online ? 'success' : 'neutral'" variant="subtle">
          {{ node.online ? 'Disponível' : 'Indisponível' }}
        </UBadge>
      </div>
    </template>
    <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
      <dt class="text-muted">Papel</dt>
      <dd>{{ roleLabel(node.role ?? (node.nodeId === 'coordinator' ? 'coordinator' : 'replica')) }}</dd>
      <dt class="text-muted">Integridade</dt>
      <dd><UBadge :color="color" variant="soft">{{ integrityLabel }}</UBadge></dd>
      <template v-if="node.online">
        <dt class="text-muted">Blocos</dt>
        <dd>{{ node.length }}</dd>
        <dt class="text-muted">Último hash</dt>
        <dd class="font-mono" :title="node.lastHash ?? ''">{{ shortHash(node.lastHash) }}</dd>
      </template>
      <template v-if="node.latencyMs !== undefined">
        <dt class="text-muted">Latência</dt>
        <dd>{{ node.latencyMs }} ms</dd>
      </template>
    </dl>
    <p v-if="node.online && node.integrity && !node.integrity.valid" class="mt-3 text-sm text-error">
      {{ node.integrity.message }}
    </p>
    <p v-if="!node.online && node.error" class="mt-3 text-sm text-muted">{{ node.error }}</p>
    <template #footer>
      <span class="text-xs text-muted font-mono">{{ node.url }}</span>
    </template>
  </UCard>
</template>
