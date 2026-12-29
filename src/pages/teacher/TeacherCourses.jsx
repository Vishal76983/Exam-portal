/**
 * My Courses & Subjects (Teacher Panel)
 *
 * Clean, card-first course catalog:
 *   1. Summary header with Academic Session badge & 3 KPI stat cards
 *   2. Search + Course, Subject & Batch filters
 *   3. Responsive 3-column grid of assigned course cards
 *   4. Clicking "View Details" opens the dedicated tabbed TeacherCourseDetail view
 */
import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  GraduationCap,
  Layers,
  RotateCcw,
  Search,
  Users
} from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import TeacherCourseDetail from './TeacherCourseDetail.jsx';

export default function TeacherCourses({ state, initialFilter }) {
  const [search, setSearch] = useState(initialFilter?.search || '');
  const [courseFilter, setCourseFilter] = useState(initialFilter?.courseId || 'ALL');
  const [subjectFilter, setSubjectFilter] = useState(initialFilter?.subjectId || 'ALL');
  const [batchFilter, setBatchFilter] = useState('ALL');
  const [selectedCourseId, setSelectedCourseId] = useState(
    initialFilter?.courseId && initialFilter.courseId !== 'ALL'
      ? initialFilter.courseId
      : null
  );

  const courses = state.courses || [];
  const subjects = state.subjects || [];
  const students = state.students || [];

  const batches = useMemo(
    () => [...new Set(courses.map((c) => c.batch).filter(Boolean))],
    [courses]
  );

  const totalEnrolledStudents = useMemo(
    () =>
      courses.reduce(
        (sum, c) =>
          sum +
          (c.enrolledStudentsCount ||
            students.filter((s) => s.courseId === c.courseId).length),
        0
      ),
    [courses, students]
  );

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((crs) => {
      if (courseFilter !== 'ALL' && crs.courseId !== courseFilter) return false;
      if (batchFilter !== 'ALL' && crs.batch !== batchFilter) return false;
      if (
        subjectFilter !== 'ALL' &&
        !crs.subjects.some((s) => s.id === subjectFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        crs.courseId.toLowerCase().includes(q) ||
        (crs.code || '').toLowerCase().includes(q) ||
        crs.name.toLowerCase().includes(q) ||
        crs.description.toLowerCase().includes(q) ||
        crs.batch.toLowerCase().includes(q) ||
        crs.subjects.some(
          (s) =>
            s.code.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
        )
      );
    });
  }, [courses, search, courseFilter, subjectFilter, batchFilter]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    courseFilter !== 'ALL' ||
    subjectFilter !== 'ALL' ||
    batchFilter !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setCourseFilter('ALL');
    setSubjectFilter('ALL');
    setBatchFilter('ALL');
  };

  const selectedCourse = selectedCourseId
    ? courses.find((c) => c.courseId === selectedCourseId) || null
    : null;

  if (selectedCourse) {
    return (
      <TeacherCourseDetail
        course={selectedCourse}
        state={state}
        initialSubjectId={subjectFilter}
        onBack={() => {
          setSelectedCourseId(null);
          if (initialFilter?.courseId && courseFilter === initialFilter.courseId) {
            setCourseFilter('ALL');
          }
        }}
      />
    );
  }

  return (
    <div className="tc-page">
      {/* Top Page Summary Header */}
      <section className="tc-header-card">
        <div className="tc-header-top">
          <div>
            <h2 className="tc-page-title">My Courses &amp; Subjects</h2>
            <p className="tc-page-subtitle">
              Browse assigned courses, then open any course to explore subjects, students, and weekly schedules.
            </p>
          </div>
          <span className="tc-session-badge">
            <Calendar size={14} />
            Academic Session {state.teacher?.academicSession || '2026–27'}
          </span>
        </div>

        <div className="tc-kpi-grid">
          <div className="tc-kpi-card">
            <div>
              <p className="tc-kpi-label">Assigned Courses</p>
              <p className="tc-kpi-value">{courses.length}</p>
            </div>
            <span className="tc-kpi-icon">
              <BookOpen size={18} />
            </span>
          </div>

          <div className="tc-kpi-card">
            <div>
              <p className="tc-kpi-label">Assigned Subjects</p>
              <p className="tc-kpi-value">{subjects.length}</p>
            </div>
            <span className="tc-kpi-icon">
              <GraduationCap size={18} />
            </span>
          </div>

          <div className="tc-kpi-card">
            <div>
              <p className="tc-kpi-label">Enrolled Students</p>
              <p className="tc-kpi-value">{totalEnrolledStudents}</p>
            </div>
            <span className="tc-kpi-icon">
              <Users size={18} />
            </span>
          </div>
        </div>
      </section>

      {/* Search & Filters */}
      <section className="panel-card tc-filter-panel">
        <div className="tc-filter-grid">
          <div className="tc-search-box">
            <Search size={15} className="tc-search-icon" />
            <input
              type="search"
              className="form-input tc-search-input"
              placeholder="Search course, code, subject or batch..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="form-select"
            aria-label="Filter by course"
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setSubjectFilter('ALL');
            }}
          >
            <option value="ALL">All Courses ({courses.length})</option>
            {courses.map((crs) => (
              <option key={crs.courseId} value={crs.courseId}>
                {crs.code || crs.courseId} – {crs.name}
              </option>
            ))}
          </select>

          <select
            className="form-select"
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
          >
            <option value="ALL">All Subjects</option>
            {subjects
              .filter(
                (s) => courseFilter === 'ALL' || s.courseId === courseFilter
              )
              .map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} – {sub.name}
                </option>
              ))}
          </select>

          <select
            className="form-select"
            aria-label="Filter by batch"
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
          >
            <option value="ALL">All Batches</option>
            {batches.map((b) => (
              <option key={b} value={b}>
                Batch {b}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-view btn-sm tc-reset-btn"
              onClick={resetFilters}
            >
              <RotateCcw size={14} /> Reset
            </button>
          )}
        </div>
      </section>

      {/* Responsive 3-Column Course Card Grid */}
      {filteredCourses.length ? (
        <section className="tc-courses-grid" aria-label="Assigned courses">
          {filteredCourses.map((crs) => {
            const studentCount =
              crs.enrolledStudentsCount ||
              students.filter((s) => s.courseId === crs.courseId).length;
            return (
              <article key={crs.courseId} className="tc-course-card">
                <div className="tc-card-body">
                  <div className="tc-card-top">
                    <div className="tc-card-codes">
                      <span className="tc-code-pill">{crs.code || crs.courseId}</span>
                      <span className="tc-id-text">{crs.courseId}</span>
                    </div>
                    <StatusBadge status={crs.status} />
                  </div>

                  <h3 className="tc-card-title">{crs.name}</h3>
                  <p className="tc-card-desc">{crs.description}</p>
                </div>

                <div className="tc-card-footer-wrap">
                  <div className="tc-card-metrics">
                    <span className="tc-metric">
                      <Layers size={13} />
                      Batch <strong>{crs.batch}</strong>
                    </span>
                    <span className="tc-metric">
                      <Clock size={13} />
                      <strong>{crs.duration}</strong>
                    </span>
                    <span className="tc-metric">
                      <Users size={13} />
                      <strong>{studentCount}</strong> Students
                    </span>
                    <span className="tc-metric">
                      <BookOpen size={13} />
                      <strong>{crs.subjects.length}</strong> Subjects
                    </span>
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary tc-view-btn"
                    onClick={() => setSelectedCourseId(crs.courseId)}
                  >
                    <span>View Details</span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <div className="panel-card tc-empty-block">
          <BookOpen size={30} />
          <p>No assigned courses match your current search or filters.</p>
          {hasActiveFilters && (
            <button type="button" className="btn btn-view btn-sm" onClick={resetFilters}>
              <RotateCcw size={14} /> Clear Filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
