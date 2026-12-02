import { describe, expect, it } from 'vitest';
import {
  blockVisualState,
  instanceTone,
  integrityReasonLabel,
  nodeRole,
  nodeVisualState,
  stateColor,
  stateIcon,
} from '../../utils/node-state';

const tampered = { valid: false as const, invalidIndex: 2, reason: 'INVALID_HASH', message: 'Bloco 2: hash' };

describe('node-state', () => {
  it('derives the node state from availability and integrity', () => {
    expect(nodeVisualState({ online: true, integrity: { valid: true } })).toBe('valid');
    expect(nodeVisualState({ online: true })).toBe('valid');
    expect(nodeVisualState({ online: true, integrity: tampered })).toBe('tampered');
    expect(nodeVisualState({ online: false, integrity: tampered })).toBe('offline');
  });

  it('marks the tampered block and distrusts every block after it (T08)', () => {
    expect(blockVisualState(0, tampered)).toBe('valid');
    expect(blockVisualState(1, tampered)).toBe('valid');
    expect(blockVisualState(2, tampered)).toBe('tampered');
    expect(blockVisualState(3, tampered)).toBe('untrusted');
  });

  it('trusts every block of a valid chain, including a genesis-only one', () => {
    expect(blockVisualState(0, { valid: true })).toBe('valid');
    expect(blockVisualState(0, undefined)).toBe('valid');
    expect(blockVisualState(5, null)).toBe('valid');
  });

  it('trusts nothing when the chain is unreadable (no invalid index)', () => {
    const unreadable = { valid: false as const, invalidIndex: null, reason: 'INVALID_DATA', message: 'ilegível' };
    expect(blockVisualState(0, unreadable)).toBe('untrusted');
    expect(blockVisualState(4, unreadable)).toBe('untrusted');
  });

  it('maps every state to a status color and an icon', () => {
    expect(stateColor('valid')).toBe('success');
    expect(stateColor('tampered')).toBe('error');
    expect(stateColor('offline')).toBe('error');
    expect(stateColor('degraded')).toBe('warning');
    expect(stateColor('untrusted')).toBe('warning');
    for (const state of ['valid', 'tampered', 'offline', 'degraded', 'untrusted'] as const) {
      expect(stateIcon(state)).toMatch(/^i-lucide-/);
    }
  });

  it('translates integrity reasons to pt-BR with a generic fallback', () => {
    expect(integrityReasonLabel('INVALID_HASH')).toBe('O hash guardado não confere com o conteúdo do bloco');
    expect(integrityReasonLabel('INVALID_PREVIOUS_HASH')).toBe('O elo com o bloco anterior está rompido');
    expect(integrityReasonLabel('SOMETHING_NEW')).toBe('Cadeia inválida');
  });

  it('infers the role and gives each web instance a stable identity', () => {
    expect(nodeRole({ nodeId: 'coordinator' })).toBe('coordinator');
    expect(nodeRole({ nodeId: 'replica-2' })).toBe('replica');
    expect(nodeRole({ nodeId: 'x', role: 'coordinator' })).toBe('coordinator');
    expect(instanceTone('WEB-01')).toBe('a');
    expect(instanceTone('WEB-02')).toBe('b');
    expect(instanceTone('WEB-LOCAL')).toBe('other');
    expect(instanceTone(null)).toBe('other');
  });
});
