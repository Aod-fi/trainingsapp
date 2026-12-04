// Stammdaten: Übungen und Benchmark-WODs.
// Rx-Gewichte Männer/Frauen in kg. Bitte bei Abweichungen hier anpassen.

export const CATEGORIES = {
  warmup: 'Warm-up',
  skill: 'Skill',
  strength: 'Strength',
  wod: 'WOD',
  core: 'Core',
};

export const FORMATS = {
  strength: 'Kraft (Sätze)',
  fortime: 'For Time',
  amrap: 'AMRAP',
  emom: 'EMOM',
  maxreps: 'Max Wdh.',
  interval: 'Intervalle',
  other: 'Freitext',
};

export const TRAINING_TYPES = {
  crossfit: { label: 'CrossFit', icon: '🏋️' },
  kraft: { label: 'Krafttraining', icon: '💪' },
  reha: { label: 'Reha', icon: '🩹' },
  cardio: { label: 'Cardio', icon: '🚴' },
  laufen: { label: 'Laufen', icon: '🏃' },
  padel: { label: 'Padel', icon: '🎾' },
  mobility: { label: 'Mobility', icon: '🧘' },
  regeneration: { label: 'Regeneration', icon: '💆' },
  sonstiges: { label: 'Sonstiges', icon: '✨' },
};

// Kurse der Box (EliteFitness). Faster = Hybrid/Ausdauer und zählt im Wochenziel als Cardio, nicht als CrossFit.
export const CLASSES = {
  harder: 'Harder',
  faster: 'Faster',
  stronger: 'Stronger',
  better: 'Better',
  team: 'Team WOD',
};

// Fester Kursplan der Box (Wochentag 1 = Mo … 6 = Sa). Quelle: Kursplan EliteFitness Hua Hin.
// Die WODs je Woche und Aods Plan stehen in den Daten (Liste `days`), nicht hier.
export const KURSPLAN = {
  1: [['08:00', 'faster'], ['09:05', 'harder'], ['10:10', 'harder'], ['16:45', 'stronger'], ['17:45', 'faster']],
  2: [['08:00', 'harder'], ['09:05', 'faster'], ['10:10', 'harder'], ['16:45', 'better'], ['17:45', 'faster']],
  3: [['08:00', 'stronger'], ['09:05', 'harder'], ['10:10', 'faster'], ['16:45', 'harder'], ['17:45', 'faster']],
  4: [['08:00', 'harder'], ['09:05', 'faster'], ['10:10', 'stronger'], ['16:45', 'faster'], ['17:45', 'harder']],
  5: [['08:00', 'harder'], ['09:05', 'stronger'], ['10:10', 'better'], ['16:45', 'faster']],
  6: [['09:05', 'team']],
};

// Abkürzungen auf dem Whiteboard → Übungsname für die Schulter-Hinweise
export const WOD_ABBR = {
  bmu: 'Bar Muscle-up',
  rmu: 'Ring Muscle-up',
  c2b: 'Chest-to-Bar Pull-up',
  t2b: 'Toes-to-Bar',
  k2e: 'Knees-to-Elbow',
};

