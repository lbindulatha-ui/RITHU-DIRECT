import { useEffect, useState } from 'react'
import { Bell, CircleUserRound, KeyRound, MapPin, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../../api'
import { BuyerEmpty, BuyerLoading, BuyerNotice, BuyerPageHeader } from '../../components/buyer/BuyerUI'

export function BuyerProfilePage() {
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState({ fullName: '', email: '', organizationName: '', contactPerson: '', buyerType: 'private', address: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadProfile() {
    setLoading(true)
    setError('')
    try {
      const result = await api.getBuyerProfile()
      setProfile(result.profile)
      setForm({
        fullName: result.profile?.name || '',
        email: result.profile?.email || '',
        organizationName: result.profile?.organization_name || '',
        contactPerson: result.profile?.contact_person || '',
        buyerType: result.profile?.buyer_type || 'private',
        address: result.profile?.address || ''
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
      await api.updateBuyerProfile({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        organizationName: form.organizationName.trim(),
        contactPerson: form.contactPerson.trim(),
        buyerType: form.buyerType,
        address: form.address.trim()
      })
      setProfile((current) => ({
        ...current,
        name: form.fullName.trim(),
        email: form.email.trim() || current?.email,
        organization_name: form.organizationName.trim(),
        contact_person: form.contactPerson.trim(),
        buyer_type: form.buyerType,
        address: form.address.trim()
      }))
      setSuccess('Your buyer profile has been updated.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="buyer-page">
      <BuyerPageHeader eyebrow="BUYER ACCOUNT" title="Buyer profile" description="Manage the organization and contact details used on your buyer account." />
      {loading ? <BuyerLoading label="Loading your buyer profile…" /> : (
        <>
          <BuyerNotice>{error}</BuyerNotice>
          <BuyerNotice type="success">{success}</BuyerNotice>
          <div className="buyer-profile-layout">
            <section className="buyer-panel buyer-profile-summary">
              <span><CircleUserRound size={34} /></span>
              <b>{profile?.organization_name || profile?.name || 'Buyer'}</b>
              <p>{profile?.email || 'Email not provided'}</p>
              <p><MapPin size={14} />{profile?.address || 'Address not set'}</p>
              <small><ShieldCheck size={15} /> Protected buyer account</small>
            </section>
            <form className="buyer-panel buyer-profile-form" onSubmit={saveProfile}>
              <div className="buyer-form-heading"><CircleUserRound size={18} /><div><h2>Organization and contact details</h2><p>Your mobile number is used to sign in and cannot be changed here.</p></div></div>
              <div className="buyer-form-grid">
                <label><span>Account name *</span><input name="fullName" value={form.fullName} onChange={changeField} required maxLength="150" /></label>
                <label><span>Mobile number</span><input value={profile?.phone || ''} disabled readOnly /></label>
                <label><span>Email</span><input name="email" type="email" value={form.email} onChange={changeField} maxLength="150" /></label>
                <label><span>Organization name *</span><input name="organizationName" value={form.organizationName} onChange={changeField} required maxLength="180" /></label>
                <label><span>Contact person *</span><input name="contactPerson" value={form.contactPerson} onChange={changeField} required maxLength="150" /></label>
                <label><span>Buyer type *</span><select name="buyerType" value={form.buyerType} onChange={changeField} required><option value="private">Private buyer</option><option value="government">Government buyer</option></select></label>
                <label className="buyer-field-wide"><span>Organization address *</span><textarea name="address" rows="4" value={form.address} onChange={changeField} required maxLength="2000" /></label>
              </div>
              <div className="buyer-form-footer"><span>Updates are saved to your authenticated buyer account.</span><button className="buyer-button buyer-button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button></div>
            </form>
          </div>
        </>
      )}
    </div>
  )
}

export function BuyerNotificationsPage() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadNotifications() {
    setLoading(true)
    setError('')
    try {
      const result = await api.getBuyerNotifications()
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
    <div className="buyer-page">
      <BuyerPageHeader eyebrow="ACCOUNT UPDATES" title="Notifications" description="Updates delivered to your authenticated buyer account." />
      <BuyerNotice>{error}</BuyerNotice>
      {loading ? <BuyerLoading label="Loading notifications…" /> : notifications.length ? (
        <div className="buyer-notification-list">{notifications.map((notification) => (
          <article className={`buyer-panel ${notification.is_read ? '' : 'unread'}`} key={notification.id}>
            <span><Bell size={18} /></span><div><b>{notification.title}</b><p>{notification.message}</p><small>{notification.created_at ? new Date(notification.created_at).toLocaleString() : 'Date unavailable'}</small></div>
          </article>
        ))}</div>
      ) : <BuyerEmpty title="You’re all caught up" description="There are no buyer notifications right now." action={<button className="buyer-button buyer-button-secondary" type="button" onClick={loadNotifications}>Refresh</button>} />}
    </div>
  )
}

export function BuyerSettingsPage() {
  return (
    <div className="buyer-page">
      <BuyerPageHeader eyebrow="PREFERENCES" title="Settings" description="Manage account controls currently supported by the buyer backend." />
      <div className="buyer-settings-grid">
        <article className="buyer-panel"><span><CircleUserRound size={20} /></span><h2>Buyer profile</h2><p>Update organization, contact person, buyer type, email, and address.</p><Link className="buyer-button buyer-button-secondary" to="/buyer/profile">Edit profile</Link></article>
        <article className="buyer-panel"><span><KeyRound size={20} /></span><h2>Sign-in security</h2><p>Your session uses an HttpOnly authentication cookie. Password changes are not available in the current API.</p><small><ShieldCheck size={15} /> Cookie protected</small></article>
        <article className="buyer-panel"><span><SlidersHorizontal size={20} /></span><h2>Preferences</h2><p>Notification preferences and dashboard customization are not yet supported by the backend.</p><small>Not configured</small></article>
      </div>
    </div>
  )
}
