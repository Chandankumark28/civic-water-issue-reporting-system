import L from 'leaflet'
import { renderToStaticMarkup } from 'react-dom/server'
import { MapPin } from 'lucide-react'
import { CATEGORIES, STATUSES } from '../utils/constants'

const cache = {}

/** Teardrop pin coloured by status, with the category icon inside. */
export function issueIcon(category, status, highlight = false) {
  const key = `${category}-${status}-${highlight}`
  if (cache[key]) return cache[key]
  const Icon = (CATEGORIES[category] || CATEGORIES.other).icon
  const color = (STATUSES[status] || STATUSES.pending).dot
  const html = renderToStaticMarkup(
    <div className={`pin ${highlight ? 'pulse' : ''}`} style={{ background: color, color, transform: `rotate(-45deg) scale(${highlight ? 1.2 : 1})` }}>
      <span><Icon /></span>
    </div>,
  )
  cache[key] = L.divIcon({ html, className: 'pin-wrap', iconSize: [34, 34], iconAnchor: [17, 34], popupAnchor: [0, -32] })
  return cache[key]
}

export const pickIcon = L.divIcon({
  html: renderToStaticMarkup(<div className="pin"><span><MapPin /></span></div>),
  className: 'pin-wrap pick-pin',
  iconSize: [40, 40],
  iconAnchor: [20, 40],
})
