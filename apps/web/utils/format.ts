/** Dates are shown in the presentation time zone, identical on server and client (no hydration mismatch). */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

/** Keeps the start and the end of a long value (hashes, ids): `a1b2c3d4…e5f6a7`. */
export function middleTruncate(value: string, head = 8, tail = 6): string {
  if (value.length <= head + tail + 1) return value;
  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}

export function shortHash(hash: string | null | undefined, head = 8, tail = 6): string {
  if (!hash) return '—';
  return middleTruncate(hash, head, tail);
}

export function operationLabel(operation: string): string {
  if (operation === 'REGISTRATION') return 'Cadastro';
  if (operation === 'TRANSFER') return 'Transferência';
  if (operation === 'GENESIS') return 'Gênese';
  return operation;
}

export function roleLabel(role: string | undefined): string {
  if (role === 'coordinator') return 'Coordenador';
  if (role === 'replica') return 'Réplica';
  return '—';
}