// Vorlagen eigenes Krafttraining (Oberkörper/Rumpf), Quelle gym/elitefitness-huahin.md.
// [Übung, Sätze, Wdh.-Schema]. Gewichte kommen automatisch vom letzten Mal.
export const KRAFT_TEMPLATES = {
  A: [
    ['DB Bench Press (neutral)', 3, '8-10'],
    ['Single-Arm DB Row', 3, '10/Seite'],
    ['Ring Row', 3, '10-12'],
    ['Face Pull', 3, '15'],
    ['DB Bicep Curl', 2, '12'],
    ['Triceps Pushdown', 2, '12'],
    ['Pallof Press', 3, '10/Seite'],
    ['Dead Bug', 3, '8/Seite'],
  ],
  B: [
    ['Strict Pull-up', 3, '5-6'],
    ['Push-up (erhöht)', 3, '10-12'],
    ['Chest-Supported DB Row', 3, '10'],
    ['DB Incline Bench Press (neutral)', 3, '10'],
    ['Außenrotation Band', 2, '15/Seite'],
    ['Hammer Curl', 2, '12'],
    ['Suitcase Carry', 2, '20 m/Seite'],
    ['Side Plank', 2, '25 s/Seite'],
  ],
  // Reise: Ganzkörper ohne Box, mit Kurzhanteln aus dem Hotel-Gym oder Rucksack. ~25 Min.
  H: [
    ['Bulgarian Split Squat', 3, '10/Bein'],
    ['Push-up (erhöht)', 3, '10-12'],
    ['Single-Leg RDL', 3, '10/Bein'],
    ['Single-Arm DB Row', 3, '10/Seite'],
    ['Glute Bridge', 3, '15'],
    ['Außenrotation Band', 2, '15/Seite'],
    ['Dead Bug', 3, '8/Seite'],
  ],
};
export const KRAFT_TEMPLATE_LABELS = { A: 'Vorlage A', B: 'Vorlage B', H: 'Hotel' };

// Arten der Regeneration (Mehrfachauswahl)
export const REGEN_KINDS = {
  massage: 'Massage',
  sauna: 'Sauna',
  eisbad: 'Eisbad',
  dehnen: 'Dehnen/Faszien',
};

// Schulter-Programm (linke Schulter). Phase 1 mit bebilderter Anleitung, Phase 2 laut Reha-Plan.
export const REHA_GUIDE_URL = 'https://claude.ai/artifact/BKeufX9TnTVPConxrvVkcV';
export const REHA_PLAN_URL = 'https://claude.ai/artifact/VKY4m6vVvZX9vMjTUN4mJt';

// Start des Schulter-Programms (Phase 1 = Woche 1–4, Phase 2 = Woche 5–10, danach Phase 3)
export const REHA_START = '2026-11-09';

export function rehaPhaseOf(date) {
  const days = Math.floor((new Date(date) - new Date(REHA_START)) / 86400000);
  const week = Math.max(1, Math.floor(days / 7) + 1);
  const phase = week <= 4 ? 1 : week <= 10 ? 2 : 3;
  return { week, phase, of: phase === 1 ? 4 : phase === 2 ? 10 : null };
}

const REHA_P1 = [
  { id: 'bws', name: 'BWS-Rolle', dose: '2 × 8' },
  { id: 'tuer', name: 'Türrahmen-Dehnung', dose: '2 × 30 s' },
  { id: 'wall', name: 'Wall Slide', dose: '3 × 10' },
  { id: 'yraise', name: 'Y-Raise', dose: '3 × 10' },
  { id: 'er', name: 'Außenrotation Band', dose: '3 × 15' },
  { id: 'plus', name: 'Push-up Plus', dose: '3 × 12' },
  { id: 'scap', name: 'Scap Pull-up', dose: '3 × 8' },
  { id: 'iso', name: 'Isometrie (Flare)', dose: '5 × 45 s' },
];

// Phase 2 (ab Woche 5): Basis aus Phase 1 als Warm-up, dazu schwere, langsame Varianten
const REHA_P2 = [
  { id: 'wall', name: 'Wall Slide', dose: '2 × 10 (Warm-up)' },
  { id: 'yraise', name: 'Y-Raise', dose: '2 × 10 (Warm-up)' },
  { id: 'plus', name: 'Push-up Plus', dose: '2 × 12 (Warm-up)' },
  { id: 'erdb', name: 'Außenrotation KH seitlich liegend', dose: '3 × 8–12, 3 s ablassen' },
  { id: 'lat', name: 'Seitheben bis 90°', dose: '3 × 8–12, letzte 2 hart' },
  { id: 'landmine', name: 'Landmine Press einarmig', dose: '3 × 8' },
  { id: 'neg', name: 'Strict Pull-up 3 s negativ', dose: '4 × 3–5' },
  { id: 'carry', name: 'Bottoms-up / Overhead Carry', dose: '3 × 30 m' },
  { id: 'hollow', name: 'Hollow + Arch Hold', dose: '3 × 20 s' },
  { id: 'iso', name: 'Isometrie (Flare)', dose: '5 × 45 s' },
];

