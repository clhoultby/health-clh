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
  claim: string;
  why: string[];
  evidence: { label: string; url: string }[];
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
    kit: 'Home upper-arm cuff, about £20. Wrist cuffs are less reliable.',
    decimals: 0,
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
    levers: ['crucifers', 'zone2', 'steps', 'sleep', 'cyclic-sighing', 'olive-oil'],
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
    // NHS / NICE thresholds for men. See the caveat: these shift by ethnicity.
    bands: [
      { upTo: 93.9, label: 'Low risk', tone: 'good' },
      { upTo: 101.9, label: 'Increased risk', tone: 'watch' },
      { upTo: null, label: 'High risk', tone: 'alert' },
    ],
    claim: 'Central fat predicts cardiometabolic risk better than weight does, and it moves first.',
    why: [
      'Waist measures the fat that matters — the abdominal kind — in a way weight and BMI cannot. Two people at the same weight can sit in different risk categories entirely.',
      'It also responds earlier and more legibly than the scale. Body composition can shift usefully for weeks while weight sits still.',
      'NICE recommends using it alongside BMI precisely because BMI alone cannot see fat distribution.',
    ],
    evidence: [
      {
        label: 'NICE / NHS — waist circumference thresholds and health risk',
        url: 'https://www.nice.org.uk/guidance/ng246',
      },
    ],
    levers: ['steps', 'protein', 'zone2', 'squat'],
    caveat:
      'These bands are for men of white European background. For men of South Asian, Chinese, Japanese or African Caribbean background the thresholds are roughly 4 cm lower, so 90 cm rather than 94. Measure the same way every time — technique moves this number more than a fortnight of effort does.',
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
    id: 'grip',
    name: 'Grip strength',
    short: 'Grip',
    unit: 'kg',
    better: 'higher',
    convert: 'mass',
    how: 'Seated, elbow at 90°, upper arm against your side. Squeeze hard for about three seconds. Best of three on your dominant hand, same hand every time.',
    kit: 'Hand dynamometer, about £15.',
    decimals: 1,
    claim: 'In 139,691 people, grip strength predicted death better than systolic blood pressure did.',
    why: [
      'The PURE study followed 139,691 people across seventeen countries. Each 5 kg decline in grip strength was associated with a 16% higher risk of death from any cause and 17% higher cardiovascular death — and grip outperformed systolic blood pressure as a predictor of mortality (HR 1.37 against 1.15).',
      'It is a proxy for whole-body strength and muscle mass, which is what actually determines whether your seventies involve stairs. Fifteen pounds and ten seconds a month is an absurd amount of signal for the cost.',
    ],
    evidence: [
      {
        label: 'Leong et al., Lancet 2015 — PURE: prognostic value of grip strength, n = 139,691',
        url: 'https://pubmed.ncbi.nlm.nih.gov/25982160/',
      },
    ],
    levers: ['squat', 'protein', 'creatine'],
    caveat:
      'Deliberately banded-free: population norms vary enough by device, age and country that I would rather show you your own direction than invent a cutoff. What the evidence supports is the gradient — 5 kg matters — not a line you pass. Dynamometers also disagree with each other, so compare only against your own earlier readings on the same device.',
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
    levers: ['steps', 'protein', 'zone2'],
    caveat:
      'A single morning is mostly water, salt and what you ate yesterday — swings of a kilo mean nothing. Read the line, never the dot. And weight falling is not automatically good: losing it without protein and resistance training costs muscle you will want later.',
  },
];

export const MARKER_BY_ID = new Map(MARKERS.map((m) => [m.id, m]));

/** The band a value falls in, or null for markers that have none. */
export function bandFor(marker: Marker, value: number): Band | null {
  if (!marker.bands) return null;
  return marker.bands.find((b) => b.upTo === null || value <= b.upTo) ?? null;
}

/** Markers this pick is listed as a lever for. */
export function markersMovedBy(pickId: string): Marker[] {
  return MARKERS.filter((m) => m.levers.includes(pickId));
}
