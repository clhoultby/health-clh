// Every claim here is tied to a named study. If you change a pick, change the
// evidence with it -- and update REVIEWED below so the site shows its age.

export const REVIEWED = '2026-12-28';

/** How much weight the evidence behind a pick actually carries. */
export type Grade = 'strong' | 'moderate' | 'emerging';

export const GRADES: Record<Grade, { label: string; blurb: string }> = {
  strong: {
    label: 'Strong',
    blurb: 'Many randomised trials, pooled, pointing the same way.',
  },
  moderate: {
    label: 'Moderate',
    blurb: 'Large cohorts, or a few trials — real, but shakier.',
  },
  emerging: {
    label: 'Emerging',
    blurb: 'One trial, or a surrogate endpoint. Hold it loosely.',
  },
};

/** Daily habits get a streak; weekly ones get a count against a target. */
export type Target = { per: 'day' } | { per: 'week'; times: number };

export type Pick = {
  /** Slug. Also the key this habit is logged under in the browser. */
  id: string;
  category: string;
  name: string;
  /** Short label for the checklist, where space is tight. */
  habit: string;
  dose: string;
  /** Dose trimmed to fit the checklist row. */
  doseShort: string;
  target: Target;
  grade: Grade;
  /** The single most useful number, in one sentence. */
  claim: string;
  why: string[];
  evidence: { label: string; url: string }[];
  runnersUp: { name: string; note: string }[];
  /** What would make this pick wrong. Every pick has one. */
  changeMyMind: string;
};

