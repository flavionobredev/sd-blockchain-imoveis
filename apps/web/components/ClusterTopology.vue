<script setup lang="ts">
// Figure 1 of the assignment, alive (FR-010, Q5): HAProxy -> web instances -> coordinator -> replicas.
// Node states come from the cluster status; web instances only from what this page knows
// (who rendered it and the last load-balancer probe). No new route, no library.
import type { NodeView } from '#shared/types/api';

const props = defineProps<{ nodes: NodeView[]; servedBy: string; probeSequence: string[] }>();

type WebState = 'served' | 'seen' | 'missing' | 'unknown';
type LineState = 'valid' | 'tampered' | 'offline' | 'missing' | 'unknown';

const webs = computed(() => {
  const seen = new Set(props.probeSequence);
  const names = [...new Set(['WEB-01', 'WEB-02', ...seen])].sort().slice(0, 2);
  return names.map((name, column) => {
    let state: WebState = 'unknown';
    if (seen.has(name)) state = 'seen';
    else if (props.probeSequence.length > 0) state = 'missing';
    if (name === props.servedBy && state !== 'missing') state = 'served';
    return { name, state, x: column === 0 ? 25 : 75 };
  });
});

const coordinator = computed(() => props.nodes.find((node) => nodeRole(node) === 'coordinator') ?? null);
const replicas = computed(() =>
  props.nodes.filter((node) => nodeRole(node) === 'replica').slice(0, 2).map((node, column) => ({ node, x: column === 0 ? 25 : 75 })),
);

const WEB_LABEL: Record<WebState, string> = {
  served: 'Atendeu esta página',
  seen: 'Respondeu na sondagem',
  missing: 'Sem resposta na sondagem',
  unknown: 'Aguardando sondagem',
};

const NODE_LABEL = { valid: 'Íntegro', tampered: 'Adulterado', offline: 'Fora do ar' } as const;

function nodeState(node: NodeView | null): 'valid' | 'tampered' | 'offline' {
  return node ? nodeVisualState(node) : 'offline';
}

const lines = computed(() => {
  const result: { key: string; x1: number; y1: number; x2: number; y2: number; state: LineState }[] = [];
  for (const web of webs.value) {
    result.push({ key: `lb-${web.name}`, x1: 50, y1: 12.5, x2: web.x, y2: 37.5, state: web.state === 'missing' ? 'missing' : web.state === 'unknown' ? 'unknown' : 'valid' });
    result.push({ key: `${web.name}-coord`, x1: web.x, y1: 37.5, x2: 50, y2: 62.5, state: nodeState(coordinator.value) });
  }
  for (const replica of replicas.value) {
    result.push({ key: `coord-${replica.node.nodeId}`, x1: 50, y1: 62.5, x2: replica.x, y2: 87.5, state: nodeState(replica.node) });
  }
  return result;
});

const LINE_CLASS: Record<LineState, string> = {
  valid: 'stroke-(--ui-border-accented)',
  unknown: 'stroke-(--ui-border-accented)',
  tampered: 'stroke-(--ui-error)',
  offline: 'stroke-(--ui-error)',
  missing: 'stroke-(--ui-warning)',
};

const BOX_STATE_CLASS = {
  valid: 'border-success/60',
  tampered: 'border-error bg-error/8',
  offline: 'border-dashed border-error/70',
} as const;
</script>

