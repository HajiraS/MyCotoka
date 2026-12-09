import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import Logo from '../components/Logo'

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(username, password)
      navigate('/home')
    } catch {
      setError('Invalid username or password. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="lgn">
      <section className="lgn-l">
        <div className="lg">
          <Logo />
          <span>
            My<b>Cotoka</b>
          </span>
        </div>
        <div>
          <div className="lgn-art" aria-hidden="true">
            <div />
            <div />
            <div />
          </div>
          <h1 className="t">
            Every device, client
            <br />
            and lease, <em>in one place.</em>
          </h1>
          <p className="sb">
            Track your fleet, see who is leasing what, and keep every subscription on schedule.
          </p>
        </div>
      </section>

      <div className="lgn-r">
        <form className="lgn-f" onSubmit={handleSubmit}>
          <div>
            <h2 className="h2">
              Welcome <em>back</em>
            </h2>
            <p className="sb">Sign in to manage your fleet.</p>
          </div>
          <label className="k" htmlFor="u">
            Username
          </label>
          <input
            id="u"
            className="in"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <label className="k" htmlFor="p">
            Password
          </label>
          <input
            id="p"
            className="in"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && (
            <p className="nt" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="bt" disabled={busy}>
            {busy ? 'Signing in\u2026' : 'Sign in'}
          </button>
          <p className="mu">Roles: Admin · ClientAdmin</p>
        </form>
      </div>
    </div>
  )
}
