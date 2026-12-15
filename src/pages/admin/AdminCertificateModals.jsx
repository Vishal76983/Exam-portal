import { useState } from 'react';
import {
  calculateGrade,
  formatDate,
  openCertificatePdf
} from '../../utils/formatters.js';
import CertificatePreviewCard from '../../components/common/CertificatePreviewCard.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';

export function buildCertificateNumber(cert, subjectCode) {
  if (cert.certificateNumber) return cert.certificateNumber;
  const code = String(subjectCode || 'GEN').replace(/[^A-Z0-9]/gi, '').toUpperCase();
  const suffix = String(cert.id || '')
    .replace(/[^A-Z0-9]/gi, '')
    .slice(-4)
    .toUpperCase() || Math.floor(100 + Math.random() * 900);
  return `SLT-2026-${code}-${suffix}`;
}

export function ReviewRecommendationModal({
  state,
  record,
  onApprove,
  onReject,
  onRequestInfo,
  onClose,
  showToast
}) {
  const [decisionMode, setDecisionMode] = useState(null); // null | 'reject' | 'info'
  const [remarks, setRemarks] = useState(record.adminRemarks || '');

  // Lookup student's exam performance in this course/subject
  const examScores = (state.erpExaminations || [])
    .filter(
      (ex) =>
        ex.courseId === record.courseId &&
        (!record.subjectId || ex.subjectId === record.subjectId)
    )
    .map((ex) => {
      const entry = (state.examResults?.[ex.id] || []).find(
        (r) => r.studentId === record.studentId
      );
      if (!entry) return null;
      const calc = calculateGrade(entry.marks, ex.totalMarks, ex.passingMarks);
      return `${ex.name}: ${entry.marks}/${ex.totalMarks} (${calc.percent}%, ${calc.grade})`;
    })
    .filter(Boolean);

  const canReview =
    record.status === 'Pending Admin Approval' ||
    record.status === 'More Info Requested';

  const handleReasonSubmit = (e) => {
    e.preventDefault();
    if (!remarks.trim()) {
      showToast('error', 'Please enter remarks before submitting.');
      return;
    }
    if (decisionMode === 'reject') {
      onReject(remarks.trim());
    } else if (decisionMode === 'info') {
      onRequestInfo(remarks.trim());
    }
  };

  return (
    <>
      <div className="detail-grid" style={{ marginBottom: '16px' }}>
        <div className="detail-item">
          <span className="detail-label">Student Name</span>
          <span className="detail-value">{record.studentName}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Student ID</span>
          <span className="detail-value">{record.studentId}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Course &amp; Batch</span>
          <span className="detail-value">
            {record.courseName} ({record.batch})
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Subject</span>
          <span className="detail-value">{record.subjectLabel}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Recommended By (Teacher)</span>
          <span className="detail-value">{record.teacherName}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Attendance Percentage</span>
          <span className="detail-value">
            <StatusBadge status={`${record.attendance}%`} />
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Certificate Type</span>
          <span className="detail-value">{record.certificateType}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Recommendation Date</span>
          <span className="detail-value">{formatDate(record.requestedAt)}</span>
        </div>
      </div>

      <div className="form-group">
        <div className="form-label">Examination Performance</div>
        <div className="info-banner" style={{ marginBottom: 0 }}>
          {examScores.length
            ? examScores.join(' | ')
            : 'No published or graded examination score recorded for this subject yet.'}
        </div>
      </div>

      <div className="form-group">
        <div className="form-label">Teacher Recommendation Justification</div>
        <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-body)' }}>
          {record.remarks || 'No justification provided.'}
        </p>
      </div>

      {record.adminRemarks && (
        <div className="info-banner warning" style={{ marginBottom: '14px' }}>
          <strong>Previous Admin Remarks:</strong> {record.adminRemarks}
        </div>
      )}

      {decisionMode && (
        <form onSubmit={handleReasonSubmit} style={{ marginTop: '12px' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="cert-decision-remarks">
              {decisionMode === 'reject'
                ? 'Rejection Reason (Visible to Teacher) *'
                : 'Remarks / Additional Information Requested *'}
            </label>
            <textarea
              id="cert-decision-remarks"
              className="form-textarea"
              rows={3}
              required
              placeholder={
                decisionMode === 'reject'
                  ? 'Explain why this certificate recommendation is rejected...'
                  : 'Specify what clarification or evidence is needed from the teacher...'
              }
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </div>
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-cancel btn-sm"
              onClick={() => setDecisionMode(null)}
            >
              Back
            </button>
            <button
              type="submit"
              className={`btn btn-sm ${decisionMode === 'reject' ? 'btn-danger' : 'btn-primary'}`}
            >
              {decisionMode === 'reject'
                ? 'Confirm Rejection'
                : 'Send Request Back to Teacher'}
            </button>
          </div>
        </form>
      )}

      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Close
        </button>
        {canReview && !decisionMode && (
          <>
            <button
              type="button"
              className="btn btn-edit"
              onClick={() => setDecisionMode('info')}
            >
              Request More Information
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => setDecisionMode('reject')}
            >
              Reject Recommendation
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onApprove}
            >
              Approve Recommendation
            </button>
          </>
        )}
      </div>
    </>
  );
}

