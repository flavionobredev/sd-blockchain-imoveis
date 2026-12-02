<script setup lang="ts">
// Sequence diagram of a write (decision D-W1): the coordinator persists the block
// only after the first replica ack; with no ack in 2 s it discards it and answers 503.
import { computed } from 'vue';

type Variant = 'ack' | 'timeout';

const props = withDefaults(defineProps<{ variant?: Variant; step?: number }>(), { variant: 'ack', step: undefined });

const LANES = [
  { id: 'web', label: 'Web (BFF)', x: 130 },
  { id: 'coordinator', label: 'Coordenador', x: 450 },
  { id: 'replica-1', label: 'Réplica 1', x: 770 },
  { id: 'replica-2', label: 'Réplica 2', x: 1040 },
] as const;

type LaneId = (typeof LANES)[number]['id'];

interface Message {
  kind: 'message';
  from: LaneId;
  to: LaneId[];
  label: string;
  reply?: boolean;
  tone?: 'valid' | 'tampered';
}

interface Note {
  kind: 'note';
  on: LaneId;
  label: string;
  tone?: 'valid' | 'tampered';
}

type Step = Message | Note;

const ACK_STEPS: Step[] = [
  { kind: 'message', from: 'web', to: ['coordinator'], label: 'POST /properties' },
  { kind: 'note', on: 'coordinator', label: 'mutex + proposeBlock (só na memória)' },
  { kind: 'message', from: 'coordinator', to: ['replica-1', 'replica-2'], label: 'POST /internal/blocks' },
  { kind: 'message', from: 'replica-1', to: ['coordinator'], label: '1º ack em até 2 s', reply: true, tone: 'valid' },
  { kind: 'note', on: 'coordinator', label: 'grava chain.json (.tmp + rename)' },
  { kind: 'message', from: 'coordinator', to: ['web'], label: '201 bloco confirmado', reply: true, tone: 'valid' },
];

const TIMEOUT_STEPS: Step[] = [
  ACK_STEPS[0]!,
  ACK_STEPS[1]!,
  ACK_STEPS[2]!,
  { kind: 'note', on: 'coordinator', label: '2 s sem nenhum ack', tone: 'tampered' },
  { kind: 'note', on: 'coordinator', label: 'descarta o bloco (disco intacto)', tone: 'tampered' },
  { kind: 'message', from: 'coordinator', to: ['web'], label: '503 NO_REPLICA_ACK', reply: true, tone: 'tampered' },
];

const TOP = 56;
const ROW = 52;
const HEIGHT = TOP + ROW * 6 + 24;

const COLORS = { neutral: '#111d39', valid: '#006045', tampered: '#c70036' } as const;

function laneX(id: LaneId): number {
  return LANES.find((lane) => lane.id === id)!.x;
}

const rows = computed(() =>
  (props.variant === 'ack' ? ACK_STEPS : TIMEOUT_STEPS).map((step, index) => ({
    step,
    y: TOP + ROW * index + 38,
    number: index + 1,
    visible: props.step === undefined || index < props.step,
    color: COLORS[step.tone ?? 'neutral'],
  })),
);
</script>

<template>
  <svg
    class="write-sequence"
    :viewBox="`0 0 1168 ${HEIGHT}`"
    width="1168"
    :height="HEIGHT"
    role="img"
    :aria-label="variant === 'ack' ? 'Escrita confirmada após o primeiro ack' : 'Escrita recusada sem ack em 2 segundos'"
    :data-variant="variant"
  >
    <defs>
      <marker
        v-for="(color, tone) in COLORS"
        :id="`ws-arrow-${tone}`"
        :key="tone"
        viewBox="0 0 10 10"
        refX="9"
        refY="5"
        markerWidth="8"
        markerHeight="8"
        orient="auto-start-reverse"
      >
        <path d="M0,0 L10,5 L0,10 z" :fill="color" />
      </marker>
    </defs>

    <g v-for="lane in LANES" :key="lane.id">
      <rect :x="lane.x - 100" y="0" width="200" height="44" rx="8" fill="#fff" stroke="#254483" stroke-width="2" />
      <text :x="lane.x" y="29" text-anchor="middle" class="t-lane" fill="#111d39">{{ lane.label }}</text>
      <line :x1="lane.x" y1="44" :x2="lane.x" :y2="HEIGHT" stroke="#bdbdb7" stroke-width="2" stroke-dasharray="4 6" />
    </g>

    <g v-for="row in rows" :key="row.number" :opacity="row.visible ? 1 : 0" :data-step="row.number">
      <circle cx="24" :cy="row.y - 6" r="15" fill="#254483" />
      <text x="24" :y="row.y" text-anchor="middle" class="t-num" fill="#fbfaf7">{{ row.number }}</text>

      <template v-if="row.step.kind === 'message'">
        <line
          v-for="target in row.step.to"
          :key="target"
          :x1="laneX(row.step.from)"
          :y1="row.y"
          :x2="laneX(target) + (laneX(target) > laneX(row.step.from) ? -4 : 4)"
          :y2="row.y"
          :stroke="row.color"
          stroke-width="2.5"
          :stroke-dasharray="row.step.reply ? '8 6' : undefined"
          :marker-end="`url(#ws-arrow-${row.step.tone ?? 'neutral'})`"
        />
        <text
          :x="(laneX(row.step.from) + laneX(row.step.to[0]!)) / 2"
          :y="row.y - 10"
          text-anchor="middle"
          :class="row.step.tone ? 't-msg t-strong' : 't-msg'"
          :fill="row.color"
        >{{ row.step.label }}</text>
      </template>

      <template v-else>
        <rect
          :x="laneX(row.step.on) - 180"
          :y="row.y - 30"
          width="360"
          height="38"
          rx="6"
          :fill="row.step.tone === 'tampered' ? '#fdf0f3' : '#f5f4ef'"
          :stroke="row.color"
          stroke-width="1.5"
        />
        <text :x="laneX(row.step.on)" :y="row.y - 5" text-anchor="middle" class="t-note" :fill="row.color">{{ row.step.label }}</text>
      </template>
    </g>
  </svg>
</template>

<style scoped>
.write-sequence {
  display: block;
  max-width: 100%;
  height: auto;
  font-family: 'IBM Plex Sans', ui-sans-serif, system-ui, sans-serif;
}
.t-lane { font-size: 20px; font-weight: 600; }
.t-num { font-size: 16px; font-weight: 600; }
.t-msg { font-size: 18px; font-weight: 500; font-family: 'IBM Plex Mono', ui-monospace, monospace; }
.t-strong { font-weight: 600; }
.t-note { font-size: 18px; }
</style>
