# Especificação da Feature: 006 — Slides (Slidev) e roteiro de demonstração ao vivo

**Branch sugerida**: `docs/006-slides-demo` (documentação) → `feat/006-slides-demo` (implementação)

**Criada em**: 2026-12-01

**Status**: Rascunho — aguardando revisão do Flávio (Q1–Q7)

**Entrada**: Preparar a apresentação final do trabalho de Sistemas Distribuídos (IFCE Campus Maracanaú, prof. Corneli Gomes Furtado Junior). O enunciado (§ 10) pede que a apresentação **priorize a demonstração prática** do funcionamento da aplicação e dos mecanismos distribuídos, e que o apresentador mostre domínio da arquitetura (§ 10, "todos os integrantes deverão demonstrar conhecimento"). Os cenários T01–T10 (§ 9) são obrigatórios na apresentação. Esta spec entrega três coisas: (1) os slides em Slidev (`apps/slides/`), com a mesma identidade visual da web ("Cartório Digital Distribuído", `DESIGN.md`) e notas do apresentador em todos os slides; (2) um roteiro de demo ao vivo (`docs/demo.md`) com checklist de preparação, passo a passo T01–T10 (cliques na UI + comandos no terminal), resultado visual e HTTP esperado, falas sugeridas e plano de contingência; (3) o acabamento final do repositório (README e verificações automáticas de slides e roteiro). Nenhum comportamento do cluster, do BFF ou das telas muda.

## Contexto e mapeamento com o enunciado

| Item do enunciado | Onde aparece na 006 |
|-------------------|---------------------|
| § 1 Objetivo (conceitos de SD) | Slides de arquitetura, replicação, tolerância a falhas e lições; cada conceito tem um slide ou um momento da demo |
| § 2 Problema (registro de imóveis) | Slide "O problema" com RF01–RF08 |
| § 3 Arquitetura (Figura 1, 6 contêineres) | Slide de arquitetura com o mesmo desenho da Figura 1 (HAProxy → WEB-01/WEB-02 → coordenador → 2 réplicas) |
| § 5 Blockchain (bloco, SHA-256, encadeamento, gênese, validação) | Slides "Bloco e hash" e "Encadeamento e validação" |
| § 6 RD01–RD08 | Slides de requisição, escrita com maioria, tabela de disponibilidade, recuperação e web sem estado |
| § 9 T01–T10 | Três slides-âncora de demo + roteiro `docs/demo.md` + slide-reserva com a tabela T01–T10 |
| § 10 Apresentação (prioriza a prática) | Demo ocupa a maior fatia do tempo (Q2); notas do apresentador em todos os slides |

### Correspondência de termos (Constituição § VII)

| Documento / slide (pt-BR) | Código / arquivo |
|---------------------------|------------------|
| Roteiro de demonstração | `docs/demo.md` |
| Slide-âncora de demo | layout `demo` (`apps/slides/layouts/demo.vue`) |
| Capa / seção | layouts `cover`, `section` |
| Diagrama do cluster | `ClusterDiagram.vue` |
| Diagrama da cadeia de selos | `ChainDiagram.vue` |
| Sequência da escrita com ack | `WriteSequence.vue` |
| Tabela de cenários | `ScenarioTable.vue` |
| Notas do apresentador | comentário HTML ao fim de cada slide (padrão Slidev) |
| Verificação dos slides / do roteiro | `apps/slides/test/slides.test.ts`, `apps/slides/test/demo-runbook.test.ts` |

## Identidade visual dos slides

Os slides são **o mesmo livro de matrículas** da web, agora em formato de apresentação (fonte normativa: `DESIGN.md`):

