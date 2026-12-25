import { useEffect, useState } from 'react'
import { api } from '../../api'
import { AdminEmpty, AdminLoading, AdminNotice, AdminPageHeader } from '../../components/admin/AdminUI'

const statuses = ['pending', 'accepted', 'rejected', 'contacted', 'cancelled', 'completed']

function dateLabel(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString()
}

export default function AdminEnquiriesPage() {
  const [enquiries, setEnquiries] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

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

  async function updateStatus(enquiry, status) {
    setUpdating(String(enquiry.id))
    setError('')
    setSuccess('')
    try {
      const result = await api.updateEnquiry(enquiry.id, status)
      setEnquiries((current) => current.map((item) => item.id === enquiry.id ? { ...item, ...result.enquiry } : item))
      setSuccess(`Enquiry #${enquiry.id} updated to ${status}.`)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setUpdating('')
    }
  }

  return (
    <div className="admin-page">
      <AdminPageHeader eyebrow="ENQUIRY MODERATION" title="Buyer enquiries" description="Review all purchase enquiries and update their status through the existing admin-authorized operation." />
      <AdminNotice>{error}</AdminNotice>
      <AdminNotice type="success">{success}</AdminNotice>
      {loading ? <AdminLoading label="Loading enquiry records…" /> : enquiries.length ? (
        <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Buyer</th><th>Farmer</th><th>Crop</th><th>Quantity</th><th>Offered price</th><th>Date</th><th>Status</th><th>Moderation</th></tr></thead><tbody>{enquiries.map((enquiry) => (
          <tr key={enquiry.id}>
            <td>{enquiry.buyer_name}</td><td>{enquiry.farmer_name}</td><td>{enquiry.crop_name}</td>
            <td>{enquiry.quantity} {enquiry.unit}</td><td>{enquiry.proposed_price == null ? 'No offer' : `₹${Number(enquiry.proposed_price).toLocaleString('en-IN')} / ${enquiry.unit}`}</td>
            <td>{dateLabel(enquiry.created_at)}</td><td><span className={`admin-enquiry-status ${enquiry.status}`}>{enquiry.status}</span></td>
            <td><select className="admin-status-select" value={enquiry.status} disabled={updating === String(enquiry.id)} onChange={(event) => updateStatus(enquiry, event.target.value)}>{statuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></td>
          </tr>
        ))}</tbody></table></div>
      ) : <AdminEmpty title="No enquiries" description="Buyer-farmer enquiries will appear here when records are available." />}
    </div>
  )
}
