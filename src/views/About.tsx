import { GradeChip, Masthead } from '../components';
import { GRADES, PICKS, REVIEWED, type Grade } from '../data/picks';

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
            In this browser, and nowhere else. There is no account, no server and nothing to sign in
            to — which also means clearing your browser data, or switching to another device, loses
            the history. That trade was deliberate: no account is a lower barrier than a good one.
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
