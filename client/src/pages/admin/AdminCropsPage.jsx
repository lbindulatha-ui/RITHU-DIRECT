import { useEffect, useMemo, useState } from 'react'
import { Check, Search, Wheat, X } from 'lucide-react'
import { api } from '../../api'
import { AdminEmpty, AdminLoading, AdminNotice, AdminPageHeader } from '../../components/admin/AdminUI'
import { filterAdminCrops } from '../../adminDashboardUtils'

function dateLabel(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString()
}

export default function AdminCropsPage() {
  const [crops, setCrops] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState('')
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [filters, setFilters] = useState({ search: '', district: '', status: 'all' })

  async function loadCrops() {
    setLoading(true)
    setError('')
    try {
      const result = await api.getAdminCrops()
      setCrops(result.crops || [])
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCrops()
  }, [])

  const visibleCrops = useMemo(() => filterAdminCrops(crops, filters), [crops, filters])

  function changeFilter(event) {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function updateStatus(crop, status) {
    setUpdating(`${crop.id}-${status}`)
    setError('')
    setSuccess('')
    try {
      const result = await api.updateAdminCropStatus(crop.id, status)
      setCrops((current) => current.map((item) => item.id === crop.id ? { ...item, ...result.crop } : item))
      setSuccess(`${crop.crop_name} listing is now ${status}.`)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setUpdating('')
    }
  }

  return (
    <div className="admin-page">
      <AdminPageHeader eyebrow="LISTING MODERATION" title="Crop listings" description="Review all farmer listings, inspect details, and approve or reject them through the existing admin API." />
      <AdminNotice>{error}</AdminNotice>
      <AdminNotice type="success">{success}</AdminNotice>
      <div className="admin-filter-bar">
        <label><Search size={16} /><input name="search" value={filters.search} onChange={changeFilter} placeholder="Search crop, variety, farmer, quality" /></label>
        <input name="district" value={filters.district} onChange={changeFilter} placeholder="District" />
        <select name="status" value={filters.status} onChange={changeFilter}><option value="all">All statuses</option><option value="pending">Pending</option><option value="active">Active</option><option value="rejected">Rejected</option></select>
      </div>
      {loading ? <AdminLoading label="Loading crop listings…" /> : visibleCrops.length ? (
        <div className="admin-crop-grid">{visibleCrops.map((crop) => (
          <article className="admin-crop-card" key={crop.id}>
            <div className="admin-crop-image">{crop.images?.[0] ? <img src={crop.images[0]} alt={crop.crop_name} loading="lazy" /> : <Wheat size={38} />}<span className={`admin-crop-status ${crop.status}`}>{crop.status}</span></div>
            <div className="admin-crop-body">
              <h2>{crop.crop_name}</h2>
              <p>{crop.variety || 'Variety not stated'} · {crop.quality_grade}</p>
              <dl><div><dt>Farmer</dt><dd>{crop.farmer_name}</dd></div><div><dt>Available</dt><dd>{crop.quantity} {crop.unit}</dd></div><div><dt>Expected price</dt><dd>₹{Number(crop.expected_price).toLocaleString('en-IN')} / {crop.unit}</dd></div><div><dt>Location</dt><dd>{crop.village}, {crop.district}</dd></div></dl>
              <div className="admin-crop-actions">
                <button className="admin-button admin-button-secondary" type="button" onClick={() => setSelected(crop)}>View details</button>
                {crop.status !== 'active' && <button className="admin-icon-button approve" type="button" aria-label={`Approve ${crop.crop_name}`} disabled={updating.startsWith(`${crop.id}-`)} onClick={() => updateStatus(crop, 'active')}><Check size={16} /></button>}
                {crop.status !== 'rejected' && <button className="admin-icon-button reject" type="button" aria-label={`Reject ${crop.crop_name}`} disabled={updating.startsWith(`${crop.id}-`)} onClick={() => updateStatus(crop, 'rejected')}><X size={16} /></button>}
              </div>
            </div>
          </article>
        ))}</div>
      ) : <AdminEmpty title="No crop listings match" description="Try another search, district, or status filter." />}
      {selected && (
        <div className="admin-modal-backdrop" role="presentation" onMouseDown={() => setSelected(null)}>
          <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="crop-detail-title" onMouseDown={(event) => event.stopPropagation()}>
            <button className="admin-modal-close" type="button" aria-label="Close crop details" onClick={() => setSelected(null)}><X size={18} /></button>
            <span className="admin-eyebrow">CROP LISTING DETAILS</span><h2 id="crop-detail-title">{selected.crop_name}</h2>
            <dl className="admin-detail-grid">
              <div><dt>Farmer</dt><dd>{selected.farmer_name}</dd></div><div><dt>Variety</dt><dd>{selected.variety || 'Not stated'}</dd></div>
              <div><dt>Quantity</dt><dd>{selected.quantity} {selected.unit}</dd></div><div><dt>Quality</dt><dd>{selected.quality_grade}</dd></div>
              <div><dt>Expected price</dt><dd>₹{Number(selected.expected_price).toLocaleString('en-IN')} / {selected.unit}</dd></div><div><dt>Harvest season</dt><dd>{selected.harvest_season}</dd></div>
              <div><dt>Harvest date</dt><dd>{dateLabel(selected.harvest_date)}</dd></div><div><dt>Status</dt><dd>{selected.status}</dd></div>
              <div><dt>Location</dt><dd>{[selected.village, selected.mandal, selected.district].filter(Boolean).join(', ')}</dd></div><div><dt>Created</dt><dd>{dateLabel(selected.created_at)}</dd></div>
            </dl>
            <p className="admin-detail-description">{selected.description || 'No listing description was provided.'}</p>
          </section>
        </div>
      )}
    </div>
  )
}
