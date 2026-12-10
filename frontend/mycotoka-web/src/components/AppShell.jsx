import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import Logo from './Logo'

const LINKS = [
  { to: '/home', label: 'Dashboard' },
  { to: '/devices', label: 'Devices' },
  { to: '/clients', label: 'Clients' },
  { to: '/subscriptions', label: 'Subscriptions' },
]

/**
 * The frame every signed-in page shares: the rounded sky-blue header band
 * (logo, nav, page title, actions, optional search/filter toolbar) and the
 * content area below it.
 *
 *   title + accent  ->  <h1>Fleet <em>overview</em></h1>
 *   actions         ->  buttons on the right of the title
 *   toolbar         ->  search + filter chips row inside the band
 */
export default function AppShell({ title, accent, subtitle, actions, toolbar, children }) {
  const { logout, isAdmin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const links = isAdmin ? [...LINKS, { to: '/users', label: 'Users' }] : LINKS

  // close the mobile menu on navigation and on Escape
  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="pg">
      <header className="hd">
        <div className="nv">
          <Link to="/home" className="lg" aria-label="MyCotoka home">
            <Logo />
            <span>
              My<b>Cotoka</b>
            </span>
          </Link>
          <button
            type="button"
            className="mm-btn"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="main-nav"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              {menuOpen ? (
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              )}
            </svg>
          </button>
          <nav id="main-nav" aria-label="Main" className={menuOpen ? 'open' : ''}>
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} className={({ isActive }) => (isActive ? 'on' : '')}>
                {link.label}
              </NavLink>
            ))}
            <button type="button" className="bw nv-out" onClick={handleLogout}>
              Log out
            </button>
          </nav>
        </div>
        <div className="ttl">
          <div>
            <h1 className="t">
              {title} <em>{accent}</em>
            </h1>
            {subtitle && <p className="sb">{subtitle}</p>}
          </div>
          {actions && <div className="act">{actions}</div>}
        </div>
        {toolbar}
      </header>
      <main className="pg-body">{children}</main>
    </div>
  )
}
