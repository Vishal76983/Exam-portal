/**
 * Course Details View (Teacher Panel — My Courses & Subjects)
 *
 * Displays a focused, tabbed view for the selected course:
 *   - Overview: course metadata, assigned subjects summary, average attendance
 *   - Subjects: searchable subject list; clicking a subject reveals its enrolled roster
 *   - Students: searchable/filterable paginated table; clicking a row opens a compact details panel
 *   - Timetable: day-wise weekly schedule scoped strictly to this course
 */
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  Layers,
  Mail,
  MapPin,
  Search,
  UserCheck,
  Users,
  X
} from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { getInitials } from '../../utils/formatters.js';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const STUDENTS_PAGE_SIZE = 6;

function StudentDetailsPanel({ student, course, courseSubjects, onClose }) {
  if (!student) return null;
  const enrolledSubjects = courseSubjects.filter((s) =>
    (student.subjects || []).includes(s.id)
  );
  const att = Number(student.attendance) || 0;
  const isEligible = att >= 80;

  return (
    <aside className="tc-student-drawer" aria-label="Student details">
      <div className="tc-drawer-header">
        <div className="tc-drawer-identity">
          <div className="tc-avatar">{getInitials(student.name)}</div>
          <div>
            <h4 className="tc-drawer-name">{student.name}</h4>
            <p className="tc-drawer-id">{student.id}</p>
          </div>
        </div>
        <button
          type="button"
          className="tc-icon-btn"
          aria-label="Close student details"
          onClick={onClose}
        >
          <X size={16} />
        </button>
      </div>

      <div className="tc-drawer-body">
        <div className="tc-drawer-field">
          <span className="tc-drawer-label">
            <Mail size={13} /> Institutional Email
          </span>
          <span className="tc-drawer-value">{student.email}</span>
        </div>

        <div className="tc-drawer-grid">
          <div className="tc-drawer-field">
            <span className="tc-drawer-label">
              <Layers size={13} /> Batch
            </span>
            <span className="tc-drawer-value">{student.batch}</span>
          </div>
          <div className="tc-drawer-field">
            <span className="tc-drawer-label">
              <BookOpen size={13} /> Course
            </span>
            <span className="tc-drawer-value">{course.name}</span>
          </div>
        </div>

        <div className="tc-drawer-field">
          <div className="tc-attendance-row">
            <span className="tc-drawer-label">
              <UserCheck size={13} /> Attendance
            </span>
            <StatusBadge status={`${att}%`} />
          </div>
          <div className="tc-progress-track">
            <div
              className={`tc-progress-fill ${isEligible ? 'is-good' : 'is-warn'}`}
              style={{ width: `${Math.min(100, att)}%` }}
            />
          </div>
          <small className="tc-drawer-hint">
            {isEligible
              ? 'Meets the 80% attendance threshold.'
              : 'Below the 80% attendance threshold.'}
          </small>
        </div>

        <div className="tc-drawer-field">
          <span className="tc-drawer-label">
            <GraduationCap size={13} /> Enrolled Subjects ({enrolledSubjects.length})
          </span>
          <div className="tc-chip-list">
            {enrolledSubjects.length ? (
              enrolledSubjects.map((sub) => (
                <span key={sub.id} className="tc-subject-chip">
                  <strong>{sub.code}</strong> {sub.name}
                </span>
              ))
            ) : (
              <span className="tc-drawer-hint">No subjects mapped.</span>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}

export default function TeacherCourseDetail({
  course,
  state,
  initialSubjectId = 'ALL',
  onBack
}) {
  const [activeTab, setActiveTab] = useState('overview'); // overview | subjects | students | timetable
  const [subjectSearch, setSubjectSearch] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState(
    initialSubjectId !== 'ALL' ? initialSubjectId : null
  );
  const [studentSearch, setStudentSearch] = useState('');
  const [studentSubjectFilter, setStudentSubjectFilter] = useState(initialSubjectId);
  const [attendanceFilter, setAttendanceFilter] = useState('ALL');
  const [studentPage, setStudentPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const courseSubjects = useMemo(
    () => (state.subjects || []).filter((s) => s.courseId === course.courseId),
    [state.subjects, course.courseId]
  );

  const courseStudents = useMemo(
    () => (state.students || []).filter((stu) => stu.courseId === course.courseId),
    [state.students, course.courseId]
  );

  const enrolledDisplayCount = course.enrolledStudentsCount || courseStudents.length;

  const avgAttendance = useMemo(() => {
    if (!courseStudents.length) return 0;
    const sum = courseStudents.reduce((acc, s) => acc + (Number(s.attendance) || 0), 0);
    return Math.round(sum / courseStudents.length);
  }, [courseStudents]);

  const subjectCodeSet = useMemo(
    () => new Set(courseSubjects.map((s) => s.code)),
    [courseSubjects]
  );

  const courseTimetable = useMemo(
    () =>
      (state.timetable || []).filter(
        (slot) => slot.batch === course.batch || subjectCodeSet.has(slot.subjectCode)
      ),
    [state.timetable, course.batch, subjectCodeSet]
  );

  const activeDays = useMemo(() => {
    const grouped = {};
    WEEKDAYS.forEach((day) => {
      grouped[day] = courseTimetable.filter((slot) => slot.day === day);
    });
    return WEEKDAYS.filter((day) => grouped[day].length > 0).map((day) => ({
      day,
      slots: grouped[day]
    }));
  }, [courseTimetable]);

  const filteredSubjects = useMemo(() => {
    const q = subjectSearch.trim().toLowerCase();
    if (!q) return courseSubjects;
    return courseSubjects.filter(
      (s) =>
        s.code.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        String(s.credits).includes(q)
    );
  }, [courseSubjects, subjectSearch]);

  const selectedSubject = useMemo(
    () => courseSubjects.find((s) => s.id === selectedSubjectId) || null,
    [courseSubjects, selectedSubjectId]
  );

  const selectedSubjectStudents = useMemo(() => {
    if (!selectedSubject) return [];
    return courseStudents.filter((stu) =>
      (stu.subjects || []).includes(selectedSubject.id)
    );
  }, [courseStudents, selectedSubject]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return courseStudents.filter((stu) => {
      if (
        studentSubjectFilter !== 'ALL' &&
        !(stu.subjects || []).includes(studentSubjectFilter)
      ) {
        return false;
      }
      if (attendanceFilter === 'ELIGIBLE' && (Number(stu.attendance) || 0) < 80) {
        return false;
      }
      if (attendanceFilter === 'LOW' && (Number(stu.attendance) || 0) >= 80) {
        return false;
      }
      if (!q) return true;
      return (
        stu.id.toLowerCase().includes(q) ||
        stu.name.toLowerCase().includes(q) ||
        stu.email.toLowerCase().includes(q) ||
        stu.batch.toLowerCase().includes(q)
      );
    });
  }, [courseStudents, studentSearch, studentSubjectFilter, attendanceFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / STUDENTS_PAGE_SIZE));

  useEffect(() => {
    setStudentPage(1);
  }, [studentSearch, studentSubjectFilter, attendanceFilter, course.courseId]);

  const pagedStudents = useMemo(() => {
    const safePage = Math.min(studentPage, totalPages);
    const start = (safePage - 1) * STUDENTS_PAGE_SIZE;
    return filteredStudents.slice(start, start + STUDENTS_PAGE_SIZE);
  }, [filteredStudents, studentPage, totalPages]);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Layers },
    { id: 'subjects', label: `Subjects (${courseSubjects.length})`, icon: BookOpen },
    { id: 'students', label: `Students (${courseStudents.length})`, icon: Users },
    { id: 'timetable', label: `Timetable (${courseTimetable.length})`, icon: Calendar }
  ];

  return (
    <div className="tc-detail-wrap">
      {/* Back Action & Course Header */}
      <button type="button" className="tc-back-btn" onClick={onBack}>
        <ArrowLeft size={16} />
        Back to Courses
      </button>

      <section className="tc-detail-hero">
        <div className="tc-detail-hero-main">
          <div className="tc-hero-badges">
            <span className="tc-code-pill">{course.code || course.courseId}</span>
            <span className="tc-id-pill">{course.courseId}</span>
            <StatusBadge status={course.status} />
          </div>
          <h2 className="tc-detail-title">{course.name}</h2>
          <p className="tc-detail-desc">{course.description}</p>
        </div>

        <div className="tc-detail-hero-stats">
          <div className="tc-mini-stat">
            <span className="tc-mini-stat-label">Batch</span>
            <strong className="tc-mini-stat-val">{course.batch}</strong>
          </div>
          <div className="tc-mini-stat">
            <span className="tc-mini-stat-label">Duration</span>
            <strong className="tc-mini-stat-val">{course.duration}</strong>
          </div>
          <div className="tc-mini-stat">
            <span className="tc-mini-stat-label">Enrolled</span>
            <strong className="tc-mini-stat-val">{enrolledDisplayCount}</strong>
          </div>
          <div className="tc-mini-stat">
            <span className="tc-mini-stat-label">Subjects</span>
            <strong className="tc-mini-stat-val">{courseSubjects.length}</strong>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="tc-tabs-bar" role="tablist" aria-label="Course details tabs">
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`tc-tab-btn ${isActive ? 'is-active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              <Icon size={15} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="tc-overview-grid">
          <article className="panel-card tc-card-flush">
            <div className="panel-header">
              <h3 className="panel-title">Course Information</h3>
              <span className="badge badge-blue">Session {course.academicSession}</span>
            </div>
            <div className="tc-info-grid">
              <div className="tc-info-box">
                <span className="tc-info-label">Course Code</span>
                <strong className="tc-info-value">{course.code || course.courseId}</strong>
              </div>
              <div className="tc-info-box">
                <span className="tc-info-label">Assigned Batch</span>
                <strong className="tc-info-value">{course.batch}</strong>
              </div>
              <div className="tc-info-box">
                <span className="tc-info-label">Duration</span>
                <strong className="tc-info-value">{course.duration}</strong>
              </div>
              <div className="tc-info-box">
                <span className="tc-info-label">Assigned Faculty</span>
                <strong className="tc-info-value">{course.assignedTeacherName}</strong>
              </div>
              <div className="tc-info-box">
                <span className="tc-info-label">Total Enrolled Students</span>
                <strong className="tc-info-value">
                  {enrolledDisplayCount} ({courseStudents.length} in roster view)
                </strong>
              </div>
              <div className="tc-info-box">
                <span className="tc-info-label">Average Attendance</span>
                <strong className="tc-info-value">{avgAttendance}%</strong>
              </div>
            </div>
          </article>

          <article className="panel-card tc-card-flush">
            <div className="panel-header">
              <h3 className="panel-title">Assigned Subjects ({courseSubjects.length})</h3>
              <button
                type="button"
                className="dash-link"
                onClick={() => setActiveTab('subjects')}
              >
                Manage View
              </button>
            </div>
            <div className="tc-subject-summary-list">
              {courseSubjects.map((sub) => {
                const count = courseStudents.filter((s) =>
                  (s.subjects || []).includes(sub.id)
                ).length;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    className="tc-subject-summary-item"
                    onClick={() => {
                      setSelectedSubjectId(sub.id);
                      setActiveTab('subjects');
                    }}
                  >
                    <div>
                      <span className="tc-subject-code">{sub.code}</span>
                      <p className="tc-subject-name">{sub.name}</p>
                    </div>
                    <div className="tc-subject-meta">
                      <span>{sub.credits} Credits</span>
                      <span>{count} Students</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </article>
        </div>
      )}

      {activeTab === 'subjects' && (
        <article className="panel-card tc-card-flush">
          <div className="tc-toolbar">
            <div className="tc-search-box">
              <Search size={15} className="tc-search-icon" />
              <input
                type="search"
                className="form-input tc-search-input"
                placeholder="Search subjects by code, name or credits..."
                value={subjectSearch}
                onChange={(e) => setSubjectSearch(e.target.value)}
              />
            </div>
            {selectedSubject && (
              <button
                type="button"
                className="btn btn-view btn-sm"
                onClick={() => setSelectedSubjectId(null)}
              >
                Clear Subject Selection
              </button>
            )}
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Subject Code</th>
                  <th>Subject Name</th>
                  <th>Credits</th>
                  <th>Enrolled Students</th>
                  <th className="table-actions-col">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubjects.length ? (
                  filteredSubjects.map((sub) => {
                    const count = courseStudents.filter((s) =>
                      (s.subjects || []).includes(sub.id)
                    ).length;
                    const isPicked = selectedSubjectId === sub.id;
                    return (
                      <tr
                        key={sub.id}
                        className={`tc-clickable-row ${isPicked ? 'is-active' : ''}`}
                        onClick={() =>
                          setSelectedSubjectId(isPicked ? null : sub.id)
                        }
                      >
                        <td>
                          <strong>{sub.code}</strong>
                        </td>
                        <td>{sub.name}</td>
                        <td>{sub.credits}</td>
                        <td>{count} Students</td>
                        <td className="table-actions-col">
                          <button
                            type="button"
                            className={`btn ${isPicked ? 'btn-primary' : 'btn-view'} btn-sm`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedSubjectId(isPicked ? null : sub.id);
                            }}
                          >
                            {isPicked ? 'Viewing Roster' : 'View Details'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="empty-state">
                      No subjects match &ldquo;{subjectSearch}&rdquo;.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {selectedSubject && (
            <div className="tc-inline-subject-panel">
              <div className="tc-inline-panel-header">
                <div>
                  <span className="tc-subject-code">{selectedSubject.code}</span>
                  <h4 className="tc-inline-panel-title">
                    {selectedSubject.name} — Enrolled Students ({selectedSubjectStudents.length})
                  </h4>
                  <small style={{ color: 'var(--text-muted)' }}>
                    Batch {selectedSubject.batch} • {selectedSubject.credits} Credits • Session {selectedSubject.session}
                  </small>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setStudentSubjectFilter(selectedSubject.id);
                    setActiveTab('students');
                  }}
                >
                  Open in Students Tab
                </button>
              </div>

              <div className="tc-mini-roster">
                {selectedSubjectStudents.length ? (
                  selectedSubjectStudents.map((stu) => (
                    <button
                      key={stu.id}
                      type="button"
                      className="tc-mini-student-chip"
                      onClick={() => {
                        setSelectedStudent(stu);
                        setStudentSubjectFilter(selectedSubject.id);
                        setActiveTab('students');
                      }}
                    >
                      <span className="tc-mini-avatar">{getInitials(stu.name)}</span>
                      <div className="tc-mini-student-info">
                        <strong>{stu.name}</strong>
                        <small>{stu.id}</small>
                      </div>
                      <StatusBadge status={`${stu.attendance}%`} />
                    </button>
                  ))
                ) : (
                  <p className="empty-state" style={{ margin: 0 }}>
                    No enrolled students found for this subject.
                  </p>
                )}
              </div>
            </div>
          )}
        </article>
      )}

      {activeTab === 'students' && (
        <div className={`tc-students-layout ${selectedStudent ? 'has-drawer' : ''}`}>
          <article className="panel-card tc-card-flush">
            <div className="tc-toolbar">
              <div className="tc-search-box">
                <Search size={15} className="tc-search-icon" />
                <input
                  type="search"
                  className="form-input tc-search-input"
                  placeholder="Search by student ID, name or email..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                />
              </div>
              <select
                className="form-select"
                aria-label="Filter by subject"
                value={studentSubjectFilter}
                onChange={(e) => setStudentSubjectFilter(e.target.value)}
              >
                <option value="ALL">All Course Subjects</option>
                {courseSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} – {s.name}
                  </option>
                ))}
              </select>
              <select
                className="form-select"
                aria-label="Filter by attendance"
                value={attendanceFilter}
                onChange={(e) => setAttendanceFilter(e.target.value)}
              >
                <option value="ALL">All Attendance</option>
                <option value="ELIGIBLE">80% &amp; Above</option>
                <option value="LOW">Below 80%</option>
              </select>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Student Name</th>
                    <th>Institutional Email</th>
                    <th>Batch</th>
                    <th>Attendance</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedStudents.length ? (
                    pagedStudents.map((stu) => {
                      const isActive = selectedStudent?.id === stu.id;
                      return (
                        <tr
                          key={stu.id}
                          className={`tc-clickable-row ${isActive ? 'is-active' : ''}`}
                          onClick={() => setSelectedStudent(isActive ? null : stu)}
                        >
                          <td>
                            <strong>{stu.id}</strong>
                          </td>
                          <td>{stu.name}</td>
                          <td>{stu.email}</td>
                          <td>{stu.batch}</td>
                          <td>
                            <StatusBadge status={`${stu.attendance}%`} />
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="empty-state">
                        No students match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {filteredStudents.length > STUDENTS_PAGE_SIZE && (
              <div className="pagination-bar">
                <span className="pagination-summary">
                  Showing {(Math.min(studentPage, totalPages) - 1) * STUDENTS_PAGE_SIZE + 1}–
                  {Math.min(
                    Math.min(studentPage, totalPages) * STUDENTS_PAGE_SIZE,
                    filteredStudents.length
                  )}{' '}
                  of {filteredStudents.length} students
                </span>
                <div className="pagination-controls">
                  <button
                    type="button"
                    className="btn btn-view btn-sm"
                    disabled={studentPage <= 1}
                    onClick={() => setStudentPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft size={14} /> Prev
                  </button>
                  <span className="tc-page-indicator">
                    Page {Math.min(studentPage, totalPages)} of {totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-view btn-sm"
                    disabled={studentPage >= totalPages}
                    onClick={() => setStudentPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </article>

          {selectedStudent && (
            <StudentDetailsPanel
              student={selectedStudent}
              course={course}
              courseSubjects={courseSubjects}
              onClose={() => setSelectedStudent(null)}
            />
          )}
        </div>
      )}

      {activeTab === 'timetable' && (
        <article className="panel-card tc-card-flush">
          <div className="panel-header">
            <h3 className="panel-title">Weekly Schedule — {course.name}</h3>
            <span className="badge badge-blue">Batch {course.batch}</span>
          </div>

          {activeDays.length ? (
            <div className="tc-timetable-grid">
              {activeDays.map(({ day, slots }) => (
                <div key={day} className="tc-day-column">
                  <div className="tc-day-header">
                    <Calendar size={14} />
                    <span>{day}</span>
                  </div>
                  <div className="tc-day-slots">
                    {slots.map((slot, idx) => (
                      <div key={`${day}-${slot.time}-${idx}`} className="tc-slot-card">
                        <div className="tc-slot-time">
                          <Clock size={12} />
                          <span>{slot.time}</span>
                        </div>
                        <p className="tc-slot-subject">
                          <strong>{slot.subjectCode}</strong> – {slot.subjectName}
                        </p>
                        <div className="tc-slot-footer">
                          <span className="badge badge-slate">{slot.batch}</span>
                          <span className="tc-slot-room">
                            <MapPin size={12} />
                            {slot.room}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="tc-empty-block">
              <Calendar size={28} />
              <p>No weekly timetable slots scheduled for Batch {course.batch} yet.</p>
            </div>
          )}
        </article>
      )}
    </div>
  );
}
