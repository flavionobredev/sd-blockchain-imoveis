<script setup lang="ts">
// Who owned the property and since when, one step per block (FR-013).
import type { HistoryEntry } from '#shared/types/api';

const props = defineProps<{ history: HistoryEntry[] }>();
const lastPosition = computed(() => props.history.length - 1);
</script>

<template>
  <p v-if="history.length === 0" class="text-muted">Sem histórico</p>
  <ol v-else class="relative space-y-5" data-testid="ownership-timeline">
    <li
      v-for="(entry, position) in history"
      :key="`${entry.blockIndex}-${entry.owner}`"
      class="relative flex gap-4"
      :data-current="position === lastPosition ? 'true' : undefined"
    >
      <span
        v-if="position < lastPosition"
        class="absolute left-[0.6875rem] top-6 -bottom-5 w-0.5 bg-(--ui-border-accented)"
        aria-hidden="true"
      />
      <span
        class="relative mt-1 grid size-6 shrink-0 place-items-center rounded-full border-2"
        :class="position === lastPosition ? 'border-primary bg-primary text-inverted' : 'border-accented bg-default text-muted'"
        aria-hidden="true"
      >
        <UIcon :name="entry.operation === 'REGISTRATION' ? 'i-lucide-file-plus' : 'i-lucide-arrow-down'" class="size-3.5" />
      </span>
      <div class="min-w-0">
        <p class="flex flex-wrap items-center gap-2">
          <span class="font-serif text-lg font-semibold text-highlighted">{{ entry.owner }}</span>
          <UBadge v-if="position === lastPosition" color="primary" variant="soft" size="md">Proprietário atual</UBadge>
        </p>
        <p class="text-sm text-muted">
          {{ operationLabel(entry.operation) }} · desde <span class="tabular">{{ formatDateTime(entry.since) }}</span> ·
          <NuxtLink to="/blockchain" class="underline decoration-dotted hover:text-highlighted">bloco nº {{ entry.blockIndex }}</NuxtLink>
        </p>
      </div>
    </li>
  </ol>
</template>
