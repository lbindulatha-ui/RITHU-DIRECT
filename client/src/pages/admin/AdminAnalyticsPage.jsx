import { useEffect, useMemo, useState } from 'react'
import { api } from '../../api'
import { AdminEmpty, AdminLoading, AdminNotice, AdminPageHeader } from '../../components/admin/AdminUI'
import { adminTrendSeries } from '../../adminDashboardUtils'

export default function AdminAnalyticsPage() {
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.getAdminDashboard()
      .then((result) => setDashboard(result.dashboard))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  const farmers = useMemo(() => adminTrendSeries(dashboard?.registration_trends || [], 'farmer'), [dashboard])
  const buyers = useMemo(() => adminTrendSeries(dashboard?.registration_trends || [], 'buyer'), [dashboard])
  const crops = useMemo(() => adminTrendSeries(dashboard?.crop_trends || []), [dashboard])
  const max = Math.max(1, ...farmers.map((item) => item.count), ...buyers.map((item) => item.count), ...crops.map((item) => item.count))

  function chart(data, type) {
    return <div className={`admin-analytics-chart ${type}`}>{data.map((item) => <div key={`${item.date}-${type}`} title={`${item.date}: ${item.count}`}><i style={{ height: `${Math.max(5, (Number(item.count) / max) * 100)}%` }} /><small>{item.date?.slice(5)}</small></div>)}</div>
  }

  return (
    <div className="admin-page">
      <AdminPageHeader eyebrow="PLATFORM ANALYTICS" title="Registration & listing analytics" description="Charts generated only from live dashboard aggregates returned by the backend." />
      <AdminNotice>{error}</AdminNotice>
      {loading ? <AdminLoading label="Loading analytics…" /> : dashboard ? (
        <div className="admin-analytics-grid">
          <section className="admin-panel"><span className="admin-eyebrow">FARMER REGISTRATION</span><h2>Farmer trend</h2>{farmers.length ? chart(farmers, 'farmer') : <AdminEmpty title="No farmer trend data" description="No farmer registration activity is available." />}</section>
          <section className="admin-panel"><span className="admin-eyebrow">BUYER REGISTRATION</span><h2>Buyer trend</h2>{buyers.length ? chart(buyers, 'buyer') : <AdminEmpty title="No buyer trend data" description="No buyer registration activity is available." />}</section>
          <section className="admin-panel admin-analytics-wide"><span className="admin-eyebrow">CROP LISTINGS</span><h2>Listing trend</h2>{crops.length ? chart(crops, 'crop') : <AdminEmpty title="No crop trend data" description="No crop listing activity is available." />}</section>
          <section className="admin-panel admin-analytics-wide"><span className="admin-eyebrow">ENQUIRY STATISTICS</span><h2>Current enquiry status</h2><div className="admin-enquiry-summary"><span><b>{dashboard.pending_enquiries || 0}</b> Pending</span><span><b>{dashboard.accepted_enquiries || 0}</b> Accepted</span><span><b>{dashboard.completed_enquiries || 0}</b> Completed</span><span><b>{dashboard.enquiries || 0}</b> Total</span></div></section>
        </div>
      ) : <AdminEmpty title="Analytics unavailable" description="The dashboard analytics endpoint did not return data." />}
    </div>
  )
}