// Liste für ein Datum (Phase 3 behält Phase 2 bei)
export function rehaList(date) {
  return rehaPhaseOf(date).phase === 1 ? REHA_P1 : REHA_P2;
}
// Alle Übungen, um alte Einträge anzuzeigen
export const REHA_ALL = [...REHA_P1, ...REHA_P2.filter((r) => !REHA_P1.some((x) => x.id === r.id))];
// Zählbare Übungen (ohne Flare-Isometrie) für „x von y“
export const rehaCountable = (date) => rehaList(date).filter((r) => r.id !== 'iso');
export const rehaGuide = (date) => (rehaPhaseOf(date).phase === 1 ? { url: REHA_GUIDE_URL, label: 'Anleitung mit Bildern öffnen' } : { url: REHA_PLAN_URL, label: 'Phase 2 im Reha-Plan öffnen' });

// Kurzversion vor dem WOD (zählt nicht als volles Programm)
export const REHA_ACTIVATION = 'Wall Slide, Außenrotation, Scap Pull-up · je 1–2 Sätze';

// Schulterkritische Übungen bis zur Rückkehr (Phase 3): Ersatz laut Plan und zugehöriges Kriterium
export const SHOULDER_RISK = [
  { names: ['Pull-up', 'Chest-to-Bar Pull-up', 'Kipping Pull-up', 'Butterfly Pull-up'], alt: 'Strict Pull-ups oder Ring Rows, langsam ablassen', crit: 'kipping' },
  { names: ['Bar Muscle-up', 'Ring Muscle-up'], alt: 'Strict Pull-ups + erhöhte Push-ups', crit: 'mu' },
  { names: ['Ring Dip'], alt: 'Push-ups erhöht oder Floor Press', crit: 'mu' },
  { names: ['Toes-to-Bar', 'Knees-to-Elbow'], alt: 'Strict Hanging Knee Raises, V-ups oder Lying Leg Raises', crit: 't2b' },
  { names: ['Push-up'], alt: 'Erhöht (Box) und nur bis kurz über den Boden', crit: 'pushup' },
  { names: ['Snatch', 'Power Snatch', 'Hang Squat Snatch', 'Squat Snatch', 'Muscle Snatch', 'Hang Power Snatch'], alt: 'Clean & Jerk, Power Clean oder leichter Dumbbell Snatch', crit: 'snatch' },
];

// Rückkehr-Kriterien aus Phase 3 des Plans. Werte werden aus den Trainings berechnet.
export const RETURN_CRITERIA = [
  { key: 'kipping', label: 'Kipping Pull-ups / C2B', need: 'Strict Pull-ups am Stück', target: 10, kind: 'max', exercise: 'Strict Pull-up', start: '3 × 5 außerhalb des WODs, kein Butterfly' },
  { key: 't2b', label: 'Toes-to-Bar', need: 'Strict Toes-to-Bar am Stück', target: 5, kind: 'max', exercise: 'Strict Toes-to-Bar', start: '3 × 5 mit kurzem Swing, im WOD kleine Sets' },
  { key: 'pushup', label: 'Push-ups vom Boden', need: 'Erhöhte Push-ups mit Plus am Stück', target: 20, kind: 'max', exercise: 'Push-up erhöht', start: '3 × 10 vom Boden, unten kurz stoppen' },
  { key: 'snatch', label: 'Snatch', need: 'Trainings mit Overhead Squat oder Snatch Balance, Schulter höchstens 3', target: 3, kind: 'count', exercises: ['Overhead Squat', 'Snatch Balance'], start: 'Power Snatch aus dem Hang bei 50–60 %, Griff etwas enger' },
  { key: 'mu', label: 'Muscle-ups, Ring Dips', need: 'Tage ohne Flare (Schulter ab 6), Ziel 4 Wochen', target: 28, kind: 'calm', start: 'Transition-Drills am tiefen Ring, dann Einzel-Wiederholungen' },
];

