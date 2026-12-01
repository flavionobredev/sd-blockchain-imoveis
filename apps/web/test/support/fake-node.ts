import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Block, NodeRole, Property } from '../../shared/types/api';

/**
 * Behaviour of a fake blockchain node (spec 003 API) used by the integration tests:
 * - online       -> answers normally
 * - offline      -> drops every connection (network error)
 * - slow         -> answers after `delayMs` (longer than the BFF timeouts)
 * - chainInvalid -> tampered chain: property reads 503 CHAIN_INVALID, /status reports it
 * - noReplicaAck -> coordinator writes answer 503 NO_REPLICA_ACK (T06)
 */
export type FakeNodeMode = 'online' | 'offline' | 'slow' | 'chainInvalid' | 'noReplicaAck';

export interface RecordedRequest {
  method: string;
  path: string;
  body: unknown;
}

export interface FakeNode {
  readonly nodeId: string;
  readonly role: NodeRole;
  readonly url: string;
  readonly requests: RecordedRequest[];
  mode: FakeNodeMode;
  delayMs: number;
  register(propertyId: string, address: string, owner: string): void;
  reset(): void;
  close(): Promise<void>;
}

const GENESIS: Block = {
  index: 0,
  timestamp: '2026-01-01T00:00:00.000Z',
  data: { operation: 'GENESIS' },
  previousHash: '0',
  hash: 'genesis-hash',
};

