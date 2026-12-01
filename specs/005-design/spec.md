# Especificação da Feature: 005 — Design (Impeccable): "Cartório Digital Distribuído"

**Branch sugerida**: `docs/005-design` (documentação) → `feat/005-design` (implementação)

**Criada em**: 2026-11-30

**Status**: Rascunho (aguardando revisão do Flávio; questões Q1–Q5 com proposta padrão)

**Entrada**: Elevar o acabamento visual de `apps/web` para a apresentação ao vivo do trabalho de Sistemas Distribuídos, num projetor de sala de aula. A spec 004 entregou as telas com componentes padrão do Nuxt UI; esta spec dá a elas um mundo visual coeso, de **registro de imóveis brasileiro / livro de cartório** ("Cartório Digital Distribuído"), e faz a tela contar sozinha os conceitos de sistemas distribuídos que a banca precisa ver: o encadeamento de hashes da blockchain, o bloco adulterado do T08, os papéis de coordenador e réplica, a divisão do balanceador no T03 e a telemetria RF07 (instância web e nó) sempre visível. Nada muda no comportamento: rotas do BFF, contratos, RF01–RF08, RD08, os 123 testes e o `pnpm smoke` continuam passando. Fluxo de trabalho com o Impeccable (instalado na 001, Constituição "Stack": "uso visual na spec 005").

## Contexto e mapeamento com o enunciado

| Item | Hoje (004) | O que a 005 entrega |
|------|------------|---------------------|
| RF01 — Cadastro | Modal padrão | Formulário com rótulos claros, validação inline e confirmação "Imóvel IMV001 registrado no bloco nº 1" com o selo do bloco |
| RF02 — Listagem | `UTable` padrão | Tabela de "livro de registro": ID em fonte monoespaçada, dono atual em destaque, data com numerais tabulares, estado vazio que orienta o cadastro |
| RF03 / RF04 — Transferência e histórico | Tabela de histórico | Linha do tempo vertical de proprietários (cadastro → transferências), cada etapa com o nº do bloco e o hash abreviado |
| RF05 — Blockchain | Cartões empilhados | **Assinatura visual**: livro de blocos encadeados por "elos" que mostram `hash` do bloco *n* = `previousHash` do bloco *n+1* |
| RF06 — Integridade | Badge "Adulterada — bloco 1" | Alerta vermelho inconfundível no nó e no bloco adulterado ("Selo violado"), com motivo em pt-BR e a partir de onde a cadeia deixa de ser confiável |
| RF07 — Servidor | Dois badges no canto | Pílula de telemetria fixa: "Requisição atendida pelo servidor WEB-0X" + nó que forneceu os dados, com cor de instância e âmbar quando houve fallback |
| RF08 — Monitoramento | 3 cartões + badges | Topologia do cluster (HAProxy → WEB-01/WEB-02 → coordenador → réplicas) com estados, mais os cartões por nó com papel explícito |
| T03 — Round Robin | Contagem em badges | Barra de divisão WEB-01 × WEB-02 e a sequência das 10 requisições como marcas coloridas por instância |

| Cenário | O que a plateia vê no projetor |
|---------|--------------------------------|
| T01 / T02 | Novo registro aparece no livro; a página do imóvel mostra a linha do tempo Maria → João com os blocos nº 1 e nº 2 |
| T03 | "Disparar 10 requisições": barra 5 × 5 e marcas alternando WEB-01/WEB-02 |
| T04 | Mesma barra 0 × 10 com WEB-01 parado; topologia marca WEB-01 como indisponível (pela visão do HAProxy, via contagem) |
| T05 / T06 | Nó parado em vermelho "Indisponível"; resumo "Escritas disponíveis" vira "Escritas bloqueadas"; erro do cadastro em alerta legível |
| T07 | Os 3 cartões voltam com o mesmo tamanho e o mesmo `lastHash` (hash abreviado idêntico lado a lado) |
| T08 | Cartão da réplica em vermelho "Cadeia adulterada — bloco nº 1"; na Blockchain, escolhendo a réplica, o bloco 1 aparece com "Selo violado" e os seguintes como "não confiáveis" |
| T09 | Mesmo livro após o restart |
| T10 | Pílula âmbar "Dados do nó replica-1 (fallback)"; topologia mostra o coordenador fora e "Escritas bloqueadas" |

