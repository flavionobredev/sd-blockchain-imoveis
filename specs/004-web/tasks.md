---
description: "Lista de tarefas — spec 004 web"
---

# Tarefas: 004 — Web (Nuxt 4 SSR + Nuxt UI)

**Entrada**: `specs/004-web/spec.md`, `plan.md`

**Pré-requisitos**: spec 003 mergeada em `main` (PR #6); Q1–Q5 decididas; branch `feat/004-web` a partir de `main`.

**Testes**: incluídos por decisão explícita (D-T1): unit + integration em `apps/web/test/`, scripts `test:unit` e `test:integration`, `test` rodando os dois; smoke e2e no Docker com `pnpm smoke`. Cada fase escreve os testes da sua camada junto do código.

**Decisões**: D-B1 (BFF obrigatório), D-B2 (escrita só no coordenador, leitura com fallback), D-B3 (erros do nó repassados), D-B4 (web sem estado), D-H1 (DNS do HAProxy), D-T1 (pirâmide), D-V1 (visual padrão do Nuxt UI).

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência)
- **[US1–US6]**: histórias da spec

## Fase 1: Setup

- [ ] T001 Adicionar `@sd/chain-core` (`workspace:*`, só tipos) e `vue-tsc` em dev no `apps/web/package.json`; `pnpm install`
- [ ] T002 `runtimeConfig` novo no `nuxt.config.ts` (`nodeReplicaUrls`, `nodeReadTimeoutMs`, `nodeWriteTimeoutMs`, `nodeStatusTimeoutMs`), só com valores padrão
- [ ] T003 `vitest.config.ts` com projetos `unit` (`test/unit/**`) e `integration` (`test/integration/**`, sem paralelismo de arquivos)
- [ ] T004 Scripts `test`, `test:unit`, `test:integration`, `typecheck` no `apps/web`; `smoke` e `typecheck` na raiz
- [ ] T005 Mover `tests/server-name.spec.ts` para `test/unit/`, remover `tests/smoke.spec.ts`
- [ ] T006 [P] `shared/types/api.ts` com `ResponseMeta`, `NodeView`, `ClusterStatus`, `BffError`

**Checkpoint**: `pnpm --filter @sd/web test` roda os dois projetos.

---

## Fase 2: Fundação do BFF (bloqueante)

- [ ] T007 [P] `server/utils/node-registry.ts` (`buildNodeTargets`, `getNodeTargets`, `findNodeTarget`)
- [ ] T008 [P] `server/utils/node-client.ts` (`callNode` com `AbortSignal.timeout`, `fetchImpl` injetável, `X-Node-Id`)
- [ ] T009 `server/utils/read-with-fallback.ts` (ordem, critérios de fallback, `NO_NODE_AVAILABLE`, `fallback`)
- [ ] T010 [P] `server/utils/cluster-status.ts` (`fetchClusterStatus` em paralelo + `summarize` puro)
- [ ] T011 [P] `server/utils/bff-error.ts` (mensagens pt-BR, `sendBff`, `sendBffError`, `sendNodeResult`, header `X-Node-Id`)
- [ ] T012 [P] Unit: `node-registry.spec.ts` (ids, lista vazia, barra final)
- [ ] T013 [P] Unit: `node-client.spec.ts` (2xx/4xx/5xx, rede, timeout, `X-Node-Id`)
- [ ] T014 [P] Unit: `read-with-fallback.spec.ts` (para em 2xx/4xx; pula em rede/timeout/5xx incl. `CHAIN_INVALID`; todos falham)
- [ ] T015 [P] Unit: `cluster-status.spec.ts` (`writesAvailable`, `readsAvailable`, `invalidCount`, nó fora)
- [ ] T016 [P] Unit: `bff-error.spec.ts` (repasse, `COORDINATOR_UNAVAILABLE`, corpo inválido)

**Checkpoint**: lógica do BFF coberta sem rede.

---

## Fase 3: Rotas do BFF (US1, US2, US3, US5)