- **Paleta**: fundo papel `#fbfaf7`, texto tinta `ink-950` (`#111d39`), primária `ink-700` (`#254483`); estados com significado fixo: esmeralda = íntegro/disponível (`#006045`), rosa = adulterado/indisponível (`#c70036`), âmbar = degradado/bloqueado (`#973c00`); WEB-01 `#254483` e WEB-02 `#007595`. Sem gradientes, vidro, sombras duras ou fotos de banco de imagem.
- **Tipografia**: IBM Plex Serif nos títulos, IBM Plex Sans no corpo, IBM Plex Mono **só** para dados (hashes, IDs, comandos), com numerais tabulares. Empacotadas via `@fontsource` (as mesmas da web), nada de Google Fonts.
- **Assinatura**: o "elo entre selos" volta no slide de encadeamento (selos nº 0 → nº 1 → nº 2 com o fim do `hash` batendo com o `previousHash`) e no slide de integridade (selo violado + seguintes não confiáveis), no mesmo desenho do `BlockLedger`.
- **Legibilidade no projetor** (1280×720 e 1920×1080): corpo ≥ 24 px no canvas de 1280 px do slide, no máximo ~6 linhas de texto por slide, contraste AA, estado nunca só por cor (ícone Lucide + palavra).
- **Offline**: 0 requisições externas ao abrir, apresentar ou exportar (fontes e ícones locais, sem Monaco, sem embeds).

## Roteiro de slides (pt-BR)

Total: **20 slides principais + 3 de anexo** (o anexo fica após o "Perguntas" e só aparece se alguém perguntar ou se a demo falhar). Tempo-alvo: 20 min (Q2). Cada slide tem notas do apresentador (FR-005).

