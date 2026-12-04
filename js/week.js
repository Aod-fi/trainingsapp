// Wochenplan: Heute-Karte auf der Startseite und Wochenübersicht mit Kursplan.
// Die Daten pflegt Claude montags in der Liste `days` (siehe DATENFORMAT.md).
import * as store from './store.js';
import { isTravelWeek } from './progress.js';
import { CLASSES, KURSPLAN, WOD_ABBR, SHOULDER_RISK, REHA_START, TRAINING_TYPES } from './data.js';
import { esc, todayISO, weekStartISO, addDaysISO } from './util.js';

const KIND = {
  training: { label: 'Trainingstag', cls: 'k-train' },
  doppel: { label: 'Doppel-Tag', cls: 'k-double' },
  ruhe: { label: 'Ruhetag', cls: 'k-rest' },
};
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

// Zusätzliche Skalierungen laut Spielregeln, die nicht in SHOULDER_RISK stehen
const EXTRA_RISK = [
  { names: ['Handstand Push-up', 'HSPU'], alt: 'erhöhte Push-ups oder leichte DB Press' },
  { names: ['Wall Walk'], alt: 'halbe Höhe, Plank Shoulder Taps oder Z-Press' },
  { names: ['Rope Climb'], alt: 'Ring Rows' },
];

const dayNum = (iso) => `${Number(iso.slice(8))}.${Number(iso.slice(5, 7))}.`;
const weekday = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};
const reRisk = (name) => new RegExp(`(^|[^a-z])${name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(e?s)?(?![a-z])`, 'i');

// Findet schulterkritische Übungen in einem WOD-Text (bis zum Ende von Phase 2)
export function shoulderNotes(text, date) {
  if (!text || date > addDaysISO(REHA_START, 70)) return [];
  let low = ` ${text.toLowerCase()} `;
  for (const [abbr, name] of Object.entries(WOD_ABBR)) low = low.replace(new RegExp(`(^|[^a-z])${abbr}(?![a-z])`, 'g'), `$1${name.toLowerCase()}`);
  // „strict pull-ups“ ist schon die Skalierung
  low = low.replace(/strict pull-?ups?/g, ' ');
  const out = [];
  for (const r of [...SHOULDER_RISK, ...EXTRA_RISK]) {
    const hit = r.names.find((n) => reRisk(n).test(low));
    if (hit && !out.some((o) => o.alt === r.alt)) out.push({ name: hit, alt: r.alt });
  }
  return out;
}

function itemLabel(it) {
  if (it.kurs) return `${CLASSES[it.kurs] || it.kurs}${it.title ? ` · ${it.title}` : ''}`;
  return it.title || '';
}

function coachFor(day, time) {
  if (!day.coach || !time) return '';
  return time < '12:00' ? day.coach.am || '' : day.coach.pm || '';
}

function doneOn(date, trainings) {
  return trainings.filter((t) => t.date === date);
}

function doneChips(list) {
  if (!list.length) return '';
  return `<span class="wk-done" title="erledigt">✓ ${list.map((t) => esc(t.kurs && CLASSES[t.kurs] ? CLASSES[t.kurs] : (TRAINING_TYPES[t.type] || {}).label || t.type)).join(', ')}</span>`;
}

function planLines(day, { withWod = false } = {}) {
  return (day.plan || []).map((it) => {
    const coach = it.kurs ? coachFor(day, it.time) : '';
    const wod = withWod && it.kurs && day.wods ? day.wods[it.kurs] : '';
    const notes = withWod ? shoulderNotes(wod, day.date) : [];
    return `<div class="pl">
      <span class="pl-time">${esc(it.time || '')}</span>
      <div class="pl-main">
        <div class="pl-what ${it.kurs ? 'pl-kurs' : ''}">${esc(itemLabel(it))}${coach ? ` <span class="muted small">· ${esc(coach)}</span>` : ''}</div>
        ${wod ? `<div class="pl-wod">${esc(wod)}</div>` : ''}
        ${it.note ? `<div class="pl-note">${esc(it.note)}</div>` : ''}
        ${notes.length && !it.note ? notes.map((n) => `<div class="hint hint-warn small"><strong>${esc(n.name)}:</strong> ${esc(n.alt)}</div>`).join('') : ''}
      </div>
    </div>`;
  }).join('');
}

