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
      <Link className="back" to="/">← Inicio</Link>
      <p className="eyebrow">Historial</p>
      <h1>{ex?.name ?? exerciseId}</h1>

      {series.length === 0 ? (
        <p className="muted">Aún no hay registros de este ejercicio.</p>
      ) : (
        <>
          <div className="chart-box">
            <ResponsiveContainer>
              <LineChart data={series}>
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#8a8471' }} stroke="#e6e2d5" />
                <YAxis tick={{ fontSize: 11, fill: '#8a8471' }} stroke="#e6e2d5" unit={` ${unit}`} width={56} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e6e2d5', fontFamily: 'Barlow' }} />
                <Line type="monotone" dataKey="topWeight" stroke="#e8500a" strokeWidth={2.5} dot={{ fill: '#e8500a', r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <ul className="history-list">
            {logged.map((s) => {
              const entry = s.entries.find((e) => e.exerciseId === exerciseId)
              return (
                <li key={`${s.date}-${s.day}`} className="card">
                  <div className="card-head">
                    <strong>{s.date}</strong>
                    <span className="muted">Semana {s.week} · {s.block}</span>
                  </div>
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
