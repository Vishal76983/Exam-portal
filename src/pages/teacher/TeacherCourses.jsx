import { useState } from 'react';
import StatusBadge from '../../components/common/StatusBadge.jsx';

export default function TeacherCourses({ state, initialFilter }) {
  const [filter, setFilter] = useState(
    () => initialFilter || { courseId: 'ALL', subjectId: 'ALL', search: '' }
  );

  const q = filter.search.trim().toLowerCase();

  const filteredCourses = state.courses.filter((crs) => {
    if (!q) return true;
    return (
      crs.courseId.toLowerCase().includes(q) ||
      crs.name.toLowerCase().includes(q) ||
      crs.description.toLowerCase().includes(q) ||
      crs.batch.toLowerCase().includes(q) ||
      crs.subjects.some(
        (s) => s.code.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
      )
    );
  });

  const filteredSubjects = state.subjects.filter((sub) => {
    if (filter.courseId !== 'ALL' && sub.courseId !== filter.courseId) return false;
    if (!q) return true;
    return (
      sub.code.toLowerCase().includes(q) ||
      sub.name.toLowerCase().includes(q) ||
      sub.courseName.toLowerCase().includes(q) ||
      sub.batch.toLowerCase().includes(q)
    );
  });

  const selectedSubStudents = state.students.filter((stu) => {
    const matchesCourse =
      filter.courseId === 'ALL' || stu.courseId === filter.courseId;
    const matchesSubject =
      filter.subjectId === 'ALL' || stu.subjects.includes(filter.subjectId);
    const matchesSearch =
      !q ||
      stu.id.toLowerCase().includes(q) ||
      stu.name.toLowerCase().includes(q) ||
      stu.batch.toLowerCase().includes(q);
    return matchesCourse && matchesSubject && matchesSearch;
  });

  return (
    <>
      <div className="role-banner">
        Showing only the <strong>{state.courses.length}</strong> courses assigned to{' '}
        <strong>{state.teacher.name}</strong> ({state.teacher.erpId}) from the
        institutional ERP catalog. Courses assigned to other faculty are hidden.
      </div>

      <article className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              My Assigned Courses ({filteredCourses.length})
            </h2>
            <p className="section-subtitle">
              Select a course card to inspect its subjects and enrolled students.
            </p>
          </div>
          <div className="btn-group">
            {(filter.courseId !== 'ALL' || filter.subjectId !== 'ALL') && (
              <button
                type="button"
                className="btn btn-view btn-sm"
                onClick={() =>
                  setFilter({ courseId: 'ALL', subjectId: 'ALL', search: '' })
                }
              >
                Show All Assigned
              </button>
            )}
            <span className="badge badge-blue">
              Session {state.teacher.academicSession}
            </span>
          </div>
        </div>

        <div className="filter-bar">
          <input
            type="search"
            className="form-input"
            placeholder="Search assigned course, subject, batch, student ID or name..."
            value={filter.search}
            onChange={(e) =>
              setFilter((prev) => ({ ...prev, search: e.target.value }))
            }
          />
          <select
            className="form-select"
            value={filter.courseId}
            onChange={(e) =>
              setFilter((prev) => ({
                ...prev,
                courseId: e.target.value,
                subjectId: 'ALL'
              }))
            }
          >
            <option value="ALL">
              All Assigned Courses ({state.courses.length})
            </option>
            {state.courses.map((crs) => (
              <option key={crs.courseId} value={crs.courseId}>
                {crs.courseId} – {crs.name} ({crs.batch})
              </option>
            ))}
          </select>
          <select
            className="form-select"
            value={filter.subjectId}
            onChange={(e) =>
              setFilter((prev) => ({ ...prev, subjectId: e.target.value }))
            }
          >
            <option value="ALL">All Subjects</option>
            {state.subjects
              .filter(
                (s) => filter.courseId === 'ALL' || s.courseId === filter.courseId
              )
              .map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} – {sub.name}
                </option>
              ))}
          </select>
        </div>

        <div className="course-cards-grid">
          {filteredCourses.length ? (
            filteredCourses.map((crs) => {
              const isSelected = filter.courseId === crs.courseId;
              const studentCount =
                crs.enrolledStudentsCount ||
                state.students.filter((s) => s.courseId === crs.courseId).length;
              return (
                <div
                  key={crs.courseId}
                  className={`course-card ${isSelected ? 'is-selected' : ''}`}
                >
                  <div>
                    <div className="course-card-top">
                      <span className="badge badge-slate">{crs.courseId}</span>
                      <StatusBadge status={crs.status} />
                    </div>
                    <h3 className="course-card-title">{crs.name}</h3>
                    <p className="course-card-desc">{crs.description}</p>
                  </div>

                  <div>
                    <div className="course-card-meta">
                      <div>
                        <strong>Batch:</strong> {crs.batch}
                      </div>
                      <div>
                        <strong>Duration:</strong> {crs.duration}
                      </div>
                      <div>
                        <strong>Students:</strong> {studentCount} Enrolled
                      </div>
                      <div>
                        <strong>Subjects:</strong> {crs.subjects.length}
                      </div>
                      <div>
                        <strong>Session:</strong> {crs.academicSession}
                      </div>
                      <div>
                        <strong>Teacher:</strong> {crs.assignedTeacherName}
                      </div>
                    </div>
                    <div className="course-card-footer">
                      <button
                        type="button"
                        className={`btn ${isSelected ? 'btn-primary' : 'btn-view'} btn-sm`}
                        onClick={() =>
                          setFilter((prev) => ({
                            ...prev,
                            courseId: crs.courseId,
                            subjectId: 'ALL'
                          }))
                        }
                      >
                        {isSelected ? 'Selected Course' : 'View Subjects & Students'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="empty-state">No assigned courses match your search.</p>
          )}
        </div>
      </article>

      <article className="panel-card">
        <div className="panel-header">
          <h2 className="panel-title">
            Assigned Subjects &amp; Subject-wise Student Lists
          </h2>
        </div>

        <div className="table-wrap" style={{ marginBottom: '22px' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Subject Name</th>
                <th>Course &amp; Batch</th>
                <th>Credits</th>
                <th>Enrolled</th>
                <th className="table-actions-col">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredSubjects.length ? (
                filteredSubjects.map((sub) => {
                  const count = state.students.filter((s) =>
                    s.subjects.includes(sub.id)
                  ).length;
                  return (
                    <tr key={sub.id}>
                      <td>
                        <strong>{sub.code}</strong>
                      </td>
                      <td>{sub.name}</td>
                      <td>
                        {sub.courseName} ({sub.batch})
                      </td>
                      <td>{sub.credits}</td>
                      <td>{count}</td>
                      <td className="table-actions-col">
                        <button
                          type="button"
                          className="btn btn-view btn-sm"
                          onClick={() =>
                            setFilter((prev) => ({
                              ...prev,
                              courseId: sub.courseId,
                              subjectId: sub.id
                            }))
                          }
                        >
                          View Students
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No matching assigned subjects found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <h3
          style={{
            margin: '0 0 12px',
            fontSize: '0.96rem',
            color: 'var(--text-heading)'
          }}
        >
          Enrolled Students ({selectedSubStudents.length})
        </h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Student Name</th>
                <th>Course</th>
                <th>Batch</th>
                <th>Institutional Email</th>
                <th>Attendance</th>
              </tr>
            </thead>
            <tbody>
              {selectedSubStudents.length ? (
                selectedSubStudents.map((stu) => {
                  const crs = state.courses.find(
                    (c) => c.courseId === stu.courseId
                  );
                  return (
                    <tr key={stu.id}>
                      <td>
                        <strong>{stu.id}</strong>
                      </td>
                      <td>{stu.name}</td>
                      <td>{crs?.name || stu.courseId}</td>
                      <td>{stu.batch}</td>
                      <td>{stu.email}</td>
                      <td>
                        <StatusBadge status={`${stu.attendance}%`} />
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No students match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </article>

      <article className="panel-card">
        <div className="panel-header">
          <h2 className="panel-title">Weekly Course Timetable</h2>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Time Slot</th>
                <th>Subject</th>
                <th>Batch</th>
                <th>Venue / Room</th>
              </tr>
            </thead>
            <tbody>
              {state.timetable.map((slot, idx) => (
                <tr key={`${slot.day}-${slot.time}-${idx}`}>
                  <td>
                    <strong>{slot.day}</strong>
                  </td>
                  <td>{slot.time}</td>
                  <td>
                    {slot.subjectCode} &ndash; {slot.subjectName}
                  </td>
                  <td>{slot.batch}</td>
                  <td>{slot.room}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </>
  );
}
