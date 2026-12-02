import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { REPO_ROOT, composeInfo, productSource, readText } from './helpers.ts';

const RUNBOOK = readText(join(REPO_ROOT, 'docs', 'demo.md'));
const SCENARIOS = Array.from({ length: 10 }, (_, i) => `T${String(i + 1).padStart(2, '0')}`);
const SLIDEV_PORT = 3030;

/** Screen texts and error codes the runbook tells the presenter to look for. */
const UI_STRINGS = [
  'Cadastrar imóvel',
  'ID do imóvel',
  'Transferir propriedade',
  'Novo proprietário',
  'Disparar ',
  'Verificar integridade',
  'Nós disponíveis: ',
  'Escritas disponíveis',
  'Escritas bloqueadas',
  'Todas as cadeias íntegras',
  'Cadeia inválida em ',
  'Cadeia adulterada — bloco nº',
  'Selo violado',
  'Não confiável',
  'Elo rompido',
  'Elo confere',
  'Indisponível',
  'Íntegra',
  'Requisição atendida pelo servidor',
  'Dados do nó: ',
  '(fallback)',
  'registrado no bloco nº',
  'transferido para',
  'Round Robin: as instâncias se alternaram a cada requisição.',
  'a outra instância está fora da rotação.',
  'Nenhuma réplica confirmou o bloco em 2 s; a escrita não foi confirmada',
  'Coordenador indisponível: escritas bloqueadas',
];
const ERROR_CODES = ['NO_REPLICA_ACK', 'COORDINATOR_UNAVAILABLE', 'CHAIN_INVALID', 'INVALID_HASH'];

describe('demo runbook (docs/demo.md)', () => {
  it('walks through T01–T10 once each, in order', () => {
    const headings = [...RUNBOOK.matchAll(/^### (T\d{2}) — /gm)].map((match) => match[1]);
    assert.deepEqual(headings, SCENARIOS);
  });

  it('has the pre-flight, the 3 acts, the troubleshooting table and the cheat sheet', () => {
    for (const section of ['## 0. Preparação', '## Ato 1', '## Ato 2', '## Ato 3', '## Se algo der errado', '## Cola rápida']) {
      assert.ok(RUNBOOK.includes(section), section);
    }
    assert.ok(RUNBOOK.includes('docker compose down -v && docker compose up --build -d'));
    assert.ok(RUNBOOK.includes('pnpm smoke'));
  });

  it('only stops, starts or restarts services that exist in docker-compose.yml', () => {
    const { services } = composeInfo();
    const used = [...RUNBOOK.matchAll(/docker compose (?:stop|start|restart|exec(?: -T)?|logs)((?: [a-z][a-z0-9-]*)+)/g)].flatMap((match) =>
      match[1]!.trim().split(' '),
    );
    assert.ok(used.length >= 8, 'the runbook should drive the containers');
    const unknown = used.filter((name) => !services.has(name));
    assert.deepEqual(unknown, []);
  });

  it('only cites scripts and request files that exist', () => {
    const paths = [...RUNBOOK.matchAll(/(?:\.\/)?((?:scripts|http)\/[\w.-]+\.(?:sh|mjs|http))/g)].map((match) => match[1]!);
    assert.ok(paths.includes('scripts/tamper-replica.sh'));
    for (const path of paths) assert.ok(existsSync(join(REPO_ROOT, path)), path);
  });

  it('only uses localhost ports published by the compose file or Slidev', () => {
    const { hostPorts } = composeInfo();
    const ports = [...RUNBOOK.matchAll(/localhost:(\d+)/g)].map((match) => Number(match[1]));
    const unknown = ports.filter((port) => port !== SLIDEV_PORT && !hostPorts.has(port));
    assert.deepEqual(unknown, []);
  });

  it('quotes screen texts and error codes that exist in the product', () => {
    const source = productSource();
    for (const text of [...UI_STRINGS, ...ERROR_CODES]) {
      assert.ok(RUNBOOK.includes(text.trim()), `runbook does not mention "${text}"`);
      assert.ok(source.includes(text), `"${text}" is not in apps/web or apps/node`);
    }
  });
});
