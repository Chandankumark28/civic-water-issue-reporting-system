import {
  Droplets, DropletOff, FlaskConical, Gauge, Waves, CloudRain, Unplug, HelpCircle,
} from 'lucide-react'

export const CATEGORIES = {
  leakage: { label: 'Pipe Leakage', icon: Droplets, color: '#0ea5e9', bg: '#e0f2fe' },
  no_supply: { label: 'No Water Supply', icon: DropletOff, color: '#f97316', bg: '#ffedd5' },
  contamination: { label: 'Contaminated Water', icon: FlaskConical, color: '#a855f7', bg: '#f3e8ff' },
  low_pressure: { label: 'Low Pressure', icon: Gauge, color: '#eab308', bg: '#fef9c3' },
  drainage: { label: 'Drainage / Sewage', icon: Waves, color: '#78716c', bg: '#f5f5f4' },
  waterlogging: { label: 'Waterlogging', icon: CloudRain, color: '#3b82f6', bg: '#dbeafe' },
  illegal_connection: { label: 'Illegal Connection', icon: Unplug, color: '#e11d48', bg: '#ffe4e6' },
  other: { label: 'Other', icon: HelpCircle, color: '#64748b', bg: '#f1f5f9' },
}

export const STATUSES = {
  pending: { label: 'Pending', color: '#b45309', bg: '#fef3c7', dot: '#f59e0b' },
  verified: { label: 'Verified', color: '#6d28d9', bg: '#ede9fe', dot: '#8b5cf6' },
  in_progress: { label: 'In Progress', color: '#1d4ed8', bg: '#dbeafe', dot: '#3b82f6' },
  resolved: { label: 'Resolved', color: '#047857', bg: '#d1fae5', dot: '#10b981' },
  rejected: { label: 'Rejected', color: '#b91c1c', bg: '#fee2e2', dot: '#ef4444' },
}

export const SEVERITIES = {
  low: { label: 'Low', color: '#15803d', bg: '#dcfce7', dot: '#22c55e' },
  medium: { label: 'Medium', color: '#a16207', bg: '#fef9c3', dot: '#eab308' },
  high: { label: 'High', color: '#c2410c', bg: '#ffedd5', dot: '#f97316' },
  critical: { label: 'Critical', color: '#b91c1c', bg: '#fee2e2', dot: '#ef4444' },
}

export const DEFAULT_CENTER = [12.9716, 77.5946] // Bengaluru
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
export const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
