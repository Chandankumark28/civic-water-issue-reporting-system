import { Link } from 'react-router-dom'
import { MapPin, ThumbsUp, MessageCircle, Clock } from 'lucide-react'
import { CATEGORIES } from '../utils/constants'
import { timeAgo } from '../utils/format'
import { SeverityBadge, StatusBadge } from './Badges'

export default function IssueCard({ issue }) {
  const cat = CATEGORIES[issue.category] || CATEGORIES.other
  const Icon = cat.icon
  return (
    <Link to={`/issues/${issue.id}`} className="card issue-card fade-in">
      <div
        className="issue-thumb"
        style={{ background: `linear-gradient(135deg, ${cat.bg}, #ffffff)` }}
      >
        {issue.image ? (
          <img src={issue.image} alt={issue.title} loading="lazy" />
        ) : (
          <span className="thumb-icon" style={{ color: cat.color }}><Icon size={30} /></span>
        )}
        <StatusBadge status={issue.status} />
        <SeverityBadge severity={issue.severity} className="sev" />
      </div>
      <div className="body">
        <span className="tag" style={{ alignSelf: 'flex-start', background: cat.bg, color: cat.color }}>
          <Icon size={13} /> {cat.label}
        </span>
        <h3>{issue.title}</h3>
        <p className="desc">{issue.description}</p>
        <div className="loc"><MapPin size={14} /> {issue.ward || issue.address || 'Location pinned on map'}</div>
      </div>
      <div className="foot">
        <span className="row" style={{ gap: 5 }}><Clock size={13} /> {timeAgo(issue.created_at)}</span>
        <div className="counts">
          <span style={{ color: issue.has_upvoted ? '#0284c7' : undefined }}><ThumbsUp size={13} /> {issue.upvote_count}</span>
          <span><MessageCircle size={13} /> {issue.comment_count}</span>
        </div>
      </div>
    </Link>
  )
}
