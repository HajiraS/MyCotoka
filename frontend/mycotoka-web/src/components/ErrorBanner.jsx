/** Inline error banner for failed page loads, with an optional Try again button. */
export default function ErrorBanner({ message, onRetry }) {
  if (!message) return null
  return (
    <div className="g">
      <div className="nt nt-row" role="alert">
        <span>{message}</span>
        {onRetry && (
          <button type="button" className="bo" onClick={onRetry}>
            Try again
          </button>
        )}
      </div>
    </div>
  )
}
