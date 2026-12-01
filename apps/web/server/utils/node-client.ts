import type { NodeTarget } from './node-registry';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface CallNodeOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  timeoutMs: number;
  fetchImpl?: FetchLike;
}

/** The node answered (any HTTP status). */
export interface NodeResponse {
  ok: true;
  status: number;
  body: unknown;
  /** From the node's X-Node-Id header, or the registry id when missing. */
  nodeId: string;
}

/** The node did not answer at all. */
export interface NodeFailure {
  ok: false;
  kind: 'network' | 'timeout';
  nodeId: string;
  message: string;
}

export type NodeCallResult = NodeResponse | NodeFailure;

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (text === '') return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function isTimeout(error: unknown): boolean {
  return error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
}

/** Single HTTP call to a node with a hard timeout. Never throws. */
export async function callNode(target: NodeTarget, path: string, options: CallNodeOptions): Promise<NodeCallResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const method = options.method ?? 'GET';
  const init: RequestInit = { method, signal: AbortSignal.timeout(options.timeoutMs), headers: { accept: 'application/json' } };
  if (options.body !== undefined) {
    init.headers = { accept: 'application/json', 'content-type': 'application/json' };
    init.body = JSON.stringify(options.body);
  }
  try {
    const response = await fetchImpl(`${target.url}${path}`, init);
    const body = await readBody(response);
    return { ok: true, status: response.status, body, nodeId: response.headers.get('x-node-id') ?? target.nodeId };
  } catch (error) {
    if (isTimeout(error)) {
      return { ok: false, kind: 'timeout', nodeId: target.nodeId, message: `Sem resposta em ${formatSeconds(options.timeoutMs)}` };
    }
    return { ok: false, kind: 'network', nodeId: target.nodeId, message: 'Nó inacessível' };
  }
}

export function formatSeconds(ms: number): string {
  const seconds = ms / 1000;
  return `${Number.isInteger(seconds) ? seconds : seconds.toFixed(1).replace('.', ',')} s`;
}
