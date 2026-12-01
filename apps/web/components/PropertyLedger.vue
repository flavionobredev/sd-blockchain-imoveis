<script setup lang="ts">
// The registry book: one row per property, current state derived from the chain (FR-013).
import type { TableColumn } from '@nuxt/ui';
import type { PropertySummary } from '#shared/types/api';

defineProps<{ properties: PropertySummary[]; loading?: boolean }>();

const LONG_ID = 16;

const columns: TableColumn<PropertySummary>[] = [
  { accessorKey: 'propertyId', header: 'Imóvel' },
  { accessorKey: 'address', header: 'Endereço' },
  { accessorKey: 'currentOwner', header: 'Proprietário atual' },
  { accessorKey: 'registeredAt', header: 'Registrado em' },
];
</script>

<template>
  <div class="overflow-hidden rounded-lg border border-default bg-default">
    <UTable
      :data="properties"
      :columns="columns"
      :loading="loading"
      :ui="{ th: 'text-sm font-semibold text-muted bg-muted', td: 'text-base text-default py-3' }"
    >
      <template #propertyId-cell="{ row }">
        <ULink
          :to="`/properties/${encodeURIComponent(row.original.propertyId)}`"
          class="font-mono font-medium text-primary underline decoration-primary/30 hover:decoration-primary"
          :title="row.original.propertyId"
        >
          {{ row.original.propertyId.length > LONG_ID ? middleTruncate(row.original.propertyId, 8, 4) : row.original.propertyId }}
        </ULink>
      </template>
      <template #currentOwner-cell="{ row }">
        <span class="font-medium text-highlighted">{{ row.original.currentOwner }}</span>
      </template>
      <template #registeredAt-cell="{ row }">
        <span class="tabular text-toned">{{ formatDateTime(row.original.registeredAt) }}</span>
      </template>
      <template #empty>
        <div class="flex flex-col items-center gap-2 py-10 text-center">
          <UIcon name="i-lucide-book-open" class="size-8 text-dimmed" />
          <p class="font-medium text-highlighted">Nenhum imóvel cadastrado</p>
          <p class="text-sm text-muted">Use “Cadastrar imóvel” para criar o primeiro bloco da cadeia.</p>
        </div>
      </template>
    </UTable>
  </div>
</template>
