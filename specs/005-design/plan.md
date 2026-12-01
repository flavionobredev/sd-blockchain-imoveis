# Plano de implementação: 005 — Design (Impeccable): "Cartório Digital Distribuído"

**Branch**: `feat/005-design` (a partir de `main`, após aprovação deste PR de docs) | **Data**: 2026-11-30 | **Spec**: [spec.md](./spec.md)

## Resumo

Refinamento visual de `apps/web` sem mudar comportamento. O tema do Nuxt UI v4 ganha uma paleta própria ("tinta" azul-marinho sobre "papel"), tipografia IBM Plex empacotada localmente e um mapeamento único de estados (`valid`, `tampered`, `offline`, `degraded`, `untrusted`). Seis componentes novos contam os conceitos da apresentação: `HashText`, `BlockLedger`/`ChainLink` (a assinatura visual: selos encadeados), `ClusterTopology`, `RequestSplitBar`, `TelemetryPill` e `OwnershipTimeline`. O trabalho segue o fluxo do Impeccable: `context` → `init` (PRODUCT.md) → direção fixada pelo brief → `craft-floor` antes de cada edição → `shot`/`audit` para verificar. Testes da 004 e `pnpm smoke` seguem verdes; entram testes de componente para os novos estados.

## Verificação da constituição

| Princípio | Como esta spec atende |
|-----------|------------------------|
| I. Fidelidade ao enunciado | Nenhum RF muda; a tela passa a explicar RF05–RF08 e T03/T04/T08/T10 de forma visível |
| II. Simplicidade | Sem biblioteca nova de UI, gráfico ou animação; topologia e barra em CSS/SVG inline; sem Playwright; um único momento animado |
| III. TypeScript | Componentes Vue com `<script setup lang="ts">`; utilitários puros em TS |
| IV. Regra de réplica | Inalterada; a tela só mostra "Escritas bloqueadas" a partir do `summary.writesAvailable` |
| V. Testes | Declarados: unit + componente (`@nuxt/test-utils`) para os novos componentes; integração e smoke da 004 seguem como regressão |
| VI. pt-BR | Textos de tela, PRODUCT.md, DESIGN.md e specs em pt-BR |
| VII. Código em inglês | Tokens (`--color-ink-500`), componentes, `data-state`, arquivos e testes em inglês |
| VIII. Rede Docker | Sem mudança |
| IX. Sem segredos | Sem mudança |
| Stack: Design | Impeccable usado como previsto ("uso visual na spec 005") |

**Gate**: ✅ Q1–Q5 resolvidas em 2026-12-01 (Q1 = claro + escuro; Q2–Q5 = propostas aceitas).

## Contexto técnico

| Item | Valor |
|------|-------|
| Framework | Nuxt 4.7 SSR, `@nuxt/ui` v4, Tailwind v4 (sem mudança de versão) |
| Tema | `app.config.ts` (`ui.colors`, slots de componentes quando necessário) + `@theme static` em `assets/css/main.css` |
| Fontes | `@fontsource/ibm-plex-serif` (500, 600), `@fontsource/ibm-plex-sans` (400, 500, 600), `@fontsource/ibm-plex-mono` (400, 500) — arquivos com `unicode-range` latin + latin-ext |
| Ícones | `@iconify-json/lucide` local (já instalado na 004) |
| Desligar | `ui: { fonts: false }` no `nuxt.config.ts` (sem `@nuxt/fonts`) |
| Modo de cor (Q1) | `ui.colorMode` ligado; `colorMode: { preference: 'light', fallback: 'light' }`; `ThemeToggle.vue` no cabeçalho; tokens `.dark` em `main.css` |
| Testes | Vitest 4 + `@nuxt/test-utils` 4 (projetos `unit`, `unit:components`, `integration` da 004) |
| Verificação visual | `.cursor/skills/impeccable/scripts/impeccable shot` e `audit` contra o `pnpm --filter @sd/web dev` ou o cluster `:8080` |

## Fluxo do Impeccable

1. `impeccable context` uma vez (carrega PRODUCT.md/DESIGN.md se existirem).
2. `impeccable init` → `PRODUCT.md` (produto, público: professor e turma; cena: sala com projetor; modo Operate).
3. Direção **fixada pelo brief** (§ "Direção visual" da spec): o brief vence; registrar no DESIGN.md. Se o Impeccable exigir `concept-seed` para mundo novo, rodar com `--mode operate` e registrar que a direção do brief foi mantida.
4. Ler `reference/craft-floor.md` antes de cada edição de UI (proibições: eyebrow acima de título, barra lateral em caixa arredondada, texto em gradiente, vidro decorativo, sombra dura, mono como fantasia, emoji como ícone).
5. Implementar por tela; a cada lote, uma rodada de `impeccable shot` nas larguras 1280 e 1920.
6. `impeccable audit` (contraste, foco, estados) e `impeccable document` → `DESIGN.md` final com tokens.

