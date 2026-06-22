import type { Handle } from '@sveltejs/kit';

const BACKEND = process.env.BACKEND_URL ?? 'http://localhost:3000';

// Proxy /api/* naar de NestJS backend zodat de browser één origin gebruikt
// (geen CORS) — werkt in de productie (adapter-node) server.
export const handle: Handle = async ({ event, resolve }) => {
  if (event.url.pathname.startsWith('/api')) {
    const target = BACKEND + event.url.pathname + event.url.search;
    const headers = new Headers(event.request.headers);
    headers.delete('host');
    headers.delete('connection');

    const init: RequestInit = { method: event.request.method, headers };
    if (event.request.method !== 'GET' && event.request.method !== 'HEAD') {
      init.body = await event.request.arrayBuffer();
    }

    const res = await fetch(target, init);
    const resHeaders = new Headers(res.headers);
    resHeaders.delete('content-encoding');
    resHeaders.delete('content-length');
    return new Response(res.body, { status: res.status, headers: resHeaders });
  }

  return resolve(event);
};
