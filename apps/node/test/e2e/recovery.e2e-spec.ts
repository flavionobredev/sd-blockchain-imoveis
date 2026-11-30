import { writeFile } from 'node:fs/promises';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  chainFile,
  chainLength,
  http,
  registration,
  restartNode,
  startCluster,
  startNode,
  stopCluster,
  stopNode,
  tamperBlock,
  type Cluster,
} from '../support/cluster';

describe('recovery and integrity (RD06, RD07)', () => {
  let cluster: Cluster;
  beforeEach(async () => {
    cluster = await startCluster();
    await http(cluster.coordinator).post('/properties').send(registration('IMV001')).expect(201);
    for (const node of cluster.nodes) await vi.waitFor(async () => expect(await chainLength(node)).toBe(2));
  });
  afterEach(() => stopCluster(cluster));

  const lastHash = async (node: Cluster['coordinator']) => (await http(node).get('/status')).body.lastHash as string;

  it('T07: syncs a stale replica when it comes back', async () => {
    await stopNode(cluster.replica2);
    await http(cluster.coordinator).post('/properties').send(registration('IMV002', 'Ana Lima')).expect(201);
    await http(cluster.coordinator).post('/properties/IMV001/transfers').send({ newOwner: 'João Souza' }).expect(201);

    await startNode(cluster.replica2);

    expect(await chainLength(cluster.replica2)).toBe(4);
    expect(await lastHash(cluster.replica2)).toBe(await lastHash(cluster.coordinator));
  });

  it('T08: detects a manual edit in chain.json without recomputing hashes', async () => {
    await tamperBlock(cluster.replica1, 1, (block) => {
      (block.data as { owner: string }).owner = 'Mallory';
    });

    const status = await http(cluster.replica1).get('/status').expect(200);
    expect(status.body.integrity).toEqual({
      valid: false,
      invalidIndex: 1,
      reason: 'INVALID_HASH',
      message: 'Bloco 1: o hash armazenado não corresponde ao conteúdo',
    });
    for (const node of [cluster.coordinator, cluster.replica2]) {
      expect((await http(node).get('/status')).body.integrity).toEqual({ valid: true });
    }
    // Property reads refuse the invalid chain (the web falls back to another node); raw blocks still show it.
    expect((await http(cluster.replica1).get('/properties')).body.code).toBe('CHAIN_INVALID');
    expect((await http(cluster.replica1).get('/blocks')).body[1].data.owner).toBe('Mallory');
  });

  it('T08: a tampered replica heals itself on restart (Q2)', async () => {
    await tamperBlock(cluster.replica1, 1, (block) => {
      (block.data as { owner: string }).owner = 'Mallory';
    });
    await restartNode(cluster.replica1);

    expect((await http(cluster.replica1).get('/status')).body.integrity).toEqual({ valid: true });
    expect(await lastHash(cluster.replica1)).toBe(await lastHash(cluster.coordinator));
  });

  it('T08: a tampered coordinator blocks writes with CHAIN_INVALID (Q2)', async () => {
    await tamperBlock(cluster.coordinator, 1, (block) => {
      (block.data as { owner: string }).owner = 'Mallory';
    });
    const write = await http(cluster.coordinator).post('/properties').send(registration('IMV002'));
    expect(write.status).toBe(503);
    expect(write.body.code).toBe('CHAIN_INVALID');
  });

  it('reports INVALID_JSON when chain.json is not JSON', async () => {
    await writeFile(chainFile(cluster.replica2), '{ broken', 'utf8');
    const status = await http(cluster.replica2).get('/status').expect(200);
    expect(status.body).toMatchObject({ length: 0, integrity: { valid: false, invalidIndex: null, reason: 'INVALID_JSON' } });
  });

  it('T09: preserves confirmed data after restarting every node', async () => {
    await http(cluster.coordinator).post('/properties/IMV001/transfers').send({ newOwner: 'João Souza' }).expect(201);
    for (const node of cluster.nodes) await vi.waitFor(async () => expect(await chainLength(node)).toBe(3));
    const before = await http(cluster.coordinator).get('/blocks');

    for (const node of cluster.nodes) await stopNode(node);
    for (const node of cluster.nodes) await startNode(node);

    for (const node of cluster.nodes) {
      expect((await http(node).get('/blocks')).body).toEqual(before.body);
      expect((await http(node).get('/status')).body.integrity).toEqual({ valid: true });
      expect((await http(node).get('/properties/IMV001')).body.currentOwner).toBe('João Souza');
    }
  });
});
