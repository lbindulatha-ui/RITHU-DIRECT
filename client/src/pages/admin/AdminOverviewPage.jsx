import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, ClipboardList, ShieldCheck, UsersRound, Wheat } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../../api'
import { AdminEmpty, AdminLoading, AdminNotice, AdminPageHeader, AdminStatCard } from '../../components/admin/AdminUI'
import { adminDashboardStats, adminTrendSeries } from '../../adminDashboardUtils'

function TrendChart({ data, label }) {
  const max = Math.max(1, ...data.map((item) => Number(item.count) || 0))
  return (
    <div className="admin-trend-chart" aria-label={label}>
      {data.map((item) => (
        <div key={`${item.date}-${item.role || 'all'}`} title={`${item.date}: ${item.count}`}>
          <i style={{ height: `${Math.max(5, (Number(item.count) / max) * 100)}%` }} />
          <small>{item.date?.slice(5)}</small>
        </div>
      ))}
    </div>
  )
}

export default function AdminOverviewPage() {
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadDashboard() {
    setLoading(true)
    setError('')
    try {
      const result = await api.getAdminDashboard()
      setDashboard(result.dashboard)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  const stats = adminDashboardStats(dashboard)
  const farmerTrends = useMemo(() => adminTrendSeries(dashboard?.registration_trends || [], 'farmer'), [dashboard])
  const buyerTrends = useMemo(() => adminTrendSeries(dashboard?.registration_trends || [], 'buyer'), [dashboard])
  const cropTrends = useMemo(() => adminTrendSeries(dashboard?.crop_trends || []), [dashboard])

  return (
    <div className="admin-page">
      <AdminPageHeader eyebrow="ADMIN CONTROL CENTER" title="Platform overview" description="Live operational statistics from the authenticated RYTHU DIRECT backend." actions={<Link className="admin-button admin-button-primary" to="/admin/users"><UsersRound size={16} /> Manage users</Link>} />
      <AdminNotice>{error}</AdminNotice>
      {loading ? <AdminLoading label="Loading platform analytics…" /> : dashboard ? (
        <>
          <section className="admin-stats-grid">
            <AdminStatCard icon={UsersRound} label="Total farmers" value={stats.farmers} hint="Registered farmer accounts" />
            <AdminStatCard icon={UsersRound} label="Total buyers" value={stats.buyers} hint="Registered buyer accounts" tone="blue" />
            <AdminStatCard icon={Wheat} label="Crop listings" value={stats.crops} hint={`${stats.active_crops} active listings`} tone="lime" />
            <AdminStatCard icon={ShieldCheck} label="Pending verifications" value={stats.pending_farmer_verifications + stats.pending_buyer_verifications} hint={`${stats.pending_farmer_verifications} farmers · ${stats.pending_buyer_verifications} buyers`} tone="amber" />
            <AdminStatCard icon={ClipboardList} label="Total enquiries" value={stats.enquiries} hint="All buyer-farmer enquiries" tone="blue" />
            <AdminStatCard icon={CheckCircle2} label="Active crop listings" value={stats.active_crops} hint="Visible to buyers" tone="lime" />
          </section>
          <section className="admin-overview-grid">
            <article className="admin-panel">
              <div className="admin-panel-heading"><div><span className="admin-eyebrow">REGISTRATION TRENDS</span><h2>Farmer and buyer registrations</h2></div></div>
              <div className="admin-chart-legend"><span><i className="farmer" /> Farmers</span><span><i className="buyer" /> Buyers</span></div>
              {farmerTrends.length || buyerTrends.length ? (
                <div className="admin-dual-chart">
                  <TrendChart data={farmerTrends} label="Farmer registration trend" />
                  <TrendChart data={buyerTrends} label="Buyer registration trend" />
                </div>
              ) : <AdminEmpty title="No registration trend data" description="Registration activity will appear when records are available." />}
            </article>
            <article className="admin-panel">
              <div className="admin-panel-heading"><div><span className="admin-eyebrow">LISTING ACTIVITY</span><h2>Crop listing trend</h2></div></div>
              {cropTrends.length ? <TrendChart data={cropTrends} label="Crop listing trend" /> : <AdminEmpty title="No listing trend data" description="Crop listing activity will appear when records are available." />}
            </article>
          </section>
          <section className="admin-panel admin-district-panel">
            <div className="admin-panel-heading"><div><span className="admin-eyebrow">DISTRICT DISTRIBUTION</span><h2>Crop listings by district</h2></div></div>
            {dashboard.district_stats?.length ? (
              <div className="admin-district-bars">{dashboard.district_stats.map((item) => {
                const max = Math.max(1, ...dashboard.district_stats.map((row) => Number(row.count)))
                return <div key={item.district}><span>{item.district}</span><div><i style={{ width: `${Math.max(4, (Number(item.count) / max) * 100)}%` }} /></div><strong>{item.count}</strong></div>
              })}</div>
            ) : <AdminEmpty title="No district data" description="District statistics will appear when crop records are available." />}
          </section>
        </>
      ) : (
        <AdminEmpty title="Dashboard unavailable" description="The authenticated admin dashboard could not be loaded." action={<button className="admin-button admin-button-secondary" type="button" onClick={loadDashboard}>Try again</button>} />
      )}
    </div>
  )
}
