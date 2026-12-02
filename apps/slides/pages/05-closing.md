---
layout: default
---

# Como foi testado

<div class="stats">
  <div class="panel stat"><span class="stat-n">12</span><span class="stat-l">chain-core</span><span class="stat-d">hash, validação, regras, recuperação</span></div>
  <div class="panel stat"><span class="stat-n">46</span><span class="stat-l">nós NestJS</span><span class="stat-d">unit, integração e e2e com 3 nós no mesmo processo</span></div>
  <div class="panel stat"><span class="stat-n">98</span><span class="stat-l">web Nuxt</span><span class="stat-d">unit, componentes e BFF contra nós falsos</span></div>
  <div class="panel stat stat-smoke"><span class="stat-n">11</span><span class="stat-l">smoke no Docker</span><span class="stat-d">T01–T10 de verdade pela porta 8080</span></div>
</div>

- `pnpm test` roda tudo (incluindo a verificação destes slides e do roteiro da demo)
- `pnpm smoke` derruba e religa contêineres reais e confere cada resposta

<style>
.stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; margin: 8px 0 28px; }
.stat { display: flex; flex-direction: column; gap: 4px; }
.stat-n { font-family: var(--font-serif); font-size: 56px; font-weight: 600; line-height: 1.05; color: var(--color-ink-700); font-variant-numeric: tabular-nums; }
.stat-l { font-size: 22px; font-weight: 600; }
.stat-d { font-size: 18px; line-height: 1.35; color: var(--color-ledger-600); }
.stat-smoke { border: 2px solid var(--color-ink-700); }
</style>

<!--
⏱ 0:30 (pode cortar se o tempo apertar)

Abertura: "Tudo o que vocês viram também é testado automaticamente."
- A pirâmide: 12 testes na biblioteca da blockchain, 46 nos nós (incluindo e2e com coordenador e réplicas de verdade) e 98 na web.
- O smoke roda os 10 cenários contra o cluster Docker real, derrubando e religando contêineres.

Transição: "Nem tudo é perfeito: as escolhas e os limites."
-->

---

# Trade-offs e limitações

| Escolha | Ganho | Custo |
|---------|-------|-------|
| Coordenador fixo (RD04) | ordem única, sem conflito de blocos | sem coordenador, não há escrita |
| Maioria simplificada | simples de explicar e testar | não é um consenso completo (sem eleição) |
| Cadeia completa na recuperação | uma só regra, fácil de validar | custo cresce com o tamanho da cadeia |
| Adulteração detectada | qualquer edição manual aparece | detecta, não impede; cura no restart |
| Sem autenticação | foco nos mecanismos distribuídos | não serve para produção |

<!--
⏱ 0:35

Abertura: "Algumas escolhas foram de propósito, para manter o trabalho simples, como o enunciado pede."
- O coordenador fixo é um ponto único de escrita; o próprio enunciado aceita essa simplificação.
- Não há eleição de líder nem consenso tipo Raft: é a maioria simplificada do RD05.
- Baixar a cadeia inteira é O(n), mas para este volume é instantâneo e muito mais simples que sincronização incremental.

Transição: "O que eu aprendi fazendo."
-->

---

# Aprendizados

- **A ordem importa:** gravar só depois do 1º ack evita bloco "fantasma" no coordenador
- **Health check e DNS:** o HAProxy precisa reconsultar o DNS do Docker quando um contêiner é recriado
- **Testes em camadas:** o e2e com 3 nós no mesmo processo cobre T05–T10 em segundos, sem Docker
- **A verdade vem do nó:** a tela não recalcula hashes; ela mostra o que o `/status` de cada nó diz

<style>
.slidev-layout ul li { font-size: 26px; margin-bottom: 22px; }
</style>

<!--
⏱ 0:25

Abertura: "Quatro lições que ficaram."
- A proposta inicial gravava antes do ack: sem réplica, o coordenador ficaria com um bloco não confirmado. Na spec 003 a ordem foi invertida (decisão D-W1).
- Recriar as webs mudava o IP e o HAProxy continuava no antigo; o resolvers apontando para o DNS do Docker (127.0.0.11) resolveu.
- O e2e sobe coordenador e réplicas no mesmo processo, então os cenários de falha rodam a cada pnpm test.
- A integridade é sempre calculada no nó, relendo o disco; a web só exibe.

Transição: "Obrigado! Fico à disposição para perguntas."
-->

---
layout: center
class: closing
---

# Perguntas?

<p class="repo">github.com/flavionobredev/sd-blockchain-imoveis</p>

<div class="pill"><span class="dot" aria-hidden="true"></span> Requisição atendida pelo servidor WEB-01</div>

<style>
.closing { text-align: center; }
.closing h1 { font-size: 64px; margin-bottom: 20px; }
.repo { font-family: var(--font-mono); font-size: 26px !important; color: var(--color-ink-700); margin: 0 0 40px; }
.pill { display: inline-flex; align-items: center; gap: 10px; padding: 10px 22px; border: 1px solid var(--color-ledger-300); border-radius: 9999px; background: #fff; font-size: 20px; }
.dot { width: 12px; height: 12px; border-radius: 9999px; background: var(--color-instance-web01-light); }
</style>

<!--
⏱ restante (perguntas)

Abertura: "Obrigado! O código, as specs e o roteiro da demo estão no repositório."
- Se perguntarem sobre a API, as portas ou se a demo falhou: anexos A1, A2 e A3 logo depois deste slide.
- A pílula é a mesma do canto da aplicação: o RF07.
-->
