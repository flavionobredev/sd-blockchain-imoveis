<script setup lang="ts">
// Live demo cue: a band with the act number and the browser tab to open.
defineProps<{ act?: string | number; url?: string }>();
</script>

<template>
  <div class="slidev-layout demo-layout">
    <div class="demo-band">
      <span class="demo-badge">
        <lucide-monitor-play class="demo-icon" aria-hidden="true" />
        Demonstração ao vivo<template v-if="act"> — Ato {{ act }}</template>
      </span>
      <span v-if="url" class="demo-url">{{ url }}</span>
    </div>
    <div class="demo-body">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.demo-layout {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding-top: 0;
}

.demo-band {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  margin: 0 -56px 32px;
  padding: 14px 56px;
  background: var(--color-ink-700);
  color: var(--color-paper);
}

.demo-badge {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-size: 22px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.demo-icon {
  width: 28px;
  height: 28px;
}

.demo-url {
  font-family: var(--font-mono);
  font-size: 20px;
}

.demo-body :deep(h1) {
  font-size: 40px;
}

.demo-body :deep(table) {
  font-size: 22px;
}

.demo-body :deep(td:first-child) {
  font-family: var(--font-mono);
  font-weight: 500;
  white-space: nowrap;
  color: var(--color-ink-700);
}
</style>