export function GenerateCertificateModal({
  record,
  adminProfile,
  onSaveDraftPdf,
  onIssue,
  onClose,
  showToast
}) {
  const savedDetails = record.certificateDetails || {};
  const [courseName, setCourseName] = useState(
    savedDetails.courseName || record.courseName
  );
  const [subjectName, setSubjectName] = useState(
    savedDetails.subjectName || record.subjectLabel
  );
  const [certificateType, setCertificateType] = useState(
    savedDetails.certificateType || record.certificateType
  );
  const [issueDate, setIssueDate] = useState(
    savedDetails.issueDate ||
      record.issuedAt ||
      new Date().toISOString().slice(0, 10)
  );
  const [certificateId, setCertificateId] = useState(
    savedDetails.certificateId ||
      buildCertificateNumber(record, record.subjectCode)
  );
  const [academicSession, setAcademicSession] = useState(
    savedDetails.academicSession ||
      record.academicSession ||
      adminProfile.academicSession ||
      '2026–27'
  );
  const [authorizedSignatory, setAuthorizedSignatory] = useState(
    savedDetails.authorizedSignatory ||
      adminProfile.name ||
      'Dr. Arvind Kulkarni'
  );
  const [institutionName, setInstitutionName] = useState(
    savedDetails.institutionName ||
      adminProfile.institutionName ||
      'StreamLine Tech Institute of Technology'
  );
  const [showFullPreview, setShowFullPreview] = useState(false);

  const previewPayload = {
    studentName: record.studentName,
    studentId: record.studentId,
    courseName: courseName.trim(),
    subjectName: subjectName.trim(),
    certificateType: certificateType.trim(),
    issueDate,
    certificateId: certificateId.trim(),
    academicSession: academicSession.trim(),
    authorizedSignatory: authorizedSignatory.trim(),
    institutionName: institutionName.trim(),
    description: `In recognition of outstanding academic performance and completion of requirements in ${subjectName.trim()} (${courseName.trim()}).`
  };

  const validateFields = () => {
    if (
      !courseName.trim() ||
      !subjectName.trim() ||
      !certificateType.trim() ||
      !issueDate ||
      !certificateId.trim() ||
      !authorizedSignatory.trim() ||
      !institutionName.trim()
    ) {
      showToast('error', 'Please fill in all certificate fields.');
      return false;
    }
    return true;
  };

  const handleGeneratePdf = () => {
    if (!validateFields()) return;
    onSaveDraftPdf(previewPayload);
    openCertificatePdf(previewPayload);
  };

  const handleDownloadPdf = () => {
    if (!validateFields()) return;
    const opened = openCertificatePdf(previewPayload);
    if (!opened) {
      showToast('error', 'Allow pop-ups to download the certificate PDF.');
    }
  };

  const handleIssue = () => {
    if (!validateFields()) return;
    onIssue(previewPayload);
  };

  return (
    <>
      {!showFullPreview ? (
        <div className="form-grid" style={{ marginBottom: '18px' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="cg-stu-name">
              Student Name
            </label>
            <input
              id="cg-stu-name"
              className="form-input"
              value={record.studentName}
              readOnly
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="cg-stu-id">
              Student ID
            </label>
            <input
              id="cg-stu-id"
              className="form-input"
              value={record.studentId}
              readOnly
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="cg-course">
              Course Name
            </label>
            <input
              id="cg-course"
              className="form-input"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="cg-subject">
              Subject Name
            </label>
            <input
              id="cg-subject"
              className="form-input"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="cg-type">
              Certificate Type
            </label>
            <input
              id="cg-type"
              className="form-input"
              value={certificateType}
              onChange={(e) => setCertificateType(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="cg-date">
              Date of Issue
            </label>
            <input
              id="cg-date"
              type="date"
              className="form-input"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="cg-id">
              Certificate ID
            </label>
            <input
              id="cg-id"
              className="form-input"
              value={certificateId}
              onChange={(e) => setCertificateId(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="cg-session">
              Academic Session
            </label>
            <input
              id="cg-session"
              className="form-input"
              value={academicSession}
              onChange={(e) => setAcademicSession(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="cg-sig">
              Authorized Signatory
            </label>
            <input
              id="cg-sig"
              className="form-input"
              value={authorizedSignatory}
              onChange={(e) => setAuthorizedSignatory(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="cg-inst">
              Institution Name
            </label>
            <input
              id="cg-inst"
              className="form-input"
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
            />
          </div>
        </div>
      ) : null}

      <div style={{ marginBottom: '12px' }}>
        <div className="form-label" style={{ marginBottom: '8px' }}>
          Live Certificate Preview
        </div>
        <CertificatePreviewCard certificate={previewPayload} />
      </div>

      <div className="modal-footer" style={{ flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Close
        </button>
        <button
          type="button"
          className={`btn ${showFullPreview ? 'btn-edit' : 'btn-view'}`}
          onClick={() => setShowFullPreview((prev) => !prev)}
        >
          {showFullPreview ? 'Edit Certificate Details' : 'Preview Certificate'}
        </button>
        <button
          type="button"
          className="btn btn-view"
          onClick={handleGeneratePdf}
        >
          Generate PDF
        </button>
        <button
          type="button"
          className="btn btn-view"
          onClick={handleDownloadPdf}
        >
          Download PDF
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleIssue}
        >
          Issue Certificate
        </button>
      </div>
    </>
  );
}

export function ViewIssuedCertificateModal({ certificate, onClose, showToast }) {
  return (
    <>
      <CertificatePreviewCard certificate={certificate} />
      <div className="modal-footer">
        <button type="button" className="btn btn-cancel" onClick={onClose}>
          Close
        </button>
        <button
          type="button"
          className="btn btn-view"
          onClick={() => {
            const ok = openCertificatePdf(certificate);
            if (!ok) {
              showToast('error', 'Allow pop-ups to download the certificate PDF.');
            }
          }}
        >
          Download PDF
        </button>
      </div>
    </>
  );
}
