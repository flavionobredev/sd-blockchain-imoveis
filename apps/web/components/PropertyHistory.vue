<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui';
import type { HistoryEntry } from '#shared/types/api';

defineProps<{ history: HistoryEntry[] }>();

const columns: TableColumn<HistoryEntry>[] = [
  { accessorKey: 'owner', header: 'Proprietário' },
  { accessorKey: 'since', header: 'Desde' },
  { accessorKey: 'blockIndex', header: 'Bloco' },
  { accessorKey: 'operation', header: 'Operação' },
];
</script>

<template>
  <UTable :data="history" :columns="columns" empty="Sem histórico">
    <template #since-cell="{ row }">{{ formatDateTime(row.original.since) }}</template>
    <template #blockIndex-cell="{ row }">#{{ row.original.blockIndex }}</template>
    <template #operation-cell="{ row }">{{ operationLabel(row.original.operation) }}</template>
  </UTable>
</template>
