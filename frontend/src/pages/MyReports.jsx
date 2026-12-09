import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { IssueBrowser } from './IssuesList'

export default function MyReports() {
  return (
    <IssueBrowser
      title="My reports"
      subtitle="Track the progress of every issue you've raised."
      baseParams={{ mine: true }}
      emptyAction={<Link to="/report" className="btn btn-primary"><Plus size={16} /> Report your first issue</Link>}
    />
  )
}
