<script setup lang="ts">
// The signature move, "o elo entre selos". The ledger is read newest-first, so a link sits between
// a newer block (above) and the older block it points to (below): the end of the newer block's
// previousHash next to the end of the older block's hash. Equal stored values = the pointer holds;
// the blocks' own integrity states (from the node's /status) decide whether the link can be trusted.
// No hash is recomputed here.
import type { Block } from '#shared/types/api';

type BlockState = 'valid' | 'tampered' | 'untrusted';

const props = defineProps<{ newer: Block; older: Block; newerState: BlockState; olderState: BlockState }>();

const TAIL = 6;
const previousTail = computed(() => props.newer.previousHash.slice(-TAIL));
const olderTail = computed(() => props.older.hash.slice(-TAIL));
const matches = computed(() => props.newer.previousHash === props.older.hash);
const state = computed(() => {
  // A pointer to a violated seal is broken even when the stored hashes still match (T08).
  if (!matches.value || props.olderState === 'tampered') return 'tampered';
  if (props.newerState === 'untrusted' || props.olderState === 'untrusted') return 'untrusted';
  return 'valid';
});
const label = computed(() => {
  if (!matches.value) return 'Elo rompido';
  if (props.olderState === 'tampered') return `Elo rompido: o bloco nº ${props.older.index} foi violado`;
  if (state.value === 'untrusted') return 'Elo após selo violado';
  return 'Elo confere';
});
</script>

<template>
  <li class="relative pl-[calc(5.5rem+1px)]" :data-state="state" data-testid="chain-link">
    <span
      class="absolute left-[calc(2.75rem+1px)] top-0 bottom-0 w-0 -translate-x-1/2 border-l-2"
      :class="{
        'border-success/60': state === 'valid',
        'border-dashed border-warning/70': state === 'untrusted',
        'border-dashed border-error': state === 'tampered',
      }"
      aria-hidden="true"
    />
    <div class="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
      <UIcon
        :name="state === 'tampered' ? 'i-lucide-unlink' : 'i-lucide-link-2'"
        class="size-4 shrink-0"
        :class="{ 'text-success': state === 'valid', 'text-warning': state === 'untrusted', 'text-error': state === 'tampered' }"
      />
      <span class="font-medium" :class="{ 'text-success': state === 'valid', 'text-warning': state === 'untrusted', 'text-error': state === 'tampered' }">
        {{ label }}
      </span>
      <span class="text-muted">
        previousHash do bloco nº {{ newer.index }} <code class="font-mono text-highlighted">…{{ previousTail }}</code>
        {{ matches ? '=' : '≠' }}
        hash do bloco nº {{ older.index }} <code class="font-mono text-highlighted">…{{ olderTail }}</code>
      </span>
    </div>
  </li>
</template>
