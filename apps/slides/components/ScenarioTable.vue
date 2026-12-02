<script setup lang="ts">
// Recap of the mandatory scenarios T01–T10 with the expected result from the assignment.
defineProps<{ scenarios: { id: string; title: string; expected: string }[] }>();
</script>

<template>
  <table class="scenario-table">
    <thead>
      <tr>
        <th scope="col">Cenário</th>
        <th scope="col">O que fizemos</th>
        <th scope="col">Resultado esperado</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="scenario in scenarios" :key="scenario.id" data-state="valid">
        <td class="scenario-id">
          <lucide-circle-check class="check" aria-hidden="true" />
          {{ scenario.id }}
        </td>
        <td>{{ scenario.title }}</td>
        <td>{{ scenario.expected }}</td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
.scenario-table {
  font-size: 19px !important;
}

.scenario-table td,
.scenario-table th {
  padding: 5px 12px !important;
  line-height: 1.3;
}

.scenario-id {
  font-family: var(--font-mono);
  font-weight: 500;
  white-space: nowrap;
  color: var(--color-ink-700);
}

.check {
  color: var(--color-valid-light);
  vertical-align: -3px;
  margin-right: 4px;
}
</style>
