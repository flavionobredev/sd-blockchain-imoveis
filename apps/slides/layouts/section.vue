<script setup lang="ts">
// Section divider: a numbered seal and the section title.
defineProps<{ number?: string | number }>();
</script>

<template>
  <div class="slidev-layout section-layout">
    <div class="section-seal" aria-hidden="true">
      <span>{{ number ?? '' }}</span>
    </div>
    <div class="section-text">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.section-layout {
  display: flex;
  align-items: center;
  gap: 48px;
  height: 100%;
  padding-left: 120px;
}

.section-seal {
  flex: none;
  width: 160px;
  height: 160px;
  border-radius: 9999px;
  border: 3px solid var(--color-ink-700);
  outline: 1px solid var(--color-ink-700);
  outline-offset: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-serif);
  font-size: 56px;
  font-weight: 600;
  color: var(--color-ink-700);
}

.section-text :deep(h1) {
  font-size: 52px;
  margin-bottom: 12px;
}

.section-text :deep(p) {
  font-size: 26px;
  color: var(--color-ledger-600);
  max-width: 760px;
}
</style>