| # | Título | Conteúdo | Tempo |
|---|--------|----------|-------|
| 1 | Capa — "Cartório Digital Distribuído" | Subtítulo "Cluster de Alta Disponibilidade com Armazenamento em Blockchain"; disciplina, professor, aluno, instituição, data (Q1) | 0:20 |
| 2 | Roteiro da apresentação | Problema → arquitetura → blockchain → replicação → **demo** → lições | 0:20 |
| 3 | O problema | Registrar a propriedade de imóveis e o histórico de transferências com integridade verificável e sem parar quando um componente cai; RF01–RF08 em 2 colunas | 0:40 |
| 4 | Arquitetura: 6 contêineres | `ClusterDiagram` (igual à Figura 1): HAProxy `:8080` → WEB-01/WEB-02 → nó 01 coordenador → nós 02/03 réplicas; volumes por nó; tudo no Docker Compose | 1:00 |
| 5 | Caminho de uma requisição | Round Robin + health check (`GET /api/health`, `inter 1s fall 2 rise 2`), BFF Nuxt, REST/HTTP entre todos (RD01–RD03), cabeçalhos `X-Served-By` e `X-Node-Id` (RF07) | 0:50 |
| 6 | Seção: "A blockchain" | Layout `section` | 0:05 |
| 7 | Bloco e hash | Campos `index`, `timestamp`, `data`, `previousHash`, `hash`; correspondência `imovelId → propertyId`, `operacao → operation`; `hash = SHA-256(JSON canônico do bloco sem o hash)` com trecho de código de `canonicalJson`/`calculateHash` | 1:00 |
| 8 | Encadeamento, gênese e validação | `ChainDiagram` (selos nº 0 → nº 2); gênese fixa e idêntica nos 3 nós (`2026-01-01T00:00:00.000Z`, `previousHash` = 64 zeros); `validateChain`: hash confere, `previousHash` confere, sequência de `index` (motivos `INVALID_HASH`, `INVALID_PREVIOUS_HASH`, `INDEX_OUT_OF_SEQUENCE`) | 1:00 |
| 9 | Seção: "Replicação e tolerância a falhas" | Layout `section` | 0:05 |
| 10 | Escrita com confirmação por maioria | `WriteSequence`: mutex no coordenador → propõe o bloco → `POST /internal/blocks` às 2 réplicas → 1º ack em até 2 s → grava no próprio disco → 201; sem ack: descarta e responde 503 `NO_REPLICA_ACK` (D-W1, Constituição § IV) | 1:10 |
| 11 | Quem lê e quem escreve | Tabela do RD05 (6 linhas do enunciado) com a coluna "como o sistema responde" (201, 503 `NO_REPLICA_ACK`, 503 `COORDINATOR_UNAVAILABLE`, leitura com fallback) | 0:50 |
| 12 | Recuperação, persistência e web sem estado | RD06: réplica baixa a cadeia completa no startup ou ao detectar lacuna, valida e só então troca; réplica "à frente" é corrigida; RD07: volume por nó + escrita atômica (`.tmp` + `rename`); RD08: web sem estado, leitura coordenador → réplica 1 → réplica 2 | 1:00 |
| 13 | Demo, ato 1 — "O cartório funcionando" | Layout `demo`: T01 cadastro, T02 transferência, T03 Round Robin; URLs e o que observar | 0:10 + demo |
| 14 | Demo, ato 2 — "Derrubando peças" | Layout `demo`: T04 web fora, T05 réplica fora, T06 só o coordenador, T07 réplica volta | 0:10 + demo |
| 15 | Demo, ato 3 — "Fraude e reinício" | Layout `demo`: T08 adulteração, T09 reinício total, T10 coordenador fora | 0:10 + demo |
| 16 | O que foi demonstrado | `ScenarioTable`: T01–T10 com o resultado esperado do enunciado e um ✓ por cenário (recapitulação rápida) | 0:30 |
| 17 | Como foi testado | Pirâmide: 12 testes na `chain-core`, 46 nos nós (unit, integration, e2e com 3 nós no mesmo processo), 98 na web (unit, componente, integration do BFF) e `pnpm smoke` com 11 cenários no Docker real | 0:40 |
| 18 | Trade-offs e limitações | Coordenador fixo = ponto único de escrita (consciente, RD04); maioria simplificada sem consenso completo; sincronização por cadeia completa (simples, O(n)); sem autenticação; adulteração detectada, não impedida | 0:50 |
| 19 | Aprendizados | Ordem "ack antes de gravar" evita bloco fantasma; health check e DNS do Docker no HAProxy; testes em camadas como rede de segurança; integridade vem do nó, a tela só mostra | 0:40 |
| 20 | Perguntas | Agradecimento, URL do repositório (Q5) e "Requisição atendida pelo servidor WEB-0X" como piscadela final | — |
| A1 | Anexo — API dos nós | Tabela de rotas (`/properties`, `/blocks`, `/status`, `/internal/*`) e erros `{ code, message }` | reserva |
| A2 | Anexo — Portas e comandos | Portas locais (8080, 3001–3003, 3011–3012) e os comandos `docker compose` do roteiro | reserva |
| A3 | Anexo — Plano B da demo | Capturas da spec 005 (normal, T08, T10) para mostrar se o cluster não subir | reserva |

## User Scenarios & Testing

### História 1 — Apresentar com segurança (Prioridade: P1) 🎯 MVP

Como apresentador, quero abrir os slides no notebook, sem internet, e conduzir a apresentação com as notas na tela do apresentador.

**Teste independente**: `pnpm --filter @sd/slides build` sem rede e `pnpm --filter @sd/slides test`.

1. **Dado** o notebook sem internet, **Quando** rodo `pnpm --filter @sd/slides dev`, **Então** os slides abrem em `http://localhost:3030` com as fontes IBM Plex e os ícones, e o modo apresentador (`/presenter`) mostra as notas de cada slide.
2. **Dado** qualquer slide, **Então** ele tem notas do apresentador em pt-BR (o que dizer, em 2–5 frases, e o tempo-alvo).
3. **Dado** o projetor em 1280×720, **Então** nenhum texto fica cortado e o corpo é legível do fundo da sala.

### História 2 — Explicar a arquitetura e a blockchain (Prioridade: P1)

1. **Dado** os slides 4–12, **Então** cada RD01–RD08 e cada item do § 5 do enunciado aparece em pelo menos um slide (verificado pelo teste de cobertura de termos, FR-008).
2. **Dado** o slide 8, **Então** vejo os selos encadeados no mesmo desenho da página `/blockchain`.

