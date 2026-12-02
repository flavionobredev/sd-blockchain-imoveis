# Roteiro da demonstração ao vivo (T01–T10)

Roteiro único para a apresentação do trabalho de Sistemas Distribuídos (spec 006). Tudo roda no notebook, sem internet: o cluster na porta 8080 e os slides na 3030. Os comandos são executados na **raiz do repositório**.

**Tempo-alvo**: 20 min no total = ~7 min de slides (1–12), ~11 min de demo (3 atos), ~2 min de fechamento (slides 16–20). Perguntas ficam fora desse tempo.

**Dados fictícios usados** (sempre os mesmos, para os números de bloco baterem):

| Cenário | Imóvel | Endereço | Pessoa | Bloco esperado |
|---------|--------|----------|--------|----------------|
| T01 | `IMV001` | Rua A, 100 | Maria Silva | nº 1 |
| T02 | `IMV001` | — | João Souza (novo dono) | nº 2 |
| T05 | `IMV002` | Rua B, 200 | Ana Costa | nº 3 |
| T06 | `IMV003` | Rua C, 300 | Pedro Lima | recusado (503) |
| T10 | `IMV004` | Rua D, 400 | Lucas Rocha | recusado (503) |

---

## 0. Preparação

### Véspera

- [ ] `git pull` na `main` e `pnpm install` (Node 24: `nvm use`).
- [ ] `pnpm test` verde (inclui `test:slides`, que confere este roteiro).
- [ ] `pnpm slides:build` e `pnpm --filter @sd/slides check:offline` verdes.
- [ ] Ensaio completo com cronômetro seguindo só este roteiro.
- [ ] PDF de reserva dos slides: `pnpm slides`, abrir `http://localhost:3030/export`, exportar e guardar **fora do repositório** (pendrive ou Drive).
- [ ] Testar o notebook no projetor (1280×720 ou 1920×1080): espelhar a tela ou estender (slides no projetor, `/presenter` no notebook).

### T−30 min

```bash
docker compose down -v && docker compose up --build -d
docker compose ps            # repetir até os 6 serviços estarem "healthy"
pnpm smoke                   # 11 cenários verdes: prova que tudo funciona
docker compose down -v && docker compose up -d   # reset limpo: só o bloco gênese
docker compose ps            # de novo, até os 6 "healthy"
```

- O `pnpm smoke` deixa imóveis `SMOKE-…` na cadeia; o reset limpo apaga os volumes para a demo começar do gênese (o T01 vira o "bloco nº 1").
- O segundo `up` é sem `--build`: as imagens já estão prontas, sobe em segundos.

### T−5 min

- [ ] Navegador em tela cheia, zoom 100%, **tema claro**, com 4 abas nesta ordem:
  1. `http://localhost:3030/presenter/` (slides + notas; o projetor mostra `http://localhost:3030`)
  2. `http://localhost:8080/` (Imóveis)
  3. `http://localhost:8080/cluster` (Cluster)
  4. `http://localhost:8080/blockchain` (Blockchain)
- [ ] Terminal na raiz do repositório, fonte grande (≥ 20 pt), tela limpa (`clear`).
- [ ] Notificações e atualizações do sistema desligadas; carregador ligado.
- [ ] Na aba Cluster, conferir: "Nós disponíveis: 3 de 3", "Escritas disponíveis", "Todas as cadeias íntegras".

---

## Ato 1 — O cartório funcionando (~3 min)

Slide-âncora: **13**. Fala de entrada: "Vou para o navegador. O cluster está limpo: só o bloco gênese."

### T01 — Cadastrar um imóvel

**Requisito**: RF01, RD05 (bloco confirmado com maioria).
**Partida**: cluster limpo, 3 nós no ar.

1. Aba `/` (Imóveis): clicar em **"Cadastrar imóvel"**.
2. Preencher "ID do imóvel" `IMV001`, "Endereço" `Rua A, 100`, "Proprietário" `Maria Silva` e clicar em **"Cadastrar"**.

