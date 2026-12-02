import { mountSuspended } from '@nuxt/test-utils/runtime';
import { describe, expect, it } from 'vitest';
import RequestSplitBar from '../../../components/RequestSplitBar.vue';

const alternating = Array.from({ length: 10 }, (_, i) => (i % 2 === 0 ? 'WEB-01' : 'WEB-02'));

describe('RequestSplitBar', () => {
  it('splits 5 x 5 between the two web instances (T03)', async () => {
    const wrapper = await mountSuspended(RequestSplitBar, { props: { sequence: alternating, total: 10 } });
    expect(wrapper.text()).toContain('WEB-01: 5 requisições');
    expect(wrapper.text()).toContain('WEB-02: 5 requisições');
    expect(wrapper.find('[role="img"]').attributes('aria-label')).toBe('WEB-01: 5 de 10, WEB-02: 5 de 10');
    const marks = wrapper.findAll('li[data-instance]');
    expect(marks).toHaveLength(10);
    expect(marks[0]!.attributes('aria-label')).toBe('Requisição 1: WEB-01');
    expect(marks[1]!.attributes('aria-label')).toBe('Requisição 2: WEB-02');
  });

  it('shows every request on one instance when the other is down (T04)', async () => {
    const wrapper = await mountSuspended(RequestSplitBar, { props: { sequence: Array(10).fill('WEB-02'), total: 10 } });
    expect(wrapper.text()).toContain('WEB-02: 10 requisições');
    expect(wrapper.text()).not.toContain('WEB-01');
  });

  it('shows pending marks before the probe finishes', async () => {
    const wrapper = await mountSuspended(RequestSplitBar, { props: { sequence: ['WEB-01'], total: 10 } });
    expect(wrapper.text()).toContain('WEB-01: 1 requisição');
    expect(wrapper.findAll('[aria-label$="aguardando"]')).toHaveLength(9);
  });
});
