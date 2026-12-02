# Cluster de Alta Disponibilidade com Armazenamento em Blockchain

Trabalho individual de Sistemas Distribuídos (IFCE Maracanaú): registro de propriedade de imóveis e histórico de transferências em uma blockchain simplificada, com cluster Docker de alta disponibilidade.

Specs implementadas: **001** (esqueleto do monorepo e infraestrutura local), **002** (`chain-core`, a blockchain simplificada), **003** (nós NestJS: coordenador, réplicas, replicação com ack e recuperação), **004** (web Nuxt 4 SSR com BFF, telas e painel do cluster), **005** (design "Cartório Digital Distribuído") e **006** (slides em Slidev e roteiro da demonstração ao vivo).

## Início rápido

```bash
corepack enable && pnpm install         # Node 24 (nvm use)
docker compose up --build -d            # cluster: http://localhost:8080
pnpm test                               # chain-core, nós, web e slides
pnpm smoke                              # T01–T10 contra o cluster Docker
pnpm slides                             # apresentação: http://localhost:3030 (notas em /presenter)
```

Roteiro da apresentação ao vivo: [`docs/demo.md`](docs/demo.md) (preparação, T01–T10 em 3 atos, contingência e cola de 1 página).

## Pré-requisitos

- **Docker** e **Docker Compose** v2
- **Node.js 24** (dev e containers usam `node:24-alpine`)
- **pnpm** via [Corepack](https://nodejs.org/api/corepack.html) (versão pinada no `packageManager` da raiz)

```bash
corepack enable
corepack prepare pnpm@10.33.4 --activate
```

## Estrutura do monorepo

| Pacote | Caminho | Descrição |
|--------|---------|-----------|
| API / nós | `apps/node` | NestJS (coordenador e réplicas) |
| Web | `apps/web` | Nuxt 4 SSR, `@nuxt/ui`, Tailwind v4 |
| Slides | `apps/slides` | Slidev: apresentação final (spec 006), 20 slides + 3 anexos com notas do apresentador |
| Lib | `packages/chain-core` | Blockchain simplificada (spec 002): bloco SHA-256 com gênese fixa, `validateChain`, `deriveState`, regras de negócio, `proposeBlock`, serialização JSON e recuperação (`detectGap`, `appendBlock`, `canReplaceChain`) |

## Instalação

```bash
git clone <url-do-repositorio>
cd sd-blockchain-imoveis
corepack enable
pnpm install
pnpm -r build
```

## Cluster Docker (6 serviços)

Na raiz do repositório:

```bash
docker compose up --build
```

### Serviços

| Serviço | Função |
|---------|--------|
| `haproxy` | Balanceador Round Robin, porta **8080** no host |
| `web-01` / `web-02` | Duas instâncias Nuxt (`NUXT_SERVER_NAME=WEB-01` / `WEB-02`) |
| `node-coordinator` | Nó Nest com `ROLE=coordinator` |
| `node-replica-1` / `node-replica-2` | Réplicas com volumes `chain-replica-*` |

### Volumes

Três volumes nomeados (`chain-coordinator`, `chain-replica-1`, `chain-replica-2`) montados em `/data` nos nós; cada nó guarda a sua cadeia em `/data/chain.json` (escrita atômica: `chain.json.tmp` + `rename`).

### URLs

- **Entrada HTTP (usuário):** [http://localhost:8080](http://localhost:8080)
- **Health check:** `GET http://localhost:8080/api/health` → corpo `{ "status": "ok" }`; cabeçalho `X-Served-By` indica `WEB-01` ou `WEB-02` (Round Robin entre backends saudáveis).
- **Comunicação interna:** somente nomes de serviço do Compose (ex.: `http://node-coordinator:3000`), nunca `localhost` entre contêineres.

Configuração do HAProxy: `docker/haproxy.cfg`.

### Portas locais (só para testes)

Além do HAProxy, o Compose publica no host a porta de cada serviço, só para testar localmente. Entre contêineres, a comunicação continua pelos nomes de serviço (`http://node-coordinator:3000`).

| Serviço | Host | Contêiner |
|---------|------|-----------|
| `haproxy` | `localhost:8080` | 80 |
| `node-coordinator` | `localhost:3001` | 3000 |
| `node-replica-1` | `localhost:3002` | 3000 |
| `node-replica-2` | `localhost:3003` | 3000 |
| `web-01` | `localhost:3011` | 3000 |
| `web-02` | `localhost:3012` | 3000 |

Requisições prontas para a extensão **REST Client** (Cursor/VS Code) ficam em `http/`:

- `http/nodes.http`: health/status, cadastro, transferência, leituras nos 3 nós, erros (409/404/422/400/503) e o roteiro T05–T10 (cada bloco diz qual `docker compose stop/start/restart` rodar antes).
- `http/web.http`: HAProxy (`:8080`) e `web-01`/`web-02` direto (T03/T04).

### API dos nós (spec 003)

A web (spec 004) fala com os nós pela rede do Compose; as portas acima servem só para testes manuais. Toda resposta traz o cabeçalho `X-Node-Id`; erros seguem `{ "code", "message" }`.

| Rota | Nós | Uso |
|------|-----|-----|
| `POST /properties` | coordenador | Cadastro (RF01) — `{ propertyId, address, owner }` |
| `POST /properties/:propertyId/transfers` | coordenador | Transferência (RF03) — `{ newOwner }` |
| `GET /properties` | todos | Listagem com dono atual (RF02) |
| `GET /properties/:propertyId` | todos | Imóvel com histórico (RF04) |
| `GET /blocks` | todos | Blocos crus do disco (RF05) |
| `GET /status` | todos | Papel, tamanho, `lastHash` e integridade relendo o disco (RF06/RF08) |
| `GET /health` | todos | Liveness (healthcheck do Compose) |
| `POST /internal/blocks` | réplicas | Replicação (coordenador → réplica) |
| `GET /internal/chain` | coordenador | Cadeia confirmada para recuperação |

Uma escrita só é confirmada (201) quando ao menos uma réplica confirma em até `ACK_TIMEOUT_MS` (2 s); senão, 503 `NO_REPLICA_ACK` e o coordenador não grava o bloco.

### Simulando falhas dos nós (T05–T10)

```bash
# chamada a um nó de dentro da rede do cluster
docker compose exec node-coordinator wget -qO- http://node-replica-1:3000/status

docker compose stop node-replica-2      # T05: escritas continuam com 1 réplica
docker compose stop node-replica-1      # T06: sem réplicas → 503 NO_REPLICA_ACK
docker compose start node-replica-1 node-replica-2   # T07: réplicas sincronizam no startup
docker compose stop node-coordinator    # T10: leituras nas réplicas, escritas bloqueadas
docker compose restart                  # T09: dados preservados nos volumes
```

T08: rode `./scripts/tamper-replica.sh` (ou edite à mão um bloco de `/data/chain.json` de uma réplica) e veja `GET /status` apontar `INVALID_HASH`; um `docker compose restart node-replica-1` recupera a cadeia do coordenador.

### Web (spec 004)

Acesse [http://localhost:8080](http://localhost:8080). As telas usam o Nuxt UI com o visual da spec 005 (ver [Design](#impeccable-design--spec-005)):

| Tela | Rota | O que mostra |
|------|------|--------------|
| Imóveis | `/` | Lista com dono atual (RF02) e modal "Cadastrar imóvel" (RF01) |
| Imóvel | `/properties/:propertyId` | Dados, histórico de proprietários (RF04) e "Transferir propriedade" (RF03) |
| Blockchain | `/blockchain` | Blocos crus (RF05), com seletor de nó para ver a cópia de cada um (T08) |
| Cluster | `/cluster` | Cartão por nó (disponível, papel, tamanho, `lastHash`, integridade), "Verificar integridade" (RF06), atualização a cada 5 s com pausa (RF08) e "Disparar 10 requisições" (T03) |

Em todas as telas, o selo no canto inferior direito mostra "Requisição atendida pelo servidor WEB-0X" (RF07) e o nó que forneceu os dados.

O servidor Nuxt é um BFF fino em `apps/web/server/api` (o navegador nunca fala com os nós):

| Rota do BFF | Nó(s) |
|-------------|-------|
| `GET /api/properties`, `GET /api/properties/:propertyId`, `GET /api/blocks` | coordenador → réplica 1 → réplica 2 (fallback em erro de rede, timeout ou 5xx, inclusive `503 CHAIN_INVALID`) |
| `GET /api/blocks?node=replica-1` | só o nó escolhido, sem fallback |
| `POST /api/properties`, `POST /api/properties/:propertyId/transfers` | só o coordenador, sem retry (fora do ar → `503 COORDINATOR_UNAVAILABLE`) |
| `GET /api/cluster/status` | os 3 nós em paralelo (`GET /status`, timeout de 1 s) |

Respostas: `{ data, meta }` com `meta = { servedBy, nodeId, fallback }`; erros `{ code, message, meta }` com `message` em pt-BR. Cabeçalhos `X-Served-By` e `X-Node-Id`.

**Demonstrando T03/T04 pela tela:** em `/cluster`, clique em "Disparar 10 requisições" e veja a contagem por instância (`WEB-01`/`WEB-02`). Depois `docker compose stop web-01`, clique de novo (todas em `WEB-02`) e `docker compose start web-01`.

O HAProxy usa o DNS do Docker (`resolvers docker`, `127.0.0.11:53`), então recriar os webs (`docker compose up --build -d`) não exige reiniciar o HAProxy.

### Teste manual de failover (web)

1. Com o cluster no ar, confira o cabeçalho `X-Served-By` alternando entre requisições:

   ```bash
   curl -s -D - -o /dev/null http://localhost:8080/api/health | grep -i x-served-by
   ```

2. Pare apenas `web-01`:

   ```bash
   docker compose stop web-01
   ```

3. Repita o `curl`; o tráfego deve ir apenas para `WEB-02` até `web-01` voltar.

## Desenvolvimento por pacote

```bash
PORT=3100 ROLE=coordinator NODE_REPLICA_URLS=http://localhost:3101 DATA_DIR=./data/coordinator pnpm --filter @sd/node dev
pnpm --filter @sd/web dev
pnpm --filter @sd/slides dev    # Slidev em http://localhost:3030/
```

## Testes

```bash
pnpm test          # agrega test:core + test:node + test:web
pnpm test:core     # testes unitários da chain-core
pnpm test:node    # unit + integration + e2e dos nós
pnpm test:web     # unit + integration da web
pnpm test:slides  # estrutura dos slides e coerência do roteiro docs/demo.md
pnpm typecheck    # tsc dos nós + nuxt typecheck da web

pnpm --filter @sd/node test:unit          # mutex, config, erros, ack com fake timers, sync da réplica
pnpm --filter @sd/node test:integration   # services reais + disco em diretório temporário
pnpm --filter @sd/node test:e2e           # 3 nós Nest no mesmo processo (T01, T02, T05–T10)

pnpm --filter @sd/web test:unit           # server/utils do BFF + componentes (mountSuspended)
pnpm --filter @sd/web test:integration    # BFF Nuxt compilado contra 3 nós HTTP falsos

# e2e contra o cluster Docker (fora do pnpm test): T01–T10 + recriação dos webs sem reiniciar o HAProxy
docker compose up --build -d
pnpm smoke
```

A `chain-core` tem testes unitários (spec 002). Os nós (spec 003) têm a pirâmide unit → integration → e2e em `apps/node/test/`. A web (spec 004) tem unit e integration em `apps/web/test/` e o smoke e2e `scripts/smoke-web.mjs`, que usa IDs únicos (`SMOKE-…`), nunca roda `down -v` e deixa todos os serviços no ar ao terminar.

## Slides (spec 006)

Apresentação em [Slidev](https://sli.dev) em `apps/slides/`: 20 slides principais + 3 anexos (API, portas e comandos, plano B com capturas), em pt-BR, na identidade do [`DESIGN.md`](DESIGN.md) e 100% offline (fontes IBM Plex via `@fontsource`, ícones Lucide locais, `fonts.provider: none`).

```bash
pnpm slides          # http://localhost:3030 (slides) e http://localhost:3030/presenter/ (notas + cronômetro)
pnpm slides:build    # gera apps/slides/dist/ e roda o check:offline
pnpm --filter @sd/slides check:offline   # confere que o dist/ não carrega nada da internet
pnpm test:slides     # 23 slides, notas em todos, termos obrigatórios, cores do DESIGN.md, roteiro × Compose/scripts/telas
```

- **Estrutura**: `slides.md` (headmatter + capa) importa `pages/01-intro.md` … `pages/90-appendix.md`; layouts `cover`, `section` e `demo`; diagramas em Vue + SVG (`ClusterDiagram`, `ChainDiagram`, `WriteSequence`, `ScenarioTable`).
- **PDF de reserva**: com `pnpm slides` no ar, abra `http://localhost:3030/export` e exporte pelo navegador (o `slidev export` exige Playwright, que o projeto não usa). Guarde o PDF fora do repositório.
- **Cliques**: o slide 10 (escrita com maioria) revela os 6 passos um por clique.

## Demonstração ao vivo

O roteiro completo está em [`docs/demo.md`](docs/demo.md): checklist da véspera, de 30 e de 5 minutos antes; os 3 atos (T01–T03, T04–T07, T08–T10) com o comando ou clique exato, o que aparece na tela, o HTTP esperado e a fala sugerida; a tabela "Se algo der errado"; e a cola de 1 página para imprimir. O `pnpm test:slides` confere que os serviços, scripts, portas e textos de tela citados no roteiro existem.

## Variáveis de ambiente

Copie `.env.example` para `.env` apenas para desenvolvimento local (não commitar). URLs entre contêineres usam **nomes de serviço** do Compose.

## Impeccable (design — spec 005)

Instalado na spec 001 com `npx impeccable install --providers=cursor --scope=project`. Telemetria desabilitada em `.impeccable/config.json` (`"telemetry": false`). Skills em `.cursor/skills/impeccable/`.

Sistema visual "Cartório Digital Distribuído" (spec 005): produto em [`PRODUCT.md`](PRODUCT.md), tokens, tipografia, estados e componentes em [`DESIGN.md`](DESIGN.md). Tema claro por padrão (projetor) e escuro pelo botão sol/lua no cabeçalho. Fontes IBM Plex e ícones Lucide empacotados localmente: a interface funciona sem internet.

## Spec Kit

Documentação de specs em `specs/`; constituição em `.specify/memory/constitution.md`; skills Cursor em `.cursor/skills/speckit-*`.