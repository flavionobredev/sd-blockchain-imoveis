# Especificação da Feature: 004 — Web (Nuxt 4 SSR + Nuxt UI)

**Branch sugerida**: `docs/004-web` (documentação) → `feat/004-web` (implementação)

**Criada em**: 2026-11-30

**Status**: Implementada (PR de implementação `feat/004-web`); aprovada (questões Q1–Q5 decididas pelo Flávio em 2026-11-30: todas as propostas aceitas)

**Entrada**: Trocar a página-esqueleto de `apps/web` pela aplicação web completa do enunciado (seção 7): telas de imóveis, histórico, transferência, blockchain e cluster, mais a identificação da instância que atendeu (RF07). O servidor Nitro do Nuxt funciona como **BFF**: o navegador só fala com `/api/*` da própria web (via HAProxy), e o BFF fala com os 3 nós da spec 003 por HTTP, usando os nomes de serviço do Compose. A web não guarda dados de imóveis (RD08). Inclui a correção de DNS do HAProxy e testes unit + integration, com um smoke e2e no Docker. O visual caprichado fica para a spec 005: aqui só componentes padrão do Nuxt UI, limpos.

## Contexto e mapeamento com o enunciado

| Item do enunciado | O que a 004 entrega | Base |
|-------------------|---------------------|------|
| RF01 — Cadastro | Formulário (modal) → `POST /api/properties` → coordenador | 003 `POST /properties` |
| RF02 — Listagem | Tabela de imóveis com dono atual (`GET /api/properties`, com fallback) | 003 `GET /properties` |
| RF03 — Transferência | Formulário na página do imóvel → `POST /api/properties/:propertyId/transfers` | 003 `POST …/transfers` |
| RF04 — Histórico | Página do imóvel com linha do tempo de donos (`GET /api/properties/:propertyId`) | 003 `GET /properties/:id` |
| RF05 — Visualização | Página Blockchain: blocos com `index`, `timestamp`, `data`, `previousHash`, `hash`; escolha do nó | 003 `GET /blocks` |
| RF06 — Integridade | Botão "Verificar integridade": relê o `/status` dos 3 nós e mostra válido/adulterado, com bloco e motivo | 003 `GET /status` |
| RF07 — Servidor | Badge fixo "Requisição atendida pelo servidor WEB-0X" + header `X-Served-By` | 001 (middleware) |
| RF08 — Monitoramento | Painel Cluster: disponível/indisponível, papel, tamanho e `lastHash` de cada nó | 003 `GET /status` |
| RD01/RD02 — HAProxy | Correção de DNS (`resolvers`) para o Round Robin sobreviver à recriação dos webs | 001 `haproxy.cfg` |
| RD03 — REST/HTTP | BFF ↔ nós só por HTTP com nomes de serviço | Constituição § VIII |
| RD05 — Consultas | Leitura com fallback coordenador → réplicas; escrita só no coordenador | 003 |
| RD08 — Web sem estado | Nada de banco, arquivo ou cache de imóveis na web; cada página busca dos nós | — |

| Cenário | Como a 004 permite demonstrar |
|---------|-------------------------------|
| T01 / T02 | Cadastrar e transferir pela tela; histórico na página do imóvel |
| T03 | Badge `WEB-01`/`WEB-02` mudando a cada recarga, e botão "Disparar 10 requisições" no painel Cluster |
| T04 | `docker compose stop web-01`: a página continua respondendo, só com `WEB-02` |
| T05 | Réplica fora: painel mostra o nó indisponível; cadastro continua funcionando |
| T06 | Só o coordenador no ar: cadastro mostra o erro "Nenhuma réplica confirmou…" |
| T07 | Réplica volta: painel mostra o mesmo `length`/`lastHash` nos 3 nós |
| T08 | `./scripts/tamper-replica.sh`: painel aponta o nó adulterado, bloco e motivo; a página Blockchain mostra o bloco alterado daquele nó |
| T09 | Após `docker compose restart`, listagem e blockchain iguais |
| T10 | Coordenador fora: listagem continua (vinda de uma réplica, com o nó indicado) e o cadastro mostra "escritas bloqueadas" |