**Esperado**: aviso "Imóvel IMV001 registrado no bloco nº 1" (HTTP 201) e a linha do IMV001 na tabela com o dono atual Maria Silva. No canto, a pílula "Requisição atendida pelo servidor WEB-01" (ou WEB-02) e "Dados do nó: coordinator".
**Fala**: "Esse cadastro virou o bloco nº 1. Ele só foi confirmado porque o coordenador e pelo menos uma réplica guardaram o bloco."
**Próximo estado**: cadeia com 2 blocos (0 e 1).

### T02 — Transferir a propriedade de um imóvel

**Requisito**: RF03, RF04, RF05.
**Partida**: IMV001 de Maria Silva.

1. Na tabela, clicar em `IMV001`.
2. Em **"Transferir propriedade"**, preencher "Novo proprietário" `João Souza` e clicar em **"Transferir"**.
3. Mostrar a linha do tempo: Maria Silva (bloco nº 1) → João Souza (bloco nº 2).
4. Aba `/blockchain`: os selos do mais recente (nº 2, no topo) ao gênese (nº 0), com os elos "Elo confere".

**Esperado**: aviso "Imóvel transferido para João Souza no bloco nº 2" (HTTP 201); histórico preservado.
**Fala**: "Nada foi apagado: a transferência é um bloco novo, e o previousHash de cada selo repete o hash do selo de baixo."
**Próximo estado**: cadeia com 3 blocos (0–2).

### T03 — Realizar sucessivas requisições

**Requisito**: RD01, RF07.
**Partida**: 2 webs no ar.

1. Aba `/cluster`: clicar em **"Disparar 10 requisições"**.

**Esperado**: barra 5 × 5 com as marcas alternando WEB-01 e WEB-02 e a frase "Round Robin: as instâncias se alternaram a cada requisição."
**Alternativa no terminal**:

```bash
for i in 1 2 3 4 5 6; do curl -s -D - -o /dev/null http://localhost:8080/api/health | grep -i x-served-by; done
```

**Fala**: "O HAProxy alterna as duas webs a cada requisição. A pílula no canto também troca quando recarrego a página."
**Próximo estado**: inalterado.

---

## Ato 2 — Derrubando peças (~4 min)

Slide-âncora: **14**. Fala de entrada: "Cada comando aqui simula a queda de um contêiner."

### T04 — Desligar uma instância web

**Requisito**: RD02 (health check e failover).
**Partida**: 2 webs no ar.

1. Terminal: `docker compose stop web-01`
2. Esperar ~2 s (o HAProxy faz um check por segundo e tira a web após 2 falhas).
3. Aba `/cluster`: recarregar e clicar em **"Disparar 10 requisições"**.

**Esperado**: as 10 em WEB-02 e a frase "Todas as requisições foram atendidas por WEB-02: a outra instância está fora da rotação." A aplicação continua funcionando (navegar por `/` e `/blockchain`).
**Fala**: "A web caiu e ninguém percebeu: o balanceador manda tudo para a instância que sobrou."
**Voltar**: `docker compose start web-01`, esperar ~3 s e disparar de novo (volta o 5 × 5).
**Próximo estado**: 2 webs no ar.

### T05 — Desligar um nó não coordenador

**Requisito**: RD05 (coordenador + 1 réplica ainda confirmam).
**Partida**: 3 nós no ar, IMV001 de João Souza.

1. Terminal: `docker compose stop node-replica-2`
2. Aba `/cluster`: o cartão da réplica 2 fica "Indisponível"; o resumo continua "Escritas disponíveis" (atualiza a cada 5 s, ou clicar em "Verificar integridade").
3. Aba `/`: **"Cadastrar imóvel"** → `IMV002`, `Rua B, 200`, `Ana Costa`.

**Esperado**: aviso "Imóvel IMV002 registrado no bloco nº 3" (HTTP 201).
**Fala**: "Basta o coordenador e uma réplica gravarem para o bloco ser confirmado; consultas e escritas continuam."
**Próximo estado**: réplica 2 parada (o T06 continua daqui).

### T06 — Manter apenas um nó disponível

**Requisito**: RD05 (só o coordenador: escrita bloqueada).
**Partida**: réplica 2 parada.

