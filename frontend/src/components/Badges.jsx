import { CATEGORIES, SEVERITIES, STATUSES } from '../utils/constants'

export function StatusBadge({ status }) {
  const s = STATUSES[status] || STATUSES.pending
  return (
    <span className="badge" style={{ background: s.bg, color: s.color }}>
      <span className="dot" style={{ background: s.dot }} />
      {s.label}
    </span>
  )
}

export function SeverityBadge({ severity, className = '' }) {
  const s = SEVERITIES[severity] || SEVERITIES.medium
  return (
    <span className={`badge ${className}`} style={{ background: s.bg, color: s.color }}>
      {s.label}
    </span>
  )
}

export function CategoryTag({ category }) {
  const c = CATEGORIES[category] || CATEGORIES.other
  const Icon = c.icon
  return (
    <span className="tag" style={{ background: c.bg, color: c.color }}>
      <Icon size={13} /> {c.label}
    </span>
  )
}

export function CategoryIcon({ category, size = 40, iconSize = 18, radius = 11 }) {
  const c = CATEGORIES[category] || CATEGORIES.other
  const Icon = c.icon
  return (
    <span
      style={{
        width: size, height: size, borderRadius: radius, background: c.bg, color: c.color,
        display: 'grid', placeItems: 'center', flexShrink: 0,
      }}
    >
      <Icon size={iconSize} />
    </span>
  )
}
