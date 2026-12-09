import { useEffect, useId, useRef } from 'react'

/**
 * Accessible modal built on the native <dialog> element
 * (focus trap, Escape to close and the backdrop come for free).
 */
export default function Modal({ open, onClose, title, children, width = 460 }) {
  const ref = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    else if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="mdl"
      style={{ width }}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose() // click on the backdrop
      }}
    >
      {open && (
        <div className="mdl-in">
          <h2 id={titleId} className="h2">
            {title}
          </h2>
          {children}
        </div>
      )}
    </dialog>
  )
}
