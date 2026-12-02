import type { NodeIntegrity, NodeRole, NodeView } from '#shared/types/api';

/**
 * One visual vocabulary for the whole UI (spec 005, FR-005).
 * Every state is shown with a color, an icon and a word, never color alone.
 */
export type VisualState = 'valid' | 'tampered' | 'untrusted' | 'offline' | 'degraded';
export type StateColor = 'success' | 'error' | 'warning';

const STATE_COLOR: Record<VisualState, StateColor> = {
  valid: 'success',
  tampered: 'error',
  offline: 'error',
  untrusted: 'warning',
  degraded: 'warning',
};

const STATE_ICON: Record<VisualState, string> = {
  valid: 'i-lucide-shield-check',
  tampered: 'i-lucide-shield-alert',
  offline: 'i-lucide-server-off',
  untrusted: 'i-lucide-shield-question',
  degraded: 'i-lucide-triangle-alert',
};

export function stateColor(state: VisualState): StateColor {
  return STATE_COLOR[state];
}

export function stateIcon(state: VisualState): string {
  return STATE_ICON[state];
}

export function nodeVisualState(node: Pick<NodeView, 'online' | 'integrity'>): 'valid' | 'tampered' | 'offline' {
  if (!node.online) return 'offline';
  return node.integrity?.valid === false ? 'tampered' : 'valid';
}

/**
 * State of one block in a node's copy, taken from the node's own validation (`/status`).
 * The block where validation failed is tampered; every block after it can no longer be trusted.
 * Without an index (unreadable chain) nothing can be trusted.
 */
export function blockVisualState(index: number, integrity: NodeIntegrity | undefined | null): 'valid' | 'tampered' | 'untrusted' {
  if (!integrity || integrity.valid) return 'valid';
  if (integrity.invalidIndex === null) return 'untrusted';
  if (index === integrity.invalidIndex) return 'tampered';
  return index > integrity.invalidIndex ? 'untrusted' : 'valid';
}

const REASON_LABEL: Record<string, string> = {
  INVALID_HASH: 'O hash guardado não confere com o conteúdo do bloco',
  INVALID_PREVIOUS_HASH: 'O elo com o bloco anterior está rompido',
  INDEX_OUT_OF_SEQUENCE: 'A numeração dos blocos está fora de sequência',
  INVALID_GENESIS: 'O bloco gênese não é o esperado',
  INVALID_DATA: 'Os dados do bloco estão em formato inválido',
};

export function integrityReasonLabel(reason: string): string {
  return REASON_LABEL[reason] ?? 'Cadeia inválida';
}

export function roleDescription(role: NodeRole | undefined): string {
  if (role === 'coordinator') return 'Aceita escritas e replica os blocos';
  if (role === 'replica') return 'Recebe os blocos e atende leituras';
  return '—';
}

export function nodeRole(node: Pick<NodeView, 'role' | 'nodeId'>): NodeRole {
  return node.role ?? (node.nodeId === 'coordinator' ? 'coordinator' : 'replica');
}

/** Stable identity color for a web instance: WEB-01 -> a, WEB-02 -> b. */
export function instanceTone(name: string | null | undefined): 'a' | 'b' | 'other' {
  if (!name) return 'other';
  if (/-0*1$/.test(name)) return 'a';
  if (/-0*2$/.test(name)) return 'b';
  return 'other';
}
