import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Globe2, LogIn, Menu, Sprout, UserPlus, X } from 'lucide-react'
import { dashboardPathForRole } from '../authNavigation'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const { user, logout } = useAuth()
  const { language, setLanguage, t } = useLanguage()

  const links = [
    ['/', t('home')],
    ['/about', t('about')],
    ['/market', t('market')],
    ['/rates', t('rates')],
    ['/how-it-works', t('how')],
    ['/contact', t('contact')]
  ]

  async function handleLogout() {
    setLogoutError('')
    try {
      await logout()
    } catch (error) {
      setLogoutError(error.message)
    }
  }

  return (
    <header className="site-header">
      <nav className="navbar container">
        <Link className="brand" to="/" aria-label="RYTHU DIRECT home">
          <span className="brand-mark"><Sprout size={22} /></span>
          <span><strong>RYTHU</strong> DIRECT</span>
        </Link>
        <button className="menu-button" onClick={() => setOpen(!open)} aria-label="Toggle navigation">
          {open ? <X /> : <Menu />}
        </button>
        <div className={`nav-links ${open ? 'open' : ''}`}>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} onClick={() => setOpen(false)}>{label}</NavLink>
          ))}
        </div>
        <div className="nav-actions">
          <button
            className="language-button"
            onClick={() => setLanguage(language === 'en' ? 'te' : 'en')}
            aria-label="Switch language"
          >
            <Globe2 size={17} /> {language === 'en' ? 'తెలుగు' : 'English'}
          </button>
          {user ? (
            <>
              <Link className="button button-small button-ghost" to={dashboardPathForRole(user.role)}>Dashboard</Link>
              <button className="button button-small button-ghost" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <>
              <Link className="button button-small button-ghost" to="/login"><LogIn size={16} /> {t('login')}</Link>
              <Link className="button button-small button-primary" to="/register"><UserPlus size={16} /> {t('register')}</Link>
            </>
          )}
        </div>
        {logoutError && <p className="nav-logout-error" role="alert">{logoutError}</p>}
      </nav>
    </header>
  )
}
