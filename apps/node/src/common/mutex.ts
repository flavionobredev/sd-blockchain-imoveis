import { Injectable } from '@nestjs/common';

/** Minimal in-process mutex: tasks run one at a time, in arrival order. */
@Injectable()
export class Mutex {
  private tail: Promise<void> = Promise.resolve();

  runExclusive<T>(task: () => Promise<T>): Promise<T> {
    const run = this.tail.then(task);
    // The lock is released whether the task succeeds or fails.
    this.tail = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }
}
