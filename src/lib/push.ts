// The daily reminder, per device. There is no account: the subscription the
// browser issues is the only thing the server knows about this phone.

export const pushSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** iOS only allows notifications once the site is on the Home Screen. */
export const needsHomeScreen = () =>
  !pushSupported() &&
  /iPad|iPhone|iPod/.test(navigator.userAgent) &&
  !window.matchMedia('(display-mode: standalone)').matches;

async function current() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration('/');
  return (await reg?.pushManager.getSubscription()) ?? null;
}

export async function isSubscribed(): Promise<boolean> {
  return (await current()) !== null && Notification.permission === 'granted';
}

const timezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

async function save(endpoint: string, hour: number) {
  const res = await fetch('/api/push', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ endpoint, hour, timezone: timezone() }),
  });
  if (!res.ok) throw new Error('Could not save the reminder. Try again in a moment.');
}

/** Must be called from a tap: browsers only show the prompt then. */
export async function enablePush(hour: number) {
  if (!pushSupported()) throw new Error('This browser cannot show notifications.');

  if ((await Notification.requestPermission()) !== 'granted') {
    throw new Error(
      'Notifications are blocked. Allow them for this site in your device or browser settings, then try again.',
    );
  }

  const res = await fetch('/api/push/key');
  if (!res.ok) throw new Error('Reminders are not set up on the server yet.');
  const { key } = (await res.json()) as { key: string };

  await navigator.serviceWorker.register('/sw.js');
  const reg = await navigator.serviceWorker.ready;
  // A subscription left over from an old key cannot be reused.
  await (await reg.pushManager.getSubscription())?.unsubscribe();
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await save(sub.endpoint, hour);
}

/** Changes the hour without touching the permission or the subscription. */
export async function updateHour(hour: number) {
  const sub = await current();
  if (sub) await save(sub.endpoint, hour);
}

export async function disablePush() {
  const sub = await current();
  if (!sub) return;
  await sub.unsubscribe();
  await fetch('/api/push', {
    method: 'DELETE',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ endpoint: sub.endpoint }),
  });
}
