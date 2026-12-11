import { useCallback, useEffect, useState } from 'react';
import StudentLoginPage from '../pages/auth/StudentLoginPage.jsx';
import TeacherPanel from '../pages/teacher/TeacherPanel.jsx';
import AdminPanel from '../pages/admin/AdminPanel.jsx';
import StudentPanel from '../pages/student/StudentPanel.jsx';

export const PORTAL_ROUTES = {
  LOGIN: '/',
  ADMIN: '/admin',
  TEACHER: '/teacher',
  STUDENT: '/student'
};

const ROUTE_TITLES = {
  login: 'Student Login | StreamLine Tech Examination Portal',
  teacher: 'Teacher Panel | StreamLine Tech Examination Portal',
  admin: 'Admin Panel | StreamLine Tech Examination Portal',
  student: 'Student Portal | StreamLine Tech Examination Portal'
};

/**
 * Resolves pathname to role panel while ensuring removed modules (e.g. Settings/Admin Reports)
 * cannot be loaded via direct legacy URLs.
 */
export function resolveRoute(pathname) {
  const path = (pathname || '/').toLowerCase();
  if (path.startsWith('/admin')) return 'admin';
  if (path.startsWith('/teacher')) return 'teacher';
  if (path.startsWith('/student')) return 'student';
  return 'login';
}

export default function AppRouter() {
  const [route, setRoute] = useState(() =>
    resolveRoute(window.location.pathname)
  );

  useEffect(() => {
    document.title = ROUTE_TITLES[route] || ROUTE_TITLES.login;
  }, [route]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigatePath = useCallback((nextPath) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(resolveRoute(nextPath));
  }, []);

  if (route === 'admin') {
    return <AdminPanel onNavigatePath={navigatePath} />;
  }
  if (route === 'teacher') {
    return <TeacherPanel onNavigatePath={navigatePath} />;
  }
  if (route === 'student') {
    return <StudentPanel onNavigatePath={navigatePath} />;
  }
  return <StudentLoginPage />;
}
