import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import usePageMeta from '../hooks/usePageMeta'
import Logo from '../components/Logo'

export default function NotFoundPage() {
  const { isAuthenticated } = useAuth()
  usePageMeta('Page not found', 'The page you are looking for does not exist or has moved.')

  return (
    <main className="nf">
      <div className="nf-card">
        <div className="lg">
          <Logo />
          <span>
            My<b>Cotoka</b>
          </span>
        </div>
        <p className="nf-code" aria-hidden="true">
          404
        </p>
        <h1 className="t">
          Page <em>not found</em>
        </h1>
        <p className="sb">That address doesn&rsquo;t exist or has moved. Check the link, or head back to safe ground.</p>
        <div className="act">
          <Link to={isAuthenticated ? '/home' : '/login'} className="bt nf-btn">
            {isAuthenticated ? 'Back to dashboard' : 'Go to sign in'}
          </Link>
        </div>
      </div>
    </main>
  )
}
