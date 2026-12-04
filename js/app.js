import * as store from './store.js';
import { testAccess, isConfigured } from './github.js';
import { KRAFT_TEMPLATES, BENCHMARKS, CLASSES, REGEN_KINDS, EXERCISES, CATEGORIES, FORMATS, TRAINING_TYPES, REHA_ALL, rehaList, rehaCountable, rehaGuide, rehaPhaseOf, KRAFT_TEMPLATE_LABELS, REHA_ACTIVATION, SHOULDER_RISK, RETURN_CRITERIA, WEEK_GOALS, REST_DAYS_GOAL, TRAINING_DAY_TYPES, findBenchmark, detectBenchmark } from './data.js';
import * as timer from './timer.js';
import { weeklyGoals, goalCount, goalsForWeek, isTravelWeek, inTrip, shoulderSeries, waistSeries, weightSeries, weightTrend, dayKinds, liftProgress, ring, miniBars, timeLine, calendar } from './progress.js';
import { computeRecords, prsOfTraining, fmtValue, recTitle, oneRepMax, RM_REPS, repeatsOf } from './pr.js';
import { todayCard, viewWeek } from './week.js';
import { uid, todayISO, esc, parseTime, fmtTime, num, fmtKg, fmtDate, relDate, roundTo, weekStartISO, addDaysISO } from './util.js';

const $app = document.getElementById('app');
const $nav = document.getElementById('tabbar');

let records = new Map();
const K_DRAFT = 'tapp.draft';
// Training, das gerade bearbeitet wird. Wird gesichert, damit nichts verloren geht,
// wenn iOS die App im Hintergrund beendet oder man kurz den Tab wechselt.
let draft = (() => {
  try {
    return JSON.parse(localStorage.getItem(K_DRAFT)) || null;
  } catch {
    return null;
  }
})();
let lastHash = null;

function persistDraft() {
  try {
    if (draft) localStorage.setItem(K_DRAFT, JSON.stringify(draft));
    else localStorage.removeItem(K_DRAFT);
  } catch {
    /* ignorieren */
  }
}

const isEditRoute = (h = location.hash) => h.startsWith('#/neu') || h.startsWith('#/bearbeiten');
let historyFilter = 'alle';
// Morgen-Check auf dem Startbildschirm: Eingabe, bis gespeichert wird
let chk = null;
let chkEditing = false;
let prSearch = '';

function refreshRecords() {
  records = computeRecords(store.trainings());
}

/* ---------- Routing ---------- */

