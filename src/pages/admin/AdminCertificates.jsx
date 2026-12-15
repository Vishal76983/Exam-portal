/**
 * Admin Certificate Management Module
 * Manages teacher-submitted certificate recommendations, Admin approval/rejection/clarification,
 * explicit official certificate generation, PDF download, and Student Portal issuance.
 */
import { useState } from 'react';
import { AdminERPService } from '../../services/adminErpService.js';
import { TeacherERPService } from '../../services/erpPortalService.js';
import { findCourse, findSubject } from '../../utils/adminHelpers.js';
import {
  formatDate,
  formatNowTimestamp,
  openCertificatePdf
} from '../../utils/formatters.js';
import {
  AwardIcon,
  CheckCircleIcon,
  ClockIcon,
  FileTextIcon,
  GraduationCapIcon
} from '../../components/common/Icons.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import {
  GenerateCertificateModal,
  ReviewRecommendationModal,
  ViewIssuedCertificateModal,
  buildCertificateNumber
} from './AdminCertificateModals.jsx';

const PAGE_SIZE = 8;

const STATUS_OPTIONS = [
  'Pending Admin Approval',
  'More Info Requested',
  'Approved',
  'Rejected',
  'Certificate Generated',
  'Issued'
];

function isIssuedStatus(status) {
  return status === 'Issued' || status === 'Approved & Issued';
}

