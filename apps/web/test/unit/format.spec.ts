import { describe, expect, it } from 'vitest';
import { formatDateTime, middleTruncate, operationLabel, roleLabel, shortHash } from '../../utils/format';

describe('format', () => {
  it('keeps the start and the end of long values', () => {
    expect(middleTruncate('a1b2c3d4e5f6a7b8c9d0')).toBe('a1b2c3d4…b8c9d0');
    expect(middleTruncate('0123456789abcdef', 4, 4)).toBe('0123…cdef');
  });

  it('does not truncate values that already fit', () => {
    expect(middleTruncate('IMV001')).toBe('IMV001');
    expect(middleTruncate('123456789012345')).toBe('123456789012345');
  });

  it('shortens hashes and shows a dash when there is none', () => {
    expect(shortHash('f'.repeat(64))).toBe(`${'f'.repeat(8)}…${'f'.repeat(6)}`);
    expect(shortHash(null)).toBe('—');
    expect(shortHash(undefined)).toBe('—');
  });

  it('formats dates in the presentation time zone and keeps invalid input', () => {
    expect(formatDateTime('2026-01-01T12:00:00.000Z')).toContain('09:00:00');
    expect(formatDateTime('not-a-date')).toBe('not-a-date');
  });

  it('labels operations and roles in pt-BR', () => {
    expect(operationLabel('REGISTRATION')).toBe('Cadastro');
    expect(operationLabel('TRANSFER')).toBe('Transferência');
    expect(operationLabel('GENESIS')).toBe('Gênese');
    expect(roleLabel('coordinator')).toBe('Coordenador');
    expect(roleLabel('replica')).toBe('Réplica');
    expect(roleLabel(undefined)).toBe('—');
  });
});
