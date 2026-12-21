import { Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DashboardSkeleton } from '../components/common/SkeletonLoader';
import ErrorState from '../components/common/ErrorState';

export default function ProtectedRoute({ allowedRoles = ['STUDENT'] }) {
  const { isAuthenticated, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-bg p-8 max-w-6xl mx-auto">
        <DashboardSkeleton />
      </div>
    );
  }

  if (!isAuthenticated || (allowedRoles.length > 0 && !allowedRoles.includes(role))) {
    return (
      <div className="min-h-screen bg-surface-bg flex items-center justify-center p-6">
        <div className="max-w-md w-full">
          <ErrorState
            title="Student Session Unavailable"
            message="Please sign in through your ERP portal to access the Student LMS."
          />
        </div>
      </div>
    );
  }

  return <Outlet />;
}
