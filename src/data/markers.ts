// What you measure, what the number means, and which picks move it.
//
// The picks answer "which item is best", a question almost nobody has studied
// head to head. Markers answer "where are you now", which is a question with
// an actual answer -- and which turns the picks from a ranking into a response.

export const MARKERS_REVIEWED = '2026-12-28';

export type Tone = 'good' | 'ok' | 'watch' | 'alert';

/**
 * A band runs up to and including `upTo`; the last band has `upTo: null` and
 * catches everything above. Always ascending by value, whichever direction is
 * better -- the tones carry that, not the order.
 */
export type Band = { upTo: number | null; label: string; tone: Tone };

export type Marker = {
  id: string;
  name: string;
  short: string;
  unit: string;
  /** Which way is progress. Used to read the trend, not to order the bands. */
  better: 'lower' | 'higher';
  /** Only mass and length convert between metric and imperial. */
  convert?: 'mass' | 'length';
  how: string;
  kit: string;
  decimals: number;
  /**
   * Absent where published reference ranges for this person don't exist or
   * I couldn't verify them. A trend without invented cutoffs beats a cutoff
   * I made up.
   */
  bands?: Band[];
  /** Better bands, once height is known. Overrides `bands` when it is. */
  withHeight?: (heightCm: number) => Band[];
  /** Roughly how often this is worth re-measuring, in days. */
  cadence: number;
  claim: string;
  why: string[];
  evidence: { label: string; url: string }[];
  /** Also show this as a multiple of another marker, where that means more. */
  relativeTo?: { markerId: string; noun: string };
  /** Pick ids that move this marker, strongest first. */
  levers: string[];
  /** What the number doesn't tell you, and who these bands are not for. */
  caveat: string;
};