// Wochenziele laut Reha- und Aufbauplan
// Wochenrahmen seit 23.11.2026: 4 Trainingstage (davon 1–2 Doppel-Tage mit Kurs + eigenem Krafttraining),
// 2× eigenes Krafttraining, 2× Cardio (Faster, Lauf, Padel), 3× Schulter-Programm, 3 Ruhetage.
// days: true zählt Kalendertage statt Einträge (ein Doppel-Tag = 1 Trainingstag).
export const TRAINING_DAY_TYPES = ['crossfit', 'kraft'];
export const WEEK_GOALS = [
  { key: 'days', label: 'Trainingstage', goal: 4, days: true, match: (t) => TRAINING_DAY_TYPES.includes(t.type) },
  { key: 'kraft', label: 'Eigenes Krafttraining', goal: 2, match: (t) => t.type === 'kraft' },
  { key: 'cardio', label: 'Cardio', goal: 2, match: (t) => ['cardio', 'laufen', 'padel'].includes(t.type) || (t.type === 'crossfit' && t.kurs === 'faster') },
  { key: 'reha', label: 'Schulter-Programm', goal: 3, match: (t) => t.type === 'reha' || (t.reha || []).length > 0 },
];
export const REST_DAYS_GOAL = 3;

// Reisemodus: kleinere Ziele in Wochen, die überwiegend (ab 4 Tagen) in einer Reise liegen.
// Aktive Tage = Kurs, Krafttraining (auch Hotel-Workout), Lauf, Cardio oder Padel, je Kalendertag einmal.
export const ACTIVE_DAY_TYPES = ['crossfit', 'kraft', 'cardio', 'laufen', 'padel'];
export const TRAVEL_GOALS = [
  { key: 'days', label: 'Aktive Tage', goal: 3, days: true, match: (t) => ACTIVE_DAY_TYPES.includes(t.type) },
  { key: 'reha', label: 'Schulter-Programm', goal: 2, match: (t) => t.type === 'reha' || (t.reha || []).length > 0 },
];

const ex = (name, cat) => ({ name, cat });

