# Tarefas: 005 — Design (Impeccable): "Cartório Digital Distribuído"

**Entrada**: [spec.md](./spec.md), [plan.md](./plan.md)
**Pré-requisito**: ✅ Q1–Q5 resolvidas em 2026-12-01 (Q1 = claro + escuro); specs 001–004 mergeadas.

**Formato**: `[ID] [P?] [US?] Descrição` — `[P]` = paralelizável; `[USn]` = história da spec.
Caminhos relativos a `apps/web/` salvo indicação.

---

## Fase 1 — Setup e contexto (Impeccable)

- [x] T001 Rodar `impeccable context` e registrar o resultado (sem PRODUCT.md/DESIGN.md ainda)
- [x] T002 `impeccable init` → `PRODUCT.md` na raiz (pt-BR): produto, público (professor e turma), cena (sala com projetor), modo Operate, tom
- [x] T003 [P] Adicionar `@fontsource/ibm-plex-serif`, `@fontsource/ibm-plex-sans`, `@fontsource/ibm-plex-mono` (conforme Q2) em `package.json`; `pnpm install`
- [x] T004 [P] `nuxt.config.ts`: `ui: { fonts: false }` e `colorMode: { preference: 'light', fallback: 'light' }` (FR-002, FR-003)
- [x] T005 Criar `app.config.ts` com `ui.colors` (FR-001)
- [x] T006 `assets/css/main.css`: imports das fontes, `@theme static` (fontes, escala `ink` 50–950, cores de instância), `--ui-bg`, `--ui-text`, `--ui-radius`, `::selection`, `:focus-visible`, `.tabular`, `prefers-reduced-motion`, e tokens `.dark` do tema escuro (FR-001, FR-002, FR-004, FR-006)
- [x] T007 Conferir na Fase A: `UButton color="primary"` renderiza em `ink`; `pnpm --filter @sd/web build` sem requisição externa de fontes

**Checkpoint**: 123 testes verdes sem mudança de tela além de cor/fonte.

---

## Fase 2 — Fundação

- [x] T008 [P] `utils/format.ts`: `middleTruncate(value, head, tail)`; `shortHash` passa a usá-la
- [x] T009 [P] `utils/node-state.ts`: `nodeVisualState`, `blockVisualState`, `integrityReasonLabel`, `roleDescription`, `stateIcon` (FR-005)
- [x] T010 [P] `test/unit/format.spec.ts` e `test/unit/node-state.spec.ts` (~10 casos; inclui `invalidIndex` nulo e cadeia só com gênese)
- [x] T011 `components/HashText.vue`: mono, abreviação no meio, `title` completo, "Copiar" só com `navigator.clipboard` (detectado em `onMounted`), toast "Hash copiado" (FR-007)
- [x] T012 [P] `test/unit/components/hash-text.spec.ts`: abreviação, texto completo no `title`, botão oculto sem clipboard
- [x] T013 [US4] `components/TelemetryPill.vue` substituindo `ServedByBadge`/`ServedByIndicator`: mesmo texto RF07, `await waitForServedByFetches()` no SSR, ponto na cor da instância, âmbar + "(fallback)" quando aplicável (FR-012)
- [x] T014 [US4] Migrar `served-by-badge.spec.ts` → `telemetry-pill.spec.ts` (+ estado fallback via `data-state="degraded"`)
- [x] T015 `components/ThemeToggle.vue` + `layouts/default.vue`: alternador claro/escuro (Q1), cabeçalho com marca (Q3), navegação com item ativo, sem eyebrow, rodapé com título do trabalho, `TelemetryPill` após `<main>` (FR-014)

**Checkpoint**: `pnpm --filter @sd/web test` verde; pílula visível nas 4 telas.

---

## Fase 3 — Assinatura: cadeia de selos (US1) 🎯

- [x] T016 [US1] `components/ChainLink.vue`: elo entre dois selos com o fim do `hash` anterior e do `previousHash` seguinte; estados `valid`/`untrusted`
- [x] T017 [US1] `components/BlockLedger.vue`: selo "Bloco nº N", operação, data/hora, `HashText` para `hash`/`previousHash`, campos de `data` legíveis + "Ver JSON" recolhível; recebe `integrity` e marca bloco `tampered` ("Selo violado") e seguintes `untrusted` (FR-008)
- [x] T018 [US1] Momento animado único: entrada do selo ≤ 300 ms + um pulso no selo violado; nada com `prefers-reduced-motion` (FR-015)
- [x] T019 [US1] `pages/blockchain.vue`: usa `BlockLedger`, seletor de nó destacado, estado do nó escolhido no topo; remover `BlockList.vue`
- [x] T020 [P] [US1] `test/unit/components/block-ledger.spec.ts`: rótulo "Bloco nº 1", elo válido, bloco adulterado com `data-state="tampered"` e seguintes `untrusted`, gênese sem elo
- [x] T021 [US1] `test/integration/pages.spec.ts`: "Bloco #1" → "Bloco nº 1"

**Checkpoint**: `/blockchain` explica o encadeamento sem narração; T08 mostra o selo violado.

