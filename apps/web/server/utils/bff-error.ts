import type { H3Event } from 'h3';
import type { BffError, BffSuccess, ResponseMeta } from '#shared/types/api';
import type { NodeResponse } from './node-client';

/** Error codes created by the BFF itself (node codes are passed through as they come). */
export type BffErrorCode = 'COORDINATOR_UNAVAILABLE' | 'NO_NODE_AVAILABLE' | 'UNKNOWN_NODE' | 'INVALID_DATA' | 'INVALID_NODE_RESPONSE';

export const BFF_ERROR_STATUS: Record<BffErrorCode, number> = {
  COORDINATOR_UNAVAILABLE: 503,
  NO_NODE_AVAILABLE: 503,
  UNKNOWN_NODE: 400,
  INVALID_DATA: 400,
  INVALID_NODE_RESPONSE: 502,
};

export function bffErrorMessage(code: BffErrorCode, detail?: string): string {
  switch (code) {
    case 'COORDINATOR_UNAVAILABLE':
      return 'Coordenador indisponível: escritas bloqueadas';
    case 'NO_NODE_AVAILABLE':
      return 'Nenhum nó da blockchain está disponível';
    case 'UNKNOWN_NODE':
      return `Nó desconhecido: ${detail ?? ''}`.trim();
    case 'INVALID_DATA':
      return 'O corpo da requisição não é um JSON válido';
    case 'INVALID_NODE_RESPONSE':
      return 'O nó respondeu em um formato inesperado';
  }
}

export function buildMeta(servedBy: string, nodeId: string | null = null, fallback = false): ResponseMeta {
  return { servedBy, nodeId, fallback };
}

export function buildBffError(code: BffErrorCode, meta: ResponseMeta, detail?: string): BffError {
  return { code, message: bffErrorMessage(code, detail), meta };
}

function isNodeErrorBody(value: unknown): value is { code: string; message: string } {
  return typeof value === 'object' && value !== null
    && typeof (value as { code?: unknown }).code === 'string'
    && typeof (value as { message?: unknown }).message === 'string';
}

export type MappedNodeResponse =
  | { status: number; body: BffSuccess<unknown> }
  | { status: number; body: BffError };

/** Pure: maps a node answer to the BFF envelope, keeping the node status and `{ code, message }`. */
export function mapNodeResponse(response: NodeResponse, meta: ResponseMeta): MappedNodeResponse {
  if (response.status < 400) return { status: response.status, body: { data: response.body, meta } };
  if (isNodeErrorBody(response.body)) {
    return { status: response.status, body: { code: response.body.code, message: response.body.message, meta } };
  }
  return { status: 502, body: buildBffError('INVALID_NODE_RESPONSE', meta) };
}

function applyHeaders(event: H3Event, status: number, meta: ResponseMeta): void {
  setResponseStatus(event, status);
  if (meta.nodeId) setHeader(event, 'X-Node-Id', meta.nodeId);
}

export function sendBffData<T>(event: H3Event, data: T, meta: ResponseMeta, status = 200): BffSuccess<T> {
  applyHeaders(event, status, meta);
  return { data, meta };
}

export function sendBffError(event: H3Event, code: BffErrorCode, meta: ResponseMeta, detail?: string): BffError {
  applyHeaders(event, BFF_ERROR_STATUS[code], meta);
  return buildBffError(code, meta, detail);
}

export function sendNodeResponse(event: H3Event, response: NodeResponse, meta: ResponseMeta): BffSuccess<unknown> | BffError {
  const mapped = mapNodeResponse(response, meta);
  applyHeaders(event, mapped.status, meta);
  return mapped.body;
}
