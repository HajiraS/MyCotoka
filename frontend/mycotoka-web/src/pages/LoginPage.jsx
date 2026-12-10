import { useState } from 'react'
import usePageMeta from '../hooks/usePageMeta'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import Logo from '../components/Logo'
import { extractErrorMessage } from '../lib/errors'

export default function LoginPage() {
  usePageMeta('Sign in', 'Sign in to MyCotoka to manage your device fleet, clients and subscriptions.')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [expired] = useState(() => {
    const flag = sessionStorage.getItem('sessionExpired') === '1'
    sessionStorage.removeItem('sessionExpired')
    return flag
  })
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(username, password)
      navigate('/home')
    } catch (err) {
      const status = err?.response?.status
      if (!err?.response) setError(extractErrorMessage(err, 'Something went wrong. Please try again.'))
      else if (status === 400 || status === 401) setError('Invalid username or password. Please try again.')
      else setError('Sign-in is unavailable right now. Please try again in a moment.')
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
          {expired && !error && (
            <p className="nt nt-info" role="status">
              Your session expired. Please sign in again.
            </p>
          )}
          {error && (
            <p className="nt" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="bt" disabled={busy}>
            {busy ? 'Signing in\u2026' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  )
}
