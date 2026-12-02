<script setup lang="ts">
import type { FormError } from '@nuxt/ui';
import type { BffSuccess, WriteResult } from '#shared/types/api';

const emit = defineEmits<{ registered: [result: WriteResult] }>();

const open = ref(false);
const submitting = ref(false);
const errorMessage = ref<string | null>(null);
const state = reactive({ propertyId: '', address: '', owner: '' });
const apiRequest = useApiRequest();
const toast = useToast();

function validate(values: typeof state): FormError[] {
  const errors: FormError[] = [];
  for (const name of ['propertyId', 'address', 'owner'] as const) {
    if (!values[name]?.trim()) errors.push({ name, message: 'Campo obrigatório' });
  }
  return errors;
}

function reset() {
  Object.assign(state, { propertyId: '', address: '', owner: '' });
  errorMessage.value = null;
}

async function onSubmit() {
  submitting.value = true;
  errorMessage.value = null;
  try {
    const result = await apiRequest<BffSuccess<WriteResult>>('/api/properties', { method: 'POST', body: { ...state } });
    toast.add({
      title: `Imóvel ${result.data.property.propertyId} registrado no bloco nº ${result.data.block.index}`,
      description: 'Bloco gravado no coordenador e replicado.',
      color: 'success',
      icon: 'i-lucide-circle-check',
    });
    emit('registered', result.data);
    open.value = false;
    reset();
  } catch (error) {
    errorMessage.value = toApiError(error).message;
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <UModal v-model:open="open" title="Cadastrar imóvel" description="O bloco é criado no coordenador e replicado.">
    <UButton icon="i-lucide-plus" size="lg" label="Cadastrar imóvel" />

    <template #body>
      <UForm :state="state" :validate="validate" class="space-y-4" @submit="onSubmit">
        <UAlert v-if="errorMessage" color="error" variant="subtle" icon="i-lucide-circle-alert" :title="errorMessage" />
        <UFormField label="ID do imóvel" name="propertyId" required>
          <UInput v-model="state.propertyId" placeholder="IMV001" size="lg" class="w-full font-mono" />
        </UFormField>
        <UFormField label="Endereço" name="address" required>
          <UInput v-model="state.address" placeholder="Rua A, 100" size="lg" class="w-full" />
        </UFormField>
        <UFormField label="Proprietário" name="owner" required>
          <UInput v-model="state.owner" placeholder="Maria Silva" size="lg" class="w-full" />
        </UFormField>
        <div class="flex justify-end gap-2">
          <UButton color="neutral" variant="ghost" label="Cancelar" @click="open = false" />
          <UButton type="submit" icon="i-lucide-stamp" label="Cadastrar" :loading="submitting" />
        </div>
      </UForm>
    </template>
  </UModal>
</template>