### História 3 — Demonstrar T01–T10 ao vivo sem improviso (Prioridade: P1)

Como apresentador, quero um roteiro único com cada passo, o que deve aparecer na tela e o que falar.

**Teste independente**: `pnpm --filter @sd/slides test` (teste do roteiro) + ensaio completo seguindo `docs/demo.md` com o cluster limpo.

1. **Dado** o checklist de preparação, **Quando** o sigo 30 min antes, **Então** o cluster está limpo (só o gênese), os 6 serviços `healthy`, as abas certas abertas e o `pnpm smoke` passou.
2. **Dado** cada cenário T01–T10, **Então** o roteiro diz: ação (clique ou comando exato), o que a tela mostra, a resposta HTTP esperada e a fala sugerida.
3. **Dado** um tropeço (HAProxy sem alternar, réplica sem sincronizar, porta ocupada, cluster que não sobe), **Então** a seção de contingência tem o comando de recuperação e o plano B (capturas no anexo A3).

### História 4 — Repositório pronto para a banca (Prioridade: P2)

1. **Dado** o README, **Então** encontro, em ordem: o que é, como subir o cluster, como rodar testes e smoke, como abrir os slides e onde está o roteiro da demo.
2. **Dado** `pnpm test`, **Então** ele também roda as verificações dos slides e do roteiro.

### Edge Cases

- Slidev tenta buscar fontes do Google por padrão: desligado (`fonts.provider: 'none'`) e conferido no `dist/` (SC-003).
- Exportar PDF com `slidev export` exige `playwright-chromium`, o que a Constituição § II proíbe: o PDF (se aprovado na Q3) sai pelo **exportador do navegador** do Slidev (`/export`), sem dependência nova.
- Comando do roteiro que cite serviço inexistente no `docker-compose.yml` ou arquivo inexistente (`scripts/`, `http/`): o teste do roteiro falha.
- T09 (`docker compose restart`) também reinicia HAProxy e webs: o roteiro avisa para esperar os `healthy` (~10–20 s) antes de recarregar.
- T06 leva até 2 s para responder (timeout do ack): o roteiro avisa para não clicar duas vezes.
- T04: o HAProxy só tira o WEB-01 do rodízio após 2 checks falhos (~2 s) e só o devolve após 2 checks bons; o roteiro dá a pausa certa.

## Requisitos funcionais

### Slides (`apps/slides/`)

- **FR-001**: Slidev (versão já no lockfile, `@slidev/cli` 52.x) com headmatter: `title`, `info`, `colorSchema` (Q4), `fonts: { provider: 'none' }`, `monaco: false`, `download` (Q3), `aspectRatio: 16/9` e `canvasWidth: 1280` (1 px do slide = 1 px no projetor 1280×720; o padrão do Slidev é 980).
- **FR-002**: identidade visual local (sem tema publicado novo): `styles/index.css` com tokens do `DESIGN.md`, imports `@fontsource/ibm-plex-*`, layouts `cover`, `section`, `demo`, `default` refinado.
- **FR-003**: componentes Vue em TS (`<script setup lang="ts">`) para os diagramas: `ClusterDiagram`, `ChainDiagram`, `WriteSequence`, `ScenarioTable` — SVG/CSS inline, sem biblioteca de gráficos; sem Mermaid (para manter o desenho idêntico ao da web).
- **FR-004**: conteúdo dos 20 + 3 slides conforme o roteiro acima, em pt-BR, dividido por seção em `pages/*.md` importados por `slides.md` (`src:`).
- **FR-005**: **notas do apresentador em todos os slides** (comentário `<!-- … -->` no fim de cada slide), em pt-BR, com: frase de abertura, 2–4 pontos que precisam ser ditos, tempo-alvo e, nos slides de demo, a transição ("Agora vou para o navegador…").
- **FR-006**: ícones Lucide locais (`@iconify-json/lucide`, já usado pela web) via `unplugin-icons` do Slidev; nada de emoji como ícone.
- **FR-007**: `pnpm --filter @sd/slides build` gera `apps/slides/dist/` sem internet; `dev` continua em `http://localhost:3030`.
- **FR-008**: teste `apps/slides/test/slides.test.ts` (Node `node:test`, TS por *type stripping* do Node 24, parser oficial `@slidev/parser`): quantidade de slides (20 + 3), notas não vazias em todos, termos obrigatórios presentes (RD01–RD08, SHA-256, gênese, T01–T10, `X-Served-By`), nenhum `http(s)://` externo além do repositório e de `localhost`.
- **FR-009**: verificação offline do build: script `check:offline` que procura `fonts.googleapis`, `fonts.gstatic`, `fonts.bunny` e `cdn.` no `dist/` e falha se achar.

