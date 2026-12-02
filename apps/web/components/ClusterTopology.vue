<script setup lang="ts">
// Figure 1 of the assignment, alive (FR-010, Q5): HAProxy -> web instances -> coordinator -> replicas.
// Node states come from the cluster status; web instances only from what this page knows
// (who rendered it and the last load-balancer probe). No new route, no library.
import type { NodeView } from '#shared/types/api';

const props = defineProps<{ nodes: NodeView[]; servedBy: string; probeSequence: string[] }>();

type WebState = 'served' | 'seen' | 'missing' | 'unknown';
/**
 * A connector between two boxes, drawn from the sender to the receiver.
 * - active:   healthy path that served this page -> accent flow
 * - valid:    healthy link -> calm emerald flow
 * - idle:     not observed yet (web instance before the probe) -> static base line only
 * - tampered: receiver holds a tampered chain -> static amber warning dashes
 * - offline:  receiver (or the sender upstream) is down -> static broken rose dashes
 */
type LinkState = 'active' | 'valid' | 'idle' | 'tampered' | 'offline';
interface TopologyLink { key: string; x1: number; y1: number; x2: number; y2: number; state: LinkState }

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

function nodeLink(state: 'valid' | 'tampered' | 'offline'): LinkState {
  return state === 'valid' ? 'valid' : state;
}

const links = computed<TopologyLink[]>(() => {
  const result: TopologyLink[] = [];
  const coordinatorState = nodeState(coordinator.value);
  for (const web of webs.value) {
    const webLink: LinkState = web.state === 'missing' ? 'offline' : web.state === 'unknown' ? 'idle' : web.state === 'served' ? 'active' : 'valid';
    result.push({ key: `lb-${web.name}`, x1: 50, y1: 12.5, x2: web.x, y2: 37.5, state: webLink });
    // A web instance that is down cannot reach the coordinator either.
    let toCoordinator: LinkState = nodeLink(coordinatorState);
    if (webLink === 'offline') toCoordinator = 'offline';
    else if (webLink === 'idle' && toCoordinator === 'valid') toCoordinator = 'idle';
    else if (webLink === 'active' && toCoordinator === 'valid') toCoordinator = 'active';
    result.push({ key: `${web.name}-coord`, x1: web.x, y1: 37.5, x2: 50, y2: 62.5, state: toCoordinator });
  }
  for (const replica of replicas.value) {
    // Replication flows from the coordinator: with it down (T10) no block reaches the replicas.
    const state: LinkState = coordinatorState === 'offline' ? 'offline' : nodeLink(nodeState(replica.node));
    result.push({ key: `coord-${replica.node.nodeId}`, x1: 50, y1: 62.5, x2: replica.x, y2: 87.5, state });
  }
  return result;
});

const FLOWING: ReadonlySet<LinkState> = new Set(['active', 'valid']);

const BOX_STATE_CLASS = {
  valid: 'border-success/60',
  // Opaque tint: the connectors run behind the boxes and must not show through.
  tampered: 'border-error bg-[color-mix(in_oklab,var(--ui-error)_8%,var(--ui-bg))]',
  offline: 'border-dashed border-error/70',
} as const;
</script>

<template>
  <section class="border-t border-default pt-6" aria-labelledby="topology-title" data-testid="cluster-topology">
    <h2 id="topology-title" class="font-serif text-xl font-semibold text-highlighted">Topologia do cluster</h2>
    <p class="text-sm text-muted">O caminho de uma requisição, do balanceador até os nós que guardam a cadeia.</p>

    <div class="relative mt-4 grid h-[26rem] grid-rows-4">
      <svg class="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <!-- non-scaling-stroke keeps widths and dash lengths in screen pixels despite the stretched viewBox. -->
        <g
          v-for="link in links"
          :key="link.key"
          class="topology-link"
          :data-link="link.key"
          :data-state="link.state"
          :data-flow="FLOWING.has(link.state) ? 'flowing' : 'paused'"
          data-testid="topology-link"
        >
          <line
            class="topology-base"
            :x1="link.x1"
            :y1="link.y1"
            :x2="link.x2"
            :y2="link.y2"
            vector-effect="non-scaling-stroke"
          />
          <line
            v-if="FLOWING.has(link.state)"
            class="topology-flow"
            :x1="link.x1"
            :y1="link.y1"
            :x2="link.x2"
            :y2="link.y2"
            vector-effect="non-scaling-stroke"
          />
        </g>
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

<style scoped>
/* Communication flow on the architecture connectors (spec 005, follow-up to Q5).
   A static base line always shows the structure; healthy links carry dashes moving
   from sender to receiver. Failed links freeze into broken dashes. */
.topology-base {
  stroke: var(--ui-border-accented);
  stroke-width: 2px;
  stroke-linecap: round;
}

.topology-flow {
  stroke: var(--ui-success);
  stroke-width: 2.5px;
  stroke-linecap: round;
  stroke-dasharray: 8 12;
  opacity: 0.8;
  animation: topology-flow 2.2s linear infinite;
}

.topology-link[data-state='active'] .topology-base {
  stroke: color-mix(in oklab, var(--ui-primary) 35%, transparent);
}

.topology-link[data-state='active'] .topology-flow {
  stroke: var(--ui-primary);
  stroke-width: 3px;
  opacity: 1;
  animation-duration: 1.6s;
}

.topology-link[data-state='idle'] .topology-base {
  stroke-dasharray: 3 6;
}

.topology-link[data-state='tampered'] .topology-base {
  stroke: var(--ui-warning);
  stroke-width: 2.5px;
  stroke-dasharray: 12 6 3 6;
}

.topology-link[data-state='offline'] .topology-base {
  stroke: color-mix(in oklab, var(--ui-error) 70%, transparent);
  stroke-width: 2px;
  stroke-dasharray: 8 8;
}

/* One full dash period (8 + 12) per loop keeps the motion seamless. */
@keyframes topology-flow {
  from {
    stroke-dashoffset: 0;
  }
  to {
    stroke-dashoffset: -20;
  }
}

@media (prefers-reduced-motion: reduce) {
  .topology-flow {
    animation: none;
  }
}
</style>
