import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { ApiError, type ApiErrorBody } from './api-error';

export interface ErrorResponse {
  status: number;
  body: ApiErrorBody;
}

function isJsonParseError(exception: unknown): boolean {
  if (typeof exception !== 'object' || exception === null) return false;
  const candidate = exception as { type?: unknown; status?: unknown; name?: unknown };
  return candidate.type === 'entity.parse.failed' || (candidate.name === 'SyntaxError' && candidate.status === 400);
}

/** Converts any thrown value into the `{ code, message }` contract. */
export function toErrorResponse(exception: unknown): ErrorResponse {
  if (exception instanceof ApiError) {
    return { status: exception.status, body: exception.toBody() };
  }
  if (isJsonParseError(exception)) {
    return { status: 400, body: { code: 'INVALID_DATA', message: 'O corpo da requisição não é um JSON válido' } };
  }
  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    if (status === 404) return { status, body: { code: 'NOT_FOUND', message: 'Rota não encontrada' } };
    if (status === 400) return { status, body: { code: 'INVALID_DATA', message: 'Requisição inválida' } };
  }
  return { status: 500, body: { code: 'INTERNAL_ERROR', message: 'Erro interno no nó' } };
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('ApiExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, body } = toErrorResponse(exception);
    if (status >= 500 && body.code === 'INTERNAL_ERROR') {
      this.logger.error(exception instanceof Error ? exception.stack ?? exception.message : String(exception));
    }
    response.status(status).json(body);
  }
}