### Correspondência de termos (Constituição § VII)

| Tela (pt-BR) | Código / token |
|--------------|----------------|
| Livro de registro | `PropertyLedger` (componente) |
| Livro de blocos / elo | `BlockLedger`, `ChainLink` |
| Selo violado / cadeia adulterada | estado `tampered` |
| Íntegra / válida | estado `valid` |
| Indisponível | estado `offline` |
| Fallback / degradado | estado `degraded` |
| Telemetria (servidor / nó) | `TelemetryPill` |
| Divisão do balanceador | `RequestSplitBar` |
| Topologia do cluster | `ClusterTopology` |
| Tinta (cor primária) / papel (fundo) | tokens `--color-ink-*`, `--ui-bg` |

## Direção visual

**Modo Impeccable: Operate** (o visitante completa tarefas e lê estados). O mundo empresta só quatro coisas: tipografia, paleta, densidade e **uma assinatura**; a navegação, os controles e o layout continuam os padrões do Nuxt UI (botões, inputs, selects, tabelas, modal).

- **Mundo**: o cartório de registro de imóveis brasileiro e o seu livro de matrículas: papel claro, tinta azul-marinho de carimbo, selos numerados, numeração de atos ("Ato nº 2"). Sóbrio, institucional, editorial. **Não** vira fantasia (nada de papel pautado no lugar da tabela, texturas, carimbos tortos ou brasões).
- **Assinatura** (*signature move*): **o elo entre selos**. Cada bloco é um selo numerado ("Bloco nº 3") e, entre dois blocos, um elo mostra o `hash` do anterior batendo com o `previousHash` do próximo. Num nó adulterado, o selo do bloco afetado aparece **violado** (vermelho) e os elos dali em diante ficam marcados como não confiáveis. A mesma ideia aparece em miniatura no histórico do imóvel e no `lastHash` dos cartões do cluster.
- **Tipografia**: serifada institucional para títulos (voz de documento), sans neutra para interface e monoespaçada **só** para dados (hashes, IDs, contagens de blocos), sempre com numerais tabulares.
- **Paleta**: fundo "papel" quase branco quente, texto "tinta" azul-marinho, primária azul de carimbo. Cores de estado com significado fixo: **esmeralda** = íntegro/disponível, **rosa** = adulterado/indisponível, **âmbar** = degradado/fallback. Cores de instância (WEB-01, WEB-02) distintas das cores de estado. Nada de gradientes roxos, texto em gradiente, vidro/blur decorativo ou sombras duras.
- **Densidade**: legível no projetor a 1280×720: corpo ≥ 16 px, nenhum texto < 14 px, contraste AA, estados nunca só por cor (sempre ícone + texto).

## User Scenarios & Testing

### História 1 — Ler a cadeia como um livro de selos (Prioridade: P1) 🎯 MVP

Como apresentador, quero mostrar a blockchain de um jeito que a plateia entenda em segundos que cada bloco aponta para o anterior pelo hash.

**Teste independente**: teste de componente de `BlockLedger`/`ChainLink` com uma cadeia válida e uma com `invalidIndex`.