## Projeto técnico

### Tokens (`assets/css/main.css`)

```css
@import 'tailwindcss';
@import '@nuxt/ui';
@import '@fontsource/ibm-plex-serif/500.css';
@import '@fontsource/ibm-plex-serif/600.css';
@import '@fontsource/ibm-plex-sans/400.css';
@import '@fontsource/ibm-plex-sans/500.css';
@import '@fontsource/ibm-plex-sans/600.css';
@import '@fontsource/ibm-plex-mono/400.css';
@import '@fontsource/ibm-plex-mono/500.css';

@theme static {
  --font-sans: 'IBM Plex Sans', system-ui, sans-serif;
  --font-serif: 'IBM Plex Serif', Georgia, serif;
  --font-mono: 'IBM Plex Mono', ui-monospace, monospace;

  /* "ink": stamp-ink navy used as the primary color (50–950). */
  --color-ink-50: …; /* … */ --color-ink-950: …;

  /* Web instance identities (never reused as state colors). */
  --color-instance-web01: var(--color-ink-700);
  --color-instance-web02: var(--color-cyan-700);
}

:root {
  --ui-bg: #fbfaf7;          /* paper */
  --ui-text: var(--color-ink-950);
  --ui-radius: 0.375rem;
}

.dark {
  --ui-bg: #0b1220;          /* the ledger at night: deep navy */
  --ui-text: #e6e9f0;
}

::selection { background: var(--color-ink-100); color: var(--color-ink-950); }
:focus-visible { outline: 2px solid var(--color-ink-600); outline-offset: 2px; }
.tabular { font-variant-numeric: tabular-nums; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
```

Valores exatos da escala `ink` saem da rodada de `audit` (alvo: `ink-600` sobre papel ≥ 7:1, `ink-500` ≥ 4,5:1).

### `app.config.ts` (novo)

```ts
export default defineAppConfig({
  ui: {
    colors: { primary: 'ink', neutral: 'stone', success: 'emerald', error: 'rose', warning: 'amber', info: 'cyan' },
  },
});
```

### Utilitários puros (`utils/`)

| Arquivo | Função |
|---------|--------|
| `format.ts` (existe) | + `middleTruncate(value, head = 8, tail = 6)`; `shortHash` passa a usá-la |
| `node-state.ts` (novo) | `nodeVisualState(node): 'valid' \| 'tampered' \| 'offline'`; `blockVisualState(index, integrity): 'valid' \| 'tampered' \| 'untrusted'`; `integrityReasonLabel(reason)`; `roleDescription(role)`; `stateIcon(state)` |

### Componentes

| Componente | Novo / alterado | Notas |
|------------|-----------------|-------|
| `HashText.vue` | novo | mono, `middleTruncate`, `title` completo, botão "Copiar" só se `navigator.clipboard` existir, toast "Hash copiado" |
| `BlockLedger.vue` | novo (substitui `BlockList.vue`) | selos "Bloco nº N" + operação; `data` em lista de campos legíveis (não JSON cru) com "Ver JSON" recolhível; recebe `integrity` |
| `ChainLink.vue` | novo | elo entre selos: fim do `hash` anterior = fim do `previousHash` seguinte; estados `valid` / `untrusted` |
| `NodeCard.vue` | alterado | `data-state`, borda + fundo inteiros, papel por extenso, `HashText` no `lastHash`, motivo traduzido |
| `ClusterSummary.vue` | alterado | faixa de estados com ícone + palavra; "Escritas bloqueadas" em âmbar |
| `ClusterTopology.vue` | novo (Q5) | grade CSS + linhas SVG inline: HAProxy → WEB-01/WEB-02 → coordenador → réplicas |
| `RequestSplitBar.vue` | novo | barra proporcional + marcas rotuladas; usado pelo `LoadBalancerProbe` |
| `LoadBalancerProbe.vue` | alterado | usa `RequestSplitBar`; frase de resumo ("5 × 5 — alternando" / "Todas por WEB-02") |
| `TelemetryPill.vue` | novo (substitui `ServedByBadge` + `ServedByIndicator`) | mantém o texto RF07 e o `await waitForServedByFetches()` no SSR; ponto na cor da instância; âmbar no fallback |
| `PropertyLedger.vue` | novo (substitui `PropertiesTable.vue`) | `UTable` com colunas tipografadas, `HashText` no ID, estado vazio |
| `OwnershipTimeline.vue` | novo (substitui `PropertyHistory.vue`) | linha do tempo vertical; etapa atual destacada |
| `RegisterPropertyModal.vue`, `TransferForm.vue` | alterados | só visual, confirmação com nº do bloco (Q4) |
| `ThemeToggle.vue` | novo (Q1) | `UButton` sol/lua com `aria-label` "Ativar tema escuro"/"Ativar tema claro", via `useColorMode()` |
| `layouts/default.vue` | alterado | cabeçalho com marca (Q3), navegação ativa, rodapé com o título do trabalho |

