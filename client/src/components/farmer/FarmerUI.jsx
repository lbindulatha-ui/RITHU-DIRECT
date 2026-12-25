import { AlertCircle, CheckCircle2, LoaderCircle, Sprout } from 'lucide-react'

export function FarmerPageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="farmer-page-header">
      <div>
        {eyebrow && <span className="farmer-eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="farmer-page-actions">{actions}</div>}
    </div>
  )
}

export function FarmerNotice({ type = 'error', children }) {
  if (!children) return null
  const success = type === 'success'
  const Icon = success ? CheckCircle2 : AlertCircle
  return (
    <div className={`farmer-notice ${success ? 'farmer-notice-success' : 'farmer-notice-error'}`} role={success ? 'status' : 'alert'}>
      <Icon size={17} />
      <span>{children}</span>
    </div>
  )
}

export function FarmerLoading({ label = 'Loading your workspace…' }) {
  return (
    <div className="farmer-loading" role="status">
      <LoaderCircle className="farmer-spinner" size={20} />
      <span>{label}</span>
    </div>
  )
}

export function FarmerEmpty({ title, description, action }) {
  return (
    <div className="farmer-empty">
      <span className="farmer-empty-icon"><Sprout size={21} /></span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  )
}

export function FarmerStatCard({ icon: Icon, label, value, hint, tone = 'green' }) {
  return (
    <article className={`farmer-stat-card farmer-stat-${tone}`}>
      <span className="farmer-stat-icon"><Icon size={19} /></span>
      <span className="farmer-stat-label">{label}</span>
      <strong>{value}</strong>
      <small>{hint}</small>
    </article>
  )
}

export function CropStatus({ status }) {
  return <span className={`crop-status crop-status-${String(status || 'unknown').toLowerCase()}`}>{status || 'Unknown'}</span>
}
