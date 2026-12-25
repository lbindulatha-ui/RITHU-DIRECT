import { useEffect, useState } from 'react'
import { CheckCircle2, Clock3, MessageSquareText, X } from 'lucide-react'
import { api } from '../../api'
import { BuyerEmpty, BuyerLoading, BuyerNotice, BuyerPageHeader, BuyerStatCard } from '../../components/buyer/BuyerUI'

function dateLabel(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString()
}

function money(value) {
  const amount = Number(value)
  return value == null || !Number.isFinite(amount) ? 'No offer entered' : `₹${amount.toLocaleString('en-IN')}`
}

export default function BuyerEnquiriesPage() {
  const [enquiries, setEnquiries] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState('')
  const [error, setError] = useState('')

  async function loadEnquiries() {
    setLoading(true)
    setError('')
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

  async function cancelEnquiry(enquiry) {
    if (!window.confirm(`Cancel your enquiry for ${enquiry.crop_name}?`)) return
    setUpdating(String(enquiry.id))
    setError('')
    try {
      const result = await api.updateEnquiry(enquiry.id, 'cancelled')
      setEnquiries((current) => current.map((item) => item.id === enquiry.id
        ? { ...item, ...result.enquiry, status: result.enquiry?.status || 'cancelled' }
        : item))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setUpdating('')
    }
  }

  const pending = enquiries.filter((item) => item.status === 'pending').length
  const accepted = enquiries.filter((item) => item.status === 'accepted').length

  return (
    <div className="buyer-page">
      <BuyerPageHeader eyebrow="PURCHASE CONVERSATIONS" title="My enquiries" description="Track crop requests sent to farmers and cancel an enquiry while it is still pending." />
      <BuyerNotice>{error}</BuyerNotice>
      {!loading && enquiries.length > 0 && (
        <div className="buyer-stats-grid buyer-enquiry-stats">
          <BuyerStatCard icon={Clock3} label="Pending" value={pending} hint="Awaiting farmer response" tone="amber" />
          <BuyerStatCard icon={CheckCircle2} label="Accepted" value={accepted} hint="Farmer accepted request" tone="lime" />
          <BuyerStatCard icon={MessageSquareText} label="Other" value={enquiries.length - pending - accepted} hint="Closed or cancelled" tone="blue" />
        </div>
      )}
      {loading ? <BuyerLoading label="Loading your purchase enquiries…" /> : enquiries.length ? (
        <div className="buyer-enquiry-list">{enquiries.map((enquiry) => (
          <article className="buyer-panel buyer-enquiry-card" key={enquiry.id}>
            <div className="buyer-enquiry-top">
              <div><span className="buyer-eyebrow">CROP REQUEST</span><h2>{enquiry.crop_name}</h2><small>{dateLabel(enquiry.created_at)}</small></div>
              <span className={`buyer-enquiry-status buyer-enquiry-${String(enquiry.status || 'pending').toLowerCase()}`}>{enquiry.status || 'pending'}</span>
            </div>
            <dl className="buyer-enquiry-facts">
              <div><dt>Quantity requested</dt><dd>{enquiry.quantity} {enquiry.unit}</dd></div>
              <div><dt>Offered price</dt><dd>{money(enquiry.proposed_price)}{enquiry.proposed_price != null && <small> / {enquiry.unit}</small>}</dd></div>
              <div><dt>Farmer</dt><dd>{enquiry.farmer_name || 'Farmer name unavailable'}</dd></div>
            </dl>
            {enquiry.message && <blockquote>“{enquiry.message}”</blockquote>}
            {enquiry.status === 'pending' && <button className="buyer-button buyer-button-secondary buyer-cancel-button" type="button" disabled={updating === String(enquiry.id)} onClick={() => cancelEnquiry(enquiry)}><X size={15} /> Cancel enquiry</button>}
          </article>
        ))}</div>
      ) : (
        <BuyerEmpty title="No purchase enquiries yet" description="Browse active crop listings and send your first purchase enquiry." />
      )}
    </div>
  )
}