### Roteiro de demo (`docs/demo.md`)

- **FR-010**: checklist de preparação em três tempos: **véspera** (pull, install, `pnpm test`, build dos slides, ensaio, PDF de reserva), **T−30 min** (`docker compose down -v && docker compose up --build -d`, aguardar `healthy`, `pnpm smoke`, reset limpo, Q6) e **T−5 min** (abas, terminal, tema claro, zoom, notificações desligadas, projetor espelhado/estendido).
- **FR-011**: passo a passo T01–T10 na ordem do enunciado, cada um com: objetivo (requisito), ação na UI ou comando exato, o que a tela mostra (textos reais da interface, ex.: "Imóvel IMV001 registrado no bloco nº 1", "Escritas bloqueadas", "Cadeia adulterada — bloco nº 1"), resposta HTTP esperada (ex.: 201, 503 `NO_REPLICA_ACK`), fala sugerida e como voltar ao estado de partida para o próximo cenário.
- **FR-012**: dados fictícios fixos (Constituição § IX): `IMV001` / "Rua A, 100" / "Maria Silva" → "João Souza"; `IMV002` / "Rua B, 200" / "Ana Costa" (T05); `IMV003` / "Rua C, 300" / "Pedro Lima" (T06, recusado); `IMV004` (T10, recusado).
- **FR-013**: seção "Se algo der errado" com sintoma → comando: HAProxy sem alternar (`docker compose restart haproxy`), réplica desatualizada (`docker compose restart node-replica-N`), réplica ainda adulterada após o T08 (`restart`), porta 8080/3030 ocupada, cluster que não sobe (`docker compose down && docker compose up -d`), reset total (`down -v`) e plano B (anexo A3 + `pnpm smoke` ao vivo como prova alternativa).
- **FR-014**: alternativa por terminal para os cenários de rede (ex.: `curl -s -D - -o /dev/null http://localhost:8080/api/health | grep -i x-served-by` no T03/T04) e menção aos arquivos `http/*.http` como reserva.
- **FR-015**: teste `apps/slides/test/demo-runbook.test.ts`: T01–T10 em ordem no roteiro; todo `docker compose <cmd> <serviço>` usa serviços do `docker-compose.yml`; todo caminho `./scripts/…`, `http/…` e `scripts/…` existe; toda URL `localhost:<porta>` usa porta publicada no Compose ou a 3030 do Slidev; textos de tela citados existem no código da web (lista curta e explícita, para não engessar).

### Acabamento do repositório

- **FR-016**: README final: visão geral curta, "Como rodar" (cluster, URLs e portas), "Testes" (inclui `test:slides`), "Smoke", "Slides" (dev, build, modo apresentador, PDF), "Demonstração" (link para `docs/demo.md`), specs implementadas 001–006 e a seção "Design" já existente.
- **FR-017**: scripts na raiz: `test:slides` (entra no agregado `pnpm test`), `slides` (atalho para o `dev`) e `slides:build`.
- **FR-018**: `.gitignore` cobre `apps/slides/dist/` (já coberto por `dist/`) e o PDF exportado (se a Q3 decidir fora do repositório).

