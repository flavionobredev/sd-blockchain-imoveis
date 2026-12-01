import { describe, expect, it } from 'vitest';
import { request, setupWebWithFakeCluster, TEST_SERVER_NAME } from '../support/web-under-test';

const cluster = await setupWebWithFakeCluster();

async function html(path: string): Promise<string> {
  const response = await request<string>(path);
  expect(response.status).toBe(200);
  return response.body;
}

describe('SSR pages', () => {
  it('renders the properties list with the RF07 badge', async () => {
    cluster.registerEverywhere('IMV001', 'Rua A, 100', 'Maria Silva');
    const page = await html('/');
    expect(page).toContain('Imóveis');
    expect(page).toContain('Maria Silva');
    expect(page).toContain(`Requisição atendida pelo servidor ${TEST_SERVER_NAME}`);
    expect(page).toContain('Dados do nó: coordinator');
  });

  it('still renders the list with the coordinator down, from a replica (T10)', async () => {
    cluster.registerEverywhere('IMV001', 'Rua A, 100', 'Maria Silva');
    cluster.coordinator.mode = 'offline';
    const page = await html('/');
    expect(page).toContain('Maria Silva');
    expect(page).toContain('Dados do nó: replica-1');
    expect(page).toContain('(fallback)');
  });

  it('renders the property detail with its history', async () => {
    cluster.registerEverywhere('IMV001', 'Rua A, 100', 'Maria Silva');
    const page = await html('/properties/IMV001');
    expect(page).toContain('Imóvel IMV001');
    expect(page).toContain('Histórico de proprietários');
    expect(page).toContain('Transferir propriedade');
  });

  it('shows "Imóvel não encontrado" for an unknown property', async () => {
    const page = await html('/properties/IMV404');
    expect(page).toContain('Imóvel não encontrado');
  });

  it('renders the blockchain viewer with the node selector', async () => {
    cluster.registerEverywhere('IMV001', 'Rua A, 100', 'Maria Silva');
    const page = await html('/blockchain');
    expect(page).toContain('Bloco #1');
    expect(page).toContain('hash-1');
  });

  it('renders the cluster dashboard with a card per node', async () => {
    cluster.replica1.mode = 'chainInvalid';
    const page = await html('/cluster');
    expect(page).toContain('Verificar integridade');
    expect(page).toContain('Disparar 10 requisições');
    expect(page).toContain('Adulterada — bloco 1 (INVALID_HASH)');
    expect(page).toContain('Cadeia inválida em 1 nó');
  });
});
