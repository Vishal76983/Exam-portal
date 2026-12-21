import { useCallback, useEffect, useState } from 'react';
import StudentLoginPage from '../pages/auth/StudentLoginPage.jsx';
import TeacherPanel from '../pages/teacher/TeacherPanel.jsx';
import AdminPanel from '../pages/admin/AdminPanel.jsx';
import StudentPanel from '../pages/student/StudentPanel.jsx';
import {
  ROLE_META,
  getAuthSession
} from '../services/erpAuthService.js';

export const PORTAL_ROUTES = {
  LOGIN: '/',
  ADMIN: '/admin',
  TEACHER: '/teacher',
  STUDENT: '/student'
};

const ROUTE_TITLES = {
  login: 'Login | StreamLine Tech Examination Portal',
  teacher: 'Teacher Panel | StreamLine Tech Examination Portal',
  admin: 'Admin Panel | StreamLine Tech Examination Portal',
  student: 'Student Portal | StreamLine Tech Examination Portal'
};

/**
 * Resolves pathname to requested panel identifier.
 */
export function resolveRoute(pathname) {
  const path = (pathname || '/').toLowerCase();
  if (path.startsWith('/admin')) return 'admin';
  if (path.startsWith('/teacher')) return 'teacher';
  if (path.startsWith('/student')) return 'student';
  return 'login';
}

/**
 * Enforces role-based route protection on client navigation:
 * - Unauthenticated users attempting to open /admin, /teacher, or /student are returned to / with a prompt.
 * - Authenticated users changing the URL to another role's panel are redirected back to their own role panel.
 */
function guardRoute(pathname) {
  const requested = resolveRoute(pathname);
  const session = getAuthSession();

  if (requested === 'login') {
    return { activeRoute: 'login', session, loginNotice: null };
  }

  if (!session) {
    const requestedLabel = ROLE_META[requested]?.label || 'portal';
    if (window.location.pathname !== PORTAL_ROUTES.LOGIN) {
      window.history.replaceState({}, '', PORTAL_ROUTES.LOGIN);
    }
    return {
      activeRoute: 'login',
      session: null,
      loginNotice: `Authentication required: Please sign in with your ERP credentials to access the ${requestedLabel} dashboard.`
    };
  }

  if (session.role !== requested) {
    const authorizedPath =
      ROLE_META[session.role]?.redirectPath || PORTAL_ROUTES.LOGIN;
    if (window.location.pathname !== authorizedPath) {
      window.history.replaceState({}, '', authorizedPath);
    }
    return {
      activeRoute: session.role,
      session,
      loginNotice: null
    };
  }

  return { activeRoute: requested, session, loginNotice: null };
}

export default function AppRouter() {
  const [routeState, setRouteState] = useState(() =>
    guardRoute(window.location.pathname)
  );

  useEffect(() => {
    document.title = ROUTE_TITLES[routeState.activeRoute] || ROUTE_TITLES.login;
  }, [routeState.activeRoute]);

  useEffect(() => {
    const syncRoute = () => {
      setRouteState(guardRoute(window.location.pathname));
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const navigatePath = useCallback((nextPath) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRouteState(guardRoute(nextPath));
  }, []);

  const handleLoginSuccess = useCallback((authResult) => {
    const targetPath =
      authResult?.redirectUrl ||
      ROLE_META[authResult?.role]?.redirectPath ||
      PORTAL_ROUTES.LOGIN;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRouteState(guardRoute(targetPath));
  }, []);

  if (routeState.activeRoute === 'admin') {
    return <AdminPanel onNavigatePath={navigatePath} />;
  }
  if (routeState.activeRoute === 'teacher') {
    return <TeacherPanel onNavigatePath={navigatePath} />;
  }
  if (routeState.activeRoute === 'student') {
    return (
      <StudentPanel
        onNavigatePath={navigatePath}
        authenticatedStudentId={routeState.session?.userId}
        session={routeState.session}
      />
    );
  }
  return (
    <StudentLoginPage
      onLoginSuccess={handleLoginSuccess}
      initialNotice={routeState.loginNotice}
    />
  );
}
