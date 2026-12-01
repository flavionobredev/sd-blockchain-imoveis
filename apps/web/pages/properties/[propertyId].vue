<script setup lang="ts">
import type { BffSuccess, Property } from '#shared/types/api';

const route = useRoute();
const propertyId = computed(() => String(route.params.propertyId));

useHead({ title: () => `Imóvel ${propertyId.value}` });

const { data, error, refresh } = await useApiFetch<BffSuccess<Property>>(
  () => `/api/properties/${encodeURIComponent(propertyId.value)}`,
);
const property = computed(() => data.value?.data ?? null);
const notFound = computed(() => error.value?.statusCode === 404);
const errorMessage = computed(() => (error.value && !notFound.value ? toApiError(error.value).message : null));
</script>

<template>
  <div class="space-y-4">
    <UButton to="/" icon="i-lucide-arrow-left" label="Voltar para imóveis" variant="link" color="neutral" class="px-0" />

    <UAlert
      v-if="notFound"
      color="warning"
      variant="subtle"
      icon="i-lucide-search-x"
      title="Imóvel não encontrado"
      :description="toApiError(error).message"
    />
    <UAlert v-else-if="errorMessage" color="error" variant="subtle" icon="i-lucide-circle-alert" :title="errorMessage" />

    <template v-if="property">
      <h1 class="text-2xl font-semibold">Imóvel {{ property.propertyId }}</h1>
      <div class="grid gap-4 md:grid-cols-3">
        <UCard class="md:col-span-2">
          <template #header><h2 class="font-medium">Dados do imóvel</h2></template>
          <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt class="text-muted">Endereço</dt>
            <dd>{{ property.address }}</dd>
            <dt class="text-muted">Proprietário atual</dt>
            <dd class="font-medium">{{ property.currentOwner }}</dd>
            <dt class="text-muted">Registrado em</dt>
            <dd>{{ formatDateTime(property.registeredAt) }}</dd>
          </dl>
        </UCard>
        <UCard>
          <template #header><h2 class="font-medium">Transferir propriedade</h2></template>
          <TransferForm :property-id="property.propertyId" @transferred="refresh()" />
        </UCard>
      </div>
      <UCard>
        <template #header><h2 class="font-medium">Histórico de proprietários</h2></template>
        <PropertyHistory :history="property.history" />
      </UCard>
    </template>
  </div>
</template>
