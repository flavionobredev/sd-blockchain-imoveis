---
layout: section
number: 1
---

# A blockchain

Implementada do zero em `packages/chain-core`, compartilhada pelos 3 nós.

<!--
⏱ 0:05

Abertura: "Primeiro bloco de teoria: a blockchain."
- Sem framework de blockchain: é uma biblioteca TypeScript pequena, usada pelos três nós.

Transição: "Como é um bloco?"
-->

---

# Bloco e hash

<div class="grid-2 block-grid">
<div>

```json
{
  "index": 1,
  "timestamp": "2026-12-01T14:00:00.000Z",
  "data": {
    "operation": "REGISTRATION",
    "propertyId": "IMV001",
    "address": "Rua A, 100",
    "owner": "Maria Silva"
  },
  "previousHash": "6992e283…45e299",
  "hash": "fd70d207…688be1"
}
```

</div>
<div>

- `hash` = **SHA-256** do **JSON canônico** de `index`, `timestamp`, `data` e `previousHash`
- JSON canônico: chaves em ordem alfabética, sem espaços; a ordem lida do disco nunca muda o hash
- Enunciado → código: `imovelId` → `propertyId`, `operacao` → `operation`, `CADASTRO` → `REGISTRATION`

```ts
// packages/chain-core/src/hash.ts
createHash('sha256')
  .update(canonicalJson(
    { index, timestamp, data, previousHash }))
  .digest('hex');
```

</div>
</div>

<style>
.block-grid { grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); align-items: start; }
.block-grid li { font-size: 21px; margin-bottom: 10px; }
.block-grid pre { margin: 0; }
.block-grid ul + div pre, .block-grid .slidev-code-wrapper { margin-top: 12px; }
</style>

<!--
⏱ 0:50

Abertura: "Este é o bloco nº 1 de verdade da demo: o cadastro do IMV001 da Maria Silva."
- Os 5 campos pedidos pelo enunciado: index, timestamp, data, previousHash e hash.
- O hash é SHA-256 sobre uma representação determinística: o JSON canônico, com as chaves ordenadas.
- O código está em inglês (regra do projeto), por isso imovelId virou propertyId.

Transição: "E como os blocos se ligam?"
-->

---

# Encadeamento, gênese e validação

<ChainDiagram />

<div class="checks">
  <div class="panel"><h3>1 · hash confere</h3><p>o SHA-256 recalculado é igual ao <code>hash</code> salvo → senão <code>INVALID_HASH</code></p></div>
  <div class="panel"><h3>2 · elo confere</h3><p><code>previousHash</code> = <code>hash</code> do bloco anterior → senão <code>INVALID_PREVIOUS_HASH</code></p></div>
  <div class="panel"><h3>3 · sequência</h3><p><code>index</code> 0, 1, 2… sem buracos → senão <code>INDEX_OUT_OF_SEQUENCE</code></p></div>
</div>

<style>
.checks { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 24px; }
.checks .panel { padding: 14px 18px; }
.checks h3 { font-size: 22px; margin-bottom: 4px; }
.checks p { font-size: 19px !important; line-height: 1.4 !important; margin: 0; }
</style>

<!--
⏱ 0:50

Abertura: "Cada selo guarda o hash do anterior; é isso que forma a cadeia."
- O gênese é fixo e idêntico nos 3 nós: timestamp 2026-01-01T00:00:00.000Z e previousHash com 64 zeros.
- A validação faz as três verificações do enunciado: hash do conteúdo, hash anterior e sequência.
- Mudar um dado sem recalcular o hash quebra a verificação 1: é o que vamos ver no T08.

Transição: "Com a cadeia definida, como ela fica igual em 3 nós?"
-->
