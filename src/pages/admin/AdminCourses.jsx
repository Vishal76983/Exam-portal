import { useState } from 'react';
import StatusBadge from '../../components/common/StatusBadge.jsx';

export default function AdminCourses({ state }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const q = search.trim().toLowerCase();

  const courses = (state.erpCourses || []).filter((c) => {
    if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
    if (!q) return true;
    return (
      c.courseId.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      c.assignedTeacherName.toLowerCase().includes(q) ||
      c.batch.toLowerCase().includes(q) ||
      (c.subjects || []).some(
        (s) => s.code.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
      )
    );
  });

  return (
    <>
      <div className="role-banner">
        Courses and subjects are synchronized directly from StreamLine Tech ERP.
        Duplicate course creation is prevented.
      </div>

      <article className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              ERP Courses &amp; Subjects ({courses.length})
            </h2>
            <p className="section-subtitle">
              Overview of all institutional courses, mapped subjects, assigned
              teachers, and batches.
            </p>
          </div>
          <span className="badge badge-blue">Session 2026&ndash;27</span>
        </div>

        <div className="filter-bar">
          <input
            type="search"
            className="form-input"
            placeholder="Search course, subject code, faculty, or batch..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
          </select>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Course ID &amp; Name</th>
                <th>Subjects</th>
                <th>Assigned Teacher</th>
                <th>Batch</th>
                <th>Duration &amp; Strength</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {courses.length ? (
                courses.map((c) => (
                  <tr key={c.courseId}>
                    <td>
                      <strong>{c.name}</strong>
                      <br />
                      <small style={{ color: 'var(--text-muted)' }}>
                        {c.courseId} &bull; {c.description.slice(0, 72)}...
                      </small>
                    </td>
                    <td>
                      <div className="admin-sublist">
                        {(c.subjects || []).map((s) => (
                          <div key={s.id}>
                            <strong>{s.code}</strong>: {s.name} ({s.credits} Cr)
                          </div>
                        ))}
                      </div>
                    </td>
                    <td>
                      <strong>{c.assignedTeacherName}</strong>
                      <br />
                      <small style={{ color: 'var(--text-muted)' }}>
                        {c.assignedTeacherId}
                      </small>
                    </td>
                    <td>
                      <span className="badge badge-slate">{c.batch}</span>
                    </td>
                    <td>
                      {c.duration}
                      <br />
                      <small style={{ color: 'var(--text-muted)' }}>
                        {c.enrolledStudentsCount} Students
                      </small>
                    </td>
                    <td>
                      <StatusBadge status={c.status} />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No ERP courses match your filters.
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