### Correspondência de termos (Constituição § VII)

| Tela (pt-BR) | Código / contrato |
|--------------|-------------------|
| Imóveis / imóvel | `properties` / `property` |
| Cadastrar / transferir | `register` / `transfer` |
| Histórico | `history` |
| Cluster / situação dos nós | `cluster`, `ClusterStatus` |
| Verificar integridade | `checkIntegrity` (refaz `GET /api/cluster/status`) |
| Atendido pelo servidor | `servedBy` (`X-Served-By`) |
| Dados vindos do nó | `nodeId` (`X-Node-Id`) |

## User Scenarios & Testing

### História 1 — Cadastrar e listar imóveis (Prioridade: P1) 🎯 MVP

Como usuário, quero ver os imóveis com o dono atual e cadastrar um novo imóvel numa tela simples.

**Teste independente**: integração do BFF contra nós falsos; `POST /api/properties` repassa ao coordenador e `GET /api/properties` devolve a lista com `meta`.

**Cenários de aceite**:

1. **Dado** o cluster no ar, **Quando** abro `/`, **Então** vejo a tabela "Imóveis" (ID, endereço, proprietário atual, data do registro), renderizada no servidor (SSR).
2. **Dado** o modal "Cadastrar imóvel", **Quando** envio `IMV001`, "Rua A, 100", "Maria Silva", **Então** vejo um aviso de sucesso ("Imóvel IMV001 cadastrado no bloco 1"), e a lista recarrega com o imóvel (T01).
3. **Dado** `IMV001` já cadastrado, **Quando** cadastro de novo, **Então** o modal mostra a `message` do nó ("O imóvel IMV001 já está cadastrado") e continua aberto.
4. **Dado** campos vazios, **Então** o formulário bloqueia o envio com validação local ("Campo obrigatório"); se mesmo assim chegar ao nó, o 400 é exibido.

### História 2 — Ver histórico e transferir (Prioridade: P1)

1. **Dado** `IMV001` de Maria, **Quando** abro `/properties/IMV001`, **Então** vejo endereço, dono atual e o histórico em ordem (dono, data, bloco, operação).
2. **Quando** transfiro para "João Souza", **Então** vejo sucesso e o histórico passa a ter Maria → João (T02).
3. **Quando** transfiro para o dono atual, **Então** vejo "Maria Silva já é o proprietário atual…" (422). Um imóvel inexistente mostra a página "Imóvel não encontrado" (404).

### História 3 — Escritas e leituras com falhas (Prioridade: P1)

1. **Dado** uma réplica fora, **Quando** cadastro, **Então** funciona (T05).
2. **Dado** as duas réplicas fora, **Quando** cadastro, **Então** vejo "Nenhuma réplica confirmou o bloco em 2 s; a escrita não foi confirmada" (503 `NO_REPLICA_ACK`) (T06).
3. **Dado** o coordenador fora, **Quando** abro `/`, **Então** a lista aparece, vinda de uma réplica ("Dados do nó replica-1"); **Quando** cadastro, **Então** vejo "Coordenador indisponível: escritas bloqueadas" (503 `COORDINATOR_UNAVAILABLE`) (T10).
4. **Dado** um nó com a cadeia adulterada, **Quando** ele seria o primeiro a responder, **Então** o BFF pula para o próximo nó (o `503 CHAIN_INVALID` dispara o fallback).
5. **Dado** nenhum nó no ar, **Então** as telas mostram "Nenhum nó da blockchain está disponível" (503 `NO_NODE_AVAILABLE`).

### História 4 — Painel do cluster e integridade (Prioridade: P1)

1. **Dado** os 3 nós no ar, **Quando** abro `/cluster`, **Então** vejo um cartão por nó: disponível, papel, tamanho da cadeia, `lastHash` abreviado e "Íntegra".
2. **Dado** `./scripts/tamper-replica.sh` na réplica 1, **Quando** clico em "Verificar integridade", **Então** o cartão da réplica 1 mostra "Adulterada — bloco 1 (INVALID_HASH)", com a `message`, e o resumo diz "Cadeia inválida em 1 nó" (T08).
3. **Dado** uma réplica parada, **Então** o cartão mostra "Indisponível" e o resumo indica se as escritas estão disponíveis (coordenador + ≥ 1 réplica, RD05).
4. **Quando** clico em "Disparar 10 requisições", **Então** vejo quantas foram atendidas por `WEB-01` e por `WEB-02` (T03).

