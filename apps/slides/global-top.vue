<script setup lang="ts">
// Page number on every slide except the cover, to help the presenter jump around.
import { computed } from 'vue';
import { useNav } from '@slidev/client';

const { currentPage, currentLayout, total } = useNav();
const visible = computed(() => currentLayout.value !== 'cover');
</script>

<template>
  <div v-if="visible" class="page-number" aria-hidden="true">{{ currentPage }} / {{ total }}</div>
</template>

<style scoped>
.page-number {
  position: absolute;
  right: 28px;
  bottom: 14px;
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 16px;
  color: #6a7183;
}
</style>
