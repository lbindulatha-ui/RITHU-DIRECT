import { AlertCircle, CheckCircle2, LoaderCircle, Sprout } from 'lucide-react'

export function AdminPageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="admin-page-header">
      <div>
        {eyebrow && <span className="admin-eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="admin-page-actions">{actions}</div>}
    </div>
  )
}

export function AdminNotice({ type = 'error', children }) {
  if (!children) return null
  const success = type === 'success'
  const Icon = success ? CheckCircle2 : AlertCircle
  return (
    <div className={`admin-notice ${success ? 'admin-notice-success' : 'admin-notice-error'}`} role={success ? 'status' : 'alert'}>
      <Icon size={17} /><span>{children}</span>
    </div>
  )
}

export function AdminLoading({ label = 'Loading admin workspace…' }) {
  return (
    <div className="admin-loading" role="status">
      <LoaderCircle className="admin-spinner" size={20} /><span>{label}</span>
    </div>
  )
}

export function AdminEmpty({ title, description, action }) {
  return (
    <div className="admin-empty">
      <span><Sprout size={22} /></span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  )
}

export function AdminStatCard({ icon: Icon, label, value, hint, tone = 'green' }) {
  return (
    <article className={`admin-stat-card admin-stat-${tone}`}>
      <span><Icon size={19} /></span>
      <small>{label}</small>
      <strong>{value}</strong>
      <p>{hint}</p>
    </article>
  )
}