### História 5 — Visualizar a blockchain (Prioridade: P2)

1. **Quando** abro `/blockchain`, **Então** vejo os blocos do primeiro nó disponível, cada um com `index`, `timestamp`, `data` (JSON), `previousHash` e `hash`.
2. **Quando** escolho "replica-1" no seletor de nó, **Então** vejo os blocos crus daquele nó, inclusive o bloco adulterado do T08 (sem fallback quando o nó é escolhido).

### História 6 — Saber quem atendeu (Prioridade: P1)

1. Em todas as páginas, um badge fixo mostra "Requisição atendida pelo servidor WEB-0X" (texto do enunciado, RF07) e, quando há dados de nó, "Dados do nó: coordinator / replica-1 / replica-2".
2. A cada requisição ao `/api/*`, o badge é atualizado com o `servedBy` e o `nodeId` da última resposta.

### Edge Cases

- `NUXT_NODE_REPLICA_URLS` vazio: leituras só no coordenador; o painel mostra só 1 nó.
- Nó responde 404 `PROPERTY_NOT_FOUND`: é resposta válida e **não** dispara fallback (uma réplica atrasada pode não ter o imóvel; ver Q5).
- Escritas nunca têm retry nem fallback, para não duplicar bloco.
- Timeout de escrita maior que o ack do coordenador (2 s): usamos 5 s para não cortar a resposta 503 `NO_REPLICA_ACK`.
- HAProxy recriado ou webs recriados com IP novo: o `resolvers` reconsulta o DNS do Docker.
- SSR com o coordenador fora: a página não pode quebrar; o fallback acontece no servidor.

## Requisitos funcionais

### Configuração

- **FR-001**: `runtimeConfig` (só valores padrão no `nuxt.config.ts`, sobrescritos em runtime por `NUXT_*`, sem `process.env` no build): `serverName` (`NUXT_SERVER_NAME`), `nodeCoordinatorUrl` (`NUXT_NODE_COORDINATOR_URL`), `nodeReplicaUrls` (`NUXT_NODE_REPLICA_URLS`, lista separada por vírgula), `nodeReadTimeoutMs` (`NUXT_NODE_READ_TIMEOUT_MS`, 1500), `nodeWriteTimeoutMs` (`NUXT_NODE_WRITE_TIMEOUT_MS`, 5000), `nodeStatusTimeoutMs` (`NUXT_NODE_STATUS_TIMEOUT_MS`, 1000).
- **FR-002**: Os nós ficam num registro ordenado: `coordinator` (`nodeCoordinatorUrl`) e `replica-1`, `replica-2`… na ordem de `nodeReplicaUrls`. No Compose, as URLs usam nomes de serviço (`http://node-replica-1:3000`), nunca `localhost` (§ VIII).

### BFF (`server/api`)

