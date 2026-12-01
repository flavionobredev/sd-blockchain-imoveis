<script setup lang="ts">
// Hashes and ids: monospace, middle-truncated, full value on hover and one-click copy (FR-007).
const props = withDefaults(
  defineProps<{ value: string | null | undefined; head?: number; tail?: number; copyable?: boolean; label?: string }>(),
  { head: 8, tail: 6, copyable: true, label: 'hash' },
);

const display = computed(() => (props.value ? middleTruncate(props.value, props.head, props.tail) : '—'));

// The Clipboard API only exists on secure contexts (https or localhost); decided after mount
// so the server and the first client render match.
const canCopy = ref(false);
onMounted(() => {
  canCopy.value = props.copyable && Boolean(props.value) && typeof navigator !== 'undefined' && Boolean(navigator.clipboard);
});

const toast = useToast();
async function copy() {
  if (!props.value) return;
  try {
    await navigator.clipboard.writeText(props.value);
    toast.add({ title: props.label === 'hash' ? 'Hash copiado' : `${props.label} copiado`, icon: 'i-lucide-copy-check', color: 'neutral' });
  } catch {
    toast.add({ title: 'Não foi possível copiar', color: 'warning', icon: 'i-lucide-triangle-alert' });
  }
}
</script>

<template>
  <span class="inline-flex max-w-full items-center gap-1 align-middle" data-testid="hash-text">
    <span class="truncate font-mono text-[0.9em] tabular text-highlighted" :title="value ?? undefined">{{ display }}</span>
    <UButton
      v-if="canCopy"
      icon="i-lucide-copy"
      size="xs"
      color="neutral"
      variant="ghost"
      :aria-label="`Copiar ${label}`"
      data-testid="hash-copy"
      @click.stop.prevent="copy"
    />
  </span>
</template>
