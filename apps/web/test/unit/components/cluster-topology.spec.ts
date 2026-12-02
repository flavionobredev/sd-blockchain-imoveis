import { mountSuspended } from '@nuxt/test-utils/runtime';
import type { VueWrapper } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import ClusterTopology from '../../../components/ClusterTopology.vue';
import type { NodeView } from '../../../shared/types/api';

const node = (nodeId: string, overrides: Partial<NodeView> = {}): NodeView => ({
  nodeId,
  url: `http://node-${nodeId}:3000`,
  online: true,
  role: nodeId === 'coordinator' ? 'coordinator' : 'replica',
  length: 3,
  lastHash: 'abc',
  integrity: { valid: true },
  ...overrides,
});

const healthy = [node('coordinator'), node('replica-1'), node('replica-2')];
const alternating = Array.from({ length: 10 }, (_, i) => (i % 2 === 0 ? 'WEB-01' : 'WEB-02'));

function links(wrapper: VueWrapper) {
  return Object.fromEntries(
    wrapper.findAll('[data-testid="topology-link"]').map((link) => [
      link.attributes('data-link'),
      { state: link.attributes('data-state'), flow: link.attributes('data-flow'), animated: link.find('.topology-flow').exists() },
    ]),
  );
}

describe('ClusterTopology', () => {
  it('animates every healthy link and highlights the path that served the page', async () => {
    const wrapper = await mountSuspended(ClusterTopology, { props: { nodes: healthy, servedBy: 'WEB-01', probeSequence: alternating } });
    const result = links(wrapper);
    expect(Object.keys(result)).toHaveLength(6);
    expect(result['lb-WEB-01']).toEqual({ state: 'active', flow: 'flowing', animated: true });
    expect(result['WEB-01-coord']).toEqual({ state: 'active', flow: 'flowing', animated: true });
    expect(result['lb-WEB-02']).toEqual({ state: 'valid', flow: 'flowing', animated: true });
    expect(result['coord-replica-1']).toEqual({ state: 'valid', flow: 'flowing', animated: true });
  });

  it('keeps links of a web instance not observed yet static', async () => {
    const wrapper = await mountSuspended(ClusterTopology, { props: { nodes: healthy, servedBy: 'WEB-01', probeSequence: [] } });
    expect(links(wrapper)['lb-WEB-02']).toEqual({ state: 'idle', flow: 'paused', animated: false });
    expect(links(wrapper)['WEB-02-coord']).toEqual({ state: 'idle', flow: 'paused', animated: false });
  });

  it('freezes every link that depends on a coordinator that is down (T10)', async () => {
    const nodes = [node('coordinator', { online: false, integrity: undefined }), node('replica-1'), node('replica-2')];
    const result = links(await mountSuspended(ClusterTopology, { props: { nodes, servedBy: 'WEB-01', probeSequence: alternating } }));
    for (const key of ['WEB-01-coord', 'WEB-02-coord', 'coord-replica-1', 'coord-replica-2']) {
      expect(result[key]).toEqual({ state: 'offline', flow: 'paused', animated: false });
    }
    expect(result['lb-WEB-01']!.flow).toBe('flowing');
  });

  it('stops the flow to an offline replica and flags a tampered one (T05/T08)', async () => {
    const nodes = [
      node('coordinator'),
      node('replica-1', { integrity: { valid: false, invalidIndex: 1, reason: 'INVALID_HASH', message: 'x' } }),
      node('replica-2', { online: false, integrity: undefined }),
    ];
    const result = links(await mountSuspended(ClusterTopology, { props: { nodes, servedBy: 'WEB-02', probeSequence: alternating } }));
    expect(result['coord-replica-1']).toEqual({ state: 'tampered', flow: 'paused', animated: false });
    expect(result['coord-replica-2']).toEqual({ state: 'offline', flow: 'paused', animated: false });
  });

  it('breaks both links of a web instance missing from the probe (T04)', async () => {
    const wrapper = await mountSuspended(ClusterTopology, { props: { nodes: healthy, servedBy: 'WEB-02', probeSequence: Array(10).fill('WEB-02') } });
    const result = links(wrapper);
    expect(result['lb-WEB-01']).toEqual({ state: 'offline', flow: 'paused', animated: false });
    expect(result['WEB-01-coord']).toEqual({ state: 'offline', flow: 'paused', animated: false });
    expect(result['lb-WEB-02']!.state).toBe('active');
  });
});
