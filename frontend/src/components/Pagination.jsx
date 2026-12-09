import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null
  const pages = []
  const start = Math.max(1, page - 2)
  const end = Math.min(totalPages, start + 4)
  for (let p = start; p <= end; p++) pages.push(p)
  return (
    <div className="pagination">
      <button disabled={page === 1} onClick={() => onChange(page - 1)} aria-label="Previous"><ChevronLeft size={16} /></button>
      {pages.map((p) => (
        <button key={p} className={p === page ? 'active' : ''} onClick={() => onChange(p)}>{p}</button>
      ))}
      <button disabled={page === totalPages} onClick={() => onChange(page + 1)} aria-label="Next"><ChevronRight size={16} /></button>
    </div>
  )
}
