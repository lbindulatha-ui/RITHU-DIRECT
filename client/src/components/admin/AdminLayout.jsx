import { useState } from 'react'
import {
  Bell,
  ChartNoAxesCombined,
  CircleUserRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Settings,
  ShieldCheck,
  ScrollText,
  Sprout,
  UsersRound,
  Wheat,
  X
} from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { AdminNotice } from './AdminUI'

const navigation = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: UsersRound },
  { to: '/admin/crops', label: 'Crop Listings', icon: Wheat },
  { to: '/admin/market-prices', label: 'Market Prices', icon: ChartNoAxesCombined },
  { to: '/admin/enquiries', label: 'Enquiries', icon: MessageSquareText },
  { to: '/admin/analytics', label: 'Analytics', icon: Bell },
  { to: '/admin/logs', label: 'Audit Logs', icon: ScrollText },
  { to: '/admin/profile', label: 'Admin Profile', icon: CircleUserRound },
  { to: '/admin/settings', label: 'Settings', icon: Settings }
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')

  async function handleLogout() {
    setError('')
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <main className="admin-dashboard">
      <div className="admin-mobile-topbar">
        <button type="button" aria-label="Toggle admin menu" aria-expanded={open} onClick={() => setOpen((current) => !current)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        <Link to="/admin/dashboard"><Sprout size={18} /> RYTHU <span>ADMIN</span></Link>
        <b>{user?.name?.slice(0, 1).toUpperCase() || 'A'}</b>
      </div>
      {open && <button className="admin-sidebar-backdrop" type="button" aria-label="Close admin menu" onClick={() => setOpen(false)} />}
      <div className="admin-dashboard-shell">
        <aside className={`admin-sidebar ${open ? 'admin-sidebar-open' : ''}`}>
          <Link className="admin-sidebar-brand" to="/admin/dashboard" onClick={() => setOpen(false)}>
            <span><Sprout size={21} /></span><span><strong>RYTHU</strong><small>ADMIN CONTROL</small></span>
          </Link>
          <span className="admin-nav-caption">SECURE WORKSPACE</span>
          <nav className="admin-side-nav" aria-label="Admin dashboard">
            {navigation.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}>
                <Icon size={17} /><span>{label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="admin-sidebar-bottom">
            <div className="admin-sidebar-user">
              <b>{user?.name?.slice(0, 1).toUpperCase() || 'A'}</b>
              <span><strong>{user?.name || 'Administrator'}</strong><small><ShieldCheck size={11} /> Authorized admin</small></span>
            </div>
            <button className="admin-logout-button" type="button" onClick={handleLogout}><LogOut size={17} /> Sign out</button>
            <AdminNotice>{error}</AdminNotice>
          </div>
        </aside>
        <section className="admin-workspace">
          <header className="admin-topbar">
            <div><span>ADMIN CONTROL CENTER</span><strong>Secure operations for {user?.name || 'Administrator'}</strong></div>
            <span><ShieldCheck size={15} /> Role-protected session</span>
          </header>
          <div className="admin-page-content"><Outlet /></div>
        </section>
      </div>
    </main>
  )
}
