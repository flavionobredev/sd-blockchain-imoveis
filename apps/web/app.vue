<script setup lang="ts">
// Q3: the assignment title lives in the browser tab; the header carries the product name.
const ASSIGNMENT_TITLE = 'Cluster de Alta Disponibilidade com Armazenamento em Blockchain';
useHead({
  titleTemplate: (title) => (title ? `${title} · ${ASSIGNMENT_TITLE}` : ASSIGNMENT_TITLE),
});
</script>

<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
