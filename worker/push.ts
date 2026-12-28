// Web Push without a payload: the service worker (public/sw.js) holds the
// notification text, so only the VAPID signature (RFC 8292) is needed here.
// Adapted from prj27.

const enc = new TextEncoder();
const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (ch) => ch.charCodeAt(0));

// VAPID_PRIVATE_KEY is "x.y.d": the base64url parts of a P-256 private JWK.
// Created by scripts/vapid-key.mjs.
function parseKey(key: string) {
  const [x, y, d] = key.split('.');
  if (!x || !y || !d) throw new Error('VAPID_PRIVATE_KEY is malformed');
  return { x, y, d };
}

/** The public key browsers need in order to subscribe. */
export function vapidPublicKey(key: string): string {
  const { x, y } = parseKey(key);
  return b64url(new Uint8Array([4, ...fromB64url(x), ...fromB64url(y)]));
}

const PUSH_HOSTS = ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'];
const PUSH_SUFFIXES = ['.push.apple.com', '.push.services.mozilla.com', '.notify.windows.com'];

/** Endpoints come from the client, so only allow the browsers' own push services. */
export function isPushEndpoint(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2048 || !URL.canParse(value)) return false;
  const url = new URL(value);
  return (
    url.protocol === 'https:' &&
    !url.port &&
    !url.username &&
    !url.password &&
    (PUSH_HOSTS.includes(url.hostname) || PUSH_SUFFIXES.some((s) => url.hostname.endsWith(s)))
  );
}

export async function vapidHeader(endpoint: string, key: string): Promise<string> {
  const { x, y, d } = parseKey(key);
  const signer = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x, y, d },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );
  const part = (value: object) => b64url(enc.encode(JSON.stringify(value)));
  const unsigned = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 3600,
    sub: 'https://health.clh365.net',
  })}`;
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signer, enc.encode(unsigned));
  return `vapid t=${unsigned}.${b64url(new Uint8Array(signature))}, k=${vapidPublicKey(key)}`;
}

/** Returns false if the subscription is gone and the row should be removed. */
export async function sendPush(endpoint: string, key: string): Promise<boolean> {
  const res = await fetch(endpoint, {
    method: 'POST',
    redirect: 'manual',
    signal: AbortSignal.timeout(10_000),
    headers: {
      Authorization: await vapidHeader(endpoint, key),
      // A daily nudge is still useful an hour late, useless tomorrow.
      TTL: '10800',
      Urgency: 'normal',
      Topic: 'daily',
    },
  });
  if (res.status === 404 || res.status === 410) return false;
  if (!res.ok) console.error('Push failed', new URL(endpoint).hostname, res.status, await res.text());
  return true;
}

// ---- local time -----------------------------------------------------------

/**
 * The hour and calendar date in a given IANA timezone. The cron runs hourly in
 * UTC; this is what turns that into "is it 8am where this phone is?", and it
 * follows daylight saving without anybody storing an offset.
 */
export function localNow(timezone: string, now = new Date()): { hour: number; date: string } | null {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
    }).formatToParts(now);

    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    const hour = Number(get('hour')) % 24;
    const date = `${get('year')}-${get('month')}-${get('day')}`;
    if (!Number.isInteger(hour) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    return { hour, date };
  } catch {
    // An unknown timezone from a client we don't control.
    return null;
  }
}

export type Subscription = {
  endpoint: string;
  timezone: string;
  hour: number;
  last_sent: string | null;
};

/**
 * Which subscriptions are due right now. The cron fires hourly in UTC; this is
 * the whole decision it makes, kept separate from storage and network so it
 * can be tested directly.
 *
 * A row is due when the local clock where the device lives has reached the
 * hour it asked for, and it has not already been sent on that local date --
 * which is what stops an hour being sent twice, or a timezone change from
 * producing a second nudge in one day.
 */
export function dueNow<T extends Subscription>(rows: T[], now: Date): (T & { date: string })[] {
  return rows.flatMap((row) => {
    const local = localNow(row.timezone, now);
    if (!local || local.hour !== row.hour || local.date === row.last_sent) return [];
    return [{ ...row, date: local.date }];
  });
}

/** Timezones come from the client, so check before handing one to Intl. */
export function isTimezone(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 64 && localNow(value) !== null;
}

export function isHour(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 23;
}
