# health-clh: Top One

A health optimisation site at **[health.clh365.net](https://health.clh365.net)**. It commits to a single evidence-based pick in each of eleven categories — fruit, vegetable, protein, strength, supplement, cardio, sleep, fat, fibre, mobility, stress — with the study behind each one on the card, and a daily checklist to tick them off.

Static site on Cloudflare Workers. No account, no API, no database: the tracker lives in `localStorage`.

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
| [Worker: health-clh](https://dash.cloudflare.com/?to=/:account/workers/services/view/health-clh/production) | The running site: metrics, past deployments (including rollback), and logs under **Observability**. |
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
| `src/data/` | The picks and their evidence. All the content. |
| `src/lib/` | `streak.ts` is pure date and streak maths, covered by tests. `storage.ts` is the `localStorage` hook. |
| `src/views/` | Today (checklist), Picks (index), Pick (one card), Progress (30-day grid), About (method). |
| `src/router.tsx` | Path routing in about forty lines. |
| `public/` | Icon, manifest and `_headers` (CSP and friends). |

## Local development

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # streak maths
npm run typecheck
```

`npm run preview` builds and serves the production bundle through Wrangler, which is the only way to exercise the `not_found_handling` fallback that makes `/picks/creatine` work on a cold load.

## First deploy

1. `npx wrangler login`
2. `npm run deploy`. This builds and deploys, and creates the `health` DNS record for the custom domain set in `routes` in [wrangler.jsonc](wrangler.jsonc).

## Deploys after that

Pushing to `main` runs [.github/workflows/deploy.yml](.github/workflows/deploy.yml): tests, typecheck, build, then deploy. This works the same way as prj27. It needs a `CLOUDFLARE_API_TOKEN` repo secret with **Workers Scripts: Edit**, plus **Workers Routes: Edit** and **Zone: Read** on `clh365.net` for the custom domain.

## Not medical advice

This is one reading of published research, written for its author's own use. It is not advice for anyone else, and it accounts for none of the conditions, medications or circumstances that change the answer.
