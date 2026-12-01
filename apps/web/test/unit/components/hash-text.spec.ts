import { mountSuspended } from '@nuxt/test-utils/runtime';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HashText from '../../../components/HashText.vue';

const HASH = '3f2a1c9b8e7d6c5b4a39281706f5e4d3c2b1a09f8e7d6c5b4a3928170615e4d3';

describe('HashText', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows the start and the end of the hash, with the full value on hover', async () => {
    const wrapper = await mountSuspended(HashText, { props: { value: HASH } });
    expect(wrapper.text()).toContain('3f2a1c9b…15e4d3');
    expect(wrapper.find('[title]').attributes('title')).toBe(HASH);
  });

  it('shows short values untouched and a dash for missing ones', async () => {
    expect((await mountSuspended(HashText, { props: { value: 'hash-1' } })).text()).toContain('hash-1');
    expect((await mountSuspended(HashText, { props: { value: null } })).text()).toContain('—');
  });

  it('offers copy when the clipboard is available and copies the full value', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    const wrapper = await mountSuspended(HashText, { props: { value: HASH } });
    const button = wrapper.find('[data-testid="hash-copy"]');
    expect(button.exists()).toBe(true);
    expect(button.attributes('aria-label')).toBe('Copiar hash');
    await button.trigger('click');
    expect(writeText).toHaveBeenCalledWith(HASH);
  });

  it('hides copy when the clipboard is not available (non-secure context)', async () => {
    vi.stubGlobal('navigator', { ...navigator, clipboard: undefined });
    const wrapper = await mountSuspended(HashText, { props: { value: HASH } });
    expect(wrapper.find('[data-testid="hash-copy"]').exists()).toBe(false);
  });
});