1. **Dado** uma cadeia válida, **Quando** abro `/blockchain`, **Então** vejo os blocos como selos numerados (nº 0 "Gênese", nº 1 "Cadastro", nº 2 "Transferência"), e entre cada par um elo esmeralda "hash confere" mostrando o fim do `hash` anterior e o fim do `previousHash` seguinte.
2. **Dado** `./scripts/tamper-replica.sh` na réplica 1, **Quando** escolho "replica-1", **Então** o bloco nº 1 aparece com borda e fundo rosados e o carimbo "Selo violado: o hash gravado não confere com o conteúdo"; os blocos seguintes ficam com o aviso "Cadeia não confiável a partir do bloco nº 1".
3. **Quando** clico no ícone de copiar de um hash, **Então** o hash completo vai para a área de transferência e aparece o aviso "Hash copiado".

### História 2 — Ver o cluster e o T08 de longe (Prioridade: P1)

1. **Dado** os 3 nós no ar, **Quando** abro `/cluster` a 1280×720, **Então** vejo sem rolar: topologia, resumo e os 3 cartões; cada cartão diz o papel por extenso ("Coordenador — recebe as escritas" / "Réplica — confirma e serve leituras").
2. **Dado** uma réplica adulterada, **Então** o cartão dela fica rosa com "Cadeia adulterada — bloco nº 1", o motivo legível e a `message` do nó; o resumo diz "Cadeia inválida em 1 nó" em rosa.
3. **Dado** um nó parado, **Então** o cartão fica "Indisponível" com o motivo ("Sem resposta em 1 s") e a topologia apaga aquele nó.
4. **Dado** os nós em sincronia, **Então** os `lastHash` abreviados dos 3 cartões são idênticos e alinhados (T07).

### História 3 — Demonstrar o Round Robin (Prioridade: P1)

1. **Quando** clico em "Disparar 10 requisições", **Então** vejo uma barra dividida WEB-01 × WEB-02 proporcional à contagem e uma fileira de 10 marcas, na ordem, cada uma com a cor e o rótulo da instância (T03).
2. **Dado** `web-01` parado, **Então** a barra mostra 0 × 10 e o texto "Todas as requisições atendidas por WEB-02" (T04).

### História 4 — Saber sempre quem atendeu (Prioridade: P1)

1. Em todas as telas, a pílula fixa mostra "Requisição atendida pelo servidor WEB-0X" (texto do enunciado) com um ponto na cor da instância e, quando houver, "Dados do nó: coordinator".
2. **Dado** um fallback, **Então** a parte do nó fica âmbar: "Dados do nó: replica-1 (fallback)", com o ícone de alerta (T10).

### História 5 — Imóveis e histórico com cara de registro (Prioridade: P2)

1. `/` mostra o livro de registro: ID em mono, dono atual em destaque, data com numerais tabulares; vazio → "Nenhum imóvel registrado ainda" com o botão de cadastro.
2. `/properties/[propertyId]` mostra os dados do imóvel e a linha do tempo dos proprietários, do cadastro às transferências, cada etapa com "Bloco nº N" e o hash abreviado; o formulário de transferência fica ao lado.
3. Erros (409, 422, 503) aparecem em alerta com título curto e a `message` do nó, sem perder o que foi digitado.

### Edge Cases

- IDs de até 40 caracteres e nomes/endereços longos: quebram linha sem estourar a tabela; hashes sempre abreviados no meio (`a1b2c3d4…e5f6a7`), completos no `title` e no copiar.
- Área de transferência indisponível (acesso por IP da rede, contexto não seguro): o botão de copiar some e o hash fica selecionável.
- `prefers-reduced-motion`: sem animação, só troca de estado.
- Cadeia com só o bloco gênese: o livro mostra o selo nº 0 e o texto "Nenhum ato registrado ainda".
- Nó com `invalidIndex: null` (arquivo ilegível): cartão rosa "Cadeia ilegível" sem apontar bloco.
- Projetor com pouco contraste: estados nunca dependem só da cor; ícone + palavra sempre.

## Requisitos funcionais

### Sistema visual

