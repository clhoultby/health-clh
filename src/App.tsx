import { BY_ID } from './data/picks';
import { isoDate } from './lib/streak';
import { useLog } from './lib/storage';
import { useSettings } from './lib/settings';
import { useBody } from './lib/body';
import { Link, usePath } from './router';
import { AboutView } from './views/About';
import { OnboardingView } from './views/Onboarding';
import { BodyView } from './views/Body';
import { PickView } from './views/Pick';
import { PicksView } from './views/Picks';
import { ProgressView } from './views/Progress';
import { TodayView } from './views/Today';

const TABS: [string, string][] = [
  ['/', 'Today'],
  ['/picks', 'Picks'],
  ['/body', 'Body'],
  ['/progress', 'Progress'],
  ['/about', 'Method'],
];

export function App() {
  const path = usePath();
  const { log, toggle, clear } = useLog();
  const { settings, start, setGoal, setUnits, activate, reset } = useSettings();
  const { body, record, clearBody } = useBody();

  // Read the date once per render rather than per card, so a checklist
  // can't straddle midnight halfway down the page.
  const today = isoDate();

  function clearAll() {
    clear();
    reset();
  }

  const pickId = path.startsWith('/picks/') ? path.slice('/picks/'.length) : null;
  const pick = pickId ? BY_ID.get(pickId) : undefined;

  // Until three picks are chosen there is nothing to show but the choosing.
  // The reference side of the site stays reachable, so you can read first.
  const reading = path === '/about' || path.startsWith('/picks');
  if (!settings.onboarded && !reading) return <OnboardingView onStart={start} />;

  return (
    <>
      {pickId ? (
        pick ? (
          <PickView
            pick={pick}
            log={log}
            settings={settings}
            today={today}
            onToggle={() => toggle(pick.id)}
            onActivate={() => activate(pick.id)}
          />
        ) : (
          <NotFound />
        )
      ) : path === '/picks' ? (
        <PicksView
          log={log}
          settings={settings}
          today={today}
          onActivate={activate}
          onGoal={setGoal}
        />
      ) : path === '/body' ? (
        <BodyView
          body={body}
          today={today}
          units={settings.units}
          onRecord={record}
          onUnits={setUnits}
          onClear={clearBody}
        />
      ) : path === '/progress' ? (
        <ProgressView log={log} settings={settings} today={today} onClear={clearAll} />
      ) : path === '/about' ? (
        <AboutView />
      ) : path === '/' ? (
        <TodayView log={log} settings={settings} today={today} onToggle={toggle} />
      ) : (
        <NotFound />
      )}

      <TabBar path={path} />
    </>
  );
}

function NotFound() {
  return (
    <main className="page stack">
      <h1>Nothing here</h1>
      <p className="prose muted">That page does not exist.</p>
      <Link to="/" className="btn" style={{ textDecoration: 'none', textAlign: 'center' }}>
        Back to today
      </Link>
    </main>
  );
}

function TabBar({ path }: { path: string }) {
  return (
    <nav className="tabbar">
      {TABS.map(([to, label]) => {
        const active = to === '/' ? path === '/' : path.startsWith(to);
        return (
          <Link key={to} to={to} className={active ? 'active' : ''}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
