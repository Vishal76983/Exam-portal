import { useState } from 'react';
import { AdminERPService } from '../../services/adminErpService.js';

export default function AdminBatches({ state, openModal }) {
  const [search, setSearch] = useState('');
  const allStudents = AdminERPService.getAllStudents(state);
  const q = search.trim().toLowerCase();

  const batches = (state.erpCourses || []).filter((c) => {
    if (!q) return true;
    return (
      c.batch.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      c.assignedTeacherName.toLowerCase().includes(q)
    );
  });

  const handleViewBatchStudents = (course) => {
    const enrolled = allStudents.filter(
      (s) => s.courseId === course.courseId && s.batch === course.batch
    );

    openModal({
      title: `Batch ${course.batch} – Enrolled Students (${enrolled.length})`,
      wide: true,
      render: (close) => (
        <>
          <div className="role-banner" style={{ marginBottom: '14px' }}>
            Course: <strong>{course.name}</strong> &bull; Assigned Teacher:{' '}
            <strong>{course.assignedTeacherName}</strong> &bull; Reported ERP
            Strength: <strong>{course.enrolledStudentsCount}</strong>
          </div>
          {enrolled.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Student Name</th>
                    <th>Email</th>
                    <th>Attendance</th>
                  </tr>
                </thead>
                <tbody>
                  {enrolled.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.id}</strong>
                      </td>
                      <td>{s.name}</td>
                      <td>{s.email}</td>
                      <td>{s.attendance}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-state">
              No individual sample roster items loaded for this batch.
            </p>
          )}
          <div className="modal-footer">
            <button type="button" className="btn btn-cancel" onClick={close}>
              Close
            </button>
          </div>
        </>
      )
    });
  };

  return (
    <>
      <div className="role-banner">
        Batch assignments, rosters, and academic sessions are synchronized from
        StreamLine Tech ERP.
      </div>

      <article className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              Academic Batches ({batches.length})
            </h2>
            <p className="section-subtitle">
              Review Batch IDs, mapped courses, assigned teachers, sessions, and
              batch strengths.
            </p>
          </div>
        </div>

        <div className="filter-bar">
          <input
            type="search"
            className="form-input"
            placeholder="Search batch ID, course name, or teacher..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Batch ID</th>
                <th>Course Name</th>
                <th>Assigned Teacher</th>
                <th>Academic Session</th>
                <th>Batch Strength</th>
                <th className="table-actions-col">Roster</th>
              </tr>
            </thead>
            <tbody>
              {batches.length ? (
                batches.map((crs) => {
                  const rosterCount = allStudents.filter(
                    (s) => s.courseId === crs.courseId && s.batch === crs.batch
                  ).length;
                  return (
                    <tr key={`${crs.courseId}-${crs.batch}`}>
                      <td>
                        <span className="badge badge-blue">{crs.batch}</span>
                      </td>
                      <td>
                        <strong>{crs.name}</strong>
                        <br />
                        <small style={{ color: 'var(--text-muted)' }}>
                          {crs.courseId}
                        </small>
                      </td>
                      <td>{crs.assignedTeacherName}</td>
                      <td>{crs.academicSession}</td>
                      <td>
                        <strong>{crs.enrolledStudentsCount}</strong> Students
                        <br />
                        <small style={{ color: 'var(--text-muted)' }}>
                          {rosterCount} active sample records
                        </small>
                      </td>
                      <td className="table-actions-col">
                        <button
                          type="button"
                          className="btn btn-view btn-sm"
                          onClick={() => handleViewBatchStudents(crs)}
                        >
                          Enrolled Students
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No batches match your search.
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
