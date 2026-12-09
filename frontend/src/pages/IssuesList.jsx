import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, Plus, SearchX } from 'lucide-react'
import api from '../api/client'
import IssueCard from '../components/IssueCard'
import { CardSkeleton } from '../components/Loader'
import EmptyState from '../components/EmptyState'
import Pagination from '../components/Pagination'
import { CATEGORIES, SEVERITIES, STATUSES } from '../utils/constants'

const PAGE_SIZE = 12

export function IssueBrowser({ title, subtitle, baseParams = {}, emptyAction }) {
  const [sp, setSp] = useSearchParams()
  const [data, setData] = useState(null)
  const [search, setSearch] = useState(sp.get('search') || '')

  const page = Number(sp.get('page') || 1)
  const status = sp.get('status') || ''
  const category = sp.get('category') || ''
  const severity = sp.get('severity') || ''
  const ordering = sp.get('ordering') || '-created_at'

  const update = (patch) => {
    const next = new URLSearchParams(sp)
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    if (!('page' in patch)) next.delete('page')
    setSp(next, { replace: true })
  }

  useEffect(() => {
    const t = setTimeout(() => { if (search !== (sp.get('search') || '')) update({ search }) }, 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  useEffect(() => {
    setData(null)
    const params = { ...baseParams, page, page_size: PAGE_SIZE, ordering }
    if (status) params.status = status
    if (category) params.category = category
    if (severity) params.severity = severity
    if (sp.get('search')) params.search = sp.get('search')
    api.get('/issues/', { params }).then(({ data }) => setData(data)).catch(() => setData({ results: [], count: 0 }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp])

  const totalPages = data ? Math.ceil(data.count / PAGE_SIZE) : 0

  return (
    <div className="container page">
      <div className="page-head">
        <div><h1>{title}</h1><p>{subtitle}</p></div>
        <Link to="/report" className="btn btn-primary"><Plus size={16} /> Report Issue</Link>
      </div>

      <div className="card toolbar">
        <div className="input-icon">
          <Search size={16} />
          <input className="input" placeholder="Search by title, description or area…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="select" value={status} onChange={(e) => update({ status: e.target.value })}>
          <option value="">All statuses</option>
          {Object.entries(STATUSES).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
        </select>
        <select className="select" value={category} onChange={(e) => update({ category: e.target.value })}>
          <option value="">All categories</option>
          {Object.entries(CATEGORIES).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
        </select>
        <select className="select" value={severity} onChange={(e) => update({ severity: e.target.value })}>
          <option value="">Any severity</option>
          {Object.entries(SEVERITIES).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
        </select>
        <select className="select" value={ordering} onChange={(e) => update({ ordering: e.target.value })}>
          <option value="-created_at">Newest first</option>
          <option value="created_at">Oldest first</option>
          <option value="-upvote_count">Most upvoted</option>
          <option value="-updated_at">Recently updated</option>
        </select>
      </div>

      {data && (
        <div className="results-meta row"><SlidersHorizontal size={14} /> {data.count} issue{data.count === 1 ? '' : 's'} found</div>
      )}

      {!data ? <CardSkeleton /> : data.results.length === 0 ? (
        <EmptyState icon={SearchX} title="No issues found" text="Try changing the filters or search term." action={emptyAction} />
      ) : (
        <>
          <div className="issues-grid">{data.results.map((i) => <IssueCard key={i.id} issue={i} />)}</div>
          <Pagination page={page} totalPages={totalPages} onChange={(p) => update({ page: String(p) })} />
        </>
      )}
    </div>
  )
}

export default function IssuesList() {
  return <IssueBrowser title="All reported issues" subtitle="Browse, filter and follow water problems across the city." />
}
