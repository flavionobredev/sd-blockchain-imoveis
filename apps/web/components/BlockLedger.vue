<script setup lang="ts">
// A node's copy of the chain as a column of numbered seals linked by hash (FR-008), newest first:
// the API keeps canonical order [0..N]; only the display is reversed.
// Integrity comes from the node's own validation; the browser never recomputes hashes.
import type { Block, NodeIntegrity } from '#shared/types/api';

const props = defineProps<{ blocks: Block[]; integrity?: NodeIntegrity | null }>();

const STATE_LABEL = { valid: 'Selo íntegro', tampered: 'Selo violado', untrusted: 'Não confiável' } as const;

const rows = computed(() =>
  [...props.blocks].sort((a, b) => b.index - a.index).map((block) => {
    const state = blockVisualState(block.index, props.integrity);
    return { block, state, label: STATE_LABEL[state], fields: dataFields(block.data) };
  }),
);

function dataFields(data: Block['data']): { label: string; value: string }[] {
  if (data.operation === 'REGISTRATION') {
    return [
      { label: 'Imóvel', value: data.propertyId },
      { label: 'Endereço', value: data.address },
      { label: 'Proprietário', value: data.owner },
    ];
  }
  if (data.operation === 'TRANSFER') {
    return [
      { label: 'Imóvel', value: data.propertyId },
      { label: 'Endereço', value: data.address },
      { label: 'De', value: data.previousOwner },
      { label: 'Para', value: data.newOwner },
    ];
  }
  return [{ label: 'Conteúdo', value: 'Bloco inicial fixo da cadeia' }];
}
</script>

<template>
  <div>
    <p v-if="blocks.length === 0" class="text-muted">Nenhum bloco.</p>
    <ol v-else class="space-y-0" aria-label="Blocos da cadeia">
      <template v-for="(row, position) in rows" :key="`${row.block.index}-${row.block.hash}`">
        <ChainLink
          v-if="position > 0"
          :newer="rows[position - 1]!.block"
          :older="row.block"
          :newer-state="rows[position - 1]!.state"
          :older-state="row.state"
        />
        <li
          class="seal-stamp relative flex gap-4 rounded-lg border p-4"
          :class="{
            'border-default bg-default': row.state === 'valid',
            'seal-alert border-error bg-error/8': row.state === 'tampered',
            'border-dashed border-warning/70 bg-warning/5': row.state === 'untrusted',
          }"
          :style="{ animationDelay: `${Math.min(position, 8) * 40}ms` }"
          :data-state="row.state"
          data-testid="block-card"
        >
          <div
            class="grid size-14 shrink-0 place-items-center rounded-full border-2 text-center font-serif leading-none"
            :class="{
              'border-primary text-primary': row.state === 'valid',
              'border-error text-error': row.state === 'tampered',
              'border-dashed border-warning text-warning': row.state === 'untrusted',
            }"
            aria-hidden="true"
          >
            <span><span class="block text-[0.7rem] font-sans">nº</span><span class="text-xl font-semibold tabular">{{ row.block.index }}</span></span>
          </div>

          <div class="min-w-0 flex-1 space-y-3">
            <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h2 class="font-serif text-lg font-semibold text-highlighted">Bloco nº {{ row.block.index }}</h2>
              <UBadge color="neutral" variant="outline" size="lg">{{ operationLabel(row.block.data.operation) }}</UBadge>
              <UBadge :color="stateColor(row.state)" variant="subtle" size="lg" :icon="stateIcon(row.state)" class="font-medium">
                {{ row.label }}
              </UBadge>
              <span class="text-sm text-muted tabular sm:ml-auto">{{ formatDateTime(row.block.timestamp) }}</span>
            </div>

            <p v-if="row.state === 'tampered'" class="text-sm font-medium text-error">
              O conteúdo deste bloco foi alterado no disco do nó: o hash guardado não corresponde mais aos dados.
            </p>
            <p v-else-if="row.state === 'untrusted'" class="text-sm text-warning">
              Vem depois de um selo violado; a cópia deste nó não pode ser usada até ressincronizar.
            </p>

            <dl class="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1">
              <template v-for="field in row.fields" :key="field.label">
                <dt class="text-muted">{{ field.label }}</dt>
                <dd class="min-w-0 break-words font-medium text-highlighted">{{ field.value }}</dd>
              </template>
            </dl>

            <dl class="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 border-t border-default pt-3 text-sm">
              <dt class="text-muted">hash</dt>
              <dd class="min-w-0"><HashText :value="row.block.hash" :head="12" :tail="8" /></dd>
              <dt class="text-muted">previousHash</dt>
              <dd class="min-w-0"><HashText :value="row.block.previousHash" :head="12" :tail="8" /></dd>
              <dt class="text-muted">timestamp</dt>
              <dd class="font-mono text-[0.9em] tabular">{{ row.block.timestamp }}</dd>
            </dl>

            <details class="text-sm">
              <summary class="cursor-pointer text-muted hover:text-highlighted">Ver JSON do bloco</summary>
              <pre class="mt-2 overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs leading-relaxed">{{ JSON.stringify(row.block, null, 2) }}</pre>
            </details>
          </div>
        </li>
      </template>
    </ol>
  </div>
</template>
