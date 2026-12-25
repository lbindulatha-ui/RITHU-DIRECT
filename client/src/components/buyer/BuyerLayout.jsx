import { useState } from 'react'
import {
  Bell,
  ChartNoAxesCombined,
  CircleUserRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Search,
  Settings,
  Sprout,
  UsersRound,
  Wheat,
  X
} from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { BuyerNotice } from './BuyerUI'

const navigation = [
  { to: '/buyer/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/buyer/crops', label: 'Browse Crops', icon: Wheat },
  { to: '/buyer/farmers', label: 'Search Farmers', icon: UsersRound },
  { to: '/buyer/enquiries', label: 'My Enquiries', icon: MessageSquareText },
  { to: '/buyer/market-prices', label: 'Market Prices', icon: ChartNoAxesCombined },
  { to: '/buyer/notifications', label: 'Notifications', icon: Bell },
  { to: '/buyer/profile', label: 'Buyer Profile', icon: CircleUserRound },
  { to: '/buyer/settings', label: 'Settings', icon: Settings }
]

export default function BuyerLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  async function handleLogout() {
    setLogoutError('')
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (error) {
      setLogoutError(error.message)
    }
  }

  return (
    <main className="buyer-dashboard">
      <div className="buyer-mobile-topbar">
        <button className="buyer-menu-toggle" type="button" aria-label="Toggle buyer dashboard menu" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen((open) => !open)}>
          {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <Link className="buyer-mobile-brand" to="/buyer/dashboard"><Sprout size={18} /> RYTHU <span>BUYER</span></Link>
        <span className="buyer-avatar">{user?.name?.slice(0, 1).toUpperCase() || 'B'}</span>
      </div>
      {sidebarOpen && <button className="buyer-sidebar-backdrop" type="button" aria-label="Close buyer dashboard menu" onClick={() => setSidebarOpen(false)} />}
      <div className="buyer-dashboard-shell">
        <aside className={`buyer-sidebar ${sidebarOpen ? 'buyer-sidebar-open' : ''}`}>
          <Link className="buyer-sidebar-brand" to="/buyer/dashboard" onClick={() => setSidebarOpen(false)}>
            <span><Sprout size={21} /></span>
            <span><strong>RYTHU</strong><small>BUYER SPACE</small></span>
          </Link>
          <span className="buyer-nav-caption">MARKET WORKSPACE</span>
          <nav className="buyer-side-nav" aria-label="Buyer dashboard">
            {navigation.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} onClick={() => setSidebarOpen(false)} className={({ isActive }) => `buyer-nav-link ${isActive ? 'active' : ''}`}>
                <Icon size={17} /><span>{label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="buyer-sidebar-bottom">
            <div className="buyer-sidebar-user">
              <span className="buyer-avatar">{user?.name?.slice(0, 1).toUpperCase() || 'B'}</span>
              <span><strong>{user?.name || 'Buyer'}</strong><small>{user?.role || 'Buyer'} account</small></span>
            </div>
            <button className="buyer-logout-button" type="button" onClick={handleLogout}><LogOut size={17} /> Sign out</button>
            <BuyerNotice>{logoutError}</BuyerNotice>
          </div>
        </aside>
        <section className="buyer-workspace">
          <header className="buyer-topbar">
            <div><span>BUYER WORKSPACE</span><strong>Welcome back, {user?.name?.split(' ')[0] || 'Buyer'}</strong></div>
            <Link to="/buyer/crops"><Search size={15} /> Discover crops</Link>
          </header>
          <div className="buyer-page-content"><Outlet /></div>
        </section>
      </div>
    </main>
  )
}
