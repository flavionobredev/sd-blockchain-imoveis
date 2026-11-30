import type { OperationError, OperationErrorCode } from '@sd/chain-core';

export type ApiErrorCode =
  | OperationErrorCode
  | 'BLOCK_REJECTED'
  | 'NO_REPLICA_ACK'
  | 'NOT_COORDINATOR'
  | 'NOT_REPLICA'
  | 'CHAIN_INVALID'
  | 'NOT_FOUND'
  | 'INTERNAL_ERROR';

export const HTTP_STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  INVALID_DATA: 400,
  PROPERTY_NOT_FOUND: 404,
  NOT_FOUND: 404,
  DUPLICATE_PROPERTY: 409,
  SAME_OWNER: 422,
  BLOCK_REJECTED: 422,
  NO_REPLICA_ACK: 503,
  NOT_COORDINATOR: 503,
  NOT_REPLICA: 503,
  CHAIN_INVALID: 503,
  INTERNAL_ERROR: 500,
};

/** Default human-readable messages (pt-BR). */
export const DEFAULT_MESSAGES: Record<ApiErrorCode, string> = {
  INVALID_DATA: 'Dados inválidos',
  PROPERTY_NOT_FOUND: 'Imóvel não encontrado',
  NOT_FOUND: 'Rota não encontrada',
  DUPLICATE_PROPERTY: 'Imóvel já cadastrado',
  SAME_OWNER: 'O novo proprietário já é o dono atual',
  BLOCK_REJECTED: 'Bloco recusado pela réplica',
  NO_REPLICA_ACK: 'Nenhuma réplica confirmou o bloco em 2 s; a escrita não foi confirmada',
  NOT_COORDINATOR: 'Este nó é uma réplica: escritas só no coordenador',
  NOT_REPLICA: 'Este nó é o coordenador e não recebe blocos replicados',
  CHAIN_INVALID: 'A cadeia local deste nó está inválida',
  INTERNAL_ERROR: 'Erro interno no nó',
};

export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string;
  reason?: string;
}

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly reason?: string;

  constructor(code: ApiErrorCode, message: string = DEFAULT_MESSAGES[code], reason?: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.reason = reason;
  }

  get status(): number {
    return HTTP_STATUS_BY_CODE[this.code];
  }

  static fromOperation(error: OperationError): ApiError {
    return new ApiError(error.code, error.message);
  }

  toBody(): ApiErrorBody {
    const body: ApiErrorBody = { code: this.code, message: this.message };
    if (this.reason) body.reason = this.reason;
    return body;
  }
}