- **FR-001 — Tema**: tema do Nuxt UI configurado em `app.config.ts` (`ui.colors`) e tokens CSS em `assets/css/main.css` (`@theme`), com a cor primária própria `ink` (escala 50–950), neutra `stone`, `success` = esmeralda, `error` = rosa, `warning` = âmbar. Tokens com nomes em inglês.
- **FR-002 — Modo de cor**: só tema claro, sem alternador (Q1); `ui.colorMode` desligado.
- **FR-003 — Fontes offline**: fontes empacotadas por `@fontsource` (Q2), importadas no CSS; o módulo de fontes do Nuxt UI fica desligado para o build não buscar nada na internet. Ícones continuam do `@iconify-json/lucide` local.
- **FR-004 — Tipografia**: escala definida (títulos de página, seção, corpo, legenda), corpo ≥ 16 px, mínimo 14 px, `font-variant-numeric: tabular-nums` em números, mono só para dados.
- **FR-005 — Semântica de estado**: um único mapeamento `valid | tampered | offline | degraded` → cor, ícone e rótulo pt-BR (tabela abaixo), usado por todos os componentes.
- **FR-006 — Superfícies do navegador**: `::selection`, anel de foco, sublinhado de links e barra de rolagem tematizados pela paleta; foco visível em todos os controles.

### Componentes

- **FR-007 — `HashText`**: exibe hash/ID em mono, abreviado no meio, `title` com o valor completo, botão "Copiar" (com `aria-label`) e toast "Hash copiado".
- **FR-008 — `BlockLedger` + `ChainLink`**: substituem `BlockList`; selos numerados e elos entre blocos; recebem `integrity` do nó escolhido para marcar `tampered` no `invalidIndex` e "não confiável" depois dele. Não recalculam hash no navegador: a verdade vem do `/status` do nó (spec 003).
- **FR-009 — `NodeCard`**: estado com borda e fundo inteiros (nunca barra lateral), papel por extenso com ícone, `HashText` no `lastHash`, motivo de integridade traduzido.
- **FR-010 — `ClusterTopology`**: diagrama simples em CSS/SVG inline (Q5): HAProxy → WEB-01/WEB-02 → coordenador → réplica 1/réplica 2; estado dos nós vem do `ClusterStatus`; o das instâncias web vem só do que a tela sabe (a instância que atendeu e a última sondagem do T03), sem rota nova.
- **FR-011 — `RequestSplitBar`**: barra proporcional e fileira de marcas na ordem das requisições, com rótulo de instância em cada marca (não só cor).
- **FR-012 — `TelemetryPill`**: evolução de `ServedByIndicator`/`ServedByBadge`; mantém o texto exato do RF07 e a espera no SSR da 004; âmbar no fallback.
- **FR-013 — `PropertyLedger` e `OwnershipTimeline`**: tabela de imóveis e linha do tempo de proprietários, com estado vazio orientado.
- **FR-014 — Cabeçalho**: nome do produto (Q3), navegação Imóveis/Blockchain/Cluster com item ativo claro; sem rótulos acima de títulos ("eyebrows").

### Movimento

- **FR-015**: um único momento animado: o selo de um bloco recém-registrado entra com um "carimbo" curto (escala + opacidade, ≤ 300 ms, ease-out) e, no T08, o selo violado pulsa uma vez. Tudo desligado com `prefers-reduced-motion`.

### Restrições

- **FR-016 — Sem quebra**: nenhuma mudança em `server/`, `shared/types`, rotas, contratos, Compose ou HAProxy. Textos verificados pelos testes de integração da 004 só mudam junto com o teste, de forma consciente (lista no plano).
- **FR-017 — Idioma**: identificadores, tokens, arquivos, comentários e descrições de teste em inglês; todo texto de tela em pt-BR (§ VII).
- **FR-018 — Artefatos do Impeccable**: `PRODUCT.md` e `DESIGN.md` na raiz do repositório (prosa em pt-BR, tokens em inglês), gerados com o fluxo do Impeccable (`context`, `init`, `document`), para a spec 006 reaproveitar paleta e tipografia nos slides.

### Testes