// Karte „Heute“ auf der Startseite
export function todayCard() {
  const today = todayISO();
  const day = store.getDay(today);
  const ws = weekStartISO(today);
  const weekHas = store.days().some((d) => d.date >= ws && d.date <= addDaysISO(ws, 6));
  if (!day) {
    if (!weekHas) return `<a class="card today today-empty" href="#/woche"><div class="goals-head"><strong>Heute</strong><span class="muted small">Woche ›</span></div><p class="muted small">Noch kein Wochenplan. Schick Claude am Montag die Wochen-WODs, dann steht hier dein Kurs.</p></a>`;
    return `<a class="card today" href="#/woche"><div class="goals-head"><strong>Heute</strong><span class="muted small">Woche ›</span></div><p class="muted small">Für heute ist nichts geplant.</p></a>`;
  }
  const k = KIND[day.kind] || KIND.training;
  const done = doneOn(today, store.trainings());
  return `<a class="card today" href="#/woche">
    <div class="goals-head"><strong>Heute <span class="kind ${k.cls}">${esc(k.label)}</span></strong><span class="muted small">Woche ›</span></div>
    ${done.length ? `<p class="small">${doneChips(done)}</p>` : ''}
    <div class="plist">${planLines(day, { withWod: true })}</div>
    ${day.planB ? `<p class="muted small"><strong>Plan B:</strong> ${esc(day.planB)}</p>` : ''}
    ${day.note ? `<p class="muted small">${esc(day.note)}</p>` : ''}
  </a>`;
}

function timetable(date, day) {
  const slots = KURSPLAN[weekday(date)] || [];
  if (!slots.length) return '';
  const chosen = new Set((day?.plan || []).filter((p) => p.kurs).map((p) => `${p.time}|${p.kurs}`));
  return `<details class="tt"><summary>Alle Kurse</summary>
    ${slots.map(([time, kurs]) => {
      const wod = day?.wods?.[kurs] || '';
      return `<div class="tt-row ${chosen.has(`${time}|${kurs}`) ? 'on' : ''}"><span class="pl-time">${time}</span><div><div><strong>${esc(CLASSES[kurs] || kurs)}</strong>${day ? ` <span class="muted small">· ${esc(coachFor(day, time))}</span>` : ''}</div>${wod ? `<div class="muted small">${esc(wod)}</div>` : ''}</div></div>`;
    }).join('')}
  </details>`;
}

// Wochenübersicht: Plan je Tag, erledigt-Haken, Plan B und alle Kurse mit WOD
export function viewWeek(query, { header, syncPill }) {
  const params = new URLSearchParams(query || '');
  const today = todayISO();
  const start = weekStartISO(params.get('w') || today);
  const trainings = store.trainings();
  const dates = Array.from({ length: 7 }, (_, i) => addDaysISO(start, i));
  const planned = dates.map((d) => store.getDay(d));
  const nTrain = planned.filter((d) => d && d.kind !== 'ruhe').length;
  const nDouble = planned.filter((d) => d && d.kind === 'doppel').length;
  const nav = `<div class="wk-nav">
    <a class="btn btn-ghost sm" href="#/woche?w=${addDaysISO(start, -7)}">‹ Vorwoche</a>
    <strong>${esc(dayNum(start))}–${esc(dayNum(addDaysISO(start, 6)))}</strong>
    <a class="btn btn-ghost sm" href="#/woche?w=${addDaysISO(start, 7)}">Nächste ›</a>
  </div>`;
  return `${header('Woche', { back: '#/', right: syncPill() })}
  <main class="page">
    ${nav}
    ${isTravelWeek(start, store.trips()) ? '<p class="hint hint-ok small">Reisewoche: Ziel 3 aktive Tage und 2× Schulter-Programm. Hotel-Workout findest du beim Krafttraining unter „Hotel“.</p>' : ''}
    ${planned.some(Boolean) ? `<p class="muted small center">${nTrain} Trainingstage${nDouble ? `, davon ${nDouble} Doppel-Tag${nDouble > 1 ? 'e' : ''}` : ''} · ${7 - nTrain} Ruhetage</p>` : '<p class="muted small center">Für diese Woche gibt es noch keinen Plan. Unten steht der feste Kursplan.</p>'}
    ${dates.map((date, i) => {
      const day = planned[i];
      const k = day ? KIND[day.kind] || KIND.training : null;
      const done = doneOn(date, trainings);
      const isToday = date === today;
      return `<section class="card wk-day ${isToday ? 'is-today' : ''} ${date < today ? 'is-past' : ''}">
        <div class="wk-head"><strong>${WD[weekday(date)]} ${esc(dayNum(date))}${isToday ? ' · heute' : ''}</strong>${k ? `<span class="kind ${k.cls}">${esc(k.label)}</span>` : ''}${doneChips(done)}</div>
        ${day ? `<div class="plist">${planLines(day, { withWod: true })}</div>` : ''}
        ${day?.planB ? `<p class="muted small"><strong>Plan B:</strong> ${esc(day.planB)}</p>` : ''}
        ${day?.note ? `<p class="muted small">${esc(day.note)}</p>` : ''}
        ${timetable(date, day)}
      </section>`;
    }).join('')}
  </main>`;
}
