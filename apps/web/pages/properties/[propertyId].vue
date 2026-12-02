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
  <div class="space-y-6">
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
      <div class="space-y-1">
        <h1 class="font-serif text-3xl font-semibold text-highlighted">
          Imóvel <span class="font-mono font-medium">{{ property.propertyId }}</span>
        </h1>
        <p class="text-lg text-toned">{{ property.address }}</p>
      </div>

      <div class="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <section class="space-y-4 rounded-lg border border-default p-5" aria-labelledby="history-title">
          <h2 id="history-title" class="font-serif text-xl font-semibold text-highlighted">Histórico de proprietários</h2>
          <OwnershipTimeline :history="property.history" />
        </section>

        <div class="space-y-6">
          <section class="space-y-3 rounded-lg border border-default bg-muted p-5" aria-labelledby="data-title">
            <h2 id="data-title" class="font-serif text-xl font-semibold text-highlighted">Dados do imóvel</h2>
            <dl class="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-2">
              <dt class="text-muted">Endereço</dt>
              <dd class="text-highlighted">{{ property.address }}</dd>
              <dt class="text-muted">Proprietário atual</dt>
              <dd class="font-semibold text-highlighted">{{ property.currentOwner }}</dd>
              <dt class="text-muted">Registrado em</dt>
              <dd class="tabular">{{ formatDateTime(property.registeredAt) }}</dd>
            </dl>
          </section>
          <section class="space-y-3 rounded-lg border border-default p-5" aria-labelledby="transfer-title">
            <h2 id="transfer-title" class="font-serif text-xl font-semibold text-highlighted">Transferir propriedade</h2>
            <TransferForm :property-id="property.propertyId" @transferred="refresh()" />
          </section>
        </div>
      </div>
    </template>
  </div>
</template>
