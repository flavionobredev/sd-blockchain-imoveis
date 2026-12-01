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
    expect(page).toContain('Bloco nº 1');
    expect(page).toContain('hash-1');
  });

  it('renders the cluster dashboard with a card per node', async () => {
    cluster.replica1.mode = 'chainInvalid';
    const page = await html('/cluster');
    expect(page).toContain('Verificar integridade');
    expect(page).toContain('Disparar 10 requisições');
    expect(page).toContain('Cadeia adulterada — bloco nº 1');
    expect(page).toContain('INVALID_HASH');
    expect(page).toContain('Cadeia inválida em 1 nó');
    expect(page).toContain('Topologia do cluster');
    expect(page).toMatch(/data-testid="node-card-replica-1"[^>]*data-state="tampered"|data-state="tampered"[^>]*data-testid="node-card-replica-1"/);
  });

  it('ships the design system offline, light by default, with the assignment title (spec 005)', async () => {
    const page = await html('/');
    expect(page).toContain('lang="pt-BR"');
    expect(page).toContain('Cartório Digital Distribuído');
    expect(page).toContain('Cluster de Alta Disponibilidade com Armazenamento em Blockchain');
    expect(page).not.toMatch(/fonts\.googleapis|fonts\.gstatic|fonts\.bunny/);
    expect(page).not.toMatch(/<html[^>]*class="[^"]*dark/);
  });
});
