import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import { IS_DEMO_MODE } from '../services/apiClient';
import { DEMO_STUDENTS } from '../data/mockData';
import { STORAGE_KEYS, loadFromStorage, saveToStorage } from '../utils/storage';

const AuthContext = createContext(null);

export function AuthProvider({
  children,
  externalUser = null,
  onExternalLogout = null,
}) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    if (externalUser) {
      const storedStudents = loadFromStorage(STORAGE_KEYS.STUDENTS, null);
      const baseList = Array.isArray(storedStudents) && storedStudents.length > 0
        ? storedStudents
        : DEMO_STUDENTS;
      const base =
        baseList.find((s) => s.id === (externalUser.id || DEMO_STUDENTS[0].id)) ||
        baseList[0] ||
        DEMO_STUDENTS[0];
      const { password: _removed, ...safeBase } = base;
      const mergedUser = {
        ...safeBase,
        ...externalUser,
        role: externalUser.role || 'STUDENT',
        enrolledCourseIds:
          externalUser.enrolledCourseIds || safeBase.enrolledCourseIds,
        enrollmentHistory:
          externalUser.enrollmentHistory || safeBase.enrollmentHistory,
      };
      const initialSession = {
        token: externalUser.token || `erp-session-${mergedUser.id}`,
        role: mergedUser.role,
        user: mergedUser,
      };
      saveToStorage(STORAGE_KEYS.AUTH_SESSION, initialSession);
      setSession(initialSession);
      if (!IS_DEMO_MODE && externalUser.token) {
        authService
          .getCurrentSession()
          .then((freshUser) => {
            if (!active || !freshUser) return;
            const resolved = freshUser.user || freshUser;
            const nextSession = { ...initialSession, user: resolved };
            saveToStorage(STORAGE_KEYS.AUTH_SESSION, nextSession);
            setSession(nextSession);
          })
          .catch(() => {});
      }
      setLoading(false);
      return () => {
        active = false;
      };
    }

    authService
      .getCurrentSession()
      .then(async (data) => {
        if (!active) return;
        if (data?.user) {
          setSession(data);
        } else {
          const demoSession = await authService.login({
            email: DEMO_STUDENTS[0].email,
            password: DEMO_STUDENTS[0].password,
            rememberMe: true,
          });
          if (active) setSession(demoSession);
        }
      })
      .catch(() => {
        if (active) setSession(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [externalUser]);

  const updateProfile = async (updates) => {
    if (!session?.user?.id) return null;
    const updatedUser = await authService.updateProfile(session.user.id, updates);
    setSession((prev) => (prev ? { ...prev, user: updatedUser } : prev));
    return updatedUser;
  };

  const logout = () => {
    authService.logout();
    if (typeof onExternalLogout === 'function') {
      setSession(null);
      onExternalLogout();
      return;
    }
    // Re-initialize default student session when running standalone without login pages
    authService
      .login({
        email: DEMO_STUDENTS[0].email,
        password: DEMO_STUDENTS[0].password,
        rememberMe: true,
      })
      .then((demoSession) => setSession(demoSession))
      .catch(() => setSession(null));
  };

  const value = useMemo(
    () => ({
      session,
      user: session?.user || null,
      role: session?.role || session?.user?.role || null,
      isAuthenticated: Boolean(session?.token && session?.user),
      loading,
      updateProfile,
      logout,
    }),
    [session, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
