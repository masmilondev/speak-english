function urlOf(request) {
  if (typeof request === 'string') return request;
  if (request && typeof request.url === 'string') return request.url;
  throw new TypeError('Cache key must be a URL string or a request-like object');
}

function withoutSearch(url) {
  const parsed = new URL(url);
  parsed.search = '';
  parsed.hash = '';
  return parsed.href;
}

class FakeCache {
  #entries = new Map();

  async put(request, response) {
    const body = new Uint8Array(await response.arrayBuffer());
    this.#entries.set(urlOf(request), { body, status: response.status, headers: [...response.headers] });
  }

  async match(request, { ignoreSearch = false } = {}) {
    const normalize = ignoreSearch ? withoutSearch : (url) => url;
    const wanted = normalize(urlOf(request));
    for (const [url, entry] of this.#entries) {
      if (normalize(url) === wanted) {
        return new Response(entry.body, { status: entry.status, headers: entry.headers });
      }
    }
    return undefined;
  }

  async keys() {
    return [...this.#entries.keys()];
  }
}

export class FakeCacheStorage {
  #caches = new Map();

  async open(name) {
    if (!this.#caches.has(name)) this.#caches.set(name, new FakeCache());
    return this.#caches.get(name);
  }

  async has(name) {
    return this.#caches.has(name);
  }

  async delete(name) {
    return this.#caches.delete(name);
  }

  async keys() {
    return [...this.#caches.keys()];
  }

  async match(request, { cacheName, ignoreSearch = false } = {}) {
    const names = cacheName === undefined ? [...this.#caches.keys()] : [cacheName];
    for (const name of names) {
      const cache = this.#caches.get(name);
      const hit = cache ? await cache.match(request, { ignoreSearch }) : undefined;
      if (hit) return hit;
    }
    return undefined;
  }
}

export function createFakeNetwork() {
  const routes = new Map();
  const requests = [];
  let online = true;

  return {
    requests,
    setOnline(value) {
      online = value;
    },
    serve(url, body, status = 200) {
      routes.set(url, { body, status });
    },
    async fetch(input, init = {}) {
      const url = urlOf(input);
      requests.push({ url, cache: init.cache ?? null });
      if (!online) throw new TypeError('Failed to fetch');
      const route = routes.get(withoutSearch(url));
      if (!route) return new Response('Not found', { status: 404 });
      return new Response(route.body, { status: route.status });
    },
  };
}
