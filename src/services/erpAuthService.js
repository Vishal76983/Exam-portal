/**
 * Role-Based ERP Authentication & Session Guard Service for StreamLine Tech Examination Portal.
 *
 * Configuration priority for live institutional ERP integration:
 * 1. Runtime override via `window.STREAMLINE_ERP_CONFIG`
 * 2. Build-time Vite environment variables (`VITE_ERP_AUTH_ENDPOINT`)
 * 3. Clearly identified Demo Authentication Layer (active only when no live ERP API endpoint is configured)
 */

import { loadState } from './erpPortalService.js';
import { AdminERPService } from './adminErpService.js';

export const AUTH_SESSION_STORAGE_KEY = 'streamline_auth_session';

export const USER_ROLES = {
  STUDENT: 'student',
  TEACHER: 'teacher',
  ADMIN: 'admin'
};

export const ROLE_META = {
  student: {
    id: 'student',
    label: 'Student',
    idTypeLabel: 'Student ID',
    placeholder: 'Enter your Student ID.',
    footerNotice:
      'Use your ERP Student ID and password. Your login will be verified through the ERP system.',
    redirectPath: '/student'
  },
  teacher: {
    id: 'teacher',
    label: 'Teacher',
    idTypeLabel: 'Faculty ID',
    placeholder: 'Enter your Faculty ID.',
    footerNotice:
      'Use your ERP Faculty ID and password. Your login will be verified through the ERP system.',
    redirectPath: '/teacher'
  },
  admin: {
    id: 'admin',
    label: 'Admin',
    idTypeLabel: 'Admin ID',
    placeholder: 'Enter your Admin ID.',
    footerNotice:
      'Use your ERP Admin ID and password. Your login will be verified through the ERP system.',
    redirectPath: '/admin'
  }
};

const DEFAULT_ERP_CONFIG = {
  authEndpoint:
    (typeof import.meta !== 'undefined' &&
      import.meta.env &&
      import.meta.env.VITE_ERP_AUTH_ENDPOINT) ||
    '',
  requestTimeoutMs: 12000,
  rememberedUserStorageKey: 'streamline_exam_remembered_user',
  legacyStudentIdStorageKey: 'streamline_exam_student_id'
};

function getErpConfig() {
  return {
    ...DEFAULT_ERP_CONFIG,
    ...(typeof window !== 'undefined' && window.STREAMLINE_ERP_CONFIG
      ? window.STREAMLINE_ERP_CONFIG
      : {})
  };
}

export function isLiveErpAuthConfigured() {
  return Boolean(getErpConfig().authEndpoint);
}

/**
 * Restore remembered user ID and role from localStorage (passwords are never stored).
 * @returns {{ role: 'student' | 'teacher' | 'admin', userId: string }}
 */
export function getRememberedCredentials() {
  try {
    const { rememberedUserStorageKey, legacyStudentIdStorageKey } =
      getErpConfig();
    const raw = localStorage.getItem(rememberedUserStorageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && ROLE_META[parsed.role] && parsed.userId) {
        return { role: parsed.role, userId: String(parsed.userId) };
      }
    }
    const legacyId = localStorage.getItem(legacyStudentIdStorageKey);
    if (legacyId) {
      return { role: USER_ROLES.STUDENT, userId: legacyId };
    }
  } catch {
    // Ignore storage read errors in restricted environments.
  }
  return { role: USER_ROLES.STUDENT, userId: '' };
}

/**
 * Persist or clear remembered user ID + role based on Remember Me checkbox.
 * Passwords are never persisted.
 */
export function syncRememberedCredentials(role, userId, rememberMe) {
  try {
    const { rememberedUserStorageKey, legacyStudentIdStorageKey } =
      getErpConfig();
    if (rememberMe && userId && ROLE_META[role]) {
      localStorage.setItem(
        rememberedUserStorageKey,
        JSON.stringify({ role, userId })
      );
      localStorage.removeItem(legacyStudentIdStorageKey);
    } else {
      localStorage.removeItem(rememberedUserStorageKey);
      localStorage.removeItem(legacyStudentIdStorageKey);
    }
  } catch {
    // Ignore storage errors in restricted browser environments.
  }
}

/**
 * Read current authenticated role session from sessionStorage.
 */