export const MARKERS: Marker[] = [
  {
    id: 'bp',
    name: 'Blood pressure',
    short: 'BP',
    unit: 'mmHg',
    better: 'lower',
    how: 'Seated, back supported, feet flat, arm at heart height. Morning, before coffee. Rest five minutes first, take two readings a minute apart and record the second. Record the systolic — the top, larger number.',
    kit: 'The upper-arm cuff you already have. If it is a wrist one, those read less reliably.',
    decimals: 0,
    cadence: 7,
    // NICE NG136 home-monitoring thresholds. These are LOWER than the clinic
    // numbers most people quote: home 135/85 confirms what clinic 140/90
    // suggests, because clinic readings run high.
    bands: [
      { upTo: 119, label: 'Optimal', tone: 'good' },
      { upTo: 134, label: 'Normal', tone: 'ok' },
      { upTo: 149, label: 'Stage 1 — see a GP', tone: 'watch' },
      { upTo: null, label: 'Stage 2 — see a GP', tone: 'alert' },
    ],
    claim: 'The highest-leverage number you can measure at home without a GP, a needle or anyone’s permission.',
    why: [
      'High blood pressure is one of the largest modifiable risk factors there is, and it has no symptoms until something has already gone wrong. It is also the one major risk marker you can measure yourself, this week, for about twenty pounds.',
      'The thresholds here are NICE’s home-monitoring ones, which are lower than the clinic numbers most people have heard. Hypertension is confirmed at 135/85 on home monitoring, against 140/90 in a clinic, because clinic readings run high. Using the clinic numbers on a home cuff would let real hypertension read as normal.',
      'The 2024 Lancet Commission puts hypertension among its fourteen modifiable dementia risk factors as well, which is a second reason to care about it in your thirties rather than your sixties.',
    ],
    evidence: [
      {
        label: 'NICE NG136 — hypertension in adults: diagnosis and management',
        url: 'https://www.nice.org.uk/guidance/ng136/chapter/recommendations',
      },
      {
        label: 'Livingston et al., Lancet 2024 — dementia prevention: 14 modifiable risk factors',
        url: 'https://www.thelancet.com/commissions-do/dementia-prevention-intervention-and-care',
      },
    ],
    levers: ['crucifers', 'zone2', 'steps', 'upf', 'sleep', 'cyclic-sighing', 'olive-oil'],
    caveat:
      'One reading means nothing — blood pressure swings with stress, caffeine, a full bladder and the measurement itself. A week of mornings means something. This is not a diagnosis: if readings sit above 135 systolic, that is a conversation with a GP, not a cue to buy more beetroot. Anything at or above 180 systolic needs same-day medical advice.',
  },
  {
    id: 'waist',
    name: 'Waist',
    short: 'Waist',
    unit: 'cm',
    better: 'lower',
    convert: 'length',
    how: 'Bare skin, midway between the bottom rib and the top of the hip bone, after breathing out normally. Not pulled tight, and not where your trousers sit.',
    kit: 'A tape measure.',
    decimals: 1,
    cadence: 28,
    // Absolute NHS / NICE thresholds for men, used only until a height is
    // entered. See the caveat: these shift by ethnicity.
    bands: [
      { upTo: 93.9, label: 'Low risk', tone: 'good' },
      { upTo: 101.9, label: 'Increased risk', tone: 'watch' },
      { upTo: null, label: 'High risk', tone: 'alert' },
    ],
    // NICE NG246's preferred measure: waist under half your height.
    withHeight: (cm) => [
      { upTo: cm * 0.5 - 0.05, label: 'Healthy', tone: 'good' },
      { upTo: cm * 0.6 - 0.05, label: 'Increased central adiposity', tone: 'watch' },
      { upTo: null, label: 'High central adiposity', tone: 'alert' },
    ],
    claim: 'Central fat predicts cardiometabolic risk better than weight does, and it moves first.',
    why: [
      'Waist measures the fat that matters — the abdominal kind — in a way weight and BMI cannot. Two people at the same weight can sit in different risk categories entirely.',
      'Once a height is entered, this card switches to waist-to-height ratio, which is what NICE actually prefers: measure waist in anyone under BMI 35 so the ratio can be calculated. Ashwell’s meta-analysis of around 300,000 adults found it significantly better than waist circumference alone for diabetes, hypertension and cardiovascular disease, and about 9% better than BMI.',
      'The rule is memorable enough to need no app: keep your waist to less than half your height.',
      'It also responds earlier and more legibly than the scale. Body composition can shift usefully for weeks while weight sits still.',
    ],
    evidence: [
      {
        label: 'NICE NG246 — identifying and assessing central adiposity (waist-to-height ratio)',
        url: 'https://www.nice.org.uk/guidance/ng246/chapter/Identifying-and-assessing-overweight-obesity-and-central-adiposity',
      },
      {
        label: 'Ashwell et al., Obesity Reviews 2012 — waist-to-height ratio beats waist and BMI, ~300,000 adults',
        url: 'https://onlinelibrary.wiley.com/doi/abs/10.1111/j.1467-789X.2011.00952.x',
      },
    ],
    levers: ['upf', 'steps', 'protein', 'sleep', 'zone2', 'squat'],
    caveat:
      'Without a height this falls back to absolute thresholds for men of white European background — the right set for you, and about 4 cm lower for men of South Asian, Chinese, Japanese or African Caribbean background. The ratio is the better measure, so enter a height. Either way, measure the same way every time: technique moves this number more than a fortnight of effort does.',
  },
  {
    id: 'rhr',
    name: 'Resting heart rate',
    short: 'RHR',
    unit: 'bpm',
    better: 'lower',
    how: 'First thing, still in bed, before sitting up. A watch or ring records it nightly; otherwise count beats for 30 seconds and double it.',
    kit: 'Free. A phone, a watch, or two fingers and a clock.',
    decimals: 0,
    cadence: 7,
    bands: [
      { upTo: 59, label: 'Low', tone: 'good' },
      { upTo: 69, label: 'Typical', tone: 'good' },
      { upTo: 79, label: 'Upper', tone: 'ok' },
      { upTo: null, label: 'Elevated', tone: 'watch' },
    ],
    claim: 'For men, every 10 bpm higher is associated with around 22% greater all-cause mortality risk.',
    why: [
      'Resting heart rate is the cheapest proxy for cardiovascular fitness there is, and it responds to training within weeks rather than months — which makes it the marker most likely to tell you that Zone 2 is working before anything else does.',
      'In general populations without heart disease or rate-lowering medication, elevated resting heart rate is an independent risk marker for all-cause mortality. Around 80 bpm is the cut-off that repeatedly separates higher risk in cohort studies.',
    ],
    evidence: [
      {
        label: 'Resting heart rate as an independent predictor of all-cause mortality in the middle-aged general population',
        url: 'https://link.springer.com/article/10.1007/s00392-015-0956-7',
      },
      {
        label: 'Resting heart rate versus hypertension as predictors of all-cause mortality in 692,217 adults',
        url: 'https://pubmed.ncbi.nlm.nih.gov/39894380/',
      },
    ],
    levers: ['zone2', 'sleep', 'steps'],
    caveat:
      'Noisy. Alcohol, illness, a late meal, a bad night or a stressful week all push it up by several beats, and a chest strap reads differently from a wrist. Only the multi-week direction is worth reading. It is also observational: a lower rate marks fitness rather than causing longevity.',
  },
  {
    id: 'vo2max',
    name: 'VO₂max',
    short: 'VO₂max',
    unit: 'ml/kg/min',
    better: 'higher',
    how: 'Easiest from a watch that estimates it. Otherwise the Cooper test: run as far as you can in 12 minutes on a flat course, then VO₂max ≈ (distance in metres − 504.9) ÷ 44.73.',
    kit: 'Free, if you have a watch or a running track and 12 unpleasant minutes.',
    decimals: 1,
    cadence: 90,
    // Cooper Institute / ACSM norms, men aged 30-39. See the caveat.
    bands: [
      { upTo: 33.9, label: 'Poor', tone: 'alert' },
      { upTo: 39.7, label: 'Fair', tone: 'watch' },
      { upTo: 45.0, label: 'Average', tone: 'ok' },
      { upTo: 51.5, label: 'Good', tone: 'good' },
      { upTo: null, label: 'Excellent', tone: 'good' },
    ],
    claim: 'Across 122,007 treadmill tests, the fittest had a fifth the death rate of the least fit — with no upper limit found.',
    why: [
      'Cardiorespiratory fitness carries the largest association with staying alive of anything measurable here. Mandsager’s cohort found no ceiling: the benefit kept accruing into the top few per cent, and still held in people over 70 and people with hypertension.',
      'It is also slow. Expect months, not weeks — which is exactly why resting heart rate sits alongside it as the faster-moving proxy.',
    ],
    evidence: [
      {
        label: 'Mandsager et al., JAMA Netw Open 2018 — cardiorespiratory fitness and long-term mortality, n = 122,007',
        url: 'https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2707428',
      },
      {
        label: 'Cooper Institute norms, via ACSM Guidelines for Exercise Testing and Prescription',
        url: 'https://www.acsm.org/education-resources/books/guidelines-exercise-testing-prescription',
      },
    ],
    levers: ['zone2', 'steps', 'squat'],
    caveat:
      'These bands are for men aged 30–39 and are wrong for anyone else — the same number is Average at 35 and Excellent at 60. A watch estimate is an estimate: it is derived from heart rate and pace, drifts with fit and conditions, and is best read as a trend in one device rather than a true value.',
  },
  {
    id: 'squat5rm',
    name: 'Squat strength',
    short: 'Squat',
    unit: 'kg',
    better: 'higher',
    convert: 'mass',
    relativeTo: { markerId: 'weight', noun: 'bodyweight' },
    how: 'The heaviest you squatted for a set of five, to depth, with all five reps made. Record it after a session you actually completed — not a session you nearly completed.',
    kit: 'A barbell. barbell.clh365.net already logs this, so it is a copy-across rather than a new measurement.',
    decimals: 1,
    cadence: 28,
    claim: 'Strength training is associated with 10–17% lower risk of death, cardiovascular disease, cancer and diabetes — at 30–60 minutes a week.',
    why: [
      'This replaces grip strength, which was a proxy for whole-body strength measured in a way that had nothing to do with your training. A squat number moves when the squat pick is working and stalls when it is not, which is the entire point of measuring anything here.',
      'Momma’s 2022 review pooled sixteen cohorts: muscle-strengthening activity was associated with 10–17% lower risk of all-cause mortality, cardiovascular disease, total cancer, diabetes and lung cancer, peaking at just 30–60 minutes a week.',
      'Relative strength is the number that travels. Shown against your bodyweight, the same squat improves when you get stronger and improves again when you get lighter — which is the direction of travel either way.',
    ],
    evidence: [
      {
        label: 'Momma et al., Br J Sports Med 2022 — muscle-strengthening activities and mortality: 16 cohort studies',
        url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9209691/',
      },
      {
        label: 'Yang et al., JAMA Netw Open 2019 — push-up capacity and cardiovascular events, n = 1,104',
        url: 'https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2724778',
      },
    ],
    levers: ['squat', 'protein', 'creatine'],
    caveat:
      'Deliberately unbanded, and the reason is worth being straight about: there is good evidence that strength training lowers mortality, and no evidence at all attaching a specific barbell number to an outcome. The bodyweight multiples you see quoted in gyms are convention, not epidemiology. If you want a strength-ish test that does have a hard endpoint behind it, push-up capacity is the one — 1,104 men, and those managing more than 40 had far fewer cardiovascular events over ten years than those under 10. It is upper-body endurance rather than strength, which is why it is a footnote here and not the marker.',
  },
  {
    id: 'weight',
    name: 'Weight',
    short: 'Weight',
    unit: 'kg',
    better: 'lower',
    convert: 'mass',
    how: 'Same scales, same time, first thing, after the loo, before breakfast. Daily — the noise is the point, and the average handles it.',
    kit: 'Scales you already own.',
    decimals: 1,
    cadence: 1,
    claim: 'On its own it means little. As a seven-day average next to your waist, it means something.',
    why: [
      'Weight has no bands here on purpose. Without height it is uninterpretable, with height it is BMI, and BMI cannot see the difference between muscle and abdominal fat — which is the difference that matters.',
      'What it is good for is resolution. Waist moves slowly and gets measured monthly; weight gets measured daily, and a seven-day average will show a change weeks before the tape does.',
      'Self-monitoring of weight is, awkwardly for the rest of this site, among the better-evidenced behavioural interventions in the whole field.',
    ],
    evidence: [
      {
        label: 'NICE / NHS — waist circumference and BMI used together, not alone',
        url: 'https://www.nice.org.uk/guidance/ng246',
      },
    ],
    levers: ['upf', 'steps', 'protein', 'zone2', 'sleep'],
    caveat:
      'A single morning is mostly water, salt and what you ate yesterday — swings of a kilo mean nothing. Read the line, never the dot. And weight falling is not automatically good: losing it without protein and resistance training costs muscle you will want later.',
  },
];

