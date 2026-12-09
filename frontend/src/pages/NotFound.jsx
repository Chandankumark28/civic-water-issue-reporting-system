import { Link } from 'react-router-dom'
import { Droplet } from 'lucide-react'
import EmptyState from '../components/EmptyState'

export default function NotFound() {
  return (
    <div className="container page">
      <EmptyState icon={Droplet} title="404 — this page has dried up" text="The page you're looking for doesn't exist."
        action={<Link to="/" className="btn btn-primary">Go home</Link>} />
    </div>
  )
}
