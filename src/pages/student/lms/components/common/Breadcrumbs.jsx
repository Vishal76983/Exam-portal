import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

const LABELS = {
  dashboard: 'Dashboard',
  courses: 'My Courses',
  lectures: 'Video Lectures',
  materials: 'Study Materials',
  assignments: 'Assignments',
  exams: 'Online Exams',
  results: 'Results & Analytics',
  viva: 'Viva Examinations',
  certificates: 'Certificates',
  notifications: 'Notifications',
  doubts: 'Doubt Resolution',
  profile: 'Profile & Settings',
  attempt: 'Exam Session',
};

export default function Breadcrumbs({ customTitle = null }) {
  const location = useLocation();
  const segments = location.pathname.split('/').filter(Boolean);

  if (segments.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500 mb-4 flex-wrap">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1 text-slate-500 hover:text-brand transition-colors"
      >
        <Home className="w-3.5 h-3.5" />
        <span>Home</span>
      </Link>

      {segments.map((seg, idx) => {
        const path = `/${segments.slice(0, idx + 1).join('/')}`;
        const isLast = idx === segments.length - 1;
        const label =
          isLast && customTitle
            ? customTitle
            : LABELS[seg] || seg.replace(/-/g, ' ');

        return (
          <span key={path} className="inline-flex items-center gap-1.5">
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            {isLast ? (
              <span className="font-semibold text-navy capitalize">{label}</span>
            ) : (
              <Link
                to={path}
                className="hover:text-brand transition-colors capitalize"
              >
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
