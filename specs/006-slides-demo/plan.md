# Plano de implementação: 006 — Slides (Slidev) e roteiro de demonstração ao vivo

**Branch**: `feat/006-slides-demo` (a partir de `main`, após aprovação deste PR de docs) | **Data**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

## Resumo

`apps/slides` deixa de ser o esqueleto da 001 (3 slides) e vira a apresentação final: 20 slides principais + 3 de anexo, em pt-BR, com notas do apresentador em todos, na identidade "Cartório Digital Distribuído" do `DESIGN.md` (papel e tinta, IBM Plex local, selos encadeados) e 100% offline. Quatro componentes Vue com SVG inline desenham o cluster, a cadeia de selos, a sequência da escrita com ack e a tabela T01–T10. Ao lado, `docs/demo.md` vira o roteiro único da demo ao vivo (preparação, 3 atos com T01–T10, contingência e cola de uma página). Duas suítes `node:test` mantêm slides e roteiro honestos (notas presentes, termos obrigatórios, comandos e arquivos que existem de verdade). O README ganha a passada final. Nenhuma linha de `apps/node`, `apps/web`, `packages/chain-core` ou da infraestrutura muda.

## Verificação da constituição

| Princípio | Como esta spec atende |
|-----------|------------------------|
| I. Fidelidade ao enunciado | Slides e roteiro seguem o § 10 (prioridade à demo) e cobrem RF01–RF08, RD01–RD08, § 5 e T01–T10 (§ 9), verificado por teste |
| II. Simplicidade | Tema local sem pacote novo; diagramas em SVG inline; sem Playwright, Mermaid, CI ou hospedagem; PDF pelo exportador do navegador |
| III. TypeScript | Componentes Vue com `<script setup lang="ts">`; testes `.test.ts` rodando no Node 24 (*type stripping*) |
| IV. Regra de réplica | Inalterada; o slide 10 a explica exatamente como no § IV (grava só após o 1º ack) |
| V. Testes | Declarados: `node:test` para estrutura dos slides e para o roteiro; build dos slides + `check:offline`; regressão `pnpm test` + `pnpm smoke` |
| VI. pt-BR | Slides, notas, roteiro, README e specs em pt-BR (§ VI cita a 006 explicitamente) |
| VII. Código em inglês | Arquivos, componentes, layouts, scripts, props, comentários e descrições de teste em inglês |
| VIII. Rede Docker | Sem mudança; o roteiro usa `localhost:8080` (entrada do usuário) e as portas de teste já publicadas |
| IX. Sem segredos | Dados fictícios (Maria Silva, João Souza…); nada de credencial nos slides ou no roteiro |
| Stack: Slides | `apps/slides` — Slidev, Node 24, como acordado |

**Gate**: ⏳ Q1–Q7 precisam de decisão antes da implementação (cada uma tem proposta padrão na spec).

## Contexto técnico

| Item | Valor |
|------|-------|
| Ferramenta | `@slidev/cli` 52.20.1 (lockfile atual) + `@slidev/theme-default` como base |
| Fontes | `@fontsource/ibm-plex-serif` (500, 600), `@fontsource/ibm-plex-sans` (400, 500, 600), `@fontsource/ibm-plex-mono` (400, 500) — mesmas versões da web |
| Ícones | `@iconify-json/lucide` (mesma versão da web) via `unplugin-icons` do Slidev (`<lucide-server />` etc.) |
| Diagramas | Vue 3 SFC + SVG inline (`viewBox` + `vector-effect="non-scaling-stroke"`, como o `ClusterTopology`) |
| Testes | `node --test` (Node 24) + `@slidev/parser` (já no grafo do CLI; vira `devDependency` explícita) |
| Canvas | `canvasWidth: 1280`, `aspectRatio: 16/9` |
| Apresentação | `pnpm --filter @sd/slides dev` → `http://localhost:3030` (slides) e `/presenter` (notas + próximo slide + cronômetro) |

## Projeto técnico

### Headmatter (`apps/slides/slides.md`)

```yaml
---
theme: default
title: Cartório Digital Distribuído
info: |
  Cluster de Alta Disponibilidade com Armazenamento em Blockchain —
  Sistemas Distribuídos, IFCE Campus Maracanaú.
author: Flávio Pinheiro            # Q1
colorSchema: light                  # Q4
aspectRatio: 16/9
canvasWidth: 1280
fonts:
  provider: none                    # no Google Fonts; @fontsource is imported in styles/
  sans: IBM Plex Sans
  serif: IBM Plex Serif
  mono: IBM Plex Mono
monaco: false
download: false                     # Q3: PDF via the browser exporter, kept outside the repo
drawings:
  enabled: false
transition: fade
layout: cover
---
```

