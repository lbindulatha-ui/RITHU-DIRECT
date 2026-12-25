import { useEffect, useState } from 'react'
import { Bell, CircleUserRound, KeyRound, MapPin, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../../api'
import { FarmerEmpty, FarmerLoading, FarmerNotice, FarmerPageHeader } from '../../components/farmer/FarmerUI'

export function FarmerProfilePage() {
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState({ fullName: '', email: '', district: '', mandal: '', village: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadProfile() {
    setLoading(true)
    setError('')
    try {
      const result = await api.getFarmerProfile()
      setProfile(result.profile)
      setForm({
        fullName: result.profile?.name || '',
        email: result.profile?.email || '',
        district: result.profile?.district || '',
        mandal: result.profile?.mandal || '',
        village: result.profile?.village || ''
      })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProfile()
  }, [])

  function changeField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setSuccess('')
  }

  async function saveProfile(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)
    try {
      await api.updateFarmerProfile({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        district: form.district.trim(),
        mandal: form.mandal.trim(),
        village: form.village.trim()
      })
      setProfile((current) => ({ ...current, name: form.fullName.trim(), email: form.email.trim() || current.email, district: form.district.trim(), mandal: form.mandal.trim(), village: form.village.trim() }))
      setSuccess('Your profile has been updated.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="farmer-page">
      <FarmerPageHeader eyebrow="FARMER ACCOUNT" title="My profile" description="Keep your contact and farm location details current for marketplace coordination." />
      {loading ? <FarmerLoading label="Loading your profile…" /> : (
        <>
          <FarmerNotice>{error}</FarmerNotice>
          <FarmerNotice type="success">{success}</FarmerNotice>
          <div className="farmer-profile-layout">
            <section className="farmer-panel farmer-profile-summary">
              <span className="farmer-profile-avatar"><CircleUserRound size={34} /></span>
              <span className="farmer-eyebrow">YOUR ACCOUNT</span>
              <h2>{profile?.name || 'Farmer'}</h2>
              <p>{profile?.email || 'Email not provided'}</p>
              <p className="farmer-profile-location"><MapPin size={15} />{[profile?.village, profile?.mandal, profile?.district].filter(Boolean).join(', ') || 'Farm location not set'}</p>
              <div className="farmer-profile-verified"><ShieldCheck size={16} /> Protected farmer account</div>
            </section>
            <form className="farmer-form-card farmer-profile-form" onSubmit={saveProfile}>
              <div className="farmer-form-section-heading"><span className="farmer-form-section-icon"><CircleUserRound size={18} /></span><div><h2>Personal and farm details</h2><p>Your mobile number is used to sign in and cannot be changed here.</p></div></div>
              <div className="farmer-form-grid">
                <label className="farmer-field"><span>Full name <i>*</i></span><input name="fullName" value={form.fullName} onChange={changeField} required maxLength="150" /></label>
                <label className="farmer-field"><span>Mobile number</span><input value={profile?.phone || ''} disabled readOnly /><small className="farmer-field-help">Contact support to update your sign-in number.</small></label>
                <label className="farmer-field farmer-field-wide"><span>Email (optional)</span><input name="email" type="email" value={form.email} onChange={changeField} maxLength="150" /><small className="farmer-field-help">Leave blank to keep your current email address.</small></label>
                <label className="farmer-field"><span>Village <i>*</i></span><input name="village" value={form.village} onChange={changeField} required maxLength="120" /></label>
                <label className="farmer-field"><span>Mandal <i>*</i></span><input name="mandal" value={form.mandal} onChange={changeField} required maxLength="120" /></label>
                <label className="farmer-field"><span>District <i>*</i></span><input name="district" value={form.district} onChange={changeField} required maxLength="120" /></label>
              </div>
              <div className="farmer-form-footer"><span>Profile updates are saved to your authenticated account.</span><button className="farmer-button farmer-button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button></div>
            </form>
          </div>
        </>
      )}
    </div>
  )
}

export function FarmerNotificationsPage() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadNotifications() {
    setLoading(true)
    setError('')
    try {
      const result = await api.getFarmerNotifications()
      setNotifications(result.notifications || [])
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNotifications()
  }, [])

  return (
    <div className="farmer-page">
      <FarmerPageHeader eyebrow="ACCOUNT UPDATES" title="Notifications" description="Updates delivered to your farmer account." />
      <FarmerNotice>{error}</FarmerNotice>
      {loading ? <FarmerLoading label="Loading notifications…" /> : notifications.length ? (
        <div className="farmer-notification-list">
          {notifications.map((notification) => (
            <article className={`farmer-panel farmer-notification-card ${notification.is_read ? '' : 'unread'}`} key={notification.id}>
              <span className="farmer-notification-icon"><Bell size={18} /></span>
              <div><span className="farmer-eyebrow">{notification.type?.replaceAll('_', ' ') || 'UPDATE'}</span><h2>{notification.title}</h2><p>{notification.message}</p><time>{notification.created_at ? new Date(notification.created_at).toLocaleString() : 'Date unavailable'}</time></div>
              {!notification.is_read && <span className="farmer-unread-label">Unread</span>}
            </article>
          ))}
          <p className="farmer-inline-note">Notifications are read-only here; marking them read is not supported by the current API.</p>
        </div>
      ) : (
        <FarmerEmpty title="You’re all caught up" description="There are no notifications for your account right now." action={<button className="farmer-button farmer-button-secondary" type="button" onClick={loadNotifications}>Refresh notifications</button>} />
      )}
    </div>
  )
}

export function FarmerSettingsPage() {
  return (
    <div className="farmer-page">
      <FarmerPageHeader eyebrow="PREFERENCES" title="Settings" description="Manage the account details and access controls currently available." />
      <div className="farmer-settings-grid">
        <article className="farmer-panel farmer-setting-card">
          <span className="farmer-setting-icon"><CircleUserRound size={20} /></span>
          <div><h2>Profile information</h2><p>Update your name, email, village, mandal, and district.</p></div>
          <Link className="farmer-button farmer-button-secondary" to="/farmer/profile">Edit profile</Link>
        </article>
        <article className="farmer-panel farmer-setting-card">
          <span className="farmer-setting-icon"><KeyRound size={20} /></span>
          <div><h2>Sign-in and security</h2><p>Your session uses a secure, HttpOnly authentication cookie. Password changes and recovery are not available in the current API.</p></div>
          <span className="farmer-setting-status"><ShieldCheck size={15} /> Cookie protected</span>
        </article>
        <article className="farmer-panel farmer-setting-card">
          <span className="farmer-setting-icon"><SlidersHorizontal size={20} /></span>
          <div><h2>Preferences</h2><p>Notification and dashboard preferences are not yet supported by the backend.</p></div>
          <span className="farmer-setting-status">Not configured</span>
        </article>
      </div>
    </div>
  )
}
