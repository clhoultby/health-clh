import { BY_ID } from './data/picks';
import { MARKER_BY_ID } from './data/markers';
import { GOALS, type Goal } from './data/picks';
import { assess, hasVerdict, rankByRead } from './lib/assess';
import { isoDate } from './lib/streak';
import { useLog } from './lib/storage';
import { useSettings } from './lib/settings';
import { useReadings } from './lib/readings';
import { Link, usePath } from './router';
import { OnboardingView } from './views/Onboarding';
import { MarkersView } from './views/Markers';
import { MarkerView } from './views/Marker';
import { PickView } from './views/Pick';
import { PicksView } from './views/Picks';
import { ProgressView } from './views/Progress';
import { TodayView } from './views/Today';

const TABS: [string, string][] = [
  ['/', 'Today'],
  ['/markers', 'Measure'],
  ['/progress', 'Progress'],
  ['/picks', 'Picks'],
];

/** `/today` was the checklist before it moved to the root. Keep it working. */
const TODAY_PATHS = ['/', '/today'];

export function App() {
  const path = usePath();
  const { log, toggle, clear } = useLog();
  const { settings, start, setGoal, setUnits, setHeight, activate, swap, dismiss, reset } =
    useSettings();
  const { readings, record, clearReadings } = useReadings();

  // Read the date once per render rather than per card, so a checklist
  // can't straddle midnight halfway down the page.
  const today = isoDate();

  function clearAll() {
    clear();
    reset();
  }

  const pickId = path.startsWith('/picks/') ? path.slice('/picks/'.length) : null;
  const pick = pickId ? BY_ID.get(pickId) : undefined;

  const markerId = path.startsWith('/markers/') ? path.slice('/markers/'.length) : null;
  const marker = markerId ? MARKER_BY_ID.get(markerId) : undefined;

  // The read drives which picks get suggested, so a pick is proposed because
  // of a number of yours rather than a goal picked from three options.
  const flags = assess(readings, today, settings.heightCm);
  const fromRead = hasVerdict(flags);
  const rankFor = (goal: Goal) => rankByRead(flags, GOALS[goal].order);

  // Until three picks are chosen there is nothing to show but the choosing.
  // The reference side of the site stays reachable, so you can read first.
  // The reference side stays readable before onboarding; the personal side
  // has nothing to show until three picks are chosen.
  const reading = path.startsWith('/picks') || path.startsWith('/markers');
  const needsOnboarding =
    !settings.onboarded && (TODAY_PATHS.includes(path) || path === '/progress');
  if (needsOnboarding && !reading)
    return <OnboardingView rankFor={rankFor} fromRead={fromRead} onStart={start} />;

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
          recommended={fromRead ? rankFor(settings.goal ?? 'longevity') : null}
        />
      ) : markerId ? (
        marker ? (
          <MarkerView
            marker={marker}
            readings={readings}
            settings={settings}
            today={today}
            units={settings.units}
            onRecord={record}
          />
        ) : (
          <NotFound />
        )
      ) : path === '/markers' ? (
        <MarkersView
          readings={readings}
          today={today}
          units={settings.units}
          heightCm={settings.heightCm}
          onRecord={record}
          onUnits={setUnits}
          onHeight={setHeight}
          onClear={clearReadings}
          settings={settings}
          log={log}
          onActivate={activate}
          onSwap={swap}
          onDismiss={dismiss}
        />
      ) : path === '/progress' ? (
        <ProgressView log={log} settings={settings} today={today} onClear={clearAll} />
      ) : TODAY_PATHS.includes(path) ? (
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
        const active = to === '/' ? TODAY_PATHS.includes(path) : path.startsWith(to);
        return (
          <Link key={to} to={to} className={active ? 'active' : ''}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
