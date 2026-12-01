<script setup lang="ts">
import type { FormError } from '@nuxt/ui';
import type { BffSuccess, WriteResult } from '#shared/types/api';

const props = defineProps<{ propertyId: string }>();
const emit = defineEmits<{ transferred: [result: WriteResult] }>();

const state = reactive({ newOwner: '' });
const submitting = ref(false);
const errorMessage = ref<string | null>(null);
const apiRequest = useApiRequest();
const toast = useToast();

function validate(values: typeof state): FormError[] {
  return values.newOwner.trim() ? [] : [{ name: 'newOwner', message: 'Campo obrigatório' }];
}

async function onSubmit() {
  submitting.value = true;
  errorMessage.value = null;
  try {
    const result = await apiRequest<BffSuccess<WriteResult>>(
      `/api/properties/${encodeURIComponent(props.propertyId)}/transfers`,
      { method: 'POST', body: { newOwner: state.newOwner } },
    );
    toast.add({
      title: `Imóvel transferido para ${result.data.property.currentOwner} no bloco nº ${result.data.block.index}`,
      color: 'success',
      icon: 'i-lucide-circle-check',
    });
    state.newOwner = '';
    emit('transferred', result.data);
  } catch (error) {
    errorMessage.value = toApiError(error).message;
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <UForm :state="state" :validate="validate" class="space-y-3" @submit="onSubmit">
    <UAlert v-if="errorMessage" color="error" variant="subtle" icon="i-lucide-circle-alert" :title="errorMessage" />
    <UFormField label="Novo proprietário" name="newOwner" required>
      <UInput v-model="state.newOwner" placeholder="João Souza" size="lg" class="w-full" />
    </UFormField>
    <UButton type="submit" icon="i-lucide-arrow-right-left" size="lg" label="Transferir" :loading="submitting" block />
  </UForm>
</template>
