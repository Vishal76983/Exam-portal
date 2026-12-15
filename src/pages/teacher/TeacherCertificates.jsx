import { useState } from 'react';
import { TeacherERPService } from '../../services/erpPortalService.js';
import { downloadTextFile, formatDate } from '../../utils/formatters.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Pagination from '../../components/common/Pagination.jsx';

const STUDENT_PAGE_SIZE = 6;
const REQUEST_PAGE_SIZE = 6;

const TEACHER_CERT_STATUSES = [
  'Pending Admin Approval',
  'More Info Requested',
  'Approved',
  'Rejected',
  'Certificate Generated',
  'Issued'
];

export default function TeacherCertificates({
  state,
  mutateState,
  confirmAction,
  showToast
}) {
  const allStudents = state.students || [];
  const eligibleStudents = allStudents.filter((stu) => stu.attendance >= 80);
  const teacherBatches = [
    ...new Set(allStudents.map((stu) => stu.batch).filter(Boolean))
  ].sort();

  const [studentSearch, setStudentSearch] = useState('');
  const [studentBatchFilter, setStudentBatchFilter] = useState('ALL');
  const [eligibilityFilter, setEligibilityFilter] = useState('ALL');
  const [studentPage, setStudentPage] = useState(1);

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
  const [batchReqFilter, setBatchReqFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [requestPage, setRequestPage] = useState(1);

  const filteredStudents = allStudents.filter((stu) => {
    if (studentBatchFilter !== 'ALL' && stu.batch !== studentBatchFilter) {
      return false;
    }
    if (eligibilityFilter === 'ELIGIBLE' && stu.attendance < 80) return false;
    if (eligibilityFilter === 'INELIGIBLE' && stu.attendance >= 80) {
      return false;
    }
    const sq = studentSearch.trim().toLowerCase();
    if (!sq) return true;
    return `${stu.name} ${stu.id} ${stu.batch}`.toLowerCase().includes(sq);
  });

  const studentTotalPages = Math.max(
    1,
    Math.ceil(filteredStudents.length / STUDENT_PAGE_SIZE)
  );
  const safeStudentPage = Math.min(studentPage, studentTotalPages);
  const paginatedStudents = filteredStudents.slice(
    (safeStudentPage - 1) * STUDENT_PAGE_SIZE,
    safeStudentPage * STUDENT_PAGE_SIZE
  );

  // Scope requests to students enrolled in the logged-in teacher's assigned batches
  const teacherRequests = (state.certificates || []).filter((req) =>
    allStudents.some((s) => s.id === req.studentId)
  );

  const filteredRequests = teacherRequests.filter((req) => {
    const stu = allStudents.find((s) => s.id === req.studentId);
    const normalizedStatus =
      req.status === 'Approved & Issued' ? 'Issued' : req.status;
    if (statusFilter !== 'ALL' && normalizedStatus !== statusFilter) {
      return false;
    }
    if (batchReqFilter !== 'ALL' && stu?.batch !== batchReqFilter) {
      return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      req.certificateType.toLowerCase().includes(q) ||
      req.studentId.toLowerCase().includes(q) ||
      (stu && stu.name.toLowerCase().includes(q)) ||
      (stu && stu.batch.toLowerCase().includes(q))
    );
  });

  const requestTotalPages = Math.max(
    1,
    Math.ceil(filteredRequests.length / REQUEST_PAGE_SIZE)
  );
  const safeRequestPage = Math.min(requestPage, requestTotalPages);
  const paginatedRequests = filteredRequests.slice(
    (safeRequestPage - 1) * REQUEST_PAGE_SIZE,
    safeRequestPage * REQUEST_PAGE_SIZE
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    const stu = allStudents.find((s) => s.id === studentId);
    const sub = state.subjects.find((s) => s.id === subjectId);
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
            courseId: stu?.courseId || sub?.courseId || '',
            subjectId,
            teacherId: draft.teacher?.id || '',
            teacherName: draft.teacher?.name || '',
            certificateType,
            remarks: remarks.trim(),
            requestedAt: draft.todayDate,
            status: 'Pending Admin Approval'
          });
        });
        setRemarks('');
        setRequestPage(1);
        showToast('success', 'Certificate recommendation submitted to Admin.');
      }
    });
  };

  return (
    <>
      <div className="role-banner is-warning">
        <strong>Role Permission Notice:</strong> Teachers can review eligible
        students and recommend/submit certificate requests. Only Admin can approve
        and issue final official certificates.{' '}
        <span style={{ color: 'var(--text-muted)' }}>
          (Demo ERP roster: {eligibleStudents.length} eligible /{' '}
          {allStudents.length} total assigned students.)
        </span>
      </div>

      <div className="two-col-grid">
        <article className="panel-card">
          <div className="panel-header">
            <h2 className="panel-title">
              Students &amp; Eligibility (Min. 80% Attendance)
            </h2>
            <span className="badge badge-green">
              {eligibleStudents.length} / {allStudents.length} Eligible
            </span>
          </div>

          <div className="filter-bar">
            <input
              type="search"
              className="form-input"
              placeholder="Search student name or ID..."
              value={studentSearch}
              onChange={(e) => {
                setStudentSearch(e.target.value);
                setStudentPage(1);
              }}
            />
            <select
              className="form-select"
              value={studentBatchFilter}
              onChange={(e) => {
                setStudentBatchFilter(e.target.value);
                setStudentPage(1);
              }}
            >
              <option value="ALL">All Batches</option>
              {teacherBatches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <select
              className="form-select"
              value={eligibilityFilter}
              onChange={(e) => {
                setEligibilityFilter(e.target.value);
                setStudentPage(1);
              }}
            >
              <option value="ALL">All Students</option>
              <option value="ELIGIBLE">Eligible (&ge; 80%)</option>
              <option value="INELIGIBLE">Below 80%</option>
            </select>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Batch</th>
                  <th>Attendance</th>
                  <th className="table-actions-col">Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedStudents.length ? (
                  paginatedStudents.map((stu) => {
                    const isEligible = stu.attendance >= 80;
                    return (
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
                          <span
                            className={`badge ${isEligible ? 'badge-green' : 'badge-amber'}`}
                          >
                            {stu.attendance}%
                          </span>
                        </td>
                        <td className="table-actions-col">
                          {isEligible ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => {
                                setStudentId(stu.id);
                                if (stu.subjects?.[0]) {
                                  setSubjectId(stu.subjects[0]);
                                }
                              }}
                            >
                              Recommend
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-edit btn-sm"
                              disabled
                              title="Minimum 80% attendance required for certificate eligibility"
                            >
                              Below 80%
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={4} className="empty-state">
                      No students match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={safeStudentPage}
            totalItems={filteredStudents.length}
            pageSize={STUDENT_PAGE_SIZE}
            onPageChange={setStudentPage}
          />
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
                <option value="Subject Excellence Certificate">
                  Subject Excellence Certificate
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
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                Submit Request to Admin
              </button>
            </div>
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
            placeholder="Search student name, ID, batch, or certificate type..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setRequestPage(1);
            }}
          />
          <select
            className="form-select"
            value={batchReqFilter}
            onChange={(e) => {
              setBatchReqFilter(e.target.value);
              setRequestPage(1);
            }}
          >
            <option value="ALL">All Batches</option>
            {teacherBatches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setRequestPage(1);
            }}
          >
            <option value="ALL">All Statuses</option>
            {TEACHER_CERT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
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
                <th className="table-actions-col">Certificate</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRequests.length ? (
                paginatedRequests.map((req) => {
                  const stu = allStudents.find((s) => s.id === req.studentId);
                  const sub = state.subjects.find((s) => s.id === req.subjectId);
                  const normalizedStatus =
                    req.status === 'Approved & Issued' ? 'Issued' : req.status;
                  const canDownload =
                    req.status === 'Issued' ||
                    req.status === 'Approved & Issued';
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
                        {req.adminRemarks && (
                          <div
                            style={{
                              fontSize: '0.78rem',
                              color: 'var(--text-secondary)',
                              marginTop: '4px'
                            }}
                          >
                            <strong>Admin Note:</strong> {req.adminRemarks}
                          </div>
                        )}
                      </td>
                      <td>{formatDate(req.requestedAt)}</td>
                      <td>
                        <StatusBadge status={normalizedStatus} />
                      </td>
                      <td className="table-actions-col">
                        {canDownload ? (
                          <button
                            type="button"
                            className="btn btn-view btn-sm"
                            onClick={() => {
                              downloadTextFile(
                                `${req.certificateNumber || req.id}-certificate.txt`,
                                `StreamLine Tech Certificate\nCertificate ID: ${req.certificateNumber || req.id}\nStudent: ${stu?.name || req.studentId} (${req.studentId})\nSubject: ${sub?.code || ''} - ${sub?.name || ''}\nType: ${req.certificateType}\nStatus: ${normalizedStatus}\n`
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
                            {normalizedStatus === 'Rejected'
                              ? 'Rejected by Admin'
                              : normalizedStatus === 'More Info Requested'
                                ? 'Clarification Requested'
                                : 'Awaiting Admin Issuance'}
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
        <Pagination
          currentPage={safeRequestPage}
          totalItems={filteredRequests.length}
          pageSize={REQUEST_PAGE_SIZE}
          onPageChange={setRequestPage}
        />
      </article>
    </>
  );
}