const routes = [
  [/^#?\/?$/, viewHome],
  [/^#\/neu(?:\?(.*))?$/, viewEdit],
  [/^#\/bearbeiten\/(.+)$/, viewEdit],
  [/^#\/verlauf$/, viewHistory],
  [/^#\/training\/(.+)$/, viewTraining],
  [/^#\/prs$/, viewPRs],
  [/^#\/pr\/(.+)$/, viewPR],
  [/^#\/benchmarks$/, viewBenchmarks],
  [/^#\/einstellungen$/, viewSettings],
  [/^#\/check$/, viewChecks],
  [/^#\/fortschritt$/, viewProgress],
  [/^#\/woche(?:\?(.*))?$/, (q) => viewWeek(q, { header, syncPill })],
  [/^#\/timer(?:\?(.*))?$/, viewTimer],
];

function render() {
  refreshRecords();
  const hash = location.hash || '#/';
  // Fokus merken, damit ein Neuzeichnen das gerade angetippte Feld nicht verliert
  const focusBind = hash === lastHash ? document.activeElement?.dataset?.bind : null;
  for (const [re, view] of routes) {
    const m = hash.match(re);
    if (m) {
      $app.innerHTML = view(...m.slice(1).map((x) => (x ? decodeURIComponent(x) : x)), hash);
      if (focusBind) {
        const el = $app.querySelector(`[data-bind="${CSS.escape(focusBind)}"]`);
        if (el) el.focus({ preventScroll: true });
      }
      afterRender(hash);
      updateNav(hash);
      return;
    }
  }
  location.hash = '#/';
}

function updateNav(hash) {
  const tab = hash.startsWith('#/verlauf') || hash.startsWith('#/training')
    ? 'verlauf'
    : hash.startsWith('#/benchmarks')
      ? 'bench'
      : hash.startsWith('#/pr')
      ? 'prs'
      : hash.startsWith('#/neu') || hash.startsWith('#/bearbeiten')
        ? 'neu'
        : hash.startsWith('#/einstellungen') ? 'none' : 'home';
  $nav.querySelectorAll('a').forEach((a) => a.classList.toggle('active', a.dataset.tab === tab));
}

function afterRender(hash) {
  // nur beim Seitenwechsel nach oben, nicht beim Neuzeichnen derselben Seite
  if (hash !== lastHash) window.scrollTo({ top: 0 });
  lastHash = hash;
  persistDraft();
}

window.addEventListener('hashchange', () => render());
store.onChange(() => {
  // Während der Eingabe nicht neu zeichnen, nur Status aktualisieren
  if (isEditRoute()) return updateSyncPill();
  render();
});

/* ---------- Bausteine ---------- */

function syncPill() {
  const s = store.getStatus();
  const map = { ok: 'ok', syncing: 'busy', error: 'err', offline: 'warn', local: 'warn', idle: 'busy' };
  return `<a href="#/einstellungen" class="pill pill-${map[s.state] || 'busy'}" id="syncpill" title="${esc(s.message)}"><span class="dot"></span>${esc(shortStatus(s))}</a>`;
}
function shortStatus(s) {
  return { ok: 'Sync', syncing: 'Sync …', error: 'Fehler', offline: 'Offline', local: 'Lokal', idle: '…' }[s.state] || '';
}
function updateSyncPill() {
  const el = document.getElementById('syncpill');
  if (el) el.outerHTML = syncPill();
}

function header(title, { back, right = '' } = {}) {
  return `<header class="top">
    ${back ? `<a class="icon-btn" href="${back}" aria-label="Zurück">${icon('back')}</a>` : ''}
    <h1>${esc(title)}</h1>
    <div class="top-right">${right}</div>
  </header>`;
}

function icon(name) {
  const p = {
    back: '<path d="M15 18l-6-6 6-6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    up: '<path d="M18 15l-6-6-6 6"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h3v3H8z"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6M12 2v3"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
  }[name];
  return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}

// CrossFit und eigenes Krafttraining haben Teile (A/B/C) mit Sätzen und PRs
const isStructured = (type) => TRAINING_DAY_TYPES.includes(type);

function trainingSummary(t) {
  const reha = [(t.reha || []).length ? `Schulter-Programm ${t.reha.filter((id) => id !== 'iso').length}/${rehaCountable(t.date).length}` : '', t.activation ? 'Aktivierung' : ''].filter(Boolean).join(' · ');
  if (!isStructured(t.type)) {
    const bits = [];
    const cardio = cardioText(t);
    if (cardio) bits.push(cardio);
    else if (t.durationMin) bits.push(`${t.durationMin} min`);
    if ((t.regen || []).length) bits.push(t.regen.map((k) => REGEN_KINDS[k] || k).join(', '));
    if (reha) bits.push(reha);
    if (t.notes) bits.push(t.notes.split('\n')[0]);
    return bits.join(' · ');
  }
  return [reha, ...(t.parts || [])
    .map((p) => {
      const name = p.benchmark || p.exercise || p.title || FORMATS[p.format] || '';
      const res = resultText(p);
      return `${name}${res ? ` ${res}` : ''}`;
    })]
    .filter(Boolean)
    .join(' · ');
}

function fmtKm(km) {
  return `${String(Math.round(km * 100) / 100).replace('.', ',')} km`;
}

// Laufen: Distanz, Zeit, Pace; Cardio: Distanz, Dauer, km/h
function cardioText(t) {
  if (!t.distanceKm) return '';
  if (t.type === 'laufen' && t.timeSec) return `${fmtKm(t.distanceKm)} · ${fmtTime(t.timeSec)} · ${fmtTime(t.timeSec / t.distanceKm)} /km`;
  const min = t.timeSec ? t.timeSec / 60 : t.durationMin;
  return min ? `${fmtKm(t.distanceKm)} · ${Math.round(min)} min · ${String(Math.round((t.distanceKm / min) * 600) / 10).replace('.', ',')} km/h` : fmtKm(t.distanceKm);
}

function resultText(p) {
  const r = p.result || {};
  if (p.format === 'fortime') {
    if (r.capped) return `Cap${r.reps ? ` +${r.reps}` : ''}`;
    return r.timeSec ? fmtTime(r.timeSec) : '';
  }
  if (p.format === 'amrap') return r.rounds || r.reps ? `${r.rounds || 0}+${r.reps || 0}` : '';
  if (p.format === 'maxreps') return r.reps ? `${r.reps} Wdh.` : '';
  if (p.format === 'interval') return r.score != null ? `${String(r.score).replace('.', ',')} ${r.unit || ''}`.trim() : r.text || '';
  if (p.format === 'strength') {
    const top = (p.sets || []).filter((s) => s.weightKg).sort((a, b) => b.weightKg - a.weightKg)[0];
    return top ? `bis ${fmtKg(top.weightKg)}` : '';
  }
  return r.text || '';
}

function trainingCard(t) {
  const type = TRAINING_TYPES[t.type] || TRAINING_TYPES.sonstiges;
  const prs = prsOfTraining(records, t.id);
  return `<a class="card tcard" href="#/training/${t.id}">
    <div class="tcard-icon">${type.icon}</div>
    <div class="tcard-body">
      <div class="tcard-top"><span class="tcard-date">${esc(relDate(t.date))}</span><span class="tag">${esc(t.kurs && CLASSES[t.kurs] ? CLASSES[t.kurs] : type.label)}</span>${prs.length ? `<span class="tag tag-pr">${prs.length} PR</span>` : ''}${painTag(t.shoulderPain)}</div>
      <div class="tcard-sum">${esc(trainingSummary(t)) || '<span class="muted">Ohne Details</span>'}</div>
    </div>
  </a>`;
}

function painLevel(v) {
  return v == null ? '' : v <= 3 ? 'ok' : v <= 6 ? 'warn' : 'bad';
}
function painTag(v) {
  return v == null ? '' : `<span class="tag tag-pain-${painLevel(v)}">Schulter ${v}</span>`;
}

// Tipp-Skala, z. B. Schulter 0–10 oder Schlaf 1–5
function scale({ action, field, from, to, value, kind = 'pain', labels }) {
  const btns = [];
  for (let n = from; n <= to; n++) {
    const cls = value === n ? ` on ${kind === 'pain' ? `lv-${painLevel(n)}` : 'lv-sleep'}` : '';
    btns.push(`<button type="button" class="sc${cls}" data-action="${action}" ${field ? `data-field="${field}"` : ''} data-value="${n}" aria-pressed="${value === n}">${n}</button>`);
  }
  return `<div class="scale" style="--n:${to - from + 1}">${btns.join('')}</div>${labels ? `<div class="scale-lbl"><span>${labels[0]}</span><span>${labels[1]}</span></div>` : ''}`;
}

function sparkline(rec, w = 280, h = 64) {
  const pts = rec.history;
  if (pts.length < 2) return '';
  const vals = pts.map((p) => p.value);
  let min = Math.min(...vals);
  let max = Math.max(...vals);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const pad = 6;
  const x = (i) => pad + (i * (w - 2 * pad)) / (pts.length - 1);
  // bei Zeiten ist kleiner besser -> nach oben zeichnen
  const y = (v) => {
    const r = (v - min) / (max - min);
    return pad + (rec.higherBetter ? 1 - r : r) * (h - 2 * pad);
  };
  const line = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const dots = pts
    .map((p, i) => (p.isPR ? `<circle cx="${x(i).toFixed(1)}" cy="${y(p.value).toFixed(1)}" r="3.5" class="spark-pr"/>` : ''))
    .join('');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Verlauf"><polyline points="${line}" class="spark-line"/>${dots}</svg>`;
}

/* ---------- Start ---------- */

function viewHome() {
  const all = store.trainings();
  const today = todayISO();
  const weekStart = weekStartISO(today);
  const month = today.slice(0, 7);
  const thisWeek = all.filter((t) => t.date >= weekStart).length;
  const thisMonth = all.filter((t) => t.date.startsWith(month)).length;

  const recentPRs = [];
  for (const rec of records.values()) {
    rec.history.forEach((p, i) => {
      if (p.isPR && i > 0) recentPRs.push({ rec, p });
    });
  }
  recentPRs.sort((a, b) => b.p.date.localeCompare(a.p.date));

  return `${header('Trainingsbuch', { right: `${syncPill()}<a class="icon-btn" href="#/woche" aria-label="Woche">${icon('cal')}</a><a class="icon-btn" href="#/timer" aria-label="Timer">${icon('timer')}</a><a class="icon-btn" href="#/einstellungen" aria-label="Einstellungen">${icon('gear')}</a>` })}
  <main class="page">
    <section class="stats">
      <div class="stat"><div class="stat-num">${thisWeek}</div><div class="stat-lbl">diese Woche</div></div>
      <div class="stat"><div class="stat-num">${thisMonth}</div><div class="stat-lbl">diesen Monat</div></div>
      <div class="stat"><div class="stat-num">${records.size ? [...records.values()].filter((r) => r.best).length : 0}</div><div class="stat-lbl">Bestwerte</div></div>
    </section>
    ${morningCheck(today)}
    ${todayCard()}
    <a class="cta" href="#/neu">${icon('plus')}<span>Training eintragen</span></a>
    ${weekRings(all.filter((t) => t.date >= weekStart && t.date <= addDaysISO(weekStart, 6)))}
    ${progressTiles(all, today)}
    ${planCard(true)}
    ${!isConfigured(store.getConfig()) ? `<a class="card notice" href="#/einstellungen"><strong>GitHub verbinden</strong><span>Noch wird nur auf diesem Gerät gespeichert. Tippe hier, um iPhone und Laptop zu synchronisieren.</span></a>` : ''}
    ${recentPRs.length ? `<h2 class="sec">Neue PRs</h2><div class="hscroll">${recentPRs.slice(0, 8).map(({ rec, p }) => `<a class="card prmini" href="#/pr/${encodeURIComponent(rec.key)}"><div class="prmini-val">${esc(fmtValue(rec, p))}</div><div class="prmini-name">${esc(recTitle(rec))}</div><div class="muted small">${esc(relDate(p.date))}</div></a>`).join('')}</div>` : ''}
    <h2 class="sec">Letzte Trainings</h2>
    ${all.length ? all.slice(0, 3).map(trainingCard).join('') : `<div class="empty"><div class="empty-big">📓</div><p>Dein Trainingsbuch ist noch leer.<br>Trag dein erstes Training ein oder schick Claude ein Foto vom Whiteboard.</p></div>`}
    ${all.length > 3 ? `<a class="link-more" href="#/verlauf">Alle ${all.length} Trainings</a>` : ''}
  </main>`;
}

/* ---------- Schulter-Plan: Phase und Rückkehr-Kriterien ---------- */

const rehaPhase = () => rehaPhaseOf(todayISO());

function exercisesOf(t) {
  const out = [];
  for (const p of t.parts || []) {
    if (p.exercise) out.push(p.exercise);
    for (const x of p.sets || []) if (x.exercise) out.push(x.exercise);
    for (const m of p.movements || []) if (m.exercise) out.push(m.exercise);
  }
  return out;
}

// Stand jedes Rückkehr-Kriteriums aus den eingetragenen Daten
function criteriaStatus() {
  const all = store.trainings();
  const res = {};
  for (const c of RETURN_CRITERIA) {
    let value = 0;
    if (c.kind === 'max') value = records.get(`max|${c.exercise}`)?.best?.value || 0;
    if (c.kind === 'count') value = all.filter((t) => t.shoulderPain != null && t.shoulderPain <= 3 && exercisesOf(t).some((e) => c.exercises.includes(e))).length;
    if (c.kind === 'calm') {
      // Tage seit dem letzten Flare (Schulter ab 6, Morgen-Check oder Training), gezählt ab dem ersten Wert
      const series = shoulderSeries(store.checkins(), all);
      const flares = series.filter((x) => x.v >= 6);
      const since = flares.length ? flares[flares.length - 1].date : series[0]?.date;
      value = since ? Math.min(c.target, Math.round((new Date(todayISO()) - new Date(since)) / 86400000)) : 0;
    }
    res[c.key] = { ...c, value, done: value >= c.target };
  }
  res.mu.done = res.mu.done && ['kipping', 't2b', 'pushup', 'snatch'].every((k) => res[k].done);
  return res;
}

function planCard(compact) {
  const ph = rehaPhase();
  const st = criteriaStatus();
  const title = `Phase ${ph.phase}${ph.of ? ` · Woche ${ph.week} von ${ph.of}` : ` · Woche ${ph.week}`}`;
  const phaseText = ph.phase === 1 ? 'Schulter-Programm 3× pro Woche, Kipping & Co. ersetzen.' : ph.phase === 2 ? 'Kraftaufbau: schwerer und langsam. Kipping weiter ersetzen.' : 'Rückkehr: eine Bewegung erst, wenn ihr Kriterium erfüllt ist.';
  return `<section class="card goals plan">
    <div class="goals-head"><strong>Schulter-Plan</strong><span class="muted small">${esc(title)}</span></div>
    <p class="muted small plan-txt">${esc(phaseText)}</p>
    ${RETURN_CRITERIA.map((c) => {
      const s = st[c.key];
      const pct = Math.min(100, Math.round((s.value / c.target) * 100));
      return `<div class="goal"><span>${esc(c.label)}</span><span class="goal-bar"><i style="width:${pct}%" class="${s.done ? 'done' : ''}"></i></span><span class="goal-num">${s.done ? '✓' : `${s.value}/${c.target}`}</span></div>${compact ? '' : `<p class="muted small crit-need">${esc(c.need)}${s.done ? ` · Einstieg: ${esc(c.start)}` : ''}</p>`}`;
    }).join('')}
    ${compact ? '<a class="muted small" href="#/check">Details und Verlauf</a>' : '<p class="muted small">Max-Wiederholungen trägst du als Teil „Max Wdh.“ ein, z. B. „Strict Pull-up“. Für Snatch zählen Trainings mit Overhead Squat oder Snatch Balance, bei denen du die Schulter mit höchstens 3 bewertet hast.</p>'}
  </section>`;
}

// Hinweise für schulterkritische Übungen in einem Trainingsteil
function riskHints(p) {
  const names = [p.exercise, ...(p.movements || []).map((m) => m.exercise)].filter(Boolean);
  if (p.benchmark) {
    const b = findBenchmark(p.benchmark);
    if (b) names.push(...b.movements.map((m) => m.exercise));
  }
  const st = criteriaStatus();
  const ph = rehaPhase();
  const seen = new Set();
  const out = [];
  for (const n of names) {
    const low = n.toLowerCase();
    const r = SHOULDER_RISK.find((x) => x.names.some((y) => y.toLowerCase() === low)) || (/kipping|butterfly/.test(low) ? SHOULDER_RISK[0] : null);
    if (!r || seen.has(n)) continue;
    seen.add(n);
    const c = st[r.crit];
    if (c.done && ph.phase === 3) out.push(`<p class="hint hint-ok"><strong>${esc(n)}:</strong> Kriterium erfüllt. Einstieg: ${esc(c.start)}</p>`);
    else out.push(`<p class="hint hint-warn"><strong>${esc(n)}:</strong> laut Schulter-Plan ersetzen durch ${esc(r.alt)}.${c.done ? ' Kriterium schon erfüllt, Rückkehr ab Phase 3.' : ''}</p>`);
  }
  return out.join('');
}

function weekRings(week) {
  const today = todayISO();
  const start = weekStartISO(today);
  const trips = store.trips();
  const travel = isTravelWeek(start, trips);
  const goals = goalsForWeek(start, trips);
  const trip = trips.find((x) => x.to >= start && x.from <= addDaysISO(start, 6));
  const elapsed = Math.round((new Date(today) - new Date(start)) / 86400000) + 1;
  const trainDays = new Set(week.filter((t) => TRAINING_DAY_TYPES.includes(t.type) && t.date <= today).map((t) => t.date)).size;
  const rest = Math.max(0, elapsed - trainDays);
  const regen = week.filter((t) => t.type === 'regeneration').length;
  const short = { days: 'Trainings­tage', kraft: 'Kraft', cardio: 'Cardio', reha: 'Schulter' };
  if (travel) short.days = 'Aktive Tage';
  return `<section class="card goals"><div class="goals-head"><strong>Diese Woche</strong><span class="muted small">${travel ? `Reise${trip?.label ? ` · ${esc(trip.label)}` : ''}` : 'Ziel laut Plan'}</span></div>
    <div class="rings">${goals.map((g) => ring(goalCount(g, week), g.goal, short[g.key] || g.label)).join('')}</div>
    <p class="muted small">${travel ? 'Reisewoche: kleinere Ziele. Kurs, Hotel-Workout, Lauf oder Padel zählen als aktiver Tag.' : `Ruhetage bisher: ${rest} von ${REST_DAYS_GOAL}`}${regen ? ` · Regeneration: ${regen}×` : ''}</p>
  </section>`;
}

// Drei Kacheln auf der Startseite, Tipp führt zum Fortschritt
function progressTiles(all, today) {
  const ws = weightSeries(store.checkins());
  const tr = weightTrend(ws);
  const lastW = ws[ws.length - 1];
  const weeks = weeklyGoals(all, today, weeksWithData(all, today), store.trips());
  const cur = weeks[weeks.length - 1];
  const days = weeks.map((w) => w.counts.days);
  const sh = shoulderSeries(store.checkins(), all, addDaysISO(today, -13));
  const arrow = !tr ? '' : Math.abs(tr.perWeek) < 0.1 ? '→' : tr.perWeek < 0 ? '↘' : '↗';
  return `<div class="tiles">
    <a class="card tile" href="#/fortschritt"><span class="tile-k">Gewicht Ø 7 T.</span><span class="tile-v">${lastW ? esc(fmtKg(Math.round(lastW.avg * 10) / 10)) : '–'}</span><span class="tile-d">${tr ? `${arrow} ${tr.perWeek > 0 ? '+' : ''}${tr.perWeek.toFixed(1).replace('.', ',')} kg/Wo.` : 'noch zu wenig Werte'}</span></a>
    <a class="card tile" href="#/fortschritt"><span class="tile-k">Schulter 14 T.</span><span class="tile-v">${sh.length ? `${sh[sh.length - 1].v}<small>/10</small>` : '–'}</span>${timeLine(sh, { min: 0, max: 10, invert: true, w: 120, h: 30, dots: false, cls: 'tl-mini' })}</a>
    <a class="card tile" href="#/fortschritt"><span class="tile-k">${cur.travel ? 'Aktive Tage' : 'Trainingstage'}</span><span class="tile-v">${days[days.length - 1]}<small>/${cur.goal.days}</small></span>${miniBars(days, WEEK_GOALS[0].goal, { w: 120, h: 30, goals: weeks.map((w) => w.goal.days) })}</a>
  </div>`;
}

/* ---------- Fortschritt ---------- */

// Anzahl Wochen mit Daten (höchstens max), damit leere Wochen vor dem Start nicht mitzählen
function weeksWithData(all, today, max = 6) {
  const first = all.length ? all[all.length - 1].date : today;
  const n = Math.round((new Date(weekStartISO(today)) - new Date(weekStartISO(first))) / (7 * 86400000)) + 1;
  return Math.max(1, Math.min(max, n));
}

function viewProgress() {
  const all = store.trainings();
  const today = todayISO();
  const nW = weeksWithData(all, today);
  const weeks = weeklyGoals(all, today, nW, store.trips());
  const ws = weightSeries(store.checkins()).filter((p) => p.date >= addDaysISO(today, -56));
  const waist = waistSeries(store.checkins());
  const wd = waist.length > 1 ? waist[waist.length - 1].v - waist[0].v : null;
  const tr = weightTrend(ws);
  const wMin = ws.length ? Math.min(...ws.map((p) => p.v)) - 0.4 : 0;
  const wMax = ws.length ? Math.max(...ws.map((p) => p.v)) + 0.4 : 1;
  const lifts = liftProgress(all).slice(0, 8);
  const checks = shoulderSeries(store.checkins(), all, addDaysISO(today, -41));
  const sh = checks.map((c) => ({ ...c, cls: `lv-${painLevel(c.v)}` }));
  const calm = checks.filter((c) => c.v <= 3).length;
  const trPain = all.filter((t) => t.shoulderPain != null && t.date >= addDaysISO(today, -27));
  const maxPain = trPain.length ? Math.max(...trPain.map((t) => t.shoulderPain)) : null;
  const wk = (iso) => `${Number(iso.slice(8))}.${Number(iso.slice(5, 7))}.`;
  return `${header('Fortschritt', { back: '#/', right: syncPill() })}
  <main class="page">
    <section class="card"><div class="goals-head"><strong>Trainingstage</strong><span class="muted small">letzte ${nW} Wochen</span></div>${calendar(dayKinds(all), today, nW)}</section>

    <section class="card"><div class="goals-head"><strong>Wochenziele</strong><span class="muted small">ab ${esc(wk(weeks[0].start))}, rechts = diese Woche</span></div>
      <div class="wg">${WEEK_GOALS.map((g) => {
        const vals = weeks.map((w) => w.counts[g.key]);
        const past = weeks.slice(0, -1).filter((w) => w.goal[g.key] != null);
        const hit = past.filter((w) => w.counts[g.key] >= w.goal[g.key]).length;
        const curGoal = weeks[weeks.length - 1].goal[g.key];
        return `<div class="wg-row"><div><div>${esc(g.label)}</div><div class="muted small">Ziel ${g.goal}${past.length ? ` · erreicht in ${hit} von ${past.length} Wochen` : ''}</div></div>${miniBars(vals, g.goal, { w: 120, h: 34, goals: weeks.map((w) => w.goal[g.key]) })}<div class="goal-num">${vals[vals.length - 1]}${curGoal != null ? `/${curGoal}` : ''}</div></div>`;
      }).join('')}</div>
      <p class="muted small">Die Wochen vor dem 23.11. liefen noch nach dem alten Plan, Krafttraining gab es da noch nicht als eigene Art.${weeks.some((w) => w.travel) ? ' Graue Balken = Reisewoche ohne dieses Ziel; dort gelten 3 aktive Tage und 2× Schulter.' : ''}</p>
    </section>

    <section class="card"><div class="goals-head"><strong>Gewicht</strong><span class="muted small">${tr ? `Ø 7 Tage ${esc(fmtKg(Math.round(tr.avg * 10) / 10))} · ${tr.perWeek > 0 ? '+' : ''}${tr.perWeek.toFixed(1).replace('.', ',')} kg/Woche` : `${ws.length} Werte`}</span></div>
      ${timeLine(ws, { key: 'v', key2: 'avg', min: wMin, max: wMax })}
      <p class="muted small">Punkte = Einzelwerte, Linie = 7-Tage-Schnitt. Einzelne Tage schwanken um bis zu 1 kg (Wasser, Essen); zählen tut der Schnitt. Am aussagekräftigsten mit täglichem Wiegen unter gleichen Bedingungen.</p>
    </section>

    <section class="card"><div class="goals-head"><strong>Bauchumfang</strong><span class="muted small">${waist.length ? `zuletzt ${String(waist[waist.length - 1].v).replace('.', ',')} cm${wd != null ? ` · ${wd > 0 ? '+' : ''}${String(Math.round(wd * 10) / 10).replace('.', ',')} cm seit ${esc(wk(waist[0].date))}` : ''}` : 'montags gemessen'}</span></div>
      ${waist.length > 1 ? timeLine(waist, { min: Math.min(...waist.map((p) => p.v)) - 1, max: Math.max(...waist.map((p) => p.v)) + 1 }) : `<p class="muted small">${waist.length ? 'Ab dem zweiten Montag siehst du hier einen Verlauf.' : 'Noch kein Wert. Trag ihn montags im Morgen-Check ein oder schick ihn Claude.'}</p>`}
      <p class="muted small">Auf Nabelhöhe, montags vor dem Training. Sinkt er bei gleichem Gewicht, ist das Fett runter und Muskeln rauf.</p>
    </section>

    <section class="card"><div class="goals-head"><strong>Kraft</strong><span class="muted small">1RM geschätzt (Epley)</span></div>
      ${lifts.length ? `<div class="lifts">${lifts.map((l) => `<a class="lift" href="#/pr/${encodeURIComponent(`lift|${l.name}|${l.best.reps}`)}">
        <div><div class="lift-name">${esc(l.name)}</div><div class="muted small">bester Satz ${l.best.reps} × ${esc(fmtKg(l.best.kg))} · ${esc(wk(l.best.date))}${l.pts.length > 1 ? ` · ${l.pts.length} Termine` : ''}</div></div>
        <div class="lift-val">≈ ${esc(fmtKg(roundTo(l.best.est, 0.5)))}</div>
        ${l.pts.length > 1 ? timeLine(l.pts.map((p) => ({ date: p.date, v: p.est })), { min: Math.min(...l.pts.map((p) => p.est)) - 2, max: Math.max(...l.pts.map((p) => p.est)) + 2, w: 300, h: 34, cls: 'tl-lift' }) : ''}
      </a>`).join('')}</div>` : '<p class="muted small">Noch keine Kraftsätze erfasst.</p>'}
      <p class="muted small">Geschätzt aus Arbeitssätzen bis 12 Wiederholungen, kein echter Maximalversuch. Ein Trend wird erst sichtbar, wenn eine Übung mehrmals vorkommt.</p>
    </section>

    <section class="card"><div class="goals-head"><strong>Schulter links</strong><span class="muted small">6 Wochen</span></div>
      ${timeLine(sh, { min: 0, max: 10, invert: true })}
      <p class="muted small">Oben = schmerzfrei. Morgen-Check, sonst Wert aus dem Training. ${checks.length ? `${calm} von ${checks.length} Tagen im grünen Bereich (0–3).` : ''}${maxPain != null ? ` Im Training höchstens ${maxPain}/10 in den letzten 4 Wochen.` : ''}</p>
    </section>
  </main>`;
}

function lastCheckBefore(date) {
  return store.checkins().find((c) => c.date < date && c.date >= addDaysISO(date, -3)) || null;
}

// Hinweis nach der Schmerzregel: am nächsten Morgen nicht schlechter als vorher
function painHint(c) {
  if (c?.shoulder == null) return '';
  const prev = lastCheckBefore(c.date);
  if (c.shoulder >= 6) return `<p class="hint hint-bad">Schulter ${c.shoulder}/10: Heute kein Kipping, keine Snatches, keine Push-ups. Nur Schulter-Programm und Isometrie. Bleibt es so hoch, ärztlich abklären lassen.</p>`;
  if (prev?.shoulder != null && c.shoulder > prev.shoulder) return `<p class="hint hint-warn">Schlechter als beim letzten Check (${prev.shoulder} → ${c.shoulder}). Vermutlich war das letzte Training zu viel: heute bei Schulter-Übungen eine Stufe zurück.</p>`;
  if (c.shoulder <= 3) return `<p class="hint hint-ok">Im grünen Bereich. Die Schmerzregel hält.</p>`;
  return '';
}

function morningCheck(today) {
  const saved = store.getCheckin(today);
  if (saved && !chkEditing) {
    const bits = [];
    if (saved.shoulder != null) bits.push(`Schulter ${saved.shoulder}`);
    if (saved.weightKg != null) bits.push(fmtKg(saved.weightKg));
    if (saved.waistCm != null) bits.push(`Bauch ${String(saved.waistCm).replace('.', ',')} cm`);
    return `<section class="card chk chk-done">
      <div class="chk-row"><strong>Morgen-Check ✓</strong><span class="muted small">${esc(bits.join(' · '))}</span></div>
      ${painHint(saved)}
      <div class="row gap"><button type="button" class="btn btn-ghost sm" data-action="chkedit">Ändern</button><a class="btn btn-ghost sm" href="#/check">Verlauf</a></div>
    </section>`;
  }
  if (!chk || chk.date !== today) chk = saved ? { ...saved } : { date: today, shoulder: null, weightKg: null };
  const monday = new Date(`${today}T12:00:00`).getDay() === 1;
  return `<section class="card chk">
    <div class="chk-row"><strong>Morgen-Check</strong><a class="muted small" href="#/check">Verlauf</a></div>
    <div class="chk-q">Linke Schulter jetzt <span class="muted">(0 = nichts, 10 = maximal)</span></div>
    ${scale({ action: 'chk', field: 'shoulder', from: 0, to: 10, value: chk.shoulder })}
    <div class="row chk-weight">
      <label class="field"><span>Gewicht (kg, optional)</span><input type="text" inputmode="decimal" data-bind="chkweight" data-chk="weightKg" value="${esc(chk.weightKg ?? '')}" placeholder="z. B. 58,0"></label>
      ${monday || chk.waistCm != null ? `<label class="field"><span>Bauchumfang (cm)</span><input type="text" inputmode="decimal" data-chk="waistCm" value="${esc(chk.waistCm ?? '')}" placeholder="z. B. 78,5"></label>` : ''}
      <button type="button" class="btn btn-primary" data-action="chksave">Speichern</button>
    </div>
    ${painHint(chk)}
  </section>`;
}

/* ---------- Morgen-Check-Verlauf ---------- */

function lineChart(points, { min, max, invert = false, w = 300, h = 90, cls = '' }) {
  if (points.length < 2) return '<p class="muted small">Ab zwei Einträgen siehst du hier einen Verlauf.</p>';
  const pad = 8;
  const t0 = new Date(points[0].date).getTime();
  const t1 = new Date(points[points.length - 1].date).getTime() || t0 + 1;
  const x = (d) => pad + ((new Date(d).getTime() - t0) / Math.max(1, t1 - t0)) * (w - 2 * pad);
  const y = (v) => {
    const r = (v - min) / Math.max(0.001, max - min);
    return pad + (invert ? r : 1 - r) * (h - 2 * pad);
  };
  const line = points.map((p) => `${x(p.date).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const dots = points.map((p) => `<circle cx="${x(p.date).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="3" class="ch-dot ${p.cls || ''}"/>`).join('');
  return `<svg class="spark ch ${cls}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Verlauf"><polyline points="${line}" class="spark-line"/>${dots}</svg>`;
}

function viewChecks() {
  const list = store.checkins();
  const asc = [...list].reverse().slice(-60);
  const sh = shoulderSeries(list, store.trainings(), asc[0]?.date || '').map((c) => ({ ...c, cls: `lv-${painLevel(c.v)}` }));
  const wt = asc.filter((c) => c.weightKg != null).map((c) => ({ date: c.date, v: c.weightKg }));
  const wMin = wt.length ? Math.min(...wt.map((p) => p.v)) - 0.5 : 0;
  const wMax = wt.length ? Math.max(...wt.map((p) => p.v)) + 0.5 : 1;
  const sore = store.trainings().filter((t) => t.shoulderPain >= 4).slice(0, 10);
  const last = (arr, f = (v) => v) => (arr.length ? f(arr[arr.length - 1].v) : '–');
  return `${header('Morgen-Check', { back: '#/', right: syncPill() })}
  <main class="page">
    ${planCard(false)}
    <section class="card"><div class="goals-head"><strong>Schulter links</strong><span class="muted small">zuletzt ${esc(last(sh))}/10</span></div>${lineChart(sh, { min: 0, max: 10, invert: true })}<p class="muted small">Oben = schmerzfrei. Morgen-Check, sonst Wert aus dem Training. Ziel: dauerhaft 0–3.</p></section>
    <section class="card"><div class="goals-head"><strong>Gewicht</strong><span class="muted small">zuletzt ${esc(last(wt, fmtKg))}</span></div>${lineChart(wt, { min: wMin, max: wMax })}</section>
    ${sore.length ? `<h2 class="sec">Trainings mit Schulter ab 4</h2>${sore.map(trainingCard).join('')}` : ''}
    <h2 class="sec">Einträge</h2>
    ${list.length ? `<div class="card chk-list">${list.slice(0, 30).map((c) => `<div class="chk-li"><span>${esc(relDate(c.date))}</span><span>${c.shoulder != null ? painTag(c.shoulder) : ''}</span><span class="muted small">${[c.weightKg != null ? esc(fmtKg(c.weightKg)) : '', c.waistCm != null ? `Bauch ${String(c.waistCm).replace('.', ',')} cm` : ''].filter(Boolean).join(' · ')}</span></div>`).join('')}</div>` : '<div class="empty"><p>Noch kein Morgen-Check. Mach den ersten auf dem Startbildschirm.</p></div>'}
    <p class="muted small center"><a class="accent" href="${rehaGuide(todayISO()).url}" target="_blank" rel="noopener">Schulter-Programm ansehen</a></p>
  </main>`;
}

/* ---------- Timer ---------- */

function viewTimer(query) {
  timer.applyParams(query);
  return timer.view(header('Timer', { back: timer.isRunning() ? null : '#/' }));
}
timer.setRerender(() => render());
timer.setTransferHandler((link, mode, r) => {
  const p = draft?.parts?.[link.part];
  if (!p) {
    toast('Das Training ist nicht mehr offen', true);
    location.hash = '#/';
    return;
  }
  p.result = p.result || {};
  if (mode === 'fortime') {
    if (r.capped) {
      p.result.capped = true;
    } else {
      p.result.timeSec = r.timeSec;
      p.result.capped = false;
    }
  }
  if (mode === 'amrap') p.result.rounds = r.rounds;
  persistDraft();
  location.hash = link.back;
  toast('Ergebnis übernommen');
});

/* ---------- Eintragen / Bearbeiten ---------- */

function newPart(label, init = {}) {
  return { id: uid(), label, category: 'wod', format: 'fortime', movements: [], sets: [], result: {}, rx: true, text: '', ...init };
}

function partFromBenchmark(label, b) {
  return newPart(label, {
    category: 'wod',
    format: b.format,
    benchmark: b.name,
    rounds: b.rounds || null,
    durationMin: b.durationMin || null,
    scheme: b.scheme || '',
    movements: b.movements.map((m) => ({ exercise: m.exercise, reps: m.reps, weightKg: m.weightKg ? num(m.weightKg.split('/')[0]) : null, note: m.note || '' })),
  });
}

function nextLabel() {
  return String.fromCharCode(65 + (draft.parts || []).length);
}

function viewEdit(arg, hash) {
  if (hash.startsWith('#/bearbeiten')) {
    if (!draft || draft.id !== arg) {
      const t = store.getTraining(arg);
      if (!t) return viewNotFound();
      draft = structuredClone(t);
    }
  } else {
    const b = findBenchmark(new URLSearchParams(arg || '').get('benchmark'));
    // Offenen Entwurf eines neuen Trainings fortsetzen, sonst neu beginnen
    const resumable = draft && !store.getTraining(draft.id) && !(b && !(draft.parts || []).length);
    if (!resumable) {
      draft = { id: uid(), date: todayISO(), type: 'crossfit', parts: [], notes: '', source: 'app' };
      if (b) draft.parts.push(partFromBenchmark('A', b));
    }
  }
  const isNew = !store.getTraining(draft.id);
  return `${header(isNew ? 'Training eintragen' : 'Training bearbeiten', { back: isNew ? '#/' : `#/training/${draft.id}`, right: syncPill() })}
  <main class="page form" id="editform">
    <div class="row">
      <label class="field grow"><span>Datum</span><input type="date" data-bind="date" value="${esc(draft.date)}"></label>
    </div>
    <div class="chips" role="radiogroup" aria-label="Art">
      ${Object.entries(TRAINING_TYPES).map(([k, v]) => `<button type="button" class="chip ${draft.type === k ? 'on' : ''}" data-action="type" data-value="${k}">${v.icon} ${esc(v.label)}</button>`).join('')}
    </div>
    ${isStructured(draft.type) ? editCrossfit() : editOther()}
    ${editShoulder()}
    <label class="field"><span>Notizen</span><textarea data-bind="notes" rows="3" placeholder="Wie lief's? Schmerzen, Skalierung, Gefühl …">${esc(draft.notes)}</textarea></label>
    <div class="actions sticky-actions">
      <button type="button" class="btn btn-primary btn-big" data-action="save">Speichern</button>
    </div>
    <button type="button" class="btn btn-danger" data-action="discard">${isNew ? 'Entwurf verwerfen' : 'Änderungen verwerfen'}</button>
  </main>`;
}

function editShoulder() {
  const done = new Set(draft.reha || []);
  const open = draft.type === 'reha' || done.size > 0 || draft.rehaOpen;
  const list = rehaList(draft.date);
  const countable = rehaCountable(draft.date);
  const guide = rehaGuide(draft.date);
  const ph = rehaPhaseOf(draft.date).phase;
  return `<section class="card shoulder">
    <div class="chk-q"><strong>Linke Schulter im Training</strong> <span class="muted">(0–10, bis 3 ist okay)</span></div>
    ${scale({ action: 'pain', from: 0, to: 10, value: draft.shoulderPain ?? null })}
    <button type="button" class="chip chip-sm act-chip ${draft.activation ? 'on' : ''}" data-action="activation">Aktivierung vor dem WOD (5 min) <span class="chip-dose">${esc(REHA_ACTIVATION)}</span></button>
    ${open ? `<div class="chk-q reha-head"><strong>Schulter-Programm <span class="muted small">Phase ${Math.min(ph, 2)}</span></strong><button type="button" class="link-btn" data-action="rehaall">${countable.every((r) => done.has(r.id)) ? 'Keine' : 'Alle'}</button></div>
    <div class="chips chips-sm">${list.map((r) => `<button type="button" class="chip chip-sm ${done.has(r.id) ? 'on' : ''}" data-action="reha" data-value="${r.id}">${esc(r.name)} <span class="chip-dose">${esc(r.dose)}</span></button>`).join('')}</div>
    <a class="muted small" href="${guide.url}" target="_blank" rel="noopener">${esc(guide.label)}</a>`
    : `<button type="button" class="btn btn-ghost sm" data-action="rehaopen">${icon('plus')} Schulter-Programm gemacht</button>`}
  </section>`;
}

function editOther() {
  if (draft.type === 'laufen' || draft.type === 'cardio') {
    const run = draft.type === 'laufen';
    const info = cardioText({ ...draft, durationMin: draft.durationMin });
    return `<div class="row">
      <label class="field"><span>Distanz (km)</span><input type="text" inputmode="decimal" data-bind="distanceKm" data-type="num" data-rerender="1" value="${esc(draft.distanceKm != null ? String(draft.distanceKm).replace('.', ',') : '')}" placeholder="z. B. 5,2"></label>
      ${run ? `<label class="field"><span>Zeit (h:mm:ss)</span><input inputmode="numeric" data-bind="timeSec" data-type="time" data-rerender="1" value="${esc(draft.timeSec ? fmtTime(draft.timeSec) : '')}" placeholder="28:30"></label>`
    : `<label class="field"><span>Dauer (min)</span><input type="number" inputmode="numeric" data-bind="durationMin" data-type="num" data-rerender="1" value="${esc(draft.durationMin ?? '')}" placeholder="z. B. 35"></label>`}
    </div>
    ${info ? `<p class="hint">${esc(info)}</p>` : ''}`;
  }
  const regen = draft.type === 'regeneration'
    ? `<div class="chips chips-sm" aria-label="Art der Regeneration">${Object.entries(REGEN_KINDS).map(([k, v]) => `<button type="button" class="chip chip-sm ${(draft.regen || []).includes(k) ? 'on' : ''}" data-action="regen" data-value="${k}">${esc(v)}</button>`).join('')}</div>`
    : '';
  return `${regen}<div class="row">
    <label class="field"><span>Dauer (min)</span><input type="number" inputmode="numeric" data-bind="durationMin" data-type="num" value="${esc(draft.durationMin ?? '')}" placeholder="z. B. 45"></label>
  </div>`;
}

function editCrossfit() {
  const parts = draft.parts || [];
  return `${draft.type === 'kraft' ? `<div class="row gap wrap">${Object.keys(KRAFT_TEMPLATES).map((k) => `<button type="button" class="btn btn-ghost sm" data-action="kraftvorlage" data-value="${k}">${esc(KRAFT_TEMPLATE_LABELS[k] || `Vorlage ${k}`)}</button>`).join('')}<button type="button" class="btn btn-ghost sm" data-action="kraftvorlage" data-value="last">Wie letztes Mal</button></div><p class="muted small">Lädt die Übungen mit den Gewichten vom letzten Mal. Du änderst nur, was anders war.</p>` : ''}${draft.type !== 'crossfit' ? '' : `<div class="chips chips-sm" role="radiogroup" aria-label="Kurs">${Object.entries(CLASSES).map(([k, v]) => `<button type="button" class="chip chip-sm ${draft.kurs === k ? 'on' : ''}" data-action="kurs" data-value="${k}">${esc(v)}</button>`).join('')}</div>`}
  ${parts.map((p, i) => editPart(p, i)).join('')}
  <div class="addpart">
    <button type="button" class="btn btn-ghost" data-action="addpart" data-value="strength">${icon('plus')} Kraft</button>
    <button type="button" class="btn btn-ghost" data-action="addpart" data-value="wod">${icon('plus')} WOD</button>
    <label class="btn btn-ghost select-btn">${icon('plus')} Benchmark
      <select data-action="addbenchmark"><option value="">Benchmark wählen</option>${BENCHMARKS.map((b) => `<option>${esc(b.name)}</option>`).join('')}</select>
    </label>
    <button type="button" class="btn btn-ghost" data-action="addpart" data-value="other">${icon('plus')} Sonstiges</button>
  </div>`;
}

function exerciseInput(bind, value, extra = '') {
  return `<input list="exlist" data-bind="${bind}" value="${esc(value || '')}" placeholder="Übung" autocomplete="off" ${extra}>`;
}

function lastTimeHint(exercise) {
  if (!exercise) return '';
  const all = store.trainings().filter((t) => t.id !== draft.id);
  for (const t of all) {
    for (const p of t.parts || []) {
      if (p.format === 'strength' && p.exercise === exercise && (p.sets || []).length) {
        const sets = p.sets.filter((s) => s.reps || s.weightKg);
        const txt = sets.map((s) => `${s.reps ?? '?'}×${s.weightKg ?? '?'}`).join(', ');
        return `<div class="hint">Letztes Mal (${esc(relDate(t.date))}): ${esc(txt)} kg</div>`;
      }
    }
  }
  return '';
}

// Obere Wdh.-Zahl aus einem Bereich wie „8-10“, „10/Seite“ oder „12“ (nicht bei Schemata wie 5-5-3-3)
function topReps(scheme) {
  // „6×8“ oder „3×8-10“: Satzzahl vorne abschneiden
  const nums = String(scheme || '').replace(/^\s*\d+\s*[×x]\s*/, '').match(/\d+/g)?.map(Number) || [];
  if (!nums.length || nums.length > 2) return null;
  return Math.max(...nums);
}

// Doppelte Progression: Wurde letztes Mal in allen Sätzen die obere Wdh.-Zahl geschafft, Gewicht steigern
function progressHint(p) {
  if (draft.type !== 'kraft' || !p.exercise) return '';
  for (const t of store.trainings()) {
    if (t.id === draft.id) continue;
    const prev = (t.parts || []).find((x) => x.format === 'strength' && x.exercise === p.exercise && (x.sets || []).length);
    if (!prev) continue;
    const top = topReps(p.scheme || prev.scheme);
    const sets = prev.sets.filter((x) => x.reps);
    if (!top || !sets.length) return '';
    const kg = Math.max(...sets.map((x) => Number(x.weightKg) || 0));
    const low = Math.min(...sets.map((x) => Number(x.reps)));
    if (low >= top) return kg
      ? `<div class="hint hint-ok"><strong>Steigern:</strong> Letztes Mal alle Sätze mit ${top} Wdh. bei ${esc(fmtKg(kg))}. Heute das nächste Gewicht (+1–2,5 kg), die Wdh. dürfen dafür erst mal sinken.</div>`
      : `<div class="hint hint-ok"><strong>Steigern:</strong> Letztes Mal alle Sätze mit ${top} Wdh. Heute eine schwerere Variante oder etwas Zusatzgewicht.</div>`;
    return `<div class="hint"><strong>Noch nicht steigern:</strong> Erst wenn alle Sätze ${top} Wdh. schaffen${kg ? ` (bei ${esc(fmtKg(kg))})` : ''}. Letztes Mal mindestens ${low}.</div>`;
  }
  return '';
}

function percentHelper(p, i) {
  if (!p.exercise) return '';
  const orm = oneRepMax(records, p.exercise);
  if (!orm) return '';
  const pct = num(p.percent);
  const kg = pct ? roundTo((orm.value * pct) / 100, 0.5) : null;
  return `<div class="pct">
    <span class="muted">1RM ${orm.estimated ? '≈ ' : ''}${esc(fmtKg(roundTo(orm.value, 0.5)))}</span>
    <label class="pct-in"><input type="number" inputmode="decimal" data-bind="parts.${i}.percent" data-rerender="1" value="${esc(p.percent ?? '')}" placeholder="%"> %</label>
    ${kg ? `<strong class="accent">= ${esc(fmtKg(kg))}</strong>` : '<span class="muted small">Prozent eingeben</span>'}
  </div>`;
}

function editPart(p, i) {
  const fmtOpts = Object.entries(FORMATS).map(([k, v]) => `<option value="${k}" ${p.format === k ? 'selected' : ''}>${esc(v)}</option>`).join('');
  const catChips = Object.entries(CATEGORIES).map(([k, v]) => `<button type="button" class="chip chip-sm ${p.category === k ? 'on' : ''}" data-action="cat" data-i="${i}" data-value="${k}">${esc(v)}</button>`).join('');
  let body = '';

  if (p.format === 'strength') {
    body = `
      <div class="row">
        <label class="field grow"><span>Übung</span>${exerciseInput(`parts.${i}.exercise`, p.exercise, 'data-rerender="1"')}</label>
        <label class="field w-35"><span>Schema</span><input data-bind="parts.${i}.scheme" value="${esc(p.scheme || '')}" placeholder="5-5-3-3"></label>
      </div>
      ${lastTimeHint(p.exercise)}
      ${progressHint(p)}
      ${percentHelper(p, i)}
      <div class="sets">
        <div class="sets-head"><span>Satz</span><span>Wdh.</span><span>kg</span><span></span></div>
        ${(p.sets || []).map((s, j) => `<div class="set">
          <span class="set-no">${j + 1}</span>
          <input type="number" inputmode="numeric" data-bind="parts.${i}.sets.${j}.reps" data-type="num" value="${esc(s.reps ?? '')}" placeholder="Wdh.">
          <input type="number" inputmode="decimal" step="0.5" data-bind="parts.${i}.sets.${j}.weightKg" data-type="num" value="${esc(s.weightKg ?? '')}" placeholder="kg">
          <button type="button" class="icon-btn sm" data-action="delset" data-i="${i}" data-j="${j}" aria-label="Satz löschen">${icon('x')}</button>
        </div>`).join('')}
        <div class="row gap">
          <button type="button" class="btn btn-ghost sm" data-action="addset" data-i="${i}">${icon('plus')} Satz</button>
          ${p.scheme ? `<button type="button" class="btn btn-ghost sm" data-action="fromscheme" data-i="${i}">Sätze aus Schema</button>` : ''}
        </div>
      </div>`;
  } else if (p.format === 'maxreps') {
    body = `<div class="row">
        <label class="field grow"><span>Übung</span>${exerciseInput(`parts.${i}.exercise`, p.exercise)}</label>
        <label class="field w-30"><span>Wdh.</span><input type="number" inputmode="numeric" data-bind="parts.${i}.result.reps" data-type="num" value="${esc(p.result?.reps ?? '')}"></label>
      </div>`;
  } else if (p.format === 'other') {
    body = `<label class="field"><span>Titel</span><input data-bind="parts.${i}.title" data-rerender="1" value="${esc(p.title || '')}" placeholder="z. B. Mobility-Routine, Skill-Arbeit"></label>`;
  } else {
    const r = p.result || {};
    body = `
      <div class="row">
        ${p.format === 'fortime' ? `<label class="field"><span>Runden</span><input type="number" inputmode="numeric" data-bind="parts.${i}.rounds" data-type="num" value="${esc(p.rounds ?? '')}" placeholder="1"></label>
          <label class="field"><span>Cap (min)</span><input type="number" inputmode="numeric" data-bind="parts.${i}.timeCapMin" data-type="num" value="${esc(p.timeCapMin ?? '')}"></label>` : ''}
        ${p.format === 'amrap' ? `<label class="field"><span>Dauer (min)</span><input type="number" inputmode="numeric" data-bind="parts.${i}.durationMin" data-type="num" value="${esc(p.durationMin ?? '')}"></label>` : ''}
        ${p.format === 'interval' ? `<label class="field"><span>Runden</span><input type="number" inputmode="numeric" data-bind="parts.${i}.rounds" data-type="num" value="${esc(p.rounds ?? '')}" placeholder="8"></label>
          <label class="field"><span>Arbeit (m:ss)</span><input inputmode="numeric" data-bind="parts.${i}.workSec" data-type="time" value="${esc(p.workSec ? fmtTime(p.workSec) : '')}" placeholder="2:00"></label>
          <label class="field"><span>Pause (m:ss)</span><input inputmode="numeric" data-bind="parts.${i}.restSec" data-type="time" value="${esc(p.restSec ? fmtTime(p.restSec) : '')}" placeholder="1:30"></label>` : ''}
        ${p.format === 'emom' ? `<label class="field"><span>Alle … min</span><input type="number" inputmode="decimal" data-bind="parts.${i}.intervalMin" data-type="num" value="${esc(p.intervalMin ?? '')}" placeholder="1"></label>
          <label class="field"><span>Dauer (min)</span><input type="number" inputmode="numeric" data-bind="parts.${i}.durationMin" data-type="num" value="${esc(p.durationMin ?? '')}"></label>` : ''}
        <label class="field"><span>Schema</span><input data-bind="parts.${i}.scheme" value="${esc(p.scheme || '')}" placeholder="21-15-9"></label>
      </div>
      <div class="movs">
        ${(p.movements || []).map((m, j) => `<div class="mov">
          ${exerciseInput(`parts.${i}.movements.${j}.exercise`, m.exercise, 'data-rerender="1"')}
          <input class="mov-reps" data-bind="parts.${i}.movements.${j}.reps" value="${esc(m.reps ?? '')}" placeholder="Wdh. (z. B. 21-15-9)">
          <input class="mov-kg" type="number" inputmode="decimal" step="0.5" data-bind="parts.${i}.movements.${j}.weightKg" data-type="num" value="${esc(m.weightKg ?? '')}" placeholder="kg">
          <button type="button" class="icon-btn sm" data-action="delmov" data-i="${i}" data-j="${j}" aria-label="Bewegung löschen">${icon('x')}</button>
        </div>`).join('')}
        <button type="button" class="btn btn-ghost sm" data-action="addmov" data-i="${i}">${icon('plus')} Bewegung</button>
      </div>
      <div class="result">
        <div class="result-title">Ergebnis</div>
        ${p.format === 'fortime' ? `<div class="row">
            <label class="field grow"><span>Zeit (mm:ss)</span><input inputmode="numeric" data-bind="parts.${i}.result.timeSec" data-type="time" value="${esc(r.timeSec ? fmtTime(r.timeSec) : '')}" placeholder="10:15" ${r.capped ? 'disabled' : ''}></label>
            <label class="toggle"><input type="checkbox" data-bind="parts.${i}.result.capped" data-type="bool" data-rerender="1" ${r.capped ? 'checked' : ''}><span>Time Cap</span></label>
          </div>
          ${r.capped ? `<label class="field"><span>Wdh. beim Cap</span><input type="number" inputmode="numeric" data-bind="parts.${i}.result.reps" data-type="num" value="${esc(r.reps ?? '')}"></label>` : ''}` : ''}
        ${p.format === 'amrap' ? `<div class="row">
            <label class="field"><span>Runden</span><input type="number" inputmode="numeric" data-bind="parts.${i}.result.rounds" data-type="num" value="${esc(r.rounds ?? '')}"></label>
            <label class="field"><span>+ Wdh.</span><input type="number" inputmode="numeric" data-bind="parts.${i}.result.reps" data-type="num" value="${esc(r.reps ?? '')}"></label>
          </div>` : ''}
        ${p.format === 'interval' ? `<div class="row">
            <label class="field"><span>Score gesamt</span><input type="number" inputmode="decimal" data-bind="parts.${i}.result.score" data-type="num" value="${esc(r.score ?? '')}" placeholder="z. B. 120"></label>
            <label class="field"><span>Einheit</span><input data-bind="parts.${i}.result.unit" value="${esc(r.unit || '')}" placeholder="Cal, Wdh., m" list="unitlist"></label>
          </div><datalist id="unitlist"><option>Cal</option><option>Wdh.</option><option>m</option><option>Runden</option></datalist>
          <label class="field"><span>Notiz zum Ergebnis</span><input data-bind="parts.${i}.result.text" value="${esc(r.text || '')}" placeholder="z. B. Runde 1–4 je 18 Cal, danach 14"></label>` : ''}
        ${p.format === 'emom' ? `<label class="field"><span>Ergebnis</span><input data-bind="parts.${i}.result.text" value="${esc(r.text || '')}" placeholder="z. B. alle Runden geschafft"></label>` : ''}
        <div class="seg" role="radiogroup" aria-label="Rx oder Scaled">
          <button type="button" class="${p.rx !== false ? 'on' : ''}" data-action="rx" data-i="${i}" data-value="1">Rx</button>
          <button type="button" class="${p.rx === false ? 'on' : ''}" data-action="rx" data-i="${i}" data-value="0">Scaled</button>
        </div>
      </div>`;
  }

  return `<section class="card part" data-i="${i}">
    <div class="part-head">
      <span class="part-label">${esc(p.label)}</span>
      <div class="part-title">${p.benchmark ? `<strong>${esc(p.benchmark)}</strong><span class="tag">Benchmark</span>` : `<select class="fmt" data-bind="parts.${i}.format" data-rerender="1" aria-label="Format">${fmtOpts}</select>`}</div>
      <div class="part-tools">
        ${i > 0 ? `<button type="button" class="icon-btn sm" data-action="moveup" data-i="${i}" aria-label="Nach oben">${icon('up')}</button>` : ''}
        <button type="button" class="icon-btn sm" data-action="delpart" data-i="${i}" aria-label="Teil löschen">${icon('trash')}</button>
      </div>
    </div>
    <div class="chips chips-sm">${catChips}</div>
    ${body}
    <label class="field"><span>Freitext</span><textarea rows="2" data-bind="parts.${i}.text" data-rerender="1" placeholder="Beschreibung wie auf dem Whiteboard">${esc(p.text || '')}</textarea></label>
    ${benchHint(p, i)}
    ${riskHints(p)}
    ${['fortime', 'amrap', 'emom'].includes(p.format) ? `<button type="button" class="btn btn-ghost sm" data-action="timerpart" data-i="${i}">${icon('timer')} Timer starten</button>` : ''}
  </section>`;
}

function benchHint(p, i) {
  if (p.benchmark) return '';
  const b = detectBenchmark(`${p.title || ''} ${p.text || ''}`);
  return b ? `<p class="hint hint-ok bench-hint">Ist das der Benchmark <strong>${esc(b.name)}</strong>? <button type="button" class="link-btn" data-action="usebenchmark" data-i="${i}" data-value="${esc(b.name)}">Übernehmen</button></p>` : '';
}

function setPath(obj, path, value) {
  const keys = path.split('.');
  let o = obj;
  for (let k = 0; k < keys.length - 1; k++) {
    const key = keys[k];
    if (o[key] == null) o[key] = /^\d+$/.test(keys[k + 1]) ? [] : {};
    o = o[key];
  }
  o[keys[keys.length - 1]] = value;
}

function readInput(el) {
  const t = el.dataset.type;
  if (t === 'num') return num(el.value);
  if (t === 'time') return parseTime(el.value);
  if (t === 'bool') return el.checked;
  return el.value;
}

$app.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.tm) return timer.setField(el.dataset.tm, el.value);
  if (el.dataset.chk && chk) {
    chk[el.dataset.chk] = num(el.value);
    return;
  }
  if (!draft || !el.dataset.bind || el.dataset.rerender || !isEditRoute()) return;
  setPath(draft, el.dataset.bind, readInput(el));
  persistDraft();
});

$app.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.action === 'addbenchmark' && el.value) {
    const b = findBenchmark(el.value);
    draft.parts.push(partFromBenchmark(nextLabel(), b));
    return render();
  }
  if (el.dataset.action === 'prsearch' || el.dataset.chk) return;
  if (!draft || !el.dataset.bind || !isEditRoute()) return;
  setPath(draft, el.dataset.bind, readInput(el));
  persistDraft();
  if (el.dataset.rerender) {
    // Beim Wechsel der Übung im Kraftteil letzte Werte vorschlagen
    const m = el.dataset.bind.match(/^parts\.(\d+)\.exercise$/);
    if (m) prefillSets(draft.parts[Number(m[1])]);
    // erst nach dem Fokuswechsel neu zeichnen, damit das neu angetippte Feld aktiv bleibt
    setTimeout(render, 0);
    return;
  }
});

function prefillSets(p) {
  if (p.format !== 'strength' || (p.sets || []).some((s) => s.reps || s.weightKg)) return;
  for (const t of store.trainings()) {
    if (t.id === draft.id) continue;
    const prev = (t.parts || []).find((x) => x.format === 'strength' && x.exercise === p.exercise && (x.sets || []).length);
    if (prev) {
      p.sets = prev.sets.map((s) => ({ reps: s.reps, weightKg: s.weightKg }));
      return;
    }
  }
}

$app.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn || btn.tagName === 'SELECT') return;
  const a = btn.dataset.action;
  const i = btn.dataset.i != null ? Number(btn.dataset.i) : null;
  const j = btn.dataset.j != null ? Number(btn.dataset.j) : null;
  const v = btn.dataset.value;

  if (a.startsWith('tm')) return timer.action(a, btn);
  switch (a) {
    case 'chk': {
      const f = btn.dataset.field;
      const n = Number(v);
      chk[f] = chk[f] === n ? null : n;
      return render();
    }
    case 'chksave': {
      const w = document.querySelector('[data-chk="weightKg"]');
      if (w) chk.weightKg = num(w.value);
      const wc = document.querySelector('[data-chk="waistCm"]');
      if (wc) chk.waistCm = num(wc.value);
      if (chk.shoulder == null && chk.weightKg == null && chk.waistCm == null) return toast('Bitte mindestens einen Wert eintragen', true);
      const c = { ...chk };
      for (const k of ['shoulder', 'sleep', 'weightKg', 'waistCm']) if (c[k] == null) delete c[k];
      store.upsertCheckin(c);
      chkEditing = false;
      chk = null;
      toast('Morgen-Check gespeichert');
      return render();
    }
    case 'chkedit':
      chkEditing = true;
      chk = null;
      return render();
    case 'pain': {
      const n = Number(v);
      draft.shoulderPain = draft.shoulderPain === n ? null : n;
      return render();
    }
    case 'rehaopen':
      draft.rehaOpen = true;
      return render();
    case 'reha': {
      const set = new Set(draft.reha || []);
      if (set.has(v)) set.delete(v);
      else set.add(v);
      draft.reha = REHA_ALL.map((r) => r.id).filter((id) => set.has(id));
      return render();
    }
    case 'activation':
      draft.activation = !draft.activation;
      return render();
    case 'usebenchmark': {
      const b = findBenchmark(v);
      const old = draft.parts[i];
      const np = partFromBenchmark(old.label, b);
      draft.parts[i] = { ...np, id: old.id, text: old.text, result: old.result || {}, rx: old.rx !== false, movements: (old.movements || []).some((m) => m.exercise) ? old.movements : np.movements };
      return render();
    }
    case 'timerpart': {
      const p = draft.parts[i];
      const q = new URLSearchParams({ mode: p.format, part: String(i), back: location.hash });
      if (p.format === 'fortime' && p.timeCapMin) q.set('cap', p.timeCapMin);
      if (p.format === 'amrap' && p.durationMin) q.set('min', p.durationMin);
      if (p.format === 'emom') {
        const every = (p.intervalMin || 1) * 60;
        q.set('every', every);
        if (p.durationMin) q.set('rounds', Math.max(1, Math.round((p.durationMin * 60) / every)));
      }
      persistDraft();
      location.hash = `#/timer?${q}`;
      return;
    }
    case 'rehaall':
      {
        const ids = rehaCountable(draft.date).map((r) => r.id);
        const all = ids.every((id) => (draft.reha || []).includes(id));
        draft.reha = all ? [] : ids;
      }
      draft.rehaOpen = true;
      return render();
    case 'regen': {
      const set = new Set(draft.regen || []);
      if (set.has(v)) set.delete(v); else set.add(v);
      draft.regen = [...set];
      return render();
    }
    case 'kurs':
      draft.kurs = draft.kurs === v ? null : v;
      return render();
    case 'type':
      draft.type = v;
      if (isStructured(v) && !draft.parts) draft.parts = [];
      return render();
    case 'kraftvorlage': {
      if ((draft.parts || []).length && !confirm('Vorhandene Teile ersetzen?')) return;
      if (v === 'last') {
        const last = store.trainings().find((t) => t.type === 'kraft' && t.id !== draft.id && (t.parts || []).length);
        if (!last) return toast('Noch kein Krafttraining gespeichert', true);
        draft.parts = JSON.parse(JSON.stringify(last.parts)).map((p) => ({ ...p, id: uid() }));
      } else {
        draft.parts = KRAFT_TEMPLATES[v].map(([exercise, n, scheme], k) => {
          const p = newPart(String.fromCharCode(65 + k), { category: 'strength', format: 'strength', exercise, scheme, sets: Array.from({ length: n }, () => ({ reps: null, weightKg: null })) });
          prefillSets(p);
          return p;
        });
      }
      return render();
    }
    case 'addpart': {
      const init = v === 'strength'
        ? { category: 'strength', format: 'strength', sets: [{ reps: null, weightKg: null }] }
        : v === 'other'
          ? { category: 'skill', format: 'other' }
          : { category: 'wod', format: 'fortime', movements: [{ exercise: '', reps: '', weightKg: null }] };
      draft.parts.push(newPart(nextLabel(), init));
      render();
      document.querySelector(`.part[data-i="${draft.parts.length - 1}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    case 'delpart':
      if (!confirm(`Teil ${draft.parts[i].label} löschen?`)) return;
      draft.parts.splice(i, 1);
      relabel();
      return render();
    case 'moveup':
      [draft.parts[i - 1], draft.parts[i]] = [draft.parts[i], draft.parts[i - 1]];
      relabel();
      return render();
    case 'cat':
      draft.parts[i].category = v;
      return render();
    case 'rx':
      draft.parts[i].rx = v === '1';
      return render();
    case 'addset': {
      const sets = draft.parts[i].sets || (draft.parts[i].sets = []);
      const last = sets[sets.length - 1];
      sets.push(last ? { ...last } : { reps: null, weightKg: null });
      return render();
    }
    case 'delset':
      draft.parts[i].sets.splice(j, 1);
      return render();
    case 'fromscheme': {
      const p = draft.parts[i];
      const reps = String(p.scheme).split(/[-–x×,\s]+/).map(Number).filter((n) => n > 0);
      const old = p.sets || [];
      p.sets = reps.map((r, k) => ({ reps: r, weightKg: old[k]?.weightKg ?? null }));
      return render();
    }
    case 'addmov':
      (draft.parts[i].movements ||= []).push({ exercise: '', reps: '', weightKg: null });
      return render();
    case 'delmov':
      draft.parts[i].movements.splice(j, 1);
      return render();
    case 'save':
      return save();
    case 'discard': {
      const wasNew = !store.getTraining(draft.id);
      if (!confirm(wasNew ? 'Entwurf verwerfen?' : 'Änderungen verwerfen?')) return;
      const id = draft.id;
      draft = null;
      persistDraft();
      location.hash = wasNew ? '#/' : `#/training/${id}`;
      return;
    }
    case 'delete': {
      const id = btn.dataset.id;
      if (!confirm('Training wirklich löschen?')) return;
      store.deleteTraining(id);
      toast('Training gelöscht');
      location.hash = '#/verlauf';
      return;
    }
    case 'filter':
      historyFilter = v;
      return render();
    case 'savecfg':
      return saveSettings();
    case 'syncnow':
      await store.sync();
      toast(store.getStatus().message);
      return;
    case 'export':
      return exportData();
    case 'addtrip': {
      const from = document.getElementById('trip-from').value;
      const to = document.getElementById('trip-to').value;
      const label = document.getElementById('trip-label').value.trim();
      if (!from || !to || to < from) return toast('Bitte Von und Bis angeben', true);
      store.upsertTrip({ from, to, ...(label ? { label } : {}) });
      toast('Reise gespeichert');
      return render();
    }
    case 'deltrip':
      if (!confirm('Reise löschen?')) return;
      store.deleteTrip(v);
      return render();
    case 'closecele':
      document.querySelector('.cele')?.remove();
      return;
  }
});

function relabel() {
  draft.parts.forEach((p, k) => (p.label = String.fromCharCode(65 + k)));
}

function cleanDraft(t) {
  const c = structuredClone(t);
  delete c.rehaOpen;
  if (!c.activation) delete c.activation;
  if (!(c.reha || []).length) delete c.reha;
  if (c.type === 'laufen' || c.type === 'cardio') {
    if (c.timeSec) c.durationMin = Math.round(c.timeSec / 60);
    if (c.distanceKm == null) delete c.distanceKm;
    if (c.type !== 'laufen' || !c.timeSec) delete c.timeSec;
  } else {
    delete c.distanceKm;
    delete c.timeSec;
  }
  if (c.shoulderPain == null) delete c.shoulderPain;
  if (c.type !== 'crossfit' || !c.kurs) delete c.kurs;
  if (c.type !== 'regeneration' || !(c.regen || []).length) delete c.regen;
  if (!isStructured(c.type)) {
    delete c.parts;
  } else {
    delete c.durationMin;
    for (const p of c.parts) {
      p.movements = (p.movements || []).filter((m) => m.exercise || m.reps);
      p.sets = (p.sets || []).filter((s) => s.reps || s.weightKg);
      for (const k of Object.keys(p)) if (p[k] === '' || p[k] == null) delete p[k];
      if (p.result) for (const k of Object.keys(p.result)) if (p.result[k] === '' || p.result[k] == null || p.result[k] === false) delete p.result[k];
      // Strength-Sätze erben die Übung des Teils
      if (p.format === 'strength') p.sets = p.sets.map((s) => ({ ...s, exercise: p.exercise }));
    }
  }
  return c;
}

function save() {
  // alle Felder noch einmal einlesen (z. B. bei Autofill ohne input-Event)
  document.querySelectorAll('#editform [data-bind]').forEach((el) => setPath(draft, el.dataset.bind, readInput(el)));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date || '')) draft.date = todayISO();
  const saved = store.upsertTraining(cleanDraft(draft));
  draft = null;
  persistDraft();
  refreshRecords();
  const prs = prsOfTraining(records, saved.id);
  location.hash = `#/training/${saved.id}`;
  if (prs.length) celebrate(prs);
  else toast('Gespeichert');
}

/* ---------- Training-Detail ---------- */

function viewTraining(id) {
  const t = store.getTraining(id);
  if (!t) return viewNotFound();
  const type = TRAINING_TYPES[t.type] || TRAINING_TYPES.sonstiges;
  const prs = prsOfTraining(records, t.id);
  const prKeys = new Set(prs.map((x) => x.rec.key));
  return `${header(fmtDate(t.date), { back: '#/verlauf', right: `<a class="icon-btn" href="#/bearbeiten/${t.id}" aria-label="Bearbeiten">${icon('edit')}</a>` })}
  <main class="page">
    <div class="detail-type">${type.icon} ${esc(type.label)}${t.kurs && CLASSES[t.kurs] ? ` · ${esc(CLASSES[t.kurs])}` : ''}${cardioText(t) ? ` · ${esc(cardioText(t))}` : t.durationMin ? ` · ${t.durationMin} min` : ''}${t.source === 'claude' ? ' · <span class="muted">von Claude eingetragen</span>' : ''}</div>
    ${t.shoulderPain != null || (t.reha || []).length || t.activation ? `<section class="card"><div class="part-sub">Linke Schulter</div>${t.shoulderPain != null ? `<p>${painTag(t.shoulderPain)}</p>` : ''}${t.activation ? '<p class="small">Aktivierung vor dem WOD gemacht</p>' : ''}${(t.reha || []).length ? `<div class="chips chips-sm">${REHA_ALL.filter((r) => t.reha.includes(r.id)).map((r) => `<span class="chip chip-sm on">${esc(r.name)}</span>`).join('')}</div>` : ''}</section>` : ''}
    ${prs.length ? `<div class="card prbanner">${icon('trophy')}<div>${prs.map(({ rec, point }) => `<div><strong>Neuer PR:</strong> ${esc(recTitle(rec))} – ${esc(fmtValue(rec, point))}</div>`).join('')}</div></div>` : ''}
    ${(t.parts || []).map((p) => partDetail(p, prKeys) + repeatBox(t, p)).join('')}
    ${t.notes ? `<section class="card"><div class="part-sub">Notizen</div><p class="pre">${esc(t.notes)}</p></section>` : ''}
    <button type="button" class="btn btn-danger" data-action="delete" data-id="${t.id}">${icon('trash')} Training löschen</button>
  </main>`;
}

function partDetail(p) {
  const head = p.benchmark || p.exercise || p.title || FORMATS[p.format];
  const meta = [];
  if (p.category) meta.push(CATEGORIES[p.category]);
  if (!p.benchmark && p.format !== 'strength' && p.format !== 'other' && head !== FORMATS[p.format]) meta.push(FORMATS[p.format]);
  if (p.rounds) meta.push(`${p.rounds} Runden`);
  if (p.durationMin) meta.push(`${p.durationMin} min`);
  if (p.intervalMin) meta.push(`alle ${p.intervalMin} min`);
  if (p.workSec) meta.push(`${fmtTime(p.workSec)} Arbeit${p.restSec ? ` / ${fmtTime(p.restSec)} Pause` : ''}`);
  if (p.timeCapMin) meta.push(`TC ${p.timeCapMin} min`);
  if (p.scheme) meta.push(p.scheme);
  if (p.percent) meta.push(`@ ${p.percent} %`);
  const res = resultText(p);
  return `<section class="card part-detail">
    <div class="part-head"><span class="part-label">${esc(p.label || '')}</span><div class="part-title"><strong>${esc(head)}</strong>${p.format !== 'strength' && p.format !== 'other' && p.format !== 'maxreps' ? `<span class="tag ${p.rx === false ? '' : 'tag-rx'}">${p.rx === false ? 'Scaled' : 'Rx'}</span>` : ''}</div></div>
    <div class="muted small">${esc(meta.filter(Boolean).join(' · '))}</div>
    ${(p.movements || []).length ? `<ul class="movlist">${p.movements.map((m) => `<li><span>${esc(m.reps || '')}</span> ${esc(m.exercise)}${m.weightKg ? ` <span class="muted">${esc(fmtKg(m.weightKg))}</span>` : ''}${m.note ? ` <span class="muted">(${esc(m.note)})</span>` : ''}</li>`).join('')}</ul>` : ''}
    ${(p.sets || []).length ? `<div class="setlist">${p.sets.map((s, k) => `<span class="setchip"><small>${k + 1}</small>${esc(s.reps ?? '?')} × ${esc(s.weightKg ?? '?')} kg</span>`).join('')}</div>` : ''}
    ${res && p.format !== 'strength' ? `<div class="bigresult">${esc(res)}</div>` : ''}
    ${p.text ? `<p class="pre muted">${esc(p.text)}</p>` : ''}
  </section>`;
}

// Gleicher WOD schon einmal gemacht? Dann Vergleich mit dem letzten Mal
function repeatBox(t, p) {
  const reps = repeatsOf(store.trainings(), t, p);
  if (!reps.length) return '';
  const last = reps[0];
  const a = p.result || {};
  const b = last.part.result || {};
  let cmp = '';
  if (p.format === 'fortime' && a.timeSec && b.timeSec && !a.capped && !b.capped) {
    const d = a.timeSec - b.timeSec;
    cmp = d === 0 ? 'gleich schnell' : `${fmtTime(Math.abs(d))} ${d < 0 ? 'schneller' : 'langsamer'}`;
  } else if (p.format === 'interval' && a.score != null && b.score != null && (a.unit || '') === (b.unit || '')) {
    const d = Math.round((a.score - b.score) * 10) / 10;
    cmp = d === 0 ? 'gleich' : `${d > 0 ? '+' : ''}${String(d).replace('.', ',')} ${a.unit || ''}`.trim();
  } else if (p.format === 'amrap' && (a.rounds || a.reps) && (b.rounds || b.reps)) {
    const d = ((a.rounds || 0) - (b.rounds || 0));
    cmp = d === 0 ? (a.reps || 0) - (b.reps || 0) === 0 ? 'gleich' : `${(a.reps || 0) - (b.reps || 0) > 0 ? '+' : ''}${(a.reps || 0) - (b.reps || 0)} Wdh.` : `${d > 0 ? '+' : ''}${d} Runden`;
  }
  const rx = (x) => (x.rx === false ? 'Scaled' : 'Rx');
  return `<section class="card repeat">
    <div class="part-sub">↻ Schon ${reps.length}× gemacht</div>
    ${reps.slice(0, 3).map((r) => `<a class="rep-row" href="#/training/${r.training.id}"><span>${esc(fmtDate(r.training.date, false))}</span><span>${esc(resultText(r.part) || '–')} <span class="muted small">${rx(r.part)}</span></span></a>`).join('')}
    ${cmp ? `<p class="small"><strong>Heute vs. letztes Mal:</strong> ${esc(cmp)}${rx(p) !== rx(last.part) ? ` <span class="muted">(${rx(p)} vs. ${rx(last.part)})</span>` : ''}</p>` : ''}
  </section>`;
}

/* ---------- Verlauf ---------- */

function viewHistory() {
  const all = store.trainings().filter((t) => historyFilter === 'alle' || t.type === historyFilter);
  const groups = new Map();
  for (const t of all) {
    const key = t.date.slice(0, 7);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  }
  const monthName = (k) => {
    const [y, m] = k.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  };
  return `${header('Verlauf', { right: syncPill() })}
  <main class="page">
    <div class="chips">
      <button type="button" class="chip ${historyFilter === 'alle' ? 'on' : ''}" data-action="filter" data-value="alle">Alle</button>
      ${Object.entries(TRAINING_TYPES).map(([k, v]) => `<button type="button" class="chip ${historyFilter === k ? 'on' : ''}" data-action="filter" data-value="${k}">${v.icon} ${esc(v.label)}</button>`).join('')}
    </div>
    ${all.length ? [...groups.entries()].map(([k, list]) => `<h2 class="sec">${esc(monthName(k))} <span class="muted">${list.length}</span></h2>${list.map(trainingCard).join('')}`).join('') : `<div class="empty"><div class="empty-big">🗓️</div><p>Noch keine Trainings${historyFilter !== 'alle' ? ' in dieser Kategorie' : ''}.</p></div>`}
  </main>`;
}

/* ---------- PRs ---------- */

function viewPRs() {
  const q = prSearch.trim().toLowerCase();
  const recs = [...records.values()].filter((r) => r.best && (!q || r.name.toLowerCase().includes(q)));
  const lifts = new Map();
  for (const r of recs.filter((r) => r.kind === 'lift')) {
    if (!lifts.has(r.name)) lifts.set(r.name, []);
    lifts.get(r.name).push(r);
  }
  const benches = recs.filter((r) => r.kind === 'bench').sort((a, b) => a.name.localeCompare(b.name));
  const maxes = recs.filter((r) => r.kind === 'max');

  return `${header('Personal Records', { right: syncPill() })}
  <main class="page">
    <input class="search" type="search" placeholder="Übung oder Benchmark suchen" value="${esc(prSearch)}" data-action="prsearch" id="prsearch">
    ${!recs.length ? `<div class="empty"><div class="empty-big">🏆</div><p>Noch keine Bestwerte.<br>Sie entstehen automatisch, sobald du Kraftsätze oder Benchmarks einträgst.</p></div>` : ''}
    ${lifts.size ? `<h2 class="sec">Kraft</h2>${[...lifts.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([name, list]) => {
      const byReps = new Map(list.map((r) => [r.reps, r]));
      const shown = [...new Set([...RM_REPS, ...list.map((r) => r.reps)])].filter((n) => byReps.has(n)).sort((a, b) => a - b);
      const orm = oneRepMax(records, name);
      return `<div class="card liftcard"><div class="liftname">${esc(name)}${orm ? `<span class="orm">1RM ${orm.estimated ? '≈ ' : ''}${esc(fmtKg(roundTo(orm.value, 0.5)))}</span>` : ''}</div><div class="rmrow">${shown.map((n) => {
        const r = byReps.get(n);
        return `<a class="rm" href="#/pr/${encodeURIComponent(r.key)}"><small>${n}RM</small><strong>${esc(String(r.best.value).replace('.', ','))}</strong><small>kg</small></a>`;
      }).join('')}</div></div>`;
    }).join('')}` : ''}
    ${benches.length ? `<h2 class="sec">Benchmarks</h2>${benches.map(prRow).join('')}` : ''}
    ${maxes.length ? `<h2 class="sec">Max Wiederholungen</h2>${maxes.map(prRow).join('')}` : ''}
  </main>`;
}

function prRow(r) {
  return `<a class="card prrow" href="#/pr/${encodeURIComponent(r.key)}">
    <div><div class="prrow-name">${esc(recTitle(r))}</div><div class="muted small">${esc(relDate(r.best.date))} · ${r.history.length}× gemacht</div></div>
    <div class="prrow-val">${esc(fmtValue(r))}</div>
  </a>`;
}

document.addEventListener('input', (e) => {
  if (e.target.id === 'prsearch') {
    prSearch = e.target.value;
    const pos = e.target.selectionStart;
    render();
    const el = document.getElementById('prsearch');
    el.focus();
    el.setSelectionRange(pos, pos);
  }
});

function viewPR(key) {
  const rec = records.get(key);
  if (!rec) return viewNotFound();
  return `${header(recTitle(rec), { back: '#/prs' })}
  <main class="page">
    <section class="card hero">
      <div class="muted small">Bestwert · ${esc(fmtDate(rec.best.date, false))}</div>
      <div class="hero-val">${esc(fmtValue(rec))}</div>
      ${sparkline(rec)}
    </section>
    ${rec.kind === 'lift' ? pctTable(rec.name) : ''}
    <h2 class="sec">Alle Ergebnisse</h2>
    ${[...rec.history].reverse().map((p) => `<a class="card prrow" href="#/training/${p.trainingId}">
      <div><div>${esc(fmtDate(p.date))}</div></div>
      <div class="prrow-val ${p.isPR ? 'accent' : ''}">${p.isPR ? '★ ' : ''}${esc(fmtValue(rec, p))}</div>
    </a>`).join('')}
  </main>`;
}

// %-Tabelle vom (geschätzten) 1RM, wie die Prozent-Charts großer WOD-Apps
function pctTable(exercise) {
  const orm = oneRepMax(records, exercise);
  if (!orm) return '';
  const pcts = [50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100];
  return `<section class="card">
    <div class="goals-head"><strong>1RM ${orm.estimated ? '≈ ' : ''}${esc(fmtKg(roundTo(orm.value, 0.5)))}</strong><span class="muted small">${orm.estimated ? 'geschätzt (Epley) aus Arbeitssätzen' : 'echter Maximalversuch'}</span></div>
    <div class="pct-grid">${pcts.map((x) => `<div class="pct-cell"><span class="muted small">${x} %</span><strong>${esc(fmtKg(roundTo((orm.value * x) / 100, 0.5)))}</strong></div>`).join('')}</div>
  </section>`;
}

/* ---------- Benchmarks ---------- */

function viewBenchmarks() {
  const group = (g) => BENCHMARKS.filter((b) => b.group === g).map((b) => {
    const rx = records.get(`bench|${b.name}|rx`);
    const sc = records.get(`bench|${b.name}|scaled`);
    return `<section class="card bench">
      <div class="bench-head"><strong>${esc(b.name)}</strong><span class="tag">${b.format === 'amrap' ? `AMRAP ${b.durationMin}` : 'For Time'}</span></div>
      <div class="muted small">${b.rounds ? `${b.rounds} Runden: ` : ''}${b.movements.map((m) => `${m.reps} ${m.exercise}${m.weightKg ? ` (${m.weightKg} kg)` : ''}${m.note ? ` (${m.note})` : ''}`).join(', ')}${b.note ? ` · ${b.note}` : ''}</div>
      <div class="bench-foot">
        <div>${rx ? `<a href="#/pr/${encodeURIComponent(rx.key)}" class="accent">Rx ${esc(fmtValue(rx))}</a>` : ''} ${sc ? `<a href="#/pr/${encodeURIComponent(sc.key)}" class="muted">Scaled ${esc(fmtValue(sc))}</a>` : ''}${!rx && !sc ? '<span class="muted small">noch nicht gemacht</span>' : ''}</div>
        <a class="btn btn-ghost sm" href="#/neu?benchmark=${encodeURIComponent(b.name)}">Eintragen</a>
      </div>
    </section>`;
  }).join('');
  return `${header('Benchmarks', { right: syncPill() })}
  <main class="page">
    <h2 class="sec">The Girls</h2>${group('Girl')}
    <h2 class="sec">Hero WODs</h2>${group('Hero')}
  </main>`;
}

/* ---------- Einstellungen ---------- */

function viewSettings() {
  const cfg = store.getConfig();
  const s = store.getStatus();
  return `${header('Einstellungen', { back: '#/' })}
  <main class="page form">
    <section class="card">
      <h2 class="card-title">GitHub-Speicher</h2>
      <p class="muted small">Deine Trainings werden als JSON-Datei in einem privaten GitHub-Repo gespeichert. So sind iPhone und Laptop synchron, und Claude kann Einträge aus Fotos ergänzen.</p>
      <div class="row">
        <label class="field"><span>Owner</span><input id="cfg-owner" value="${esc(cfg.owner)}" autocapitalize="off"></label>
        <label class="field"><span>Repo</span><input id="cfg-repo" value="${esc(cfg.repo)}" autocapitalize="off"></label>
      </div>
      <label class="field"><span>Datei</span><input id="cfg-path" value="${esc(cfg.path)}" autocapitalize="off"></label>
      <label class="field"><span>Zugangs-Token (fine-grained, nur dieses Repo, Contents: Read & Write)</span><input id="cfg-token" type="password" value="${esc(cfg.token)}" autocapitalize="off" autocomplete="off" placeholder="github_pat_…"></label>
      <div class="row gap">
        <button type="button" class="btn btn-primary" data-action="savecfg">Speichern & testen</button>
        <button type="button" class="btn btn-ghost" data-action="syncnow">Jetzt synchronisieren</button>
      </div>
      <div class="status status-${esc(s.state)}">${esc(s.message || '')}</div>
    </section>
    ${tripsCard()}
    <section class="card">
      <h2 class="card-title">Daten</h2>
      <p class="muted small">${store.trainings().length} Trainings gespeichert.</p>
      <button type="button" class="btn btn-ghost" data-action="export">Als JSON exportieren</button>
    </section>
    <p class="muted small center">TrainingsApp v0.0.8.1</p>
  </main>`;
}

function tripsCard() {
  const today = todayISO();
  const list = store.trips().filter((x) => x.to >= addDaysISO(today, -60));
  const fmt = (iso) => fmtDate(iso, false);
  return `<section class="card">
    <h2 class="card-title">Reisemodus</h2>
    <p class="muted small">In Wochen, die überwiegend auf Reisen liegen, gelten kleinere Ziele: 3 aktive Tage (Kurs, Hotel-Workout, Lauf, Padel) und 2× Schulter-Programm. Für Hotel-Gyms gibt es beim Krafttraining die Vorlage „Hotel“.</p>
    ${list.map((x) => `<div class="row gap trip-row"><span>${esc(fmt(x.from))} – ${esc(fmt(x.to))}${x.label ? ` · ${esc(x.label)}` : ''}${inTrip(today, [x]) ? ' <span class="kind k-train">jetzt</span>' : ''}</span><button type="button" class="link-btn" data-action="deltrip" data-value="${esc(x.id)}">Löschen</button></div>`).join('')}
    <div class="row">
      <label class="field"><span>Von</span><input id="trip-from" type="date"></label>
      <label class="field"><span>Bis</span><input id="trip-to" type="date"></label>
    </div>
    <label class="field"><span>Name (optional)</span><input id="trip-label" placeholder="z. B. Australien"></label>
    <button type="button" class="btn btn-ghost" data-action="addtrip">Reise hinzufügen</button>
  </section>`;
}

async function saveSettings() {
  const cfg = {
    owner: document.getElementById('cfg-owner').value.trim(),
    repo: document.getElementById('cfg-repo').value.trim(),
    path: document.getElementById('cfg-path').value.trim() || 'data/trainings.json',
    branch: 'main',
    token: document.getElementById('cfg-token').value.trim(),
  };
  store.setConfig(cfg);
  try {
    await testAccess(cfg);
    await store.sync();
    toast(store.getStatus().state === 'ok' ? 'Verbunden und synchronisiert' : store.getStatus().message);
  } catch (e) {
    toast(`Verbindung fehlgeschlagen: ${e.message}`, true);
  }
  render();
}

function exportData() {
  const blob = new Blob([JSON.stringify(store.exportDb(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `trainings-${todayISO()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function viewNotFound() {
  return `${header('Nicht gefunden', { back: '#/' })}<main class="page"><div class="empty"><p>Diesen Eintrag gibt es nicht (mehr).</p></div></main>`;
}

/* ---------- Feedback ---------- */

function toast(msg, isErr = false) {
  const el = document.createElement('div');
  el.className = `toast ${isErr ? 'toast-err' : ''}`;
  el.textContent = msg;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  }, 2600);
}

function celebrate(prs) {
  const colors = ['#c8ff2e', '#ffb020', '#4cc9f0', '#ff4d6d', '#ffffff'];
  const confetti = Array.from({ length: 40 }, (_, k) => `<i style="left:${Math.random() * 100}%;background:${colors[k % colors.length]};animation-delay:${Math.random() * 0.4}s;animation-duration:${1.6 + Math.random()}s"></i>`).join('');
  const el = document.createElement('div');
  el.className = 'cele';
  el.dataset.action = 'closecele';
  el.innerHTML = `<div class="confetti">${confetti}</div><div class="cele-card"><div class="cele-trophy">🏆</div><div class="cele-title">Neuer PR!</div>${prs.map(({ rec, point }) => `<div class="cele-row"><span>${esc(recTitle(rec))}</span><strong>${esc(fmtValue(rec, point))}</strong></div>`).join('')}<button class="btn btn-primary" data-action="closecele">Stark!</button></div>`;
  document.body.appendChild(el);
  if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
  el.addEventListener('click', () => el.remove());
}

/* ---------- Start ---------- */

document.getElementById('exlist').innerHTML = EXERCISES.map((e) => `<option value="${esc(e.name)}">`).join('');
render();
store.sync();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // Neue Versionen sofort holen: beim Start und bei jeder Rückkehr in die App nachsehen,
  // und neu laden, sobald der neue Service Worker übernimmt (nicht mitten in einer Eingabe).
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded || isEditRoute()) return;
    reloaded = true;
    location.reload();
  });
  navigator.serviceWorker
    .register('./sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    })
    .catch(() => {});
}