- **FR-003**: Toda resposta do BFF tem o header `X-Served-By` (já existe) e, quando veio de um nó, `X-Node-Id`.
- **FR-004**: Respostas de sucesso: `{ data, meta }`, com `meta = { servedBy, nodeId, fallback: boolean }`. `fallback: true` quando o primeiro nó não respondeu (Q2).
- **FR-005**: Erros: status HTTP do nó (ou do BFF) e corpo `{ code, message, meta }`, com `message` em pt-BR. Códigos do nó repassados como vieram; códigos novos do BFF: `COORDINATOR_UNAVAILABLE` (503), `NO_NODE_AVAILABLE` (503), `UNKNOWN_NODE` (400), `INVALID_DATA` (400, corpo malformado).
- **FR-006 — Escritas**: `POST /api/properties` e `POST /api/properties/:propertyId/transfers` vão **só** ao coordenador, sem retry. Erro de rede ou timeout → 503 `COORDINATOR_UNAVAILABLE` "Coordenador indisponível: escritas bloqueadas". Respostas 4xx/503 do nó são repassadas.
- **FR-007 — Leituras com fallback**: `GET /api/properties`, `GET /api/properties/:propertyId` e `GET /api/blocks` tentam os nós em ordem (coordenador → réplica 1 → réplica 2, Q1). Passam para o próximo em: erro de rede, timeout ou status ≥ 500 (inclui `503 CHAIN_INVALID`). Respostas 2xx e 4xx encerram a busca. Se todos falharem → 503 `NO_NODE_AVAILABLE`.
- **FR-008**: `GET /api/blocks?node=<nodeId>` lê só aquele nó, sem fallback (para ver a cadeia adulterada no T08). `nodeId` desconhecido → 400 `UNKNOWN_NODE`; nó fora → 503 `NO_NODE_AVAILABLE`.
- **FR-009 — Cluster**: `GET /api/cluster/status` consulta `GET /status` de todos os nós **em paralelo**, com timeout curto, e devolve `ClusterStatus` (contrato abaixo). Nunca falha por causa de um nó: nó fora vira `online: false`.
- **FR-010**: `ClusterStatus.summary`: `onlineCount`, `invalidCount`, `readsAvailable` (≥ 1 nó online com cadeia válida), `writesAvailable` (coordenador online e válido **e** ≥ 1 réplica online — RD05).
- **FR-011**: `GET /api/instance` (já existe) continua devolvendo `{ serverName }`; é a rota usada no "Disparar 10 requisições".
- **FR-012**: Sem cache: nenhuma rota guarda dados de imóveis em memória, arquivo ou `useStorage` (RD08).

### Telas (`pages/`)

- **FR-013**: Layout padrão com cabeçalho (título e navegação: Imóveis, Blockchain, Cluster) e o badge RF07 (FR-018).
- **FR-014 — `/`**: tabela `UTable` de imóveis + botão "Cadastrar imóvel" (abre `UModal` com `UForm`: ID, endereço, proprietário). Sucesso: toast e recarga da lista. Erro: `UAlert` no modal com a `message`.
- **FR-015 — `/properties/[propertyId]`**: dados do imóvel, histórico (dono, desde, bloco, operação) e formulário "Transferir propriedade" (novo proprietário). 404 → página "Imóvel não encontrado".
- **FR-016 — `/blockchain`**: seletor de nó ("Automático", `coordinator`, `replica-1`, `replica-2`) e lista de blocos com hashes completos em fonte monoespaçada e `data` em JSON.
- **FR-017 — `/cluster`**: cartões por nó (disponível/indisponível, papel, `length`, `lastHash`, integridade com bloco, motivo e mensagem), resumo (leituras/escritas disponíveis), botão "Verificar integridade" e botão "Disparar 10 requisições" (contagem por instância). Atualização automática a cada 5 s, com opção de pausar (Q3).
- **FR-018 — RF07**: badge "Requisição atendida pelo servidor {servedBy}" e, quando houver, "Dados do nó: {nodeId}" (com "(fallback)" se `meta.fallback`). No SSR, vem do render; depois, de cada resposta do BFF (composable `useApi`).
- **FR-019**: Todo texto de tela em pt-BR; nenhum identificador em português no código (§ VII).

### Infra

- **FR-020**: `docker/haproxy.cfg` ganha `resolvers docker` (`nameserver dns 127.0.0.11:53`) e os `server` usam `resolvers docker init-addr last,libc,none`, para o Round Robin continuar após recriar `web-01`/`web-02`.
- **FR-021**: `docker-compose.yml`: `NUXT_NODE_REPLICA_URLS=http://node-replica-1:3000,http://node-replica-2:3000` nos dois webs. Os webs deixam de depender de `node-coordinator: service_healthy` (precisam subir no T10); ficam só com ordem de inicialização (`service_started`).
- **FR-022**: `.env.example` e README atualizados (variáveis novas, telas e como demonstrar T03/T04 pela tela).

### Testes (Constituição § V — decisão D-T1)

