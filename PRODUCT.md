# Product

<!-- impeccable:product-schema 1 -->

> Registro de produto do Impeccable (`init`, spec 005). Fatos tirados do enunciado e das specs 001–005 aprovadas pelo Flávio; nada aqui foi inventado.

## Platform

web

## Users

- **Professor e turma da disciplina de Sistemas Distribuídos**, assistindo à apresentação do trabalho numa sala com projetor (1280×720 a 1920×1080, sala iluminada, leitura a alguns metros).
- **O apresentador (Flávio)**, que opera a interface ao vivo enquanto narra os cenários de teste T01–T10.

## Product Purpose

Demonstrar um cluster de alta disponibilidade que guarda o registro de imóveis numa blockchain replicada: cadastro e transferência de imóveis (RF01–RF04), histórico de proprietários, visualização da cadeia por nó (RF05–RF06), identificação de quem atendeu cada requisição (RF07) e o estado do cluster (RF08). Sucesso = a turma entende, sem narração extra, o encadeamento por hash, a detecção de adulteração, os papéis coordenador × réplica e o balanceamento entre as instâncias web.

## Positioning

É um trabalho acadêmico, não um produto comercial: a interface é a prova visível de que o sistema distribuído funciona e falha do jeito previsto (T03 balanceamento, T04 queda de web, T05–T07 réplicas, T08 adulteração, T10 queda do coordenador).

## Operating Context

- Demonstração ao vivo, roteiro dos cenários T01–T10 (README e `specs/004-web`), com `scripts/tamper-replica.sh` para T08 e `docker compose stop/start` para falhas.
- Tudo roda localmente no notebook do apresentador via Docker Compose; a apresentação pode acontecer sem internet.
- HAProxy na porta 8080 em Round Robin; duas instâncias web Nuxt SSR sem estado; três nós (coordenador + 2 réplicas).

## Capabilities and Constraints

- Telas: Imóveis (lista + cadastro em modal), detalhe do imóvel (histórico + transferência), Blockchain (cópia por nó), Cluster (status, integridade, sondagem do balanceador).
- Escritas só pelo coordenador; leitura com fallback para réplicas.
- Integridade vem dos próprios nós (`/status`); a interface não recalcula hashes.
- Sem dependências de rede no build nem na apresentação (fontes e ícones locais).
- Textos de interface em pt-BR; código, identificadores e testes em inglês (constituição § VII).
- Constituição § II: simplicidade, sem bibliotecas extras de gráfico/animação, sem Playwright/CI.

## Brand Commitments

- Nome no cabeçalho: **Cartório Digital Distribuído** (Q3 da spec 005).
- Título do trabalho no `<title>` e no rodapé: **Cluster de Alta Disponibilidade com Armazenamento em Blockchain**.
- Tema claro como padrão para o projetor e tema escuro opcional (Q1 da spec 005).

## Evidence on Hand

- Dados de demonstração são criados ao vivo (IMV001…); o smoke test cria IDs `SMOKE-…`. Não há clientes, depoimentos nem métricas reais; não inventar.

## Product Principles

1. O estado do sistema distribuído é a informação mais importante da tela; nada decorativo compete com ele.
2. Todo estado é dito com cor, ícone e palavra; nunca só com cor.
3. A interface mostra a verdade dos nós e nunca simula estados.
4. Legível de longe: hierarquia forte, números tabulares, hashes abreviados com valor completo disponível.

## Accessibility & Inclusion

WCAG AA de contraste nos dois temas; foco visível; respeito a `prefers-reduced-motion`; textos ≥ 14 px (corpo 16 px).
