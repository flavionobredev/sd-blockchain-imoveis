---
layout: section
number: 2
---

# Replicação e tolerância a falhas

Três cópias independentes, um coordenador fixo e confirmação por maioria.

<!--
⏱ 0:05

Abertura: "Segunda parte da teoria: como a cadeia fica igual nos três nós, mesmo com falhas."

Transição: "Começando pela escrita."
-->

---
clicks: 6
---

# Escrita com confirmação por maioria

<WriteSequence variant="ack" :step="$clicks" />

<div class="timeout-callout">
  <lucide-circle-x class="timeout-icon" aria-hidden="true" />
  <p><strong>Sem nenhum ack em 2 s:</strong> o bloco é descartado (nunca chega ao disco do coordenador) e a web recebe <code>503 NO_REPLICA_ACK</code>.</p>
</div>

<style>
.timeout-callout { display: flex; align-items: center; gap: 14px; margin-top: 12px; padding: 12px 18px; border: 1.5px solid var(--color-tampered-light); border-radius: 8px; background: #fff; }
.timeout-callout p { margin: 0; font-size: 21px !important; }
.timeout-icon { flex: none; width: 30px; height: 30px; color: var(--color-tampered-light); }
</style>

<!--
⏱ 1:00

Abertura: "Esta é a regra mais importante do trabalho: um bloco só é confirmado quando o coordenador e pelo menos uma réplica o guardam."
- Passo 1–2: as escritas são serializadas por um mutex no coordenador; o bloco é proposto só na memória.
- Passo 3–4: ele vai para as duas réplicas e o coordenador espera o primeiro ack, por no máximo 2 segundos.
- Passo 5–6: só depois do ack ele grava no próprio disco e responde 201. Essa ordem evita "bloco fantasma" no coordenador.
- Sem ack: descarta e responde 503; a cadeia não avança. É o T06.

(Cada clique revela um passo: são 6 cliques até o diagrama completo.)

Transição: "Isso gera a tabela de disponibilidade do enunciado."
-->

---

# Quem lê e quem escreve (RD05)

| Nós disponíveis | Consulta | Escrita | Como o sistema responde |
|-----------------|----------|---------|-------------------------|
| Coordenador e dois nós | <span class="state state-valid">Permitida</span> | <span class="state state-valid">Permitida</span> | 201 com 2 acks |
| Coordenador e um nó | <span class="state state-valid">Permitida</span> | <span class="state state-valid">Permitida</span> | 201 com 1 ack (T05) |
| Apenas coordenador | <span class="state state-valid">Permitida</span> | <span class="state state-tampered">Bloqueada</span> | 503 `NO_REPLICA_ACK` após 2 s (T06) |
| Dois nós sem coordenador | <span class="state state-valid">Permitida</span> | <span class="state state-tampered">Bloqueada</span> | leitura com fallback; 503 `COORDINATOR_UNAVAILABLE` (T10) |
| Um nó sem coordenador | <span class="state state-valid">Permitida</span> | <span class="state state-tampered">Bloqueada</span> | mesma resposta, no nó que sobrou |
| Nenhum nó | <span class="state state-tampered">Bloqueada</span> | <span class="state state-tampered">Bloqueada</span> | 503 `NO_NODE_AVAILABLE` |

<p class="muted rd05-note">Réplica desatualizada responde com os últimos blocos confirmados que conhece.</p>

<style>
.rd05-note { font-size: 20px !important; margin-top: 16px; }
</style>

<!--
⏱ 0:50

Abertura: "Esta é a tabela do RD05, com a resposta real do nosso sistema em cada linha."
- Leitura funciona enquanto houver qualquer nó: a web tenta coordenador, réplica 1 e réplica 2, nessa ordem.
- Escrita precisa do coordenador e de pelo menos uma réplica.
- Os códigos de erro são os que vão aparecer na demo.

Transição: "E quando um nó volta, ou o contêiner reinicia?"
-->

---

# Recuperação, persistência e web sem estado

<div class="three-cols">
  <div class="panel">
    <h3><lucide-refresh-cw class="col-icon" aria-hidden="true" /> RD06 · Recuperação</h3>
    <ul>
      <li>A réplica baixa a cadeia completa do coordenador ao iniciar ou ao ver uma lacuna</li>
      <li>Valida antes de trocar a cópia local</li>
      <li>Réplica "à frente" é corrigida</li>
    </ul>
  </div>
  <div class="panel">
    <h3><lucide-hard-drive class="col-icon" aria-hidden="true" /> RD07 · Persistência</h3>
    <ul>
      <li>Um volume Docker por nó, com <code>/data/chain.json</code></li>
      <li>Escrita atômica: <code>.tmp</code> + <code>rename</code></li>
      <li>Reiniciar não perde blocos</li>
    </ul>
  </div>
  <div class="panel">
    <h3><lucide-layers class="col-icon" aria-hidden="true" /> RD08 · Web sem estado</h3>
    <ul>
      <li>Nada de imóveis guardado na web</li>
      <li>Leitura: coordenador → réplica 1 → réplica 2</li>
      <li>Escrita só no coordenador, sem retry</li>
    </ul>
  </div>
</div>

<style>
.three-cols { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 8px; }
.three-cols h3 { display: flex; align-items: center; gap: 8px; font-size: 22px; }
.three-cols li { font-size: 22px !important; line-height: 1.4 !important; margin-bottom: 10px; }
.col-icon { width: 24px; height: 24px; color: var(--color-ink-700); flex: none; }
</style>

<!--
⏱ 0:50

Abertura: "Três requisitos fecham a parte de tolerância a falhas."
- RD06: quando uma réplica volta, ela pede a cadeia inteira ao coordenador (o enunciado permite), valida e só então substitui. É o T07, e também o que cura a réplica adulterada no T08.
- RD07: cada nó tem o seu volume; a escrita atômica evita arquivo pela metade. É o T09.
- RD08: as webs não guardam nada, por isso podemos desligar uma delas (T04) sem perder dados.

Transição: "Chega de teoria: vamos ver funcionando."
-->
