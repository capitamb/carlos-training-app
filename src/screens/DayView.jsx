import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { getDay } from '../lib/program.js'
import { getAppState, getAllSessions } from '../db/db.js'
import { getBlockForWeek } from '../lib/blocks.js'
import { suggestProgressions } from '../lib/progression.js'
import StatusBadge from '../components/StatusBadge.jsx'
import VideoLink from '../components/VideoLink.jsx'

export default function DayView() {
  const { dayNumber } = useParams()
  const nav = useNavigate()
  const day = getDay(Number(dayNumber))
  const [week, setWeek] = useState(1)
  const [progressions, setProgressions] = useState({})
  useEffect(() => {
    getAppState().then((s) => setWeek(s.currentWeek))
    getAllSessions().then((sessions) => {
      const map = {}
      for (const s of suggestProgressions(sessions)) map[s.exerciseId] = s
      setProgressions(map)
    })
  }, [])

  if (!day) return <p>Día no encontrado.</p>
  const block = getBlockForWeek(week)

  return (
    <div>
      <Link className="back" to="/">← Inicio</Link>
      <p className="eyebrow">Día {day.day}</p>
      <h1>{day.name}</h1>
      <p className="session-meta">Bloque {block.name} · objetivo {block.repRange} reps @ RPE {block.rpe}</p>

      {day.exercises.map((ex) => (
        <div className="card" key={ex.id}>
          <div className="card-head">
            <Link className="ex-name" to={`/history/${ex.id}`}>{ex.name}</Link>
            <StatusBadge status={ex.status} />
          </div>
          <p className="targets">
            {ex.sets} × {ex.repsMin}-{ex.repsMax} @ RPE {ex.rpe} ·{' '}
            {ex.weight == null ? 'a calibrar' : `${ex.weight} ${ex.unit}`}
          </p>
          {progressions[ex.id] && (
            <p className="prog-chip">⬆ {progressions[ex.id].message}</p>
          )}
          {ex.notes && <p className="notes">{ex.notes}</p>}
          <VideoLink url={ex.videoUrl} name={ex.name} />
        </div>
      ))}

      <div className="save-bar">
        <button className="btn-primary" onClick={() => nav(`/day/${day.day}/log`)}>Registrar este día</button>
      </div>
    </div>
  )
}