1. Terminal: `docker compose stop node-replica-1`
2. Aba `/cluster`: "Nós disponíveis: 1 de 3" e **"Escritas bloqueadas"**.
3. Aba `/`: **"Cadastrar imóvel"** → `IMV003`, `Rua C, 300`, `Pedro Lima`. Clicar **uma vez** e esperar ~2 s.

**Esperado**: o modal mostra "Nenhuma réplica confirmou o bloco em 2 s; a escrita não foi confirmada" (HTTP 503 `NO_REPLICA_ACK`); o IMV003 não aparece na lista. A leitura continua funcionando.
**Fala**: "O coordenador esperou 2 segundos por um ack que não veio, descartou o bloco e a cadeia não avançou."
**Próximo estado**: as duas réplicas paradas; cadeia com 4 blocos (0–3) no coordenador.

### T07 — Restaurar um nó desatualizado

**Requisito**: RD06 (recuperação pela cadeia completa).
**Partida**: réplicas paradas; a réplica 2 não tem o bloco nº 3.

1. Terminal: `docker compose start node-replica-1 node-replica-2`
2. Esperar ~5 s e, na aba `/cluster`, clicar em **"Verificar integridade"**.

**Esperado**: os 3 cartões "Disponível", "Íntegra", com o mesmo número de "Blocos" (4) e o mesmo "Último hash" abreviado lado a lado; "Escritas disponíveis".
**Fala**: "Ao voltar, cada réplica pede a cadeia inteira ao coordenador, valida e só então troca a cópia local."
**Próximo estado**: 3 nós sincronizados.

---

## Ato 3 — Fraude e reinício (~4 min)

Slide-âncora: **15**. Fala de entrada: "Agora eu vou fraudar a cópia de uma réplica, editando o arquivo direto no disco."

### T08 — Alterar manualmente o conteúdo de um bloco

**Requisito**: RF06, § 5.5 (validação da cadeia).
**Partida**: 3 nós sincronizados.

1. Terminal: `./scripts/tamper-replica.sh` (troca o dono do bloco nº 1 da `node-replica-1` para "Adulterado", sem recalcular o hash).
2. Aba `/cluster`: clicar em **"Verificar integridade"**.
3. Aba `/blockchain`: no seletor "Nó", escolher "replica-1 · Réplica".

**Esperado**: no cluster, o cartão da réplica 1 mostra "Cadeia adulterada — bloco nº 1" e o resumo "Cadeia inválida em 1 nó"; na blockchain, o bloco nº 1 aparece como "Selo violado", os de cima como "Não confiável" e o elo entre eles como "Elo rompido". O motivo é `INVALID_HASH` (no terminal: `curl -s http://localhost:3002/status`).
**Fala**: "Mudei um dado sem recalcular o hash: a verificação recalcula o SHA-256 e acusa. As outras cópias seguem íntegras; se a web consultasse essa réplica, ela responderia 503 `CHAIN_INVALID` e o BFF pularia para o próximo nó."
**Voltar**: `docker compose restart node-replica-1`, esperar ~5 s e clicar em "Verificar integridade": a réplica 1 volta "Íntegra" (baixou a cadeia do coordenador).
**Próximo estado**: 3 nós íntegros.

### T09 — Reiniciar os contêineres

**Requisito**: RD07 (persistência em volumes).
**Partida**: 3 nós íntegros, IMV001 (João Souza) e IMV002 (Ana Costa).

1. Terminal: `docker compose restart`
2. Esperar os 6 serviços voltarem: `docker compose ps` até "healthy" (~10–20 s).
3. Recarregar a aba `/` e depois `/cluster`.

**Esperado**: os mesmos imóveis e os mesmos 4 blocos em todos os nós.
**Fala**: "Cada nó guarda a cadeia no próprio volume Docker; reiniciar não perde nenhum bloco confirmado."
**Próximo estado**: cluster completo no ar.

### T10 — Desligar o coordenador

**Requisito**: RD05 (consultas disponíveis, escritas bloqueadas), RD08.
**Partida**: cluster completo no ar.

