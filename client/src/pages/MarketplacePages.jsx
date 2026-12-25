import { useEffect, useState } from 'react'
import { ArrowRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../api'

function RequestState({ loading, error, empty }) {
  if (loading) return <p className="request-state">Loading verified marketplace data…</p>
  if (error) return <p className="request-state form-error" role="alert">{error}</p>
  if (empty) return <p className="request-state">No listings are available right now. Please check again later.</p>
  return null
}

export function CropMarketPage() {
  const [crops, setCrops] = useState([])
  const [filters, setFilters] = useState({ crop: '', district: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadCrops(nextFilters = filters) {
    setLoading(true)
    setError('')
    try {
      const result = await api.getCrops(nextFilters)
      setCrops(result.crops)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    api.getCrops()
      .then((result) => {
        if (active) setCrops(result.crops)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  function updateFilter(event) {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  function handleSearch(event) {
    event.preventDefault()
    loadCrops()
  }

  return (
    <main className="inner-page">
      <section className="page-hero">
        <div className="container">
          <span className="section-kicker">Direct from the farm</span>
          <h1>Explore the crop marketplace.</h1>
          <p>Browse active listings and connect with farmers across the region.</p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <form className="filter-form" onSubmit={handleSearch}>
            <label>Crop name<input name="crop" value={filters.crop} onChange={updateFilter} placeholder="e.g. Vari" /></label>
            <label>District<input name="district" value={filters.district} onChange={updateFilter} placeholder="Search district" /></label>
            <button className="button button-primary" type="submit">Search listings</button>
          </form>
          <RequestState loading={loading} error={error} empty={!crops.length} />
          {!loading && !error && crops.length > 0 && (
            <div className="listing-grid">
              {crops.map((crop) => (
                <article className="listing-card" key={crop.id}>
                  {crop.images?.[0] && <img src={crop.images[0]} alt={crop.crop_name} />}
                  <div className="listing-card-content">
                    <span className="status-pill">{crop.status}</span>
                    <h2>{crop.crop_name}</h2>
                    <p className="listing-meta"><MapPin size={16} /> {crop.village}, {crop.district}</p>
                    <p>{crop.quantity} {crop.unit} · {crop.quality_grade}</p>
                    <p className="listing-price">₹{Number(crop.expected_price).toLocaleString('en-IN')} <small>/ {crop.unit}</small></p>
                    <p>Farmer: {crop.farmer_name}</p>
                    <Link to="/login">Sign in to enquire <ArrowRight size={15} /></Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}

export function MarketRatesPage() {
  const [prices, setPrices] = useState([])
  const [demo, setDemo] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.getMarketPrices()
      .then((result) => {
        if (!active) return
        setPrices(result.prices)
        setDemo(result.demo)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  return (
    <main className="inner-page">
      <section className="page-hero">
        <div className="container">
          <span className="section-kicker">Market transparency</span>
          <h1>Government and market rates.</h1>
          <p>Check published rates and confirm the source before making a decision.</p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          {demo && <p className="demo-notice">These are sample rates, not verified live prices.</p>}
          <RequestState loading={loading} error={error} empty={!prices.length} />
          {!loading && !error && prices.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Crop</th><th>District</th><th>Rate type</th><th>Price</th><th>Date</th><th>Source</th></tr></thead>
                <tbody>
                  {prices.map((price) => (
                    <tr key={`${price.id || price.crop_name}-${price.district}`}>
                      <td>{price.crop_name}</td>
                      <td>{price.district}</td>
                      <td>{price.rate_type}</td>
                      <td>₹{Number(price.price_per_unit).toLocaleString('en-IN')} / {price.unit}</td>
                      <td>{new Date(price.price_date).toLocaleDateString('en-IN')}</td>
                      <td>{price.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
