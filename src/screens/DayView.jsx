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
