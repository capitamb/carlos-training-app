const BLOCKS = [
  { name: 'Volume', rpe: '7-8', repRange: '8-12', min: 1, max: 4 },
  { name: 'Intensity', rpe: '8-9', repRange: '6-10', min: 5, max: 8 },
  { name: 'Heavy', rpe: '9', repRange: '4-6', min: 9, max: 11 },
  { name: 'Deload', rpe: '5-6', repRange: '8-10', min: 12, max: 12 },
]

export function getBlockForWeek(week) {
  const b = BLOCKS.find((x) => week >= x.min && week <= x.max)
  if (!b) throw new RangeError(`Semana fuera de rango (1-12): ${week}`)
  return { name: b.name, rpe: b.rpe, repRange: b.repRange }
}
