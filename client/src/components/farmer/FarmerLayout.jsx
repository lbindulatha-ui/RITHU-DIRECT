import { useState } from 'react'
import {
  Bell,
  ChartNoAxesCombined,
  CircleUserRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Plus,
  Settings,
  Sprout,
  Wheat,
  X
} from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { FarmerNotice } from './FarmerUI'

const navigation = [
  { to: '/farmer/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/farmer/profile', label: 'My Profile', icon: CircleUserRound },
  { to: '/farmer/crops/new', label: 'Add New Crop', icon: Plus },
  { to: '/farmer/crops', label: 'My Crops', icon: Wheat },
  { to: '/farmer/market-prices', label: 'Market Prices', icon: ChartNoAxesCombined },
  { to: '/farmer/enquiries', label: 'Buyer Enquiries', icon: MessageSquareText },
  { to: '/farmer/notifications', label: 'Notifications', icon: Bell },
  { to: '/farmer/settings', label: 'Settings', icon: Settings }
]

export default function FarmerLayout() {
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

  function closeSidebar() {
    setSidebarOpen(false)
  }

  return (
    <main className="farmer-dashboard">
      <div className="farmer-mobile-topbar">
        <button
          className="farmer-menu-toggle"
          type="button"
          aria-label={sidebarOpen ? 'Close dashboard menu' : 'Open dashboard menu'}
          aria-expanded={sidebarOpen}
          onClick={() => setSidebarOpen((open) => !open)}
        >
          {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <Link className="farmer-mobile-brand" to="/farmer/dashboard"><Sprout size={18} /> RYTHU <span>FARMER</span></Link>
        <span className="farmer-avatar" aria-label={`Signed in as ${user?.name}`}>{user?.name?.slice(0, 1).toUpperCase() || 'F'}</span>
      </div>

      {sidebarOpen && <button className="farmer-sidebar-backdrop" aria-label="Close dashboard menu" onClick={closeSidebar} />}
      <div className="farmer-dashboard-shell">
        <aside className={`farmer-sidebar ${sidebarOpen ? 'farmer-sidebar-open' : ''}`}>
          <Link className="farmer-sidebar-brand" to="/farmer/dashboard" onClick={closeSidebar}>
            <span className="farmer-sidebar-mark"><Sprout size={21} /></span>
            <span><strong>RYTHU</strong><small>FARMER SPACE</small></span>
          </Link>
          <span className="farmer-nav-caption">WORKSPACE</span>
          <nav className="farmer-side-nav" aria-label="Farmer dashboard">
            {navigation.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={closeSidebar}
                className={({ isActive }) => `farmer-nav-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={17} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="farmer-sidebar-bottom">
            <div className="farmer-sidebar-user">
              <span className="farmer-avatar">{user?.name?.slice(0, 1).toUpperCase() || 'F'}</span>
              <span><strong>{user?.name || 'Farmer'}</strong><small>Farmer account</small></span>
            </div>
            <button className="farmer-logout-button" type="button" onClick={handleLogout}>
              <LogOut size={17} /><span>Sign out</span>
            </button>
            <FarmerNotice>{logoutError}</FarmerNotice>
          </div>
        </aside>

        <section className="farmer-workspace">
          <header className="farmer-topbar">
            <div><span>FARMER WORKSPACE</span><strong>Good to see you, {user?.name?.split(' ')[0] || 'Farmer'}</strong></div>
            <Link to="/market" className="farmer-market-link">Explore marketplace <ChartNoAxesCombined size={16} /></Link>
          </header>
          <div className="farmer-page-content"><Outlet /></div>
        </section>
      </div>
    </main>
  )
}