### Fora de escopo

- Qualquer mudança em `apps/node`, `apps/web`, `packages/chain-core`, `docker/` ou `docker-compose.yml`.
- Gravar vídeo da demo, publicar os slides na internet, CI, Playwright (Constituição § II) ou tema Slidev publicado no npm.
- Tradução para outro idioma.

## Estrutura do roteiro de demo (`docs/demo.md`)

| Seção | Conteúdo | Tempo na apresentação |
|-------|----------|-----------------------|
| 0. Preparação | Véspera, T−30 min, T−5 min (abas: `:8080/`, `:8080/cluster`, `:8080/blockchain`, slides `:3030/presenter`; terminal na raiz do repositório, fonte grande) | antes |
| Ato 1 — O cartório funcionando | T01 cadastro (modal → "registrado no bloco nº 1"), T02 transferência (linha do tempo Maria → João, blocos nº 1 e nº 2, `/blockchain` com elos), T03 "Disparar 10 requisições" (5 × 5) | ~3 min |
| Ato 2 — Derrubando peças | T04 `stop web-01` (0 × 10, app no ar) → `start`; T05 `stop node-replica-2` (cadastro IMV002 funciona); T06 `stop node-replica-1` ("Escritas bloqueadas", 503 `NO_REPLICA_ACK` em ~2 s); T07 `start` das réplicas (mesmo tamanho e `lastHash` nos 3 cartões) | ~4 min |
| Ato 3 — Fraude e reinício | T08 `./scripts/tamper-replica.sh` → "Verificar integridade" ("Cadeia adulterada — bloco nº 1", `/blockchain` na réplica 1 com "Selo violado") → `restart node-replica-1` (volta íntegra); T09 `docker compose restart` (dados preservados); T10 `stop node-coordinator` (leitura com "(fallback)", cadastro → "Coordenador indisponível: escritas bloqueadas") → `start` | ~4 min |
| Encerramento | Voltar aos slides (16 → 20) | — |
| Se algo der errado | Tabela sintoma → comando → fala ("isso é justamente um sistema distribuído…") | reserva |
| Cola rápida | Uma tabela de uma página com os comandos de T01–T10 na ordem (para imprimir) | reserva |

## Cenários de teste (mapeamento)

| Requisito | Camada | Onde | O que verifica |
|-----------|--------|------|----------------|
| FR-005 | unit | `slides.test.ts` | notas não vazias em todos os slides |
| FR-004 / FR-008 | unit | `slides.test.ts` | 23 slides; termos obrigatórios; sem URL externa |
| FR-007 / FR-009 | build | `pnpm --filter @sd/slides build` + `check:offline` | build sem rede; `dist/` sem fontes/CDN externos |
| FR-011 / FR-015 | unit | `demo-runbook.test.ts` | T01–T10 em ordem; serviços, arquivos, portas e textos citados existem |
| FR-016 | revisão | PR | README com as seções pedidas |
| História 3 | manual | ensaio cronometrado | demo completa em ≤ 11 min com o cluster limpo |
| Regressão | e2e | `pnpm test`, `pnpm smoke` | 156 testes + 11 cenários sem mudança |

## Critérios de sucesso

- **SC-001**: `pnpm typecheck`, `pnpm build`, `pnpm test` (incluindo `test:slides`) e `pnpm smoke` passam; nenhuma mudança fora de `apps/slides`, `docs/`, `README.md`, `package.json` da raiz, `.gitignore` e `specs/`.
- **SC-002**: todos os 23 slides com notas; os 20 principais cabem em 1280×720 sem rolagem nem texto cortado (capturas no PR).
- **SC-003**: `dist/` dos slides e a navegação no `dev` sem nenhuma requisição externa.
- **SC-004**: ensaio completo seguindo só o `docs/demo.md`, com o cluster limpo, em ≤ 20 min (Q2), sem passo faltando.
- **SC-005**: Flávio aprova as capturas dos slides (capa, arquitetura, cadeia, escrita, um slide de demo) anexadas ao PR.

