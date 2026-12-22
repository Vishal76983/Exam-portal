import { useEffect, useRef, useState } from 'react';
import ForgotPasswordModal from './ForgotPasswordModal.jsx';
import { EyeIcon, EyeOffIcon } from '../../components/common/Icons.jsx';
import {
  ROLE_META,
  USER_ROLES,
  authenticateWithERP,
  getRememberedCredentials,
  syncRememberedCredentials
} from '../../services/erpAuthService.js';

const ROLE_OPTIONS = [
  ROLE_META[USER_ROLES.STUDENT],
  ROLE_META[USER_ROLES.TEACHER],
  ROLE_META[USER_ROLES.ADMIN]
];

function validateUserIdValue(rawValue, roleMeta) {
  if (!rawValue.trim()) {
    return `Please enter your ${roleMeta.idTypeLabel}.`;
  }
  return '';
}

function validatePasswordValue(value) {
  if (!value || !value.trim()) {
    return 'Please enter your password.';
  }
  return '';
}

function StudentLoginPage({ onLoginSuccess, initialNotice = null }) {
  const initialRemembered = getRememberedCredentials();
  const [selectedRole, setSelectedRole] = useState(initialRemembered.role);
  const [userId, setUserId] = useState(initialRemembered.userId);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() =>
    Boolean(initialRemembered.userId)
  );
  const [fieldErrors, setFieldErrors] = useState({
    userId: '',
    password: ''
  });
  const [statusMessage, setStatusMessage] = useState(() =>
    initialNotice ? { type: 'error', text: initialNotice } : null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);

  const userIdInputRef = useRef(null);
  const passwordInputRef = useRef(null);
  const forgotPasswordLinkRef = useRef(null);

  const activeRoleMeta = ROLE_META[selectedRole] || ROLE_META.student;

  useEffect(() => {
    if (initialNotice) {
      setStatusMessage({ type: 'error', text: initialNotice });
    }
  }, [initialNotice]);

  function clearFieldFeedback(field) {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (statusMessage) {
      setStatusMessage(null);
    }
  }

  function handleRoleSelect(nextRole) {
    if (isSubmitting || nextRole === selectedRole) return;
    setSelectedRole(nextRole);
    setFieldErrors({ userId: '', password: '' });
    if (statusMessage) {
      setStatusMessage(null);
    }
  }

  function handleUserIdChange(event) {
    setUserId(event.target.value);
    clearFieldFeedback('userId');
  }

  function handleUserIdBlur() {
    if (userId.trim().length > 0) {
      setFieldErrors((prev) => ({
        ...prev,
        userId: validateUserIdValue(userId, activeRoleMeta)
      }));
    }
  }

  function handlePasswordChange(event) {
    setPassword(event.target.value);
    clearFieldFeedback('password');
  }

  function handleOpenForgotModal(event) {
    event.preventDefault();
    setIsForgotModalOpen(true);
  }

  function handleCloseForgotModal() {
    setIsForgotModalOpen(false);
    forgotPasswordLinkRef.current?.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setStatusMessage(null);

    const userIdError = validateUserIdValue(userId, activeRoleMeta);
    const passwordError = validatePasswordValue(password);

    if (userIdError || passwordError) {
      setFieldErrors({
        userId: userIdError,
        password: passwordError
      });

      if (userIdError) {
        userIdInputRef.current?.focus();
      } else {
        passwordInputRef.current?.focus();
      }
      return;
    }

    const trimmedUserId = userId.trim();
    setIsSubmitting(true);

    try {
      const result = await authenticateWithERP({
        role: selectedRole,
        userId: trimmedUserId,
        password,
        rememberMe
      });

      syncRememberedCredentials(selectedRole, result.userId || trimmedUserId, rememberMe);
      const roleLabel = ROLE_META[result.role]?.label || activeRoleMeta.label;
      const modePrefix =
        result.authMode === 'demo'
          ? 'Temporary demo login successful'
          : 'ERP verification successful';

      setStatusMessage({
        type: 'success',
        text: `${modePrefix} (${roleLabel}). Redirecting to your dashboard...`
      });

      setTimeout(() => {
        if (onLoginSuccess) {
          onLoginSuccess(result);
        } else {
          window.location.assign(result.redirectUrl);
        }
      }, 550);
    } catch (error) {
      setIsSubmitting(false);
      setStatusMessage({
        type: 'error',
        text: error.message
      });
      passwordInputRef.current?.focus();
    }
  }

  return (
    <>
      <main className="page-wrapper">
        <section
          className="login-container"
          aria-label="StreamLine Tech Examination Portal Login"
        >
          <aside className="brand-panel">
            <div className="brand-name" aria-label="StreamLine Tech">
              <span className="brand-primary">StreamLine</span>
              <span className="brand-accent">Tech</span>
            </div>

            <div className="brand-content">
              <h1 className="brand-heading">
                Your examinations, all in one place.
              </h1>
              <p className="brand-description">
                A simple and secure examination portal connected to your
                institution&apos;s ERP system.
              </p>
            </div>

            <p className="session-info">
              Examination Portal | Academic Session 2026&ndash;27
            </p>
          </aside>

          <section className="login-panel" aria-labelledby="login-heading">
            <div className="login-panel-inner">
              <header className="login-header">
                <h2 id="login-heading" className="login-title">
                  Welcome back
                </h2>
                <p className="login-subtitle">
                  Sign in with your ERP credentials to continue.
                </p>
              </header>

              {statusMessage && (
                <div
                  className={`status-banner is-${statusMessage.type}`}
                  role="alert"
                  aria-live="polite"
                >
                  {statusMessage.text}
                </div>
              )}

              <form className="login-form" onSubmit={handleSubmit} noValidate>
                <div className="form-group">
                  <span id="role-select-label" className="form-label">
                    Select Your Role
                  </span>
                  <div
                    className="role-selector-grid"
                    role="radiogroup"
                    aria-labelledby="role-select-label"
                  >
                    {ROLE_OPTIONS.map((roleOpt) => {
                      const isSelected = selectedRole === roleOpt.id;
                      return (
                        <button
                          key={roleOpt.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          className={`role-option-btn${isSelected ? ' is-selected' : ''}`}
                          onClick={() => handleRoleSelect(roleOpt.id)}
                          disabled={isSubmitting}
                        >
                          {roleOpt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="user-id" className="form-label">
                    User ID
                  </label>
                  <input
                    ref={userIdInputRef}
                    type="text"
                    id="user-id"
                    name="userId"
                    className={`form-input${
                      fieldErrors.userId ? ' is-invalid' : ''
                    }`}
                    placeholder={activeRoleMeta.placeholder}
                    value={userId}
                    onChange={handleUserIdChange}
                    onBlur={handleUserIdBlur}
                    autoComplete="username"
                    spellCheck={false}
                    disabled={isSubmitting}
                    required
                    aria-invalid={fieldErrors.userId ? 'true' : undefined}
                    aria-describedby={
                      fieldErrors.userId ? 'user-id-error' : undefined
                    }
                  />
                  {fieldErrors.userId && (
                    <p
                      id="user-id-error"
                      className="field-error"
                      role="alert"
                    >
                      {fieldErrors.userId}
                    </p>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="password" className="form-label">
                    Password
                  </label>
                  <div className="password-input-wrapper">
                    <input
                      ref={passwordInputRef}
                      type={showPassword ? 'text' : 'password'}
                      id="password"
                      name="password"
                      className={`form-input form-input-password${
                        fieldErrors.password ? ' is-invalid' : ''
                      }`}
                      placeholder="Enter your password."
                      value={password}
                      onChange={handlePasswordChange}
                      autoComplete="current-password"
                      disabled={isSubmitting}
                      required
                      aria-invalid={fieldErrors.password ? 'true' : undefined}
                      aria-describedby={
                        fieldErrors.password ? 'password-error' : undefined
                      }
                    />
                    <button
                      type="button"
                      className="toggle-password-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                      disabled={isSubmitting}
                      aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                      title={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? (
                        <EyeOffIcon className="toggle-password-icon" size={18} />
                      ) : (
                        <EyeIcon className="toggle-password-icon" size={18} />
                      )}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p
                      id="password-error"
                      className="field-error"
                      role="alert"
                    >
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                <div className="form-options">
                  <label className="checkbox-label" htmlFor="remember-me">
                    <input
                      type="checkbox"
                      id="remember-me"
                      name="rememberMe"
                      className="checkbox-input"
                      checked={rememberMe}
                      onChange={(event) => setRememberMe(event.target.checked)}
                      disabled={isSubmitting}
                    />
                    Remember Me
                  </label>

                  <a
                    ref={forgotPasswordLinkRef}
                    href="#forgot-password"
                    className="forgot-password-link"
                    onClick={handleOpenForgotModal}
                  >
                    Forgot Password?
                  </a>
                </div>

                <button
                  type="submit"
                  className="submit-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting && (
                    <span className="btn-spinner" aria-hidden="true" />
                  )}
                  {isSubmitting
                    ? 'Verifying with ERP...'
                    : 'Sign in to Examination Portal'}
                </button>
              </form>

              <footer className="login-footer">
                <p className="erp-notice">{activeRoleMeta.footerNotice}</p>
              </footer>
            </div>
          </section>
        </section>
      </main>

      <ForgotPasswordModal
        isOpen={isForgotModalOpen}
        onClose={handleCloseForgotModal}
      />
    </>
  );
}

export default StudentLoginPage;
