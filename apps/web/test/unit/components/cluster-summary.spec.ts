import { mountSuspended } from '@nuxt/test-utils/runtime';
import { describe, expect, it } from 'vitest';
import ClusterSummary from '../../../components/ClusterSummary.vue';

describe('ClusterSummary', () => {
  it('shows a healthy cluster', async () => {
    const wrapper = await mountSuspended(ClusterSummary, {
      props: { total: 3, summary: { onlineCount: 3, invalidCount: 0, readsAvailable: true, writesAvailable: true } },
    });
    expect(wrapper.text()).toContain('Nós disponíveis: 3 de 3');
    expect(wrapper.text()).toContain('Escritas disponíveis');
    expect(wrapper.text()).toContain('Todas as cadeias íntegras');
  });

  it('shows blocked writes and the tampered node count', async () => {
    const wrapper = await mountSuspended(ClusterSummary, {
      props: { total: 3, summary: { onlineCount: 2, invalidCount: 1, readsAvailable: true, writesAvailable: false } },
    });
    expect(wrapper.text()).toContain('Escritas bloqueadas');
    expect(wrapper.text()).toContain('Cadeia inválida em 1 nó');
  });
});
