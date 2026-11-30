import { NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { ApiError, HTTP_STATUS_BY_CODE } from '../../src/common/api-error';
import { toErrorResponse } from '../../src/common/api-exception.filter';

describe('error mapping', () => {
  it('maps every error code to the agreed HTTP status', () => {
    expect(HTTP_STATUS_BY_CODE).toMatchObject({
      INVALID_DATA: 400,
      PROPERTY_NOT_FOUND: 404,
      DUPLICATE_PROPERTY: 409,
      SAME_OWNER: 422,
      BLOCK_REJECTED: 422,
      NO_REPLICA_ACK: 503,
      NOT_COORDINATOR: 503,
      NOT_REPLICA: 503,
      CHAIN_INVALID: 503,
      INTERNAL_ERROR: 500,
    });
  });

  it('turns core operation errors into { code, message }', () => {
    const error = ApiError.fromOperation({ code: 'DUPLICATE_PROPERTY', message: 'O imóvel IMV001 já está cadastrado' });
    expect(toErrorResponse(error)).toEqual({
      status: 409,
      body: { code: 'DUPLICATE_PROPERTY', message: 'O imóvel IMV001 já está cadastrado' },
    });
  });

  it('maps malformed JSON, unknown routes and unexpected errors', () => {
    const parseError = Object.assign(new SyntaxError('Unexpected token'), { status: 400, type: 'entity.parse.failed' });
    expect(toErrorResponse(parseError)).toMatchObject({ status: 400, body: { code: 'INVALID_DATA' } });
    expect(toErrorResponse(new NotFoundException())).toMatchObject({ status: 404, body: { code: 'NOT_FOUND' } });
    expect(toErrorResponse(new Error('disk on fire'))).toEqual({
      status: 500,
      body: { code: 'INTERNAL_ERROR', message: 'Erro interno no nó' },
    });
  });
});
