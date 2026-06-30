# Carlos Training Tracker App — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an installable, offline-first PWA where Carlos browses his 12-week hypertrophy program and logs weights/reps/RPE per set from his phone, with immutable history and a demo video per exercise.

**Architecture:** React + Vite single-page PWA. Program data ships as a static JSON (the single source of truth, read-only). User-generated session logs and app state live in IndexedDB (via Dexie). Pure business-logic modules (block derivation, next-day suggestion, prefill, import-merge) are framework-free and fully unit-tested; React screens consume them and the Dexie store.

**Tech Stack:** React 18, Vite 5, vite-plugin-pwa, Dexie + dexie-react-hooks, Recharts (history chart), Vitest + @testing-library/react (tests), React Router.

## Global Constraints

- **Units are literal — NEVER convert between `kg`/`lb`/`bw`.** Each logged set copies the exercise's `unit` verbatim; the unit field is read-only in the UI. (Verbatim from spec: "Do not convert between them. Show and store whatever the exercise's unit says.")
- **History is immutable — append only.** Past sessions are never edited or deleted. Only the in-progress session is editable before its first save.
- **`carlos_program.json` is the single source of truth** for targets, status, notes, and videos. The only field we add to it is `videoUrl` per exercise.
- **`weight: null` means "to be calibrated in session"** → render an empty (amber-highlighted) input.
- **Loading is RPE-based.** Working weights are NOT 1RMs — never compute percentages from them anywhere.
- **Status flags drive highlight:** `set` = neutral, `calibrate` = amber, `reduce` = red.
- **UI copy in Spanish; exercise names in English** (standard lifting terms).
- **Block derivation by week:** wk 1-4 Volume (RPE 7-8, reps 8-12); wk 5-8 Intensity (RPE 8-9, reps 6-10); wk 9-11 Heavy (RPE 9, reps 4-6); wk 12 Deload (RPE 5-6, reps 8-10).
- **Project root:** `C:\Users\cmene\Documents\carlos-training-app`. All paths below are relative to this root.

---

## File Structure

- `src/data/program.json` — the program (copied from source `carlos_program.json` + `videoUrl` per exercise). Read-only at runtime.
- `src/lib/program.js` — load & validate the program; helpers to find days/exercises/working weights by id.
- `src/lib/blocks.js` — derive block + rep range + RPE target from a week number (1-12).
- `src/lib/schedule.js` — suggest the next training day from `lastCompletedDay`.
- `src/lib/sessionDraft.js` — build a fresh editable session draft for a day (prefill weights/units from program + block target).
- `src/lib/history.js` — merge imported sessions into existing (append, dedupe); per-exercise history series for the chart.
- `src/db/db.js` — Dexie database definition (`sessions`, `appState`) + thin accessors.
- `src/components/StatusBadge.jsx` — colored badge for `set`/`calibrate`/`reduce`.
- `src/components/VideoLink.jsx` — embedded YouTube player / "próximamente" fallback.
- `src/screens/Home.jsx` — week+block header, "start today" card, day list, export/import.
- `src/screens/DayView.jsx` — exercise list for a day with targets & video.
- `src/screens/LogView.jsx` — per-set logging screen, save.
- `src/screens/ExerciseHistory.jsx` — line chart + session list for one exercise.
- `src/App.jsx` — router + layout.
- `src/main.jsx` — React entry + PWA registration.
- `src/styles.css` — mobile-first styles, big tap targets.
- `vite.config.js` — Vite + React + PWA config.
- `tests/**` — colocated under `src/` as `*.test.js`/`*.test.jsx` (Vitest convention).

---

### Task 1: Project scaffold, tooling, and program data

**Files:**
- Create: `package.json`, `vite.config.js`, `index.html`, `src/main.jsx`, `src/App.jsx`, `src/styles.css`, `.gitignore`, `vitest.setup.js`
- Create: `src/data/program.json`
- Test: `src/lib/smoke.test.js`

**Interfaces:**
- Produces: a runnable Vite dev server, a passing Vitest setup, and `src/data/program.json` importable as a JS object.

- [ ] **Step 1: Initialize the project and install dependencies**

Run from project root:
```bash
npm init -y
npm install react react-dom react-router-dom dexie dexie-react-hooks recharts
npm install -D vite @vitejs/plugin-react vite-plugin-pwa vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

- [ ] **Step 2: Create `.gitignore`**

```gitignore
node_modules
dist
dev-dist
.DS_Store
*.local
```

- [ ] **Step 3: Add scripts to `package.json`**

Set `"type": "module"` and the scripts block:
```json
{
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 4: Create `vite.config.js`**

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico'],
      manifest: {
        name: 'Carlos Training Tracker',
        short_name: 'Training',
        description: 'Programa de hipertrofia 12 semanas — registro de entrenamiento',
        theme_color: '#0f172a',
        background_color: '#0f172a',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
        ]
      },
      devOptions: { enabled: true }
    })
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.js']
  }
})
```

- [ ] **Step 5: Create `vitest.setup.js`**

```js
import '@testing-library/jest-dom'
```

- [ ] **Step 6: Create `index.html`**

```html
<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>Carlos Training Tracker</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

- [ ] **Step 7: Create the program data file**

Copy the source program into `src/data/program.json`. Source file: `C:\Users\cmene\Downloads\carlos_program.json`.
```bash
mkdir -p src/data
cp /c/Users/cmene/Downloads/carlos_program.json src/data/program.json
```
Then edit `src/data/program.json`: add a `"videoUrl": ""` field to **every** exercise object inside every `split[].exercises[]`. Leave the string empty for now — Task 9 fills them. Do not change any other field.

- [ ] **Step 8: Create minimal `src/styles.css`, `src/App.jsx`, `src/main.jsx`**

`src/styles.css`:
```css
:root { --bg:#0f172a; --card:#1e293b; --text:#e2e8f0; --amber:#f59e0b; --red:#ef4444; --accent:#38bdf8; }
* { box-sizing: border-box; }
body { margin:0; background:var(--bg); color:var(--text); font-family: system-ui, sans-serif; }
button { min-height:48px; font-size:1rem; border-radius:12px; border:none; }
input { min-height:48px; font-size:1.1rem; }
.container { max-width:520px; margin:0 auto; padding:16px; }
```

`src/App.jsx`:
```jsx
export default function App() {
  return <div className="container"><h1>Carlos Training Tracker</h1></div>
}
```

`src/main.jsx`:
```jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './styles.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><App /></React.StrictMode>
)
```

- [ ] **Step 9: Write a smoke test**

`src/lib/smoke.test.js`:
```js
import { describe, it, expect } from 'vitest'
import program from '../data/program.json'

describe('program data', () => {
  it('has 5 training days each with exercises carrying ids and units', () => {
    expect(program.split).toHaveLength(5)
    for (const day of program.split) {
      expect(day.exercises.length).toBeGreaterThan(0)
      for (const ex of day.exercises) {
        expect(ex.id).toBeTruthy()
        expect(['kg', 'lb', 'bw']).toContain(ex.unit)
        expect(ex).toHaveProperty('videoUrl')
      }
    }
  })
})
```

