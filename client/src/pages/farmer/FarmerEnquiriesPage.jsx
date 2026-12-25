import { useEffect, useState } from 'react'
import { Check, Clock3, MessageSquareText, X } from 'lucide-react'
import { api } from '../../api'
import { FarmerEmpty, FarmerLoading, FarmerNotice, FarmerPageHeader, FarmerStatCard } from '../../components/farmer/FarmerUI'

function dateTime(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

function money(value) {
  const amount = Number(value)
  return value == null || !Number.isFinite(amount) ? 'No price offered' : `₹${amount.toLocaleString('en-IN')}`
}

export default function FarmerEnquiriesPage() {
  const [enquiries, setEnquiries] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState('')
  const [error, setError] = useState('')

  async function loadEnquiries() {
    setError('')
    setLoading(true)
    try {
      const result = await api.getEnquiries()
      setEnquiries(result.enquiries || [])
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadEnquiries()
  }, [])

  async function updateStatus(enquiry, status) {
    setUpdating(String(enquiry.id))
    setError('')
    try {
      const result = await api.updateEnquiry(enquiry.id, status)
      setEnquiries((current) => current.map((item) => item.id === enquiry.id
        ? { ...item, ...result.enquiry, status: result.enquiry?.status || status }
        : item))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setUpdating('')
    }
  }

  const pending = enquiries.filter((enquiry) => enquiry.status === 'pending').length
  const accepted = enquiries.filter((enquiry) => enquiry.status === 'accepted').length
  const closed = enquiries.filter((enquiry) => ['rejected', 'cancelled'].includes(enquiry.status)).length

  return (
    <div className="farmer-page">
      <FarmerPageHeader eyebrow="BUYER CONNECTIONS" title="Buyer enquiries" description="Review buyer requests for your listed crops and respond when ready." />
      <FarmerNotice>{error}</FarmerNotice>
      {!loading && enquiries.length > 0 && (
        <div className="farmer-stats-grid farmer-enquiry-stats">
          <FarmerStatCard icon={Clock3} label="Awaiting response" value={pending} hint="Pending enquiries" tone="amber" />
          <FarmerStatCard icon={Check} label="Accepted" value={accepted} hint="You accepted these requests" tone="lime" />
          <FarmerStatCard icon={MessageSquareText} label="Other enquiries" value={enquiries.length - pending - accepted} hint={`${closed} closed or declined`} tone="blue" />
        </div>
      )}
      {loading ? <FarmerLoading label="Loading buyer enquiries…" /> : enquiries.length ? (
        <div className="farmer-enquiry-list">
          {enquiries.map((enquiry) => (
            <article className="farmer-panel farmer-enquiry-card" key={enquiry.id}>
              <div className="farmer-enquiry-top">
                <div className="farmer-enquiry-buyer">
                  <span className="farmer-buyer-avatar">{enquiry.buyer_name?.slice(0, 1).toUpperCase() || 'B'}</span>
                  <div><span className="farmer-eyebrow">BUYER ENQUIRY</span><h2>{enquiry.buyer_name || 'Buyer'}</h2><small>{dateTime(enquiry.created_at)}</small></div>
                </div>
                <span className={`farmer-enquiry-status farmer-enquiry-${String(enquiry.status || 'pending').toLowerCase()}`}>{enquiry.status || 'pending'}</span>
              </div>
              <div className="farmer-enquiry-details">
                <div><span>Crop requested</span><strong>{enquiry.crop_name}</strong></div>
                <div><span>Requested quantity</span><strong>{enquiry.quantity} {enquiry.unit}</strong></div>
                <div><span>Buyer offer</span><strong>{money(enquiry.proposed_price)}{enquiry.proposed_price != null && <small> / {enquiry.unit}</small>}</strong></div>
              </div>
              {enquiry.message && <blockquote className="farmer-enquiry-message">“{enquiry.message}”</blockquote>}
              {enquiry.status === 'pending' && (
                <div className="farmer-enquiry-actions">
                  <button className="farmer-button farmer-button-primary" type="button" onClick={() => updateStatus(enquiry, 'accepted')} disabled={updating === String(enquiry.id)}><Check size={16} /> Accept enquiry</button>
                  <button className="farmer-button farmer-button-secondary farmer-reject-button" type="button" onClick={() => updateStatus(enquiry, 'rejected')} disabled={updating === String(enquiry.id)}><X size={16} /> Reject</button>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <FarmerEmpty title="No buyer enquiries yet" description="Buyer requests for your listings will appear here. Keep your crop details and availability current." />
      )}
    </div>
  )
}
