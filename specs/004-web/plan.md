# Plano de implementação: 004 — Web (Nuxt 4 SSR + Nuxt UI)

**Branch**: `feat/004-web` (a partir de `main`, após aprovação deste PR de docs) | **Data**: 2026-11-30 | **Spec**: [spec.md](./spec.md)

## Resumo

Transformar `apps/web` na aplicação do enunciado. O servidor Nitro vira um BFF fino (`server/api/*`) sobre a API da 003, com três padrões: **escrita** só no coordenador, **leitura** com fallback em ordem e **status** em paralelo. As páginas SSR (`/`, `/properties/[propertyId]`, `/blockchain`, `/cluster`) usam componentes padrão do Nuxt UI v4, e um badge global mostra a instância web e o nó que responderam (RF07). Também entram a correção de DNS do HAProxy, as variáveis novas no Compose e testes unit + integration, com um smoke e2e no Docker.

## Verificação da constituição

| Princípio | Como esta spec atende |
|-----------|------------------------|
| I. Fidelidade ao enunciado | RF01–RF08 e RD08 cobertos; telas da seção 7; T01–T10 demonstráveis pela tela |
| II. Simplicidade | BFF com `fetch` nativo e funções puras; sem Pinia, sem store, sem cache; componentes prontos do Nuxt UI |
| III. TypeScript | Todo o `apps/web` em TS; tipos de domínio importados (só tipos) de `@sd/chain-core` |
| IV. Regra de réplica | A web não decide quórum: só repassa os 503 do coordenador e mostra `writesAvailable` no painel |
| V. Testes | Declarados (D-T1): unit + integration no `pnpm test`; smoke e2e no Docker |
| VI. pt-BR | Telas, avisos e `message` em pt-BR; specs em pt-BR |
| VII. Código em inglês | Rotas `/api/properties`, `/api/cluster/status`, componentes, composables, códigos de erro e testes em inglês |
| VIII. Rede Docker | `NUXT_NODE_COORDINATOR_URL` e `NUXT_NODE_REPLICA_URLS` com nomes de serviço; navegador só no `:8080` |
| IX. Sem segredos | Só variáveis de configuração |

**Gate**: Q1–Q5 resolvidas em 2026-11-30 (propostas aceitas); aprovado para implementação.

## Contexto técnico

| Item | Valor |
|------|-------|
| Runtime | Node **24** (`.nvmrc`), `node:24-alpine` |
| Framework | Nuxt 4 (SSR, preset `node-server`), Nuxt UI v4, Tailwind v4 (já configurados) |
| Estrutura | A atual do `apps/web` na raiz do pacote (`pages/`, `server/`, `app.vue`); adicionamos `layouts/`, `components/`, `composables/`, `shared/` |
| HTTP para os nós | `fetch` nativo com `AbortSignal.timeout(ms)` em `server/utils/node-client.ts` |
| Tipos | `@sd/chain-core` como devDependency `workspace:*`, apenas `import type` (nada no bundle) |
| Testes | Vitest 3 com `projects`: `unit` (ambiente `node`, e `nuxt` para componentes via `@nuxt/test-utils`) e `integration` (`@nuxt/test-utils/e2e` com `setup({ server: true })`) |
| Smoke e2e | `scripts/smoke-web.mjs` (Node 24, `fetch` + `child_process` para `docker compose`) |
| Restrições | Sem CI, sem Playwright, sem store global, sem cache de dados |

## Projeto técnico

### Configuração (`nuxt.config.ts`)

```ts
runtimeConfig: {
  serverName: 'WEB-LOCAL',
  nodeCoordinatorUrl: 'http://node-coordinator:3000',
  nodeReplicaUrls: '',          // "http://node-replica-1:3000,http://node-replica-2:3000"
  nodeReadTimeoutMs: 1500,
  nodeWriteTimeoutMs: 5000,
  nodeStatusTimeoutMs: 1000,
}
```

