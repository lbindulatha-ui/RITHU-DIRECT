import { useEffect, useMemo, useState } from 'react'
import { ChartNoAxesCombined, Info, RefreshCw } from 'lucide-react'
import { api } from '../../api'
import { BuyerEmpty, BuyerLoading, BuyerNotice, BuyerPageHeader } from '../../components/buyer/BuyerUI'

function money(value) {
  const amount = Number(value)
  return Number.isFinite(amount) ? `₹${amount.toLocaleString('en-IN')}` : 'Rate unavailable'
}

export default function BuyerMarketPage() {
  const [prices, setPrices] = useState([])
  const [demo, setDemo] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [crop, setCrop] = useState('')
  const [district, setDistrict] = useState('')

  async function loadPrices(nextFilters = {}) {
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
    loadPrices()
  }, [])

  const sorted = useMemo(() => [...prices].sort((left, right) => Number(right.price_per_unit) - Number(left.price_per_unit)), [prices])
  const max = Math.max(1, ...sorted.map((item) => Number(item.price_per_unit) || 0))

  function applyFilters(event) {
    event.preventDefault()
    loadPrices({ crop: crop.trim(), district: district.trim() })
  }

  return (
    <div className="buyer-page">
      <BuyerPageHeader eyebrow="MARKET INTELLIGENCE" title="Market prices" description="Compare government and private market rates returned by the RYTHU DIRECT API." actions={<button className="buyer-button buyer-button-secondary" type="button" onClick={() => loadPrices()} disabled={loading}><RefreshCw size={15} /> Refresh</button>} />
      {demo && <div className="buyer-demo-banner"><Info size={17} /><span><strong>Demonstration rates</strong> — these are sample values returned because verified market-price records are unavailable. They are not live prices.</span></div>}
      <BuyerNotice>{error}</BuyerNotice>
      <form className="buyer-price-filters" onSubmit={applyFilters}>
        <label><span>Crop</span><input value={crop} onChange={(event) => setCrop(event.target.value)} placeholder="Any crop" /></label>
        <label><span>District</span><input value={district} onChange={(event) => setDistrict(event.target.value)} placeholder="Any district" /></label>
        <button className="buyer-button buyer-button-primary" type="submit">Compare rates</button>
      </form>
      {loading ? <BuyerLoading label="Loading market rates…" /> : prices.length ? (
        <>
          <section className="buyer-panel buyer-price-chart-panel">
            <div className="buyer-panel-heading"><div><span className="buyer-eyebrow">CROP-WISE COMPARISON</span><h2>Rate chart</h2></div><ChartNoAxesCombined size={20} /></div>
            <p>Bars are scaled to the highest rate in the current result.</p>
            <div className="buyer-price-chart">{sorted.map((price, index) => (
              <div className="buyer-price-row" key={`${price.crop_name}-${price.district}-${price.rate_type}-${index}`}>
                <span><strong>{price.crop_name}</strong><small>{price.district} · {price.rate_type}</small></span>
                <div><i style={{ width: `${Math.max(3, (Number(price.price_per_unit) / max) * 100)}%` }} /></div>
                <b>{money(price.price_per_unit)}<small> / {price.unit}</small></b>
              </div>
            ))}</div>
          </section>
          <section className="buyer-panel">
            <div className="buyer-panel-heading"><div><span className="buyer-eyebrow">DISTRICT-WISE DETAILS</span><h2>Government and private rates</h2></div></div>
            <div className="buyer-table-scroll"><table className="buyer-table"><thead><tr><th>Crop</th><th>District</th><th>Market</th><th>Rate</th><th>Date</th><th>Source</th></tr></thead><tbody>{prices.map((price, index) => (
              <tr key={`${price.crop_name}-${price.district}-${price.rate_type}-${index}`}><td>{price.crop_name}</td><td>{price.district}</td><td><span className={`buyer-market-tag ${price.rate_type}`}>{price.rate_type}</span></td><td>{money(price.price_per_unit)} / {price.unit}</td><td>{price.price_date ? new Date(price.price_date).toLocaleDateString() : '—'}</td><td>{price.source || (demo ? 'Demonstration data' : 'Source not provided')}</td></tr>
            ))}</tbody></table></div>
          </section>
        </>
      ) : <BuyerEmpty title="No market rates match" description="Try removing a crop or district filter. Only API-returned data is shown." />}
    </div>
  )
}