Componentes removidos (`BlockList`, `ServedByBadge`, `ServedByIndicator`, `PropertiesTable`, `PropertyHistory`) só depois de os substitutos passarem nos testes; os testes de componente da 004 que os usam migram junto (`served-by-badge.spec.ts` → `telemetry-pill.spec.ts`).

### Textos verificados por testes (mudanças conscientes)

| Teste (004) | Texto atual | Texto novo |
|-------------|-------------|------------|
| `pages.spec.ts` | "Bloco #1" | "Bloco nº 1" |
| `pages.spec.ts`, `node-card.spec.ts` | "Adulterada — bloco 1 (INVALID_HASH)" | "Cadeia adulterada — bloco nº 1" (+ motivo traduzido) |
| `node-card.spec.ts` | "a1b2c3d4e5f6…" | "a1b2c3d4…c9d0" (abreviação no meio) |
| todos | "Requisição atendida pelo servidor …", "Dados do nó: …", "(fallback)", "Verificar integridade", "Disparar 10 requisições", "Cadeia inválida em 1 nó", "Imóvel não encontrado" | **sem mudança** |

## Testes

| Camada | Novos | Total previsto (web) |
|--------|-------|----------------------|
| unit | `format.spec.ts`, `node-state.spec.ts` (~10) | ~41 |
| unit:components | `hash-text`, `block-ledger`, `request-split-bar`, `telemetry-pill`, `node-card` ampliado (~12) | ~19 |
| integration | ajustes de texto no `pages.spec.ts` | 27 |
| e2e | `pnpm smoke` sem mudança | 11 cenários |

Verificação visual (FR-021): roteiro em `specs/005-design/tasks.md` (Fase 6), com capturas `impeccable shot` em 1280×720 e 1920×1080 das 4 telas nos estados normal, T08 (réplica 1 adulterada) e T10 (coordenador parado), anexadas ao PR.

## Estrutura do repositório

```text
PRODUCT.md                      # novo (Impeccable init)
DESIGN.md                       # novo (Impeccable document): tokens, tipografia, estados, assinatura
apps/web/
├── app.config.ts               # novo
├── assets/css/main.css         # tokens, fontes, superfícies do navegador
├── nuxt.config.ts              # ui.fonts desligado; colorMode padrão claro
├── utils/{format,node-state}.ts
├── components/                 # ver tabela
├── layouts/default.vue
└── test/unit/{format,node-state}.spec.ts + components/*.spec.ts
specs/005-design/{spec,plan,tasks}.md
```

## Fases de implementação

- **A — Setup e contexto**: Impeccable `context`/`init`, dependências de fontes, `nuxt.config.ts`, `app.config.ts`, tokens.
- **B — Fundação**: utilitários puros, `HashText`, `TelemetryPill`, layout/cabeçalho.
- **C — Assinatura (US1)**: `BlockLedger` + `ChainLink`, página `/blockchain`.
- **D — Cluster (US2, US3)**: `NodeCard`, `ClusterSummary`, `ClusterTopology`, `RequestSplitBar`, página `/cluster`.
- **E — Imóveis (US5)**: `PropertyLedger`, `OwnershipTimeline`, modal e formulário, páginas `/` e `/properties/[propertyId]`.
- **F — Verificação e docs**: testes, `audit`, `shot`, `DESIGN.md`, README, PR com capturas.

## Riscos e mitigações

| Risco | Mitigação |
|-------|-----------|
| R1 — Tema do Nuxt UI v4 não aceitar cor custom sem configuração extra | Declarar `ink` em `@theme static` (50–950) e, se preciso, `ui.theme.colors` no `nuxt.config.ts`; validar com um `UButton` primário logo na Fase A |
| R2 — `@nuxt/fonts` ainda buscar fontes no build | `ui.fonts: false`; SC-004 confere o `.output` com `grep` |
| R3 — Quebrar hidratação do SSR com `navigator.clipboard` | Detectar a área de transferência só em `onMounted` |
| R4 — Topologia virar enfeite | Só estados reais do `ClusterStatus`; sem animação contínua; se não ajudar no T04/T10, cai (Q5) |
| R5 — Texto dos testes da 004 | Tabela "Textos verificados por testes"; atualizar teste no mesmo commit da mudança |
| R7 — Escuro com contraste ruim ou flash de tema no SSR | Tokens `.dark` próprios conferidos no `audit`; padrão claro e script do `@nuxtjs/color-mode` evitam flash; capturas nos dois temas |
| R6 — Projetor lavar cores | Estados sempre com ícone + palavra; contraste conferido no `audit`; teste real no projetor antes da apresentação (spec 006) |

## Complexidade

Sem desvios da constituição. Nenhuma dependência nova além das três fontes `@fontsource`.
