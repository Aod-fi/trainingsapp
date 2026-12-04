# Datenformat (`data/trainings.json` im Repo trainingsapp-daten)

Eine Datei mit allen Trainings. Claude trägt Trainings aus Whiteboard-Fotos direkt hier ein (`"source": "claude"`).

```json
{
  "version": 1,
  "trainings": [
    {
      "id": "eindeutig, z. B. c-2026-11-04-1",
      "date": "2026-11-04",
      "type": "crossfit | kraft | reha | cardio | laufen | padel | mobility | regeneration | sonstiges",
      "kurs": "harder | faster | stronger | better | team (nur CrossFit, optional)",
      "shoulderPain": 2,
      "reha": ["wall", "yraise"],
      "durationMin": 60,
      "notes": "Freitext",
      "source": "app | claude",
      "createdAt": "ISO-Zeitstempel",
      "updatedAt": "ISO-Zeitstempel (bei Änderung immer neu setzen, sonst wird sie beim Sync verworfen)",
      "deleted": false,
      "parts": [
        {
          "id": "…", "label": "A",
          "category": "warmup | skill | strength | wod | core",
          "format": "strength | fortime | amrap | emom | maxreps | other",
          "title": "nur bei format other",
          "exercise": "bei strength und maxreps, Namen wie in js/data.js",
          "scheme": "5-5-3-3 oder 21-15-9",
          "percent": 60,
          "sets": [{ "exercise": "Back Squat", "reps": 5, "weightKg": 90 }],
          "benchmark": "Jackie (Name exakt wie in js/data.js)",
          "rounds": 3, "durationMin": 12, "intervalMin": 2, "timeCapMin": 12,
          "movements": [{ "exercise": "Thruster", "reps": "50", "weightKg": 15, "note": "" }],
          "result": { "timeSec": 615, "capped": false, "rounds": 14, "reps": 5, "text": "" },
          "rx": false,
          "text": "Originaltext vom Whiteboard"
        }
      ]
    }
  ],
  "checkins": [
    {
      "id": "chk-2026-11-05",
      "date": "2026-11-05",
      "shoulder": 2,
      "sleep": 3,
      "weightKg": 58.0,
      "waistCm": 78.5,
      "createdAt": "ISO-Zeitstempel",
      "updatedAt": "ISO-Zeitstempel"
    }
  ],
  "trips": [
    { "id": "trip-2026-12-19", "from": "2026-12-19", "to": "2027-01-15", "label": "Australien + Phuket", "createdAt": "…", "updatedAt": "…" }
  ],
  "days": [
    {
      "id": "day-2026-12-02",
      "date": "2026-12-02",
      "kind": "training | doppel | ruhe",
      "coach": { "am": "David", "pm": "Bonus" },
      "plan": [
        { "time": "", "title": "5-Min-Aktivierung" },
        { "time": "09:05", "kurs": "harder", "title": "optional, z. B. Engine", "note": "Skalierung, Schulter-Hinweis" }
      ],
      "planB": "16:45 Harder",
      "wods": { "harder": "Back Squat, Running, T2B", "faster": "…", "stronger": "…", "better": "…", "team": "…" },
      "note": "Freitext",
      "createdAt": "ISO-Zeitstempel",
      "updatedAt": "ISO-Zeitstempel"
    }
  ]
}
```

- `kraft`: eigenes Krafttraining außerhalb der Kurse, gleiche Struktur wie CrossFit (`parts` mit `sets`), ohne `kurs`. PRs zählen mit.
- Wochenziele: 4 Trainingstage (`crossfit` + `kraft`, je Kalendertag einmal), 2× `kraft`, 2× Cardio, 3× Schulter-Programm, 3 Ruhetage.
- `kurs`: Kurs der Box. `faster` zählt im Wochenziel als Cardio statt als CrossFit. Padel zählt ebenfalls als Cardio.
- `regen`: bei `regeneration` die Arten als Liste: `massage`, `sauna`, `eisbad`, `dehnen`.
- `shoulderPain`: Schmerz linke Schulter im Training, 0–10 (optional, bei jeder Trainingsart).
- `activation`: `true`, wenn die 5-Minuten-Aktivierung vor dem WOD gemacht wurde (zählt nicht als volles Schulter-Programm).
- `distanceKm`: Distanz bei Laufen/Cardio; `timeSec`: Laufzeit bei Laufen (daraus Pace, `durationMin` wird daraus gerundet).
- `reha`: erledigte Übungen des Schulter-Programms, IDs aus `REHA_EXERCISES` in js/data.js (optional, bei jeder Trainingsart).
- `checkins`: Morgen-Check, höchstens einer pro Tag (`id` = `chk-` + Datum). `shoulder` 0–10, `sleep` 1–5, `weightKg` optional.
- Beim Sync werden `trainings` und `checkins` Eintrag für Eintrag nach `updatedAt` zusammengeführt.

- `days`: Wochenplan, pflegt Claude montags aus den Wochen-WODs (ein Eintrag pro Tag, `id` = `day-` + Datum). Startseite zeigt „Heute“, `#/woche` die ganze Woche mit dem festen Kursplan aus `KURSPLAN` in js/data.js. Coach: `am` gilt für Kurse vor 12 Uhr. Ohne `note` erkennt die App schulterkritische Übungen im WOD-Text selbst.

PRs werden nie gespeichert, die App berechnet sie aus `sets` (Kraft), `result.reps` (Max-Wdh.) und Benchmark-Ergebnissen.

## Intervalle (ab v0.0.7)

`format: "interval"` für Faster-/Hybrid-Intervalle: `rounds`, `workSec`, `restSec`, `movements` wie beim WOD, Ergebnis `result.score` (Zahl) mit `result.unit` (`Cal`, `Wdh.`, `m`, `Runden`) und optional `result.text`. Wiederholungen desselben Intervall-WODs werden über den Score verglichen.

## Eigenes Krafttraining

Immer als eigener Eintrag `type: "kraft"`, Teile mit `format: "strength"` und `sets`. Vorlagen A/B stehen in `KRAFT_TEMPLATES` (js/data.js).
- `reha` ab Phase 2 (ab 07.12.2026, Woche 5): `wall`, `yraise`, `plus` (Warm-up), `erdb` (Außenrotation KH seitlich liegend), `lat` (Seitheben bis 90°), `landmine` (Landmine Press einarmig), `neg` (Strict Pull-up 3 s negativ), `carry` (Bottoms-up/Overhead Carry), `hollow` (Hollow + Arch Hold), `iso` (Flare). Die App wählt die Liste nach dem Datum.
- `waistCm`: Bauchumfang auf Nabelhöhe, montags (im Check-in des Tages).
- `sleep` im Check-in wird nicht mehr abgefragt (Schlaf läuft im eigenen Thread); alte Werte bleiben stehen.
- `trips`: Reisezeiträume. Wochen mit mindestens 4 Reisetagen sind Reisewochen mit kleineren Zielen: 3 aktive Tage (`crossfit`, `kraft`, `cardio`, `laufen`, `padel`, je Kalendertag einmal) und 2× Schulter-Programm. Pflegbar in den Einstellungen oder von Claude.
