# Tarefas: 006 — Slides (Slidev) e roteiro de demonstração ao vivo

**Entrada**: [spec.md](./spec.md), [plan.md](./plan.md)
**Pré-requisito**: ✅ Q1–Q7 resolvidas em 2026-12-01 (Q1 sem data na capa); specs 001–005 mergeadas (PR #10).

**Formato**: `[ID] [P?] [US?] Descrição` — `[P]` = paralelizável; `[USn]` = história da spec.
Caminhos relativos a `apps/slides/` salvo indicação.

---

## Fase 1 — Setup

- [x] T001 `package.json`: fixar `@slidev/theme-default` na versão do lockfile (sem `latest`); adicionar `@fontsource/ibm-plex-{serif,sans,mono}` e `@iconify-json/lucide` (mesmas versões da web) e `@slidev/parser`; `pnpm install`
- [x] T002 Headmatter de `slides.md` conforme o plano (`colorSchema` da Q4, `fonts.provider: none`, `monaco: false`, `download` da Q3, `canvasWidth: 1280`)
- [x] T003 `styles/index.css`: imports `@fontsource`, tokens do `DESIGN.md`, base tipográfica (corpo 24 px, títulos serifados, mono só para dados, numerais tabulares)
- [x] T004 Dividir o conteúdo em `pages/01-intro.md` … `pages/90-appendix.md` importados por `src:`
- [x] T005 `scripts/check-offline.ts` + script `check:offline`; `pnpm --filter @sd/slides build` e `check:offline` verdes sem internet (FR-007, FR-009)

**Checkpoint**: build offline verde; fontes IBM Plex visíveis no `dev`.

---

## Fase 2 — Identidade visual (US1)

- [x] T006 [P] [US1] `layouts/cover.vue`: marca, subtítulo, metadados da capa sem data (Q1), selo "nº 0"
- [x] T007 [P] [US1] `layouts/section.vue`: título + selo de seção
- [x] T008 [P] [US1] `layouts/demo.vue`: faixa "Demonstração ao vivo — Ato N", lista de cenários, URL da aba
- [x] T009 [P] [US2] `components/ClusterDiagram.vue` (Figura 1 do enunciado; prop `highlight`)
- [x] T010 [P] [US2] `components/ChainDiagram.vue` (selos + elos; prop `tamperedIndex` com "Selo violado"/"Não confiável")
- [x] T011 [P] [US2] `components/WriteSequence.vue` (variantes `ack`/`timeout`, passos com `v-click`)
- [x] T012 [P] [US2] `components/ScenarioTable.vue`
- [x] T013 [US1] Conferir os 4 componentes e 3 layouts em 1280×720 e 1920×1080 (capturas fora do repositório)

**Checkpoint**: um slide de prova por layout/componente, legível no projetor.

---

## Fase 3 — Conteúdo dos slides (US1, US2)

- [x] T014 [US1] Slides 1–5 (`01-intro.md`): capa, roteiro, problema (RF01–RF08), arquitetura, caminho de uma requisição — com notas
- [x] T015 [US2] Slides 6–8 (`02-blockchain.md`): seção, bloco e hash (trecho de `hash.ts`), encadeamento/gênese/validação — com notas
- [x] T016 [US2] Slides 9–12 (`03-replication.md`): seção, escrita com maioria (`WriteSequence`, trecho de `write.service.ts`), tabela RD05, recuperação/persistência/web sem estado — com notas
- [x] T017 [US3] Slides 13–16 (`04-demo.md`): 3 âncoras de demo com textos reais da UI + recapitulação T01–T10 — notas com as transições para o navegador
- [x] T018 [US1] Slides 17–20 (`05-closing.md`): testes (12/46/98 + smoke 11), trade-offs, aprendizados, perguntas (Q5) — com notas
- [x] T019 [P] [US3] Anexos A1–A3 (`90-appendix.md`): API dos nós, portas e comandos, plano B com capturas da spec 005 em `public/screens/`
- [x] T020 [US1] Revisar notas: todas com `⏱`, abertura, 2–4 pontos e transição; soma dos tempos dentro da Q2 (FR-005)

**Checkpoint**: 23 slides com notas; modo apresentador (`/presenter`) mostrando nota, próximo slide e cronômetro.

---

## Fase 4 — Roteiro da demo (US3)

- [x] T021 [US3] `docs/demo.md` § 0 Preparação: véspera, T−30 min (`docker compose down -v && docker compose up --build -d`, `docker compose ps` até `healthy`, `pnpm smoke`, reset da Q6), T−5 min (abas `:8080/`, `:8080/cluster`, `:8080/blockchain`, `:3030/presenter`; terminal na raiz; tema claro; zoom 100%; notificações desligadas) (FR-010)
- [x] T022 [US3] Ato 1: T01, T02, T03 no formato fixo do plano (partida, passos, esperado + HTTP, fala, próximo estado) (FR-011, FR-012)
- [x] T023 [US3] Ato 2: T04, T05, T06, T07 com as esperas reais (HAProxy ~2 s, ack 2 s, painel 5 s) (FR-011)
- [x] T024 [US3] Ato 3: T08 (`./scripts/tamper-replica.sh`, "Verificar integridade", `/blockchain` na réplica 1, `restart`), T09 (`docker compose restart`, esperar `healthy`), T10 (`stop`/`start node-coordinator`) (FR-011)
- [x] T025 [P] [US3] "Se algo der errado": sintoma → comando → fala; plano B com anexo A3 e `pnpm smoke` ao vivo (FR-013)
- [x] T026 [P] [US3] Alternativas por terminal (`curl … | grep -i x-served-by`) e menção a `http/*.http` (FR-014)
- [x] T027 [US3] "Cola rápida": tabela de uma página com os comandos T01–T10 na ordem, pronta para imprimir
- [ ] T028 [US3] Ensaio cronometrado no notebook seguindo só o roteiro, com o cluster limpo; ajustar textos e tempos (SC-004)

**Checkpoint**: demo completa em ≤ 11 min sem consultar outra fonte.

---

## Fase 5 — Verificação automática

- [x] T029 [P] `test/slides.test.ts`: 23 slides, notas com `⏱`, layouts existentes, termos obrigatórios, sem URL externa, tokens iguais ao `DESIGN.md` (FR-008)
- [x] T030 [P] `test/demo-runbook.test.ts`: T01–T10 em ordem, serviços do Compose, arquivos citados existem, portas publicadas, textos de UI existem em `apps/web` (FR-015)
- [x] T031 Script `test` no `apps/slides/package.json` (`node --test test/`); `test:slides` na raiz e no agregado `pnpm test`; atalhos `slides` e `slides:build` (FR-017)
- [x] T032 Regressão: `pnpm typecheck`, `pnpm build`, `pnpm test` (core 12, node 46, web 98, slides ~12) e `pnpm smoke` 11/11 (SC-001)
- [x] T033 SC-003: navegar todos os slides no `dev` sem internet e confirmar 0 requisições externas; `check:offline` no `dist/`

---

## Fase 6 — Acabamento e PR

- [x] T034 [US4] README: passada final na ordem do plano (cluster, testes, smoke, slides, demo, arquitetura/API/BFF/Design/Spec Kit); specs 001–006 (FR-016)
- [ ] T035 [P] [US4] PDF de reserva pelo exportador do navegador (`http://localhost:3030/export`), conforme a Q3, guardado fora do repositório (FR-018)
- [x] T036 Capturas 1280×720 dos slides 1, 4, 8, 10 e 13 para o PR (SC-002, SC-005)
- [x] T037 Abrir o PR `feat/006-slides-demo` com saída dos testes, do `smoke` e as capturas (sem merge até o ok do Flávio)

---

## Dependências

- Fase 1 → Fase 2 → Fase 3; a Fase 4 só depende da Fase 1 (pode correr em paralelo com 2 e 3).
- T017 (slides de demo) depois de T022–T024 (textos do roteiro são a fonte).
- Fase 5 depois de 3 e 4; Fase 6 por último.
- Tarefas `[P]` da mesma fase podem ser feitas em paralelo (arquivos diferentes).

---

## Notas de implementação (2026-12-01)

- **Pendentes com o Flávio**: T028 (ensaio cronometrado ao vivo, no notebook, com o cluster limpo) e T035 (PDF de reserva pelo exportador do navegador em `http://localhost:3030/export`, guardado fora do repositório). Os dois dependem do navegador e do cluster dele; o roteiro já traz os passos.
- **T032**: `pnpm typecheck`, `pnpm build` e `pnpm test` (2×) rodaram no notebook; o `pnpm smoke` **não** rodou nesta spec para não mexer no cluster Docker que estava no ar (nenhum código do cluster mudou desde o PR #10, em que o smoke passou 11/11).
- **T004**: a capa (slide 1) ficou em `slides.md`, junto do headmatter (um `src:` logo após o headmatter criaria um slide vazio); `pages/01-intro.md` tem os slides 2–5.
- **T011/T016**: os 6 passos do `WriteSequence` aparecem por clique via `clicks: 6` no slide e a prop `step` ligada a `$clicks` (em vez de `v-click` dentro do componente). O trecho de código do slide 10 saiu: o diagrama de sequência + o aviso do 503 ocupam o slide inteiro a 24 px; o trecho de `hash.ts` ficou no slide 7.
- **T009–T011**: textos dos SVGs com classes CSS, não com o atributo `font-size`: o modo *attributify* do UnoCSS do Slidev transformaria `font-size="22"` em 88 px.
- **T020**: tempos das notas ajustados para fechar ~20 min (slides 1–12 ≈ 7 min 15 s, demo 11 min 30 s com os 3 slides-âncora, fechamento 1 min 45 s); o teste confere a soma (≤ 20 min 30 s). O slide 17 está marcado como "pode cortar".
- **T019**: capturas do anexo A3 vieram da spec 005 (`/cluster` normal, T08 na réplica 1 já com a ordem do mais recente primeiro, T10 com fallback), em `public/screens/`.
- **T005/FR-009**: o `build` dos slides já roda o `check:offline` no fim. Além do `dist/` limpo, um Chrome headless navegou pelos 23 slides e pelo `/presenter` do build com **0 requisições externas**. O script `export` (que exige Playwright) saiu do `package.json`.
- **Extra**: número da página (`N / 23`) no canto de todos os slides menos a capa (`global-top.vue`), para o apresentador pular para um anexo pelo número.
- **T036**: capturas 1280×720 dos slides 1, 4, 8, 10 (com os 6 cliques) e 14 anexadas ao PR (fora do repositório).