- [ ] T017 [US1] `server/api/properties/index.get.ts` e `index.post.ts`
- [ ] T018 [US2] `server/api/properties/[propertyId].get.ts` e `[propertyId]/transfers.post.ts`
- [ ] T019 [US5] `server/api/blocks.get.ts` (`?node=` sem fallback, `UNKNOWN_NODE`)
- [ ] T020 [US4] `server/api/cluster/status.get.ts`
- [ ] T021 `test/support/fake-node.ts` (`node:http`, estado em memória, modos `online`/`offline`/`slow`/`chainInvalid`/`noReplicaAck`, controle entre testes)
- [ ] T022 [US1] [US2] Integration: `properties.spec.ts` (T01, T02, erros 409/404/422/400)
- [ ] T023 [US3] Integration: `writes-failures.spec.ts` (T06 `NO_REPLICA_ACK` repassado; T10 `COORDINATOR_UNAVAILABLE`)
- [ ] T024 [US3] Integration: `reads-fallback.spec.ts` (coordenador fora → réplica com `fallback: true`; todos fora → `NO_NODE_AVAILABLE`)
- [ ] T025 [US5] Integration: `blocks.spec.ts` (`?node=replica-1` cru; `CHAIN_INVALID` no 1º nó → próximo)
- [ ] T026 [US4] Integration: `cluster.spec.ts` (nó fora `online: false`; nó lento não segura a resposta; integridade inválida)

**Checkpoint**: API do BFF completa e testada contra nós HTTP.

---

## Fase 4: Telas (US1–US6)

- [ ] T027 [US6] `composables/useServedBy.ts` e `composables/useApi.ts` (atualiza o badge a partir de `meta`)
- [ ] T028 [US6] `layouts/default.vue` (cabeçalho, navegação Imóveis/Blockchain/Cluster) e `components/ServedByBadge.vue` ("Requisição atendida pelo servidor …", "Dados do nó: …"); `app.vue` com `NuxtLayout`
- [ ] T029 [US1] `pages/index.vue` + `PropertiesTable.vue` + `RegisterPropertyModal.vue` (validação local, `UAlert` com a `message`, toast de sucesso, recarga)
- [ ] T030 [US2] `pages/properties/[propertyId].vue` + `PropertyHistory.vue` + `TransferForm.vue` (404 → "Imóvel não encontrado")
- [ ] T031 [US5] `pages/blockchain.vue` + `BlockList.vue` (seletor de nó, hashes monoespaçados, `data` em JSON)
- [ ] T032 [US4] `pages/cluster.vue` + `NodeCard.vue` + `ClusterSummary.vue` + `LoadBalancerProbe.vue` (Verificar integridade, auto-refresh 5 s com pausa, Disparar 10 requisições)
- [ ] T033 [P] Unit: componentes `served-by-badge.spec.ts`, `node-card.spec.ts`, `cluster-summary.spec.ts` (`mountSuspended`)
- [ ] T034 Integration: `pages.spec.ts` (SSR de `/`, `/properties/IMV001`, `/blockchain`, `/cluster` com dados dos nós falsos e o badge RF07)

**Checkpoint**: todas as telas funcionando no `pnpm --filter @sd/web dev` contra os nós.

---

## Fase 5: Infra

- [ ] T035 `docker/haproxy.cfg`: `resolvers docker` e `default-server … resolvers docker init-addr last,libc,none`
- [ ] T036 `docker-compose.yml`: `NUXT_NODE_REPLICA_URLS` nos webs; `depends_on` dos webs → `service_started`
- [ ] T037 [P] `.env.example` com as variáveis novas da web (comentários em inglês)
- [ ] T038 [P] `README.md`: telas, rotas do BFF e como demonstrar T03/T04 pela tela

---

## Fase 6: Smoke e validação

- [ ] T039 `scripts/smoke-web.mjs` (T01–T10 pelo `:8080`, IDs únicos, sem `down -v`, restaura tudo no fim) e `pnpm smoke`
- [ ] T040 Validação no notebook: `pnpm typecheck`, `pnpm build`, `pnpm test` (2–3 vezes); `docker compose up --build -d`, conferir que `:8080` alterna sem reiniciar o HAProxy (SC-004); `pnpm smoke`; passeio manual pelas 4 telas
- [ ] T041 Marcar as tarefas e abrir o PR de implementação com a saída do `pnpm test` (por camada) e do `pnpm smoke`

---

## Dependências entre fases

- Fase 1 → Fase 2 → Fase 3 → Fase 4; Fase 5 pode correr em paralelo à Fase 4; Fase 6 por último.
- T021 (`fake-node.ts`) bloqueia todos os testes de integração.
- T027 bloqueia as páginas (T029–T032).

## Oportunidades de paralelismo

- T007, T008, T010, T011 e os unit T012–T016.
- T033 com as páginas, por usar só props.
- T035–T038.

## Estratégia de entrega

1. MVP = Fases 1–3 + T027–T029: cadastro e listagem com fallback e badge (T01, T03, T10).
2. T030–T032 fecham histórico, blockchain e painel (T02, T05–T08).
3. Fases 5–6 deixam o cluster pronto para a demo e o PR com a saída dos testes.
