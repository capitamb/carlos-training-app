import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAllSessions, getAppState } from '../db/db.js'
import { getApiKey, setApiKey, askCoach } from '../lib/coach.js'

export default function Coach() {
  const [hasKey, setHasKey] = useState(Boolean(getApiKey()))
  const [keyInput, setKeyInput] = useState('')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [week, setWeek] = useState(1)

  useEffect(() => { getAppState().then((s) => setWeek(s.currentWeek)) }, [])

  function saveKey() {
    setApiKey(keyInput)
    setKeyInput('')
    setHasKey(Boolean(getApiKey()))
  }

  function forgetKey() {
    setApiKey('')
    setHasKey(false)
  }

  async function analyze() {
    setLoading(true)
    setError('')
    setAnswer('')
    try {
      const sessions = await getAllSessions()
      const text = await askCoach({ sessions, week, question })
      setAnswer(text)
    } catch (e) {
      if (e.message === 'NO_API_KEY') setError('Configura tu API key primero.')
      else if (e.status === 401) setError('API key inválida — revísala en console.anthropic.com.')
      else setError('No se pudo conectar con Claude. Revisa tu conexión e inténtalo de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <Link className="back" to="/">← Inicio</Link>
      <p className="eyebrow">Análisis con IA</p>
      <h1>Coach</h1>

      {!hasKey ? (
        <div className="card">
          <p className="notes">
            Para usar el coach necesitas tu propia API key de Anthropic
            (créala en console.anthropic.com → API Keys). Se guarda solo
            en este dispositivo y las consultas van directo a Claude.
          </p>
          <input
            type="password"
            aria-label="API key"
            placeholder="sk-ant-..."
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            style={{ width: '100%', marginTop: 8 }}
          />
          <div className="set-controls" style={{ marginTop: 10 }}>
            <button onClick={saveKey} disabled={!keyInput.trim()}>Guardar key</button>
          </div>
        </div>
      ) : (
        <>
          <div className="card">
            <label className="eyebrow">Pregunta opcional
              <textarea
                placeholder="Ej.: ¿cambio el RDL por peso muerto esta semana?"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
            </label>
            <button className="btn-primary" onClick={analyze} disabled={loading}>
              {loading ? 'Analizando…' : 'Analizar mi progreso'}
            </button>
          </div>

          {error && <p className="coach-error">{error}</p>}

          {answer && (
            <div className="card coach-answer">
              {answer}
            </div>
          )}

          <button className="btn-ghost" onClick={forgetKey} style={{ marginTop: 16 }}>
            Borrar API key de este dispositivo
          </button>
        </>
      )}
    </div>
  )
}
