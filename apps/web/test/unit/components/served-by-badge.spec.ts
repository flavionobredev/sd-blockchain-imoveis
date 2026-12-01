import { mountSuspended } from '@nuxt/test-utils/runtime';
import { describe, expect, it } from 'vitest';
import ServedByBadge from '../../../components/ServedByBadge.vue';

describe('ServedByBadge', () => {
  it('shows the RF07 sentence with the web instance', async () => {
    const wrapper = await mountSuspended(ServedByBadge, { props: { servedBy: 'WEB-01' } });
    expect(wrapper.text()).toContain('Requisição atendida pelo servidor WEB-01');
    expect(wrapper.text()).not.toContain('Dados do nó');
  });

  it('shows the node that provided the data and marks fallbacks', async () => {
    const wrapper = await mountSuspended(ServedByBadge, { props: { servedBy: 'WEB-02', nodeId: 'replica-1', fallback: true } });
    expect(wrapper.text()).toContain('Dados do nó: replica-1 (fallback)');
  });
});
