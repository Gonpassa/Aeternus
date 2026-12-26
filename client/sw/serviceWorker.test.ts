import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { beforeEach, describe, expect, it } from 'vitest';

type Listener = (event: unknown) => void;

// Runs the worker as the browser would: its own global scope with a cache store and a network
// that can be switched off, so the routing it decides can be read from what it answers.
const startWorker = (precache: string[]) => {
  const listeners: Record<string, Listener> = {};
  const stores = new Map<string, Map<string, { body: string }>>();
  const network = { up: true, requested: [] as string[] };
  const cacheOf = (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name)!;
    return {
      match: async (request: string | { url: string }) =>
        store.get(typeof request === 'string' ? request : new URL(request.url).pathname),
      put: async (request: { url: string }, response: { body: string }) => {
        store.set(new URL(request.url).pathname, response);
      },
      addAll: async (urls: string[]) =>
        urls.forEach((url) => store.set(url, { body: `kept ${url}` })),
    };
  };
  const source = fs
    .readFileSync(path.resolve(__dirname, 'serviceWorker.js'), 'utf8')
    .replace('__VERSION__', 'v1')
    .replace('__PRECACHE__', JSON.stringify(precache));
  const scope = {
    location: new URL('https://aeternus.test/'),
    registration: { active: null },
    clients: { claim: async () => undefined },
    addEventListener: (type: string, listener: Listener) => {
      listeners[type] = listener;
    },
    caches: {
      open: async (name: string) => cacheOf(name),
      keys: async () => [...stores.keys()],
      delete: async (name: string) => stores.delete(name),
    },
    fetch: async (request: { url: string }) => {
      network.requested.push(new URL(request.url).pathname);
      if (!network.up) throw new Error('offline');
      return {
        ok: true,
        body: `live ${new URL(request.url).pathname}`,
        clone() {
          return this;
        },
      };
    },
    AbortSignal,
    URL,
    Promise,
  };
  vm.runInNewContext(source, { ...scope, self: scope, caches: scope.caches, fetch: scope.fetch });
  const respond = async (url: string, mode = 'cors', method = 'GET') => {
    let answer: Promise<{ body: string }> | undefined;
    listeners.fetch?.({
      request: { url, mode, method },
      respondWith: (p: Promise<{ body: string }>) => {
        answer = p;
      },
    });
    return answer ? (await answer).body : undefined;
  };
  const install = async () => {
    let done: Promise<unknown> = Promise.resolve();
    listeners.install?.({
      waitUntil: (p: Promise<unknown>) => {
        done = p;
      },
    });
    await done;
  };
  return { respond, install, network, stores };
};

// Intent (AETE-33 offline): the built files and the plan and open workout stay on the phone;
// sign-in, session and every other API request always go to the network.
describe('service worker', () => {
  let worker: ReturnType<typeof startWorker>;

  beforeEach(async () => {
    worker = startWorker(['/index.html', '/assets/app-abc123.js']);
    await worker.install();
  });

  it('opens any page of the app from the kept index with no signal', async () => {
    worker.network.up = false;
    expect(await worker.respond('https://aeternus.test/workouts/workout', 'navigate')).toBe(
      'kept /index.html',
    );
  });

  it('serves built files from the keep without asking the network', async () => {
    expect(await worker.respond('https://aeternus.test/assets/app-abc123.js')).toBe(
      'kept /assets/app-abc123.js',
    );
    expect(worker.network.requested).toEqual([]);
  });

  it('keeps the plan and the open workout and shows them with no signal', async () => {
    await worker.respond('https://aeternus.test/api/workouts/plan');
    await worker.respond('https://aeternus.test/api/workouts/state');
    worker.network.up = false;
    expect(await worker.respond('https://aeternus.test/api/workouts/plan')).toBe(
      'live /api/workouts/plan',
    );
    expect(await worker.respond('https://aeternus.test/api/workouts/state')).toBe(
      'live /api/workouts/state',
    );
  });

  it.each(['/api/auth/me', '/api/auth/login', '/api/journal/entries', '/api/workouts/sets'])(
    'leaves %s to the network and never keeps it',
    async (route) => {
      expect(await worker.respond(`https://aeternus.test${route}`)).toBeUndefined();
      expect(worker.stores.get('aeternus-data')?.has(route) ?? false).toBe(false);
    },
  );

  it('leaves a write to the plan to the network', async () => {
    expect(
      await worker.respond('https://aeternus.test/api/workouts/plan', 'cors', 'PATCH'),
    ).toBeUndefined();
  });
});