- **FR-023**: Pirâmide em `apps/web/test/`:
  - **unit**: funções puras de `server/utils` (registro de nós, cliente HTTP, fallback, agregador de status, mapeamento de erros) e 2–3 componentes simples com `@nuxt/test-utils` (`mountSuspended`);
  - **integration**: o BFF de verdade (`@nuxt/test-utils/e2e`, `setup({ server: true })`) contra 3 **nós falsos** HTTP locais com comportamento controlado (fora do ar, lento, `CHAIN_INVALID`, 503 `NO_REPLICA_ACK`);
  - **e2e/smoke**: script `scripts/smoke-web.mjs` contra o cluster Docker real, via `:8080`, cobrindo T01–T10 pela API do BFF (T03/T04 incluídos). Fica fora do `pnpm test` porque precisa do Docker (Q4).
- **FR-024**: Scripts no `apps/web`: `test:unit`, `test:integration`; `test` roda os dois. Raiz: `pnpm smoke` roda o script e2e.

### Fora de escopo

- Redesign visual, tema, identidade, animações, responsividade caprichada: spec 005 (Impeccable).
- Autenticação, paginação, busca, edição/exclusão de bloco (proibido pelo RF03).
- Slides e roteiro de demo: spec 006.
- Mudanças na API dos nós (003).

## Contratos do BFF

Base: `http://localhost:8080` (HAProxy). Toda resposta: `X-Served-By`; com dados de nó, também `X-Node-Id`.

| Método e rota | Nó(s) | Corpo | Sucesso | Erros |
|---------------|-------|-------|---------|-------|
| `GET /api/health` | — | — | 200 `{ status: "ok" }` | — |
| `GET /api/instance` | — | — | 200 `{ serverName }` | — |
| `GET /api/properties` | fallback | — | 200 `{ data: PropertySummary[], meta }` | 503 `NO_NODE_AVAILABLE` |
| `GET /api/properties/:propertyId` | fallback | — | 200 `{ data: Property, meta }` | 404, 503 |
| `POST /api/properties` | coordenador | `{ propertyId, address, owner }` | 201 `{ data: { block, property }, meta }` | 400, 409, 503 `NO_REPLICA_ACK` / `CHAIN_INVALID` / `COORDINATOR_UNAVAILABLE` |
| `POST /api/properties/:propertyId/transfers` | coordenador | `{ newOwner }` | 201 `{ data: { block, property }, meta }` | 400, 404, 422, 503 |
| `GET /api/blocks[?node=<nodeId>]` | fallback ou o nó escolhido | — | 200 `{ data: Block[], meta }` | 400 `UNKNOWN_NODE`, 503 |
| `GET /api/cluster/status` | todos em paralelo | — | 200 `{ data: ClusterStatus, meta }` | — |

```ts
interface ResponseMeta { servedBy: string; nodeId: string | null; fallback: boolean }

interface NodeView {
  nodeId: string;                 // coordinator | replica-1 | replica-2
  url: string;                    // só para exibição/diagnóstico (nome de serviço)
  online: boolean;
  role?: 'coordinator' | 'replica';
  length?: number;
  lastHash?: string | null;
  integrity?: { valid: true } | { valid: false; invalidIndex: number | null; reason: string; message: string };
  error?: string;                 // pt-BR, ex.: "Sem resposta em 1 s"
  latencyMs?: number;
}

interface ClusterStatus {
  checkedAt: string;              // ISO UTC
  nodes: NodeView[];
  summary: { onlineCount: number; invalidCount: number; readsAvailable: boolean; writesAvailable: boolean };
}
```

`PropertySummary`, `Property`, `Block`: os tipos da `@sd/chain-core` (import só de tipos).

### Exemplos

```http
GET /api/properties            (coordenador fora)
200 OK
X-Served-By: WEB-02
X-Node-Id: replica-1
{ "data": [ { "propertyId": "IMV001", "address": "Rua A, 100", "currentOwner": "João Souza", "registeredAt": "…" } ],
  "meta": { "servedBy": "WEB-02", "nodeId": "replica-1", "fallback": true } }
```

```http
POST /api/properties           (coordenador fora)
503 Service Unavailable
{ "code": "COORDINATOR_UNAVAILABLE", "message": "Coordenador indisponível: escritas bloqueadas",
  "meta": { "servedBy": "WEB-01", "nodeId": null, "fallback": false } }
```

