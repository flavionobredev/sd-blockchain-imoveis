<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui';
import type { PropertySummary } from '#shared/types/api';

defineProps<{ properties: PropertySummary[]; loading?: boolean }>();

const columns: TableColumn<PropertySummary>[] = [
  { accessorKey: 'propertyId', header: 'ID' },
  { accessorKey: 'address', header: 'Endereço' },
  { accessorKey: 'currentOwner', header: 'Proprietário atual' },
  { accessorKey: 'registeredAt', header: 'Registrado em' },
];
</script>

<template>
  <UTable :data="properties" :columns="columns" :loading="loading" empty="Nenhum imóvel cadastrado">
    <template #propertyId-cell="{ row }">
      <ULink :to="`/properties/${encodeURIComponent(row.original.propertyId)}`" class="font-medium text-primary">
        {{ row.original.propertyId }}
      </ULink>
    </template>
    <template #registeredAt-cell="{ row }">
      {{ formatDateTime(row.original.registeredAt) }}
    </template>
  </UTable>
</template>
