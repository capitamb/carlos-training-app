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