## Fluxos

### Leitura com fallback

```mermaid
flowchart TD
    B[Navegador] -->|GET /api/properties| H[HAProxy :8080]
    H -->|Round Robin| W[web-01 / web-02 - BFF]
    W --> C{coordinator}
    C -- 2xx / 4xx --> R[Responde com meta.nodeId = coordinator]
    C -- rede / timeout / 5xx --> R1{replica-1}
    R1 -- 2xx / 4xx --> RF[Responde com nodeId = replica-1, fallback = true]
    R1 -- rede / timeout / 5xx --> R2{replica-2}
    R2 -- 2xx / 4xx --> RF2[Responde com nodeId = replica-2, fallback = true]
    R2 -- falha --> E[503 NO_NODE_AVAILABLE]
```

### Escrita

```mermaid
sequenceDiagram
    autonumber
    participant U as Navegador
    participant W as Web (BFF)
    participant C as node-coordinator
    U->>W: POST /api/properties
    W->>C: POST /properties (timeout 5 s, sem retry)
    alt coordenador responde
        C-->>W: 201 / 409 / 400 / 503 NO_REPLICA_ACK
        W-->>U: mesmo status + { data | code, message, meta }
    else rede / timeout
        W-->>U: 503 COORDINATOR_UNAVAILABLE
    end
    U->>W: GET /api/properties (recarrega a lista)
```

### Painel do cluster

```mermaid
sequenceDiagram
    participant U as Navegador (/cluster)
    participant W as Web (BFF)
    participant N as 3 nós
    loop a cada 5 s, ou no botão "Verificar integridade"
        U->>W: GET /api/cluster/status
        par em paralelo (timeout 1 s cada)
            W->>N: GET /status (coordinator, replica-1, replica-2)
        end
        W-->>U: ClusterStatus (online, length, lastHash, integrity, summary)
    end
```

## Cenários de teste (mapeamento)

| Cenário / RF | Camada | Teste | Verificação |
|--------------|--------|-------|-------------|
| Fallback | unit | `read-with-fallback.spec.ts` | ordem coordenador → réplicas; para em 2xx/4xx; pula em rede/timeout/5xx; todos falham → `NO_NODE_AVAILABLE` |
| Status | unit | `cluster-status.spec.ts` | `writesAvailable` só com coordenador válido + 1 réplica; `invalidCount`; nó fora |
| Erros | unit | `bff-error.spec.ts` | repasse de `{ code, message }`; rede → `COORDINATOR_UNAVAILABLE`; corpo inválido |
| Config | unit | `node-registry.spec.ts` | ids `coordinator`, `replica-1`, `replica-2`; lista vazia; barra final |
| RF07 | unit | `served-by-badge.spec.ts` | texto "Requisição atendida pelo servidor WEB-01" |
| RF06 | unit | `node-card.spec.ts` | "Íntegra" / "Adulterada — bloco 1 (INVALID_HASH)" / "Indisponível" |
| T01, RF01, RF02 | integration | `properties.spec.ts` | `POST` repassado ao coordenador, 201 + `meta`; `GET` lista |
| T02, RF03, RF04 | integration | `properties.spec.ts` | transferência e detalhe com histórico |
| Erros 409/404/422/400 | integration | `properties.spec.ts` | status e `message` do nó repassados |
| T06 | integration | `writes-failures.spec.ts` | nó falso responde 503 `NO_REPLICA_ACK` → repassado |
| T10 | integration | `writes-failures.spec.ts` + `reads-fallback.spec.ts` | coordenador fora: escrita 503 `COORDINATOR_UNAVAILABLE`, leitura vinda da réplica com `fallback: true` |
| T08, RF05 | integration | `blocks.spec.ts` | `?node=replica-1` sem fallback; `CHAIN_INVALID` no 1º nó → leitura do próximo |
| T05, RF08 | integration | `cluster.spec.ts` | nó fora → `online: false`; resposta em < 1,5 s mesmo com nó lento |
| SSR | integration | `pages.spec.ts` | `/`, `/cluster` e `/blockchain` renderizam no servidor com dados e o badge RF07 |
| T01–T10 + T03/T04 | e2e (Docker) | `scripts/smoke-web.mjs` | fluxo completo pelo `:8080`, com `docker compose stop/start`, `tamper-replica.sh` e alternância `WEB-01`/`WEB-02` |

