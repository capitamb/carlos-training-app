const TOTAL_DAYS = 5

export function suggestNextDay(lastCompletedDay) {
  if (!lastCompletedDay) return 1
  return (lastCompletedDay % TOTAL_DAYS) + 1
}