export function getAuthSession() {
  try {
    const raw = sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      parsed.authenticated === true &&
      ROLE_META[parsed.role] &&
      parsed.userId
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function setAuthSession(sessionPayload) {
  try {
    sessionStorage.setItem(
      AUTH_SESSION_STORAGE_KEY,
      JSON.stringify({
        ...sessionPayload,
        authenticated: true,
        loginAt: new Date().toISOString()
      })
    );
  } catch {
    // Ignore storage errors.
  }
}

export function clearAuthSession() {
  try {
    sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

/**
 * Look up a user across the existing unified ERP directory (Admin, Teachers, Students)
 * without creating duplicate accounts.
 */
function findErpDirectoryAccount(rawUserId) {
  const normalized = rawUserId.trim().toUpperCase();
  if (!normalized) return null;

  const directoryState = loadState();
  const adminProfile = AdminERPService.getAdminProfile(null);
  if (adminProfile.erpId.toUpperCase() === normalized) {
    return {
      userId: adminProfile.erpId,
      name: adminProfile.name,
      role: USER_ROLES.ADMIN
    };
  }

  const allTeachers = AdminERPService.getAllTeachers(directoryState);
  const matchedTeacher = allTeachers.find(
    (t) => t.erpId.toUpperCase() === normalized
  );
  if (matchedTeacher) {
    return {
      userId: matchedTeacher.erpId,
      name: matchedTeacher.name,
      role: USER_ROLES.TEACHER
    };
  }

  const allStudents = AdminERPService.getAllStudents(directoryState);
  const matchedStudent = allStudents.find(
    (s) => s.id.toUpperCase() === normalized
  );
  if (matchedStudent) {
    return {
      userId: matchedStudent.id,
      name: matchedStudent.name,
      role: USER_ROLES.STUDENT
    };
  }

  return null;
}

/**
 * Temporary Demo Authentication Layer (active ONLY when no live ERP API endpoint is configured).
 * Allows testing Student, Teacher, and Admin panels with any non-empty ID and password while
 * keeping session isolation and role-based route permissions intact until ERP integration.
 */
async function authenticateWithDemoErp({ role, userId, password }) {
  await new Promise((resolve) => setTimeout(resolve, 350));

  const roleInfo = ROLE_META[role];
  if (!roleInfo) {
    throw new Error('Please select a valid portal role before signing in.');
  }

  const trimmedId = (userId || '').trim();
  if (!trimmedId) {
    throw new Error(`Please enter your ${roleInfo.idTypeLabel}.`);
  }

  if (!password || !String(password).trim()) {
    throw new Error('Please enter your password.');
  }

  // Enrich display name if ID happens to exist in demo ERP directory; otherwise accept any non-empty ID
  const directoryMatch = findErpDirectoryAccount(trimmedId);
  const resolvedName =
    directoryMatch && directoryMatch.role === role
      ? directoryMatch.name
      : `Demo ${roleInfo.label} (${trimmedId})`;

  const session = {
    role,
    userId: trimmedId,
    name: resolvedName,
    authMode: 'demo'
  };
  setAuthSession(session);

  return {
    ...session,
    redirectUrl: roleInfo.redirectPath
  };
}

/**
 * Authenticate role-based ERP credentials against the live institutional ERP API,
 * or fall back to the clearly identified Demo Authentication Layer when no live API URL is set.
 *
 * @param {{ role: 'student' | 'teacher' | 'admin', userId: string, password: string, rememberMe: boolean }} payload
 * @returns {Promise<{ role: string, userId: string, name: string, authMode: 'erp' | 'demo', redirectUrl: string }>}
 */
export async function authenticateWithERP(payload) {
  const { role, userId, password, rememberMe } = payload;
  const roleInfo = ROLE_META[role];
  if (!roleInfo) {
    throw new Error('Please select your role to continue.');
  }

  const config = getErpConfig();

  // Prototype Demo Authentication Layer (no live ERP authEndpoint configured)
  if (!config.authEndpoint) {
    return authenticateWithDemoErp({ role, userId, password });
  }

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
      body: JSON.stringify({ role, userId, password, rememberMe }),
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
            `Invalid ${roleInfo.idTypeLabel} or password. Please verify your ERP credentials and try again.`
        );
      }

      const assignedRole = (data.role || data.user?.role || '').toLowerCase();
      if (assignedRole && assignedRole !== role) {
        const assignedLabel = ROLE_META[assignedRole]?.label || assignedRole;
        throw new Error(
          `Role mismatch: Your ERP account belongs to the ${assignedLabel} role. Please select "${assignedLabel}" and try again.`
        );
      }

      const resolvedRole = assignedRole || role;
      const targetMeta = ROLE_META[resolvedRole] || roleInfo;
      const session = {
        role: resolvedRole,
        userId: data.userId || data.user?.userId || userId,
        name: data.name || data.user?.name || userId,
        ...(data.token ? { token: data.token } : {}),
        ...(data.studentProfileId ? { studentProfileId: data.studentProfileId } : {}),
        authMode: 'erp'
      };
      setAuthSession(session);

      return {
        ...session,
        redirectUrl: data.redirectUrl || targetMeta.redirectPath
      };
    }

    if (response.status === 401 || response.status === 403) {
      throw new Error(
        data.message ||
          `Invalid ${roleInfo.idTypeLabel} or password. Please verify your ERP credentials and try again.`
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
