import { AlertCircle, CheckCircle2, LoaderCircle, Sprout } from 'lucide-react'

export function BuyerPageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="buyer-page-header">
      <div>
        {eyebrow && <span className="buyer-eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="buyer-page-actions">{actions}</div>}
    </div>
  )
}

export function BuyerNotice({ type = 'error', children }) {
  if (!children) return null
  const success = type === 'success'
  const Icon = success ? CheckCircle2 : AlertCircle
  return (
    <div className={`buyer-notice ${success ? 'buyer-notice-success' : 'buyer-notice-error'}`} role={success ? 'status' : 'alert'}>
      <Icon size={17} /><span>{children}</span>
    </div>
  )
}

export function BuyerLoading({ label = 'Loading your workspace…' }) {
  return (
    <div className="buyer-loading" role="status">
      <LoaderCircle className="buyer-spinner" size={20} /><span>{label}</span>
    </div>
  )
}

export function BuyerEmpty({ title, description, action }) {
  return (
    <div className="buyer-empty">
      <span className="buyer-empty-icon"><Sprout size={22} /></span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  )
}

export function BuyerStatCard({ icon: Icon, label, value, hint, tone = 'green' }) {
  return (
    <article className={`buyer-stat-card buyer-stat-${tone}`}>
      <span className="buyer-stat-icon"><Icon size={19} /></span>
      <span className="buyer-stat-label">{label}</span>
      <strong>{value}</strong>
      <small>{hint}</small>
    </article>
  )
}
