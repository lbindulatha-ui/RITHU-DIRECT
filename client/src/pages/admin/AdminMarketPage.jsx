import { useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { api } from '../../api'
import { AdminEmpty, AdminLoading, AdminNotice, AdminPageHeader } from '../../components/admin/AdminUI'

const emptyForm = { cropName: '', district: '', rateType: 'government', pricePerUnit: '', unit: 'quintal', priceDate: '', source: '' }

export default function AdminMarketPage() {
  const [prices, setPrices] = useState([])
  const [demo, setDemo] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadPrices() {
    setLoading(true)
    setError('')
    try {
      const result = await api.getMarketPrices()
      setPrices(result.prices || [])
      setDemo(Boolean(result.demo))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPrices()
  }, [])

  const government = useMemo(() => prices.filter((price) => price.rate_type === 'government'), [prices])
  const privateRates = useMemo(() => prices.filter((price) => price.rate_type === 'private'), [prices])
  const maxPrice = Math.max(1, ...prices.map((price) => Number(price.price_per_unit) || 0))

  function changeField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setSuccess('')
  }

  function editPrice(price) {
    setEditingId(price.id)
    setForm({
      cropName: price.crop_name || '',
      district: price.district || '',
      rateType: price.rate_type || 'government',
      pricePerUnit: price.price_per_unit ?? '',
      unit: price.unit || 'quintal',
      priceDate: price.price_date ? String(price.price_date).slice(0, 10) : '',
      source: price.source || ''
    })
  }

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm)
  }

  async function savePrice(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    const payload = {
      cropName: form.cropName.trim(),
      district: form.district.trim(),
      rateType: form.rateType,
      pricePerUnit: Number(form.pricePerUnit),
      unit: form.unit,
      priceDate: form.priceDate,
      source: form.source.trim()
    }
    try {
      if (editingId) {
        const result = await api.updateAdminMarketPrice(editingId, payload)
        setPrices((current) => current.map((item) => item.id === editingId ? result.price : item))
        setSuccess('Verified market price updated.')
      } else {
        const result = await api.createAdminMarketPrice(payload)
        setPrices((current) => [result.price, ...current])
        setSuccess('Verified market price added.')
      }
      resetForm()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function deletePrice(price) {
    if (!window.confirm(`Delete the ${price.crop_name} market price for ${price.district}?`)) return
    setError('')
    setSuccess('')
    try {
      await api.deleteAdminMarketPrice(price.id)
      setPrices((current) => current.filter((item) => item.id !== price.id))
      setSuccess('Market price deleted.')
      if (editingId === price.id) resetForm()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="admin-page">
      <AdminPageHeader eyebrow="VERIFIED RATE MANAGEMENT" title="Market prices" description="Create, edit, and delete verified government/private market prices through the authorized admin API." />
      <AdminNotice>{error}</AdminNotice>
      <AdminNotice type="success">{success}</AdminNotice>
      {demo && <div className="admin-demo-banner">Demonstration rates are shown as demo data. They are not verified government or private market rates and cannot be edited or deleted here.</div>}
      <div className="admin-market-layout">
        <form className="admin-panel admin-market-form" onSubmit={savePrice}>
          <span className="admin-eyebrow">{editingId ? 'EDIT VERIFIED RATE' : 'ADD VERIFIED RATE'}</span>
          <h2>{editingId ? 'Update market price' : 'New market price'}</h2>
          <label><span>Crop name *</span><input name="cropName" value={form.cropName} onChange={changeField} required maxLength="150" /></label>
          <label><span>District *</span><input name="district" value={form.district} onChange={changeField} required maxLength="120" /></label>
          <label><span>Rate type *</span><select name="rateType" value={form.rateType} onChange={changeField} required><option value="government">Government</option><option value="private">Private market</option></select></label>
          <label><span>Price per unit *</span><input name="pricePerUnit" type="number" min="0.01" step="any" value={form.pricePerUnit} onChange={changeField} required /></label>
          <label><span>Unit *</span><select name="unit" value={form.unit} onChange={changeField} required><option value="kg">kg</option><option value="quintal">quintal</option><option value="ton">ton</option></select></label>
          <label><span>Effective date *</span><input name="priceDate" type="date" value={form.priceDate} onChange={changeField} required /></label>
          <label className="admin-field-wide"><span>Verified data source *</span><input name="source" value={form.source} onChange={changeField} required maxLength="255" placeholder="Official publication, agency, or verified source" /></label>
          <div className="admin-form-actions"><button className="admin-button admin-button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : <><Plus size={15} /> Add price</>}</button>{editingId && <button className="admin-button admin-button-secondary" type="button" onClick={resetForm}>Cancel edit</button>}</div>
          <small>All entries created through this page are marked verified (`is_demo=false`). Demo rates from the public API are never edited as verified records.</small>
        </form>
        <section className="admin-panel admin-market-results">
          <div className="admin-panel-heading"><div><span className="admin-eyebrow">CURRENT API DATA</span><h2>Government / private comparison</h2></div></div>
          {loading ? <AdminLoading label="Loading market prices…" /> : prices.length ? (
            <>
              <div className="admin-market-summary"><span><b>{government.length}</b> Government rates</span><span><b>{privateRates.length}</b> Private rates</span></div>
              <div className="admin-market-chart">{prices.map((price, index) => (
                <div key={`${price.crop_name}-${price.district}-${price.rate_type}-${index}`}><span><b>{price.crop_name}</b><small>{price.district} · {price.rate_type}</small></span><div><i style={{ width: `${Math.max(3, (Number(price.price_per_unit) / maxPrice) * 100)}%` }} /></div><strong>₹{Number(price.price_per_unit).toLocaleString('en-IN')} / {price.unit}</strong></div>
              ))}</div>
              <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Crop</th><th>District</th><th>Type</th><th>Rate</th><th>Effective date</th><th>Source</th><th>Actions</th></tr></thead><tbody>{prices.map((price) => (
                <tr key={price.id || `${price.crop_name}-${price.district}-${price.price_date}`}><td>{price.crop_name}</td><td>{price.district}</td><td><span className={`admin-market-tag ${price.rate_type}`}>{price.rate_type}</span></td><td>₹{Number(price.price_per_unit).toLocaleString('en-IN')} / {price.unit}</td><td>{price.price_date ? new Date(price.price_date).toLocaleDateString() : '—'}</td><td>{price.source}</td><td>{price.id ? <div className="admin-table-actions"><button type="button" title="Edit price" onClick={() => editPrice(price)}><Pencil size={15} /></button><button type="button" title="Delete price" onClick={() => deletePrice(price)}><Trash2 size={15} /></button></div> : <span className="admin-demo-tag">Demo</span>}</td></tr>
              ))}</tbody></table></div>
            </>
          ) : <AdminEmpty title="No market prices" description="Add a verified market price using the form." />}
        </section>
      </div>
    </div>
  )
}
