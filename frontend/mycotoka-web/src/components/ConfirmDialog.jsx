import Modal from './Modal'

export default function ConfirmDialog({ open, title, children, confirmLabel = 'Confirm', danger = false, onConfirm, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title={title} width={420}>
      <p className="mu" style={{ fontSize: 14, lineHeight: 1.5 }}>
        {children}
      </p>
      <div className="md-act">
        <button type="button" className="bo" onClick={onClose}>
          Go back
        </button>
        <button type="button" className={`bt${danger ? ' danger' : ''}`} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