1. Terminal: `docker compose stop node-coordinator`
2. Aba `/`: recarregar. A lista aparece e a pílula fica âmbar: "Dados do nó: replica-1 (fallback)".
3. **"Cadastrar imóvel"** → `IMV004`, `Rua D, 400`, `Lucas Rocha`.
4. Aba `/cluster`: o coordenador "Indisponível" e **"Escritas bloqueadas"**.

**Esperado**: o cadastro mostra "Coordenador indisponível: escritas bloqueadas" (HTTP 503 `COORDINATOR_UNAVAILABLE`); as consultas continuam vindo das réplicas.
**Fala**: "Sem o coordenador ninguém ordena novos blocos, então a escrita para; mas as réplicas continuam respondendo as consultas."
**Voltar**: `docker compose start node-coordinator` e esperar ~5 s.
**Próximo estado**: cluster completo no ar.

---

## Encerramento

Voltar para a aba dos slides, slide **16** ("O que foi demonstrado") e seguir até o **20** ("Perguntas?").

---

## Se algo der errado

| Sintoma | Comando | Fala |
|---------|---------|------|
| "Disparar 10 requisições" só mostra uma web com as duas no ar | `docker compose restart haproxy` | "O balanceador ainda não tinha visto a web voltar; isso é o health check trabalhando." |
| Réplica com menos blocos que o coordenador depois do T07 | `docker compose restart node-replica-1` (ou `node-replica-2`) | "A réplica sincroniza no startup; reiniciar força a recuperação." |
| Réplica continua "Cadeia adulterada" depois do T08 | `docker compose restart node-replica-1` | "A cura vem da cadeia do coordenador, validada antes de substituir a local." |
| Página não carrega depois do T09 | `docker compose ps` e esperar todos "healthy" | "O HAProxy só volta a mandar tráfego depois de 2 checks bons." |
| Porta 8080 ou 3030 ocupada | `docker compose ps` e fechar o outro processo; para os slides, `pnpm --filter @sd/slides exec slidev slides.md --port 3031` | — |
| Cluster não sobe ou ficou num estado estranho | `docker compose down && docker compose up -d` | "Os dados estão nos volumes; só reiniciei os processos." |
| Quero recomeçar a demo do zero | `docker compose down -v && docker compose up -d` | — |
| Nada funciona | Slides, anexo **A3** (capturas reais) e `pnpm smoke` no terminal como prova alternativa | "Vou mostrar o teste automático que faz exatamente esses cenários." |

Reserva: os arquivos `http/nodes.http` e `http/web.http` (extensão REST Client) têm todas as requisições aos nós (`localhost:3001`–`3003`) e às webs (`localhost:3011`, `localhost:3012`, `localhost:8080`).

---

## Cola rápida (1 página, para imprimir)

| # | Ação | O que deve aparecer |
|---|------|---------------------|
| T01 | `/` → "Cadastrar imóvel" IMV001 · Rua A, 100 · Maria Silva | "Imóvel IMV001 registrado no bloco nº 1" |
| T02 | IMV001 → "Transferir" para João Souza; `/blockchain` | "Imóvel transferido para João Souza no bloco nº 2"; selos nº 2 → nº 0 |
| T03 | `/cluster` → "Disparar 10 requisições" | barra 5 × 5 |
| T04 | `docker compose stop web-01` → disparar → `docker compose start web-01` | 10 em WEB-02; app no ar |
| T05 | `docker compose stop node-replica-2` → cadastrar IMV002 · Ana Costa | "registrado no bloco nº 3" |
| T06 | `docker compose stop node-replica-1` → cadastrar IMV003 · Pedro Lima | "Escritas bloqueadas"; 503 em ~2 s |
| T07 | `docker compose start node-replica-1 node-replica-2` → "Verificar integridade" | 3 nós com 4 blocos e o mesmo hash |
| T08 | `./scripts/tamper-replica.sh` → "Verificar integridade" → `/blockchain` replica-1 → `docker compose restart node-replica-1` | "Cadeia adulterada — bloco nº 1"; "Selo violado" |
| T09 | `docker compose restart` → `docker compose ps` | mesmos dados |
| T10 | `docker compose stop node-coordinator` → cadastrar IMV004 → `docker compose start node-coordinator` | "(fallback)"; "Coordenador indisponível: escritas bloqueadas" |
