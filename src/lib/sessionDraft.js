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
