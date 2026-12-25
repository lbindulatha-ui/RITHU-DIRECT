import { useEffect, useMemo, useState } from 'react'
import { ArrowDownUp, ChartNoAxesCombined, Info, RefreshCw } from 'lucide-react'
import { api } from '../../api'
import { FarmerEmpty, FarmerLoading, FarmerNotice, FarmerPageHeader } from '../../components/farmer/FarmerUI'

function formatRate(value) {
  const amount = Number(value)
  return Number.isFinite(amount) ? `₹${amount.toLocaleString('en-IN')}` : 'Rate unavailable'
}

export default function FarmerMarketPage() {
  const [prices, setPrices] = useState([])
  const [demo, setDemo] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [crop, setCrop] = useState('')
  const [district, setDistrict] = useState('')
  const [filters, setFilters] = useState({ crop: '', district: '' })

  async function loadPrices(nextFilters = filters) {
    setLoading(true)
    setError('')
    try {
      const result = await api.getMarketPrices(nextFilters)
      setPrices(result.prices || [])
      setDemo(Boolean(result.demo))
    } catch (requestError) {
      setError(requestError.message)
      setPrices([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPrices({ crop: '', district: '' })
  }, [])

  const chartPrices = useMemo(() => [...prices].sort((a, b) => Number(b.price_per_unit) - Number(a.price_per_unit)), [prices])
  const maxPrice = Math.max(1, ...chartPrices.map((price) => Number(price.price_per_unit) || 0))
  const districts = [...new Set(prices.map((price) => price.district).filter(Boolean))]

  function applyFilters(event) {
    event.preventDefault()
    const next = { crop: crop.trim(), district: district.trim() }
    setFilters(next)
    loadPrices(next)
  }

  return (
    <div className="farmer-page">
      <FarmerPageHeader
        eyebrow="MARKET INTELLIGENCE"
        title="Market prices"
        description="Compare the rates available in the RYTHU DIRECT market data."
        actions={<button className="farmer-button farmer-button-secondary" type="button" onClick={() => loadPrices()} disabled={loading}><RefreshCw size={16} /> Refresh rates</button>}
      />
      {demo && <div className="farmer-demo-banner"><Info size={17} /><span><strong>Demonstration rates</strong> — the API returned sample data because verified market-price records are not currently available. These are not live prices.</span></div>}
      <FarmerNotice>{error}</FarmerNotice>

      <form className="farmer-price-filters" onSubmit={applyFilters}>
        <label className="farmer-field"><span>Crop</span><input value={crop} onChange={(event) => setCrop(event.target.value)} placeholder="Any crop" /></label>
        <label className="farmer-field"><span>District</span><input value={district} onChange={(event) => setDistrict(event.target.value)} placeholder="Any district" /></label>
        <button className="farmer-button farmer-button-primary" type="submit"><ArrowDownUp size={16} /> Compare rates</button>
      </form>

      {loading ? <FarmerLoading label="Loading market rates…" /> : prices.length ? (
        <>
          <section className="farmer-panel farmer-price-panel">
            <div className="farmer-panel-heading">
              <div><span className="farmer-eyebrow">PRICE COMPARISON</span><h2>Rates by crop and market</h2></div>
              <span className="farmer-chart-icon"><ChartNoAxesCombined size={20} /></span>
            </div>
            <p className="farmer-panel-description">Bars are scaled to the highest rate in this result. Prices reflect the date and source shown below.</p>
            <div className="farmer-price-chart" role="list" aria-label="Market price comparison">
              {chartPrices.map((price, index) => {
                const width = Math.max(3, (Number(price.price_per_unit) / maxPrice) * 100)
                return (
                  <div className="farmer-price-row" role="listitem" key={`${price.crop_name}-${price.district}-${price.rate_type}-${price.price_date}-${index}`}>
                    <div className="farmer-price-name"><strong>{price.crop_name}</strong><small>{price.district} · {price.rate_type === 'government' ? 'Government' : 'Private'} market</small></div>
                    <div className="farmer-price-meter" aria-label={`${price.crop_name} rate ${formatRate(price.price_per_unit)} per ${price.unit}`}><span className={price.rate_type === 'government' ? 'farmer-meter-government' : 'farmer-meter-private'} style={{ width: `${width}%` }} /></div>
                    <strong className="farmer-price-value">{formatRate(price.price_per_unit)}<small> / {price.unit}</small></strong>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="farmer-panel farmer-price-table-panel">
            <div className="farmer-panel-heading"><div><span className="farmer-eyebrow">RATE DETAILS</span><h2>Sources &amp; districts</h2></div></div>
            {districts.length > 1 && <p className="farmer-panel-description">Comparisons include {districts.join(', ')}.</p>}
            <div className="farmer-table-scroll">
              <table className="farmer-table">
                <thead><tr><th>Crop</th><th>District</th><th>Market</th><th>Rate</th><th>Price date</th><th>Source</th></tr></thead>
                <tbody>{prices.map((price, index) => (
                  <tr key={`${price.crop_name}-${price.district}-${price.rate_type}-${price.price_date}-${index}`}>
                    <td>{price.crop_name}</td><td>{price.district}</td><td><span className={`farmer-market-tag ${price.rate_type}`}>{price.rate_type}</span></td>
                    <td>{formatRate(price.price_per_unit)} / {price.unit}</td><td>{price.price_date ? new Date(price.price_date).toLocaleDateString() : '—'}</td><td>{price.source || (demo ? 'Demonstration data' : 'Source not provided')}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <FarmerEmpty title="No rates match those filters" description="Try removing a crop or district filter. Market prices are shown only when the API returns data." />
      )}
    </div>
  )
}
