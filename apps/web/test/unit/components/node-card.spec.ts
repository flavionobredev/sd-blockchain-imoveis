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
  it('spells out the coordinator role', async () => {
    const wrapper = await mountSuspended(NodeCard, { props: { node: { ...base, nodeId: 'coordinator', role: 'coordinator' } } });
    expect(wrapper.text()).toContain('Coordenador');
    expect(wrapper.text()).toContain('Aceita escritas e replica os blocos');
  });

  it('shows a healthy node', async () => {
    const wrapper = await mountSuspended(NodeCard, { props: { node: base } });
    expect(wrapper.text()).toContain('Disponível');
    expect(wrapper.text()).toContain('Íntegra');
    expect(wrapper.text()).toContain('Réplica');
    expect(wrapper.text()).toContain('a1b2c3d4…b8c9d0');
    expect(wrapper.attributes('data-state')).toBe('valid');
  });

  it('points to the tampered block and reason (T08)', async () => {
    const node: NodeView = { ...base, integrity: { valid: false, invalidIndex: 1, reason: 'INVALID_HASH', message: 'O hash do bloco 1 não confere' } };
    const wrapper = await mountSuspended(NodeCard, { props: { node } });
    expect(wrapper.text()).toContain('Cadeia adulterada — bloco nº 1');
    expect(wrapper.text()).toContain('O hash guardado não confere com o conteúdo do bloco (INVALID_HASH)');
    expect(wrapper.text()).toContain('O hash do bloco 1 não confere');
    expect(wrapper.attributes('data-state')).toBe('tampered');
  });

  it('shows an unavailable node with the reason (T05)', async () => {
    const node: NodeView = { nodeId: 'replica-2', url: 'http://node-replica-2:3000', online: false, error: 'Sem resposta em 1 s' };
    const wrapper = await mountSuspended(NodeCard, { props: { node } });
    expect(wrapper.text()).toContain('Indisponível');
    expect(wrapper.text()).toContain('Sem resposta em 1 s');
    expect(wrapper.attributes('data-state')).toBe('offline');
  });
});
