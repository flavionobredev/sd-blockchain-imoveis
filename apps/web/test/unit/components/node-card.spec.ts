import { mountSuspended } from '@nuxt/test-utils/runtime';
import { describe, expect, it } from 'vitest';
import NodeCard from '../../../components/NodeCard.vue';
import type { NodeView } from '../../../shared/types/api';

const base: NodeView = {
  nodeId: 'replica-1',
  url: 'http://node-replica-1:3000',
  online: true,
  role: 'replica',
  length: 3,
  lastHash: 'a1b2c3d4e5f6a7b8c9d0',
  integrity: { valid: true },
};

describe('NodeCard', () => {
  it('shows a healthy node', async () => {
    const wrapper = await mountSuspended(NodeCard, { props: { node: base } });
    expect(wrapper.text()).toContain('Disponível');
    expect(wrapper.text()).toContain('Íntegra');
    expect(wrapper.text()).toContain('Réplica');
    expect(wrapper.text()).toContain('a1b2c3d4e5f6…');
  });

  it('points to the tampered block and reason (T08)', async () => {
    const node: NodeView = { ...base, integrity: { valid: false, invalidIndex: 1, reason: 'INVALID_HASH', message: 'O hash do bloco 1 não confere' } };
    const wrapper = await mountSuspended(NodeCard, { props: { node } });
    expect(wrapper.text()).toContain('Adulterada — bloco 1 (INVALID_HASH)');
    expect(wrapper.text()).toContain('O hash do bloco 1 não confere');
  });

  it('shows an unavailable node with the reason (T05)', async () => {
    const node: NodeView = { nodeId: 'replica-2', url: 'http://node-replica-2:3000', online: false, error: 'Sem resposta em 1 s' };
    const wrapper = await mountSuspended(NodeCard, { props: { node } });
    expect(wrapper.text()).toContain('Indisponível');
    expect(wrapper.text()).toContain('Sem resposta em 1 s');
  });
});
