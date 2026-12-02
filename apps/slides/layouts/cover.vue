<script setup lang="ts">
// Cover: title and metadata in the slot, the genesis seal on the right.
</script>

<template>
  <div class="slidev-layout cover-layout">
    <div class="cover-text">
      <slot />
    </div>
    <div class="cover-seal" aria-hidden="true">
      <div class="seal-ring">
        <span class="seal-number">nº 0</span>
        <span class="seal-label">Gênese</span>
      </div>
      <span class="seal-hash">6992e283…45e299</span>
    </div>
  </div>
</template>

<style scoped>
.cover-layout {
  display: grid;
  grid-template-columns: 1fr 300px;
  gap: 48px;
  align-items: center;
  height: 100%;
  border-top: 10px solid var(--color-ink-700);
}

.cover-text :deep(h1) {
  font-size: 60px;
  line-height: 1.08;
  margin-bottom: 16px;
}

.cover-text :deep(h1 + p) {
  font-family: var(--font-serif);
  font-size: 28px;
  line-height: 1.35;
  color: var(--color-ink-700);
  margin: 0 0 40px;
}

.cover-text :deep(ul) {
  list-style: none;
  padding: 0;
  border-top: 1px solid var(--color-ledger-200);
  padding-top: 20px;
}

.cover-text :deep(li) {
  font-size: 22px;
  margin: 0 0 6px;
  color: var(--color-ledger-600);
}

.cover-text :deep(li strong) {
  color: var(--color-ink-950);
}

.cover-seal {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.seal-ring {
  width: 240px;
  height: 240px;
  border-radius: 9999px;
  border: 3px solid var(--color-ink-700);
  outline: 1px solid var(--color-ink-700);
  outline-offset: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--color-ink-700);
}

.seal-number {
  font-family: var(--font-serif);
  font-size: 64px;
  font-weight: 600;
  line-height: 1;
}

.seal-label {
  font-size: 20px;
  font-weight: 500;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin-top: 8px;
}

.seal-hash {
  font-family: var(--font-mono);
  font-size: 18px;
  color: var(--color-ledger-600);
}
</style>