<template>
  <section class="border-t border-default pt-6" aria-labelledby="topology-title" data-testid="cluster-topology">
    <h2 id="topology-title" class="font-serif text-xl font-semibold text-highlighted">Topologia do cluster</h2>
    <p class="text-sm text-muted">O caminho de uma requisição, do balanceador até os nós que guardam a cadeia.</p>

    <div class="relative mt-4 grid h-[26rem] grid-rows-4">
      <svg class="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <line
          v-for="line in lines"
          :key="line.key"
          :x1="line.x1"
          :y1="line.y1"
          :x2="line.x2"
          :y2="line.y2"
          :class="LINE_CLASS[line.state]"
          :stroke-dasharray="['offline', 'missing', 'unknown'].includes(line.state) ? '6 5' : undefined"
          stroke-width="2"
          vector-effect="non-scaling-stroke"
          :data-state="line.state"
        />
      </svg>

      <!-- Tier 1: load balancer -->
      <div class="relative flex items-center justify-center">
        <div class="flex w-[40%] max-w-72 items-center gap-3 rounded-lg border-2 border-primary bg-default px-4 py-2.5">
          <UIcon name="i-lucide-split" class="size-5 shrink-0 text-primary" />
          <div class="min-w-0">
            <p class="font-semibold text-highlighted">HAProxy <span class="font-mono font-normal text-muted">:8080</span></p>
            <p class="text-sm text-muted">Round Robin</p>
          </div>
        </div>
      </div>

      <!-- Tier 2: web instances (stateless) -->
      <div class="relative">
        <div
          v-for="web in webs"
          :key="web.name"
          class="absolute top-1/2 flex w-[40%] max-w-72 -translate-x-1/2 -translate-y-1/2 items-center gap-3 rounded-lg border-2 bg-default px-4 py-2.5"
          :class="{
            'border-(--instance-a)': web.state !== 'missing' && instanceTone(web.name) === 'a',
            'border-(--instance-b)': web.state !== 'missing' && instanceTone(web.name) === 'b',
            'border-default': web.state !== 'missing' && instanceTone(web.name) === 'other',
            'border-dashed border-warning': web.state === 'missing',
          }"
          :style="{ left: `${web.x}%` }"
          :data-state="web.state"
          :data-testid="`topology-web-${web.name}`"
        >
          <span
            class="size-3 shrink-0 rounded-full"
            :class="instanceTone(web.name) === 'a' ? 'bg-(--instance-a)' : instanceTone(web.name) === 'b' ? 'bg-(--instance-b)' : 'bg-(--instance-other)'"
            aria-hidden="true"
          />
          <div class="min-w-0">
            <p class="font-mono font-semibold text-highlighted">{{ web.name }}</p>
            <p class="flex items-center gap-1 text-sm" :class="web.state === 'missing' ? 'text-warning' : 'text-muted'">
              <UIcon v-if="web.state === 'missing'" name="i-lucide-triangle-alert" class="size-4" />
              {{ WEB_LABEL[web.state] }}
            </p>
          </div>
        </div>
      </div>

      <!-- Tier 3: coordinator -->
      <div class="relative flex items-center justify-center">
        <div
          class="flex w-[40%] max-w-72 items-center gap-3 rounded-lg border-2 bg-default px-4 py-2.5"
          :class="BOX_STATE_CLASS[nodeState(coordinator)]"
          :data-state="nodeState(coordinator)"
          data-testid="topology-coordinator"
        >
          <UIcon name="i-lucide-stamp" class="size-5 shrink-0 text-primary" />
          <div class="min-w-0">
            <p class="font-semibold text-highlighted">Coordenador <span class="font-mono text-sm font-normal text-muted">{{ coordinator?.nodeId ?? 'coordinator' }}</span></p>
            <p class="flex items-center gap-1 text-sm" :class="nodeState(coordinator) === 'valid' ? 'text-success' : 'text-error'">
              <UIcon :name="stateIcon(nodeState(coordinator))" class="size-4" />
              {{ NODE_LABEL[nodeState(coordinator)] }}<template v-if="nodeState(coordinator) === 'offline'"> · escritas bloqueadas</template>
            </p>
          </div>
        </div>
      </div>

      <!-- Tier 4: replicas -->
      <div class="relative">
        <div
          v-for="replica in replicas"
          :key="replica.node.nodeId"
          class="absolute top-1/2 flex w-[40%] max-w-72 -translate-x-1/2 -translate-y-1/2 items-center gap-3 rounded-lg border-2 bg-default px-4 py-2.5"
          :class="BOX_STATE_CLASS[nodeState(replica.node)]"
          :style="{ left: `${replica.x}%` }"
          :data-state="nodeState(replica.node)"
          :data-testid="`topology-${replica.node.nodeId}`"
        >
          <UIcon name="i-lucide-book-copy" class="size-5 shrink-0 text-highlighted" />
          <div class="min-w-0">
            <p class="font-semibold text-highlighted">Réplica <span class="font-mono text-sm font-normal text-muted">{{ replica.node.nodeId }}</span></p>
            <p class="flex items-center gap-1 text-sm" :class="nodeState(replica.node) === 'valid' ? 'text-success' : 'text-error'">
              <UIcon :name="stateIcon(nodeState(replica.node))" class="size-4" />
              {{ NODE_LABEL[nodeState(replica.node)] }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