Seções importadas por `src:` para manter cada arquivo curto:

```md
---
src: ./pages/01-intro.md        # slides 1–5
---
---
src: ./pages/02-blockchain.md   # slides 6–8
---
---
src: ./pages/03-replication.md  # slides 9–12
---
---
src: ./pages/04-demo.md         # slides 13–16
---
---
src: ./pages/05-closing.md      # slides 17–20
---
---
src: ./pages/90-appendix.md     # A1–A3
---
```

### Estilos (`apps/slides/styles/index.css`)

```css
@import '@fontsource/ibm-plex-serif/500.css';
@import '@fontsource/ibm-plex-serif/600.css';
@import '@fontsource/ibm-plex-sans/400.css';
@import '@fontsource/ibm-plex-sans/500.css';
@import '@fontsource/ibm-plex-sans/600.css';
@import '@fontsource/ibm-plex-mono/400.css';
@import '@fontsource/ibm-plex-mono/500.css';

/* Tokens copied from DESIGN.md (source of truth: apps/web/assets/css/main.css). */
:root {
  --paper: #fbfaf7;
  --ink-950: #111d39;
  --ink-700: #254483;
  --ledger-200: #dad8cf;
  --ledger-600: #515a6d;
  --state-valid: #006045;
  --state-tampered: #c70036;
  --state-degraded: #973c00;
  --instance-web01: #254483;
  --instance-web02: #007595;
  --slidev-theme-primary: var(--ink-700);
}

.slidev-layout { background: var(--paper); color: var(--ink-950); font-size: 1.5rem; line-height: 1.5; }
.slidev-layout h1, .slidev-layout h2 { font-family: var(--slidev-font-serif, 'IBM Plex Serif'), serif; font-weight: 600; }
.slidev-layout code, .data { font-family: 'IBM Plex Mono', ui-monospace, monospace; font-variant-numeric: tabular-nums; }
```

O teste de tokens (FR-008) confere que as cores acima existem com o mesmo valor no front-matter do `DESIGN.md`, para a cópia não divergir.

### Layouts (`apps/slides/layouts/`)

| Layout | Uso | Notas |
|--------|-----|-------|
| `cover.vue` | slide 1 | Marca em serifada grande, subtítulo, bloco de metadados (disciplina, professor, aluno, instituição, data) em `ledger-600`; selo "nº 0" decorativo à direita (o gênese) |
| `section.vue` | slides 6, 9 | Título serifado + número da seção como selo; nada mais |
| `demo.vue` | slides 13–15 | Faixa "Demonstração ao vivo — Ato N", lista dos cenários (Tnn + o que observar), URL da aba em mono; ícone `lucide-monitor-play` |
| `default` | resto | Herda do tema; estilos acima |

### Componentes (`apps/slides/components/`)

| Componente | Props | Desenho |
|------------|-------|---------|
| `ClusterDiagram.vue` | `highlight?: 'lb' \| 'web' \| 'nodes' \| 'none'` | Mesma geometria da Figura 1 do enunciado: Usuário → HAProxy → WEB-01/WEB-02 → nó 01 coordenador → nós 02/03 réplicas; leitura alternativa às réplicas em tracejado; volumes como etiquetas. Cores de instância nas webs, papel por extenso nos nós |
| `ChainDiagram.vue` | `blocks?: number` (padrão 3), `tamperedIndex?: number` | Selos nº 0…n com elos "`…a1f3` = `…a1f3`"; com `tamperedIndex`, o selo vira "Selo violado" (rosa) e os seguintes "Não confiável" (âmbar tracejado), como no `BlockLedger` |
| `WriteSequence.vue` | `variant: 'ack' \| 'timeout'` | Diagrama de sequência em SVG com 4 colunas (Web, Coordenador, Réplica 1, Réplica 2) e os passos numerados; com `v-click` revela 1 passo por clique; `timeout` mostra o 503 `NO_REPLICA_ACK` |
| `ScenarioTable.vue` | `scenarios: { id: string; title: string; expected: string }[]` | Tabela T01–T10 com ícone `lucide-circle-check` e texto; dados vêm do slide (não do componente) |