export const EXERCISES = [
  // Gewichtheben
  ex('Back Squat', 'Gewichtheben'),
  ex('Front Squat', 'Gewichtheben'),
  ex('Overhead Squat', 'Gewichtheben'),
  ex('Deadlift', 'Gewichtheben'),
  ex('Sumo Deadlift High Pull', 'Gewichtheben'),
  ex('Strict Press', 'Gewichtheben'),
  ex('Push Press', 'Gewichtheben'),
  ex('Push Jerk', 'Gewichtheben'),
  ex('Split Jerk', 'Gewichtheben'),
  ex('Bench Press', 'Gewichtheben'),
  ex('Clean', 'Gewichtheben'),
  ex('Power Clean', 'Gewichtheben'),
  ex('Hang Power Clean', 'Gewichtheben'),
  ex('Squat Clean', 'Gewichtheben'),
  ex('Clean & Jerk', 'Gewichtheben'),
  ex('Snatch', 'Gewichtheben'),
  ex('Power Snatch', 'Gewichtheben'),
  ex('Hang Squat Snatch', 'Gewichtheben'),
  ex('Squat Snatch', 'Gewichtheben'),
  ex('Muscle Snatch', 'Gewichtheben'),
  ex('Snatch Balance', 'Gewichtheben'),
  ex('Thruster', 'Gewichtheben'),
  ex('Wall Ball', 'Gewichtheben'),
  ex('Kettlebell Swing', 'Gewichtheben'),
  ex('Kettlebell Snatch', 'Gewichtheben'),
  ex('Dumbbell Snatch', 'Gewichtheben'),
  ex('Lunge', 'Gewichtheben'),
  // Turnen
  ex('Pull-up', 'Turnen'),
  ex('Strict Pull-up', 'Turnen'),
  ex('Ring Row', 'Turnen'),
  ex('Chest-to-Bar Pull-up', 'Turnen'),
  ex('Bar Muscle-up', 'Turnen'),
  ex('Ring Muscle-up', 'Turnen'),
  ex('Toes-to-Bar', 'Turnen'),
  ex('Strict Toes-to-Bar', 'Turnen'),
  ex('Hanging Knee Raise', 'Turnen'),
  ex('V-up', 'Turnen'),
  ex('Knees-to-Elbow', 'Turnen'),
  ex('Handstand Push-up', 'Turnen'),
  ex('Strict Handstand Push-up', 'Turnen'),
  ex('Handstand Walk', 'Turnen'),
  ex('Ring Dip', 'Turnen'),
  ex('Push-up', 'Turnen'),
  ex('Push-up erhöht', 'Turnen'),
  ex('Air Squat', 'Turnen'),
  ex('Pistol', 'Turnen'),
  ex('Burpee', 'Turnen'),
  ex('Burpee Box Jump', 'Turnen'),
  ex('Box Jump', 'Turnen'),
  ex('Sit-up', 'Turnen'),
  ex('GHD Sit-up', 'Turnen'),
  ex('Back Extension', 'Turnen'),
  ex('Rope Climb', 'Turnen'),
  ex('Plank', 'Turnen'),
  ex('Russian Twist', 'Turnen'),
  // Ausdauer
  ex('Double Under', 'Ausdauer'),
  ex('Single Under', 'Ausdauer'),
  ex('Run', 'Ausdauer'),
  ex('Row', 'Ausdauer'),
  ex('Ski Erg', 'Ausdauer'),
  ex('Assault Bike', 'Ausdauer'),
  ex('Bike Erg', 'Ausdauer'),
];

const mv = (exercise, reps, weightKg, extra = {}) => ({ exercise, reps, weightKg, ...extra });

