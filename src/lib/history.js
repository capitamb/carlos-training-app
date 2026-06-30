const key = (sess) => `${sess.date}|${sess.day}`

export function mergeSessions(existing, incoming) {
  const byKey = new Map()
  for (const sess of incoming) byKey.set(key(sess), sess)
  for (const sess of existing) byKey.set(key(sess), sess) // existing wins
  return [...byKey.values()].sort((a, b) => a.date.localeCompare(b.date))
}

// Pick the heaviest set of an entry: max weight, ties broken by more reps.
function topSet(sets) {
  let top = null
  for (const set of sets) {
    const w = set.weight ?? 0
    const r = set.reps ?? 0
    if (!top || w > (top.weight ?? 0) || (w === (top.weight ?? 0) && r > (top.reps ?? 0))) {
      top = set
    }
  }
  return top
}

export function exerciseSeries(sessions, exerciseId) {
  const points = []
  for (const sess of [...sessions].sort((a, b) => a.date.localeCompare(b.date))) {
    const entry = sess.entries.find((e) => e.exerciseId === exerciseId)
    if (!entry || entry.sets.length === 0) continue
    const top = topSet(entry.sets)
    points.push({ date: sess.date, topWeight: top.weight ?? null, topReps: top.reps ?? null, unit: top.unit })
  }
  return points
}
