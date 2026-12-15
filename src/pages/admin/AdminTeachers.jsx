import { useState } from 'react';
import { AdminERPService } from '../../services/adminErpService.js';
import { formatDate } from '../../utils/formatters.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';

function TeacherDetailModal({ state, teacher, onClose }) {
  const courses = (state.erpCourses || []).filter(
    (c) => c.assignedTeacherId === teacher.erpId
  );
  const exams = (state.erpExaminations || []).filter(
    (e) => e.assignedTeacherId === teacher.erpId
  );
  const subjects = courses.flatMap((c) =>
    (c.subjects || []).map((s) => ({
      ...s,
      courseName: c.name,
      batch: c.batch
    }))
  );

  return (
    <>
      <div className="profile-info-grid" style={{ marginBottom: '18px' }}>
        <div className="profile-info-field">
          <div>
            <small>Faculty ERP ID</small>
            <strong>{teacher.erpId}</strong>
          </div>
        </div>
        <div className="profile-info-field">
          <div>
            <small>Designation &amp; Department</small>
            <strong>
              {teacher.designation} &bull; {teacher.department}
            </strong>
          </div>
        </div>
        <div className="profile-info-field">
          <div>
            <small>Institutional Email</small>
            <strong>{teacher.email}</strong>
          </div>
        </div>
        <div className="profile-info-field">
          <div>
            <small>Qualification &amp; Contact</small>
            <strong>
              {teacher.qualification} &bull; {teacher.phone}
            </strong>
          </div>
        </div>
      </div>

      <h3
        style={{
          margin: '0 0 8px',
          fontSize: '0.94rem',
          color: 'var(--text-heading)'
        }}
      >
        Assigned Courses, Subjects &amp; Batches ({subjects.length})
      </h3>
      <div className="table-wrap" style={{ marginBottom: '18px' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Subject</th>
              <th>Course</th>
              <th>Batch</th>
            </tr>
          </thead>
          <tbody>
            {subjects.map((sub) => (
              <tr key={`${sub.id}-${sub.batch}`}>
                <td>
                  <strong>{sub.code}</strong>
                </td>
                <td>{sub.name}</td>
                <td>{sub.courseName}</td>
                <td>{sub.batch}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3
        style={{
          margin: '0 0 8px',
          fontSize: '0.94rem',
          color: 'var(--text-heading)'
        }}
      >
        Examinations Created &amp; Results Status ({exams.length})
      </h3>
      {exams.length ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Examination</th>
                <th>Batch &amp; Date</th>
                <th>Exam Approval</th>
                <th>Results Status</th>
              </tr>
            </thead>
            <tbody>
              {exams.map((ex) => (
                <tr key={ex.id}>
                  <td>
                    <strong>{ex.name}</strong>
                  </td>
                  <td>
                    {ex.batch} &bull; {formatDate(ex.date)}
                  </td>
                  <td>
                    <StatusBadge status={ex.approvalStatus} />
                  </td>
                  <td>
                    <StatusBadge status={ex.resultStatus || 'Draft'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty-state">No examinations created yet.</p>
      )}

      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Close
        </button>
      </div>
    </>
  );
}

export default function AdminTeachers({ state, openModal }) {
  const [search, setSearch] = useState('');
  const allTeachers = AdminERPService.getAllTeachers(state);
  const q = search.trim().toLowerCase();

  const filtered = allTeachers.filter((t) => {
    if (!q) return true;
    return (
      t.erpId.toLowerCase().includes(q) ||
      t.name.toLowerCase().includes(q) ||
      t.department.toLowerCase().includes(q) ||
      t.email.toLowerCase().includes(q)
    );
  });

  return (
    <>
      <div className="role-banner">
        Faculty profiles and course assignments are synchronized with
        StreamLine Tech ERP.
      </div>

      <article className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Faculty Directory ({filtered.length})</h2>
            <p className="section-subtitle">
              View assigned courses, subjects, batches, examination requests, and
              result submissions per teacher.
            </p>
          </div>
        </div>

        <div className="filter-bar">
          <input
            type="search"
            className="form-input"
            placeholder="Search teacher name, Faculty ERP ID, or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Faculty ID</th>
                <th>Name &amp; Designation</th>
                <th>Department</th>
                <th>Courses &amp; Batches</th>
                <th>Created Exams</th>
                <th className="table-actions-col">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length ? (
                filtered.map((t) => {
                  const tCourses = (state.erpCourses || []).filter(
                    (c) => c.assignedTeacherId === t.erpId
                  );
                  const tExams = (state.erpExaminations || []).filter(
                    (e) => e.assignedTeacherId === t.erpId
                  );
                  return (
                    <tr key={t.erpId}>
                      <td>
                        <strong>{t.erpId}</strong>
                      </td>
                      <td>
                        <strong>{t.name}</strong>
                        <br />
                        <small style={{ color: 'var(--text-muted)' }}>
                          {t.designation}
                        </small>
                      </td>
                      <td>{t.department}</td>
                      <td>
                        {tCourses.map((c) => `${c.name} (${c.batch})`).join(', ')}
                      </td>
                      <td>{tExams.length}</td>
                      <td className="table-actions-col">
                        <button
                          type="button"
                          className="btn btn-view btn-sm"
                          onClick={() =>
                            openModal({
                              title: `Faculty Profile – ${t.name}`,
                              wide: true,
                              render: (close) => (
                                <TeacherDetailModal
                                  state={state}
                                  teacher={t}
                                  onClose={close}
                                />
                              )
                            })
                          }
                        >
                          View Profile
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No teachers match your search.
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
