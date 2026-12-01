<script setup lang="ts">
// Rendered after the page in the layout: during SSR it waits for the page fetches,
// so the first HTML already says which web instance and node answered (RF07).
await waitForServedByFetches();
const servedBy = useServedBy();
</script>

<template>
  <div class="fixed bottom-4 right-4 z-50 rounded-lg bg-default/90 p-2 shadow-lg ring ring-default">
    <ServedByBadge :served-by="servedBy.servedBy" :node-id="servedBy.nodeId" :fallback="servedBy.fallback" />
  </div>
</template>
