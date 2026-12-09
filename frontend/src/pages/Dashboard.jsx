import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import {
  AlertTriangle, CheckCircle2, ClipboardList, Clock, Gauge, TrendingUp, PieChart as PieIcon, Building2, ListChecks, RefreshCw,
} from 'lucide-react'
import api, { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import Loader from '../components/Loader'
import Pagination from '../components/Pagination'
import { CategoryIcon, SeverityBadge } from '../components/Badges'
import { CATEGORIES, STATUSES } from '../utils/constants'
import { formatHours, timeAgo } from '../utils/format'

const TABS = [
  ['open', 'Open queue'],
  ['mine', 'Assigned to me'],
  ['resolved', 'Resolved'],
  ['all', 'All'],
]

function IssueQueue({ officers, onChanged }) {
  const [tab, setTab] = useState('open')
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)

  const load = () => {
    const params = { page, page_size: 10, ordering: '-created_at' }
    if (tab === 'open') params.open = true
    if (tab === 'mine') params.assigned_to_me = true
    if (tab === 'resolved') params.status = 'resolved'
    api.get('/issues/', { params }).then(({ data }) => setData(data))
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [tab, page])

  const quickUpdate = async (issue, patch) => {
    try {
      await api.post(`/issues/${issue.id}/status/`, {
        status: patch.status ?? issue.status,
        assigned_to: 'assigned_to' in patch ? patch.assigned_to : issue.assigned_to?.id ?? null,
      })
      toast.success(`Issue #${issue.id} updated`)
      load(); onChanged()
    } catch (err) { toast.error(errorMessage(err)) }
  }

  return (
    <div className="card">
      <div className="card-body row between wrap" style={{ paddingBottom: 16 }}>
        <div className="card-title" style={{ margin: 0 }}><ListChecks size={18} /> Issue management</div>
        <div className="tabs">
          {TABS.map(([k, l]) => (
            <button key={k} className={tab === k ? 'active' : ''} onClick={() => { setTab(k); setPage(1) }}>{l}</button>
          ))}
        </div>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Issue</th><th>Severity</th><th>Status</th><th>Assigned to</th><th>Votes</th><th>Reported</th></tr>
          </thead>
          <tbody>
            {!data && <tr><td colSpan={6}><Loader /></td></tr>}
            {data?.results.length === 0 && <tr><td colSpan={6} className="muted" style={{ textAlign: 'center', padding: 40 }}>Nothing here 🎉</td></tr>}
            {data?.results.map((i) => (
              <tr key={i.id}>
                <td>
                  <div className="row">
                    <CategoryIcon category={i.category} size={34} iconSize={16} radius={9} />
                    <Link to={`/issues/${i.id}`} className="t-title">
                      {i.title}<small>#{i.id} · {i.ward || '—'}</small>
                    </Link>
                  </div>
                </td>
                <td><SeverityBadge severity={i.severity} /></td>
                <td>
                  <select className="select" value={i.status} style={{ color: STATUSES[i.status].color, fontWeight: 600 }}
                    onChange={(e) => quickUpdate(i, { status: e.target.value })}>
                    {Object.entries(STATUSES).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
                  </select>
                </td>
                <td>
                  <select className="select" value={i.assigned_to?.id || ''}
                    onChange={(e) => quickUpdate(i, { assigned_to: e.target.value ? Number(e.target.value) : null })}>
                    <option value="">Unassigned</option>
                    {officers.map((o) => <option key={o.id} value={o.id}>{o.full_name}</option>)}
                  </select>
                </td>
                <td><b>{i.upvote_count}</b></td>
                <td className="muted">{timeAgo(i.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && <div style={{ paddingBottom: 20 }}><Pagination page={page} totalPages={Math.ceil(data.count / 10)} onChange={setPage} /></div>}
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [officers, setOfficers] = useState([])

  const loadStats = () => api.get('/stats/').then(({ data }) => setStats(data))
  useEffect(() => {
    loadStats()
    api.get('/auth/officers/').then(({ data }) => setOfficers(data)).catch(() => {})
  }, [])

  if (!stats) return <Loader label="Loading dashboard…" />
  const t = stats.totals
  const open = t.pending + t.verified + t.in_progress
  const statusData = Object.entries(STATUSES).map(([k, s]) => ({ name: s.label, value: t[k] || 0, color: s.dot })).filter((d) => d.value)
  const catData = stats.by_category.map((c) => ({ ...c, name: CATEGORIES[c.key]?.label || c.label, color: CATEGORIES[c.key]?.color }))
  const trend = stats.trend.map((d) => ({ ...d, label: new Date(d.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) }))

  const KPIS = [
    { label: 'Total reports', value: t.total, icon: ClipboardList, c: '#0284c7', bg: '#e0f2fe' },
    { label: 'Open issues', value: open, icon: Clock, c: '#d97706', bg: '#fef3c7' },
    { label: 'Critical open', value: t.critical_open, icon: AlertTriangle, c: '#dc2626', bg: '#fee2e2' },
    { label: 'Resolved', value: `${stats.resolution_rate}%`, icon: CheckCircle2, c: '#059669', bg: '#d1fae5' },
    { label: 'Avg. resolution', value: formatHours(stats.avg_resolution_hours), icon: Gauge, c: '#7c3aed', bg: '#ede9fe' },
  ]

  return (
    <div className="container page fade-in">
      <div className="page-head">
        <div>
          <h1>Operations dashboard</h1>
          <p>Welcome, {user.full_name}. Here's the state of the city's water network.</p>
        </div>
        <button className="btn btn-ghost" onClick={() => { loadStats(); toast.success('Refreshed') }}><RefreshCw size={15} /> Refresh</button>
      </div>

      <div className="kpi-grid">
        {KPIS.map((k) => (
          <div key={k.label} className="card kpi">
            <div className="k-top"><span className="k-icon" style={{ background: k.bg, color: k.c }}><k.icon size={20} /></span></div>
            <div className="value">{k.value}</div>
            <div className="label">{k.label}</div>
          </div>
        ))}
      </div>

      <div className="dash-grid">
        <div className="card card-body">
          <div className="card-title"><TrendingUp size={18} /> Reported vs resolved · last 30 days</div>
          <div className="chart-box">
            <ResponsiveContainer>
              <AreaChart data={trend} margin={{ left: -20, right: 8 }}>
                <defs>
                  <linearGradient id="gRep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0ea5e9" stopOpacity={0.35} /><stop offset="1" stopColor="#0ea5e9" stopOpacity={0} /></linearGradient>
                  <linearGradient id="gRes" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#10b981" stopOpacity={0.35} /><stop offset="1" stopColor="#10b981" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} interval={4} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e3eaf3' }} />
                <Area type="monotone" dataKey="reported" name="Reported" stroke="#0ea5e9" strokeWidth={2.5} fill="url(#gRep)" />
                <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#10b981" strokeWidth={2.5} fill="url(#gRes)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card card-body">
          <div className="card-title"><PieIcon size={18} /> Status breakdown</div>
          <div className="chart-box" style={{ height: 200 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={statusData} dataKey="value" innerRadius={55} outerRadius={85} paddingAngle={3} stroke="none">
                  {statusData.map((d) => <Cell key={d.name} fill={d.color} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="stack" style={{ gap: 8 }}>
            {statusData.map((d) => (
              <div key={d.name} className="row between" style={{ fontSize: 13 }}>
                <span className="row" style={{ gap: 8 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: d.color }} /> {d.name}</span>
                <b>{d.value}</b>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="dash-grid even">
        <div className="card card-body">
          <div className="card-title"><ClipboardList size={18} /> Issues by category</div>
          <div className="chart-box">
            <ResponsiveContainer>
              <BarChart data={catData} layout="vertical" margin={{ left: 30, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 12, fill: '#334155' }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#f1f5f9' }} contentStyle={{ borderRadius: 12 }} />
                <Bar dataKey="count" name="Issues" radius={[0, 8, 8, 0]} barSize={18}>
                  {catData.map((d) => <Cell key={d.key} fill={d.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card card-body">
          <div className="card-title"><Building2 size={18} /> Ward performance</div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Ward</th><th>Total</th><th>Open</th><th style={{ width: '38%' }}>Resolution rate</th></tr></thead>
              <tbody>
                {stats.wards.map((w) => (
                  <tr key={w.ward}>
                    <td><b>{w.ward}</b>{w.high_priority > 0 && <small className="muted"> · {w.high_priority} high-priority</small>}</td>
                    <td>{w.total}</td>
                    <td>{w.open}</td>
                    <td>
                      <div className="row" style={{ gap: 8 }}>
                        <div className="progress" style={{ flex: 1 }}><div style={{ width: `${w.resolution_rate}%` }} /></div>
                        <small style={{ fontWeight: 700, minWidth: 38 }}>{w.resolution_rate}%</small>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <IssueQueue officers={officers} onChanged={loadStats} />
    </div>
  )
}
