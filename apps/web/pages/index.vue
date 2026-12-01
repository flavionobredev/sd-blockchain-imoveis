<script setup lang="ts">
import type { BffSuccess, PropertySummary } from '#shared/types/api';

useHead({ title: 'Imóveis' });

const { data, error, refresh, status } = await useApiFetch<BffSuccess<PropertySummary[]>>('/api/properties');
const properties = computed(() => data.value?.data ?? []);
const errorMessage = computed(() => (error.value ? toApiError(error.value).message : null));
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="max-w-2xl space-y-1">
        <h1 class="font-serif text-3xl font-semibold text-highlighted">Imóveis</h1>
        <p class="text-muted">
          Estado atual de cada matrícula, calculado a partir da blockchain. Todo cadastro e toda transferência viram um
          bloco novo, gravado no coordenador e replicado.
        </p>
      </div>
      <RegisterPropertyModal @registered="refresh()" />
    </div>
    <UAlert v-if="errorMessage" color="error" variant="subtle" icon="i-lucide-circle-alert" :title="errorMessage" />
    <PropertyLedger :properties="properties" :loading="status === 'pending'" />
    <p v-if="properties.length" class="text-sm text-muted tabular">
      {{ properties.length }} {{ properties.length === 1 ? 'imóvel registrado' : 'imóveis registrados' }}
    </p>
  </div>
</template>