---

## Fase 4 — Cluster (US2, US3)

- [x] T022 [US2] `components/NodeCard.vue`: `data-state`, borda e fundo inteiros, ícone + palavra, papel por extenso, `HashText` no `lastHash`, motivo traduzido; "Cadeia adulterada — bloco nº N" (FR-009)
- [x] T023 [US2] `components/ClusterSummary.vue`: faixa de estados; "Escritas bloqueadas" em âmbar quando `writesAvailable` é falso
- [x] T024 [US2] `components/ClusterTopology.vue` (Q5 = sim): grade CSS + SVG inline, só com dados reais do `ClusterStatus` (FR-010)
- [x] T025 [US3] `components/RequestSplitBar.vue`: barra proporcional WEB-01/WEB-02 + 10 marcas rotuladas (FR-011)
- [x] T026 [US3] `components/LoadBalancerProbe.vue`: usa `RequestSplitBar` e frase de resumo
- [x] T027 [US2] `pages/cluster.vue`: hierarquia (resumo → topologia → nós → sondagem), legível em 1280×720
- [x] T028 [P] [US2] Ampliar `test/unit/components/node-card.spec.ts`: `data-state` `valid`/`tampered`/`offline`, novo texto e nova abreviação
- [x] T029 [P] [US3] `test/unit/components/request-split-bar.spec.ts`: 5×5, 10×0, rótulos acessíveis
- [x] T030 [US2] `test/integration/pages.spec.ts`: novo texto de adulteração; "Cadeia inválida em 1 nó" sem mudança

**Checkpoint**: T03, T04, T08 e T10 legíveis de longe na tela `/cluster`.

---

## Fase 5 — Imóveis (US5)

- [x] T031 [US5] `components/PropertyLedger.vue` substituindo `PropertiesTable.vue`: colunas tipografadas, ID em `HashText` quando longo, estado vazio (FR-013)
- [x] T032 [US5] `components/OwnershipTimeline.vue` substituindo `PropertyHistory.vue`: linha do tempo vertical, etapa atual destacada
- [x] T033 [US5] `RegisterPropertyModal.vue` e `TransferForm.vue`: só visual; confirmação cita o nº do bloco (Q4)
- [x] T034 [US5] `pages/index.vue` e `pages/properties/[propertyId].vue` com os novos componentes; "Imóvel não encontrado" sem mudança

**Checkpoint**: `pnpm --filter @sd/web test` verde.

---

## Fase 6 — Verificação e documentação

- [x] T035 `impeccable audit` (contraste AA, foco visível, estados com ícone + palavra) e corrigir achados
- [x] T036 `impeccable shot` 1280×720 e 1920×1080 das 4 telas, nos temas claro e escuro: normal, T08 (`scripts/tamper-replica.sh`), T10 (coordenador parado); guardar fora do repo e anexar ao PR (FR-021)
- [x] T037 `impeccable document` → `DESIGN.md` na raiz (tokens, tipografia, estados, assinatura, proibições) (FR-018)
- [x] T038 SC-004: `pnpm --filter @sd/web build` e `grep -r "fonts.googleapis\|fonts.bunny" .output` vazio
- [x] T039 Regressão completa: `pnpm test` (core 12, node 46, web ≥ 87) e `pnpm smoke` 11/11 com o cluster reconstruído (FR-019)
- [x] T040 README: seção curta "Design" apontando para `DESIGN.md`; abrir PR `feat/005-design` com saída dos testes e capturas

---

## Dependências

- Fase 1 → Fase 2 → Fases 3, 4 e 5 (independentes entre si) → Fase 6.
- T013/T014 antes de remover `ServedByBadge`/`ServedByIndicator`.
- Tarefas `[P]` da mesma fase podem ser feitas em paralelo (arquivos diferentes).

---

## Notas de implementação (2026-12-01)

- **T001/T035/T036**: o CLI do Impeccable v4.11.1 instalado não tem `shot`/`audit` como subcomandos; `impeccable context` rodou (pediu alvo `apps/web`), a auditoria usou `impeccable detect <url>` contra a web compilada (contraste AA, cartões aninhados, órfãs) e as capturas foram feitas com um Chrome headless fora do repositório (nenhuma dependência nova). Achados corrigidos: tons de estado no claro passaram a emerald-800/amber-800, marcas pendentes sem opacidade, topologia e balanceamento sem moldura dentro de moldura, `text-wrap: pretty`.
- **T015**: alternador em `components/ThemeToggle.vue` (`useColorMode`, dentro de `<ClientOnly>` para não divergir na hidratação).
- **T027**: ordem final em `/cluster` = resumo → cartões dos nós → topologia → balanceamento, para que T05/T08/T10 caibam sem rolagem em 1280×720.
- **T013**: `TelemetryPill` lê `useServedBy()` direto (sem props), mantendo o `await waitForServedByFetches()` no SSR.
- **T038**: além do `.output`, a navegação headless confirmou zero requisições a hosts externos (fontes/ícones) nos dois temas; `@nuxt/icon` com `fallbackToApi: false`.
