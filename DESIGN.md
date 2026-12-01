---
name: Cartório Digital Distribuído
description: Livro de matrículas de um cartório, distribuído num cluster — papel e tinta de carimbo, selos encadeados por hash.
colors:
  paper: "#fbfaf7"
  ink-950: "#111d39"
  ink-700: "#254483"
  ink-300: "#93b2e3"
  ledger-50: "#f5f4ef"
  ledger-100: "#ebe9e2"
  ledger-200: "#dad8cf"
  ledger-300: "#bdbdb7"
  ledger-500: "#6a7183"
  ledger-600: "#515a6d"
  ledger-800: "#222c40"
  ledger-900: "#151e31"
  ledger-950: "#0c1322"
  valid-light: "#006045"
  valid-dark: "#00d492"
  tampered-light: "#c70036"
  tampered-dark: "#ff637e"
  degraded-light: "#973c00"
  degraded-dark: "#ffb900"
  instance-web01-light: "#254483"
  instance-web02-light: "#007595"
  instance-web01-dark: "#93b2e3"
  instance-web02-dark: "#53eafd"
typography:
  display:
    fontFamily: "IBM Plex Serif, ui-serif, Georgia, serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.2
  heading:
    fontFamily: "IBM Plex Serif, ui-serif, Georgia, serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "IBM Plex Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "IBM Plex Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4
  data:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  sm: "6px"
  md: "8px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.ink-700}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    padding: "8px 14px"
  seal-valid:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-700}"
    rounded: "{rounded.md}"
  seal-tampered:
    textColor: "{colors.tampered-light}"
    rounded: "{rounded.md}"
  telemetry-pill:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-950}"
    rounded: "{rounded.full}"
    padding: "8px 16px"
---

# DESIGN.md — Cartório Digital Distribuído

Gerado na spec 005 a partir do código em `apps/web` (fonte normativa: `apps/web/assets/css/main.css` e `apps/web/app.config.ts`).

## Overview

Modo **Operate** do Impeccable: uma ferramenta de demonstração, não uma página de venda. O mundo é o **livro de matrículas do cartório de registro de imóveis**: papel claro, tinta azul-marinho de carimbo, atos numerados. O mundo empresta tipografia, paleta, densidade e **um gesto de assinatura**; os controles continuam os do Nuxt UI.

**Assinatura: "o elo entre selos".** Cada bloco é um selo numerado (círculo com "nº N"). Entre dois selos, o `ChainLink` mostra o fim do `hash` do anterior e o fim do `previousHash` do seguinte. No T08, o bloco adulterado vira **Selo violado** (rosa, pulso único) e os seguintes ficam **Não confiável** (âmbar, borda tracejada).

Dois temas (Q1): **claro** é o padrão (projetor em sala iluminada); **escuro** é "o mesmo livro à noite", trocado pelo botão sol/lua no cabeçalho e lembrado pelo navegador. A preferência do sistema operacional é ignorada de propósito: a apresentação sempre começa no claro.

## Colors

- **Paper / ledger (neutro)**: `--color-ledger-50…950`, do papel (`#f5f4ef`) à tinta noturna (`#0c1322`). No claro o fundo é `#fbfaf7`; no escuro, `ledger-950`.
- **Ink (primária)**: `--color-ink-50…950`. Ações usam `ink-700` no claro e `ink-300` no escuro (texto do botão vira `ledger-950`).
- **Estados** (sempre com ícone + palavra):

| Estado | Significado | Claro | Escuro | Ícone Lucide |
|--------|-------------|-------|--------|--------------|
| `valid` | íntegro / disponível | emerald-800 | emerald-400 | `shield-check` |
| `tampered` | adulterado | rose-700 | rose-400 | `shield-alert` |
| `offline` | fora do ar | rose-700 | rose-400 | `server-off` |
| `untrusted` | depois de um selo violado | amber-800 | amber-400 | `shield-question` |
| `degraded` | fallback / escritas bloqueadas | amber-800 | amber-400 | `triangle-alert` |

