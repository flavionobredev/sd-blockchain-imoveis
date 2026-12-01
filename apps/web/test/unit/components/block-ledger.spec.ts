import { mountSuspended } from '@nuxt/test-utils/runtime';
import type { VueWrapper } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import BlockLedger from '../../../components/BlockLedger.vue';
import type { Block } from '../../../shared/types/api';

const genesis: Block = { index: 0, timestamp: '2026-01-01T00:00:00.000Z', data: { operation: 'GENESIS' }, previousHash: '0'.repeat(64), hash: 'a'.repeat(58) + 'aaa111' };
const registration: Block = {
  index: 1,
  timestamp: '2026-11-30T12:00:00.000Z',
  data: { operation: 'REGISTRATION', propertyId: 'IMV001', address: 'Rua A, 100', owner: 'Maria Silva' },
  previousHash: genesis.hash,
  hash: 'b'.repeat(58) + 'bbb222',
};
const transfer: Block = {
  index: 2,
  timestamp: '2026-11-30T12:05:00.000Z',
  data: { operation: 'TRANSFER', propertyId: 'IMV001', address: 'Rua A, 100', previousOwner: 'Maria Silva', newOwner: 'João Souza' },
  previousHash: registration.hash,
  hash: 'c'.repeat(58) + 'ccc333',
};
const chain = [genesis, registration, transfer];

function states(wrapper: VueWrapper, selector: string) {
  return wrapper.findAll(selector).map((item) => item.attributes('data-state'));
}

describe('BlockLedger', () => {
  it('shows numbered seals with readable data and links that hold', async () => {
    const wrapper = await mountSuspended(BlockLedger, { props: { blocks: chain, integrity: { valid: true } } });
    expect(wrapper.text()).toContain('Bloco nº 1');
    expect(wrapper.text()).toContain('Maria Silva');
    expect(wrapper.text()).toContain('João Souza');
    expect(wrapper.text()).toContain('Selo íntegro');
    expect(states(wrapper, '[data-testid="block-card"]')).toEqual(['valid', 'valid', 'valid']);
    expect(states(wrapper, '[data-testid="chain-link"]')).toEqual(['valid', 'valid']);
    expect(wrapper.text()).toContain('Elo confere');
    expect(wrapper.text()).toContain('…aaa111');
  });

  it('marks the tampered seal and distrusts the ones after it (T08)', async () => {
    const integrity = { valid: false as const, invalidIndex: 1, reason: 'INVALID_HASH', message: 'Bloco 1' };
    const tamperedChain = [genesis, { ...registration, data: { ...registration.data, owner: 'Adulterado' } as Block['data'] }, transfer];
    const wrapper = await mountSuspended(BlockLedger, { props: { blocks: tamperedChain, integrity } });
    expect(states(wrapper, '[data-testid="block-card"]')).toEqual(['valid', 'tampered', 'untrusted']);
    expect(states(wrapper, '[data-testid="chain-link"]')).toEqual(['valid', 'untrusted']);
    expect(wrapper.text()).toContain('Selo violado');
    expect(wrapper.text()).toContain('Não confiável');
    expect(wrapper.text()).toContain('Adulterado');
  });

  it('shows a broken link when the stored hashes do not match', async () => {
    const wrapper = await mountSuspended(BlockLedger, { props: { blocks: [genesis, { ...registration, previousHash: 'f'.repeat(64) }] } });
    expect(states(wrapper, '[data-testid="chain-link"]')).toEqual(['tampered']);
    expect(wrapper.text()).toContain('Elo rompido');
  });

  it('renders a genesis-only chain without links', async () => {
    const wrapper = await mountSuspended(BlockLedger, { props: { blocks: [genesis] } });
    expect(wrapper.text()).toContain('Bloco nº 0');
    expect(wrapper.text()).toContain('Gênese');
    expect(wrapper.findAll('[data-testid="chain-link"]')).toHaveLength(0);
  });
});