- [ ] **Step 10: Run the test (verify it passes) and the dev server (verify it boots)**

Run: `npm test`
Expected: PASS (1 test).
Run: `npm run dev` then stop it — expected: Vite starts with no errors.

- [ ] **Step 11: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vite+React PWA, tooling, and program data"
```

---

### Task 2: Program loader & lookups (`src/lib/program.js`)

**Files:**
- Create: `src/lib/program.js`
- Test: `src/lib/program.test.js`

**Interfaces:**
- Consumes: `src/data/program.json`.
- Produces:
  - `getProgram(): object` — the raw program object.
  - `getDays(): Array<{day:number,name:string,exercises:Array}>`
  - `getDay(dayNumber): day | undefined`
  - `getExercise(exerciseId): exercise | undefined`
  - `validateProgram(program): string[]` — returns array of error strings (empty = valid).

- [ ] **Step 1: Write the failing test**

`src/lib/program.test.js`:
```js
import { describe, it, expect } from 'vitest'
import { getDays, getDay, getExercise, validateProgram, getProgram } from './program.js'

describe('program lookups', () => {
  it('returns 5 days', () => {
    expect(getDays()).toHaveLength(5)
  })
  it('finds a day by number', () => {
    expect(getDay(3).name).toBe('Legs')
  })
  it('finds an exercise by id', () => {
    expect(getExercise('d1-bench').name).toBe('Barbell Bench Press')
  })
  it('returns undefined for unknown ids', () => {
    expect(getExercise('nope')).toBeUndefined()
  })
  it('validateProgram returns no errors for the shipped program', () => {
    expect(validateProgram(getProgram())).toEqual([])
  })
  it('validateProgram flags a missing exercise id', () => {
    const bad = { split: [{ day: 1, name: 'X', exercises: [{ name: 'no id', unit: 'kg' }] }] }
    expect(validateProgram(bad).length).toBeGreaterThan(0)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- program`
Expected: FAIL ("getDays is not a function" / module not found).

- [ ] **Step 3: Write minimal implementation**

`src/lib/program.js`:
```js
import program from '../data/program.json'

export function getProgram() {
  return program
}

export function getDays() {
  return program.split
}

export function getDay(dayNumber) {
  return program.split.find((d) => d.day === dayNumber)
}

export function getExercise(exerciseId) {
  for (const day of program.split) {
    const ex = day.exercises.find((e) => e.id === exerciseId)
    if (ex) return ex
  }
  return undefined
}

export function validateProgram(p) {
  const errors = []
  if (!p || !Array.isArray(p.split)) {
    errors.push('Falta split[]')
    return errors
  }
  for (const day of p.split) {
    if (!Array.isArray(day.exercises)) {
      errors.push(`Día ${day.day} sin exercises[]`)
      continue
    }
    for (const ex of day.exercises) {
      if (!ex.id) errors.push(`Ejercicio sin id en día ${day.day}: ${ex.name ?? '?'}`)
      if (!['kg', 'lb', 'bw'].includes(ex.unit)) errors.push(`Unidad inválida en ${ex.id ?? ex.name}`)
    }
  }
  return errors
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- program`
Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/program.js src/lib/program.test.js
git commit -m "feat: program loader and lookups with validation"
```

---

### Task 3: Block derivation from week (`src/lib/blocks.js`)

**Files:**
- Create: `src/lib/blocks.js`
- Test: `src/lib/blocks.test.js`

**Interfaces:**
- Produces: `getBlockForWeek(week:number): { name:string, rpe:string, repRange:string }`. Throws `RangeError` for weeks outside 1-12.

- [ ] **Step 1: Write the failing test**

`src/lib/blocks.test.js`:
```js
import { describe, it, expect } from 'vitest'
import { getBlockForWeek } from './blocks.js'

describe('getBlockForWeek', () => {
  it('weeks 1-4 are Volume', () => {
    expect(getBlockForWeek(1)).toEqual({ name: 'Volume', rpe: '7-8', repRange: '8-12' })
    expect(getBlockForWeek(4).name).toBe('Volume')
  })
  it('weeks 5-8 are Intensity', () => {
    expect(getBlockForWeek(5).name).toBe('Intensity')
    expect(getBlockForWeek(8)).toEqual({ name: 'Intensity', rpe: '8-9', repRange: '6-10' })
  })
  it('weeks 9-11 are Heavy', () => {
    expect(getBlockForWeek(9).name).toBe('Heavy')
    expect(getBlockForWeek(11)).toEqual({ name: 'Heavy', rpe: '9', repRange: '4-6' })
  })
  it('week 12 is Deload', () => {
    expect(getBlockForWeek(12)).toEqual({ name: 'Deload', rpe: '5-6', repRange: '8-10' })
  })
  it('throws outside 1-12', () => {
    expect(() => getBlockForWeek(0)).toThrow(RangeError)
    expect(() => getBlockForWeek(13)).toThrow(RangeError)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- blocks`
Expected: FAIL (module not found).

- [ ] **Step 3: Write minimal implementation**

`src/lib/blocks.js`:
```js
const BLOCKS = [
  { name: 'Volume', rpe: '7-8', repRange: '8-12', min: 1, max: 4 },
  { name: 'Intensity', rpe: '8-9', repRange: '6-10', min: 5, max: 8 },
  { name: 'Heavy', rpe: '9', repRange: '4-6', min: 9, max: 11 },
  { name: 'Deload', rpe: '5-6', repRange: '8-10', min: 12, max: 12 },
]

export function getBlockForWeek(week) {
  const b = BLOCKS.find((x) => week >= x.min && week <= x.max)
  if (!b) throw new RangeError(`Semana fuera de rango (1-12): ${week}`)
  return { name: b.name, rpe: b.rpe, repRange: b.repRange }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- blocks`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/blocks.js src/lib/blocks.test.js
git commit -m "feat: derive training block from week number"
```

---

### Task 4: Next-day suggestion (`src/lib/schedule.js`)

**Files:**
- Create: `src/lib/schedule.js`
- Test: `src/lib/schedule.test.js`

**Interfaces:**
- Produces: `suggestNextDay(lastCompletedDay:number|null): number` — returns 1 when null/0; otherwise wraps 1→2→3→4→5→1.

- [ ] **Step 1: Write the failing test**

`src/lib/schedule.test.js`:
```js
import { describe, it, expect } from 'vitest'
import { suggestNextDay } from './schedule.js'

describe('suggestNextDay', () => {
  it('suggests day 1 when nothing done yet', () => {
    expect(suggestNextDay(null)).toBe(1)
    expect(suggestNextDay(0)).toBe(1)
  })
  it('advances to the next day', () => {
    expect(suggestNextDay(2)).toBe(3)
  })
  it('wraps from day 5 back to day 1', () => {
    expect(suggestNextDay(5)).toBe(1)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- schedule`
Expected: FAIL (module not found).

- [ ] **Step 3: Write minimal implementation**

`src/lib/schedule.js`:
```js
const TOTAL_DAYS = 5

export function suggestNextDay(lastCompletedDay) {
  if (!lastCompletedDay) return 1
  return (lastCompletedDay % TOTAL_DAYS) + 1
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- schedule`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/schedule.js src/lib/schedule.test.js
git commit -m "feat: suggest next training day by sequence"
```

---

### Task 5: Session draft builder (`src/lib/sessionDraft.js`)

**Files:**
- Create: `src/lib/sessionDraft.js`
- Test: `src/lib/sessionDraft.test.js`

**Interfaces:**
- Consumes: `getDay` from `program.js`, `getBlockForWeek` from `blocks.js`.
- Produces:
  - `buildDraft({ dayNumber, week }): Draft`
    - `Draft = { day, dayName, week, block, entries: Entry[], sessionNotes: '' }`
    - `Entry = { exerciseId, unit, target:{repRange,rpe}, sets: SetInput[], notes:'' }`
    - `SetInput = { reps: null, weight: number|null, unit: string, rpe: null }`
  - The `weight` is prefilled from the exercise's `weight` (kept `null` if `null`). `unit` is copied verbatim from the exercise. `target.repRange`/`target.rpe` come from the block.

- [ ] **Step 1: Write the failing test**

`src/lib/sessionDraft.test.js`:
```js
import { describe, it, expect } from 'vitest'
import { buildDraft } from './sessionDraft.js'

describe('buildDraft', () => {
  it('builds entries for every exercise in the day, prefilling weight and copying unit', () => {
    const draft = buildDraft({ dayNumber: 1, week: 1 })
    expect(draft.dayName).toBe('Chest + Triceps')
    expect(draft.block.name).toBe('Volume')
    const bench = draft.entries.find((e) => e.exerciseId === 'd1-bench')
    expect(bench.sets).toHaveLength(4)        // d1-bench has sets:4
    expect(bench.sets[0].weight).toBe(70)     // prefilled
    expect(bench.sets[0].unit).toBe('kg')     // copied verbatim
    expect(bench.sets[0].reps).toBeNull()
    expect(bench.sets[0].rpe).toBeNull()
  })
  it('keeps weight null for to-be-calibrated exercises and never converts units', () => {
    const draft = buildDraft({ dayNumber: 1, week: 1 })
    const cableFly = draft.entries.find((e) => e.exerciseId === 'd1-cablefly')
    expect(cableFly.sets[0].weight).toBeNull() // weight: null in program
    expect(cableFly.sets[0].unit).toBe('lb')   // lb stays lb — no conversion
  })
  it('reflects the block target for the chosen week', () => {
    const draft = buildDraft({ dayNumber: 3, week: 10 })
    expect(draft.block.name).toBe('Heavy')
    expect(draft.entries[0].target.rpe).toBe('9')
    expect(draft.entries[0].target.repRange).toBe('4-6')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- sessionDraft`
Expected: FAIL (module not found).

- [ ] **Step 3: Write minimal implementation**

`src/lib/sessionDraft.js`:
```js
import { getDay } from './program.js'
import { getBlockForWeek } from './blocks.js'

export function buildDraft({ dayNumber, week }) {
  const day = getDay(dayNumber)
  if (!day) throw new Error(`Día desconocido: ${dayNumber}`)
  const block = getBlockForWeek(week)

  const entries = day.exercises.map((ex) => {
    const set = () => ({ reps: null, weight: ex.weight ?? null, unit: ex.unit, rpe: null })
    return {
      exerciseId: ex.id,
      unit: ex.unit,
      target: { repRange: block.repRange, rpe: block.rpe },
      sets: Array.from({ length: ex.sets }, set),
      notes: '',
    }
  })

  return {
    day: day.day,
    dayName: day.name,
    week,
    block,
    entries,
    sessionNotes: '',
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- sessionDraft`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/sessionDraft.js src/lib/sessionDraft.test.js
git commit -m "feat: build prefilled, unit-safe session draft for a day"
```

---

### Task 6: History merge & series (`src/lib/history.js`)

**Files:**
- Create: `src/lib/history.js`
- Test: `src/lib/history.test.js`

**Interfaces:**
- Produces:
  - `mergeSessions(existing: Session[], incoming: Session[]): Session[]` — appends incoming, dedupes on identity `date|day` (a session is the same if same date AND same day). Existing entries win on conflict; result sorted by date ascending. Drops the volatile `id` field when comparing.
  - `exerciseSeries(sessions: Session[], exerciseId): Array<{ date, topWeight:number|null, topReps:number|null, unit }>` — one point per session that contains the exercise, using the heaviest set (max weight; ties broken by reps), sorted by date ascending.

- [ ] **Step 1: Write the failing test**

`src/lib/history.test.js`:
```js
import { describe, it, expect } from 'vitest'
import { mergeSessions, exerciseSeries } from './history.js'

const s = (date, day, entries = []) => ({ date, day, dayName: 'X', week: 1, block: 'Volume', entries, sessionNotes: '' })

describe('mergeSessions', () => {
  it('appends new sessions and sorts by date', () => {
    const out = mergeSessions([s('2026-04-10', 1)], [s('2026-04-08', 3)])
    expect(out.map((x) => x.date)).toEqual(['2026-04-08', '2026-04-10'])
  })
  it('dedupes on date+day, keeping existing', () => {
    const existing = [s('2026-04-08', 3, [{ exerciseId: 'd3-squat', sets: [{ reps: 8, weight: 80, unit: 'kg', rpe: 8 }], notes: 'orig' }])]
    const incoming = [s('2026-04-08', 3, [{ exerciseId: 'd3-squat', sets: [], notes: 'dup' }])]
    const out = mergeSessions(existing, incoming)
    expect(out).toHaveLength(1)
    expect(out[0].entries[0].notes).toBe('orig')
  })
})

describe('exerciseSeries', () => {
  it('returns the heaviest set per session, unit preserved, sorted by date', () => {
    const sessions = [
      s('2026-04-08', 3, [{ exerciseId: 'd3-squat', sets: [{ reps: 8, weight: 80, unit: 'kg', rpe: 8 }, { reps: 6, weight: 85, unit: 'kg', rpe: 9 }], notes: '' }]),
      s('2026-04-15', 3, [{ exerciseId: 'd3-squat', sets: [{ reps: 8, weight: 82, unit: 'kg', rpe: 8 }], notes: '' }]),
    ]
    const series = exerciseSeries(sessions, 'd3-squat')
    expect(series).toEqual([
      { date: '2026-04-08', topWeight: 85, topReps: 6, unit: 'kg' },
      { date: '2026-04-15', topWeight: 82, topReps: 8, unit: 'kg' },
    ])
  })
  it('ignores sessions without the exercise', () => {
    const sessions = [s('2026-04-08', 1, [{ exerciseId: 'd1-bench', sets: [{ reps: 8, weight: 70, unit: 'kg', rpe: 7 }], notes: '' }])]
    expect(exerciseSeries(sessions, 'd3-squat')).toEqual([])
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- history`
Expected: FAIL (module not found).

- [ ] **Step 3: Write minimal implementation**

`src/lib/history.js`:
```js
const key = (sess) => `${sess.date}|${sess.day}`

export function mergeSessions(existing, incoming) {
  const byKey = new Map()
  for (const sess of incoming) byKey.set(key(sess), sess)
  for (const sess of existing) byKey.set(key(sess), sess) // existing wins
  return [...byKey.values()].sort((a, b) => a.date.localeCompare(b.date))
}

export function exerciseSeries(sessions, exerciseId) {
  const points = []
  for (const sess of [...sessions].sort((a, b) => a.date.localeCompare(b.date))) {
    const entry = sess.entries.find((e) => e.exerciseId === exerciseId)
    if (!entry || entry.sets.length === 0) continue
    let top = null
    for (const set of entry.sets) {
      const w = set.weight ?? 0
      const r = set.reps ?? 0
      if (!top || w > (top.weight ?? 0) || (w === (top.weight ?? 0) && r < (top.reps ?? 0))) {
        // pick heaviest; on equal weight keep the one with more reps (so use >= reps)
      }
      if (!top || w > (top.weight ?? 0) || (w === (top.weight ?? 0) && r > (top.reps ?? 0))) {
        top = set
      }
    }
    points.push({ date: sess.date, topWeight: top.weight ?? null, topReps: top.reps ?? null, unit: top.unit })
  }
  return points
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- history`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/history.js src/lib/history.test.js
git commit -m "feat: merge-import sessions and build per-exercise history series"
```

---

### Task 7: Dexie store (`src/db/db.js`)

**Files:**
- Create: `src/db/db.js`
- Test: `src/db/db.test.js`

**Interfaces:**
- Consumes: `mergeSessions` from `history.js`.
- Produces:
  - `db` — Dexie instance with tables `sessions: '++id, date, day'` and `appState: 'key'`.
  - `addSession(session): Promise<number>` — appends (never overwrites); returns new id.
  - `getAllSessions(): Promise<Session[]>` — sorted by date ascending.
  - `getAppState(): Promise<{ key:'state', currentWeek:number, lastCompletedDay:number|null }>` — returns defaults `{ currentWeek:1, lastCompletedDay:null }` if absent.
  - `setAppState(patch): Promise<void>` — merges patch into the single `state` row.
  - `importSessions(incoming): Promise<number>` — merges via `mergeSessions`, rewrites table, returns total count.

- [ ] **Step 1: Install the IndexedDB test shim**

Run: `npm install -D fake-indexeddb`

- [ ] **Step 2: Write the failing test**

`src/db/db.test.js`:
```js
import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { db, addSession, getAllSessions, getAppState, setAppState, importSessions } from './db.js'

const s = (date, day) => ({ date, day, dayName: 'X', week: 1, block: 'Volume', entries: [], sessionNotes: '' })

beforeEach(async () => {
  await db.sessions.clear()
  await db.appState.clear()
})

describe('sessions store', () => {
  it('appends sessions and reads them back sorted by date', async () => {
    await addSession(s('2026-04-10', 1))
    await addSession(s('2026-04-08', 3))
    const all = await getAllSessions()
    expect(all.map((x) => x.date)).toEqual(['2026-04-08', '2026-04-10'])
  })
})

describe('appState', () => {
  it('returns defaults when empty', async () => {
    expect(await getAppState()).toMatchObject({ currentWeek: 1, lastCompletedDay: null })
  })
  it('merges patches', async () => {
    await setAppState({ currentWeek: 8 })
    await setAppState({ lastCompletedDay: 2 })
    expect(await getAppState()).toMatchObject({ currentWeek: 8, lastCompletedDay: 2 })
  })
})

describe('importSessions', () => {
  it('merges without losing existing history', async () => {
    await addSession(s('2026-04-08', 3))
    const total = await importSessions([s('2026-04-10', 1), s('2026-04-08', 3)])
    expect(total).toBe(2)
    const all = await getAllSessions()
    expect(all.map((x) => x.date)).toEqual(['2026-04-08', '2026-04-10'])
  })
})
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npm test -- db`
Expected: FAIL (module not found).

- [ ] **Step 4: Write minimal implementation**

`src/db/db.js`:
```js
import Dexie from 'dexie'
import { mergeSessions } from '../lib/history.js'

export const db = new Dexie('CarlosTraining')
db.version(1).stores({
  sessions: '++id, date, day',
  appState: 'key',
})

export async function addSession(session) {
  return db.sessions.add(session)
}

export async function getAllSessions() {
  const all = await db.sessions.toArray()
  return all.sort((a, b) => a.date.localeCompare(b.date))
}

const DEFAULT_STATE = { key: 'state', currentWeek: 1, lastCompletedDay: null }

export async function getAppState() {
  const row = await db.appState.get('state')
  return { ...DEFAULT_STATE, ...(row ?? {}) }
}

export async function setAppState(patch) {
  const current = await getAppState()
  await db.appState.put({ ...current, ...patch, key: 'state' })
}

export async function importSessions(incoming) {
  const existing = await db.sessions.toArray()
  const merged = mergeSessions(
    existing.map(({ id, ...rest }) => rest),
    incoming.map(({ id, ...rest }) => rest)
  )
  await db.transaction('rw', db.sessions, async () => {
    await db.sessions.clear()
    await db.sessions.bulkAdd(merged)
  })
  return db.sessions.count()
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- db`
Expected: PASS (4 tests).

- [ ] **Step 6: Commit**

```bash
git add src/db/db.js src/db/db.test.js package.json package-lock.json
git commit -m "feat: Dexie store for immutable sessions and app state"
```

---

### Task 8: Shared UI components — StatusBadge & VideoLink

**Files:**
- Create: `src/components/StatusBadge.jsx`
- Create: `src/components/VideoLink.jsx`
- Test: `src/components/StatusBadge.test.jsx`

**Interfaces:**
- Produces:
  - `<StatusBadge status="set|calibrate|reduce" />` — renders Spanish label + color class (`badge-set`/`badge-calibrate`/`badge-reduce`).
  - `<VideoLink url="" name="..." />` — if `url` is empty renders "Video próximamente"; otherwise renders an embedded YouTube iframe (and a fallback "Abrir en YouTube" link).

- [ ] **Step 1: Write the failing test**

`src/components/StatusBadge.test.jsx`:
```jsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import StatusBadge from './StatusBadge.jsx'

describe('StatusBadge', () => {
  it('renders amber calibrate label', () => {
    const { container } = render(<StatusBadge status="calibrate" />)
    expect(screen.getByText('Calibrar')).toBeInTheDocument()
    expect(container.querySelector('.badge-calibrate')).toBeTruthy()
  })
  it('renders red reduce label', () => {
    render(<StatusBadge status="reduce" />)
    expect(screen.getByText('Bajar peso')).toBeInTheDocument()
  })
  it('renders neutral set label', () => {
    render(<StatusBadge status="set" />)
    expect(screen.getByText('Confirmado')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- StatusBadge`
Expected: FAIL (module not found).

- [ ] **Step 3: Write minimal implementation**

`src/components/StatusBadge.jsx`:
```jsx
const LABELS = { set: 'Confirmado', calibrate: 'Calibrar', reduce: 'Bajar peso' }

export default function StatusBadge({ status }) {
  if (!status || !LABELS[status]) return null
  return <span className={`badge badge-${status}`}>{LABELS[status]}</span>
}
```

`src/components/VideoLink.jsx`:
```jsx
function toEmbed(url) {
  const m = url.match(/(?:youtu\.be\/|v=)([\w-]{11})/)
  return m ? `https://www.youtube.com/embed/${m[1]}` : null
}

export default function VideoLink({ url, name }) {
  if (!url) return <p className="video-soon">🎥 Video próximamente</p>
  const embed = toEmbed(url)
  return (
    <div className="video">
      {embed && (
        <iframe
          title={`Demo ${name}`}
          src={embed}
          width="100%"
          height="200"
          allowFullScreen
          loading="lazy"
        />
      )}
      <a href={url} target="_blank" rel="noreferrer">Abrir en YouTube</a>
    </div>
  )
}
```

Append to `src/styles.css`:
```css
.badge { padding:2px 10px; border-radius:999px; font-size:.8rem; font-weight:600; }
.badge-set { background:#334155; color:#cbd5e1; }
.badge-calibrate { background:var(--amber); color:#1f2937; }
.badge-reduce { background:var(--red); color:#fff; }
.video-soon { color:#94a3b8; font-style:italic; }
.video iframe { border:0; border-radius:12px; margin:8px 0; }
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- StatusBadge`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/components/ src/styles.css
git commit -m "feat: StatusBadge and VideoLink components"
```

---

### Task 9: Curate demo videos into `program.json`

**Files:**
- Modify: `src/data/program.json` (fill `videoUrl` for each exercise)

**Interfaces:**
- Consumes: nothing new. Produces: a populated `videoUrl` per exercise consumed by `VideoLink`.

- [ ] **Step 1: Find one demonstration video per exercise**

For each of the following exercise ids, use WebSearch/WebFetch to find ONE short technique-demo video from a reputable channel (Jeff Nippard, Renaissance Periodization, ScottHermanFitness, Athlean-X, or the movement's federation). Verify the watch URL resolves before using it. Exercise ids to fill:
`d1-bench, d1-incdb, d1-pecdec, d1-cablefly, d1-pushdown, d1-ohext, d2-pullup, d2-csrow, d2-cablerow, d2-pulldown, d2-facepull, d2-curl, d3-squat, d3-legpress, d3-rdl, d3-legcurl, d3-legext, d3-calf, d4-incbb, d4-ohp, d4-machine, d4-lateral, d4-cablefly, d4-reardelt, d5-cgbp, d5-preacher, d5-pushdown, d5-hammer, d5-hlr, d5-crunch`

Note: `d1-cablefly` and `d4-cablefly` are both Cable Fly; `d1-pushdown` and `d5-pushdown` are both Tricep Pushdown; `d4-lateral` is Lateral Raise — reuse the same URL for duplicates.

- [ ] **Step 2: Write each URL into the matching exercise's `videoUrl` field**

Edit `src/data/program.json`, setting `"videoUrl": "https://www.youtube.com/watch?v=..."` for each exercise. If a good video can't be confirmed for one, leave its `videoUrl` as `""` (the UI shows "próximamente").

- [ ] **Step 3: Verify the data still parses**

Run: `npm test -- smoke`
Expected: PASS (the smoke test confirms every exercise still has a `videoUrl` property).

- [ ] **Step 4: Commit**

```bash
git add src/data/program.json
git commit -m "content: add demo video URLs per exercise"
```

---

### Task 10: App shell & routing (`src/App.jsx`, `src/main.jsx`)

**Files:**
- Modify: `src/App.jsx`, `src/main.jsx`
- Create: `src/components/AppState.jsx` (context for currentWeek + reload)

**Interfaces:**
- Consumes: screens from Tasks 11-14 (imported lazily is unnecessary; import directly).
- Produces: routes `/` → Home, `/day/:dayNumber` → DayView, `/day/:dayNumber/log` → LogView, `/history/:exerciseId` → ExerciseHistory.

- [ ] **Step 1: Wire the router in `src/App.jsx`**

```jsx
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './screens/Home.jsx'
import DayView from './screens/DayView.jsx'
import LogView from './screens/LogView.jsx'
import ExerciseHistory from './screens/ExerciseHistory.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <div className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/day/:dayNumber" element={<DayView />} />
          <Route path="/day/:dayNumber/log" element={<LogView />} />
          <Route path="/history/:exerciseId" element={<ExerciseHistory />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
```

- [ ] **Step 2: Create placeholder screen files so the app compiles**

Create `src/screens/Home.jsx`, `DayView.jsx`, `LogView.jsx`, `ExerciseHistory.jsx`, each exporting a default component returning `<div>nombre</div>`. (They are fully implemented in Tasks 11-14; this step only prevents import errors if tasks run out of order.)

- [ ] **Step 3: Verify the app boots**

Run: `npm run dev`, open the served URL, confirm Home placeholder renders with no console errors. Stop the server.

- [ ] **Step 4: Commit**

```bash
git add src/App.jsx src/main.jsx src/screens/
git commit -m "feat: app router and screen placeholders"
```

---

### Task 11: Home screen (`src/screens/Home.jsx`)

**Files:**
- Modify: `src/screens/Home.jsx`
- Test: `src/screens/Home.test.jsx`

**Interfaces:**
- Consumes: `getAppState`, `setAppState`, `getAllSessions`, `importSessions` (db.js); `getBlockForWeek` (blocks.js); `suggestNextDay` (schedule.js); `getDays` (program.js).
- Produces: UI only.

**Behavior:** Shows week selector (1-12); shows derived block name/RPE/repRange; "Empezar hoy → Día N: Name" button → navigates to `/day/N`; lists all 5 days (each links to `/day/n`); Export button downloads `getAllSessions()` as JSON; Import button reads a file and calls `importSessions`. Cardio note rendered as static text.

- [ ] **Step 1: Write the failing test (week selector drives block label)**

`src/screens/Home.test.jsx`:
```jsx
import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Home from './Home.jsx'
import { db } from '../db/db.js'

beforeEach(async () => { await db.sessions.clear(); await db.appState.clear() })

it('shows the block for the selected week', async () => {
  render(<MemoryRouter><Home /></MemoryRouter>)
  expect(await screen.findByText(/Volume/)).toBeInTheDocument() // week 1 default
  await userEvent.selectOptions(screen.getByLabelText(/Semana/i), '10')
  expect(await screen.findByText(/Heavy/)).toBeInTheDocument()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- Home`
Expected: FAIL (placeholder has no select).

- [ ] **Step 3: Implement Home**

`src/screens/Home.jsx`:
```jsx
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getAppState, setAppState, getAllSessions, importSessions } from '../db/db.js'
import { getBlockForWeek } from '../lib/blocks.js'
import { suggestNextDay } from '../lib/schedule.js'
import { getDays } from '../lib/program.js'

export default function Home() {
  const nav = useNavigate()
  const [week, setWeek] = useState(1)
  const [lastDay, setLastDay] = useState(null)

  useEffect(() => {
    getAppState().then((s) => { setWeek(s.currentWeek); setLastDay(s.lastCompletedDay) })
  }, [])

  const block = getBlockForWeek(week)
  const nextDay = suggestNextDay(lastDay)
  const nextDayName = getDays().find((d) => d.day === nextDay)?.name ?? ''

  async function changeWeek(e) {
    const w = Number(e.target.value)
    setWeek(w)
    await setAppState({ currentWeek: w })
  }

  async function exportHistory() {
    const data = await getAllSessions()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `carlos-historial-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function importHistory(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      if (!Array.isArray(parsed)) throw new Error('formato')
      const total = await importSessions(parsed)
      alert(`Historial importado. Total de sesiones: ${total}`)
    } catch {
      alert('Archivo inválido — no se modificó tu historial.')
    }
    e.target.value = ''
  }

  return (
    <div>
      <h1>Mi entrenamiento</h1>
      <label>Semana&nbsp;
        <select aria-label="Semana" value={week} onChange={changeWeek}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((w) => (
            <option key={w} value={w}>{w}</option>
          ))}
        </select>
      </label>
      <p><strong>Bloque {block.name}</strong> · RPE {block.rpe} · {block.repRange} reps</p>

      <button onClick={() => nav(`/day/${nextDay}`)}>
        Empezar hoy → Día {nextDay}: {nextDayName}
      </button>

      <h2>Split</h2>
      <ul className="day-list">
        {getDays().map((d) => (
          <li key={d.day}><Link to={`/day/${d.day}`}>Día {d.day}: {d.name}</Link></li>
        ))}
      </ul>

      <p className="cardio">🚴 Zona 2, 20-25 min después de cada sesión</p>

      <div className="backup">
        <button onClick={exportHistory}>Exportar historial</button>
        <label className="import-btn">Importar historial
          <input type="file" accept="application/json" onChange={importHistory} hidden />
        </label>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- Home`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/screens/Home.jsx src/screens/Home.test.jsx
git commit -m "feat: Home screen with week selector, start-today, export/import"
```

---

### Task 12: Day view (`src/screens/DayView.jsx`)

**Files:**
- Modify: `src/screens/DayView.jsx`
- Test: `src/screens/DayView.test.jsx`

**Interfaces:**
- Consumes: `getDay` (program.js); `getAppState` (db.js); `getBlockForWeek` (blocks.js); `StatusBadge`, `VideoLink`.
- Produces: UI only; "Registrar este día" → navigates to `/day/:dayNumber/log`.

**Behavior:** For the `:dayNumber` param, render each exercise card: name, `sets × repsMin-repsMax @ RPE` (use the exercise's own rpe + the day's target reps from the current block), target weight + unit (or "a calibrar" if null), StatusBadge, VideoLink, notes. Each exercise name links to `/history/:exerciseId`.

- [ ] **Step 1: Write the failing test**

`src/screens/DayView.test.jsx`:
```jsx
import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import DayView from './DayView.jsx'

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/day/:dayNumber" element={<DayView />} /></Routes>
    </MemoryRouter>
  )
}

it('lists the exercises of day 1 with units shown literally', async () => {
  renderAt('/day/1')
  expect(await screen.findByText('Barbell Bench Press')).toBeInTheDocument()
  expect(screen.getByText(/70 kg/)).toBeInTheDocument()   // kg shown as kg
  expect(screen.getByText('Pec Dec')).toBeInTheDocument()
  expect(screen.getByText(/95 lb/)).toBeInTheDocument()   // lb shown as lb — never converted
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- DayView`
Expected: FAIL (placeholder).

- [ ] **Step 3: Implement DayView**

`src/screens/DayView.jsx`:
```jsx
import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { getDay } from '../lib/program.js'
import { getAppState } from '../db/db.js'
import { getBlockForWeek } from '../lib/blocks.js'
import StatusBadge from '../components/StatusBadge.jsx'
import VideoLink from '../components/VideoLink.jsx'

export default function DayView() {
  const { dayNumber } = useParams()
  const nav = useNavigate()
  const day = getDay(Number(dayNumber))
  const [week, setWeek] = useState(1)
  useEffect(() => { getAppState().then((s) => setWeek(s.currentWeek)) }, [])

  if (!day) return <p>Día no encontrado.</p>
  const block = getBlockForWeek(week)

  return (
    <div>
      <Link to="/">← Inicio</Link>
      <h1>Día {day.day}: {day.name}</h1>
      <p className="muted">Bloque {block.name} · objetivo {block.repRange} reps @ RPE {block.rpe}</p>

      {day.exercises.map((ex) => (
        <div className="card" key={ex.id}>
          <div className="card-head">
            <Link to={`/history/${ex.id}`}><strong>{ex.name}</strong></Link>
            <StatusBadge status={ex.status} />
          </div>
          <p className="targets">
            {ex.sets} × {ex.repsMin}-{ex.repsMax} @ RPE {ex.rpe} ·{' '}
            {ex.weight == null ? 'a calibrar' : `${ex.weight} ${ex.unit}`}
          </p>
          {ex.notes && <p className="notes">{ex.notes}</p>}
          <VideoLink url={ex.videoUrl} name={ex.name} />
        </div>
      ))}

      <button onClick={() => nav(`/day/${day.day}/log`)}>Registrar este día</button>
    </div>
  )
}
```

Append to `src/styles.css`:
```css
.card { background:var(--card); border-radius:14px; padding:14px; margin:12px 0; }
.card-head { display:flex; justify-content:space-between; align-items:center; gap:8px; }
.targets { color:#cbd5e1; } .notes { color:#94a3b8; font-size:.9rem; }
.muted { color:#94a3b8; } a { color:var(--accent); }
.day-list { list-style:none; padding:0; } .day-list li { margin:8px 0; }
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- DayView`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/screens/DayView.jsx src/screens/DayView.test.jsx src/styles.css
git commit -m "feat: Day view with targets, status, and video"
```

---

### Task 13: Log view (`src/screens/LogView.jsx`)

**Files:**
- Modify: `src/screens/LogView.jsx`
- Test: `src/screens/LogView.test.jsx`

**Interfaces:**
- Consumes: `buildDraft` (sessionDraft.js); `getExercise`, `getDay` (program.js); `addSession`, `setAppState`, `getAppState` (db.js).
- Produces: UI only.

**Behavior:** On mount, read `currentWeek` from app state, then `buildDraft({ dayNumber, week })`. Render per-set inputs `reps | weight | rpe` with the unit shown as fixed read-only text next to weight. Inputs editable; `+`/`−` add/remove a set on an exercise. A session-notes textarea. "Guardar" builds the final session object (date = `new Date().toISOString().slice(0,10)`, day, dayName, week, block.name, entries, sessionNotes), calls `addSession`, then `setAppState({ lastCompletedDay: day })`, then navigates Home. State is local React `useState`; no past session is mutated.

- [ ] **Step 1: Write the failing test**

`src/screens/LogView.test.jsx`:
```jsx
import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import LogView from './LogView.jsx'
import { db, getAllSessions, getAppState } from '../db/db.js'

beforeEach(async () => { await db.sessions.clear(); await db.appState.clear() })

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/day/:dayNumber/log" element={<LogView />} />
        <Route path="/" element={<div>Inicio</div>} />
      </Routes>
    </MemoryRouter>
  )
}

it('prefills the bench weight as 70 kg and saves an immutable session', async () => {
  renderAt('/day/1/log')
  const weightInputs = await screen.findAllByLabelText(/peso/i)
  expect(weightInputs[0]).toHaveValue(70)              // prefilled
  expect(screen.getAllByText('kg')[0]).toBeInTheDocument() // unit fixed, shown literally

  await userEvent.click(screen.getByRole('button', { name: /guardar/i }))

  const sessions = await getAllSessions()
  expect(sessions).toHaveLength(1)
  expect(sessions[0].day).toBe(1)
  expect(sessions[0].entries[0].sets[0].unit).toBe('kg') // unit stored verbatim
  expect((await getAppState()).lastCompletedDay).toBe(1)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- LogView`
Expected: FAIL (placeholder).

- [ ] **Step 3: Implement LogView**

`src/screens/LogView.jsx`:
```jsx
import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { buildDraft } from '../lib/sessionDraft.js'
import { getExercise } from '../lib/program.js'
import { getAppState, addSession, setAppState } from '../db/db.js'

export default function LogView() {
  const { dayNumber } = useParams()
  const nav = useNavigate()
  const [draft, setDraft] = useState(null)

  useEffect(() => {
    getAppState().then((s) => setDraft(buildDraft({ dayNumber: Number(dayNumber), week: s.currentWeek })))
  }, [dayNumber])

  if (!draft) return <p>Cargando…</p>

  function update(ei, si, field, value) {
    setDraft((d) => {
      const next = structuredClone(d)
      next.entries[ei].sets[si][field] = value === '' ? null : Number(value)
      return next
    })
  }
  function addSet(ei) {
    setDraft((d) => {
      const next = structuredClone(d)
      const last = next.entries[ei].sets.at(-1)
      next.entries[ei].sets.push({ reps: null, weight: last?.weight ?? null, unit: next.entries[ei].unit, rpe: null })
      return next
    })
  }
  function removeSet(ei) {
    setDraft((d) => {
      const next = structuredClone(d)
      if (next.entries[ei].sets.length > 1) next.entries[ei].sets.pop()
      return next
    })
  }
  function setNotes(ei, value) {
    setDraft((d) => { const n = structuredClone(d); n.entries[ei].notes = value; return n })
  }

  async function save() {
    const session = {
      date: new Date().toISOString().slice(0, 10),
      day: draft.day, dayName: draft.dayName, week: draft.week, block: draft.block.name,
      entries: draft.entries.map((e) => ({ exerciseId: e.exerciseId, sets: e.sets, notes: e.notes })),
      sessionNotes: draft.sessionNotes,
    }
    await addSession(session)
    await setAppState({ lastCompletedDay: draft.day })
    nav('/')
  }

  return (
    <div>
      <h1>Registrar — {draft.dayName}</h1>
      <p className="muted">Semana {draft.week} · {draft.block.name} · objetivo {draft.block.repRange} @ RPE {draft.block.rpe}</p>

      {draft.entries.map((entry, ei) => {
        const ex = getExercise(entry.exerciseId)
        return (
          <div className="card" key={entry.exerciseId}>
            <strong>{ex?.name}</strong>
            {entry.sets.map((set, si) => (
              <div className="set-row" key={si}>
                <span>Serie {si + 1}</span>
                <label>reps<input aria-label={`reps serie ${si + 1}`} type="number" inputMode="numeric"
                  value={set.reps ?? ''} onChange={(e) => update(ei, si, 'reps', e.target.value)} /></label>
                <label>peso<input aria-label={`peso serie ${si + 1}`} type="number" inputMode="decimal"
                  value={set.weight ?? ''} placeholder={set.weight == null ? 'calibrar' : ''}
                  className={set.weight == null ? 'calibrate-input' : ''}
                  onChange={(e) => update(ei, si, 'weight', e.target.value)} /></label>
                <span className="unit">{set.unit}</span>
                <label>RPE<input aria-label={`rpe serie ${si + 1}`} type="number" inputMode="decimal"
                  value={set.rpe ?? ''} onChange={(e) => update(ei, si, 'rpe', e.target.value)} /></label>
              </div>
            ))}
            <div className="set-controls">
              <button onClick={() => addSet(ei)}>+ serie</button>
              <button onClick={() => removeSet(ei)}>− serie</button>
            </div>
            <input className="ex-note" placeholder="Nota del ejercicio"
              value={entry.notes} onChange={(e) => setNotes(ei, e.target.value)} />
          </div>
        )
      })}

      <label>Nota de sesión (sueño / energía / cómo me sentí)
        <textarea value={draft.sessionNotes}
          onChange={(e) => setDraft((d) => ({ ...d, sessionNotes: e.target.value }))} />
      </label>
      <button onClick={save}>Guardar</button>
    </div>
  )
}
```

Append to `src/styles.css`:
```css
.set-row { display:flex; align-items:flex-end; gap:8px; margin:8px 0; flex-wrap:wrap; }
.set-row input { width:64px; } .set-row label { display:flex; flex-direction:column; font-size:.8rem; }
.unit { padding-bottom:12px; font-weight:600; }
.calibrate-input { border:2px solid var(--amber); }
.set-controls { display:flex; gap:8px; } .ex-note { width:100%; margin-top:8px; }
textarea { width:100%; min-height:72px; font-size:1rem; }
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- LogView`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/screens/LogView.jsx src/screens/LogView.test.jsx src/styles.css
git commit -m "feat: Log view with per-set inputs and immutable save"
```

---

### Task 14: Exercise history (`src/screens/ExerciseHistory.jsx`)

**Files:**
- Modify: `src/screens/ExerciseHistory.jsx`
- Test: `src/screens/ExerciseHistory.test.jsx`

**Interfaces:**
- Consumes: `getAllSessions` (db.js); `exerciseSeries` (history.js); `getExercise` (program.js); Recharts.
- Produces: UI only.

**Behavior:** Load all sessions, compute `exerciseSeries(sessions, exerciseId)`. Render a Recharts line chart of `topWeight` over `date` (with the unit in the axis/label) and a list of every session containing the exercise (date, each set's reps×weight unit @ RPE, notes). Empty state: "Aún no hay registros de este ejercicio."

- [ ] **Step 1: Write the failing test**

`src/screens/ExerciseHistory.test.jsx`:
```jsx
import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import ExerciseHistory from './ExerciseHistory.jsx'
import { db, addSession } from '../db/db.js'

beforeEach(async () => { await db.sessions.clear() })

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/history/:exerciseId" element={<ExerciseHistory />} /></Routes>
    </MemoryRouter>
  )
}

it('shows the empty state when no sessions exist', async () => {
  renderAt('/history/d3-squat')
  expect(await screen.findByText(/Aún no hay registros/)).toBeInTheDocument()
})

it('lists a logged session for the exercise', async () => {
  await addSession({
    date: '2026-04-08', day: 3, dayName: 'Legs', week: 1, block: 'Volume',
    entries: [{ exerciseId: 'd3-squat', sets: [{ reps: 8, weight: 80, unit: 'kg', rpe: 8 }], notes: '' }],
    sessionNotes: '',
  })
  renderAt('/history/d3-squat')
  expect(await screen.findByText('2026-04-08')).toBeInTheDocument()
  expect(screen.getByText(/80 kg/)).toBeInTheDocument()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- ExerciseHistory`
Expected: FAIL (placeholder).

- [ ] **Step 3: Implement ExerciseHistory**

`src/screens/ExerciseHistory.jsx`:
```jsx
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { getAllSessions } from '../db/db.js'
import { exerciseSeries } from '../lib/history.js'
import { getExercise } from '../lib/program.js'

export default function ExerciseHistory() {
  const { exerciseId } = useParams()
  const [sessions, setSessions] = useState(null)
  useEffect(() => { getAllSessions().then(setSessions) }, [])

  const ex = getExercise(exerciseId)
  if (!sessions) return <p>Cargando…</p>

  const series = exerciseSeries(sessions, exerciseId)
  const unit = series[0]?.unit ?? ex?.unit ?? ''
  const logged = sessions.filter((s) => s.entries.some((e) => e.exerciseId === exerciseId))

  return (
    <div>
      <Link to="/">← Inicio</Link>
      <h1>{ex?.name ?? exerciseId}</h1>

      {series.length === 0 ? (
        <p>Aún no hay registros de este ejercicio.</p>
      ) : (
        <>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <LineChart data={series}>
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} unit={` ${unit}`} width={56} />
                <Tooltip />
                <Line type="monotone" dataKey="topWeight" stroke="#38bdf8" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <ul className="history-list">
            {logged.map((s) => {
              const entry = s.entries.find((e) => e.exerciseId === exerciseId)
              return (
                <li key={`${s.date}-${s.day}`} className="card">
                  <strong>{s.date}</strong> · Semana {s.week} · {s.block}
                  <ul>
                    {entry.sets.map((set, i) => (
                      <li key={i}>{set.reps ?? '–'} × {set.weight ?? '–'} {set.unit} @ RPE {set.rpe ?? '–'}</li>
                    ))}
                  </ul>
                  {entry.notes && <p className="notes">{entry.notes}</p>}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- ExerciseHistory`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/screens/ExerciseHistory.jsx src/screens/ExerciseHistory.test.jsx
git commit -m "feat: per-exercise history chart and session list"
```

---

### Task 15: PWA icons & final verification

**Files:**
- Create: `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/favicon.ico`

**Interfaces:** none (assets + verification only).

- [ ] **Step 1: Add PWA icons**

Place two PNG app icons in `public/`: `pwa-192x192.png` (192×192) and `pwa-512x512.png` (512×512), plus a `favicon.ico`. A plain colored square with "CT" text is acceptable for v1. (Generate with any tool, or run `npx @vite-pwa/assets-generator` if a source logo exists.)

- [ ] **Step 2: Run the full test suite**

Run: `npm test`
Expected: ALL tests pass across program, blocks, schedule, sessionDraft, history, db, StatusBadge, Home, DayView, LogView, ExerciseHistory, smoke.

- [ ] **Step 3: Build and verify the PWA**

Run: `npm run build`
Expected: build succeeds; output shows a generated `sw.js` / `manifest.webmanifest` in `dist/`.
Run: `npm run preview` and load the URL in a browser. In DevTools → Application, confirm the manifest loads and a service worker is registered. Stop the server.

- [ ] **Step 4: Manual mobile smoke (on phone or device emulation)**

Confirm the four flows: browse a day → log a session → see it saved → view exercise history. Confirm units always render as stored (kg/lb/bw, never converted) and `calibrate` weights show an amber empty field.

- [ ] **Step 5: Commit**

```bash
git add public/
git commit -m "feat: PWA icons and final wiring"
```

---

## Self-Review Notes

- **Spec coverage:** Browse week → Tasks 11-12; Log session → Tasks 5,13; Track history (immutable) → Tasks 6,7,14; Mobile-first → styles in 1,8,12,13; Video per exercise → Tasks 8,9; Units literal → enforced & tested in 5,6,7,12,13; `weight:null` → 5,13; Status flags → 8,12; RPE-based (no %s) → no percentage math anywhere; Export/Import merge → 6,7,11; Day-by-sequence + manual week → 4,11; Block derivation → 3. Progression auto-suggest is intentionally deferred to v2 (out of scope per spec).
- **Placeholder scan:** No TBD/TODO in code steps; the only deferred-fill is `videoUrl` content in Task 9, which has concrete instructions and a non-blocking empty-string fallback.
- **Type consistency:** Session shape (`date, day, dayName, week, block, entries[{exerciseId,sets[{reps,weight,unit,rpe}],notes}], sessionNotes`) is identical across sessionDraft, db, history, LogView, ExerciseHistory. `getBlockForWeek` returns `{name,rpe,repRange}` used consistently. `suggestNextDay`, `buildDraft`, `mergeSessions`, `exerciseSeries` signatures match their consumers.
