import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Chain } from '@sd/chain-core';
import { createNodeApp } from '../../src/bootstrap';
import type { NodeConfig } from '../../src/config/node-config';
import { createTempDir, removeTempDir } from './temp-dir';

export interface ClusterNode {
  name: 'coordinator' | 'replica-1' | 'replica-2';
  config: NodeConfig;
  url: string;
  app: INestApplication | null;
}

export interface Cluster {
  coordinator: ClusterNode;
  replica1: ClusterNode;
  replica2: ClusterNode;
  nodes: ClusterNode[];
}

function canBind(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = createServer();
    server.unref();
    server.once('error', () => resolve(false));
    server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)));
  });
}

/**
 * Picks a free port below the Linux ephemeral range (32768+), so that outgoing client sockets
 * cannot grab it between a node stop and its restart on the same port.
 */
async function freePort(taken: Set<number>): Promise<number> {
  for (let attempt = 0; attempt < 50; attempt++) {
    const port = 20000 + Math.floor(Math.random() * 10000);
    if (!taken.has(port) && (await canBind(port))) {
      taken.add(port);
      return port;
    }
  }
  throw new Error('no free port found');
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function startNode(node: ClusterNode): Promise<void> {
  if (node.app) return;
  for (let attempt = 1; ; attempt++) {
    const app = await createNodeApp(node.config, { logger: false });
    try {
      await app.listen(node.config.port, '127.0.0.1');
      node.app = app;
      return;
    } catch (error) {
      await app.close().catch(() => undefined);
      const inUse = (error as NodeJS.ErrnoException).code === 'EADDRINUSE';
      if (!inUse || attempt >= 10) throw error;
      await delay(100);
    }
  }
}

export async function stopNode(node: ClusterNode): Promise<void> {
  if (!node.app) return;
  await node.app.close();
  node.app = null;
}

export async function restartNode(node: ClusterNode): Promise<void> {
  await stopNode(node);
  await startNode(node);
}

/** Three real Nest apps listening on local ports, each with its own temp data dir. */
export async function startCluster(ackTimeoutMs = 300): Promise<Cluster> {
  const taken = new Set<number>();
  const [coordinatorPort, replica1Port, replica2Port] = [await freePort(taken), await freePort(taken), await freePort(taken)];
  const urlOf = (port: number) => `http://127.0.0.1:${port}`;
  const replicaUrls = [urlOf(replica1Port), urlOf(replica2Port)];

  const node = async (name: ClusterNode['name'], port: number): Promise<ClusterNode> => {
    const isCoordinator = name === 'coordinator';
    return {
      name,
      url: urlOf(port),
      app: null,
      config: {
        role: isCoordinator ? 'coordinator' : 'replica',
        nodeId: name,
        port,
        dataDir: await createTempDir(`sd-${name}-`),
        coordinatorUrl: isCoordinator ? undefined : urlOf(coordinatorPort),
        replicaUrls: isCoordinator ? replicaUrls : [],
        ackTimeoutMs,
      },
    };
  };

  const coordinator = await node('coordinator', coordinatorPort);
  const replica1 = await node('replica-1', replica1Port);
  const replica2 = await node('replica-2', replica2Port);
  const cluster = { coordinator, replica1, replica2, nodes: [coordinator, replica1, replica2] };
  for (const member of cluster.nodes) await startNode(member);
  return cluster;
}

export async function stopCluster(cluster: Cluster): Promise<void> {
  for (const member of cluster.nodes) await stopNode(member);
  await Promise.all(cluster.nodes.map((member) => removeTempDir(member.config.dataDir)));
}

export function chainFile(node: ClusterNode): string {
  return join(node.config.dataDir, 'chain.json');
}

/** Edits a block in chain.json by hand, without recomputing any hash (T08). */
export async function tamperBlock(node: ClusterNode, index: number, mutate: (block: Chain[number]) => void): Promise<void> {
  const chain = JSON.parse(await readFile(chainFile(node), 'utf8')) as Chain;
  mutate(chain[index]);
  await writeFile(chainFile(node), `${JSON.stringify(chain, null, 2)}\n`, 'utf8');
}

export const http = (node: ClusterNode) => request(node.url);

export async function chainLength(node: ClusterNode): Promise<number> {
  const response = await http(node).get('/status');
  return response.body.length as number;
}

export const registration = (propertyId: string, owner = 'Maria Silva', address = 'Rua A, 100') => ({
  propertyId,
  address,
  owner,
});
