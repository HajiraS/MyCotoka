import { Link, NavLink, useNavigate } from 'react-router-dom'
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
  const links = isAdmin ? [...LINKS, { to: '/users', label: 'Users' }] : LINKS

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
          <nav aria-label="Main">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} className={({ isActive }) => (isActive ? 'on' : '')}>
                {link.label}
              </NavLink>
            ))}
            <button type="button" className="bw" style={{ marginLeft: 12 }} onClick={handleLogout}>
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
