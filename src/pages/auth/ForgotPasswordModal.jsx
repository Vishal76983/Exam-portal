import { useEffect, useRef } from 'react';

/**
 * Accessible informational dialog explaining ERP-managed password recovery.
 */
function ForgotPasswordModal({ isOpen, onClose }) {
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    closeButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={handleBackdropClick}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h3 id="modal-title" className="modal-title">
            Reset ERP Password
          </h3>
          <button
            ref={closeButtonRef}
            type="button"
            className="modal-close-btn"
            aria-label="Close dialog"
            onClick={onClose}
          >
            &times;
          </button>
        </div>

        <div className="modal-body">
          <p>
            Student, Faculty, and Admin credentials are managed centrally by
            your institution&apos;s StreamLine Tech ERP system and cannot be
            reset directly on the examination portal.
          </p>
          <p>
            To recover or reset your password, please use the self-service
            password reset option on your institution&apos;s ERP portal or
            contact your Examination Cell / ERP Administrator with your User ID.
          </p>
        </div>

        <div className="modal-actions">
          <button type="button" className="modal-primary-btn" onClick={onClose}>
            Understood
          </button>
        </div>
      </div>
    </div>
  );
}

export default ForgotPasswordModal;
