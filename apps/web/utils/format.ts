/** Dates are shown in the presentation time zone, identical on server and client (no hydration mismatch). */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

export function shortHash(hash: string | null | undefined, size = 12): string {
  if (!hash) return '—';
  return hash.length > size ? `${hash.slice(0, size)}…` : hash;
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
