import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, MapPin, Search, Wheat } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../../api'
import { BuyerEmpty, BuyerLoading, BuyerNotice, BuyerPageHeader } from '../../components/buyer/BuyerUI'
import { filterAndSortCrops, uniqueFarmers } from '../../buyerDashboardUtils'

function money(value) {
  const amount = Number(value)
  return Number.isFinite(amount) ? `₹${amount.toLocaleString('en-IN')}` : 'Price unavailable'
}

function dateLabel(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString()
}

export function BuyerCropsPage() {
  const [searchParams] = useSearchParams()
  const [crops, setCrops] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({
    search: searchParams.get('farmer') || '',
    district: '',
    mandal: '',
    quality: '',
    minPrice: '',
    maxPrice: '',
    minQuantity: '',
    sort: 'latest'
  })

  async function loadCrops() {
    setLoading(true)
    setError('')
    try {
      const result = await api.getCrops()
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

  const visibleCrops = useMemo(() => filterAndSortCrops(crops, filters), [crops, filters])
  const qualities = [...new Set(crops.map((crop) => crop.quality_grade).filter(Boolean))]

  function changeFilter(event) {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  return (
    <div className="buyer-page">
      <BuyerPageHeader eyebrow="CROP MARKETPLACE" title="Browse active crops" description="Discover farm produce from active listings. Filter the available data, compare details, and send a purchase enquiry." />
      <BuyerNotice>{error}</BuyerNotice>
      <form className="buyer-filter-panel" onSubmit={(event) => event.preventDefault()}>
        <label><Search size={16} /><input name="search" value={filters.search} onChange={changeFilter} placeholder="Search crop, variety, farmer" /></label>
        <label><span>District</span><input name="district" value={filters.district} onChange={changeFilter} placeholder="Any district" /></label>
        <label><span>Mandal</span><input name="mandal" value={filters.mandal} onChange={changeFilter} placeholder="Any mandal" /></label>
        <label><span>Quality</span><select name="quality" value={filters.quality} onChange={changeFilter}><option value="">All grades</option>{qualities.map((quality) => <option key={quality} value={quality}>{quality}</option>)}</select></label>
        <label><span>Min price</span><input name="minPrice" type="number" min="0" value={filters.minPrice} onChange={changeFilter} /></label>
        <label><span>Max price</span><input name="maxPrice" type="number" min="0" value={filters.maxPrice} onChange={changeFilter} /></label>
        <label><span>Min quantity</span><input name="minQuantity" type="number" min="0" value={filters.minQuantity} onChange={changeFilter} /></label>
        <label><span>Sort</span><select name="sort" value={filters.sort} onChange={changeFilter}><option value="latest">Latest listing</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label>
      </form>
      {loading ? <BuyerLoading label="Loading active crop listings…" /> : visibleCrops.length ? (
        <div className="buyer-crop-grid">{visibleCrops.map((crop) => (
          <article className="buyer-crop-card" key={crop.id}>
            <div className="buyer-crop-image">{crop.images?.[0] ? <img src={crop.images[0]} alt={crop.crop_name} loading="lazy" /> : <Wheat size={38} />}<span>{crop.quality_grade || 'Quality not stated'}</span></div>
            <div className="buyer-crop-body">
              <div><h2>{crop.crop_name}</h2><p>{crop.variety || 'Variety not stated'}</p></div>
              <p className="buyer-crop-location"><MapPin size={14} />{crop.village}, {crop.district}</p>
              <div className="buyer-crop-facts"><span><small>Available</small><strong>{crop.quantity} {crop.unit}</strong></span><span><small>Expected price</small><strong>{money(crop.expected_price)} / {crop.unit}</strong></span></div>
              <p className="buyer-crop-farmer">Farmer: {crop.farmer_name || 'Farmer name unavailable'}</p>
              <Link className="buyer-button buyer-button-secondary" to={`/buyer/crops/${crop.id}`}>View details <ArrowRight size={15} /></Link>
            </div>
          </article>
        ))}</div>
      ) : (
        <BuyerEmpty title={crops.length ? 'No crops match your filters' : 'No active crop listings'} description={crops.length ? 'Remove one or more filters to broaden your search.' : 'Active farmer listings will appear here when available.'} />
      )}
    </div>
  )
}

export function BuyerFarmersPage() {
  const [crops, setCrops] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.getCrops()
      .then((result) => setCrops(result.crops || []))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  const farmers = uniqueFarmers(crops).filter((farmer) => {
    const query = search.trim().toLowerCase()
    return !query || [farmer.name, farmer.village, farmer.mandal, farmer.district].some((value) => String(value || '').toLowerCase().includes(query))
  })

  return (
    <div className="buyer-page">
      <BuyerPageHeader eyebrow="FARMER DIRECTORY" title="Search farmers" description="Find farmers with active crop listings. Private contact details are never shown here." />
      <BuyerNotice>{error}</BuyerNotice>
      <label className="buyer-search-bar"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search farmer, village, mandal or district" /></label>
      {loading ? <BuyerLoading label="Loading farmers with active listings…" /> : farmers.length ? (
        <div className="buyer-farmer-grid">{farmers.map((farmer) => (
          <article className="buyer-panel buyer-farmer-card" key={farmer.id || farmer.name}>
            <span className="buyer-farmer-avatar">{farmer.name?.slice(0, 1).toUpperCase() || 'F'}</span>
            <div><h2>{farmer.name || 'Farmer'}</h2><p><MapPin size={14} />{[farmer.village, farmer.mandal, farmer.district].filter(Boolean).join(', ')}</p><span>{farmer.cropCount} active crop listing{farmer.cropCount === 1 ? '' : 's'}</span></div>
            <Link className="buyer-button buyer-button-secondary" to={`/buyer/crops?farmer=${encodeURIComponent(farmer.name || '')}`}>View crops <ArrowRight size={15} /></Link>
          </article>
        ))}</div>
      ) : <BuyerEmpty title="No farmers match your search" description="Try a broader village, mandal, district, or farmer name." />}
    </div>
  )
}

export function BuyerCropDetailsPage() {
  const { cropId } = useParams()
  const navigate = useNavigate()
  const [crop, setCrop] = useState(null)
  const [enquiries, setEnquiries] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({ quantity: '', proposedPrice: '', message: '' })

  useEffect(() => {
    let active = true
    Promise.all([api.getCrop(cropId), api.getEnquiries()])
      .then(([cropResult, enquiryResult]) => {
        if (!active) return
        setCrop(cropResult.crop)
        setEnquiries(enquiryResult.enquiries || [])
        setForm((current) => ({ ...current, quantity: String(cropResult.crop?.quantity || ''), proposedPrice: String(cropResult.crop?.expected_price || '') }))
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [cropId])

  const duplicate = enquiries.find((item) => String(item.crop_id) === cropId && ['pending', 'accepted', 'contacted'].includes(item.status))

  function changeField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setError('')
    setSuccess('')
  }

  async function submitEnquiry(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (duplicate) {
      setError('You already have an active enquiry for this crop. Review it in My Enquiries.')
      return
    }
    if (Number(form.quantity) <= 0 || Number(form.proposedPrice) <= 0 || !form.message.trim()) {
      setError('Enter a quantity, offered price, and message.')
      return
    }
    setSubmitting(true)
    try {
      await api.createEnquiry({
        cropId: Number(cropId),
        quantity: Number(form.quantity),
        unit: crop.unit,
        proposedPrice: Number(form.proposedPrice),
        message: form.message.trim()
      })
      setSuccess('Purchase enquiry sent successfully.')
      setTimeout(() => navigate('/buyer/enquiries'), 900)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <BuyerLoading label="Loading crop details…" />
  if (!crop || crop.status !== 'active') return <BuyerEmpty title="Crop listing unavailable" description="This listing may have been removed or is no longer active." action={<Link className="buyer-button buyer-button-secondary" to="/buyer/crops"><ArrowLeft size={15} /> Back to crops</Link>} />

  return (
    <div className="buyer-page">
      <BuyerPageHeader eyebrow="CROP DETAILS" title={crop.crop_name} description={`${crop.variety || 'Crop listing'} · ${crop.district}`} actions={<Link className="buyer-button buyer-button-secondary" to="/buyer/crops"><ArrowLeft size={15} /> Back to crops</Link>} />
      <BuyerNotice>{error}</BuyerNotice>
      <BuyerNotice type="success">{success}</BuyerNotice>
      <div className="buyer-detail-layout">
        <article className="buyer-panel buyer-detail-main">
          <div className="buyer-detail-image">{crop.images?.[0] ? <img src={crop.images[0]} alt={crop.crop_name} /> : <Wheat size={70} />}</div>
          <div className="buyer-detail-copy">
            <h2>Crop information</h2>
            <p>{crop.description || 'No description was provided by the farmer.'}</p>
            <dl>
              <div><dt>Farmer</dt><dd>{crop.farmer_name || 'Not provided'}</dd></div>
              <div><dt>Location</dt><dd>{[crop.village, crop.mandal, crop.district].filter(Boolean).join(', ')}</dd></div>
              <div><dt>Available quantity</dt><dd>{crop.quantity} {crop.unit}</dd></div>
              <div><dt>Expected price</dt><dd>{money(crop.expected_price)} / {crop.unit}</dd></div>
              <div><dt>Quality</dt><dd>{crop.quality_grade || 'Not stated'}</dd></div>
              <div><dt>Harvest season</dt><dd>{crop.harvest_season || 'Not stated'}</dd></div>
              <div><dt>Harvest date</dt><dd>{dateLabel(crop.harvest_date)}</dd></div>
              <div><dt>Listing status</dt><dd>{crop.status || 'Unknown'}</dd></div>
            </dl>
          </div>
        </article>
        <form className="buyer-panel buyer-enquiry-form" onSubmit={submitEnquiry}>
          <span className="buyer-eyebrow">PURCHASE ENQUIRY</span><h2>Send to farmer</h2><p>Share the quantity you need, your offer, and a clear message.</p>
          {duplicate && <div className="buyer-inline-warning"><Check size={16} /> An active enquiry already exists for this crop.</div>}
          <label><span>Required quantity ({crop.unit})</span><input name="quantity" type="number" min="0.01" step="any" value={form.quantity} onChange={changeField} required /></label>
          <label><span>Offered price (₹ / {crop.unit})</span><input name="proposedPrice" type="number" min="0.01" step="any" value={form.proposedPrice} onChange={changeField} required /></label>
          <label><span>Message to farmer</span><textarea name="message" rows="5" maxLength="2000" value={form.message} onChange={changeField} placeholder="Introduce your organization and explain your purchase requirement." required /></label>
          <button className="buyer-button buyer-button-primary" type="submit" disabled={submitting || duplicate}>{submitting ? 'Sending enquiry…' : duplicate ? 'Enquiry already active' : 'Send purchase enquiry'}</button>
          <small>Farmer private mobile numbers and emails are not displayed.</small>
        </form>
      </div>
    </div>
  )
}
