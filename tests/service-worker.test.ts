import { describe, expect, it, vi } from 'vitest';
import serviceWorker from '../public/sw.js?raw';

type WorkerEvent = {
  request: { method: string; url: string; mode: string };
  waitUntil: (promise: Promise<unknown>) => void;
  respondWith: (promise: Promise<Response>) => void;
};

function worker() {
  const handlers: Record<string, (event: WorkerEvent) => void> = {};
  const cache = {
    addAll: vi.fn(async (_urls: string[]) => {}),
    match: vi.fn(async (_request: unknown, _options: unknown): Promise<Response | undefined> => undefined),
    put: vi.fn(async (_request: unknown, _response: Response) => {}),
  };
  const fetcher = vi.fn(async (_request: unknown, _options?: unknown) => new Response('network'));
  const self = {
    location: { origin: 'https://game.test' },
    skipWaiting: vi.fn(async () => {}),
    addEventListener: (name: string, handler: (event: WorkerEvent) => void) => { handlers[name] = handler; },
  };
  const load = new Function('self', 'caches', 'fetch', 'URL', 'Response', 'console', serviceWorker);
  load(self, { open: async () => cache }, fetcher, URL, Response, console);
  return { handlers, cache, fetcher, self };
}

describe('offline app shell', () => {
  it('caches the built script and stylesheet when installed from the opening menu', async () => {
    const w = worker();
    w.fetcher.mockResolvedValue(new Response('<script src="./assets/game.js"></script><link href="./assets/game.css">'));
    let task: Promise<unknown> | undefined;
    w.handlers.install({
      request: { method: '', url: '', mode: '' },
      waitUntil: (promise) => { task = promise; },
      respondWith: () => {},
    });
    await task;
    expect(w.cache.addAll).toHaveBeenCalledWith(expect.arrayContaining([
      './assets/game.js', './assets/game.css', './icons/icon-192.png',
      './icons/icon-512.png', './icons/apple-touch-icon.png',
    ]));
    expect(w.self.skipWaiting).toHaveBeenCalled();
  });

  it('prefers a new navigation over the old cached shell and falls back when offline', async () => {
    const w = worker();
    w.cache.match.mockImplementation(async () => new Response('cached'));
    const navigate = async () => {
      let response: Promise<Response> | undefined;
      w.handlers.fetch({
        request: { method: 'GET', url: 'https://game.test/', mode: 'navigate' },
        waitUntil: () => {},
        respondWith: (promise) => { response = promise; },
      });
      if (!response) throw new Error('Fetch was not handled');
      return (await response).text();
    };
    expect(await navigate()).toBe('network');
    w.fetcher.mockRejectedValue(new Error('offline'));
    expect(await navigate()).toBe('cached');
  });
});
