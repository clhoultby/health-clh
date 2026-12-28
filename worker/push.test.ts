import { describe, expect, it } from 'vitest';
import { dueNow, isHour, isPushEndpoint, isTimezone, localNow, vapidPublicKey, type Subscription } from './push';

describe('isPushEndpoint', () => {
  it('accepts the browsers own push services', () => {
    for (const url of [
      'https://fcm.googleapis.com/fcm/send/abc123',
      'https://web.push.apple.com/Qx-1',
      'https://updates.push.services.mozilla.com/wpush/v2/gAAA',
      'https://foo.notify.windows.com/w/?token=x',
    ]) {
      expect(isPushEndpoint(url), url).toBe(true);
    }
  });

  it('rejects anything else, because the endpoint comes from the client', () => {
    for (const bad of [
      'https://evil.example.com/collect',
      'http://fcm.googleapis.com/fcm/send/abc',        // not https
      'https://fcm.googleapis.com:8443/fcm/send/abc',  // port
      'https://user:pw@fcm.googleapis.com/fcm/send/a', // credentials
      'https://notfcm.googleapis.com.evil.com/x',
      'not a url',
      '',
      null,
      42,
      `https://fcm.googleapis.com/${'x'.repeat(3000)}`, // over the length cap
    ]) {
      expect(isPushEndpoint(bad), String(bad)).toBe(false);
    }
  });
});

describe('localNow', () => {
  // 2026-06-15T23:30:00Z -- the next day in Sydney, still the 15th in London.
  const summer = new Date('2026-06-15T23:30:00Z');

  it('reports the hour and date where the device is', () => {
    expect(localNow('Australia/Sydney', summer)).toEqual({ hour: 9, date: '2026-06-16' });
    expect(localNow('UTC', summer)).toEqual({ hour: 23, date: '2026-06-15' });
  });

  it('follows daylight saving without anyone storing an offset', () => {
    const winter = new Date('2026-01-15T08:00:00Z');
    expect(localNow('Europe/London', winter)?.hour).toBe(8);
    // Same UTC hour in summer is 9am in London.
    expect(localNow('Europe/London', new Date('2026-06-15T08:00:00Z'))?.hour).toBe(9);
  });

  it('reports midnight as hour 0, not 24', () => {
    expect(localNow('UTC', new Date('2026-06-15T00:30:00Z'))?.hour).toBe(0);
  });

  it('returns null for a timezone it does not know', () => {
    expect(localNow('Mars/Olympus')).toBe(null);
    expect(localNow('')).toBe(null);
  });
});

describe('isTimezone and isHour', () => {
  it('accepts real zones and sane hours', () => {
    expect(isTimezone('Europe/London')).toBe(true);
    expect(isHour(0)).toBe(true);
    expect(isHour(23)).toBe(true);
  });

  it('rejects junk, since both come from the client', () => {
    for (const bad of ['Mars/Olympus', '', 'x'.repeat(100), 42, null]) {
      expect(isTimezone(bad), String(bad)).toBe(false);
    }
    for (const bad of [-1, 24, 7.5, '8', null, Number.NaN]) {
      expect(isHour(bad), String(bad)).toBe(false);
    }
  });
});

describe('vapidPublicKey', () => {
  it('derives an uncompressed P-256 point from the private key', () => {
    // x and y are 32 bytes each; the public key is 0x04 plus both.
    const key = `${'A'.repeat(43)}.${'B'.repeat(43)}.${'C'.repeat(43)}`;
    const pub = vapidPublicKey(key);
    expect(pub.startsWith('BA')).toBe(true);
    expect(pub).not.toContain('=');
    expect(pub).not.toContain('+');
    expect(pub).not.toContain('/');
  });

  it('refuses a malformed key rather than signing with nonsense', () => {
    expect(() => vapidPublicKey('only.two')).toThrow(/malformed/);
    expect(() => vapidPublicKey('')).toThrow(/malformed/);
  });
});

describe('dueNow', () => {
  const at = (iso: string) => new Date(iso);
  const row = (over: Partial<Subscription> = {}): Subscription => ({
    endpoint: 'https://fcm.googleapis.com/fcm/send/a',
    timezone: 'Europe/London',
    hour: 8,
    last_sent: null,
    ...over,
  });

  it('sends when the local clock reaches the chosen hour', () => {
    const due = dueNow([row()], at('2026-01-15T08:30:00Z'));
    expect(due).toHaveLength(1);
    expect(due[0].date).toBe('2026-01-15');
  });

  it('stays quiet at every other hour', () => {
    expect(dueNow([row()], at('2026-01-15T07:30:00Z'))).toHaveLength(0);
    expect(dueNow([row()], at('2026-01-15T09:30:00Z'))).toHaveLength(0);
  });

  it('does not send twice on the same local date', () => {
    const already = row({ last_sent: '2026-01-15' });
    expect(dueNow([already], at('2026-01-15T08:30:00Z'))).toHaveLength(0);
    // The next day is a different date, so it goes again.
    expect(dueNow([already], at('2026-01-16T08:30:00Z'))).toHaveLength(1);
  });

  it('respects each device timezone rather than the servers', () => {
    const rows = [
      row({ endpoint: 'https://fcm.googleapis.com/fcm/send/london', timezone: 'Europe/London' }),
      row({ endpoint: 'https://fcm.googleapis.com/fcm/send/sydney', timezone: 'Australia/Sydney' }),
    ];
    // 08:30 UTC is 8am London, 7:30pm Sydney.
    const due = dueNow(rows, at('2026-01-15T08:30:00Z'));
    expect(due.map((r) => r.endpoint)).toEqual(['https://fcm.googleapis.com/fcm/send/london']);
  });

  it('follows daylight saving: 8am London is a different UTC hour in summer', () => {
    expect(dueNow([row()], at('2026-06-15T08:30:00Z'))).toHaveLength(0);
    expect(dueNow([row()], at('2026-06-15T07:30:00Z'))).toHaveLength(1);
  });

  it('handles an hour of 0 without treating it as missing', () => {
    const midnight = row({ hour: 0, timezone: 'UTC' });
    expect(dueNow([midnight], at('2026-01-15T00:30:00Z'))).toHaveLength(1);
    expect(dueNow([midnight], at('2026-01-15T12:30:00Z'))).toHaveLength(0);
  });

  it('skips a row whose timezone no longer resolves instead of throwing', () => {
    expect(dueNow([row({ timezone: 'Mars/Olympus' })], at('2026-01-15T08:30:00Z'))).toEqual([]);
  });

  it('is empty for an empty list', () => {
    expect(dueNow([], at('2026-01-15T08:30:00Z'))).toEqual([]);
  });
});
