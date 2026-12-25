import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'

const profileRequests = {
  farmer: api.getFarmerProfile,
  buyer: api.getBuyerProfile,
  admin: api.getAdminDashboard
}

export default function DashboardPage() {
  const { user } = useAuth()
  const location = useLocation()
  const [details, setDetails] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const request = profileRequests[user.role]
    request()
      .then((result) => {
        if (active) setDetails(result.profile || result.dashboard)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [user.role])

  return (
    <main className="inner-page dashboard-page">
      <section className="page-hero">
        <div className="container">
          <span className="section-kicker">{user.role} workspace</span>
          <h1>Welcome, {user.name}.</h1>
          <p>Your account is connected to the RYTHU DIRECT marketplace.</p>
        </div>
      </section>
      <section className="section">
        <div className="container dashboard-card">
          {location.state?.notice && <p className="auth-feedback auth-feedback-success" role="status">{location.state.notice}</p>}
          {loading && <p className="request-state">Loading account details…</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          {!loading && !error && details && (
            <dl className="detail-grid">
              {Object.entries(details).map(([key, value]) => (
                <div key={key}><dt>{key.replaceAll('_', ' ')}</dt><dd>{String(value ?? '—')}</dd></div>
              ))}
            </dl>
          )}
          <Link className="button button-primary" to="/market">Explore crop listings</Link>
        </div>
      </section>
    </main>
  )
}
