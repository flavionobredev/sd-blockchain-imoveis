<script setup lang="ts">
// The signature move, "o elo entre selos": the end of the previous block's hash next to the end
// of the next block's previousHash. Equal stored values = the link holds (no hash is recomputed here).
import type { Block } from '#shared/types/api';

const props = defineProps<{ from: Block; to: Block; trusted: boolean }>();

const TAIL = 6;
const fromTail = computed(() => props.from.hash.slice(-TAIL));
const toTail = computed(() => props.to.previousHash.slice(-TAIL));
const matches = computed(() => props.from.hash === props.to.previousHash);
const state = computed(() => (!matches.value ? 'tampered' : props.trusted ? 'valid' : 'untrusted'));
const label = computed(() => {
  if (state.value === 'tampered') return 'Elo rompido';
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
        hash do bloco nº {{ from.index }} <code class="font-mono text-highlighted">…{{ fromTail }}</code>
        {{ matches ? '=' : '≠' }}
        previousHash do bloco nº {{ to.index }} <code class="font-mono text-highlighted">…{{ toTail }}</code>
      </span>
    </div>
  </li>
</template>
