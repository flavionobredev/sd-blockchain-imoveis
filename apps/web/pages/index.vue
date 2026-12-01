<script setup lang="ts">
import type { BffSuccess, PropertySummary } from '#shared/types/api';

useHead({ title: 'Imóveis' });

const { data, error, refresh, status } = await useApiFetch<BffSuccess<PropertySummary[]>>('/api/properties');
const properties = computed(() => data.value?.data ?? []);
const errorMessage = computed(() => (error.value ? toApiError(error.value).message : null));
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-4">
      <h1 class="text-2xl font-semibold">Imóveis</h1>
      <RegisterPropertyModal @registered="refresh()" />
    </div>
    <UAlert v-if="errorMessage" color="error" variant="subtle" icon="i-lucide-circle-alert" :title="errorMessage" />
    <PropertiesTable :properties="properties" :loading="status === 'pending'" />
  </div>
</template>
