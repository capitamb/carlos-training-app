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
      <header className="topbar">
        <p className="eyebrow">Hipertrofia · 12 semanas</p>
        <h1>Mi entrenamiento</h1>
      </header>

      <section className="card week-panel">
        <label>Semana
          <select aria-label="Semana" value={week} onChange={changeWeek}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((w) => (
              <option key={w} value={w}>{w}</option>
            ))}
          </select>
        </label>
        <p className="block-line"><strong>Bloque {block.name}</strong> · RPE {block.rpe} · {block.repRange} reps</p>
      </section>

      <section className="hero">
        <p className="eyebrow">Hoy toca</p>
        <div className="display hero-day">Día {nextDay}</div>
        <p className="hero-name">{nextDayName}</p>
        <button className="btn-primary" onClick={() => nav(`/day/${nextDay}`)}>
          Empezar sesión
        </button>
      </section>

      <h2>Split semanal</h2>
      <nav className="split">
        {getDays().map((d) => (
          <Link className="split-row" key={d.day} to={`/day/${d.day}`}>
            <span className="split-num display">{d.day}</span>
            <span className="split-name">{d.name}</span>
            <span className="chev">→</span>
          </Link>
        ))}
      </nav>

      <Link className="split-row" to="/coach">
        <span className="split-num display">🧠</span>
        <span className="split-name">Coach — análisis con IA</span>
        <span className="chev">→</span>
      </Link>

      <p className="cardio">Zona 2 · 20-25 min después de cada sesión</p>

      <div className="backup">
        <button className="btn-ghost" onClick={exportHistory}>Exportar historial</button>
        <label className="import-btn">Importar historial
          <input type="file" accept="application/json" onChange={importHistory} hidden />
        </label>
      </div>
    </div>
  )
}
