<script setup lang="ts">
// The 6-container cluster drawn like Figure 1 of the assignment:
// user -> HAProxy -> WEB-01/WEB-02 -> coordinator -> two replicas.
import { computed } from 'vue';

type Highlight = 'lb' | 'web' | 'nodes' | 'none';

const props = withDefaults(defineProps<{ highlight?: Highlight }>(), { highlight: 'none' });

function dim(group: Exclude<Highlight, 'none'>): number {
  return props.highlight === 'none' || props.highlight === group ? 1 : 0.3;
}

const opacity = computed(() => ({ lb: dim('lb'), web: dim('web'), nodes: dim('nodes') }));
</script>

<template>
  <svg
    class="cluster-diagram"
    viewBox="0 0 1168 500"
    width="1168"
    height="500"
    role="img"
    aria-label="Usuário, HAProxy, WEB-01 e WEB-02, nó coordenador e duas réplicas"
  >
    <defs>
      <marker id="cd-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="#515a6d" />
      </marker>
    </defs>

    <!-- links -->
    <g class="links" stroke="#515a6d" stroke-width="2" fill="none" marker-end="url(#cd-arrow)">
      <line x1="584" y1="44" x2="584" y2="82" :opacity="opacity.lb" />
      <line x1="560" y1="150" x2="285" y2="198" :opacity="opacity.lb" />
      <line x1="608" y1="150" x2="883" y2="198" :opacity="opacity.lb" />
      <line x1="285" y1="266" x2="530" y2="314" :opacity="opacity.web" />
      <line x1="883" y1="266" x2="638" y2="314" :opacity="opacity.web" />
      <line x1="530" y1="382" x2="285" y2="430" :opacity="opacity.nodes" />
      <line x1="638" y1="382" x2="883" y2="430" :opacity="opacity.nodes" />
    </g>
    <g class="links-alt" stroke="#6a7183" stroke-width="2" stroke-dasharray="7 7" fill="none" marker-end="url(#cd-arrow)">
      <line x1="150" y1="266" x2="150" y2="430" :opacity="opacity.web" />
      <line x1="1018" y1="266" x2="1018" y2="430" :opacity="opacity.web" />
    </g>
    <g class="link-labels t-label" fill="#515a6d">
      <text x="162" y="356" :opacity="opacity.web">leitura alternativa</text>
      <text x="1006" y="356" text-anchor="end" :opacity="opacity.web">leitura alternativa</text>
      <text x="584" y="420" text-anchor="middle" :opacity="opacity.nodes">replica blocos (HTTP/REST)</text>
      <text x="776" y="122" :opacity="opacity.lb">health check a cada 1 s</text>
    </g>

    <!-- user -->
    <g :opacity="opacity.lb">
      <rect x="484" y="0" width="200" height="44" rx="22" fill="#fff" stroke="#bdbdb7" stroke-width="1.5" />
      <text x="584" y="29" text-anchor="middle" class="t-user" fill="#111d39">Usuário</text>
    </g>

    <!-- HAProxy -->
    <g :opacity="opacity.lb" data-node="haproxy">
      <rect x="409" y="84" width="350" height="66" rx="8" fill="#fff" stroke="#111d39" stroke-width="2" />
      <text x="584" y="113" text-anchor="middle" class="t-title" fill="#111d39">HAProxy</text>
      <text x="584" y="138" text-anchor="middle" class="t-sub" fill="#515a6d">Round Robin · localhost:8080</text>
    </g>

    <!-- web instances -->
    <g :opacity="opacity.web" data-node="web-01">
      <rect x="120" y="200" width="330" height="66" rx="8" fill="#fff" stroke="#bdbdb7" stroke-width="1.5" />
      <rect x="120" y="200" width="8" height="66" rx="2" fill="#254483" />
      <text x="285" y="229" text-anchor="middle" class="t-title" fill="#254483">WEB-01</text>
      <text x="285" y="254" text-anchor="middle" class="t-sub" fill="#515a6d">Nuxt SSR + BFF, sem estado</text>
    </g>
    <g :opacity="opacity.web" data-node="web-02">
      <rect x="718" y="200" width="330" height="66" rx="8" fill="#fff" stroke="#bdbdb7" stroke-width="1.5" />
      <rect x="718" y="200" width="8" height="66" rx="2" fill="#007595" />
      <text x="883" y="229" text-anchor="middle" class="t-title" fill="#007595">WEB-02</text>
      <text x="883" y="254" text-anchor="middle" class="t-sub" fill="#515a6d">Nuxt SSR + BFF, sem estado</text>
    </g>

    <!-- blockchain nodes -->
    <g :opacity="opacity.nodes" data-node="coordinator">
      <rect x="384" y="316" width="400" height="66" rx="8" fill="#fff" stroke="#254483" stroke-width="2.5" />
      <text x="584" y="345" text-anchor="middle" class="t-title" fill="#111d39">Nó 01 · Coordenador</text>
      <text x="584" y="370" text-anchor="middle" class="t-sub" fill="#515a6d">ordena as escritas · chain-coordinator</text>
    </g>
    <g :opacity="opacity.nodes" data-node="replica-1">
      <rect x="120" y="432" width="330" height="66" rx="8" fill="#fff" stroke="#bdbdb7" stroke-width="1.5" />
      <text x="285" y="461" text-anchor="middle" class="t-title" fill="#111d39">Nó 02 · Réplica 1</text>
      <text x="285" y="486" text-anchor="middle" class="t-sub" fill="#515a6d">volume chain-replica-1</text>
    </g>
    <g :opacity="opacity.nodes" data-node="replica-2">
      <rect x="718" y="432" width="330" height="66" rx="8" fill="#fff" stroke="#bdbdb7" stroke-width="1.5" />
      <text x="883" y="461" text-anchor="middle" class="t-title" fill="#111d39">Nó 03 · Réplica 2</text>
      <text x="883" y="486" text-anchor="middle" class="t-sub" fill="#515a6d">volume chain-replica-2</text>
    </g>
  </svg>
</template>

<style scoped>
.cluster-diagram {
  display: block;
  overflow: visible;
  max-width: 100%;
  height: auto;
  font-family: 'IBM Plex Sans', ui-sans-serif, system-ui, sans-serif;
}
.t-title { font-size: 22px; font-weight: 600; }
.t-sub { font-size: 17px; }
.t-user { font-size: 19px; }
.t-label { font-size: 16px; }
</style>
