const FALLBACK_PATH = '/';

function compilePattern(pattern) {
  const names = [];
  const source = pattern
    .split('/')
    .map((segment) => {
      if (segment.startsWith(':')) {
        names.push(segment.slice(1));
        return '([^/]+)';
      }
      return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  return { regex: new RegExp(`^${source}$`), names };
}

function currentPath() {
  const path = window.location.hash.replace(/^#/, '');
  return path === '' ? FALLBACK_PATH : path;
}

function decodeSegment(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Hash router. Each route is `{ pattern, load, nav }` where `load()` resolves to a module that
 * exports `mount(root, ctx)`. `mount` may return a cleanup function, which runs before the next
 * view mounts. A view that fails to load or mount is replaced by `renderError`.
 */
export function createRouter({ routes, outlet, baseContext, onRouteChange, renderError }) {
  const compiled = routes.map((route) => ({ ...route, ...compilePattern(route.pattern) }));
  let cleanup = null;
  let navigationId = 0;

  function match(path) {
    for (const route of compiled) {
      const result = route.regex.exec(path);
      if (result) {
        const params = {};
        route.names.forEach((name, index) => {
          params[name] = decodeSegment(result[index + 1]);
        });
        return { route, params };
      }
    }
    return null;
  }

  function runCleanup() {
    const previous = cleanup;
    cleanup = null;
    if (typeof previous !== 'function') {
      return;
    }
    try {
      previous();
    } catch (error) {
      console.error('View cleanup failed', error);
    }
  }

  /** `replace: true` swaps the current history entry, so Back does not return to a redirecting route. */
  function navigate(path, { replace = false } = {}) {
    if (currentPath() === path) {
      render();
    } else if (replace) {
      window.location.replace(`#${path}`);
    } else {
      window.location.hash = `#${path}`;
    }
  }

  async function render() {
    const id = ++navigationId;
    const found = match(currentPath());
    if (!found) {
      navigate(FALLBACK_PATH);
      return;
    }

    runCleanup();
    outlet.replaceChildren();
    onRouteChange?.(found.route);

    try {
      const view = await found.route.load();
      if (id !== navigationId) {
        return;
      }
      const viewCleanup = await view.mount(outlet, { ...baseContext, params: found.params, navigate });
      if (id !== navigationId) {
        if (typeof viewCleanup === 'function') {
          viewCleanup();
        }
        return;
      }
      cleanup = viewCleanup;
    } catch (error) {
      if (id !== navigationId) {
        return;
      }
      console.error(`Route ${found.route.pattern} failed`, error);
      outlet.replaceChildren(renderError(error, { onRetry: render }));
    }

    window.scrollTo(0, 0);
    (outlet.querySelector('h1') ?? outlet).focus({ preventScroll: true });
  }

  return {
    navigate,
    start() {
      window.addEventListener('hashchange', render);
      return render();
    },
    stop() {
      window.removeEventListener('hashchange', render);
      runCleanup();
    },
  };
}
