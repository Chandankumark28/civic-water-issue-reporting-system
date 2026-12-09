export default function Loader({ label }) {
  return (
    <div className="loader">
      <div style={{ textAlign: 'center' }}>
        <div className="spinner" style={{ margin: '0 auto' }} />
        {label && <p className="muted mt-4">{label}</p>}
      </div>
    </div>
  )
}

export function CardSkeleton({ count = 6 }) {
  return (
    <div className="issues-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card" style={{ overflow: 'hidden' }}>
          <div className="skeleton" style={{ height: 150, borderRadius: 0 }} />
          <div style={{ padding: 18 }}>
            <div className="skeleton" style={{ height: 18, width: '80%' }} />
            <div className="skeleton mt-4" style={{ height: 12 }} />
            <div className="skeleton mt-2" style={{ height: 12, width: '60%' }} />
          </div>
        </div>
      ))}
    </div>
  )
}
