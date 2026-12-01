import { describe, expect, it } from 'vitest';
import { BFF_ERROR_STATUS, bffErrorMessage, buildBffError, buildMeta, mapNodeResponse } from '../../server/utils/bff-error';

const meta = buildMeta('WEB-01', 'coordinator', false);

describe('mapNodeResponse', () => {
  it('wraps successful node answers in { data, meta } keeping the status', () => {
    expect(mapNodeResponse({ ok: true, status: 201, body: { block: { index: 1 } }, nodeId: 'coordinator' }, meta)).toEqual({
      status: 201,
      body: { data: { block: { index: 1 } }, meta },
    });
  });

  it('passes node errors through with their code and pt-BR message', () => {
    const body = { code: 'DUPLICATE_PROPERTY', message: 'O imóvel IMV001 já está cadastrado' };
    expect(mapNodeResponse({ ok: true, status: 409, body, nodeId: 'coordinator' }, meta)).toEqual({ status: 409, body: { ...body, meta } });
  });

  it('maps malformed node errors to INVALID_NODE_RESPONSE', () => {
    expect(mapNodeResponse({ ok: true, status: 500, body: 'oops', nodeId: 'coordinator' }, meta)).toMatchObject({
      status: 502,
      body: { code: 'INVALID_NODE_RESPONSE' },
    });
  });
});

describe('BFF error codes', () => {
  it('uses the spec statuses and pt-BR messages', () => {
    expect(BFF_ERROR_STATUS).toMatchObject({ COORDINATOR_UNAVAILABLE: 503, NO_NODE_AVAILABLE: 503, UNKNOWN_NODE: 400, INVALID_DATA: 400 });
    expect(buildBffError('COORDINATOR_UNAVAILABLE', buildMeta('WEB-02'))).toEqual({
      code: 'COORDINATOR_UNAVAILABLE',
      message: 'Coordenador indisponível: escritas bloqueadas',
      meta: { servedBy: 'WEB-02', nodeId: null, fallback: false },
    });
    expect(bffErrorMessage('NO_NODE_AVAILABLE')).toBe('Nenhum nó da blockchain está disponível');
    expect(bffErrorMessage('UNKNOWN_NODE', 'replica-9')).toBe('Nó desconhecido: replica-9');
  });
});
