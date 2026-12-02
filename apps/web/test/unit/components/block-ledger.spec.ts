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

function indexes(wrapper: VueWrapper) {
  return wrapper.findAll('[data-testid="block-card"] h2').map((title) => title.text());
}

describe('BlockLedger', () => {
  it('shows the newest block first, down to the genesis', async () => {
    const wrapper = await mountSuspended(BlockLedger, { props: { blocks: chain, integrity: { valid: true } } });
    expect(indexes(wrapper)).toEqual(['Bloco nº 2', 'Bloco nº 1', 'Bloco nº 0']);
  });

  it('shows numbered seals with readable data and links read top to bottom', async () => {
    const wrapper = await mountSuspended(BlockLedger, { props: { blocks: chain, integrity: { valid: true } } });
    expect(wrapper.text()).toContain('Maria Silva');
    expect(wrapper.text()).toContain('João Souza');
    expect(wrapper.text()).toContain('Selo íntegro');
    expect(states(wrapper, '[data-testid="block-card"]')).toEqual(['valid', 'valid', 'valid']);
    expect(states(wrapper, '[data-testid="chain-link"]')).toEqual(['valid', 'valid']);
    const links = wrapper.findAll('[data-testid="chain-link"]').map((link) => link.text().replace(/\s+/g, ' '));
    expect(links[0]).toContain('Elo confere');
    expect(links[0]).toContain('previousHash do bloco nº 2 …bbb222 = hash do bloco nº 1 …bbb222');
    expect(links[1]).toContain('previousHash do bloco nº 1 …aaa111 = hash do bloco nº 0 …aaa111');
  });

  it('keeps the T08 states in newest-first order and flags the link into the violated seal', async () => {
    const integrity = { valid: false as const, invalidIndex: 1, reason: 'INVALID_HASH', message: 'Bloco 1' };
    const tamperedChain = [genesis, { ...registration, data: { ...registration.data, owner: 'Adulterado' } as Block['data'] }, transfer];
    const wrapper = await mountSuspended(BlockLedger, { props: { blocks: tamperedChain, integrity } });
    // Displayed order: 2 (after the violation), 1 (violated), 0 (before it).
    expect(states(wrapper, '[data-testid="block-card"]')).toEqual(['untrusted', 'tampered', 'valid']);
    // 2 -> 1 points to the violated seal; 1 -> 0 still points to an intact block.
    expect(states(wrapper, '[data-testid="chain-link"]')).toEqual(['tampered', 'valid']);
    expect(wrapper.find('[data-testid="chain-link"]').text()).toContain('Elo rompido: o bloco nº 1 foi violado');
    expect(wrapper.text()).toContain('Selo violado');
    expect(wrapper.text()).toContain('Não confiável');
    expect(wrapper.text()).toContain('Adulterado');
  });

  it('marks links between blocks after the violation as untrusted', async () => {
    const block3: Block = { ...transfer, index: 3, previousHash: transfer.hash, hash: 'd'.repeat(58) + 'ddd444' };
    const integrity = { valid: false as const, invalidIndex: 1, reason: 'INVALID_HASH', message: 'Bloco 1' };
    const wrapper = await mountSuspended(BlockLedger, { props: { blocks: [...chain, block3], integrity } });
    expect(states(wrapper, '[data-testid="block-card"]')).toEqual(['untrusted', 'untrusted', 'tampered', 'valid']);
    expect(states(wrapper, '[data-testid="chain-link"]')).toEqual(['untrusted', 'tampered', 'valid']);
  });

  it('shows a broken link when the stored hashes do not match', async () => {
    const wrapper = await mountSuspended(BlockLedger, { props: { blocks: [genesis, { ...registration, previousHash: 'f'.repeat(64) }] } });
    expect(states(wrapper, '[data-testid="chain-link"]')).toEqual(['tampered']);
    expect(wrapper.find('[data-testid="chain-link"]').text()).toContain('≠');
    expect(wrapper.text()).toContain('Elo rompido');
  });

  it('renders a genesis-only chain without links', async () => {
    const wrapper = await mountSuspended(BlockLedger, { props: { blocks: [genesis] } });
    expect(wrapper.text()).toContain('Bloco nº 0');
    expect(wrapper.text()).toContain('Gênese');
    expect(wrapper.findAll('[data-testid="chain-link"]')).toHaveLength(0);
  });
});
