import { useState } from 'react';
import { TeacherERPService } from '../../services/erpPortalService.js';
import { downloadTextFile, formatDate } from '../../utils/formatters.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';

export default function TeacherCertificates({
  state,
  mutateState,
  confirmAction,
  showToast
}) {
  const eligibleStudents = state.students.filter((stu) => stu.attendance >= 80);

  const [studentId, setStudentId] = useState(
    () => eligibleStudents[0]?.id || ''
  );
  const [subjectId, setSubjectId] = useState(
    () => state.subjects[0]?.id || ''
  );
  const [certificateType, setCertificateType] = useState(
    'Academic Merit Certificate'
  );
  const [remarks, setRemarks] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const filteredRequests = state.certificates.filter((req) => {
    if (statusFilter !== 'ALL' && req.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const stu = state.students.find((s) => s.id === req.studentId);
    return (
      req.certificateType.toLowerCase().includes(q) ||
      req.studentId.toLowerCase().includes(q) ||
      (stu && stu.name.toLowerCase().includes(q))
    );
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const stu = state.students.find((s) => s.id === studentId);
    confirmAction({
      title: 'Submit Certificate Recommendation',
      message: `Submit ${certificateType} request for ${stu?.name || studentId} to Admin?`,
      confirmLabel: 'Submit Request',
      confirmVariant: 'btn-primary',
      onConfirm: () => {
        mutateState((draft) => {
          draft.certificates.unshift({
            id: TeacherERPService.generateId('CERT'),
            studentId,
            subjectId,
            certificateType,
            remarks: remarks.trim(),
            requestedAt: draft.todayDate,
            status: 'Pending Admin Approval'
          });
        });
        setRemarks('');
        showToast('success', 'Certificate recommendation submitted to Admin.');
      }
    });
  };

  return (
    <>
      <div className="role-banner is-warning">
        <strong>Role Permission Notice:</strong> Teachers can review eligible
        students and recommend/submit certificate requests. Only Admin can approve
        and issue final official certificates.
      </div>

      <div className="two-col-grid">
        <article className="panel-card">
          <div className="panel-header">
            <h2 className="panel-title">
              Eligible Students (Attendance &ge; 80%)
            </h2>
            <span className="badge badge-green">
              {eligibleStudents.length} Eligible
            </span>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Batch</th>
                  <th>Attendance</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {eligibleStudents.map((stu) => (
                  <tr key={stu.id}>
                    <td>
                      <strong>{stu.name}</strong>
                      <br />
                      <small style={{ color: 'var(--text-muted)' }}>
                        {stu.id}
                      </small>
                    </td>
                    <td>{stu.batch}</td>
                    <td>
                      <StatusBadge status={`${stu.attendance}%`} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setStudentId(stu.id);
                          if (stu.subjects?.[0]) setSubjectId(stu.subjects[0]);
                        }}
                      >
                        Recommend
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel-card">
          <div className="panel-header">
            <h2 className="panel-title">Submit Certificate Recommendation</h2>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="cf-student">
                Eligible Student
              </label>
              <select
                id="cf-student"
                className="form-select"
                value={studentId}
                required
                onChange={(e) => setStudentId(e.target.value)}
              >
                {eligibleStudents.map((stu) => (
                  <option key={stu.id} value={stu.id}>
                    {stu.id} – {stu.name} ({stu.batch})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="cf-subject">
                Subject
              </label>
              <select
                id="cf-subject"
                className="form-select"
                value={subjectId}
                required
                onChange={(e) => setSubjectId(e.target.value)}
              >
                {state.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} – {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="cf-type">
                Certificate Type
              </label>
              <select
                id="cf-type"
                className="form-select"
                value={certificateType}
                required
                onChange={(e) => setCertificateType(e.target.value)}
              >
                <option value="Academic Merit Certificate">
                  Academic Merit Certificate
                </option>
                <option value="Subject Excellence Recommendation">
                  Subject Excellence Recommendation
                </option>
                <option value="Course Completion Certificate">
                  Course Completion Certificate
                </option>
                <option value="Practical Project Distinction">
                  Practical Project Distinction
                </option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="cf-remarks">
                Recommendation Justification
              </label>
              <textarea
                id="cf-remarks"
                className="form-textarea"
                placeholder="Summarize exam performance, attendance, or project distinction"
                value={remarks}
                required
                onChange={(e) => setRemarks(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Submit Request to Admin
            </button>
          </form>
        </article>
      </div>

      <article className="panel-card" style={{ marginTop: '20px' }}>
        <div className="panel-header">
          <h2 className="panel-title">
            Certificate Requests &amp; Approved Downloads
          </h2>
        </div>

        <div className="filter-bar">
          <input
            type="search"
            className="form-input"
            placeholder="Search student name, ID, or certificate type..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="Pending Admin Approval">
              Pending Admin Approval
            </option>
            <option value="Approved & Issued">Approved &amp; Issued</option>
          </select>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Subject</th>
                <th>Certificate Type</th>
                <th>Requested On</th>
                <th>Status</th>
                <th>Certificate</th>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.length ? (
                filteredRequests.map((req) => {
                  const stu = state.students.find((s) => s.id === req.studentId);
                  const sub = state.subjects.find((s) => s.id === req.subjectId);
                  return (
                    <tr key={req.id}>
                      <td>
                        <strong>{stu?.name || req.studentId}</strong>
                        <br />
                        <small style={{ color: 'var(--text-muted)' }}>
                          {req.studentId} ({stu?.batch || ''})
                        </small>
                      </td>
                      <td>
                        {sub?.code || ''} &ndash; {sub?.name || ''}
                      </td>
                      <td>
                        <strong>{req.certificateType}</strong>
                        <br />
                        <small style={{ color: 'var(--text-muted)' }}>
                          {req.remarks}
                        </small>
                      </td>
                      <td>{formatDate(req.requestedAt)}</td>
                      <td>
                        <StatusBadge status={req.status} />
                      </td>
                      <td>
                        {req.status === 'Approved & Issued' ? (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => {
                              downloadTextFile(
                                `${req.id}-certificate.txt`,
                                `StreamLine Tech Certificate\nStudent: ${stu?.name || req.studentId} (${req.studentId})\nSubject: ${sub?.code || ''} - ${sub?.name || ''}\nType: ${req.certificateType}\nStatus: ${req.status}\n`
                              );
                              showToast(
                                'success',
                                `Downloaded certificate for ${stu?.name || req.studentId}.`
                              );
                            }}
                          >
                            Download Certificate
                          </button>
                        ) : (
                          <span
                            style={{
                              fontSize: '0.8rem',
                              color: 'var(--text-muted)'
                            }}
                          >
                            Awaiting Admin Issuance
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No certificate requests match the current filter.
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