- **FR-019**: os 123 testes atuais e o `pnpm smoke` continuam passando.
- **FR-020**: novos testes de componente (`mountSuspended`) para `HashText`, `ChainLink`/`BlockLedger`, `RequestSplitBar`, `TelemetryPill` e os estados do `NodeCard`, verificando estado por atributo `data-state` e texto (não por classe CSS); testes unitários para os utilitários puros (abreviação de hash, mapeamento de estado, rótulos de motivo).
- **FR-021 — Verificação visual sem Playwright** (§ II e § V): capturas com `impeccable shot` das 4 telas a 1280×720 e 1920×1080 nos estados normal, T08 e T10, anexadas ao PR (não versionadas); checagem de contraste e acessibilidade com `impeccable audit`. Nenhuma dependência de navegador entra no repositório.

### Fora de escopo

- Tema escuro e alternador (Q1).
- Mudanças no BFF, nos nós, no HAProxy ou no Compose.
- Responsividade para celular além do básico (o alvo é notebook + projetor; telas ≥ 1024 px).
- Slides e roteiro (spec 006), que reaproveitam `DESIGN.md`.
- Novas funcionalidades (busca, filtros, paginação, edição).

## Semântica de estado

| Estado (`data-state`) | Quando | Cor | Ícone (Lucide) | Rótulo |
|-----------------------|--------|-----|----------------|--------|
| `valid` | nó online com cadeia íntegra; elo que confere | esmeralda | `i-lucide-shield-check` | "Íntegra" / "Hash confere" |
| `tampered` | `integrity.valid = false` | rosa | `i-lucide-shield-alert` | "Cadeia adulterada — bloco nº N" / "Selo violado" |
| `offline` | nó sem resposta | rosa (tom mais neutro) | `i-lucide-plug-zap` | "Indisponível" |
| `degraded` | leitura com fallback; escritas bloqueadas com leitura ok | âmbar | `i-lucide-triangle-alert` | "Fallback" / "Escritas bloqueadas" |
| `untrusted` | blocos depois do adulterado | âmbar | `i-lucide-link-2-off` | "Não confiável" |

| Motivo (`integrity.reason`) | Rótulo pt-BR |
|-----------------------------|--------------|
| `INVALID_HASH` | O hash gravado não confere com o conteúdo |
| `INVALID_PREVIOUS_HASH` | O elo com o bloco anterior está rompido |
| `INDEX_OUT_OF_SEQUENCE` | Numeração de blocos fora de sequência |
| `INVALID_GENESIS` | Bloco gênese diferente do esperado |
| `INVALID_DATA` | Dados do bloco inválidos |
| outro / `null` | Cadeia ilegível |

## Cenários de teste (mapeamento)

| Cenário / FR | Camada | Teste | Verificação |
|--------------|--------|-------|-------------|
| FR-007 | unit | `format.spec.ts` | `middleTruncate` mantém início e fim; valores curtos intactos |
| FR-005 | unit | `node-state.spec.ts` | `nodeVisualState` → `valid` / `tampered` / `offline`; rótulos de motivo |
| FR-007 | componente | `hash-text.spec.ts` | texto abreviado, `title` completo, botão "Copiar" com `aria-label` |
| FR-008 / T08 | componente | `block-ledger.spec.ts` | elos `valid`; bloco `invalidIndex` → `tampered`, seguintes `untrusted` |
| FR-009 / T05 / T08 | componente | `node-card.spec.ts` (ampliado) | `data-state` e rótulos dos 3 estados, papel por extenso |
| FR-011 / T03 / T04 | componente | `request-split-bar.spec.ts` | proporção 5 × 5 e 0 × 10, marcas na ordem com rótulo |
| FR-012 / T10 / RF07 | componente | `telemetry-pill.spec.ts` | texto RF07 exato; `degraded` no fallback |
| FR-016 | integration | `pages.spec.ts` (004) | SSR das 4 telas continua com dados e RF07 |
| FR-019 | e2e | `pnpm smoke` | T01–T10 + SC-004 sem regressão |
| FR-021 | visual | `impeccable shot` / `audit` | capturas 1280×720 e 1920×1080; contraste AA |