export default function AdminCertificates({
  state,
  adminState,
  mutateBoth,
  openModal,
  confirmAction,
  showToast
}) {
  // Certificate Recommendations filters
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [batchFilter, setBatchFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [recPage, setRecPage] = useState(1);

  // Issued Certificates filters
  const [issuedSearch, setIssuedSearch] = useState('');
  const [issuedCourse, setIssuedCourse] = useState('ALL');
  const [issuedType, setIssuedType] = useState('ALL');
  const [issuedPage, setIssuedPage] = useState(1);

  const allStudents = AdminERPService.getAllStudents(state);
  const adminProfile = AdminERPService.getAdminProfile(adminState);
  const rawCerts = state.certificates || [];

  // Dynamically resolve student, course, subject, and faculty metadata without duplicating records
  const records = rawCerts.map((cert) => {
    const stu = allStudents.find((s) => s.id === cert.studentId);
    const sub = findSubject(state, cert.subjectId);
    const crs = findCourse(
      state,
      cert.courseId || sub?.courseId || stu?.courseId
    );
    const normalizedStatus =
      cert.status === 'Approved & Issued' ? 'Issued' : cert.status;

    return {
      ...cert,
      normalizedStatus,
      studentName: stu?.name || cert.studentId,
      attendance: stu?.attendance ?? 0,
      courseId: crs?.courseId || cert.courseId || stu?.courseId || '',
      courseName: crs?.name || cert.courseId || '—',
      batch: stu?.batch || crs?.batch || sub?.batch || '—',
      subjectCode: sub?.code || '',
      subjectName: sub?.name || cert.subjectId || '—',
      subjectLabel: sub ? `${sub.code} – ${sub.name}` : cert.subjectId || '—',
      teacherName:
        cert.teacherName || crs?.assignedTeacherName || state.teacher?.name || 'Faculty',
      certificateId:
        cert.certificateDetails?.certificateId ||
        cert.certificateNumber ||
        buildCertificateNumber(cert, sub?.code)
    };
  });

  const summary = {
    total: records.length,
    pending: records.filter(
      (r) =>
        r.normalizedStatus === 'Pending Admin Approval' ||
        r.normalizedStatus === 'More Info Requested'
    ).length,
    approved: records.filter(
      (r) =>
        r.normalizedStatus === 'Approved' ||
        r.normalizedStatus === 'Certificate Generated'
    ).length,
    rejected: records.filter((r) => r.normalizedStatus === 'Rejected').length,
    issued: records.filter((r) => isIssuedStatus(r.status)).length
  };

  const uniqueBatches = [
    ...new Set((state.erpCourses || []).map((c) => c.batch))
  ].sort();
  const uniqueTypes = [
    ...new Set([
      'Academic Merit Certificate',
      'Subject Excellence Recommendation',
      'Course Completion Certificate',
      'Practical Project Distinction',
      ...records.map((r) => r.certificateType).filter(Boolean)
    ])
  ];

  const q = search.trim().toLowerCase();
  const filteredRecommendations = records.filter((r) => {
    if (courseFilter !== 'ALL' && r.courseId !== courseFilter) return false;
    if (batchFilter !== 'ALL' && r.batch !== batchFilter) return false;
    if (typeFilter !== 'ALL' && r.certificateType !== typeFilter) return false;
    if (statusFilter !== 'ALL' && r.normalizedStatus !== statusFilter) {
      return false;
    }
    if (!q) return true;
    return `${r.studentName} ${r.studentId} ${r.batch} ${r.certificateType} ${r.courseName} ${r.subjectLabel} ${r.teacherName}`
      .toLowerCase()
      .includes(q);
  });

  const recTotalPages = Math.max(
    1,
    Math.ceil(filteredRecommendations.length / PAGE_SIZE)
  );
  const safeRecPage = Math.min(recPage, recTotalPages);
  const paginatedRecommendations = filteredRecommendations.slice(
    (safeRecPage - 1) * PAGE_SIZE,
    safeRecPage * PAGE_SIZE
  );

  const issuedRecords = records.filter((r) => isIssuedStatus(r.status));
  const iq = issuedSearch.trim().toLowerCase();
  const filteredIssued = issuedRecords.filter((r) => {
    if (issuedCourse !== 'ALL' && r.courseId !== issuedCourse) return false;
    if (issuedType !== 'ALL' && r.certificateType !== issuedType) return false;
    if (!iq) return true;
    return `${r.certificateId} ${r.studentName} ${r.studentId} ${r.batch} ${r.certificateType} ${r.courseName} ${r.subjectLabel}`
      .toLowerCase()
      .includes(iq);
  });

  const issuedTotalPages = Math.max(
    1,
    Math.ceil(filteredIssued.length / PAGE_SIZE)
  );
  const safeIssuedPage = Math.min(issuedPage, issuedTotalPages);
  const paginatedIssued = filteredIssued.slice(
    (safeIssuedPage - 1) * PAGE_SIZE,
    safeIssuedPage * PAGE_SIZE
  );

  const pushTeacherNotice = (erpDraft, category, message) => {
    erpDraft.notifications = erpDraft.notifications || [];
    erpDraft.notifications.unshift({
      id: TeacherERPService.generateId('NTF'),
      title: category,
      category,
      message,
      time: formatNowTimestamp(),
      read: false,
      unread: true
    });
  };

  const handleOpenReview = (rec) => {
    openModal({
      title: `Review Certificate Recommendation — ${rec.studentName}`,
      wide: true,
      render: (close) => (
        <ReviewRecommendationModal
          state={state}
          record={rec}
          onClose={close}
          showToast={showToast}
          onApprove={() => {
            mutateBoth((erpDraft, admDraft) => {
              const target = (erpDraft.certificates || []).find(
                (c) => c.id === rec.id
              );
              if (!target) return;
              target.status = 'Approved';
              target.adminRemarks =
                'Approved by Admin; ready for certificate generation.';
              pushTeacherNotice(
                erpDraft,
                'Certificate Update',
                `Your ${target.certificateType} recommendation for ${rec.studentName} (${rec.studentId}) was Approved by Admin.`
              );
              AdminERPService.logActivity(
                admDraft,
                adminProfile.name,
                `Approved certificate recommendation for ${rec.studentName} (${rec.studentId}).`
              );
            });
            close();
            showToast(
              'success',
              `Recommendation approved for ${rec.studentName}. You can now generate the official certificate.`
            );
          }}
          onReject={(reason) => {
            mutateBoth((erpDraft, admDraft) => {
              const target = (erpDraft.certificates || []).find(
                (c) => c.id === rec.id
              );
              if (!target) return;
              target.status = 'Rejected';
              target.adminRemarks = reason;
              pushTeacherNotice(
                erpDraft,
                'Certificate Update',
                `Certificate recommendation for ${rec.studentName} was Rejected. Reason: ${reason}`
              );
              AdminERPService.logActivity(
                admDraft,
                adminProfile.name,
                `Rejected certificate recommendation for ${rec.studentName} (${rec.studentId}).`
              );
            });
            close();
            showToast('info', 'Recommendation rejected with remarks.');
          }}
          onRequestInfo={(remarks) => {
            mutateBoth((erpDraft, admDraft) => {
              const target = (erpDraft.certificates || []).find(
                (c) => c.id === rec.id
              );
              if (!target) return;
              target.status = 'More Info Requested';
              target.adminRemarks = remarks;
              pushTeacherNotice(
                erpDraft,
                'Certificate Update',
                `Admin requested more information for ${rec.studentName}'s certificate recommendation: ${remarks}`
              );
              AdminERPService.logActivity(
                admDraft,
                adminProfile.name,
                `Requested more information on certificate recommendation for ${rec.studentName}.`
              );
            });
            close();
            showToast('info', 'Clarification request sent back to teacher.');
          }}
        />
      )
    });
  };

  const handleOpenGenerate = (rec) => {
    openModal({
      title: `Generate Official Certificate — ${rec.studentName}`,
      wide: true,
      render: (close) => (
        <GenerateCertificateModal
          record={rec}
          adminProfile={adminProfile}
          onClose={close}
          showToast={showToast}
          onSaveDraftPdf={(details) => {
            mutateBoth((erpDraft, admDraft) => {
              const target = (erpDraft.certificates || []).find(
                (c) => c.id === rec.id
              );
              if (!target) return;
              target.status = 'Certificate Generated';
              target.certificateNumber = details.certificateId;
              target.certificateDetails = details;
              AdminERPService.logActivity(
                admDraft,
                adminProfile.name,
                `Generated certificate draft ${details.certificateId} for ${rec.studentName}.`
              );
            });
            showToast(
              'success',
              `Certificate ${details.certificateId} generated. Click "Issue Certificate" when ready to release to the student.`
            );
          }}
          onIssue={(details) => {
            confirmAction({
              title: 'Issue Official Certificate',
              message: `Officially issue ${details.certificateType} (${details.certificateId}) to ${rec.studentName} (${rec.studentId})? Once issued, the student can view and download it in their Student Portal.`,
              confirmLabel: 'Issue Certificate',
              confirmVariant: 'btn-primary',
              onConfirm: () => {
                mutateBoth((erpDraft, admDraft) => {
                  const target = (erpDraft.certificates || []).find(
                    (c) => c.id === rec.id
                  );
                  if (!target) return;
                  target.status = 'Issued';
                  target.certificateNumber = details.certificateId;
                  target.issuedAt = details.issueDate;
                  target.issuedBy = adminProfile.name;
                  target.authorizedSignatory = details.authorizedSignatory;
                  target.institutionName = details.institutionName;
                  target.academicSession = details.academicSession;
                  target.certificateDetails = details;

                  pushTeacherNotice(
                    erpDraft,
                    'Certificate Issued',
                    `${details.certificateType} (${details.certificateId}) has been officially issued to ${rec.studentName}.`
                  );
                  admDraft.announcements = admDraft.announcements || [];
                  admDraft.announcements.unshift({
                    id: TeacherERPService.generateId('ANN'),
                    audience: 'Students',
                    category: 'Certificate Issued',
                    title: `Certificate Issued: ${details.certificateType}`,
                    message: `${rec.studentName} (${rec.studentId}) has been issued certificate ${details.certificateId}. View and download it in My Certificates.`,
                    sentAt: formatNowTimestamp(),
                    read: false
                  });
                  AdminERPService.logActivity(
                    admDraft,
                    adminProfile.name,
                    `Issued official certificate ${details.certificateId} to ${rec.studentName} (${rec.studentId}).`
                  );
                });
                close();
                showToast(
                  'success',
                  `Certificate ${details.certificateId} issued to ${rec.studentName}.`
                );
              }
            });
          }}
        />
      )
    });
  };

  const toPrintableCert = (rec) => {
    const d = rec.certificateDetails || {};
    return {
      studentName: rec.studentName,
      studentId: rec.studentId,
      courseName: d.courseName || rec.courseName,
      subjectName: d.subjectName || rec.subjectLabel,
      certificateType: d.certificateType || rec.certificateType,
      issueDate: d.issueDate || rec.issuedAt || rec.requestedAt,
      certificateId: rec.certificateId,
      academicSession:
        d.academicSession ||
        rec.academicSession ||
        adminProfile.academicSession ||
        '2026–27',
      authorizedSignatory:
        d.authorizedSignatory || rec.authorizedSignatory || adminProfile.name,
      institutionName:
        d.institutionName ||
        rec.institutionName ||
        adminProfile.institutionName,
      description:
        d.description ||
        `In recognition of commendable academic achievement and successful completion of ${d.subjectName || rec.subjectLabel} in ${d.courseName || rec.courseName}.`
    };
  };

  const summaryCards = [
    {
      label: 'Total Certificate Requests',
      value: summary.total,
      Icon: AwardIcon
    },
    {
      label: 'Pending Approval',
      value: summary.pending,
      Icon: ClockIcon
    },
    {
      label: 'Approved Requests',
      value: summary.approved,
      Icon: CheckCircleIcon
    },
    {
      label: 'Rejected Requests',
      value: summary.rejected,
      Icon: FileTextIcon
    },
    {
      label: 'Certificates Issued',
      value: summary.issued,
      Icon: GraduationCapIcon
    }
  ];

  return (
    <>
      <div className="role-banner">
        <strong>Governance Policy:</strong> Faculty members submit eligible
        student recommendations. Only Admin can review, approve, generate
        official PDFs, and issue final certificates to the Student Portal.
        <span style={{ color: 'var(--text-muted)', marginLeft: '6px' }}>
          (Showing prototype ERP demo records across {allStudents.length}{' '}
          enrolled students.)
        </span>
      </div>

      {/* Top Summary Cards */}
      <section
        className="results-summary-grid"
        style={{ marginBottom: '22px' }}
        aria-label="Certificate Summary Metrics"
      >
        {summaryCards.map((card) => {
          const Icon = card.Icon;
          return (
            <article key={card.label} className="dash-stat-card">
              <div>
                <p className="dash-stat-heading">{card.label}</p>
                <p className="dash-stat-value">{card.value}</p>
              </div>
              <span className="dash-stat-icon">
                <Icon size={18} />
              </span>
            </article>
          );
        })}
      </section>

      {/* Section 1: Certificate Recommendations */}
      <article className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              Certificate Recommendations ({filteredRecommendations.length})
            </h2>
            <p className="section-subtitle">
              Review teacher recommendations, verify student performance, and
              generate official certificates after approval.
            </p>
          </div>
        </div>

        <div className="filter-bar">
          <input
            type="search"
            className="form-input"
            placeholder="Search student name, Student ID, batch, teacher, or subject..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setRecPage(1);
            }}
          />
          <select
            className="form-select"
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setRecPage(1);
            }}
          >
            <option value="ALL">All Courses</option>
            {(state.erpCourses || []).map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            className="form-select"
            value={batchFilter}
            onChange={(e) => {
              setBatchFilter(e.target.value);
              setRecPage(1);
            }}
          >
            <option value="ALL">All Batches</option>
            {uniqueBatches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <select
            className="form-select"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setRecPage(1);
            }}
          >
            <option value="ALL">All Certificate Types</option>
            {uniqueTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setRecPage(1);
            }}
          >
            <option value="ALL">All Statuses</option>
            {STATUS_OPTIONS.map((st) => (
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
                <th>Student Name</th>
                <th>Student ID</th>
                <th>Course</th>
                <th>Batch</th>
                <th>Subject</th>
                <th>Certificate Type</th>
                <th>Recommended By (Teacher)</th>
                <th>Recommendation Date</th>
                <th>Status</th>
                <th className="table-actions-col">Action</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRecommendations.length ? (
                paginatedRecommendations.map((rec) => {
                  const canGenerate =
                    rec.normalizedStatus === 'Approved' ||
                    rec.normalizedStatus === 'Certificate Generated';
                  return (
                    <tr key={rec.id}>
                      <td className="cell-strong">{rec.studentName}</td>
                      <td>{rec.studentId}</td>
                      <td>{rec.courseName}</td>
                      <td>{rec.batch}</td>
                      <td>{rec.subjectLabel}</td>
                      <td>{rec.certificateType}</td>
                      <td>{rec.teacherName}</td>
                      <td>{formatDate(rec.requestedAt)}</td>
                      <td>
                        <StatusBadge status={rec.normalizedStatus} />
                      </td>
                      <td className="table-actions-col">
                        <div className="btn-group">
                          <button
                            type="button"
                            className="btn btn-view btn-sm"
                            onClick={() => handleOpenReview(rec)}
                          >
                            View Details
                          </button>
                          {canGenerate && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleOpenGenerate(rec)}
                            >
                              {rec.normalizedStatus === 'Certificate Generated'
                                ? 'Preview & Issue'
                                : 'Generate Certificate'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={10} className="empty-state">
                    No certificate recommendations match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={safeRecPage}
          totalItems={filteredRecommendations.length}
          pageSize={PAGE_SIZE}
          onPageChange={setRecPage}
        />
      </article>

      {/* Section 2: Issued Certificates */}
      <article className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              Issued Certificates ({filteredIssued.length})
            </h2>
            <p className="section-subtitle">
              Official certificates released to students and available for PDF
              download.
            </p>
          </div>
        </div>

        <div className="filter-bar">
          <input
            type="search"
            className="form-input"
            placeholder="Search Certificate ID, Student Name, or Student ID..."
            value={issuedSearch}
            onChange={(e) => {
              setIssuedSearch(e.target.value);
              setIssuedPage(1);
            }}
          />
          <select
            className="form-select"
            value={issuedCourse}
            onChange={(e) => {
              setIssuedCourse(e.target.value);
              setIssuedPage(1);
            }}
          >
            <option value="ALL">All Courses</option>
            {(state.erpCourses || []).map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            className="form-select"
            value={issuedType}
            onChange={(e) => {
              setIssuedType(e.target.value);
              setIssuedPage(1);
            }}
          >
            <option value="ALL">All Certificate Types</option>
            {uniqueTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Certificate ID</th>
                <th>Student Name</th>
                <th>Student ID</th>
                <th>Certificate Type</th>
                <th>Course / Subject</th>
                <th>Issue Date</th>
                <th>Issued By</th>
                <th className="table-actions-col">Action</th>
              </tr>
            </thead>
            <tbody>
              {paginatedIssued.length ? (
                paginatedIssued.map((rec) => {
                  const certPayload = toPrintableCert(rec);
                  return (
                    <tr key={`issued-${rec.id}`}>
                      <td>
                        <span className="badge badge-blue">
                          {certPayload.certificateId}
                        </span>
                      </td>
                      <td className="cell-strong">{rec.studentName}</td>
                      <td>{rec.studentId}</td>
                      <td>{certPayload.certificateType}</td>
                      <td>
                        <div>{certPayload.courseName}</div>
                        <div className="cell-sub">{certPayload.subjectName}</div>
                      </td>
                      <td>{formatDate(certPayload.issueDate)}</td>
                      <td>{rec.issuedBy || adminProfile.name}</td>
                      <td className="table-actions-col">
                        <div className="btn-group">
                          <button
                            type="button"
                            className="btn btn-view btn-sm"
                            onClick={() =>
                              openModal({
                                title: `Certificate — ${certPayload.certificateId}`,
                                wide: true,
                                render: (close) => (
                                  <ViewIssuedCertificateModal
                                    certificate={certPayload}
                                    onClose={close}
                                    showToast={showToast}
                                  />
                                )
                              })
                            }
                          >
                            View Certificate
                          </button>
                          <button
                            type="button"
                            className="btn btn-view btn-sm"
                            onClick={() => {
                              const ok = openCertificatePdf(certPayload);
                              if (!ok) {
                                showToast(
                                  'error',
                                  'Allow pop-ups to download the certificate PDF.'
                                );
                              }
                            }}
                          >
                            Download PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="empty-state">
                    No issued certificates found matching the filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={safeIssuedPage}
          totalItems={filteredIssued.length}
          pageSize={PAGE_SIZE}
          onPageChange={setIssuedPage}
        />
      </article>
    </>
  );
}