Tudo sobrescrito em runtime por `NUXT_*` (lição do PR #2: nada de `process.env` no config). Nada vai para `public`: o navegador não conhece os nós.

### Módulos do servidor (`server/utils/`)

| Arquivo | Responsabilidade (funções puras sempre que possível) |
|---------|------------------------------------------------------|
| `node-registry.ts` | `buildNodeTargets(config) → NodeTarget[]` (`coordinator`, `replica-1`, …); `getNodeTargets(event)`; `findNodeTarget(targets, nodeId)` |
| `node-client.ts` | `callNode(target, path, { method, body, timeoutMs, fetchImpl? })` → `{ ok: true, status, body, nodeId } \| { ok: false, kind: 'network' \| 'timeout', message }`; lê `X-Node-Id` |
| `read-with-fallback.ts` | `readWithFallback(targets, path, options)` → primeira resposta 2xx/4xx, ou `NO_NODE_AVAILABLE`; marca `fallback` |
| `cluster-status.ts` | `fetchClusterStatus(targets, options)` (paralelo, `Promise.allSettled`) e `summarize(nodes)` (puro) |
| `bff-error.ts` | `BFF_ERROR_MESSAGES`, `toBffError(result, meta)`, `sendBff(event, status, payload)` — monta `{ data, meta }` e `{ code, message, meta }`, e define `X-Node-Id` |
| `server-name.ts` | já existe (`getServerName`) |

`fetchImpl` injetável deixa os unit tests sem rede. Nos testes de integração, os nós falsos são servidores HTTP reais.

### Rotas (`server/api/`)

```text
server/api/
├── health.get.ts                 # já existe
├── instance.get.ts               # já existe
├── properties/
│   ├── index.get.ts              # readWithFallback('/properties')
│   ├── index.post.ts             # coordenador, timeout de escrita
│   ├── [propertyId].get.ts       # readWithFallback('/properties/:id')
│   └── [propertyId]/transfers.post.ts
├── blocks.get.ts                 # ?node= → nó específico; senão fallback
└── cluster/status.get.ts         # fetchClusterStatus
```

Exemplo do padrão de escrita:

```ts
export default defineEventHandler(async (event) => {
  const [coordinator] = getNodeTargets(event);
  const body = await readBody(event).catch(() => null);
  if (!body || typeof body !== 'object') return sendBffError(event, 400, 'INVALID_DATA');
  const result = await callNode(coordinator, '/properties', { method: 'POST', body, timeoutMs: writeTimeout(event) });
  if (!result.ok) return sendBffError(event, 503, 'COORDINATOR_UNAVAILABLE');
  return sendNodeResult(event, result); // mesmo status; { data, meta } ou { code, message, meta }
});
```

### Mensagens do BFF (pt-BR)

| `code` | HTTP | `message` |
|--------|------|-----------|
| `COORDINATOR_UNAVAILABLE` | 503 | "Coordenador indisponível: escritas bloqueadas" |
| `NO_NODE_AVAILABLE` | 503 | "Nenhum nó da blockchain está disponível" |
| `UNKNOWN_NODE` | 400 | "Nó desconhecido: {nodeId}" |
| `INVALID_DATA` | 400 | "O corpo da requisição não é um JSON válido" |

Os códigos do nó (`DUPLICATE_PROPERTY`, `PROPERTY_NOT_FOUND`, `SAME_OWNER`, `INVALID_DATA`, `NO_REPLICA_ACK`, `CHAIN_INVALID`, `NOT_COORDINATOR`) passam com a `message` original.

### Front-end

```text
apps/web/
├── app.vue                        # <UApp><NuxtLayout><NuxtPage/></NuxtLayout></UApp>
├── layouts/default.vue            # header + nav + ServedByBadge
├── pages/
│   ├── index.vue                  # PropertiesTable + RegisterPropertyModal
│   ├── properties/[propertyId].vue# PropertyHistory + TransferForm
│   ├── blockchain.vue             # NodeSelect + BlockList
│   └── cluster.vue                # ClusterSummary + NodeCard ×3 + LoadBalancerProbe
├── components/
│   ├── ServedByBadge.vue          # RF07
│   ├── PropertiesTable.vue
│   ├── RegisterPropertyModal.vue
│   ├── PropertyHistory.vue
│   ├── TransferForm.vue
│   ├── BlockList.vue
│   ├── NodeCard.vue               # RF06/RF08
│   ├── ClusterSummary.vue
│   └── LoadBalancerProbe.vue      # "Disparar 10 requisições" (T03)
├── composables/
│   ├── useApi.ts                  # $fetch/useFetch + atualiza o estado do badge a partir de meta
│   └── useServedBy.ts             # useState('served-by') com { servedBy, nodeId, fallback }
└── shared/types/api.ts            # ResponseMeta, NodeView, ClusterStatus, BffError (usado no server e no app)
```

- `useApi` usa `useFetch` no SSR das páginas e `$fetch` nas ações (submit, botões); em toda resposta atualiza `useServedBy`.
- Erros do BFF viram `UAlert` (no modal/form) ou toast (`useToast`), sempre com a `message` em pt-BR.
- `/cluster` faz `refresh()` a cada 5 s com `useIntervalFn` simples (`setInterval` em `onMounted`, limpo em `onBeforeUnmount`), com `USwitch` "Atualizar automaticamente" (Q3).
- `LoadBalancerProbe`: 10 × `$fetch('/api/instance')` em sequência pelo `:8080`, com contagem por `serverName`.
- Componentes Nuxt UI usados: `UApp`, `UHeader`/`UNavigationMenu` (ou um header simples), `UTable`, `UModal`, `UForm`, `UFormField`, `UInput`, `UButton`, `UBadge`, `UCard`, `UAlert`, `USelect`, `USwitch`, toasts. Sem CSS próprio além do mínimo (D-V1).

### Infra

```cfg
resolvers docker
    nameserver dns 127.0.0.11:53
    resolve_retries 3
    timeout resolve 1s
    timeout retry   1s
    hold valid      10s

backend web_backends
    ...
    default-server inter 1s fall 2 rise 2 resolvers docker init-addr last,libc,none
    server web01 web-01:3000 check
    server web02 web-02:3000 check
```

- `docker-compose.yml`: `NUXT_NODE_REPLICA_URLS` nos webs; `depends_on` dos webs passa a `node-coordinator: service_started` (o web precisa subir mesmo com o coordenador fora no T10).
- `apps/web/Dockerfile`: sem mudança (só tipos da core; o build não precisa do `dist` dela). Se o `nuxt build` reclamar da resolução de tipos, usar `pnpm --filter "@sd/web..." build`.

## Testes (D-T1)

### Pirâmide

| Camada | O que cobre | Dublês | Tempo-alvo |
|--------|-------------|--------|------------|
| **unit** (~20) | `node-registry`, `node-client` (timeout, rede, `X-Node-Id`) com `fetchImpl` falso, `readWithFallback` (ordem, critérios, `NO_NODE_AVAILABLE`), `summarize` (`writesAvailable`/`readsAvailable`), `toBffError`; componentes `ServedByBadge`, `NodeCard`, `ClusterSummary` com `mountSuspended` | `fetch` falso | < 2 s |
| **integration** (~15) | O BFF Nuxt real (`setup({ server: true, env })`) contra 3 nós falsos (`test/support/fake-node.ts`: `node:http` com estado em memória e modos `online`, `offline`, `slow`, `chainInvalid`, `noReplicaAck`); rotas de imóveis, blocos e cluster; SSR das páginas com o badge | nós falsos via HTTP | < 60 s (inclui o build do Nuxt de teste) |
| **e2e/smoke** | `scripts/smoke-web.mjs` contra o Compose real pelo `:8080`: T01, T02, T03 (10 requisições, as duas instâncias aparecem), T04 (`stop web-01` → só `WEB-02`, depois `start`), T05, T06, T07, T08 (`tamper-replica.sh` + `/api/cluster/status` + restart), T09, T10 | nenhum | ~2–3 min |

Os nós falsos guardam os endereços em que escutam e são passados ao Nuxt por `NUXT_NODE_COORDINATOR_URL`/`NUXT_NODE_REPLICA_URLS` (em teste, `127.0.0.1` é aceitável, porque a § VIII vale para o cluster). Para mudar o comportamento entre testes, o nó falso expõe um controle em memória (sem reiniciar o Nuxt).

### Estrutura

```text
apps/web/
├── vitest.config.ts               # defineVitestConfig / projects: unit, integration
└── test/
    ├── unit/
    │   ├── node-registry.spec.ts
    │   ├── node-client.spec.ts
    │   ├── read-with-fallback.spec.ts
    │   ├── cluster-status.spec.ts
    │   ├── bff-error.spec.ts
    │   ├── server-name.spec.ts            # movido de tests/
    │   └── components/
    │       ├── served-by-badge.spec.ts
    │       ├── node-card.spec.ts
    │       └── cluster-summary.spec.ts
    ├── integration/
    │   ├── properties.spec.ts
    │   ├── writes-failures.spec.ts
    │   ├── reads-fallback.spec.ts
    │   ├── blocks.spec.ts
    │   ├── cluster.spec.ts
    │   └── pages.spec.ts
    └── support/
        └── fake-node.ts
scripts/smoke-web.mjs              # raiz do repo, ao lado de tamper-replica.sh
```

`tests/smoke.spec.ts` (placeholder da 001) é removido.

### Scripts

```json
// apps/web/package.json
{ "test": "vitest run", "test:unit": "vitest run --project unit", "test:integration": "vitest run --project integration", "typecheck": "nuxt typecheck" }
// package.json (raiz)
{ "smoke": "node scripts/smoke-web.mjs", "typecheck": "… && pnpm --filter @sd/web typecheck" }
```

`nuxt typecheck` precisa de `vue-tsc` como devDependency.

## Estrutura do repositório

### Documentação desta feature

```text
specs/004-web/
├── spec.md
├── plan.md      # este arquivo
└── tasks.md
```

## Fases de implementação

- **A — Setup**: dependências (`vue-tsc`, tipos da core), `runtimeConfig`, Vitest com projetos, mover/remover os testes da 001.
- **B — Fundação do BFF**: registro de nós, cliente, fallback, erros, status; testes unit.
- **C — Rotas do BFF (US1–US3, US5)**: imóveis, transferências, blocos, cluster; nós falsos e testes de integração.
- **D — Telas (US1–US6)**: layout, badge, páginas e componentes; testes de componentes e SSR.
- **E — Infra**: `haproxy.cfg` com `resolvers`, Compose, `.env.example`, README.
- **F — Smoke e validação**: `scripts/smoke-web.mjs`, `pnpm smoke` no notebook, PR com a saída dos testes.

## Riscos e mitigações

| Risco | Mitigação |
|-------|-----------|
| R1 — `@nuxt/test-utils/e2e` lento (build do Nuxt) | Um único `setup` por arquivo; poucos arquivos de integração; nós falsos com controle em memória para não reiniciar |
| R2 — Timeout de leitura curto demais no SSR | 1,5 s por nó, no pior caso ~4,5 s para 3 nós; o painel usa 1 s em paralelo |
| R3 — Badge RF07 errado após navegação no cliente | O badge sempre usa o `meta` da última resposta; o SSR inicializa o estado |
| R4 — `resolvers` com nome ainda inexistente no startup | `init-addr last,libc,none` deixa o HAProxy subir e marca o servidor DOWN até resolver |
| R5 — Smoke apaga ou suja os dados da demo | O script **não** roda `down -v`: usa IDs únicos (`SMOKE-<timestamp>-…`), restaura a réplica adulterada com restart e termina com `docker compose start` de tudo que parou |

## Complexidade

Sem desvios da constituição.
