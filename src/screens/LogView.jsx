import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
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
      <Link className="back" to={`/day/${draft.day}`}>← Día {draft.day}</Link>
      <p className="eyebrow">Registrar sesión</p>
      <h1>{draft.dayName}</h1>
      <p className="session-meta">Semana {draft.week} · {draft.block.name} · objetivo {draft.block.repRange} @ RPE {draft.block.rpe}</p>

      {draft.entries.map((entry, ei) => {
        const ex = getExercise(entry.exerciseId)
        return (
          <div className="card" key={entry.exerciseId}>
            <div className="card-head">
              <span className="ex-name">{ex?.name}</span>
            </div>
            {entry.sets.map((set, si) => (
              <div className="set-row" key={si}>
                <span className="set-label">S{si + 1}</span>
                <label>reps<input aria-label={`reps serie ${si + 1}`} type="number" inputMode="numeric"
                  value={set.reps ?? ''} onChange={(e) => update(ei, si, 'reps', e.target.value)} /></label>
                <label>peso<input aria-label={`peso serie ${si + 1}`} type="number" inputMode="decimal"
                  value={set.weight ?? ''} placeholder={set.weight == null ? '?' : ''}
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

      <label className="eyebrow">Nota de sesión — sueño / energía / cómo me sentí
        <textarea value={draft.sessionNotes}
          onChange={(e) => setDraft((d) => ({ ...d, sessionNotes: e.target.value }))} />
      </label>

      <div className="save-bar">
        <button className="btn-primary" onClick={save}>Guardar</button>
      </div>
    </div>
  )
}