export const MARKER_BY_ID = new Map(MARKERS.map((m) => [m.id, m]));

/** The bands in force: the height-aware ones when a height is known. */
export function bandsOf(marker: Marker, heightCm: number | null): Band[] | undefined {
  if (heightCm && marker.withHeight) return marker.withHeight(heightCm);
  return marker.bands;
}

/**
 * Which band a value falls in, by position.
 *
 * Position rather than the band object itself, because `withHeight` builds a
 * fresh array of fresh objects on every call -- so a band from one call is
 * never `===` a band from another, and comparing them by identity silently
 * fails to match. Callers that need to mark the current band must compare
 * indices against the same array they are rendering.
 */
export function bandIndex(bands: Band[], value: number): number {
  return bands.findIndex((b) => b.upTo === null || value <= b.upTo);
}

/** The band a value falls in, or null for markers that have none. */
export function bandFor(marker: Marker, value: number, heightCm: number | null = null): Band | null {
  const bands = bandsOf(marker, heightCm);
  if (!bands) return null;
  return bands[bandIndex(bands, value)] ?? null;
}

/** How far a reading is from the next band in the better direction. */
export type NextBand = { band: Band; target: number; distance: number };

/**
 * The next band up, and how far away it is.
 *
 * A long climb is demoralising when all you are shown is the band you are in:
 * a waist 20 cm from healthy may be 2 cm from leaving the worst band, and the
 * near milestone is the one worth knowing. Returns null in the best band,
 * where there is nothing left to reach for.
 */
export function nextBand(
  marker: Marker,
  value: number,
  heightCm: number | null = null,
): NextBand | null {
  const bands = bandsOf(marker, heightCm);
  if (!bands) return null;

  const i = bandIndex(bands, value);
  if (i < 0) return null;

  if (marker.better === 'lower') {
    // Bands ascend, so the better one sits below and its ceiling is the target.
    if (i === 0) return null;
    const target = bands[i - 1].upTo as number;
    return { band: bands[i - 1], target, distance: value - target };
  }

  // Higher is better: clear the ceiling of the band you are in.
  if (i >= bands.length - 1) return null;
  const target = bands[i].upTo as number;
  return { band: bands[i + 1], target, distance: target - value };
}

/** Markers this pick is listed as a lever for. */
export function markersMovedBy(pickId: string): Marker[] {
  return MARKERS.filter((m) => m.levers.includes(pickId));
}