## Entidades

- **NodeTarget**: `nodeId`, `url`, `role` esperado.
- **ResponseMeta**, **NodeView**, **ClusterStatus**: contratos acima.
- **BffError**: `{ code, message, meta }`.
- `Block`, `Property`, `PropertySummary`, `HistoryEntry`: da `@sd/chain-core` (tipos).

## Critérios de sucesso

- **SC-001**: `pnpm test` passa com unit + integration da web, sem regressões na core e nos nós.
- **SC-002**: Com o coordenador parado, `/` lista os imóveis em ≤ 2 s, indicando a réplica.
- **SC-003**: Com uma réplica adulterada, `/cluster` aponta o nó, o bloco e o motivo após "Verificar integridade".
- **SC-004**: Após `docker compose up --build -d` (recriando os webs), `:8080` alterna `WEB-01`/`WEB-02` sem reiniciar o HAProxy.
- **SC-005**: `pnpm smoke` passa no notebook com o cluster Docker.

## Pressupostos

- A web é idêntica nas duas instâncias; só muda `NUXT_SERVER_NAME`.
- Volume pequeno de dados: sem paginação.
- O navegador só acessa `:8080`; as portas 3011/3012 e 3001–3003 são só para testes locais.
- Dados fictícios (§ IX).

## Decisões desta spec

- **D-B1 — BFF obrigatório**: o navegador nunca fala com os nós; o servidor Nuxt faz as chamadas (rede Docker, RD03, § VIII).
- **D-B2 — Escrita só no coordenador, sem retry**; leitura com fallback (FR-006, FR-007).
- **D-B3 — Erros do nó repassados** com o mesmo status e `message` pt-BR; o BFF só cria `COORDINATOR_UNAVAILABLE`, `NO_NODE_AVAILABLE` e `UNKNOWN_NODE`.
- **D-B4 — Sem estado na web** (RD08): nada de cache de imóveis.
- **D-H1 — DNS do HAProxy** via `resolvers` do Docker (FR-020).
- **D-T1 — Pirâmide de testes**: unit + integration no `pnpm test`; e2e como smoke no Docker.
- **D-V1 — Visual padrão do Nuxt UI**; nenhum trabalho de design nesta spec (fica para a 005).

## Questões resolvidas (revisão do Flávio, 2026-11-30)

Todas as propostas abaixo foram aceitas como escritas.

- **Q1 (resolvida: proposta aceita) — Ordem das leituras.** **Proposta**: coordenador primeiro (tem a versão confirmada mais recente), depois réplica 1 e réplica 2. Alternativa: réplicas primeiro, para aliviar o coordenador e mostrar a Figura 1 (consultas nas réplicas), ao custo de mostrar dados possivelmente atrasados.
- **Q2 (resolvida: proposta aceita) — Formato das respostas do BFF.** **Proposta**: envelope `{ data, meta }` (mais fácil para o badge RF07 no SSR) e também os headers `X-Served-By`/`X-Node-Id`. Alternativa: corpo puro e só headers.
- **Q3 (resolvida: proposta aceita) — Atualização do painel Cluster.** **Proposta**: automática a cada 5 s na página `/cluster`, com botão de pausar, mais o "Verificar integridade" manual. Alternativa: só manual.
- **Q4 (resolvida: proposta aceita) — E2E.** **Proposta**: `pnpm smoke` (script Node contra o Docker real) fora do `pnpm test`; `pnpm test` fica com unit + integration (rápido, sem Docker). Alternativa: e2e no Vitest subindo os nós Nest reais em processo junto com o Nuxt (mais acoplado e lento).
- **Q5 (resolvida: proposta aceita) — 404 em réplica atrasada.** **Proposta**: 404 `PROPERTY_NOT_FOUND` encerra a busca (não tenta o próximo nó), como resposta válida do nó; com o coordenador no ar isso nunca acontece. Alternativa: tentar os outros nós antes de dizer que não existe.
