import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { chainLength, http, registration, startCluster, stopCluster, stopNode, type Cluster } from '../support/cluster';

describe('failures (RD05)', () => {
  let cluster: Cluster;
  beforeEach(async () => {
    cluster = await startCluster();
    await http(cluster.coordinator).post('/properties').send(registration('IMV001')).expect(201);
  });
  afterEach(() => stopCluster(cluster));

  it('T05: keeps reads and writes available with one replica down', async () => {
    await stopNode(cluster.replica2);

    const write = await http(cluster.coordinator).post('/properties').send(registration('IMV002', 'Ana Lima'));
    expect(write.status).toBe(201);

    for (const node of [cluster.coordinator, cluster.replica1]) {
      const list = await http(node).get('/properties').expect(200);
      expect(list.body.map((property: { propertyId: string }) => property.propertyId)).toEqual(['IMV001', 'IMV002']);
    }
  });

  it('T06: blocks writes when no replica acks and keeps the coordinator chain unchanged', async () => {
    await stopNode(cluster.replica1);
    await stopNode(cluster.replica2);
    const before = await chainLength(cluster.coordinator);

    const started = Date.now();
    const write = await http(cluster.coordinator).post('/properties').send(registration('IMV002', 'Ana Lima'));

    expect(write.status).toBe(503);
    expect(write.body.code).toBe('NO_REPLICA_ACK');
    expect(Date.now() - started).toBeLessThan(2500);
    expect(await chainLength(cluster.coordinator)).toBe(before);
    const list = await http(cluster.coordinator).get('/properties').expect(200);
    expect(list.body).toHaveLength(1);
  });

  it('T10: serves reads on the replicas and blocks writes without the coordinator', async () => {
    await stopNode(cluster.coordinator);

    for (const node of [cluster.replica1, cluster.replica2]) {
      const list = await http(node).get('/properties').expect(200);
      expect(list.body).toHaveLength(1);
    }
    const write = await http(cluster.replica1).post('/properties').send(registration('IMV002'));
    expect(write.status).toBe(503);
    expect(write.body).toEqual({ code: 'NOT_COORDINATOR', message: 'Este nó é uma réplica: escritas só no coordenador' });
  });
});