## Pressupostos

- Apresentação individual no notebook do Flávio (Node 24, Docker), ligado a projetor 1280×720 ou 1920×1080, sem depender de internet.
- O cluster da demo roda no mesmo notebook dos slides; os slides ficam numa aba (ou em outra tela no modo apresentador) e a web em outra.
- A ordem e os textos das telas são os da spec 005 (mergeada no PR #10).
- O professor pode pedir qualquer cenário fora de ordem: cada cenário do roteiro diz o estado de partida e como chegar nele.

## Decisões desta spec

- **D-S1 — Slidev com tema local**: estilos, layouts e componentes dentro de `apps/slides/` (sem publicar tema), em cima do `@slidev/theme-default` já instalado.
- **D-S2 — Diagramas em Vue + SVG inline**: mesmo vocabulário visual da web (`ClusterTopology`, `BlockLedger`), sem Mermaid nem biblioteca de gráficos.
- **D-S3 — Offline total**: `fonts.provider: 'none'` + `@fontsource`, ícones locais, `monaco: false`, verificação no `dist/`.
- **D-S4 — Sem Playwright** (Constituição § II): verificações por `node:test` + `@slidev/parser`; PDF (se houver) pelo exportador do navegador.
- **D-S5 — Roteiro como documentação viva**: `docs/demo.md` testado contra o `docker-compose.yml`, os scripts e os textos da web, para não envelhecer.
- **D-S6 — A demo é o centro** (enunciado § 10): os slides 13–15 são âncoras curtas; a demo ocupa ~55% do tempo.

## Questões em aberto (cada uma com proposta padrão)

- **Q1 — Dados da capa.** Proposta: "Cartório Digital Distribuído" + "Cluster de Alta Disponibilidade com Armazenamento em Blockchain"; "Sistemas Distribuídos — Prof. Corneli Gomes Furtado Junior"; "Bacharelado em Ciência da Computação — IFCE Campus Maracanaú"; aluno **Flávio Pinheiro** (trabalho individual, como no README); data da apresentação **[NEEDS CLARIFICATION]**. Confirmar o nome exatamente como deve aparecer e a data.
- **Q2 — Duração-alvo.** Proposta: **20 min** = ~7 min de slides antes da demo, ~11 min de demo (3 atos), ~2 min de fechamento; perguntas fora desse tempo. Se o professor deu outro limite, o roteiro corta o slide 17 (testes) e encurta T09.
- **Q3 — PDF dos slides.** Proposta: **sim, como reserva**, gerado pelo exportador do navegador (`http://localhost:3030/export`, sem Playwright) e guardado **fora do repositório** (pendrive/Drive); `download: false` no build. Alternativa: commitar o PDF em `docs/`.
- **Q4 — Tema dos slides.** Proposta: **só claro** (`colorSchema: 'light'`), porque projeta melhor e é o padrão da web na apresentação; o escuro continua disponível na web. Alternativa: claro e escuro como na web (Q1 da 005).
- **Q5 — Repositório no slide final.** Proposta: URL em texto `github.com/flavionobredev/sd-blockchain-imoveis` no slide 20 (sem QR code, para não adicionar dependência). Confirmar se o repositório estará público no dia.
- **Q6 — Estado do cluster ao começar.** Proposta: no T−30 min rodar `pnpm smoke` (prova que tudo funciona) e depois **reset limpo** (`docker compose down -v && docker compose up -d`) para a demo começar só com o gênese e o T01 virar o "bloco nº 1". Alternativa: deixar os dados do smoke (`SMOKE-…`) na tela.
- **Q7 — Ordem slides × demo.** Proposta: **teoria primeiro, demo em 3 atos com slides-âncora** (slides 13–15 entre os atos) e recapitulação no slide 16. Alternativa: intercalar cada cenário logo depois do slide do conceito (mais trocas de janela durante a apresentação).
