import { useState } from 'react';
import { AdminERPService } from '../../services/adminErpService.js';
import { findCourse } from '../../utils/adminHelpers.js';
import { calculateGrade, formatDate } from '../../utils/formatters.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';

function StudentDetailModal({ state, student, onClose }) {
  const crs = findCourse(state, student.courseId);
  const studentExams = (state.erpExaminations || []).filter(
    (ex) =>
      ex.approvalStatus === 'Approved' &&
      ex.courseId === student.courseId &&
      ex.batch === student.batch
  );

  return (
    <>
      <div className="profile-info-grid" style={{ marginBottom: '18px' }}>
        <div className="profile-info-field">
          <div>
            <small>Student ID</small>
            <strong>{student.id}</strong>
          </div>
        </div>
        <div className="profile-info-field">
          <div>
            <small>Institutional Email</small>
            <strong>{student.email}</strong>
          </div>
        </div>
        <div className="profile-info-field">
          <div>
            <small>Assigned Course</small>
            <strong>{crs?.name || student.courseId}</strong>
          </div>
        </div>
        <div className="profile-info-field">
          <div>
            <small>Assigned Batch &amp; Attendance</small>
            <strong>
              {student.batch} &bull; {student.attendance}%
            </strong>
          </div>
        </div>
      </div>

      <h3
        style={{
          margin: '0 0 10px',
          fontSize: '0.96rem',
          color: 'var(--text-heading)'
        }}
      >
        Examination History, Attendance &amp; Published Results
      </h3>

      {studentExams.length ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Examination</th>
                <th>Date</th>
                <th>Exam Attendance</th>
                <th>Marks</th>
                <th>Published Result</th>
              </tr>
            </thead>
            <tbody>
              {studentExams.map((ex) => {
                const att = state.examAttendance?.[ex.id]?.[student.id];
                const attStatus = att?.status || 'Not Started';
                const resEntry = (state.examResults?.[ex.id] || []).find(
                  (r) => r.studentId === student.id
                );
                const isPublished = ex.resultStatus === 'Published';

                let marksText = '—';
                let resStatus = 'Pending Publication';
                if (attStatus === 'Absent') {
                  resStatus = 'Absent';
                } else if (isPublished && resEntry) {
                  const calc = calculateGrade(
                    resEntry.marks,
                    ex.totalMarks,
                    ex.passingMarks
                  );
                  marksText = `${resEntry.marks} / ${ex.totalMarks} (${calc.grade})`;
                  resStatus = calc.result;
                }

                return (
                  <tr key={ex.id}>
                    <td>
                      <strong>{ex.name}</strong>
                      <br />
                      <small style={{ color: 'var(--text-muted)' }}>
                        {ex.subjectCode || ''}
                      </small>
                    </td>
                    <td>{formatDate(ex.date)}</td>
                    <td>
                      <StatusBadge status={attStatus} />
                    </td>
                    <td>{marksText}</td>
                    <td>
                      <StatusBadge status={resStatus} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty-state">
          No approved examinations recorded for this batch.
        </p>
      )}

      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Close
        </button>
      </div>
    </>
  );
}

export default function AdminStudents({ state, openModal }) {
  const [search, setSearch] = useState('');
  const [courseId, setCourseId] = useState('ALL');
  const [batch, setBatch] = useState('ALL');

  const allStudents = AdminERPService.getAllStudents(state);
  const batches = [...new Set(allStudents.map((s) => s.batch))].sort();
  const q = search.trim().toLowerCase();

  const filtered = allStudents.filter((stu) => {
    if (courseId !== 'ALL' && stu.courseId !== courseId) return false;
    if (batch !== 'ALL' && stu.batch !== batch) return false;
    if (!q) return true;
    return (
      stu.id.toLowerCase().includes(q) ||
      stu.name.toLowerCase().includes(q) ||
      stu.email.toLowerCase().includes(q) ||
      stu.batch.toLowerCase().includes(q)
    );
  });

  return (
    <>
      <div className="role-banner">
        Student records are synchronized from the central StreamLine Tech ERP
        directory. Separate student registration is disabled on the Examination
        Portal.
      </div>

      <article className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              Registered ERP Students ({filtered.length})
            </h2>
            <p className="section-subtitle">
              Inspect assigned course, batch, attendance, examination history,
              and published results.
            </p>
          </div>
        </div>

        <div className="filter-bar">
          <input
            type="search"
            className="form-input"
            placeholder="Search by Student ID, name, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-select"
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
          >
            <option value="ALL">All ERP Courses</option>
            {(state.erpCourses || []).map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.name} ({c.batch})
              </option>
            ))}
          </select>
          <select
            className="form-select"
            value={batch}
            onChange={(e) => setBatch(e.target.value)}
          >
            <option value="ALL">All Batches</option>
            {batches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Student Name</th>
                <th>Assigned Course</th>
                <th>Batch</th>
                <th>Attendance</th>
                <th className="table-actions-col">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length ? (
                filtered.map((stu) => {
                  const crs = findCourse(state, stu.courseId);
                  return (
                    <tr key={stu.id}>
                      <td>
                        <strong>{stu.id}</strong>
                      </td>
                      <td>
                        <strong>{stu.name}</strong>
                        <br />
                        <small style={{ color: 'var(--text-muted)' }}>
                          {stu.email}
                        </small>
                      </td>
                      <td>{crs?.name || stu.courseId}</td>
                      <td>{stu.batch}</td>
                      <td>
                        <StatusBadge status={`${stu.attendance}%`} />
                      </td>
                      <td className="table-actions-col">
                        <button
                          type="button"
                          className="btn btn-view btn-sm"
                          onClick={() =>
                            openModal({
                              title: `Student Record – ${stu.name} (${stu.id})`,
                              wide: true,
                              render: (close) => (
                                <StudentDetailModal
                                  state={state}
                                  student={stu}
                                  onClose={close}
                                />
                              )
                            })
                          }
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No students match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </article>
    </>
  );
}
