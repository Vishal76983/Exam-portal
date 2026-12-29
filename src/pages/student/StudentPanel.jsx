import { useCallback, useEffect, useMemo } from 'react';
import LmsStudentPanel from './lms/pages/student/StudentPanel.jsx';
import {
  clearAuthSession,
  getAuthSession
} from '../../services/erpAuthService.js';
import { loadState } from '../../services/erpPortalService.js';
import { AdminERPService } from '../../services/adminErpService.js';

/**
 * ERP Portal wrapper for the Student LMS module.
 * Bridges the root ERP auth session and directory records into the Student LMS
 * `StudentPanel` while keeping logout and theme state isolated from other roles.
 */
export default function StudentPanel({
  onNavigatePath,
  authenticatedStudentId,
  session = null,
  user = null,
  student = null,
  onLogout = null,
  initialRoute = '/dashboard'
}) {
  const resolvedUser = useMemo(() => {
    if (user || student) {
      return user || student;
    }

    const activeSession = session || getAuthSession();
    const targetId = (authenticatedStudentId || activeSession?.userId || '').trim();
    const directoryStudents = AdminERPService.getAllStudents(loadState());
    const matchedStudent = targetId
      ? directoryStudents.find(
          (item) => item.id.toUpperCase() === targetId.toUpperCase()
        )
      : null;

    if (!targetId && !activeSession) {
      return null;
    }

    if (!matchedStudent && activeSession?.authMode !== 'erp') {
      return {
        id: 'stu-101',
        role: 'STUDENT'
      };
    }

    return {
      id: activeSession?.studentProfileId || 'stu-101',
      studentId: matchedStudent?.id || targetId,
      name: matchedStudent?.name || activeSession?.name,
      ...(matchedStudent?.email ? { email: matchedStudent.email } : {}),
      ...(matchedStudent?.batch ? { batch: matchedStudent.batch } : {}),
      ...(activeSession?.token ? { token: activeSession.token } : {}),
      role: 'STUDENT'
    };
  }, [authenticatedStudentId, session, student, user]);

  useEffect(() => {
    return () => {
      document.documentElement.classList.remove('dark');
    };
  }, []);

  const handleLogout = useCallback(() => {
    document.documentElement.classList.remove('dark');

    if (typeof onLogout === 'function') {
      onLogout();
      return;
    }

    clearAuthSession();
    if (typeof onNavigatePath === 'function') {
      onNavigatePath('/');
    } else {
      window.location.assign('/');
    }
  }, [onLogout, onNavigatePath]);

  return (
    <LmsStudentPanel
      user={resolvedUser}
      onLogout={handleLogout}
      initialRoute={initialRoute}
    />
  );
}
