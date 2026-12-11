import { useRef, useState } from 'react';
import ForgotPasswordModal from './ForgotPasswordModal.jsx';
import {
  authenticateWithERP,
  getRememberedStudentId,
  syncRememberedStudentId
} from '../../services/erpAuthService.js';

const STUDENT_ID_PATTERN = /^[A-Za-z0-9/_-]{3,32}$/;

function validateStudentIdValue(rawValue) {
  const value = rawValue.trim();
  if (!value) {
    return 'Please enter your Student ID.';
  }
  if (!STUDENT_ID_PATTERN.test(value)) {
    return 'Enter a valid Student ID (3–32 characters using letters, numbers, -, _, or /).';
  }
  return '';
}

function validatePasswordValue(value) {
  if (!value) {
    return 'Please enter your ERP password.';
  }
  if (value.length < 4) {
    return 'Password must be at least 4 characters long.';
  }
  return '';
}

function StudentLoginPage() {
  const [studentId, setStudentId] = useState(getRememberedStudentId);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => Boolean(studentId));
  const [fieldErrors, setFieldErrors] = useState({
    studentId: '',
    password: ''
  });
  const [statusMessage, setStatusMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);

  const studentIdInputRef = useRef(null);
  const passwordInputRef = useRef(null);
  const forgotPasswordLinkRef = useRef(null);

  function clearFieldFeedback(field) {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (statusMessage) {
      setStatusMessage(null);
    }
  }

  function handleStudentIdChange(event) {
    setStudentId(event.target.value);
    clearFieldFeedback('studentId');
  }

  function handleStudentIdBlur() {
    if (studentId.trim().length > 0) {
      setFieldErrors((prev) => ({
        ...prev,
        studentId: validateStudentIdValue(studentId)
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

    const studentIdError = validateStudentIdValue(studentId);
    const passwordError = validatePasswordValue(password);

    if (studentIdError || passwordError) {
      setFieldErrors({
        studentId: studentIdError,
        password: passwordError
      });

      if (studentIdError) {
        studentIdInputRef.current?.focus();
      } else {
        passwordInputRef.current?.focus();
      }
      return;
    }

    const trimmedStudentId = studentId.trim();
    setIsSubmitting(true);

    try {
      const result = await authenticateWithERP({
        studentId: trimmedStudentId,
        password,
        rememberMe
      });

      syncRememberedStudentId(trimmedStudentId, rememberMe);
      setStatusMessage({
        type: 'success',
        text: 'ERP verification successful. Redirecting to your examination dashboard...'
      });

      setTimeout(() => {
        window.location.assign(result.redirectUrl);
      }, 650);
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
          aria-label="Student Examination Portal Login"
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
                  Sign in with your ERP student credentials to continue.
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
                  <label htmlFor="student-id" className="form-label">
                    Student ID
                  </label>
                  <input
                    ref={studentIdInputRef}
                    type="text"
                    id="student-id"
                    name="studentId"
                    className={`form-input${
                      fieldErrors.studentId ? ' is-invalid' : ''
                    }`}
                    placeholder="Enter your student ID."
                    value={studentId}
                    onChange={handleStudentIdChange}
                    onBlur={handleStudentIdBlur}
                    autoComplete="username"
                    spellCheck={false}
                    disabled={isSubmitting}
                    required
                    aria-invalid={fieldErrors.studentId ? 'true' : undefined}
                    aria-describedby={
                      fieldErrors.studentId ? 'student-id-error' : undefined
                    }
                  />
                  {fieldErrors.studentId && (
                    <p
                      id="student-id-error"
                      className="field-error"
                      role="alert"
                    >
                      {fieldErrors.studentId}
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
                      aria-pressed={showPassword}
                    >
                      {showPassword ? 'Hide' : 'Show'}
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
                <p className="erp-notice">
                  Use the same Student ID and password provided by your
                  institution. Your login will be verified through the ERP
                  system.
                </p>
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
