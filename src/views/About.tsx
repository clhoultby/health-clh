import { GradeChip, Masthead } from '../components';
import { GRADES, PICKS, REVIEWED, type Grade } from '../data/picks';
import { STARTING_PICKS, UNLOCK_THRESHOLD, UNLOCK_WINDOW } from '../lib/settings';

const RULES: [string, string][] = [
  [
    'One pick per category',
    'Not a top ten. A ranked list lets you avoid choosing; one pick does not. The runners-up are listed on every card so you can see what was displaced and why.',
  ],
  [
    'Trials beat cohorts',
    'Where a randomised trial exists, it decides. Where only observational data exists, the pick says so and the grade drops. This is why a few picks here are not the obvious ones.',
  ],
  [
    'The dose is part of the pick',
    'A food or a drill with no quantity attached is a slogan. Every card states the amount the evidence actually used — not a round number that sounds right.',
  ],
  [
    'Effects have to be worth having',
    'Statistical significance is not the bar. Where an effect is real but small, the card says how small, and against what you would otherwise do.',
  ],
  [
    'Every pick names its own weakness',
    'Each card ends with what would change it. A claim nobody can imagine being wrong is not an evidence-based claim.',
  ],
];

const HABITS: [string, string][] = [
  [
    'Three at a time',
    `All ${PICKS.length} at once is the most reliable way to be doing none of them by February. You start with ${STARTING_PICKS}. A fourth unlocks after ${UNLOCK_WINDOW} days at ${Math.round(UNLOCK_THRESHOLD * 100)}%, and taking it restarts the clock — so unlocks cannot be banked by disappearing for a month.`,
  ],
  [
    'Never miss twice',
    'There is no streak counter here. A single missed day does not undo anything, but a streak says it does, and the day it resets to zero is the day people stop opening the app. What is tracked instead is the thing that actually predicts failure: missing two in a row.',
  ],
  [
    'Ranked, not levelled',
    'The picks are not equal, and which ones carry the weight depends on what you are trying to do. Pick a goal and the list reorders by leverage. The ranking is a judgement, not a measurement — but presenting twelve cards of identical size would be a worse one.',
  ],
  [
    'Weigh daily, read weekly',
    'A single morning\'s weight is mostly water. The Body tab plots every reading as a dot and the seven-day average as a line, so you can see how much noise the line is removing.',
  ],
];

export function AboutView() {
  return (
    <main className="page">
      <Masthead title="How the picks are made" sub={`Last reviewed ${REVIEWED}.`} />

      <div className="stack loose">
        <section className="stack tight">
          <p className="prose">
            There is a glut of health advice and almost no ranking of it. This site takes {PICKS.length}{' '}
            categories and commits to a single answer in each, with the study behind it on the same
            card — then gives you somewhere to tick them off.
          </p>
        </section>

        <section className="stack tight">
          <h2 className="section-title">The rules</h2>
          <div className="stack">
            {RULES.map(([title, body]) => (
              <div key={title}>
                <h3>{title}</h3>
                <p className="prose muted" style={{ marginTop: 4 }}>
                  {body}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="stack tight">
          <h2 className="section-title">How the tracking works</h2>
          <div className="stack">
            {HABITS.map(([title, body]) => (
              <div key={title}>
                <h3>{title}</h3>
                <p className="prose muted" style={{ marginTop: 4 }}>
                  {body}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="stack tight">
          <h2 className="section-title">What the grades mean</h2>
          <div className="stack tight">
            {(Object.keys(GRADES) as Grade[]).map((grade) => (
              <div key={grade} className="row" style={{ alignItems: 'flex-start' }}>
                <span style={{ flex: '0 0 92px' }}>
                  <GradeChip grade={grade} />
                </span>
                <span className="small muted" style={{ lineHeight: 1.6 }}>
                  {GRADES[grade].blurb}
                </span>
              </div>
            ))}
          </div>
          <p className="prose muted small" style={{ marginTop: 6 }}>
            The grade describes the evidence, not how much the pick will do for you. A strongly
            evidenced small effect is still a small effect.
          </p>
        </section>

        <section className="stack tight">
          <h2 className="section-title">Where your ticks live</h2>
          <p className="prose muted">
            Your picks, ticks and measurements stay in this browser. There is no account and nothing
            to sign in to — which also means clearing your browser data, or switching to another
            device, loses the history. That trade was deliberate: no account is a lower barrier than
            a good one.
          </p>
          <p className="prose muted">
            The one exception is the daily reminder. Turning it on sends the server three things:
            the push address your browser issues, the hour you chose and your timezone. No readings,
            no ticks, nothing that says who you are. Turning it off deletes the row.
          </p>
        </section>

        <section className="stack tight">
          <h2 className="section-title">Not medical advice</h2>
          <p className="prose muted">
            This is one reading of published research, written for the author's own use. It is not
            advice for you, your bloodwork or your medication. Nothing here accounts for pregnancy,
            kidney disease, diabetes, anticoagulants or any of the dozens of things that change the
            answer. Ask a doctor before you change anything that matters.
          </p>
        </section>

        <section className="stack tight">
          <h2 className="section-title">Source</h2>
          <ul className="sources">
            <li>
              <a href="https://github.com/clhoultby/health-clh" target="_blank" rel="noreferrer">
                <span>github.com/clhoultby/health-clh</span>
              </a>
            </li>
            <li>
              <a href="https://barbell.clh365.net" target="_blank" rel="noreferrer">
                <span>barbell.clh365.net — the workout tracker that counts the squat sets</span>
              </a>
            </li>
          </ul>
        </section>
      </div>
    </main>
  );
}
