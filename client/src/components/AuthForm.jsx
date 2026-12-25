import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'

export function AuthField({ id, label, error, optional = false, className = '', ...inputProps }) {
  return (
    <label className={`auth-field ${className}`.trim()} htmlFor={id}>
      <span>{label}{optional && <small>Optional</small>}</span>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...inputProps}
      />
      {error && <span className="auth-field-error" id={`${id}-error`}>{error}</span>}
    </label>
  )
}

export function PasswordField({ id, label, error, className = '', ...inputProps }) {
  const [visible, setVisible] = useState(false)
  return (
    <label className={`auth-field ${className}`.trim()} htmlFor={id}>
      <span>{label}</span>
      <span className="password-input-wrap">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          {...inputProps}
        />
        <button
          className="password-visibility"
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </span>
      {error && <span className="auth-field-error" id={`${id}-error`}>{error}</span>}
    </label>
  )
}

export function AuthNotice({ type = 'error', children }) {
  if (!children) return null
  const success = type === 'success'
  return (
    <div className={`auth-feedback ${success ? 'auth-feedback-success' : 'auth-feedback-error'}`} role={success ? 'status' : 'alert'} aria-live="polite">
      {children}
    </div>
  )
}
