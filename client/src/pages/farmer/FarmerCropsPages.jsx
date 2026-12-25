import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ImagePlus, Pencil, Plus, Search, Trash2, Wheat } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../api'
import { CropStatus, FarmerEmpty, FarmerLoading, FarmerNotice, FarmerPageHeader } from '../../components/farmer/FarmerUI'
import { filterFarmerCrops } from '../../farmerDashboardUtils'

const initialCrop = {
  cropName: '',
  variety: '',
  quantity: '',
  unit: 'quintal',
  qualityGrade: '',
  expectedPrice: '',
  harvestSeason: '',
  harvestDate: '',
  village: '',
  mandal: '',
  district: 'Alluri Sitharama Raju',
  imageUrl: '',
  description: ''
}

const cropFields = [
  { name: 'cropName', label: 'Crop name', required: true, placeholder: 'e.g. Paddy, Turmeric' },
  { name: 'variety', label: 'Crop variety', placeholder: 'Add the variety, if known' },
  { name: 'quantity', label: 'Available quantity', type: 'number', required: true, min: '0.01', step: 'any' },
  { name: 'expectedPrice', label: 'Expected price (₹ per unit)', type: 'number', required: true, min: '0.01', step: 'any' },
  { name: 'qualityGrade', label: 'Quality grade', required: true, placeholder: 'e.g. Grade A' },
  { name: 'harvestSeason', label: 'Harvest season', required: true, placeholder: 'e.g. Kharif 2026' },
  { name: 'harvestDate', label: 'Harvest date', type: 'date', required: true },
  { name: 'village', label: 'Village', required: true },
  { name: 'mandal', label: 'Mandal', required: true },
  { name: 'district', label: 'District', required: true }
]

function cropToForm(crop) {
  return {
    cropName: crop.crop_name || '',
    variety: crop.variety || '',
    quantity: crop.quantity ?? '',
    unit: crop.unit || 'quintal',
    qualityGrade: crop.quality_grade || '',
    expectedPrice: crop.expected_price ?? '',
    harvestSeason: crop.harvest_season || '',
    harvestDate: crop.harvest_date ? String(crop.harvest_date).slice(0, 10) : '',
    village: crop.village || '',
    mandal: crop.mandal || '',
    district: crop.district || 'Alluri Sitharama Raju',
    imageUrl: crop.images?.[0] || '',
    description: crop.description || ''
  }
}