export const PICKS: Pick[] = [
  {
    id: 'blueberries',
    category: 'Fruit',
    name: 'Blueberries',
    habit: 'Blueberries',
    dose: 'A third of a cup to a cup a day (50–150 mg anthocyanins)',
    doseShort: 'A third of a cup',
    target: { per: 'day' },
    grade: 'moderate',
    claim: 'Higher anthocyanin intake tracks with 26% less cardiovascular disease across 18 cohorts.',
    why: [
      'Fruit as a category is well evidenced; the only question is which one earns a daily slot. Blueberries win on anthocyanin density — the flavonoid subclass with the most consistent cardiometabolic signal — at a dose you can actually eat every day.',
      'A 2026 review in the American Journal of Clinical Nutrition pooled randomised trials with 18 prospective cohorts of healthy participants. Higher habitual anthocyanin intake was associated with 26% lower cardiovascular disease risk, 18% lower myocardial infarction, 11% lower type 2 diabetes, 9% lower cardiovascular mortality and 8% lower hypertension.',
      'The trials behind it mostly used around 50 mg of anthocyanins a day — about a third of a cup. A full cup carries roughly 150 mg. Frozen is equivalent, cheaper, and the reason this is realistic in February.',
    ],
    evidence: [
      {
        label: 'Cassidy et al., Am J Clin Nutr 2026 — anthocyanins and cardiometabolic health: RCTs + 18 cohorts',
        url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13494092/',
      },
      {
        label: 'Anthocyanins and anthocyanin-rich berries: 44 RCTs and 15 prospective cohorts',
        url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8714924/',
      },
    ],
    runnersUp: [
      { name: 'Blackcurrants, blackberries', note: 'More anthocyanin per gram. Far less studied.' },
      { name: 'Apples', note: 'Fibre plus flavonols, and strong cohort data. Cheap and boring, which helps.' },
      { name: 'Citrus', note: 'Different flavonoid class, decent evidence, more sugar per bite.' },
    ],
    changeMyMind:
      'The cohort half is observational, and people who eat berries daily do a lot of other things right. If a large trial with hard endpoints came back null, this would collapse back to "eat whatever fruit you will actually eat".',
  },
  {
    id: 'crucifers',
    category: 'Vegetable',
    name: 'Broccoli and its cruciferous cousins',
    habit: 'Crucifers',
    dose: 'Two servings — about 150 g — a day',
    doseShort: '2 servings',
    target: { per: 'day' },
    grade: 'moderate',
    claim: 'A crossover trial found cruciferous vegetables lowered blood pressure where root and squash vegetables did not.',
    why: [
      'Almost all vegetable evidence is observational, which makes every vegetable look good. Crucifers get the slot because somebody ran the randomised trial.',
      'The VESSEL study put adults with mildly elevated blood pressure through a crossover of cruciferous versus root and squash vegetables. Blood pressure fell on the cruciferous arm and not the control arm — the same total vegetable intake, a different family.',
      'Dose-response meta-analyses of prospective cohorts point the same way, with cruciferous intake inversely associated with cardiovascular disease.',
    ],
    evidence: [
      {
        label: 'VESSEL study — cruciferous vegetables lower blood pressure: randomised controlled crossover trial',
        url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11367748/',
      },
      {
        label: 'Green leafy vegetables and cardiovascular disease risk: systematic review and meta-analysis',
        url: 'https://www.mdpi.com/2304-8158/15/15/2678',
      },
    ],
    runnersUp: [
      {
        name: 'Leafy greens',
        note: 'The nitrate story is appealing, but a 5-week trial of 300 mg nitrate a day from leafy greens did not move blood pressure. Second place on a technicality.',
      },
      { name: 'Brussels sprouts, cabbage, rocket', note: 'Same family, same compounds. Rotate them in.' },
      {
        name: 'Broccoli sprouts',
        note: 'Ten to a hundred times the sulforaphane precursor — and almost no outcome data at all.',
      },
    ],
    changeMyMind:
      'VESSEL is one small crossover trial. "Eat more vegetables, any vegetables" remains the better-evidenced instruction; crucifers only win the tie-break.',
  },
  {
    id: 'protein',
    category: 'Protein',
    name: 'Whey protein — on top of 1.6 g/kg total',
    habit: 'Protein target',
    dose: 'Hit ~1.6 g/kg a day; 20–40 g of whey to close the gap',
    doseShort: '~1.6 g/kg',
    target: { per: 'day' },
    grade: 'strong',
    claim: '49 trials, 1,863 people: protein supplementation adds muscle and strength on top of training — up to about 1.6 g/kg a day.',
    why: [
      'The honest answer to "top protein" is a number, not a food. Morton\'s 2018 meta-analysis in the British Journal of Sports Medicine pooled 49 studies and 1,863 participants: protein supplementation significantly improved both strength and fat-free mass during prolonged resistance training, and the meta-regression found no further gains in fat-free mass beyond a total intake of about 1.62 g/kg a day.',
      'Whey takes the slot because it is the cheapest and fastest way to reach that number, and because it is what most of those trials actually used. The effect shrinks with age and is larger in people who already lift.',
      'If you would rather eat than drink, salmon is the best whole food for it — complete protein plus EPA and DHA. The evidence for hitting the number is close to indifferent about the source.',
    ],
    evidence: [
      {
        label: 'Morton et al., Br J Sports Med 2018 — protein supplementation and resistance training: 49 studies, 1,863 participants',
        url: 'https://pubmed.ncbi.nlm.nih.gov/28698222/',
      },
    ],
    runnersUp: [
      { name: 'Salmon', note: 'The best whole-food answer. Protein plus omega-3, and it is a meal.' },
      { name: 'Eggs', note: 'Cheap, complete, and the dietary-cholesterol scare did not survive.' },
      { name: 'Greek yoghurt, soy, tofu', note: 'All fine. The source matters far less than the total.' },
    ],
    changeMyMind:
      'If you already eat 1.6 g/kg from food, a shaker adds nothing measurable. The pick is really the number — whey is just the cheapest route to it.',
  },
  {
    id: 'squat',
    category: 'Strength',
    name: 'Barbell back squat',
    habit: 'Squat session',
    dose: '3×5, two or three times a week',
    doseShort: '3×5',
    target: { per: 'week', times: 3 },
    grade: 'moderate',
    claim: '30–60 minutes of strength work a week is where mortality risk bottoms out — around 15% lower.',
    why: [
      'Momma\'s 2022 review in the British Journal of Sports Medicine pooled 16 cohort studies. Muscle-strengthening activity was associated with 10–17% lower risk of all-cause mortality, cardiovascular disease, total cancer, diabetes and lung cancer. For all-cause mortality specifically — seven studies, 263,058 participants, 42,133 deaths — the association was 15% lower risk.',
      'The dose is the surprising part. Benefit peaked at 30 to 60 minutes a week, with the lowest mortality around 40 minutes, and a J-shaped curve beyond that: no clear further gain past an hour. This is a small, cheap intervention.',
      'The squat earns the single slot on mechanics rather than on a trial: it loads the most muscle per minute through the longest range, and it has the clearest progression model of any lift. If you want the sets counted for you, that is what barbell.clh365.net is for.',
    ],
    evidence: [
      {
        label: 'Momma et al., Br J Sports Med 2022 — muscle-strengthening activities and mortality: 16 cohort studies',
        url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9209691/',
      },
    ],
    runnersUp: [
      { name: 'Deadlift', note: 'More posterior chain per rep, at a much higher fatigue cost.' },
      { name: 'Split squat', note: 'Unilateral, kinder to the back, no barbell needed.' },
      { name: 'Chin-ups', note: 'Nothing above covers pulling. Add them.' },
    ],
    changeMyMind:
      'The mortality data is observational and measured "strength training", not squats. No trial has ever compared individual lifts on hard endpoints, and none ever will. Picking one movement is a judgement about mechanics, not a finding.',
  },
  {
    id: 'creatine',
    category: 'Supplement',
    name: 'Creatine monohydrate',
    habit: 'Creatine',
    dose: '3–5 g a day, every day, no cycling',
    doseShort: '3–5 g',
    target: { per: 'day' },
    grade: 'strong',
    claim: 'The most extensively studied sports supplement there is — and the only one with this weight of evidence behind it.',
    why: [
      'The International Society of Sports Nutrition\'s 2017 position stand is blunt: creatine monohydrate is the most effective ergogenic nutritional supplement available for increasing high-intensity exercise capacity and lean body mass, and the most extensively studied and clinically effective form of creatine.',
      'On safety, the same stand reports supplementation of up to 30 g a day for five years as safe and well tolerated, with no study reporting an adverse or performance-reducing effect.',
      'Dosing is simple: either 0.3 g/kg a day for five to seven days to load and then 3–5 g, or just 3 g a day for 28 days and skip the loading. Buy monohydrate — the fancier forms cost more and are studied less.',
    ],
    evidence: [
      {
        label: 'Kreider et al., J Int Soc Sports Nutr 2017 — ISSN position stand on creatine safety and efficacy',
        url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5469049/',
      },
    ],
    runnersUp: [
      {
        name: 'Vitamin D',
        note: 'Worth it if you are deficient, and not much more. VITAL randomised 25,871 people to 2,000 IU a day and found no reduction in invasive cancer or major cardiovascular events.',
      },
      { name: 'Omega-3', note: 'Reasonable if you do not eat fish. The trial record is mixed at best.' },
      { name: 'Protein powder', note: 'Covered above, and food counts the same.' },
    ],
    changeMyMind:
      'Nothing in the current literature. The open questions are about cognitive and clinical uses, not about whether it works for muscle.',
  },
  {
    id: 'zone2',
    category: 'Cardio',
    name: 'Zone 2 — conversational-pace aerobic work',
    habit: 'Zone 2',
    dose: '150–180 minutes a week, split however suits',
    doseShort: '150 min a week',
    target: { per: 'week', times: 4 },
    grade: 'strong',
    claim: 'Across 122,007 treadmill tests, the fittest had a fifth the death rate of the least fit — with no upper limit of benefit.',
    why: [
      'Mandsager\'s 2018 cohort in JAMA Network Open followed 122,007 consecutive patients after exercise treadmill testing. Cardiorespiratory fitness was inversely associated with all-cause mortality with no observed ceiling: elite performers, the top 2.3%, had an adjusted hazard ratio of 0.20 against the lowest quartile (95% CI 0.16–0.24).',
      'The benefit of elite over merely high fitness still held in people aged 70 or over and in people with hypertension — the groups usually told it is too late to bother.',
      'Zone 2 gets the slot because it is how the base gets built: it is the volume you can accumulate without wrecking recovery or your lifting. Intervals raise the ceiling faster, but you cannot do enough of them.',
    ],
    evidence: [
      {
        label: 'Mandsager et al., JAMA Netw Open 2018 — cardiorespiratory fitness and long-term mortality, n = 122,007',
        url: 'https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2707428',
      },
    ],
    runnersUp: [
      { name: '4×4 intervals', note: 'More VO₂max per session. Pair it with Zone 2, do not replace it.' },
      { name: 'Rucking', note: 'Zone 2 with a loaded pack. Doubles as time outdoors.' },
      { name: 'Cycling, rowing', note: 'Same physiology, less joint cost than running.' },
    ],
    changeMyMind:
      'Observational, and in people referred for a treadmill test in the first place. Reverse causation — sick people test badly — is partly handled but never eliminated. The direction is not in doubt; the effect size probably is inflated.',
  },
  {
    id: 'steps',
    category: 'Movement',
    name: 'Walking, and getting off the chair',
    habit: 'Steps',
    dose: '8,000–10,000 steps a day, and two minutes off the chair every half hour',
    doseShort: '8,000 steps',
    target: { per: 'day' },
    grade: 'moderate',
    claim: 'Mortality falls with every extra thousand steps, down to around 8,000–10,000 a day under 60.',
    why: [
      'Paluch\'s 2022 meta-analysis in Lancet Public Health pooled 15 international cohorts. Risk of death fell progressively with more daily steps, levelling off at 6,000–8,000 steps for people aged 60 and over and at 8,000–10,000 for people under 60. There is no threshold you have to cross to start benefiting — the curve falls from wherever you are now.',
      'The second half of the pick is about the sitting itself, and that half is randomised. In a crossover trial of office workers, interrupting a five-hour sitting block with two minutes of light walking every 20 minutes cut the glucose response by 55.5% against sitting unbroken. A meta-analysis of activity breaks finds the same for glucose and insulin.',
      'If you work sitting down, this is the largest untouched lever on the site. It needs no equipment, no gym and no plan. The whole difficulty is standing up the first time.',
    ],
    evidence: [
      {
        label: 'Paluch et al., Lancet Public Health 2022 — daily steps and all-cause mortality: 15 cohorts',
        url: 'https://www.thelancet.com/pdfs/journals/lanpub/PIIS2468-2667(21)00302-9.pdf',
      },
      {
        label: 'Breaking up seated office work with standing or light walking: randomised crossover trial',
        url: 'https://pubmed.ncbi.nlm.nih.gov/28422556/',
      },
      {
        label: 'Interrupting prolonged sitting with activity breaks: systematic review and meta-analysis',
        url: 'https://link.springer.com/article/10.1007/s40279-019-01183-w',
      },
    ],
    runnersUp: [
      { name: 'A standing desk', note: 'Fixes the sitting, not the steps. Light walking beat standing in the trial above.' },
      { name: 'Walking calls', note: 'The cheapest way to find an hour a day if your work is mostly talking.' },
      { name: 'Cycling or walking the commute', note: 'Converts time you were already spending.' },
    ],
    changeMyMind:
      'The step count is observational, and people who walk more are people well enough to walk — reverse causation is doing some of the work. The sitting-break half is properly randomised but measures glucose and insulin, not whether anyone lived longer.',
  },
  {
    id: 'sleep',
    category: 'Sleep',
    name: 'A fixed sleep and wake time',
    habit: 'Sleep window',
    dose: 'The same window every day, within half an hour, weekends included',
    doseShort: 'Same window, ±30 min',
    target: { per: 'day' },
    grade: 'moderate',
    claim: 'In 60,977 people wearing accelerometers, regularity predicted death better than duration did.',
    why: [
      'Windred\'s 2024 analysis in Sleep built a Sleep Regularity Index from more than 10 million hours of accelerometer data across 60,977 UK Biobank participants. Against the least regular fifth, the top four quintiles had 20–48% lower all-cause mortality, 16–39% lower cancer mortality and 22–57% lower cardiometabolic mortality.',
      'Critically, regularity beat duration head to head: nested models with and without sleep duration showed regularity was the stronger predictor.',
      'Everybody optimises hours slept. The data says consistency of timing is the stronger lever, and it is the one you control directly — pick a wake time and defend it.',
      'Duration still does one thing worth knowing about. Tasali randomised 80 adults with overweight who habitually slept under 6.5 hours; coaching them to sleep about an hour longer cut their measured energy intake by 270 kcal a day, with nobody asked to eat less. That is why sleep sits among the levers for waist as well as for its own marker.',
    ],
    evidence: [
      {
        label: 'Windred et al., Sleep 2024 — sleep regularity is a stronger predictor of mortality than sleep duration',
        url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10782501/',
      },
      {
        label: 'Tasali et al., JAMA Intern Med 2022 — sleep extension cut energy intake by 270 kcal/day, randomised, n = 80',
        url: 'https://jamanetwork.com/journals/jamainternalmedicine/fullarticle/2788694',
      },
    ],
    runnersUp: [
      { name: 'Seven to nine hours', note: 'Still matters. Regularity beating duration is not the same as replacing it.' },
      { name: 'Morning daylight', note: 'The cheapest way to make a fixed wake time stick.' },
      { name: 'CBT-I', note: 'If you actually have insomnia, this is the intervention with the trials.' },
    ],
    changeMyMind:
      'Observational, and from a single cohort. Irregular sleep also marks shift work, illness and drinking. But the intervention costs nothing and carries no downside, which is a rare combination.',
  },
  {
    id: 'olive-oil',
    category: 'Fat',
    name: 'Extra virgin olive oil',
    habit: 'Olive oil',
    dose: 'About four tablespoons a day, replacing other fats',
    doseShort: '4 tbsp',
    target: { per: 'day' },
    grade: 'moderate',
    claim: 'PREDIMED randomised 7,447 people: a Mediterranean diet with extra virgin olive oil cut major cardiovascular events by 31%.',
    why: [
      'Estruch\'s 2018 republication in the New England Journal of Medicine is the strongest randomised evidence for any single dietary fat. Against a reduced-fat control diet, the Mediterranean diet with extra virgin olive oil gave a hazard ratio of 0.69 for major cardiovascular events (95% CI 0.53–0.91); the nuts arm gave 0.72 (0.54–0.95). Events ran 3.8% on olive oil, 3.4% on nuts, 4.4% on control.',
      'Participants were given roughly a litre of extra virgin olive oil a week. The dose on this card is what the trial actually used, not a gesture.',
      'Two caveats belong on the card. Participants were at high cardiovascular risk, so the absolute benefit in a healthy 35-year-old is smaller. And the original 2013 paper had randomisation irregularities, which is why the 2018 reanalysis exists at all.',
    ],
    evidence: [
      {
        label: 'Estruch et al., N Engl J Med 2018 — PREDIMED, primary prevention with a Mediterranean diet',
        url: 'https://www.nejm.org/doi/full/10.1056/NEJMoa1800389',
      },
    ],
    runnersUp: [
      { name: 'Walnuts and mixed nuts', note: 'The other winning PREDIMED arm. Statistically this is a tie.' },
      { name: 'Fatty fish', note: 'Different mechanism, and it carries the protein slot too.' },
      { name: 'Avocado', note: 'Similar fat profile, thinner outcome data.' },
    ],
    changeMyMind:
      'The intervention was a diet, not a bottle. Pouring extra virgin olive oil over an otherwise poor diet is not what was tested, and should not be expected to do what was tested.',
  },
  {
    id: 'upf',
    category: 'Processing',
    name: 'Cutting ultra-processed food',
    habit: 'No UPF snacks',
    dose: 'Meals built from whole ingredients. The concrete target: no ultra-processed snacks or drinks in a day.',
    doseShort: 'No UPF snacks',
    target: { per: 'day' },
    grade: 'moderate',
    claim: 'In the only inpatient trial, people ate 508 kcal a day more on an ultra-processed diet — matched for sugar, fat, fibre and macros.',
    why: [
      'This is the only subtractive pick on the site, and that is the point. Everything else here asks you to add something; waist circumference is driven by what you take in, and no amount of blueberries subtracts.',
      'Hall’s 2019 trial is the one that matters. Twenty adults lived on a metabolic ward for four weeks, two of them on an ultra-processed diet and two on an unprocessed one, matched for presented calories, sugar, fat, fibre and macronutrients, both eaten freely. On the ultra-processed diet people ate 508 kcal a day more and gained 0.9 kg; on the unprocessed one they lost 0.9 kg. Nobody was told to eat less.',
      'The cohorts agree on where that lands. In UK Biobank, the highest quartile of ultra-processed intake had a 30% higher risk of developing abdominal obesity specifically.',
      'For anyone who works at a desk the practical target is narrow: the snacks and the drinks. That is where ultra-processed calories accumulate without ever feeling like a meal.',
    ],
    evidence: [
      {
        label: 'Hall et al., Cell Metabolism 2019 — ultra-processed diets cause excess intake: inpatient randomised trial',
        url: 'https://www.cell.com/cell-metabolism/fulltext/S1550-4131(19)30260-8',
      },
      {
        label: 'UK Biobank — ultra-processed food consumption and risk of obesity, prospective cohort',
        url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8137628/',
      },
    ],
    runnersUp: [
      { name: 'Keep it out of the house', note: 'The best-evidenced behavioural lever is friction, not willpower. You cannot graze on what you did not buy.' },
      { name: 'Liquid calories', note: 'A subset of the same problem, and the easiest single thing to cut.' },
      { name: 'Time-restricted eating', note: 'Considered and left out. The TREAT trial found it matched calorie restriction and little more — an eating window is a way to eat less, not a separate mechanism.' },
    ],
    changeMyMind:
      'Hall is twenty people for a fortnight on a metabolic ward, which is as controlled as nutrition gets and as small. "Ultra-processed" is a contested classification — NOVA sweeps up wholemeal bread alongside confectionery — and the cohorts cannot separate the processing from everything else about a diet that contains a lot of it. What survives all that is the mechanism: these foods are easier to eat quickly and in quantity.',
  },
  {
    id: 'oats',
    category: 'Fibre',
    name: 'Oats',
    habit: 'Oats',
    dose: 'About 80 g dry — enough for 3 g of beta-glucan',
    doseShort: '80 g dry',
    target: { per: 'day' },
    grade: 'strong',
    claim: 'At least 3 g of oat beta-glucan a day lowers LDL cholesterol by 0.25 mmol/L, roughly 6%.',
    why: [
      'Oats win on quantification. Pooled randomised trials put oat beta-glucan at 3 g a day or more as reducing LDL cholesterol by 0.25 mmol/L and total cholesterol by 0.30 mmol/L against control; a 58-trial analysis covering 3,974 subjects finds the same for non-HDL cholesterol and apolipoprotein B.',
      'Total fibre matters separately. Reynolds\'s 2019 series in the Lancet pooled 185 prospective studies — nearly 135 million person-years — and 58 trials, graded the evidence for dietary fibre as moderate, and found the greatest risk reduction clustered around 25–29 g a day.',
      'One bowl delivers the beta-glucan dose. Few interventions on this site are that easy to verify.',
    ],
    evidence: [
      {
        label: 'Oat beta-glucan and lipid profiles: systematic review and meta-analysis of RCTs',
        url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9147392/',
      },
      {
        label: 'Reynolds et al., Lancet 2019 — carbohydrate quality and human health: 185 cohorts, 58 trials',
        url: 'https://pubmed.ncbi.nlm.nih.gov/30638909/',
      },
    ],
    runnersUp: [
      { name: 'Legumes', note: 'The most total fibre per serving, with strong cohort data. A close second.' },
      { name: 'Barley', note: 'The same beta-glucan, and nobody eats it.' },
      { name: 'Psyllium', note: 'It works. It is also a supplement, not a food.' },
    ],
    changeMyMind:
      'A 6% LDL reduction is real but modest — roughly a tenth of what a statin does. If your ApoB is genuinely high, this is a floor, not a plan.',
  },
  {
    id: 'full-rom',
    category: 'Mobility',
    name: 'Loaded full range of motion',
    habit: 'Full-range lifting',
    dose: 'Full depth on every rep — it replaces the stretching session',
    doseShort: 'Full depth, every rep',
    target: { per: 'week', times: 3 },
    grade: 'emerging',
    claim: '11 trials, 452 people: strength training through a full range improved range of motion as much as stretching did.',
    why: [
      'Afonso\'s 2021 review in Healthcare pooled 11 studies and 452 participants comparing strength training against stretching for range of motion. Across interventions of 5 and 16 weeks, the two did not differ.',
      'So rather than bolt on a mobility session, take the range from the lifting already on the list: squat to depth, press fully overhead, hold the stretched position at the bottom of every rep.',
      'This is the thinnest evidence base on the site and the pick is deliberately modest because of it. Nobody has shown that extra range prevents injury.',
    ],
    evidence: [
      {
        label: 'Afonso et al., Healthcare 2021 — strength training versus stretching for range of motion: 11 studies, 452 participants',
        url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8067745/',
      },
    ],
    runnersUp: [
      { name: 'Static stretching', note: 'It works. It is just not better, and it costs a separate session.' },
      { name: 'Loaded stretching', note: 'Plausible mechanism, thin data.' },
      { name: 'Yoga', note: 'Fine, if you will keep going. Adherence beats optimality.' },
    ],
    changeMyMind:
      'Small studies against a surrogate outcome. Mobility barely survives contact with the evidence as a category at all — treat this as the least confident pick on the site.',
  },
  {
    id: 'cyclic-sighing',
    category: 'Stress',
    name: 'Cyclic sighing',
    habit: 'Cyclic sighing',
    dose: 'Five minutes a day: double inhale through the nose, long slow exhale through the mouth',
    doseShort: '5 min',
    target: { per: 'day' },
    grade: 'emerging',
    claim: 'In the only head-to-head trial, five minutes a day of cyclic sighing beat mindfulness meditation on mood.',
    why: [
      'Balban\'s 2023 trial in Cell Reports Medicine randomised participants across three five-minute daily breathwork practices and mindfulness meditation for a month. Cyclic sighing produced the largest improvement in positive mood and the largest fall in resting respiratory rate; breathwork as a whole beat mindfulness on daily positive mood.',
      'The comparison is what makes this interesting. Mindfulness has the far larger evidence base — Goyal\'s 2014 review in JAMA Internal Medicine covered 47 trials and 3,320 participants — but found only moderate evidence for anxiety and depression, small effect sizes, and no advantage over active comparators like exercise or drugs. Five minutes of deliberate exhaling beat it directly.',
      'The grade is Emerging for a reason: this is one trial of 114 people, from a lab with a public profile in breathwork.',
    ],
    evidence: [
      {
        label: 'Balban et al., Cell Rep Med 2023 — brief structured respiration practices enhance mood and reduce arousal',
        url: 'https://www.cell.com/cell-reports-medicine/pdf/S2666-3791(22)00474-8.pdf',
      },
      {
        label: 'Goyal et al., JAMA Intern Med 2014 — meditation programmes for psychological stress: 47 trials',
        url: 'https://jamanetwork.com/journals/jamainternalmedicine/fullarticle/1809754',
      },
    ],
    runnersUp: [
      { name: 'Mindfulness meditation', note: '47 trials and modest effects. The safe pick, if you want volume of evidence.' },
      { name: 'Exercise', note: 'Already on this list, and it matched meditation in Goyal.' },
      { name: 'Time outdoors', note: 'Consistent signal, hopeless to blind, so the trials are weak.' },
    ],
    changeMyMind:
      'One trial of 114 people. If it does not replicate, mindfulness takes the slot back on weight of evidence alone.',
  },
];