Cada componente tem `data-state`/`aria-label` nos elementos com estado, para leitura acessível no modo apresentador.

### Conteúdo e notas

- Cada slide termina com `<!-- … -->` (nota do apresentador). Formato fixo das notas:

  ```md
  <!--
  ⏱ 1:00
  Abertura: "Todo o sistema roda em 6 contêineres no Docker Compose…"
  - HAProxy é o único ponto de entrada (porta 8080).
  - As duas webs são idênticas e sem estado.
  - Coordenador fixo ordena as escritas; réplicas guardam cópias independentes.
  Transição: "E como é uma requisição passando por isso?"
  -->
  ```
- Textos de tela citados nos slides de demo são os reais da web (spec 005): "Imóvel IMV001 registrado no bloco nº 1", "Escritas bloqueadas", "Cadeia adulterada — bloco nº 1", "Selo violado", "Requisição atendida pelo servidor WEB-01", "(fallback)".
- Código nos slides 7 e 10: trechos curtos (≤ 12 linhas) copiados de `packages/chain-core/src/hash.ts` e `apps/node/src/properties/write.service.ts`, com destaque de linhas do Shiki (local, já embutido no Slidev).

### Roteiro (`docs/demo.md`)

Estrutura fixa por cenário (permite ler em voz alta e testar):

```md
### T05 — Desligar um nó não coordenador

**Requisito**: RD05 (coordenador + 1 réplica ainda confirmam).
**Partida**: 3 nós no ar, IMV001 de João Souza.

1. Terminal: `docker compose stop node-replica-2`
2. Aba `/cluster`: o cartão da réplica 2 fica "Indisponível"; o resumo continua "Escritas disponíveis".
3. Aba `/`: "Cadastrar imóvel" → `IMV002`, "Rua B, 200", "Ana Costa".

**Esperado**: aviso "Imóvel IMV002 registrado no bloco nº 3" (HTTP 201).
**Fala**: "Basta o coordenador e uma réplica gravarem para o bloco ser confirmado."
**Próximo estado**: réplica 2 parada (o T06 continua daqui).
```

Seções: 0 Preparação (véspera, T−30, T−5) · Ato 1 (T01–T03) · Ato 2 (T04–T07) · Ato 3 (T08–T10) · Encerramento · Se algo der errado · Cola rápida (tabela de uma página).

Tempos de espera documentados a partir da configuração real: HAProxy `inter 1s fall 2 rise 2` (≈ 2 s para tirar/devolver uma web), ack `ACK_TIMEOUT_MS` = 2 s (T06), painel `/cluster` atualiza a cada 5 s (ou "Verificar integridade" na hora), réplica sincroniza no startup (T07, T08).

### Testes (`apps/slides/test/`)

| Arquivo | Casos (~12) |
|---------|-------------|
| `slides.test.ts` | carrega `slides.md` com `@slidev/parser/fs` (resolve os `src:`); total = 23; cada slide tem `note` não vazia e com `⏱`; layouts usados existem (`cover`, `section`, `demo`); termos obrigatórios aparecem no texto + notas (RF01–RF08, RD01–RD08, SHA-256, gênese, `previousHash`, T01–T10, `X-Served-By`); nenhuma URL `http(s)://` fora de `localhost` e do repositório; tokens de cor iguais ao `DESIGN.md` |
| `demo-runbook.test.ts` | lê `docs/demo.md`; títulos `### T01` … `### T10` na ordem; cada `docker compose (stop\|start\|restart\|exec …) <serviço>` usa serviços do `docker-compose.yml` (parse simples da chave `services:`); todo `./scripts/*`, `scripts/*` e `http/*.http` citado existe; toda `localhost:<porta>` está nas portas publicadas ou é 3030; os textos de tela da lista `UI_STRINGS` existem em `apps/web` (busca no código-fonte) |

`apps/slides/package.json`:

```json
{
  "scripts": {
    "dev": "slidev slides.md --open false",
    "build": "slidev build slides.md",
    "check:offline": "node scripts/check-offline.ts",
    "test": "node --test test/"
  }
}
```

Raiz (`package.json`): `test:slides` = `pnpm --filter @sd/slides test`, adicionado ao agregado `test`; atalhos `slides` e `slides:build`.