export const BENCHMARKS = [
  { name: 'Fran', group: 'Girl', format: 'fortime', scheme: '21-15-9', movements: [mv('Thruster', '21-15-9', '43/29'), mv('Pull-up', '21-15-9')] },
  { name: 'Grace', group: 'Girl', format: 'fortime', movements: [mv('Clean & Jerk', '30', '61/43')] },
  { name: 'Isabel', group: 'Girl', format: 'fortime', movements: [mv('Snatch', '30', '61/43')] },
  { name: 'Diane', group: 'Girl', format: 'fortime', scheme: '21-15-9', movements: [mv('Deadlift', '21-15-9', '102/70'), mv('Handstand Push-up', '21-15-9')] },
  { name: 'Elizabeth', group: 'Girl', format: 'fortime', scheme: '21-15-9', movements: [mv('Clean', '21-15-9', '61/43'), mv('Ring Dip', '21-15-9')] },
  { name: 'Helen', group: 'Girl', format: 'fortime', rounds: 3, movements: [mv('Run', '400 m'), mv('Kettlebell Swing', '21', '24/16'), mv('Pull-up', '12')] },
  { name: 'Jackie', group: 'Girl', format: 'fortime', movements: [mv('Row', '1000 m'), mv('Thruster', '50', '20/15'), mv('Pull-up', '30')] },
  { name: 'Karen', group: 'Girl', format: 'fortime', movements: [mv('Wall Ball', '150', '9/6')] },
  { name: 'Annie', group: 'Girl', format: 'fortime', scheme: '50-40-30-20-10', movements: [mv('Double Under', '50-40-30-20-10'), mv('Sit-up', '50-40-30-20-10')] },
  { name: 'Nancy', group: 'Girl', format: 'fortime', rounds: 5, movements: [mv('Run', '400 m'), mv('Overhead Squat', '15', '43/29')] },
  { name: 'Kelly', group: 'Girl', format: 'fortime', rounds: 5, movements: [mv('Run', '400 m'), mv('Box Jump', '30', null, { note: '60/50 cm' }), mv('Wall Ball', '30', '9/6')] },
  { name: 'Amanda', group: 'Girl', format: 'fortime', scheme: '9-7-5', movements: [mv('Ring Muscle-up', '9-7-5'), mv('Squat Snatch', '9-7-5', '61/43')] },
  { name: 'Angie', group: 'Girl', format: 'fortime', movements: [mv('Pull-up', '100'), mv('Push-up', '100'), mv('Sit-up', '100'), mv('Air Squat', '100')] },
  { name: 'Cindy', group: 'Girl', format: 'amrap', durationMin: 20, movements: [mv('Pull-up', '5'), mv('Push-up', '10'), mv('Air Squat', '15')] },
  { name: 'Mary', group: 'Girl', format: 'amrap', durationMin: 20, movements: [mv('Handstand Push-up', '5'), mv('Pistol', '10'), mv('Pull-up', '15')] },
  { name: 'Murph', group: 'Hero', format: 'fortime', movements: [mv('Run', '1,6 km'), mv('Pull-up', '100'), mv('Push-up', '200'), mv('Air Squat', '300'), mv('Run', '1,6 km')], note: 'Weste 9/6 kg' },
  { name: 'DT', group: 'Hero', format: 'fortime', rounds: 5, movements: [mv('Deadlift', '12', '70/47'), mv('Hang Power Clean', '9', '70/47'), mv('Push Jerk', '6', '70/47')] },
  { name: 'JT', group: 'Hero', format: 'fortime', scheme: '21-15-9', movements: [mv('Handstand Push-up', '21-15-9'), mv('Ring Dip', '21-15-9'), mv('Push-up', '21-15-9')] },
  { name: 'Michael', group: 'Hero', format: 'fortime', rounds: 3, movements: [mv('Run', '800 m'), mv('Back Extension', '50'), mv('Sit-up', '50')] },
  { name: 'Nate', group: 'Hero', format: 'amrap', durationMin: 20, movements: [mv('Ring Muscle-up', '2'), mv('Handstand Push-up', '4'), mv('Kettlebell Swing', '8', '32/24')] },
  { name: 'Chad', group: 'Hero', format: 'fortime', movements: [mv('Box Step-up', '1000', null, { note: '50 cm, Rucksack 20 kg' })] },
  { name: 'Randy', group: 'Hero', format: 'fortime', movements: [mv('Power Snatch', '75', '34/25')] },
  { name: 'Badger', group: 'Hero', format: 'fortime', rounds: 3, movements: [mv('Squat Clean', '30', '43/29'), mv('Pull-up', '30'), mv('Run', '800 m')] },
  { name: 'Griff', group: 'Hero', format: 'fortime', movements: [mv('Run', '800 m'), mv('Run rückwärts', '400 m'), mv('Run', '800 m'), mv('Run rückwärts', '400 m')] },
];

// Sucht einen Benchmark-Namen in einem Freitext (z. B. vom Whiteboard)
export function detectBenchmark(text) {
  if (!text) return null;
  for (const b of BENCHMARKS) {
    const short = b.name.length <= 2;
    const re = new RegExp(`(^|[^A-Za-zÄÖÜäöüß])${b.name}($|[^A-Za-zÄÖÜäöüß])`, short ? '' : 'i');
    if (re.test(text)) return b;
  }
  return null;
}

export function findBenchmark(name) {
  if (!name) return null;
  const n = name.trim().toLowerCase();
  return BENCHMARKS.find((b) => b.name.toLowerCase() === n) || null;
}
