import { useEffect } from 'react';

export function Modal({ isOpen, title, wide = false, onClose, children }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="global-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className={`modal-card ${wide ? 'is-wide' : ''}`}>
        <div className="modal-header">
          <h2 id="global-modal-title" className="modal-title">
            {title}
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            aria-label="Close dialog"
            onClick={onClose}
          >
            &times;
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ confirmState, onClose }) {
  if (!confirmState) return null;

  const {
    title,
    message,
    confirmLabel = 'Confirm',
    confirmVariant = 'btn-primary',
    onConfirm
  } = confirmState;

  return (
    <Modal isOpen={Boolean(confirmState)} title={title} onClose={onClose}>
      <p style={{ margin: '0 0 18px', fontSize: '0.92rem' }}>{message}</p>
      <div className="modal-footer">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className={`btn ${confirmVariant}`}
          onClick={() => {
            onClose();
            onConfirm?.();
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
