import { BY_ID } from './data/picks';
import { isoDate } from './lib/streak';
import { useLog } from './lib/storage';
import { Link, usePath } from './router';
import { AboutView } from './views/About';
import { PickView } from './views/Pick';
import { PicksView } from './views/Picks';
import { ProgressView } from './views/Progress';
import { TodayView } from './views/Today';

const TABS: [string, string][] = [
  ['/', 'Today'],
  ['/picks', 'The picks'],
  ['/progress', 'Progress'],
  ['/about', 'Method'],
];

export function App() {
  const path = usePath();
  const { log, toggle, clear } = useLog();

  // Read the date once per render rather than per card, so a checklist
  // can't straddle midnight halfway down the page.
  const today = isoDate();

  const pickId = path.startsWith('/picks/') ? path.slice('/picks/'.length) : null;
  const pick = pickId ? BY_ID.get(pickId) : undefined;

  return (
    <>
      {pickId ? (
        pick ? (
          <PickView pick={pick} log={log} today={today} onToggle={() => toggle(pick.id)} />
        ) : (
          <NotFound />
        )
      ) : path === '/picks' ? (
        <PicksView />
      ) : path === '/progress' ? (
        <ProgressView log={log} today={today} onClear={clear} />
      ) : path === '/about' ? (
        <AboutView />
      ) : path === '/' ? (
        <TodayView log={log} today={today} onToggle={toggle} />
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