`scripts/check-offline.ts` (em `apps/slides/`): percorre `dist/` e falha se achar `fonts.googleapis`, `fonts.gstatic`, `fonts.bunny`, `cdn.jsdelivr`, `unpkg.com` ou `esm.sh`.

### README (passada final)

Ordem nova (o resto do conteúdo atual é mantido e reorganizado, não reescrito):

1. O que é (2 frases + link para o enunciado resumido) e status: specs 001–006 implementadas.
2. Pré-requisitos e instalação (sem mudança).
3. **Como rodar o cluster** (subir, portas, URLs, `down -v` para limpar).
4. **Testes** (`pnpm test` com `test:slides`) e **smoke**.
5. **Slides**: `pnpm slides`, modo apresentador, build, PDF pelo exportador do navegador.
6. **Demonstração**: link para `docs/demo.md` e a cola rápida.
7. Arquitetura, API dos nós, BFF, Design e Spec Kit (seções atuais).

## Estrutura do repositório

```text
apps/slides/
├── package.json                 # scripts dev/build/test/check:offline; deps fontsource, lucide, @slidev/parser
├── slides.md                    # headmatter + imports por seção
├── pages/
│   ├── 01-intro.md              # 1–5
│   ├── 02-blockchain.md         # 6–8
│   ├── 03-replication.md        # 9–12
│   ├── 04-demo.md               # 13–16
│   ├── 05-closing.md            # 17–20
│   └── 90-appendix.md           # A1–A3
├── layouts/{cover,section,demo}.vue
├── components/{ClusterDiagram,ChainDiagram,WriteSequence,ScenarioTable}.vue
├── styles/index.css
├── public/screens/              # capturas da spec 005 para o anexo A3 (PNG, sem dados reais)
├── scripts/check-offline.ts
└── test/{slides,demo-runbook}.test.ts
docs/demo.md                     # roteiro ao vivo (pt-BR)
README.md                        # passada final
package.json                     # test:slides, slides, slides:build
specs/006-slides-demo/{spec,plan,tasks}.md
```

## Fases de implementação

- **A — Setup**: dependências, headmatter, `styles/index.css`, divisão em `pages/`, build offline verde com o conteúdo antigo.
- **B — Visual**: layouts `cover`/`section`/`demo` e os 4 componentes; um slide de prova por componente.
- **C — Conteúdo**: 20 + 3 slides com notas; trechos de código; capturas no anexo.
- **D — Roteiro**: `docs/demo.md` completo; ensaio real no notebook com cronômetro, ajustando tempos e textos.
- **E — Verificação**: testes `node:test`, `check:offline`, `pnpm test`/`smoke`, capturas dos slides em 1280×720.
- **F — Acabamento**: README, scripts da raiz, PR com capturas e saída dos testes.

## Riscos e mitigações

| Risco | Mitigação |
|-------|-----------|
| R1 — Slidev ainda buscar fontes do Google | `fonts.provider: none` + `check:offline` no `dist/` + navegação no `dev` sem internet |
| R2 — Exportar PDF exigir Playwright | Exportador do navegador (`/export`); nenhuma dependência nova (Q3) |
| R3 — Tokens do slide divergirem da web | Teste compara as cores com o front-matter do `DESIGN.md` |
| R4 — Roteiro envelhecer em relação ao código | `demo-runbook.test.ts` confere serviços, arquivos, portas e textos de tela |
| R5 — Demo falhar ao vivo (Docker lento, projetor) | Preparação T−30 com `pnpm smoke`; imagens já construídas (sem `--build` no dia); contingência + anexo A3 com capturas |
| R6 — Texto pequeno ou cortado no projetor | `canvasWidth: 1280`, corpo 24 px, ≤ 6 linhas por slide, capturas 1280×720 no PR |
| R7 — `@slidev/theme-default` "latest" mudar | Fixar a versão já resolvida no lockfile em vez de `latest` |
| R8 — Tempo estourar | Tempos nas notas (`⏱`), cronômetro do modo apresentador, slide 17 e T09 marcados como "pode cortar" |

## Complexidade

Sem desvios da constituição. Dependências novas só em `apps/slides`: as 3 fontes `@fontsource` e `@iconify-json/lucide` (as mesmas da web) e `@slidev/parser` explícito (já transitivo). Nenhuma mudança fora de `apps/slides`, `docs/`, `README.md`, `package.json` da raiz e `specs/`.
