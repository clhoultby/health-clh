import { GradeChip, Masthead, SiteFooter } from '../components';
import { PICKS } from '../data/picks';
import { Link } from '../router';

export function PicksView() {
  return (
    <main className="page">
      <Masthead
        title="The picks"
        sub="One per category. Each card names the study it rests on, and what would change it."
      />

      <div className="stack">
        {PICKS.map((pick) => (
          <Link key={pick.id} to={`/picks/${pick.id}`} className="card pick-link">
            <div className="row between">
              <span className="eyebrow">{pick.category}</span>
              <GradeChip grade={pick.grade} />
            </div>
            <h2>{pick.name}</h2>
            <p className="claim">{pick.claim}</p>
          </Link>
        ))}
      </div>

      <SiteFooter />
    </main>
  );
}
