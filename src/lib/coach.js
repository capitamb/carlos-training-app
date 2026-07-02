import Anthropic from '@anthropic-ai/sdk'
import { getProgram } from './program.js'
import { getBlockForWeek } from './blocks.js'
import { suggestProgressions } from './progression.js'

const KEY_STORAGE = 'anthropic_api_key'

// localStorage con fallback en memoria (modo privado / entornos sin storage)
const memoryStore = (() => {
  let m = {}
  return {
    getItem: (k) => m[k] ?? null,
    setItem: (k, v) => { m[k] = String(v) },
    removeItem: (k) => { delete m[k] },
  }
})()

function storage() {
  try {
    const s = window.localStorage
    if (s && typeof s.setItem === 'function') return s
  } catch { /* sin acceso */ }
  return memoryStore
}

export function getApiKey() {
  return storage().getItem(KEY_STORAGE) ?? ''
}

export function setApiKey(key) {
  if (key) storage().setItem(KEY_STORAGE, key.trim())
  else storage().removeItem(KEY_STORAGE)
}

export function buildCoachContext({ sessions, week }) {
  const block = getBlockForWeek(week)
  const program = getProgram()
  const recent = [...sessions].sort((a, b) => a.date.localeCompare(b.date)).slice(-12)
  const suggestions = suggestProgressions(sessions)

  const days = program.split
    .map((d) =>
      `Día ${d.day} ${d.name}: ` +
      d.exercises
        .map((e) => `${e.name} ${e.sets}x${e.repsMin}-${e.repsMax}@RPE${e.rpe} ${e.weight ?? '?'}${e.unit}`)
        .join('; ')
    )
    .join('\n')

  const hist = recent
    .map(
      (s) =>
        `${s.date} (sem ${s.week}, ${s.block}) Día ${s.day} ${s.dayName}` +
        (s.sessionNotes ? ` | nota: ${s.sessionNotes}` : '') + '\n' +
        s.entries
          .map(
            (e) =>
              `  ${e.exerciseId}: ` +
              e.sets.map((st) => `${st.reps ?? '?'}x${st.weight ?? '?'}${st.unit}@RPE${st.rpe ?? '?'}`).join(' ') +
              (e.notes ? ` (${e.notes})` : '')
          )
          .join('\n')
    )
    .join('\n')

  return (
    `SEMANA ACTUAL: ${week} — Bloque ${block.name} (RPE ${block.rpe}, ${block.repRange} reps)\n\n` +
    `PROGRAMA:\n${days}\n\n` +
    `SUGERENCIAS AUTOMÁTICAS PENDIENTES:\n` +
    (suggestions.map((s) => `- ${s.name}: ${s.message}`).join('\n') || '- ninguna') +
    `\n\nHISTORIAL RECIENTE (${recent.length} sesiones):\n${hist || '(sin sesiones registradas aún)'}`
  )
}

const SYSTEM = `Eres el coach personal de hipertrofia de Carlos (intermedio, 5 días/semana, programa de 12 semanas por bloques: Volume 1-4, Intensity 5-8, Heavy 9-11, Deload 12).
Reglas NO negociables del programa:
- La carga se regula por RPE. Los pesos de trabajo NO son 1RM: nunca calcules porcentajes a partir de ellos.
- Unidades literales: kg (barra/mancuerna), lb (poleas/máquinas), bw (peso corporal). NUNCA conviertas entre unidades.
- Progresión: tope del rango de reps con RPE objetivo 2 sesiones seguidas → +2.5 kg compuestos de torso, +5 kg pierna; accesorios suben reps antes que peso.
- Descarga en semana 12, o antes si hay señales de fatiga acumulada o estancamiento.
Tu trabajo: analizar el historial y las notas de sesión (sueño, energía, molestias), detectar estancamientos, fatiga o técnica en riesgo, y dar recomendaciones CONCRETAS y accionables para la próxima semana.
Responde en español, breve y directo. Usa guiones para listas. Sin tablas. Máximo ~300 palabras salvo que se pida más detalle.`

export async function askCoach({ sessions, week, question }) {
  const apiKey = getApiKey()
  if (!apiKey) throw new Error('NO_API_KEY')

  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true })
  const response = await client.messages.create({
    model: 'claude-opus-4-8',
    max_tokens: 16000,
    thinking: { type: 'adaptive' },
    system: SYSTEM,
    messages: [
      {
        role: 'user',
        content:
          buildCoachContext({ sessions, week }) +
          `\n\nPETICIÓN: ${question || 'Analiza mi progreso reciente y dime qué ajustar esta semana.'}`,
      },
    ],
  })

  return response.content
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('\n')
}
