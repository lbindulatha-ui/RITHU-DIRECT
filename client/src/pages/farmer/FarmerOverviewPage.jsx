import { useEffect, useState } from 'react'
import { ArrowRight, Bell, ClipboardList, MapPin, Sprout, Wheat } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../../api'
import { CropStatus, FarmerEmpty, FarmerLoading, FarmerNotice, FarmerPageHeader, FarmerStatCard } from '../../components/farmer/FarmerUI'
import { getFarmerDashboardStats, getRecentFarmerActivity } from '../../farmerDashboardUtils'

function dateLabel(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export default function FarmerOverviewPage() {
  const location = useLocation()
  const [data, setData] = useState({ profile: null, crops: [], enquiries: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadDashboard() {
    setLoading(true)
    setError('')
    try {
      const [profileResult, cropsResult, enquiriesResult] = await Promise.all([
        api.getFarmerProfile(),
        api.getMyCrops(),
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

  const stats = getFarmerDashboardStats(data.crops, data.enquiries)
  const activity = getRecentFarmerActivity(data.crops, data.enquiries)
  const locationText = [data.profile?.village, data.profile?.mandal, data.profile?.district].filter(Boolean).join(', ')

  return (
    <div className="farmer-page">
      {location.state?.notice && <FarmerNotice type="success">{location.state.notice}</FarmerNotice>}
      <FarmerPageHeader
        eyebrow="YOUR FARM AT A GLANCE"
        title={`Welcome back, ${data.profile?.name?.split(' ')[0] || 'Farmer'}`}
        description="A clear view of your listings, market activity, and buyer conversations."
        actions={<Link className="farmer-button farmer-button-primary" to="/farmer/crops/new"><Sprout size={17} /> List a crop</Link>}
      />

      {loading ? <FarmerLoading label="Loading your farm overview…" /> : (
        <>
          <FarmerNotice>{error}</FarmerNotice>
          {error && <button className="farmer-button farmer-button-secondary farmer-retry" type="button" onClick={loadDashboard}>Try again</button>}

          <section className="farmer-welcome-card">
            <div className="farmer-welcome-copy">
              <span className="farmer-eyebrow">FARMER PROFILE</span>
              <h2>{data.profile?.name || 'Your farmer account'}</h2>
              <p><MapPin size={15} />{locationText || 'Add your village and district to complete your profile'}</p>
            </div>
            <div className="farmer-welcome-actions">
              <span className="farmer-account-status"><i /> Account active</span>
              <Link to="/farmer/profile">View profile <ArrowRight size={15} /></Link>
            </div>
            <span className="farmer-welcome-decoration"><Sprout size={94} /></span>
          </section>

          <section className="farmer-stats-grid" aria-label="Farm statistics">
            <FarmerStatCard icon={Wheat} label="Total crop listings" value={stats.totalCrops} hint="All your listings" />
            <FarmerStatCard icon={Sprout} label="Active listings" value={stats.activeListings} hint="Visible in the marketplace" tone="lime" />
            <FarmerStatCard icon={Bell} label="Pending enquiries" value={stats.pendingEnquiries} hint="Waiting for your response" tone="amber" />
            <FarmerStatCard icon={ClipboardList} label="Buyer enquiries" value={stats.totalEnquiries} hint="Received on your listings" tone="blue" />
          </section>

          <section className="farmer-overview-grid">
            <article className="farmer-panel farmer-activity-panel">
              <div className="farmer-panel-heading">
                <div><span className="farmer-eyebrow">LATEST UPDATES</span><h2>Recent activity</h2></div>
                <Link to="/farmer/enquiries" className="farmer-text-link">All enquiries <ArrowRight size={15} /></Link>
              </div>
              {activity.length ? (
                <ul className="farmer-activity-list">
                  {activity.map((item) => (
                    <li key={item.id}>
                      <span className={`farmer-activity-icon farmer-activity-${item.type}`}>{item.type === 'crop' ? <Wheat size={17} /> : <Bell size={17} />}</span>
                      <span className="farmer-activity-copy"><strong>{item.title}</strong><small>{item.detail}</small></span>
                      <time>{dateLabel(item.date)}</time>
                    </li>
                  ))}
                </ul>
              ) : (
                <FarmerEmpty
                  title="Your activity will appear here"
                  description="Create a crop listing or receive a buyer enquiry to get started."
                  action={<Link className="farmer-button farmer-button-secondary" to="/farmer/crops/new">Create a listing</Link>}
                />
              )}
            </article>
            <article className="farmer-panel farmer-crops-panel">
              <div className="farmer-panel-heading">
                <div><span className="farmer-eyebrow">YOUR INVENTORY</span><h2>Recent crop listings</h2></div>
                <Link to="/farmer/crops" className="farmer-text-link">View all <ArrowRight size={15} /></Link>
              </div>
              {data.crops.length ? (
                <div className="farmer-mini-crop-list">
                  {data.crops.slice(0, 4).map((crop) => (
                    <Link to={`/farmer/crops/${crop.id}/edit`} className="farmer-mini-crop" key={crop.id}>
                      <span className="farmer-mini-crop-icon"><Wheat size={18} /></span>
                      <span><strong>{crop.crop_name}</strong><small>{crop.quantity} {crop.unit} · {crop.district}</small></span>
                      <CropStatus status={crop.status} />
                    </Link>
                  ))}
                </div>
              ) : (
                <FarmerEmpty
                  title="No crop listings yet"
                  description="Add your first crop and make it discoverable to buyers."
                  action={<Link className="farmer-button farmer-button-primary" to="/farmer/crops/new">Add first crop</Link>}
                />
              )}
            </article>
          </section>
        </>
      )}
    </div>
  )
}
