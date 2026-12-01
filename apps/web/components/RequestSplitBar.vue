<script setup lang="ts">
// T03: how HAProxy split the probe requests between the web instances (FR-011).
const props = defineProps<{ sequence: string[]; total: number }>();

const counts = computed(() => {
  const result = new Map<string, number>();
  for (const name of props.sequence) result.set(name, (result.get(name) ?? 0) + 1);
  return [...result.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([name, count]) => ({ name, count, tone: instanceTone(name) }));
});

const marks = computed(() =>
  Array.from({ length: props.total }, (_, position) => {
    const name = props.sequence[position] ?? null;
    return { position: position + 1, name, tone: instanceTone(name), short: name ? name.replace(/^.*-/, '') : '' };
  }),
);

const TONE_BG = { a: 'bg-(--instance-a)', b: 'bg-(--instance-b)', other: 'bg-(--instance-other)' } as const;
</script>

<template>
  <div class="space-y-3" data-testid="request-split-bar">
    <div
      class="flex h-10 overflow-hidden rounded-md border border-default bg-muted"
      role="img"
      :aria-label="counts.map((item) => `${item.name}: ${item.count} de ${total}`).join(', ') || 'Nenhuma requisição ainda'"
    >
      <div
        v-for="item in counts"
        :key="item.name"
        class="flex items-center justify-center font-mono text-sm font-medium text-(--instance-ink) transition-[width] duration-200"
        :class="TONE_BG[item.tone]"
        :style="{ width: `${(item.count / total) * 100}%` }"
        :data-instance="item.name"
      >
        <span class="truncate px-2">{{ item.name }} · {{ item.count }}</span>
      </div>
    </div>

    <ol class="grid grid-cols-10 gap-1.5" aria-label="Ordem das respostas">
      <li
        v-for="mark in marks"
        :key="mark.position"
        class="flex h-12 flex-col items-center justify-center rounded-md border text-xs tabular"
        :class="mark.name ? [TONE_BG[mark.tone], 'border-transparent text-(--instance-ink)'] : 'border-dashed border-accented text-muted'"
        :aria-label="mark.name ? `Requisição ${mark.position}: ${mark.name}` : `Requisição ${mark.position}: aguardando`"
        :data-instance="mark.name ?? undefined"
      >
        <span>{{ mark.position }}</span>
        <span class="font-mono text-sm font-semibold">{{ mark.short || '·' }}</span>
      </li>
    </ol>

    <ul class="flex flex-wrap gap-x-5 gap-y-1 text-sm">
      <li v-for="item in counts" :key="item.name" class="flex items-center gap-2">
        <span class="size-3 rounded-sm" :class="TONE_BG[item.tone]" aria-hidden="true" />
        <span>{{ item.name }}: <strong class="tabular">{{ item.count }}</strong> {{ item.count === 1 ? 'requisição' : 'requisições' }}</span>
      </li>
    </ul>
  </div>
</template>
