import { MemoryRouter, Navigate, Route, Routes, useInRouterContext } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '../../context/AuthContext';
import { NotificationProvider } from '../../context/NotificationContext';
import { ThemeProvider } from '../../context/ThemeContext';
import ProtectedRoute from '../../routes/ProtectedRoute';
import MainLayout from '../../components/layout/MainLayout';

// Student Portal Pages
import DashboardPage from '../dashboard/DashboardPage';
import CoursesPage from '../courses/CoursesPage';
import CourseDetailPage from '../courses/CourseDetailPage';
import LecturesPage from '../lectures/LecturesPage';
import MaterialsPage from '../materials/MaterialsPage';
import AssignmentsPage from '../assignments/AssignmentsPage';
import ExamsPage from '../exams/ExamsPage';
import ExamAttemptPage from '../exams/ExamAttemptPage';
import ResultsPage from '../results/ResultsPage';
import VivaPage from '../viva/VivaPage';
import CertificatesPage from '../certificates/CertificatesPage';
import NotificationsPage from '../notifications/NotificationsPage';
import DoubtsPage from '../doubts/DoubtsPage';
import ProfilePage from '../profile/ProfilePage';

export function StudentRoutes() {
  return (
    <Routes>
      <Route element={<ProtectedRoute allowedRoles={['STUDENT']} />}>
        <Route element={<MainLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/courses/:courseId" element={<CourseDetailPage />} />
          <Route path="/lectures" element={<LecturesPage />} />
          <Route path="/materials" element={<MaterialsPage />} />
          <Route path="/assignments" element={<AssignmentsPage />} />
          <Route path="/exams" element={<ExamsPage />} />
          <Route path="/exams/:examId/attempt" element={<ExamAttemptPage />} />
          <Route path="/results" element={<ResultsPage />} />
          <Route path="/viva" element={<VivaPage />} />
          <Route path="/certificates" element={<CertificatesPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/doubts" element={<DoubtsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}

/**
 * Drop-in StudentPanel entry component for Multi-Role ERP integration.
 * Accepts optional `user` / `student` and `onLogout` props from the host ERP.
 */
export default function StudentPanel({
  user = null,
  student = null,
  onLogout = null,
  initialRoute = '/dashboard',
}) {
  const inRouter = useInRouterContext();
  const resolvedUser = user || student || null;

  const content = (
    <ThemeProvider>
      <AuthProvider externalUser={resolvedUser} onExternalLogout={onLogout}>
        <NotificationProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3200,
              style: {
                borderRadius: '12px',
                background: '#142B4A',
                color: '#FFFFFF',
                fontSize: '13px',
              },
            }}
          />
          <StudentRoutes />
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );

  if (inRouter) {
    return content;
  }

  return <MemoryRouter initialEntries={[initialRoute]}>{content}</MemoryRouter>;
}