## Critérios de sucesso

- **SC-001**: `pnpm typecheck`, `pnpm build`, `pnpm test` (2×) e `pnpm smoke` passam; nenhuma mudança fora de `apps/web` (exceto `PRODUCT.md`, `DESIGN.md`, README e specs).
- **SC-002**: contraste AA em todos os estados (texto ≥ 4,5:1; texto grande ≥ 3:1), pelo `impeccable audit`.
- **SC-003**: a 1280×720, `/cluster` mostra topologia, resumo e os 3 cartões sem rolar; o estado de cada nó é legível do fundo da sala (ícone + palavra).
- **SC-004**: `pnpm build` funciona sem internet para fontes: nenhuma URL de `fonts.googleapis`/`fonts.gstatic`/`fonts.bunny` no `.output`.
- **SC-005**: Flávio aprova as capturas anexadas ao PR (normal, T08, T10).

## Pressupostos

- Apresentação num notebook ligado a projetor (1280×720 ou 1920×1080), sala clara.
- Navegador moderno (Chrome/Edge/Firefox) no notebook do Flávio; acesso por `http://localhost:8080` (contexto seguro: área de transferência disponível).
- O professor não dá nota extra por sofisticação (§ II): o visual serve para **explicar**, não para enfeitar.

## Decisões desta spec

- **D-D1 — Só o Nuxt UI + Tailwind v4**: nenhuma biblioteca nova de componentes, gráficos ou animação; topologia e barra em CSS/SVG inline.
- **D-D2 — Verdade vem dos nós**: o navegador não recalcula hashes; o estado de adulteração vem do `/status` (`invalidIndex`, `reason`).
- **D-D3 — Estado por atributo**: componentes expõem `data-state`; testes verificam atributo e texto, não classes CSS.
- **D-D4 — Fontes e ícones locais**: nada buscado na internet no build nem no dia da apresentação.
- **D-D5 — Um momento de movimento** (FR-015), com `prefers-reduced-motion`.
- **D-D6 — Sem Playwright** (§ II): verificação visual com `impeccable shot`/`audit`, capturas no PR.

## Questões em aberto (cada uma com proposta padrão)

- **Q1 — Tema claro ou escuro?** **Proposta**: só tema claro, deliberado e nítido ("papel e tinta"), sem alternador. Projetor em sala iluminada lava fundos escuros, e o mundo de cartório é claro. Alternativa: claro + escuro com alternador (dobra o trabalho de contraste e de capturas).
- **Q2 — Fontes.** **Proposta**: família IBM Plex via `@fontsource` — Plex Serif (títulos), Plex Sans (interface), Plex Mono (hashes/IDs): uma família coesa, institucional, com acentos do português e numerais tabulares. Alternativa: Source Serif 4 + Inter + JetBrains Mono.
- **Q3 — Nome no cabeçalho.** **Proposta**: "Cartório Digital Distribuído" como marca, com o título do trabalho ("Cluster de Alta Disponibilidade com Armazenamento em Blockchain") no `<title>` e no rodapé. Alternativa: só o título do trabalho no cabeçalho.
- **Q4 — Cadastro em modal ou painel?** **Proposta**: manter o modal (fluxo da 004 já testado e rápido de demonstrar), só refinando o visual e a confirmação. Alternativa: painel fixo ao lado da tabela (sem interrupção, mas mexe no layout e nos testes).
- **Q5 — Topologia no `/cluster`.** **Proposta**: incluir o diagrama simples (CSS/SVG inline, sem biblioteca), porque ele mostra a Figura 1 do enunciado viva durante T04/T05/T10. Alternativa: só os cartões e o resumo (menos trabalho, menos didático).