- **Identidade das instâncias web** (nunca usada como estado): `--instance-a` (WEB-01, tinta) e `--instance-b` (WEB-02, ciano). Usada no ponto da `TelemetryPill`, na `RequestSplitBar` e na topologia.
- Superfícies tingidas de estado usam o mesmo tom em 5–8 % de opacidade (`bg-error/8`), com borda inteira; nunca barra lateral.

## Typography

- **IBM Plex Serif** 500/600: títulos de página (`text-3xl`), de seção (`text-xl`), selos e nomes de proprietário.
- **IBM Plex Sans** 400/500/600: interface e corpo (16 px; mínimo 14 px).
- **IBM Plex Mono** 400/500: só dados — hashes, IDs de imóvel, nomes de nó/instância, URLs, timestamps crus. Nunca como fantasia "técnica".
- Números com `tabular-nums` (utilitário `tabular`). Acima de 1600 px a escala inteira sobe 12,5 % (`html { font-size: 112.5% }`) para o projetor em 1920×1080.
- Fontes empacotadas por `@fontsource` (subconjuntos latin + latin-ext); `@nuxt/fonts` desligado (`ui.fonts: false`).

## Layout

- Coluna única `max-w-6xl`, cabeçalho com marca à esquerda e navegação + alternador de tema à direita; rodapé alinhado à esquerda (o canto inferior direito pertence à `TelemetryPill`).
- `/cluster`: resumo (4 estados) → 3 cartões de nó → topologia → balanceamento. Em 1280×720 o resumo e os cartões (T05/T08/T10) cabem sem rolagem.
- `/blockchain`: seletor de nó + faixa com o estado da cópia → coluna de selos ligados pelos elos.

## Elevation & Depth

Plano por padrão: bordas de 1–2 px em vez de sombras. A única sombra é a da `TelemetryPill` (`0 6px 20px -8px`), que flutua sobre o conteúdo. Modais herdam o overlay do Nuxt UI.

## Shapes

Raio base `0.375rem` (`--ui-radius`); cartões `rounded-lg`; selos e pílula totalmente redondos. Bordas tracejadas significam ausência ou desconfiança (nó fora do ar, bloco não confiável, instância sem resposta).

## Components

| Componente | Papel |
|------------|-------|
| `HashText` | hash/ID em mono, abreviado no meio (`a1b2c3d4…b8c9d0`), valor completo no `title`, botão copiar só em contexto seguro |
| `BlockLedger` + `ChainLink` | assinatura: selos numerados, dados legíveis, `hash`/`previousHash`, JSON recolhível, estados `valid`/`tampered`/`untrusted` |
| `NodeCard` | papel por extenso, borda + tinta de estado, motivo traduzido (`integrityReasonLabel`) |
| `ClusterSummary` | quatro estados com ícone + palavra |
| `ClusterTopology` | HAProxy → WEB-01/WEB-02 → coordenador → réplicas em CSS + SVG inline |
| `RequestSplitBar` | divisão das 10 requisições do T03 e marcas numeradas na ordem |
| `TelemetryPill` | RF07 fixo: "Requisição atendida pelo servidor …" + "Dados do nó: … (fallback)" |
| `PropertyLedger` | tabela de matrículas |
| `OwnershipTimeline` | linha do tempo de proprietários, atual destacado |
| `ThemeToggle` | sol/lua, rótulos "Ativar tema claro/escuro" |

Todos expõem `data-state` quando têm estado; os testes verificam atributo e texto, não classes.

## Do's and Don'ts

- **Faça**: cor + ícone + palavra para todo estado; `HashText` para qualquer hash; `font-serif` só em títulos; testar nos dois temas.
- **Faça**: um único momento de movimento — entrada dos selos (≤ 300 ms) e um pulso no selo violado; nada com `prefers-reduced-motion`.
- **Não faça**: rótulos acima de títulos (eyebrows), barra lateral em caixa arredondada, texto em gradiente, vidro decorativo, sombra dura deslocada, roxo, emoji como ícone, mono como fantasia.
- **Não faça**: buscar fontes ou ícones na internet; recalcular hashes no navegador; inventar estado que os nós não reportaram.
