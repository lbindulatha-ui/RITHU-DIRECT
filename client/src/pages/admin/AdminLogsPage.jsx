import { useEffect, useState } from 'react'
import { api } from '../../api'
import { AdminEmpty, AdminLoading, AdminNotice, AdminPageHeader } from '../../components/admin/AdminUI'

export default function AdminLogsPage() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.getAdminLogs()
      .then((result) => setLogs(result.logs || []))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="admin-page">
      <AdminPageHeader eyebrow="SECURITY AUDIT" title="Admin audit logs" description="Authorized administrative actions recorded by the existing admin_logs table." />
      <AdminNotice>{error}</AdminNotice>
      {loading ? <AdminLoading label="Loading audit logs…" /> : logs.length ? (
        <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Admin</th><th>Action</th><th>Target</th><th>Details</th><th>Date</th></tr></thead><tbody>{logs.map((log) => (
          <tr key={log.id}><td>{log.admin_name}</td><td>{log.action.replaceAll('_', ' ')}</td><td>{log.target_type} #{log.target_id || '—'}</td><td>{log.details ? JSON.stringify(log.details) : '—'}</td><td>{log.created_at ? new Date(log.created_at).toLocaleString() : 'Unavailable'}</td></tr>
        ))}</tbody></table></div>
      ) : <AdminEmpty title="No audit records" description="Administrative actions will appear here when admin_logs records are available." />}
    </div>
  )
}
