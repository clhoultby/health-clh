# Working on health-clh

A health site at health.clh365.net, built for one reader: see "Who it's for".
Read this before changing content or behaviour — several things that look like
oversights are decisions, and a few are scars.

## The shape of it

Four tabs: **Today** (the daily checklist, and the root), **Measure** (six
markers you take at home), **Progress**, **Picks**. Every marker lists the
picks that move it; every pick lists the markers it should show up in.

Today is the root because it is the daily destination. Measure is where the
read lives — what is out of range, worst first, with the lever for each — and
it is the page that makes the picks mean anything. The site began as twelve
recommendations and no feedback, an open-loop prescription engine calling
itself an optimisation tracker. If the picks become the front page again, you
are undoing the point.

There is no Method page: it was deleted as a tab. The editorial method it
described lives in this file and in README.md, and the not-medical-advice line
is in `SiteFooter` on every page. The grade key sits at the foot of Picks.

## Rules that must not be quietly dropped

**Verify every citation against its source. Never write one from memory.**
Two PMC ids written from memory on the first pass were wrong — one pointed at a
nematode genomics paper. Search for the study, confirm title and author, use
the URL you landed on. This is the site's only real differentiator.

**No invented cutoffs.** Bands come from published reference ranges, and where
none is defensible the marker has *no bands* and shows direction only. Squat
strength and weight are deliberately unbanded. "A reasonable-looking threshold"
is the exact failure this site exists to avoid.

**Say who a band is for.** Waist thresholds are for white European men; VO₂max
norms are men 30–39; blood pressure uses NICE's *home* numbers (135/85), not
the clinic ones (140/90). A band for the wrong age, sex or setting is worse
than no band.

**Every pick names what would make it wrong.** `changeMyMind` is not optional.

**Suggest, never automate.** The read seeds the starting three, drives the next
unlock, and prompts a swap — it never changes your habits for you. Markers
wobble; auto-swapping would churn habits faster than they form.

**Don't let a clinical finding become a shopping suggestion.** Blood pressure
above range says "see a GP" in the band label, in the read, and in the swap
prompt. Keep it there.

**Bump `REVIEWED` / `MARKERS_REVIEWED`** whenever a pick or marker changes.
Nothing renders them now that Method is gone, but they still date the content
for whoever reads the files.

**Put the useful thing first.** Twice the top of a page filled with whatever
was built most recently — picks above markers, then settings above the read.
Configuration and anything answered once belongs at the bottom.

## Traps that have already bitten

**Band identity.** `withHeight()` builds a fresh array of fresh objects on every
call, so a band from one call is never `===` a band from another. Compare by
**index** against a single bands array — `bandIndex()` exists for this. Doing
otherwise silently fails to highlight, and only for waist, and only once a
height is set.

**Suggestion loops.** The swap prompt must terminate. It proposes each
out-of-range marker's *own top* lever, and only offers slots not already
covering something. Searching a global ranking never runs out of candidates;
offering a covering pick as the one to replace just moves the gap.

**Check the screen, not just the suite.** Three times in one session a test
assumption was wrong and the code was right, and twice a bug lived in the gap
between "the data is correct" and "the screen shows it correctly". Compute
expected numbers independently (node is fine) and look at a screenshot.

## Storage

Everything personal lives in `localStorage` under three keys, and nothing is
ever pruned — `record()` only adds or removes one day's value, so the store
holds full history. A decade of four daily markers is about 217 KB, roughly 4%
of the budget, so capacity will not be the constraint and IndexedDB would buy
nothing.

The real risk is eviction, which hits every storage type equally. Progress →
Your data offers export, restore, and `navigator.storage.persist()`. Measure
the site's own footprint rather than using `estimate()`: Chrome reports 0 for
an origin using only localStorage.

## Who it's for

Male, born 1988, 181 cm, white English. Software developer — sedentary, screen
work, often stressed. Overweight, with **waist circumference the priority
marker**. Does not drink. Owns a blood pressure cuff. No Apple Watch confirmed,
which is why resting heart rate and VO₂max may stay manual.

This matters because the bands are configured for exactly this person and are
wrong for anyone else.

## Commands

```sh
npm run dev        # vite on :5173
npm run preview    # production build through wrangler on :8788 — the only way
                   # to exercise Worker routes and the SPA fallback
npm test           # 139 tests
npm run typecheck  # app + worker
```

Deploy is `git push`. GitHub Actions runs tests, typecheck, build, then
`wrangler deploy`, and lands in 10–40 seconds. `npm run deploy` also works for
an out-of-band push. The git remote is SSH and authenticates fine.

`wrangler dev --test-scheduled` cannot reach the cron handler: the assets router
claims `/__scheduled` first. The hourly job is covered by unit tests on
`dueNow`, and in production through Observability.

## Where things live

| Path | What |
|---|---|
| `src/data/markers.ts` | Six markers: bands, evidence, levers, caveats |
| `src/data/picks.ts` | Thirteen picks, their evidence, per-goal rankings |
| `src/lib/assess.ts` | The read: flags, ranking, swap suggestion, spare slots |
| `src/lib/readings.ts` | Measurements, smoothing, units |
| `src/lib/settings.ts` | Active picks, unlock rule, height, dismissals |
| `worker/` | The daily push reminder only |

## Reviewing the owner's numbers

Readings live in the browser, so you cannot see them. Ask for an export:
**Progress → Your data → Copy as JSON**. Then follow `.claude/commands/review.md`.
