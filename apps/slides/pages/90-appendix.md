---
layout: default
---

# Anexo A1 · API dos nós

| Rota | Nós | Uso |
|------|-----|-----|
| `POST /properties` | coordenador | cadastro (RF01): `{ propertyId, address, owner }` |
| `POST /properties/:propertyId/transfers` | coordenador | transferência (RF03): `{ newOwner }` |
| `GET /properties` · `GET /properties/:propertyId` | todos | lista (RF02) e histórico (RF04) |
| `GET /blocks` | todos | blocos crus do disco (RF05) |
| `GET /status` | todos | papel, tamanho, `lastHash` e integridade (RF06, RF08) |
| `POST /internal/blocks` | réplicas | replicação coordenador → réplica |
| `GET /internal/chain` | coordenador | cadeia confirmada para a recuperação |

<p class="muted api-note">Erros sempre como <code>{ code, message }</code>, com <code>message</code> em pt-BR; toda resposta traz <code>X-Node-Id</code>.</p>

<style>
.api-note { font-size: 20px !important; margin-top: 16px; }
td, th { padding: 8px 12px !important; }
</style>

<!--
⏱ reserva

Abertura: "Se quiserem ver por baixo da interface, esta é a API REST de cada nó."
- As rotas /internal são só entre nós: replicação e recuperação.
- Os mesmos pedidos estão prontos em http/nodes.http para o REST Client.
-->

---
layout: default
---

# Anexo A2 · Portas e comandos

<div class="grid-2 ports-grid">
<div>

| Serviço | Porta no host |
|---------|---------------|
| `haproxy` | `8080` |
| `node-coordinator` | `3001` |
| `node-replica-1` | `3002` |
| `node-replica-2` | `3003` |
| `web-01` · `web-02` | `3011` · `3012` |
| slides (Slidev) | `3030` |

</div>
<div>

```bash
docker compose ps
docker compose stop web-01
docker compose start web-01
docker compose stop node-replica-2
./scripts/tamper-replica.sh
docker compose restart node-replica-1
docker compose restart
pnpm smoke
```

</div>
</div>

<style>
.ports-grid { align-items: start; }
.ports-grid table { font-size: 20px; }
</style>

<!--
⏱ reserva

Abertura: "As portas extras existem só para testes locais; a entrada do usuário é sempre a 8080."
- Entre contêineres a comunicação usa os nomes de serviço, nunca localhost.
- Os comandos são os mesmos do roteiro da demo (docs/demo.md).
-->

---
layout: default
---

# Anexo A3 · Plano B da demo

<div class="shots">
  <figure class="shot-main">
    <img src="/screens/cluster-normal.png" alt="Painel do cluster com os 3 nós disponíveis e íntegros" />
    <figcaption>/cluster · 3 nós disponíveis e íntegros</figcaption>
  </figure>
  <div class="shot-side">
    <figure>
      <img src="/screens/t08-blockchain-replica-1.png" alt="Blockchain da réplica 1 com a cadeia adulterada no bloco 1" />
      <figcaption>T08 · cópia da réplica 1 adulterada</figcaption>
    </figure>
    <figure>
      <img src="/screens/t10-properties-fallback.png" alt="Lista de imóveis lida de uma réplica com o coordenador fora" />
      <figcaption>T10 · leitura em fallback</figcaption>
    </figure>
  </div>
</div>

<style>
.shots { display: grid; grid-template-columns: 640px 1fr; gap: 24px; align-items: start; }
.shot-side { display: grid; gap: 12px; }
.shots figure { margin: 0; }
.shots img { width: 100%; border: 1px solid var(--color-ledger-300); border-radius: 6px; display: block; }
.shots figcaption { font-size: 17px; color: var(--color-ledger-600); margin-top: 4px; }
.shot-side img { width: 400px; }
</style>

<!--
⏱ reserva

Abertura: "Se o cluster não colaborar na hora, estas são capturas reais da aplicação nos mesmos estados."
- Esquerda: o painel normal, com os 3 nós íntegros.
- Direita, em cima: o T08, com a cópia da réplica 1 mostrando o selo violado.
- Direita, embaixo: o T10, com a pílula âmbar indicando a leitura vinda de uma réplica.
- Em seguida, se der, rodar pnpm smoke no terminal como prova alternativa.
-->
