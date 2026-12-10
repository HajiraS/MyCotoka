/**
 * Friendly empty state: icon, headline, one line of help and an optional action.
 *   <EmptyState title="No devices yet" action={<button className="bt">+ Add device</button>}>Add your first…</EmptyState>
 */
export default function EmptyState({ title, children, action }) {
  return (
    <div className="empty">
      <svg className="empty-i" width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="6" y="10" width="36" height="24" rx="5" stroke="currentColor" strokeWidth="2.5" />
        <path d="M16 40h16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M24 34v6" stroke="currentColor" strokeWidth="2.5" />
      </svg>
      <h3 className="empty-t">{title}</h3>
      {children && <p className="empty-p">{children}</p>}
      {action && <div className="empty-a">{action}</div>}
    </div>
  )
}
