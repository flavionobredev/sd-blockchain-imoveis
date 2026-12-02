---
layout: default
---

# Roteiro da apresentação

<div class="agenda">
  <div class="agenda-item"><span class="agenda-n">1</span><div><strong>O problema</strong><span>registro de imóveis com histórico</span></div></div>
  <div class="agenda-item"><span class="agenda-n">2</span><div><strong>Arquitetura</strong><span>6 contêineres e o caminho de uma requisição</span></div></div>
  <div class="agenda-item"><span class="agenda-n">3</span><div><strong>A blockchain</strong><span>bloco, SHA-256, encadeamento e validação</span></div></div>
  <div class="agenda-item"><span class="agenda-n">4</span><div><strong>Replicação e falhas</strong><span>maioria, recuperação, persistência</span></div></div>
  <div class="agenda-item agenda-main"><span class="agenda-n">5</span><div><strong>Demonstração ao vivo</strong><span>T01–T10 em 3 atos</span></div></div>
  <div class="agenda-item"><span class="agenda-n">6</span><div><strong>Lições e perguntas</strong><span>testes, trade-offs, aprendizados</span></div></div>
</div>

<style>
.agenda { display: grid; grid-template-columns: 1fr 1fr; gap: 24px 40px; margin-top: 24px; }
.agenda-item { display: flex; gap: 18px; align-items: center; padding: 22px 24px; border: 1px solid var(--color-ledger-200); border-radius: 8px; background: #fff; }
.agenda-item div { display: flex; flex-direction: column; }
.agenda-item strong { font-family: var(--font-serif); font-size: 28px; line-height: 1.25; }
.agenda-item span:not(.agenda-n) { font-size: 20px; color: var(--color-ledger-600); line-height: 1.35; }
.agenda-n { flex: none; width: 48px; height: 48px; border-radius: 9999px; border: 2.5px solid var(--color-ink-700); color: var(--color-ink-700); display: flex; align-items: center; justify-content: center; font-family: var(--font-serif); font-weight: 600; font-size: 22px; }
.agenda-main { border: 2px solid var(--color-ink-700); }
.agenda-main .agenda-n { background: var(--color-ink-700); color: var(--color-paper); }
</style>

<!--
⏱ 0:15

Abertura: "Vou em seis partes, mas o centro é a demonstração."
- Teoria rápida primeiro (uns 7 minutos), para a demo fazer sentido.
- Depois os 10 cenários obrigatórios ao vivo, em três atos.

Transição: "Começando pelo problema."
-->

---

# O problema

Uma organização quer registrar a **propriedade de imóveis** e o **histórico de transferências**, com integridade verificável, sem parar quando uma peça do cluster cai.

<div class="grid-2 rf-grid">
<div>

- **RF01** cadastro de imóvel → novo bloco
- **RF02** listagem com o dono atual
- **RF03** transferência → novo bloco
- **RF04** histórico de proprietários

</div>
<div>

- **RF05** página com os blocos e hashes
- **RF06** verificação de integridade
- **RF07** "Requisição atendida pelo servidor WEB-01"
- **RF08** situação dos 3 nós

</div>
</div>

<style>
.rf-grid { margin-top: 36px; }
.rf-grid li { font-size: 24px; margin-bottom: 18px; }
</style>

<!--
⏱ 0:30

Abertura: "O cenário é um cartório de registro de imóveis, só que distribuído."
- Nada se apaga: cadastro e transferência sempre geram um bloco novo, o histórico fica preservado.
- A própria blockchain é o banco de dados: não existe outro banco.
- RF07 e RF08 existem para a gente ver o sistema distribuído funcionando na tela.

Transição: "Como isso foi montado?"
-->

---

# Arquitetura: 6 contêineres

<ClusterDiagram />

<!--
⏱ 0:50

Abertura: "Todo o sistema roda em 6 contêineres no Docker Compose, igual à Figura 1 do enunciado."
- O HAProxy é o único ponto de entrada, na porta 8080.
- WEB-01 e WEB-02 são idênticas e sem estado: qualquer uma atende qualquer requisição.
- O nó 01 é o coordenador fixo; os nós 02 e 03 são réplicas, cada um com o seu volume e a sua cópia da cadeia.
- As linhas tracejadas são o caminho alternativo de leitura quando o coordenador cai.

Transição: "Vamos seguir uma requisição por esse desenho."
-->

---

# Caminho de uma requisição

<div class="grid-2-wide">
<div>

1. O navegador chama `localhost:8080`; o **HAProxy** escolhe a web por **Round Robin** (RD01).
2. Health check `GET /api/health` a cada 1 s: 2 falhas tiram a web, 2 sucessos devolvem (RD02).
3. A web é um **BFF**: fala com os nós por HTTP/REST, pelos nomes de serviço do Compose (RD03).
4. A resposta volta com quem atendeu e quem forneceu os dados (RF07).

</div>
<div class="panel headers-panel">

### Cabeçalhos de toda resposta

```http
X-Served-By: WEB-01
X-Node-Id: coordinator
```

<p class="muted">A pílula no canto da tela mostra os dois.</p>

</div>
</div>

<style>
.headers-panel pre { margin: 8px 0 12px; }
.headers-panel p { font-size: 20px; margin: 0; }
.grid-2-wide ol li { font-size: 22px; margin-bottom: 12px; }
</style>

<!--
⏱ 0:40

Abertura: "Uma requisição passa por três saltos."
- Round Robin alterna WEB-01 e WEB-02 a cada requisição; o health check é o que permite o failover do T04.
- O navegador nunca fala com os nós: só a web, por HTTP/REST, usando os nomes de serviço (node-coordinator:3000).
- X-Served-By responde o RF07; X-Node-Id mostra qual nó entregou os dados (útil no T10).

Transição: "Agora o coração do trabalho: a blockchain."
-->
