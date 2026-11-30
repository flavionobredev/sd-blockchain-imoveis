import { describe, expect, it } from 'vitest';
import { Mutex } from '../../src/common/mutex';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Mutex', () => {
  it('runs tasks one at a time, in arrival order', async () => {
    const mutex = new Mutex();
    const events: string[] = [];
    const task = (name: string, ms: number) =>
      mutex.runExclusive(async () => {
        events.push(`start ${name}`);
        await delay(ms);
        events.push(`end ${name}`);
        return name;
      });

    const results = await Promise.all([task('a', 20), task('b', 1), task('c', 1)]);

    expect(results).toEqual(['a', 'b', 'c']);
    expect(events).toEqual(['start a', 'end a', 'start b', 'end b', 'start c', 'end c']);
  });

  it('releases the lock when a task fails', async () => {
    const mutex = new Mutex();
    await expect(mutex.runExclusive(async () => Promise.reject(new Error('boom')))).rejects.toThrow('boom');
    await expect(mutex.runExclusive(async () => 'next')).resolves.toBe('next');
  });
});
