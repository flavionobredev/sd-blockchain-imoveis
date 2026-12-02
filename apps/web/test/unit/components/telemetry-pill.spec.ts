import { mountSuspended } from '@nuxt/test-utils/runtime';
import { describe, expect, it } from 'vitest';
import TelemetryPill from '../../../components/TelemetryPill.vue';
import { useServedBy } from '../../../composables/useServedBy';

describe('TelemetryPill', () => {
  it('shows the RF07 sentence with the web instance', async () => {
    useServedBy().value = { servedBy: 'WEB-01', nodeId: null, fallback: false };
    const wrapper = await mountSuspended(TelemetryPill);
    expect(wrapper.text()).toContain('Requisição atendida pelo servidor WEB-01');
    expect(wrapper.text()).not.toContain('Dados do nó');
    expect(wrapper.attributes('data-state')).toBe('valid');
  });

  it('shows the node that provided the data', async () => {
    useServedBy().value = { servedBy: 'WEB-02', nodeId: 'coordinator', fallback: false };
    const wrapper = await mountSuspended(TelemetryPill);
    expect(wrapper.text()).toContain('Dados do nó: coordinator');
    expect(wrapper.text()).not.toContain('(fallback)');
  });

  it('marks fallbacks as degraded (T10)', async () => {
    useServedBy().value = { servedBy: 'WEB-02', nodeId: 'replica-1', fallback: true };
    const wrapper = await mountSuspended(TelemetryPill);
    expect(wrapper.text()).toContain('Dados do nó: replica-1 (fallback)');
    expect(wrapper.attributes('data-state')).toBe('degraded');
  });
});
