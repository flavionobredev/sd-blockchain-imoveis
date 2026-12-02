---
layout: demo
act: 1
url: localhost:8080
---

# O cartório funcionando

| Cenário | O que fazer | O que observar |
|---------|-------------|----------------|
| T01 | "Cadastrar imóvel" IMV001 · Maria Silva | "Imóvel IMV001 registrado no bloco nº 1" |
| T02 | Transferir para João Souza | linha do tempo Maria → João; blocos nº 1 e nº 2 em `/blockchain` |
| T03 | `/cluster` → "Disparar 10 requisições" | barra 5 × 5 alternando WEB-01 e WEB-02 |

<!--
⏱ 0:10 + ~3 min de demo (docs/demo.md, Ato 1)

Abertura: "Vou para o navegador. O cluster está limpo: só o bloco gênese."
- T01: cadastro pelo modal; mostrar o aviso com o número do bloco e a pílula "Requisição atendida pelo servidor WEB-0X".
- T02: abrir o IMV001, transferir para João Souza, mostrar a linha do tempo e depois os selos em /blockchain (o mais recente no topo).
- T03: em /cluster, "Disparar 10 requisições": 5 para cada web, alternando.

Transição: "Agora vou começar a derrubar peças." (voltar aos slides só para o Ato 2)
-->

---
layout: demo
act: 2
url: terminal + localhost:8080/cluster
---

# Derrubando peças

| Cenário | Comando | O que observar |
|---------|---------|----------------|
| T04 | `docker compose stop web-01` | 10 requisições em WEB-02; a aplicação continua no ar |
| T05 | `docker compose stop node-replica-2` | "Indisponível", mas "Escritas disponíveis": IMV002 entra no bloco nº 3 |
| T06 | `docker compose stop node-replica-1` | "Escritas bloqueadas"; cadastro recusado em ~2 s (503) |
| T07 | `docker compose start node-replica-1 node-replica-2` | 3 cartões com o mesmo tamanho e o mesmo `lastHash` |

<!--
⏱ 0:10 + ~4 min de demo (docs/demo.md, Ato 2)

Abertura: "Cada comando aqui simula uma falha real de um contêiner."
- T04: a web cai, o HAProxy percebe em ~2 s pelo health check e manda tudo para WEB-02. Religar com docker compose start web-01.
- T05: com uma réplica fora ainda há maioria (coordenador + réplica 1).
- T06: só o coordenador: a escrita espera 2 s pelo ack e é recusada; a cadeia não avança.
- T07: as réplicas voltam, baixam a cadeia do coordenador e ficam iguais.

Transição: "Último ato: fraude e reinício."
-->

---
layout: demo
act: 3
url: terminal + localhost:8080/blockchain
---

# Fraude e reinício

| Cenário | Comando | O que observar |
|---------|---------|----------------|
| T08 | `./scripts/tamper-replica.sh` → "Verificar integridade" | "Cadeia adulterada — bloco nº 1"; "Selo violado" na réplica 1 |
| T09 | `docker compose restart` | mesmos imóveis e blocos depois do reinício |
| T10 | `docker compose stop node-coordinator` | leitura com "(fallback)"; "Coordenador indisponível: escritas bloqueadas" |

<!--
⏱ 0:10 + ~4 min de demo (docs/demo.md, Ato 3)

Abertura: "Agora eu vou fraudar a cópia de uma réplica, editando o arquivo direto no disco."
- T08: o script troca o dono do bloco 1 sem recalcular o hash; "Verificar integridade" acusa INVALID_HASH. Em /blockchain, escolhendo replica-1, o bloco 1 aparece como "Selo violado" e os de cima como "Não confiável". docker compose restart node-replica-1 cura a réplica.
- T09: reinicio todos os contêineres; os dados estão nos volumes.
- T10: sem coordenador, a leitura vem de uma réplica (a pílula fica âmbar) e a escrita é recusada. Religar com docker compose start node-coordinator.

Transição: "Recapitulando o que vimos."
-->

---

# O que foi demonstrado

<ScenarioTable
  :scenarios="[
    { id: 'T01', title: 'Cadastrar um imóvel', expected: 'Novo bloco confirmado' },
    { id: 'T02', title: 'Transferir a propriedade', expected: 'Histórico preservado' },
    { id: 'T03', title: 'Requisições sucessivas', expected: 'Balanceamento entre as webs' },
    { id: 'T04', title: 'Desligar uma instância web', expected: 'Aplicação disponível' },
    { id: 'T05', title: 'Desligar um nó não coordenador', expected: 'Consultas e escritas disponíveis' },
    { id: 'T06', title: 'Manter apenas um nó', expected: 'Novas escritas bloqueadas' },
    { id: 'T07', title: 'Restaurar um nó desatualizado', expected: 'Blockchain sincronizada' },
    { id: 'T08', title: 'Alterar um bloco sem recalcular o hash', expected: 'Violação de integridade detectada' },
    { id: 'T09', title: 'Reiniciar os contêineres', expected: 'Dados confirmados preservados' },
    { id: 'T10', title: 'Desligar o coordenador', expected: 'Consultas disponíveis, escritas bloqueadas' },
  ]"
/>

<!--
⏱ 0:15

Abertura: "Esses são os 10 cenários obrigatórios do enunciado, todos vistos ao vivo."
- Se algum cenário não tiver dado certo na hora, este é o momento de dizer o que deveria acontecer e mostrar o anexo A3.
- Os mesmos cenários também rodam automaticamente no pnpm smoke.

Transição: "E como garantimos isso sem testar à mão toda vez?"
-->
