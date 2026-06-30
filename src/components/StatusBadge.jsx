const LABELS = { set: 'Confirmado', calibrate: 'Calibrar', reduce: 'Bajar peso' }

export default function StatusBadge({ status }) {
  if (!status || !LABELS[status]) return null
  return <span className={`badge badge-${status}`}>{LABELS[status]}</span>
}
