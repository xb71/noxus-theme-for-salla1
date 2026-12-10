/**
 * Local development in a sandboxed container only.
 *
 * workerd (the dev SSR runtime) cannot resolve external hosts when the
 * container's egress goes through an HTTPS proxy, so the engine's translation
 * files on Salla's CDN fail to load and pages show raw keys. When
 * `VITE_DEV_FORWARDER` names the local forwarder (tools/preview-server), requests to
 * the two CDN hosts the engine reads on the server go through it instead.
 *
 * Called from app/server.ts behind `import.meta.env.DEV`, so production builds
 * drop it. On a normal computer leave `VITE_DEV_FORWARDER` unset: nothing
 * changes.
 */
const HOSTS = ['cdn.files.salla.network', 'cdn.salla.network'];

export function installDevForwarder(base: string): void {
  const root = base.replace(/\/$/, '');
  const original = globalThis.fetch.bind(globalThis);

  const rewrite = (url: string): string | null => {
    for (const host of HOSTS) {
      const prefix = `https://${host}/`;
      if (url.startsWith(prefix)) return `${root}/${host}/${url.slice(prefix.length)}`;
    }
    return null;
  };

  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const target = rewrite(url);
    if (!target) return original(input, init);
    if (typeof input === 'string' || input instanceof URL) return original(target, init);
    return original(new Request(target, input), init);
  }) as typeof fetch;
}