function sendJson(res: ServerResponse, nodeId: string, status: number, body: unknown): void {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'x-node-id': nodeId });
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const text = Buffer.concat(chunks).toString('utf8');
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function startFakeNode(options: { nodeId: string; role: NodeRole }): Promise<FakeNode> {
  const { nodeId, role } = options;
  let blocks: Block[] = [GENESIS];
  let properties = new Map<string, Property>();
  const timers = new Set<NodeJS.Timeout>();

  function appendBlock(data: Block['data']): Block {
    const previous = blocks[blocks.length - 1]!;
    const index = blocks.length;
    const block: Block = { index, timestamp: new Date(Date.UTC(2026, 10, 30, 12, 0, index)).toISOString(), data, previousHash: previous.hash, hash: `hash-${index}` };
    blocks = [...blocks, block];
    return block;
  }

  function register(propertyId: string, address: string, owner: string): Block {
    const block = appendBlock({ operation: 'REGISTRATION', propertyId, address, owner });
    properties.set(propertyId, {
      propertyId,
      address,
      currentOwner: owner,
      registeredAt: block.timestamp,
      history: [{ owner, since: block.timestamp, blockIndex: block.index, operation: 'REGISTRATION' }],
    });
    return block;
  }

  function handleWrite(res: ServerResponse, path: string, body: unknown): void {
    if (role !== 'coordinator') return sendJson(res, nodeId, 503, { code: 'NOT_COORDINATOR', message: 'Este nó é uma réplica: escritas só no coordenador' });
    if (node.mode === 'noReplicaAck') {
      return sendJson(res, nodeId, 503, { code: 'NO_REPLICA_ACK', message: 'Nenhuma réplica confirmou o bloco em 2 s; a escrita não foi confirmada' });
    }
    const input = (body ?? {}) as Record<string, unknown>;
    if (path === '/properties') {
      const { propertyId, address, owner } = input;
      if (typeof propertyId !== 'string' || typeof address !== 'string' || typeof owner !== 'string' || !propertyId || !address || !owner) {
        return sendJson(res, nodeId, 400, { code: 'INVALID_DATA', message: 'Campos obrigatórios: propertyId, address, owner' });
      }
      if (properties.has(propertyId)) return sendJson(res, nodeId, 409, { code: 'DUPLICATE_PROPERTY', message: `O imóvel ${propertyId} já está cadastrado` });
      const block = register(propertyId, address, owner);
      return sendJson(res, nodeId, 201, { block, property: properties.get(propertyId) });
    }
    const match = /^\/properties\/([^/]+)\/transfers$/.exec(path);
    if (match) {
      const propertyId = decodeURIComponent(match[1]!);
      const property = properties.get(propertyId);
      if (!property) return sendJson(res, nodeId, 404, { code: 'PROPERTY_NOT_FOUND', message: `O imóvel ${propertyId} não está cadastrado` });
      const newOwner = input.newOwner;
      if (typeof newOwner !== 'string' || !newOwner) return sendJson(res, nodeId, 400, { code: 'INVALID_DATA', message: 'Campo obrigatório: newOwner' });
      if (newOwner === property.currentOwner) {
        return sendJson(res, nodeId, 422, { code: 'SAME_OWNER', message: `${newOwner} já é o proprietário atual do imóvel ${propertyId}` });
      }
      const block = appendBlock({ operation: 'TRANSFER', propertyId, address: property.address, previousOwner: property.currentOwner, newOwner });
      const updated: Property = {
        ...property,
        currentOwner: newOwner,
        history: [...property.history, { owner: newOwner, since: block.timestamp, blockIndex: block.index, operation: 'TRANSFER' }],
      };
      properties.set(propertyId, updated);
      return sendJson(res, nodeId, 201, { block, property: updated });
    }
    return sendJson(res, nodeId, 404, { code: 'NOT_FOUND', message: 'Rota não encontrada' });
  }

  function handleRead(res: ServerResponse, path: string): void {
    const invalid = node.mode === 'chainInvalid';
    if (path === '/status') {
      return sendJson(res, nodeId, 200, {
        nodeId,
        role,
        length: blocks.length,
        lastHash: blocks[blocks.length - 1]!.hash,
        integrity: invalid
          ? { valid: false, invalidIndex: 1, reason: 'INVALID_HASH', message: 'O hash do bloco 1 não confere com o conteúdo' }
          : { valid: true },
      });
    }
    if (path === '/blocks') return sendJson(res, nodeId, 200, blocks);
    if (path === '/health') return sendJson(res, nodeId, 200, { status: 'ok', nodeId, role });
    if (path.startsWith('/properties') && invalid) {
      return sendJson(res, nodeId, 503, { code: 'CHAIN_INVALID', message: 'A cadeia deste nó está inválida; leia de outro nó' });
    }
    if (path === '/properties') return sendJson(res, nodeId, 200, [...properties.values()].map(({ history: _history, ...summary }) => summary));
    const match = /^\/properties\/([^/]+)$/.exec(path);
    if (match) {
      const propertyId = decodeURIComponent(match[1]!);
      const property = properties.get(propertyId);
      if (!property) return sendJson(res, nodeId, 404, { code: 'PROPERTY_NOT_FOUND', message: `O imóvel ${propertyId} não está cadastrado` });
      return sendJson(res, nodeId, 200, property);
    }
    return sendJson(res, nodeId, 404, { code: 'NOT_FOUND', message: 'Rota não encontrada' });
  }

  const server: Server = createServer(async (req, res) => {
    const path = (req.url ?? '/').split('?')[0]!;
    const method = req.method ?? 'GET';
    const body = method === 'POST' ? await readJson(req) : null;
    node.requests.push({ method, path, body });
    if (node.mode === 'offline') {
      req.socket.destroy();
      return;
    }
    const respond = () => (method === 'POST' ? handleWrite(res, path, body) : handleRead(res, path));
    if (node.mode === 'slow') {
      const timer = setTimeout(() => {
        timers.delete(timer);
        if (!res.destroyed) respond();
      }, node.delayMs);
      timers.add(timer);
      return;
    }
    respond();
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;

  const node: FakeNode = {
    nodeId,
    role,
    url: `http://127.0.0.1:${port}`,
    requests: [],
    mode: 'online',
    delayMs: 3000,
    register: (propertyId, address, owner) => void register(propertyId, address, owner),
    reset() {
      blocks = [GENESIS];
      properties = new Map();
      node.requests.length = 0;
      node.mode = 'online';
      node.delayMs = 3000;
    },
    async close() {
      for (const timer of timers) clearTimeout(timer);
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
  return node;
}

export interface FakeCluster {
  coordinator: FakeNode;
  replica1: FakeNode;
  replica2: FakeNode;
  all: FakeNode[];
  /** Same data on every node, as after replication. */
  registerEverywhere(propertyId: string, address: string, owner: string): void;
  reset(): void;
  close(): Promise<void>;
}

export async function startFakeCluster(): Promise<FakeCluster> {
  const coordinator = await startFakeNode({ nodeId: 'coordinator', role: 'coordinator' });
  const replica1 = await startFakeNode({ nodeId: 'replica-1', role: 'replica' });
  const replica2 = await startFakeNode({ nodeId: 'replica-2', role: 'replica' });
  const all = [coordinator, replica1, replica2];
  return {
    coordinator,
    replica1,
    replica2,
    all,
    registerEverywhere: (propertyId, address, owner) => all.forEach((node) => node.register(propertyId, address, owner)),
    reset: () => all.forEach((node) => node.reset()),
    close: async () => {
      await Promise.all(all.map((node) => node.close()));
    },
  };
}
