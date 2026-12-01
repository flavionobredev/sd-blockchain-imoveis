import type { Block, Property } from '@sd/chain-core';

export type { Block, Property, HistoryEntry } from '@sd/chain-core';

/** Property as listed by `GET /properties` (no history). */
export type PropertySummary = Omit<Property, 'history'>;

export type NodeRole = 'coordinator' | 'replica';

/** Attached to every BFF response so the UI can show who answered (RF07). */
export interface ResponseMeta {
  /** Web instance that handled the request (X-Served-By). */
  servedBy: string;
  /** Blockchain node that provided the data (X-Node-Id), when any. */
  nodeId: string | null;
  /** True when the first node in order did not answer and another one did. */
  fallback: boolean;
}

export interface BffSuccess<T> {
  data: T;
  meta: ResponseMeta;
}

export interface BffError {
  code: string;
  /** Human-readable message (pt-BR). */
  message: string;
  meta: ResponseMeta;
}

export type NodeIntegrity =
  | { valid: true }
  | { valid: false; invalidIndex: number | null; reason: string; message: string };

export interface NodeView {
  nodeId: string;
  url: string;
  online: boolean;
  role?: NodeRole;
  length?: number;
  lastHash?: string | null;
  integrity?: NodeIntegrity;
  /** pt-BR reason why the node is unavailable. */
  error?: string;
  latencyMs?: number;
}

export interface ClusterSummary {
  onlineCount: number;
  invalidCount: number;
  readsAvailable: boolean;
  writesAvailable: boolean;
}

export interface ClusterStatus {
  checkedAt: string;
  nodes: NodeView[];
  summary: ClusterSummary;
}

export interface WriteResult {
  block: Block;
  property: Property;
}