export const BY_ID = new Map(PICKS.map((p) => [p.id, p]));

// ---------------------------------------------------------------------------
// Goals
//
// The picks are not equal. Which ones carry the weight depends on what you are
// actually trying to do, and saying so is more honest than presenting twelve
// cards of identical size. Each order below is a full ranking of every pick by
// leverage for that goal; the first few are where the effort should go.

export type Goal = 'fatloss' | 'stress' | 'longevity';

/** How many of a goal's ranking count as the high-leverage end. */
export const HIGH_LEVERAGE = 4;

export const GOALS: Record<Goal, { label: string; phrase: string; blurb: string; order: string[] }> = {
  fatloss: {
    phrase: 'losing weight',
    label: 'Lose weight',
    blurb:
      'Sleep and protein first, because they decide whether a deficit is survivable. Steps, because sitting all day is the hole in the bucket.',
    order: [
      'sleep', 'protein', 'upf', 'steps', 'squat', 'zone2', 'oats',
      'crucifers', 'cyclic-sighing', 'creatine', 'olive-oil', 'blueberries', 'full-rom',
    ],
  },
  stress: {
    phrase: 'stress',
    label: 'Be less stressed',
    blurb:
      'The breathing drill is five minutes and aimed straight at it. Everything after that works by making you more robust rather than calmer on the day.',
    order: [
      'cyclic-sighing', 'sleep', 'zone2', 'steps', 'squat', 'full-rom',
      'protein', 'upf', 'creatine', 'oats', 'crucifers', 'blueberries', 'olive-oil',
    ],
  },
  longevity: {
    phrase: 'living longer',
    label: 'Live longer',
    blurb:
      'Fitness and strength carry the largest associations with staying alive in the data, by some distance. Diet matters, but it is not where the effect sizes are.',
    order: [
      'zone2', 'squat', 'steps', 'sleep', 'upf', 'crucifers', 'olive-oil',
      'oats', 'protein', 'blueberries', 'creatine', 'cyclic-sighing', 'full-rom',
    ],
  },
};

/** Picks ordered by leverage for a goal. Falls back to site order. */
export function picksForGoal(goal: Goal | null): Pick[] {
  if (!goal) return PICKS;
  return GOALS[goal].order.flatMap((id) => BY_ID.get(id) ?? []);
}
