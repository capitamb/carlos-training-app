import program from '../data/program.json'

export function getProgram() {
  return program
}

export function getDays() {
  return program.split
}

export function getDay(dayNumber) {
  return program.split.find((d) => d.day === dayNumber)
}

export function getExercise(exerciseId) {
  for (const day of program.split) {
    const ex = day.exercises.find((e) => e.id === exerciseId)
    if (ex) return ex
  }
  return undefined
}

export function validateProgram(p) {
  const errors = []
  if (!p || !Array.isArray(p.split)) {
    errors.push('Falta split[]')
    return errors
  }
  for (const day of p.split) {
    if (!Array.isArray(day.exercises)) {
      errors.push(`Día ${day.day} sin exercises[]`)
      continue
    }
    for (const ex of day.exercises) {
      if (!ex.id) errors.push(`Ejercicio sin id en día ${day.day}: ${ex.name ?? '?'}`)
      if (!['kg', 'lb', 'bw'].includes(ex.unit)) errors.push(`Unidad inválida en ${ex.id ?? ex.name}`)
    }
  }
  return errors
}
