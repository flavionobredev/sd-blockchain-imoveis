<script setup lang="ts">
// Chain of seals, block 0 -> block 2, drawn like the BlockLedger of the web app.
// Hashes are the real SHA-256 values of the demo data (IMV001: Maria Silva -> João Souza).
import { computed } from 'vue';

type SealState = 'valid' | 'tampered' | 'untrusted';

interface SealBlock {
  index: number;
  operation: string;
  detail: string;
  hash: string;
  previousHash: string;
}

const props = defineProps<{ tamperedIndex?: number }>();

const BLOCKS: SealBlock[] = [
  { index: 0, operation: 'Gênese', detail: 'igual nos 3 nós', hash: '6992e283…45e299', previousHash: '00000000…000000' },
  { index: 1, operation: 'Cadastro', detail: 'IMV001 · Maria Silva', hash: 'fd70d207…688be1', previousHash: '6992e283…45e299' },
  { index: 2, operation: 'Transferência', detail: 'IMV001 → João Souza', hash: '531e1082…cee5c5', previousHash: 'fd70d207…688be1' },
];

/** SHA-256 of block 1 after its owner is changed to "Adulterado" (scenario T08). */
const TAMPERED_RECOMPUTED = '5a307331…d0f64f';

function stateOf(index: number): SealState {
  if (props.tamperedIndex === undefined) return 'valid';
  if (index === props.tamperedIndex) return 'tampered';
  return index > props.tamperedIndex ? 'untrusted' : 'valid';
}

const seals = computed(() => BLOCKS.map((block) => ({ ...block, state: stateOf(block.index) })));

const STATE_LABEL: Record<SealState, string> = {
  valid: 'Selo íntegro',
  tampered: 'Selo violado',
  untrusted: 'Não confiável',
};

function linkState(older: number): 'valid' | 'broken' {
  return props.tamperedIndex !== undefined && older >= props.tamperedIndex ? 'broken' : 'valid';
}
</script>

<template>
  <div class="chain-diagram" role="list" aria-label="Blocos encadeados por hash">
    <template v-for="(seal, position) in seals" :key="seal.index">
      <div
        v-if="position > 0"
        class="chain-link"
        :data-state="linkState(seal.index - 1)"
        role="presentation"
      >
        <span class="link-icon" aria-hidden="true">
          <lucide-link v-if="linkState(seal.index - 1) === 'valid'" />
          <lucide-unlink v-else />
        </span>
        <span class="link-text">{{ linkState(seal.index - 1) === 'valid' ? 'confere' : 'rompido' }}</span>
      </div>
      <article class="seal-card" :data-state="seal.state" role="listitem">
        <header class="seal-head">
          <span class="seal" aria-hidden="true">nº {{ seal.index }}</span>
          <div>
            <p class="seal-op">{{ seal.operation }}</p>
            <p class="seal-detail">{{ seal.state === 'tampered' ? 'IMV001 · Adulterado' : seal.detail }}</p>
          </div>
        </header>
        <dl class="seal-fields">
          <dt>previousHash</dt>
          <dd>{{ seal.previousHash }}</dd>
          <dt>hash</dt>
          <dd>{{ seal.hash }}</dd>
          <template v-if="seal.state === 'tampered'">
            <dt>recalculado</dt>
            <dd class="mismatch">{{ TAMPERED_RECOMPUTED }} ≠</dd>
          </template>
        </dl>
        <p class="seal-state">
          <lucide-circle-check v-if="seal.state === 'valid'" aria-hidden="true" />
          <lucide-shield-alert v-else-if="seal.state === 'tampered'" aria-hidden="true" />
          <lucide-triangle-alert v-else aria-hidden="true" />
          {{ STATE_LABEL[seal.state] }}
        </p>
      </article>
    </template>
  </div>
</template>

<style scoped>
.chain-diagram {
  display: flex;
  align-items: stretch;
  gap: 0;
}

.seal-card {
  flex: 1 1 0;
  min-width: 0;
  background: #fff;
  border: 1.5px solid var(--color-ledger-300);
  border-radius: 8px;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.seal-card[data-state='tampered'] {
  border: 2.5px solid var(--color-tampered-light);
  background: color-mix(in oklab, var(--color-tampered-light) 6%, #fff);
}

.seal-card[data-state='untrusted'] {
  border: 2px dashed var(--color-degraded-light);
}

.seal-head {
  display: flex;
  align-items: center;
  gap: 14px;
}

.seal {
  flex: none;
  width: 64px;
  height: 64px;
  border-radius: 9999px;
  border: 2.5px solid var(--color-ink-700);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-serif);
  font-weight: 600;
  font-size: 20px;
  color: var(--color-ink-700);
}

[data-state='tampered'] .seal {
  border-color: var(--color-tampered-light);
  color: var(--color-tampered-light);
}

.seal-op {
  margin: 0;
  font-family: var(--font-serif);
  font-weight: 600;
  font-size: 22px !important;
  line-height: 1.2 !important;
}

.seal-detail {
  margin: 2px 0 0;
  font-size: 17px !important;
  line-height: 1.3 !important;
  color: var(--color-ledger-600);
}

.seal-fields {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 10px;
  margin: 0;
  font-size: 16px;
}

.seal-fields dt {
  color: var(--color-ledger-600);
}

.seal-fields dd {
  margin: 0;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.mismatch {
  color: var(--color-tampered-light);
  font-weight: 500;
}

.seal-state {
  margin: auto 0 0;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 18px !important;
  line-height: 1.3 !important;
  font-weight: 600;
  color: var(--color-valid-light);
}

[data-state='tampered'] .seal-state {
  color: var(--color-tampered-light);
}

[data-state='untrusted'] .seal-state {
  color: var(--color-degraded-light);
}

.chain-link {
  flex: none;
  width: 92px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  position: relative;
  color: var(--color-valid-light);
}

.chain-link::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  border-top: 2.5px solid currentColor;
  z-index: 0;
}

.chain-link[data-state='broken'] {
  color: var(--color-tampered-light);
}

.chain-link[data-state='broken']::before {
  border-top-style: dashed;
}

.link-icon,
.link-text {
  position: relative;
  z-index: 1;
  background: var(--color-paper);
  padding: 0 6px;
}

.link-icon {
  display: flex;
  font-size: 26px;
  margin-top: -28px;
}

.link-text {
  font-size: 16px;
  font-weight: 600;
  margin-top: 6px;
}
</style>