export function FarmerCropsPage() {
  const [crops, setCrops] = useState([])
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState('')
  const [error, setError] = useState('')

  async function loadCrops() {
    setError('')
    setLoading(true)
    try {
      const result = await api.getMyCrops()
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

  const filteredCrops = useMemo(() => filterFarmerCrops(crops, { search, status }), [crops, search, status])

  async function removeCrop(crop) {
    if (!window.confirm(`Delete your ${crop.crop_name} listing? This cannot be undone.`)) return
    setDeleting(String(crop.id))
    setError('')
    try {
      await api.deleteCrop(crop.id)
      setCrops((current) => current.filter((item) => item.id !== crop.id))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setDeleting('')
    }
  }

  return (
    <div className="farmer-page">
      <FarmerPageHeader
        eyebrow="CROP INVENTORY"
        title="My crops"
        description="Manage your listings and keep availability up to date."
        actions={<Link className="farmer-button farmer-button-primary" to="/farmer/crops/new"><Plus size={17} /> Add new crop</Link>}
      />
      <FarmerNotice>{error}</FarmerNotice>
      <div className="farmer-filter-bar">
        <label className="farmer-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search crops, variety, district" aria-label="Search crop listings" /></label>
        <label className="farmer-select-wrap"><span className="sr-only">Filter by listing status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="pending">Pending</option><option value="rejected">Rejected</option><option value="sold">Sold</option></select></label>
      </div>
      {loading ? <FarmerLoading label="Loading your listings…" /> : filteredCrops.length ? (
        <div className="farmer-crop-grid">
          {filteredCrops.map((crop) => (
            <article className="farmer-crop-card" key={crop.id}>
              <div className="farmer-crop-image">
                {crop.images?.[0] ? <img src={crop.images[0]} alt={crop.crop_name} loading="lazy" /> : <span><Wheat size={34} /></span>}
                <CropStatus status={crop.status} />
              </div>
              <div className="farmer-crop-body">
                <div className="farmer-crop-title"><div><h2>{crop.crop_name}</h2><p>{crop.variety || crop.quality_grade || 'Crop listing'}</p></div><strong>₹{Number(crop.expected_price).toLocaleString('en-IN')}<small> / {crop.unit}</small></strong></div>
                <p className="farmer-crop-meta">{crop.quantity} {crop.unit} available · {crop.village}, {crop.district}</p>
                {crop.description && <p className="farmer-crop-description">{crop.description}</p>}
                <div className="farmer-card-actions">
                  <Link className="farmer-button farmer-button-secondary" to={`/farmer/crops/${crop.id}/edit`}><Pencil size={15} /> Edit listing</Link>
                  <button className="farmer-icon-button farmer-delete-button" type="button" onClick={() => removeCrop(crop)} disabled={deleting === String(crop.id)} aria-label={`Delete ${crop.crop_name} listing`} title="Delete listing"><Trash2 size={17} /></button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <FarmerEmpty
          title={crops.length ? 'No matching listings' : 'Your crop space is ready'}
          description={crops.length ? 'Try another search or status filter.' : 'Add your first listing to help buyers find your produce.'}
          action={!crops.length && <Link className="farmer-button farmer-button-primary" to="/farmer/crops/new"><Plus size={16} /> Add a crop</Link>}
        />
      )}
    </div>
  )
}

export function FarmerCropFormPage() {
  const { cropId } = useParams()
  const editing = Boolean(cropId)
  const navigate = useNavigate()
  const [form, setForm] = useState(initialCrop)
  const [loading, setLoading] = useState(editing)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  useEffect(() => {
    if (!editing) {
      api.getFarmerProfile()
        .then(({ profile }) => setForm((current) => ({
          ...current,
          village: profile?.village || '',
          mandal: profile?.mandal || '',
          district: profile?.district || 'Alluri Sitharama Raju'
        })))
        .catch((requestError) => setError(requestError.message))
      return
    }

    let active = true
    api.getMyCrops()
      .then(({ crops }) => {
        const crop = (crops || []).find((item) => String(item.id) === cropId)
        if (!crop) {
          setError('Crop listing not found or you do not have access to it.')
          return
        }
        if (active) setForm(cropToForm(crop))
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [cropId, editing])

  function changeField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => ({ ...current, [name]: '' }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    const nextErrors = {}
    if (Number(form.quantity) <= 0) nextErrors.quantity = 'Enter a quantity greater than zero'
    if (Number(form.expectedPrice) <= 0) nextErrors.expectedPrice = 'Enter a price greater than zero'
    if (form.imageUrl) {
      try {
        const image = new URL(form.imageUrl)
        if (!['http:', 'https:'].includes(image.protocol)) nextErrors.imageUrl = 'Use a public http or https image link'
      } catch {
        nextErrors.imageUrl = 'Enter a valid image URL'
      }
    }
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const payload = {
      cropName: form.cropName.trim(),
      variety: form.variety.trim(),
      quantity: Number(form.quantity),
      unit: form.unit,
      qualityGrade: form.qualityGrade.trim(),
      expectedPrice: Number(form.expectedPrice),
      harvestSeason: form.harvestSeason.trim(),
      harvestDate: form.harvestDate,
      village: form.village.trim(),
      mandal: form.mandal.trim(),
      district: form.district.trim(),
      imageUrls: form.imageUrl.trim() ? [form.imageUrl.trim()] : [],
      description: form.description.trim()
    }
    setSaving(true)
    try {
      if (editing) await api.updateCrop(cropId, payload)
      else await api.createCrop(payload)
      navigate('/farmer/crops', { state: { notice: editing ? 'Crop listing updated.' : 'Crop listing created.' } })
    } catch (requestError) {
      setError(requestError.message)
      setFieldErrors(requestError.errors || {})
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <FarmerLoading label="Loading crop listing…" />

  return (
    <div className="farmer-page">
      <FarmerPageHeader
        eyebrow={editing ? 'UPDATE INVENTORY' : 'NEW LISTING'}
        title={editing ? 'Edit crop listing' : 'List a new crop'}
        description={editing ? 'Update the details buyers see in the marketplace.' : 'Share accurate crop and harvest details with potential buyers.'}
        actions={<Link className="farmer-button farmer-button-secondary" to="/farmer/crops"><ArrowLeft size={16} /> Back to crops</Link>}
      />
      <FarmerNotice>{error}</FarmerNotice>
      <form className="farmer-form-card" onSubmit={submit}>
        <div className="farmer-form-section-heading"><span className="farmer-form-section-icon"><Wheat size={18} /></span><div><h2>Crop details</h2><p>Tell buyers what you have available.</p></div></div>
        <div className="farmer-form-grid">
          {cropFields.map(({ name, label, type = 'text', required, ...inputProps }) => (
            <label className={`farmer-field ${name === 'cropName' || name === 'variety' ? '' : ''}`} key={name}>
              <span>{label}{required && <i> *</i>}</span>
              <input name={name} type={type} required={required} value={form[name]} onChange={changeField} {...inputProps} />
              {fieldErrors[name] && <small className="farmer-field-error">{fieldErrors[name]}</small>}
            </label>
          ))}
          <label className="farmer-field">
            <span>Unit <i>*</i></span>
            <select name="unit" value={form.unit} onChange={changeField} required>
              <option value="kg">Kilograms (kg)</option><option value="quintal">Quintals</option><option value="ton">Metric tons</option>
            </select>
            {fieldErrors.unit && <small className="farmer-field-error">{fieldErrors.unit}</small>}
          </label>
          <label className="farmer-field farmer-field-wide">
            <span>Crop image URL</span>
            <div className="farmer-image-url-field"><ImagePlus size={17} /><input name="imageUrl" type="url" value={form.imageUrl} onChange={changeField} placeholder="https://example.com/your-crop.jpg" /></div>
            {fieldErrors.imageUrl && <small className="farmer-field-error">{fieldErrors.imageUrl}</small>}
            <small className="farmer-field-help">Direct image uploads are not supported by the current API. Use a public image URL.</small>
          </label>
          {form.imageUrl && <div className="farmer-image-preview"><img src={form.imageUrl} alt="Crop preview" onError={(event) => { event.currentTarget.hidden = true }} /></div>}
          <label className="farmer-field farmer-field-wide">
            <span>Description</span>
            <textarea name="description" rows="4" maxLength="2000" value={form.description} onChange={changeField} placeholder="Add helpful details about freshness, growing practices, or availability." />
          </label>
        </div>
        <div className="farmer-form-footer">
          <p>Review your quantity and expected price before publishing.</p>
          <button className="farmer-button farmer-button-primary" type="submit" disabled={saving}>{saving ? 'Saving listing…' : editing ? 'Save changes' : 'Publish crop listing'}</button>
        </div>
      </form>
    </div>
  )
}
