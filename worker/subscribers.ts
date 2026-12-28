import { DurableObject } from 'cloudflare:workers';
import { dueNow, sendPush } from './push';

/**
 * The whole subscriber list, in one Durable Object.
 *
 * A single object rather than one per device: the list is small, it is read
 * in full once an hour, and a Durable Object needs no resource created up
 * front. Its SQLite storage is the database.
 */
export class Subscribers extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // There are no accounts: the endpoint the browser issued is the only
    // identifier, and it is a capability rather than a name.
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS push (
        endpoint   TEXT PRIMARY KEY,
        timezone   TEXT NOT NULL,
        hour       INTEGER NOT NULL,
        last_sent  TEXT
      );
    `);
  }

  private get sql() {
    return this.ctx.storage.sql;
  }

  count(): number {
    return this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM push').one().n;
  }

  has(endpoint: string): boolean {
    return this.sql.exec('SELECT 1 FROM push WHERE endpoint = ?', endpoint).toArray().length > 0;
  }

  /**
   * Re-subscribing keeps last_sent, so changing the hour cannot produce a
   * second reminder on a day that already had one.
   */
  save(endpoint: string, timezone: string, hour: number): void {
    this.sql.exec(
      `INSERT INTO push (endpoint, timezone, hour) VALUES (?, ?, ?)
       ON CONFLICT(endpoint) DO UPDATE SET timezone = excluded.timezone, hour = excluded.hour`,
      endpoint,
      timezone,
      hour,
    );
  }

  remove(endpoint: string): void {
    this.sql.exec('DELETE FROM push WHERE endpoint = ?', endpoint);
  }

  /**
   * Sends to every device whose local clock has just reached the hour it asked
   * for. Called hourly by the cron trigger.
   */
  async nudge(nowMs: number = Date.now()): Promise<number> {
    const key = this.env.VAPID_PRIVATE_KEY;
    if (!key) return 0;

    const rows = this.sql
      .exec<{ endpoint: string; timezone: string; hour: number; last_sent: string | null }>(
        'SELECT endpoint, timezone, hour, last_sent FROM push',
      )
      .toArray();

    const due = dueNow(rows, new Date(nowMs));

    const sent = await Promise.all(
      due.map(async (row) => {
        try {
          const alive = await sendPush(row.endpoint, key);
          if (!alive) {
            this.remove(row.endpoint);
            return 0;
          }
          this.sql.exec('UPDATE push SET last_sent = ? WHERE endpoint = ?', row.date, row.endpoint);
          return 1;
        } catch (e) {
          // One dead push service must not stop the rest going out.
          console.error('Nudge failed', e);
          return 0;
        }
      }),
    );

    return sent.reduce<number>((a, b) => a + b, 0);
  }
}
