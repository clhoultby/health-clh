import { isHour, isPushEndpoint, isTimezone, vapidPublicKey } from './push';
import { Subscribers } from './subscribers';

// The site is static; this Worker exists only for the daily reminder. Three
// routes and an hourly cron.

/** Stops an anonymous endpoint from being used to fill the storage. */
const MAX_SUBSCRIPTIONS = 500;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

/** Blocks a form on another site from posting here on someone's behalf. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  return origin !== null && origin === new URL(request.url).origin;
}

/** There is one list, so one object, reached by a fixed name. */
function list(env: Env) {
  return env.SUBSCRIBERS.get(env.SUBSCRIBERS.idFromName('all'));
}

async function handleApi(request: Request, env: Env, path: string): Promise<Response> {
  if (path === '/api/push/key' && request.method === 'GET') {
    if (!env.VAPID_PRIVATE_KEY) return json({ error: 'Notifications are not configured' }, 503);
    return json({ key: vapidPublicKey(env.VAPID_PRIVATE_KEY) });
  }

  if (path === '/api/push' && (request.method === 'POST' || request.method === 'DELETE')) {
    if (!sameOrigin(request)) return json({ error: 'Bad origin' }, 403);

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || !isPushEndpoint(body.endpoint)) return json({ error: 'Bad endpoint' }, 400);

    const subscribers = list(env);

    if (request.method === 'DELETE') {
      await subscribers.remove(body.endpoint);
      return json({ ok: true });
    }

    if (!isTimezone(body.timezone) || !isHour(body.hour)) {
      return json({ error: 'Bad timezone or hour' }, 400);
    }

    const known = await subscribers.has(body.endpoint);
    if (!known && (await subscribers.count()) >= MAX_SUBSCRIPTIONS) {
      return json({ error: 'Too many devices' }, 429);
    }

    await subscribers.save(body.endpoint, body.timezone, body.hour);
    return json({ ok: true });
  }

  return json({ error: 'Not found' }, 404);
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    // Only /api/* reaches the Worker; everything else is served from assets.
    if (path.startsWith('/api/')) return handleApi(request, env, path);
    return new Response('Not found', { status: 404 });
  },

  async scheduled(_event, env, ctx) {
    ctx.waitUntil(list(env).nudge());
  },
} satisfies ExportedHandler<Env>;

export { Subscribers };
