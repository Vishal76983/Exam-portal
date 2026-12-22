import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Calendar, Clock, PlayCircle, Search, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { courseService } from '../../services/courseService';
import { useDebounce } from '../../hooks/useDebounce';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { CardGridSkeleton } from '../../components/common/SkeletonLoader';
import { formatDate } from '../../utils/formatters';

export default function CoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const debouncedSearch = useDebounce(search, 200);

  const loadCourses = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await courseService.getEnrolledCourses(user);
      setCourses(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, [user?.id]);

  const filtered = useMemo(() => {
    return courses.filter((c) => {
      const matchesStatus =
        statusFilter === 'All' || c.computedStatus === statusFilter;
      const q = debouncedSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.instructor?.name.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [courses, statusFilter, debouncedSearch]);

  return (
    <div className="space-y-6">
      <Breadcrumbs />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">My Enrolled Courses</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Courses assigned to {user?.name} ({user?.batch})
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses or instructors..."
              className="input-field pl-10 sm:w-64"
            />
          </div>

          <div className="flex bg-white border border-slate-200 rounded-xl p-1">
            {['All', 'In Progress', 'Completed'].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  statusFilter === status
                    ? 'bg-brand text-white'
                    : 'text-slate-600 hover:text-navy'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <CardGridSkeleton count={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadCourses} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No matching courses found"
          description="Try clearing your search query or switching the course status filter."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('All');
              }}
              className="btn-secondary"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((course) => (
            <div
              key={course.id}
              className="lms-card-hover overflow-hidden flex flex-col"
            >
              <Link to={`/courses/${course.id}`} className="block h-44 relative bg-navy overflow-hidden">
                <img
                  src={course.thumbnail}
                  alt={course.title}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-transparent to-transparent" />
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-navy/90 text-ice text-xs font-bold">
                    {course.code}
                  </span>
                </div>
                <div className="absolute top-3 right-3">
                  <Badge
                    variant={course.computedStatus === 'Completed' ? 'green' : 'blue'}
                  >
                    {course.computedStatus}
                  </Badge>
                </div>
              </Link>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <Link
                    to={`/courses/${course.id}`}
                    className="font-heading font-bold text-base text-navy hover:text-brand transition-colors line-clamp-2"
                  >
                    {course.title}
                  </Link>
                  <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">
                    {course.shortDesc}
                  </p>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-brand" />
                      <span className="font-medium text-navy">{course.instructor?.name}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-brand" />
                      <span>{course.duration}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-brand" />
                      <span>
                        {formatDate(course.startDate)} – {formatDate(course.endDate)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-500">
                      <strong className="text-navy">{course.completedLectures}</strong> completed •{' '}
                      <strong className="text-navy">{course.pendingLectures}</strong> pending
                    </span>
                    <span className="font-bold text-brand">{course.percentage}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-brand transition-all duration-300"
                      style={{ width: `${course.percentage}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 mt-4">
                    <Link to={`/courses/${course.id}`} className="btn-secondary py-2 text-xs">
                      Course Details
                    </Link>
                    <Link
                      to={`/lectures?course=${course.id}`}
                      className="btn-primary py-2 text-xs"
                    >
                      <PlayCircle className="w-4 h-4" />
                      Lectures
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
