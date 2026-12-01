<script setup lang="ts">
import type { Block } from '#shared/types/api';

defineProps<{ blocks: Block[] }>();
</script>

<template>
  <div class="space-y-3">
    <p v-if="blocks.length === 0" class="text-muted">Nenhum bloco.</p>
    <UCard v-for="block in blocks" :key="`${block.index}-${block.hash}`" data-testid="block-card">
      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-medium">Bloco #{{ block.index }}</h2>
          <UBadge color="neutral" variant="subtle">{{ operationLabel(block.data.operation) }}</UBadge>
        </div>
      </template>
      <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt class="text-muted">Timestamp</dt>
        <dd>{{ block.timestamp }} ({{ formatDateTime(block.timestamp) }})</dd>
        <dt class="text-muted">previousHash</dt>
        <dd class="font-mono break-all">{{ block.previousHash }}</dd>
        <dt class="text-muted">hash</dt>
        <dd class="font-mono break-all">{{ block.hash }}</dd>
        <dt class="text-muted">data</dt>
        <dd><pre class="font-mono text-xs whitespace-pre-wrap break-all">{{ JSON.stringify(block.data, null, 2) }}</pre></dd>
      </dl>
    </UCard>
  </div>
</template>
