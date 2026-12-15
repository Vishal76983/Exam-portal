import { formatDate } from '../../utils/formatters.js';

/**
 * Reusable official StreamLine Tech certificate preview card used in Admin and Student views.
 */
export default function CertificatePreviewCard({ certificate }) {
  const {
    studentName,
    studentId,
    courseName,
    subjectName,
    certificateType,
    issueDate,
    certificateId,
    academicSession = '2026–27',
    authorizedSignatory = 'Dr. Arvind Kulkarni',
    institutionName = 'StreamLine Tech Institute of Technology',
    description
  } = certificate;

  return (
    <div className="cert-preview-sheet" aria-label="Official Certificate Preview">
      <div className="cert-preview-brand">
        StreamLine <span>Tech</span>
      </div>
      <div className="cert-preview-institution">{institutionName}</div>

      <div className="cert-preview-kicker">
        Official Academic Certificate &bull; Session {academicSession}
      </div>

      <h3 className="cert-preview-title">{certificateType}</h3>
      <p style={{ margin: '0 0 6px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
        This certificate is proudly presented to
      </p>

      <div className="cert-preview-student">{studentName}</div>
      <div
        style={{
          fontSize: '0.78rem',
          fontWeight: 600,
          color: 'var(--text-muted)',
          marginTop: '4px'
        }}
      >
        Student ID: {studentId}
      </div>

      <p
        style={{
          fontSize: '0.86rem',
          lineHeight: 1.55,
          color: 'var(--text-body)',
          maxWidth: '600px',
          margin: '12px auto 0'
        }}
      >
        {description ||
          `In recognition of commendable academic achievement and successful completion of requirements in ${subjectName || courseName}.`}
      </p>

      <div className="cert-preview-meta-box">
        <div>
          <strong>Course:</strong> {courseName}
        </div>
        <div>
          <strong>Subject:</strong> {subjectName}
        </div>
      </div>

      <div className="cert-preview-footer">
        <div>
          <div>
            <strong>Certificate ID:</strong> {certificateId}
          </div>
          <div>
            <strong>Date of Issue:</strong> {formatDate(issueDate)}
          </div>
        </div>

        <div className="cert-preview-seal">
          Official
          <br />
          Exam Cell
          <br />
          Seal
        </div>

        <div className="cert-preview-sig">
          <div className="cert-preview-sig-line">{authorizedSignatory}</div>
          <div>Controller of Examinations &bull; Authorized Signatory</div>
        </div>
      </div>
    </div>
  );
}
