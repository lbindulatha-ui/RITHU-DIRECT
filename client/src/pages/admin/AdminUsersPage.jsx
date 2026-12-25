import { useEffect, useMemo, useState } from 'react'
import { Check, Search, ShieldCheck, UserRoundX } from 'lucide-react'
import { api } from '../../api'
import { AdminEmpty, AdminLoading, AdminNotice, AdminPageHeader } from '../../components/admin/AdminUI'
import { filterAdminUsers } from '../../adminDashboardUtils'

function dateLabel(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString()
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [filters, setFilters] = useState({ search: '', role: 'all', status: 'all' })

  async function loadUsers() {
    setLoading(true)
    setError('')
    try {
      const result = await api.getAdminUsers()
      setUsers(result.users || [])
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  const visibleUsers = useMemo(() => filterAdminUsers(users, filters), [users, filters])

  function changeFilter(event) {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function updateUser(user, action) {
    setUpdating(`${user.id}-${action}`)
    setError('')
    setSuccess('')
    try {
      if (action === 'verify') {
        const result = await api.updateAdminUserVerification(user.id, true)
        setUsers((current) => current.map((item) => item.id === user.id ? { ...item, ...result.user } : item))
      } else if (action === 'unverify') {
        const result = await api.updateAdminUserVerification(user.id, false)
        setUsers((current) => current.map((item) => item.id === user.id ? { ...item, ...result.user } : item))
      } else {
        const status = action === 'suspend' ? 'suspended' : 'active'
        const result = await api.updateAdminUserStatus(user.id, status)
        setUsers((current) => current.map((item) => item.id === user.id ? { ...item, ...result.user } : item))
      }
      setSuccess(`${user.name}'s account was updated.`)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setUpdating('')
    }
  }

  return (
    <div className="admin-page">
      <AdminPageHeader eyebrow="ACCOUNT MANAGEMENT" title="Farmers, buyers & admins" description="Search accounts, review profile details, verification status, registration dates, and authorized account actions." />
      <AdminNotice>{error}</AdminNotice>
      <AdminNotice type="success">{success}</AdminNotice>
      <div className="admin-filter-bar">
        <label><Search size={16} /><input name="search" value={filters.search} onChange={changeFilter} placeholder="Search name, mobile, location, organization" /></label>
        <select name="role" value={filters.role} onChange={changeFilter}><option value="all">All roles</option><option value="farmer">Farmers</option><option value="buyer">Buyers</option><option value="admin">Admins</option></select>
        <select name="status" value={filters.status} onChange={changeFilter}><option value="all">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option></select>
      </div>
      {loading ? <AdminLoading label="Loading platform accounts…" /> : visibleUsers.length ? (
        <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>User</th><th>Role</th><th>Contact</th><th>Location / organization</th><th>Registration</th><th>Verification</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {visibleUsers.map((user) => (
            <tr key={user.id}>
              <td><strong>{user.name}</strong><small>{user.role === 'farmer' ? `${user.listed_crops || 0} listed crops` : user.role === 'buyer' ? `${user.enquiry_activity || 0} enquiry activities` : 'Read-only account overview'}</small></td>
              <td><span className={`admin-role-tag ${user.role}`}>{user.role}</span></td>
              <td>{user.phone}<small>{user.email || 'Email not provided'}</small></td>
              <td>{user.role === 'farmer' ? [user.village, user.mandal, user.district].filter(Boolean).join(', ') || 'Profile location unavailable' : user.role === 'buyer' ? `${user.organization_name || 'Organization unavailable'} · ${user.buyer_type || 'Buyer type unavailable'}` : 'Admin account'}</td>
              <td>{dateLabel(user.created_at)}</td>
              <td><span className={`admin-verification ${user.is_verified ? 'verified' : 'pending'}`}>{user.is_verified ? 'Verified' : 'Pending'}</span></td>
              <td><span className={`admin-status ${user.status}`}>{user.status}</span></td>
              <td>{user.role === 'admin' ? <span className="admin-readonly"><ShieldCheck size={14} /> Read-only</span> : (
                <div className="admin-table-actions">
                  <button type="button" title={user.is_verified ? 'Remove verification' : 'Verify account'} disabled={updating.startsWith(`${user.id}-`)} onClick={() => updateUser(user, user.is_verified ? 'unverify' : 'verify')}>{user.is_verified ? <UserRoundX size={15} /> : <Check size={15} />}</button>
                  <button type="button" title={user.status === 'active' ? 'Suspend account' : 'Reactivate account'} disabled={updating.startsWith(`${user.id}-`)} onClick={() => updateUser(user, user.status === 'active' ? 'suspend' : 'activate')}>{user.status === 'active' ? <UserRoundX size={15} /> : <Check size={15} />}</button>
                </div>
              )}</td>
            </tr>
          ))}
        </tbody></table></div>
      ) : <AdminEmpty title="No accounts match" description="Try another search, role, or status filter." />}
    </div>
  )
}
