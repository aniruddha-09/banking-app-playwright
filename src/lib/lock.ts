const tails = new Map<string, Promise<void>>();

async function acquire(lockId: string): Promise<() => void> {
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const previous = tails.get(lockId) ?? Promise.resolve();
  const current = previous.then(() => held);
  tails.set(lockId, current);
  await previous;
  return () => {
    release();
    if (tails.get(lockId) === current) {
      tails.delete(lockId);
    }
  };
}

export async function withAccountLocks<T>(accountIds: string[], work: () => T | Promise<T>): Promise<T> {
  const ids = [...new Set(accountIds.filter(Boolean))].sort();
  const releases: Array<() => void> = [];
  try {
    for (const id of ids) {
      releases.push(await acquire(id));
    }
    return await work();
  } finally {
    for (const release of releases.reverse()) {
      release();
    }
  }
}
