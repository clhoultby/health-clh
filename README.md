# health-clh: Top One

A health optimisation site at **[health.clh365.net](https://health.clh365.net)**. It commits to a single evidence-based pick in each of twelve categories — fruit, vegetable, protein, strength, supplement, cardio, movement, sleep, fat, fibre, mobility, stress — with the study behind each one on the card, and a tracker built around actually sticking to them.

The tracker has opinions:

- **You start with three picks, not twelve.** A fourth unlocks after 14 days at 80%, and taking it restarts the clock.
- **No streaks.** It tracks missing twice in a row, which is what predicts quitting, rather than a counter that punishes one bad day.
- **The picks are ranked, not levelled.** Choose a goal — lose weight, be less stressed, live longer — and the list reorders by leverage.
- **Weigh daily, read weekly.** Weight and waist are plotted as raw dots under a seven-day average.

Static site on Cloudflare Workers, with everything personal kept in `localStorage`. The only server-side state is the push subscription behind the optional daily reminder.

## Links

### App

| Link | What it's for |
|---|---|
| [health.clh365.net](https://health.clh365.net) | The live site. |
| [localhost:5173](http://localhost:5173) | The local site, while `npm run dev` is running. |

### GitHub

| Link | What it's for |
|---|---|
| [Repository](https://github.com/clhoultby/health-clh) | Source code. Pushing to `main` deploys the live site. |
| [Actions](https://github.com/clhoultby/health-clh/actions) | Progress and logs for each deploy. Look here first if a push doesn't reach the live site. |
| [Actions secrets](https://github.com/clhoultby/health-clh/settings/secrets/actions) | Holds `CLOUDFLARE_API_TOKEN`, which lets GitHub deploy to Cloudflare. Update it here if the token is replaced or expires. |

### Cloudflare

| Link | What it's for |
|---|---|
| [Worker: health-clh](https://dash.cloudflare.com/?to=/:account/workers/services/view/health-clh/production) | The running site: metrics, past deployments (including rollback), logs under **Observability**, the hourly cron under **Settings → Trigger Events**, and the `VAPID_PRIVATE_KEY` secret. |
| [DNS for clh365.net](https://dash.cloudflare.com/?to=/:account/clh365.net/dns/records) | The domain's records. The `health` record is created by the deploy, so change it through `routes` in [wrangler.jsonc](wrangler.jsonc), not here. |
| [API tokens](https://dash.cloudflare.com/profile/api-tokens) | Create, replace or revoke the token GitHub uses to deploy. |

## The content

Every pick lives in [src/data/picks.ts](src/data/picks.ts) — one object per category, carrying the dose, the evidence grade, the "why it wins" copy, the citations, the runners-up and the "what would change this pick" note. Nothing else in the app knows anything about health; adding or changing a pick means editing that one file.

Three rules hold the file together:

- **Every claim links to a named study.** Citations are checked against the source before they go in, not written from memory.
- **Every pick carries a grade.** `strong` (many pooled trials), `moderate` (large cohorts, or a few trials), `emerging` (one trial, or a surrogate endpoint).
- **Every pick names what would make it wrong.** `changeMyMind` is not optional.

Bump `REVIEWED` whenever a pick changes — the Method page shows that date, so a stale site admits it.

## Layout

| Path | What |
|---|---|
| `src/data/` | The picks, their evidence, and the per-goal leverage rankings. All the content. |
| `src/lib/` | `streak.ts` (adherence maths), `body.ts` (weight/waist and smoothing), `settings.ts` (which picks are active, the unlock rule), `storage.ts` (the tick log), `push.ts` (client side of the reminder). The first three are pure enough to test and are tested. |
| `src/views/` | Onboarding (goal, then three picks), Today, Picks, Pick, Body, Progress, About. |
| `src/router.tsx` | Path routing in about forty lines. |
| `worker/` | The reminder only: three routes and an hourly cron. `push.ts` is the VAPID signing and the due-row decision; `subscribers.ts` is the Durable Object that holds the list. |
| `public/` | Icon, manifest, service worker and `_headers` (CSP and friends). |

## Local development

```sh
npm install
cp .dev.vars.example .dev.vars
echo "VAPID_PRIVATE_KEY=$(node scripts/vapid-key.mjs)" > .dev.vars
npm run dev        # http://localhost:5173
npm test           # adherence, smoothing, timezone and VAPID logic
npm run typecheck  # app and worker
```

`npm run preview` builds and serves the production bundle through Wrangler on :8788. That is the only way to exercise the Worker routes and the `not_found_handling` fallback that makes `/picks/creatine` work on a cold load. Note that `wrangler dev --test-scheduled` cannot reach the cron handler here, because the assets router claims `/__scheduled` before the Worker sees it — the hourly job is verified by unit tests on `dueNow`, and in production through Observability.

## The daily reminder

Optional, per device, turned on at the bottom of **Progress**. Pushes carry no payload: [public/sw.js](public/sw.js) holds the text, and the Worker only signs a VAPID request.

Each subscription stores the push endpoint, an IANA timezone and a local hour. The cron runs hourly and [`dueNow`](worker/push.ts) picks the rows whose local clock has reached their hour and that have not already been sent on that local date — so daylight saving needs no special handling and an hour cannot fire twice.

There are no accounts, so the push endpoint is the only identifier; it is a capability rather than a name. Writes require a same-origin `Origin` header, endpoints are checked against the browsers' own push hosts, and the list is capped at 500 devices.

```sh
node scripts/vapid-key.mjs | npx wrangler secret put VAPID_PRIVATE_KEY   # live
```

Use a different key locally and live. Replacing the live key stops notifications on every device until they are turned off and on again.

## First deploy

1. `npx wrangler login`
2. `npm run deploy`. This builds and deploys, creates the `health` DNS record for the custom domain set in `routes` in [wrangler.jsonc](wrangler.jsonc), and creates the Durable Object that holds the subscriptions.
3. Set `VAPID_PRIVATE_KEY` (above), or the reminder returns 503 and the rest of the site carries on without it.

## Deploys after that

Pushing to `main` runs [.github/workflows/deploy.yml](.github/workflows/deploy.yml): tests, typecheck, build, then deploy. This works the same way as prj27. It needs a `CLOUDFLARE_API_TOKEN` repo secret with **Workers Scripts: Edit**, plus **Workers Routes: Edit** and **Zone: Read** on `clh365.net` for the custom domain.

## Not medical advice

This is one reading of published research, written for its author's own use. It is not advice for anyone else, and it accounts for none of the conditions, medications or circumstances that change the answer.
