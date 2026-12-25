import { useEffect, useState } from 'react'
import { CircleUserRound, KeyRound, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../../api'
import { AdminEmpty, AdminLoading, AdminNotice, AdminPageHeader } from '../../components/admin/AdminUI'

export function AdminProfilePage() {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.getMe()
      .then((result) => setProfile(result.user))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="admin-page">
      <AdminPageHeader eyebrow="SECURE ADMIN ACCOUNT" title="Admin profile" description="Read-only account details from the authenticated session." />
      <AdminNotice>{error}</AdminNotice>
      {loading ? <AdminLoading label="Loading admin account…" /> : profile ? (
        <div className="admin-profile-layout">
          <section className="admin-panel admin-profile-summary"><span><CircleUserRound size={34} /></span><b>{profile.name}</b><p>{profile.email || 'Email not provided'}</p><p>{profile.phone}</p><small><ShieldCheck size={15} /> Authorized administrator</small></section>
          <section className="admin-panel admin-profile-details"><span className="admin-eyebrow">ACCOUNT DETAILS</span><h2>Session identity</h2><dl><div><dt>Account name</dt><dd>{profile.name}</dd></div><div><dt>Role</dt><dd>{profile.role}</dd></div><div><dt>Account status</dt><dd>{profile.status}</dd></div><div><dt>Mobile</dt><dd>{profile.phone}</dd></div><div><dt>Email</dt><dd>{profile.email || 'Not provided'}</dd></div><div><dt>Created</dt><dd>{profile.created_at ? new Date(profile.created_at).toLocaleString() : 'Unavailable'}</dd></div></dl><p>Profile editing is intentionally unavailable because no authorized admin profile update endpoint exists.</p></section>
        </div>
      ) : <AdminEmpty title="Admin profile unavailable" description="The authenticated account details could not be loaded." />}
    </div>
  )
}

export function AdminSettingsPage() {
  return (
    <div className="admin-page">
      <AdminPageHeader eyebrow="SECURITY & CONTROLS" title="Admin settings" description="Current security controls and backend-supported account capabilities." />
      <div className="admin-settings-grid">
        <article className="admin-panel"><span><ShieldCheck size={20} /></span><h2>Role-protected session</h2><p>Admin routes require a valid HttpOnly session cookie and server-side `admin` role authorization.</p><small>Enabled</small></article>
        <article className="admin-panel"><span><KeyRound size={20} /></span><h2>Password & recovery</h2><p>Password changes and recovery are not exposed by the current backend.</p><small>Not available</small></article>
        <article className="admin-panel"><span><SlidersHorizontal size={20} /></span><h2>Preferences</h2><p>Dashboard preferences and notification settings are not supported by the current API.</p><small>Not configured</small></article>
      </div>
      <Link className="admin-button admin-button-secondary" to="/admin/profile">View admin profile</Link>
    </div>
  )
}
