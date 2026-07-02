import { getProgram } from './program.js'

// Regla del programa: tope del rango de reps con RPE objetivo 2 sesiones
// seguidas → +2.5 kg compuestos de torso, +5 kg pierna; accesorios suben
// reps antes que peso (si ya toparon el rango, escalón pequeño de peso).
const INCREMENTS_KG = { upperCompound: 2.5, lowerCompound: 5 }

// "7-8" → 8 ; "9" → 9
function topRpe(rpeStr) {
  const parts = String(rpeStr).split('-')
  return Number(parts[parts.length - 1])
}

function entryQualifies(entry, ex) {
  if (!entry.sets.length) return false
  const target = topRpe(ex.rpe)
  return entry.sets.every(
    (s) => s.reps != null && s.rpe != null && s.reps >= ex.repsMax && s.rpe <= target
  )
}

export function suggestProgressions(sessions) {
  const byDateDesc = [...sessions].sort((a, b) => b.date.localeCompare(a.date))
  const suggestions = []

  for (const day of getProgram().split) {
    for (const ex of day.exercises) {
      // últimas 2 sesiones que incluyen este ejercicio
      const recent = []
      for (const sess of byDateDesc) {
        const entry = sess.entries.find((e) => e.exerciseId === ex.id)
        if (entry) {
          recent.push(entry)
          if (recent.length === 2) break
        }
      }
      if (recent.length < 2) continue
      if (!recent.every((e) => entryQualifies(e, ex))) continue

      const lastWeight = Math.max(...recent[0].sets.map((s) => s.weight ?? 0))
      const inc = INCREMENTS_KG[ex.category]

      if (inc && ex.unit === 'kg') {
        const newWeight = Math.round((lastWeight + inc) * 10) / 10
        suggestions.push({
          exerciseId: ex.id, name: ex.name, unit: 'kg', newWeight,
          message: `Sube a ${newWeight} kg (+${inc} kg)`,
        })
      } else if (ex.unit === 'bw') {
        suggestions.push({
          exerciseId: ex.id, name: ex.name, unit: 'bw',
          message: 'Dominas el rango con RPE objetivo — añade lastre',
        })
      } else {
        suggestions.push({
          exerciseId: ex.id, name: ex.name, unit: ex.unit,
          message: `Sube al siguiente escalón y vuelve a ${ex.repsMin} reps`,
        })
      }
    }
  }
  return suggestions
}
