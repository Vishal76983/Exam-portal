/**
 * ERP Authentication Service for StreamLine Tech Examination Portal.
 *
 * Configuration priority:
 * 1. Runtime override via `window.STREAMLINE_ERP_CONFIG`
 * 2. Build-time Vite environment variables (`VITE_ERP_AUTH_ENDPOINT`, `VITE_ERP_DASHBOARD_URL`)
 * 3. Default institutional relative paths
 */

const DEFAULT_ERP_CONFIG = {
  authEndpoint:
    import.meta.env.VITE_ERP_AUTH_ENDPOINT || '/api/erp/student/login',
  dashboardUrl:
    import.meta.env.VITE_ERP_DASHBOARD_URL || '/student/dashboard',
  requestTimeoutMs: 12000,
  rememberedIdStorageKey: 'streamline_exam_student_id'
};

function getErpConfig() {
  return {
    ...DEFAULT_ERP_CONFIG,
    ...(typeof window !== 'undefined' && window.STREAMLINE_ERP_CONFIG
      ? window.STREAMLINE_ERP_CONFIG
      : {})
  };
}

/**
 * Restore remembered Student ID from localStorage (passwords are never stored).
 * @returns {string}
 */
export function getRememberedStudentId() {
  try {
    const { rememberedIdStorageKey } = getErpConfig();
    return localStorage.getItem(rememberedIdStorageKey) || '';
  } catch {
    return '';
  }
}

/**
 * Persist or clear the remembered Student ID based on checkbox state.
 * @param {string} studentId
 * @param {boolean} rememberMe
 */
export function syncRememberedStudentId(studentId, rememberMe) {
  try {
    const { rememberedIdStorageKey } = getErpConfig();
    if (rememberMe && studentId) {
      localStorage.setItem(rememberedIdStorageKey, studentId);
    } else {
      localStorage.removeItem(rememberedIdStorageKey);
    }
  } catch {
    // Ignore storage access errors in restricted browser environments.
  }
}

/**
 * Authenticate student credentials against the institutional ERP API.
 * Never uses dummy accounts or hardcoded credentials.
 *
 * @param {{ studentId: string, password: string, rememberMe: boolean }} payload
 * @returns {Promise<{ redirectUrl: string }>}
 */
export async function authenticateWithERP(payload) {
  const config = getErpConfig();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, config.requestTimeoutMs);

  try {
    const response = await fetch(config.authEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json')
      ? await response.json().catch(() => ({}))
      : {};

    if (response.ok) {
      if (data?.success === false) {
        throw new Error(
          data.message ||
            'Invalid Student ID or password. Please check your ERP credentials and try again.'
        );
      }

      return {
        redirectUrl: data.redirectUrl || config.dashboardUrl
      };
    }

    if (response.status === 401 || response.status === 403) {
      throw new Error(
        data.message ||
          'Invalid Student ID or password. Please verify your ERP credentials and try again.'
      );
    }

    if (response.status === 423 || response.status === 429) {
      throw new Error(
        data.message ||
          'Your account is temporarily locked or too many attempts were made. Please try again later or contact your ERP administrator.'
      );
    }

    if (response.status === 404 || response.status >= 500) {
      throw new Error(
        'Unable to reach the ERP authentication service right now. Please try again later or contact your institution’s IT helpdesk.'
      );
    }

    throw new Error(
      data.message ||
        'Authentication could not be completed. Please verify your ERP credentials and try again.'
    );
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error(
        'The ERP authentication request timed out. Please check your connection and try again.'
      );
    }

    if (error instanceof TypeError) {
      throw new Error(
        'Unable to connect to the ERP authentication server. Please verify your network connection and ensure the ERP API endpoint is active.'
      );
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
