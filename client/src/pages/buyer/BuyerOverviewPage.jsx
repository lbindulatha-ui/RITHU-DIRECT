import { useEffect, useState } from 'react'
import { ArrowRight, Bell, CheckCircle2, Clock3, MapPin, ShoppingBag, Wheat } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../../api'
import { BuyerEmpty, BuyerLoading, BuyerNotice, BuyerPageHeader, BuyerStatCard } from '../../components/buyer/BuyerUI'
import { getBuyerDashboardStats, getRecentBuyerActivity } from '../../buyerDashboardUtils'

function dateLabel(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export default function BuyerOverviewPage() {
  const [data, setData] = useState({ profile: null, crops: [], enquiries: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadDashboard() {
    setLoading(true)
    setError('')
    try {
      const [profileResult, cropsResult, enquiriesResult] = await Promise.all([
        api.getBuyerProfile(),
        api.getCrops(),
        api.getEnquiries()
      ])
      setData({
        profile: profileResult.profile,
        crops: cropsResult.crops || [],
        enquiries: enquiriesResult.enquiries || []
      })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  const stats = getBuyerDashboardStats(data.crops, data.enquiries)
  const activity = getRecentBuyerActivity(data.crops, data.enquiries)

  return (
    <div className="buyer-page">
      <BuyerPageHeader
        eyebrow="BUYER MARKET WORKSPACE"
        title={`Welcome back, ${data.profile?.contact_person?.split(' ')[0] || data.profile?.name?.split(' ')[0] || 'Buyer'}`}
        description="Discover verified active listings, compare farm produce, and manage your purchase conversations."
        actions={<Link className="buyer-button buyer-button-primary" to="/buyer/crops"><Wheat size={17} /> Browse crops</Link>}
      />
      {loading ? <BuyerLoading label="Loading your buyer workspace…" /> : (
        <>
          <BuyerNotice>{error}</BuyerNotice>
          {error && <button className="buyer-button buyer-button-secondary" type="button" onClick={loadDashboard}>Try again</button>}
          <section className="buyer-welcome-card">
            <div><span className="buyer-eyebrow">BUYER PROFILE</span><h2>{data.profile?.organization_name || data.profile?.name || 'Your buyer account'}</h2><p><MapPin size={15} />{data.profile?.address || 'Add your organization address in your profile'}</p></div>
            <div><span className="buyer-account-status"><i /> Buyer account active</span><Link to="/buyer/profile">View profile <ArrowRight size={15} /></Link></div>
            <span className="buyer-welcome-decoration"><ShoppingBag size={96} /></span>
          </section>
          <section className="buyer-stats-grid" aria-label="Buyer statistics">
            <BuyerStatCard icon={Wheat} label="Available crop listings" value={stats.availableCrops} hint="Active marketplace listings" />
            <BuyerStatCard icon={ShoppingBag} label="My enquiries" value={stats.totalEnquiries} hint="All purchase requests" tone="blue" />
            <BuyerStatCard icon={Clock3} label="Pending enquiries" value={stats.pendingEnquiries} hint="Awaiting farmer response" tone="amber" />
            <BuyerStatCard icon={CheckCircle2} label="Accepted enquiries" value={stats.acceptedEnquiries} hint="Farmer accepted requests" tone="lime" />
          </section>
          <section className="buyer-overview-grid">
            <article className="buyer-panel">
              <div className="buyer-panel-heading"><div><span className="buyer-eyebrow">LATEST UPDATES</span><h2>Recent activity</h2></div><Link to="/buyer/enquiries">All enquiries <ArrowRight size={15} /></Link></div>
              {activity.length ? (
                <ul className="buyer-activity-list">{activity.map((item) => (
                  <li key={item.id}>
                    <span className={`buyer-activity-icon ${item.type}`}>{item.type === 'crop' ? <Wheat size={17} /> : <Bell size={17} />}</span>
                    <span><strong>{item.title}</strong><small>{item.detail}</small></span>
                    <time>{dateLabel(item.date)}</time>
                  </li>
                ))}</ul>
              ) : (
                <BuyerEmpty title="Your activity will appear here" description="Browse crops or send a purchase enquiry to begin." />
              )}
            </article>
            <article className="buyer-panel">
              <div className="buyer-panel-heading"><div><span className="buyer-eyebrow">FRESH LISTINGS</span><h2>Recently available</h2></div><Link to="/buyer/crops">View all <ArrowRight size={15} /></Link></div>
              {data.crops.length ? (
                <div className="buyer-mini-crop-list">{data.crops.slice(0, 4).map((crop) => (
                  <Link to={`/buyer/crops/${crop.id}`} key={crop.id}>
                    <span><Wheat size={18} /></span>
                    <span><strong>{crop.crop_name}</strong><small>{crop.quantity} {crop.unit} · {crop.district}</small></span>
                    <b>₹{Number(crop.expected_price).toLocaleString('en-IN')}</b>
                  </Link>
                ))}</div>
              ) : (
                <BuyerEmpty title="No active crop listings" description="New verified listings will appear here when farmers publish them." />
              )}
            </article>
          </section>
        </>
      )}
    </div>
  )
}
