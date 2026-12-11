import { useEffect, useState } from 'react';
import { TeacherERPService } from '../../services/erpPortalService.js';
import { formatDate, getInitials } from '../../utils/formatters.js';
import {
  CheckCircleIcon,
  ClockIcon,
  ShieldCheckIcon
} from '../../components/common/Icons.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';

export default function TeacherProfile({ state, openModal }) {
  const t = state.teacher;
  const [accountInfo, setAccountInfo] = useState(() =>
    TeacherERPService.getTeacherAccountInfo(state)
  );

  useEffect(() => {
    let active = true;
    TeacherERPService.fetchTeacherAccountInfo(state).then((resolved) => {
      if (active && resolved) {
        setAccountInfo(resolved);
      }
    });
    return () => {
      active = false;
    };
  }, [state]);

  const personalFields = [
    { label: 'Full Name', value: t.name },
    { label: 'Faculty ERP ID', value: t.erpId },
    { label: 'Department', value: t.department },
    { label: 'Joining Date', value: formatDate(t.joiningDate) },
    { label: 'Institutional Email', value: t.email },
    { label: 'Contact Number', value: t.phone }
  ];

  const handleGoToErp = () => {
    const configuredUrl = TeacherERPService.getErpPortalUrl();
    if (configuredUrl) {
      window.location.assign(configuredUrl);
      return;
    }

    openModal({
      title: 'StreamLine Tech ERP Portal',
      render: (close) => (
        <>
          <p style={{ margin: '0 0 12px', lineHeight: 1.6 }}>
            All teacher profile, password, qualification, and experience updates are
            handled exclusively through your institution&apos;s StreamLine Tech ERP portal.
          </p>
          <p
            style={{
              margin: '0 0 18px',
              fontSize: '0.86rem',
              color: 'var(--text-muted)',
              lineHeight: 1.55
            }}
          >
            No external ERP URL is configured in this local demonstration environment.
            Set <code>window.STREAMLINE_ERP_CONFIG.erpPortalUrl</code> to enable
            automatic redirection to your institution&apos;s ERP portal.
          </p>
          <div className="modal-footer">
            <button type="button" className="btn btn-primary" onClick={close}>
              Close
            </button>
          </div>
        </>
      )
    });
  };

  return (
    <>
      <article className="panel-card">
        <div className="profile-banner">
          <div className="profile-identity">
            <div className="profile-avatar-lg">
              {t.photoDataUrl ? (
                <img src={t.photoDataUrl} alt={t.name} />
              ) : (
                getInitials(t.name)
              )}
            </div>
            <div>
              <h2 style={{ margin: '0 0 4px', color: 'var(--navy-bg)' }}>{t.name}</h2>
              <p
                style={{
                  margin: '0 0 8px',
                  color: 'var(--text-body)',
                  fontSize: '0.92rem',
                  fontWeight: 500
                }}
              >
                {t.designation} &bull; {t.department}
              </p>
              <div className="btn-group">
                <span className="badge badge-blue">ERP ID: {t.erpId}</span>
                <span className="badge badge-slate">
                  Academic Session {t.academicSession}
                </span>
                <span className="badge badge-green">ERP Synchronized</span>
              </div>
            </div>
          </div>
        </div>
      </article>

      <article className="panel-card">
        <div className="panel-header">
          <h2 className="panel-title">Personal &amp; Contact Information</h2>
          <span className="badge badge-slate">Read-Only</span>
        </div>
        <div className="profile-info-grid">
          {personalFields.map((field) => (
            <div key={field.label} className="profile-info-field">
              <div>
                <small>{field.label}</small>
                <strong>{field.value}</strong>
              </div>
            </div>
          ))}
        </div>
      </article>

      <div className="two-col-grid" style={{ marginBottom: '20px' }}>
        <article className="panel-card">
          <div className="panel-header">
            <h2 className="panel-title">Educational Qualifications</h2>
          </div>
          {t.qualifications.length ? (
            <div className="item-list">
              {t.qualifications.map((q, idx) => (
                <div key={`${q.degree}-${idx}`} className="profile-record-card">
                  <div className="profile-record-top">
                    <h4>{q.degree}</h4>
                    <span className="badge badge-blue">{q.year}</span>
                  </div>
                  <p className="profile-record-meta">{q.institution}</p>
                  <p className="profile-record-sub">
                    Specialization: {q.specialization}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-state">
              No educational qualifications synced from ERP.
            </p>
          )}
        </article>

        <article className="panel-card">
          <div className="panel-header">
            <h2 className="panel-title">Teaching Experience</h2>
          </div>
          {t.experience.length ? (
            <div className="item-list">
              {t.experience.map((ex, idx) => (
                <div key={`${ex.role}-${idx}`} className="profile-record-card">
                  <div className="profile-record-top">
                    <h4>{ex.role}</h4>
                    <span className="badge badge-slate">{ex.duration}</span>
                  </div>
                  <p className="profile-record-meta">{ex.institution}</p>
                  <p className="profile-record-sub">Subjects Taught: {ex.focus}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-state">
              No teaching experience records synced from ERP.
            </p>
          )}
        </article>
      </div>

      <article className="panel-card">
        <div className="panel-header">
          <h2 className="panel-title">Assigned Courses &amp; Subjects</h2>
          <span className="badge badge-blue">Session {t.academicSession}</span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Subject Code</th>
                <th>Subject Name</th>
                <th>Course</th>
                <th>Batch</th>
                <th>Credits</th>
                <th>Academic Session</th>
              </tr>
            </thead>
            <tbody>
              {state.subjects.length ? (
                state.subjects.map((sub) => (
                  <tr key={sub.id}>
                    <td>
                      <strong>{sub.code}</strong>
                    </td>
                    <td>{sub.name}</td>
                    <td>{sub.courseName}</td>
                    <td>{sub.batch}</td>
                    <td>{sub.credits}</td>
                    <td>{sub.session}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No courses or subjects assigned.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </article>

      {/* Account Information */}
      <article className="panel-card" aria-labelledby="teacher-account-info-heading">
        <div className="panel-header">
          <h2 id="teacher-account-info-heading" className="panel-title">
            Account Information
          </h2>
          <span className="badge badge-blue">ERP SSO</span>
        </div>

        <div className="profile-info-grid">
          <div className="profile-info-field">
            <span className="profile-field-icon" aria-hidden="true">
              <CheckCircleIcon size={16} />
            </span>
            <div>
              <small>ACCOUNT STATUS</small>
              <div style={{ marginTop: '2px' }}>
                <StatusBadge status={accountInfo.accountStatus} />
              </div>
            </div>
          </div>

          <div className="profile-info-field">
            <span className="profile-field-icon" aria-hidden="true">
              <ShieldCheckIcon size={16} />
            </span>
            <div>
              <small>ERP CONNECTION STATUS</small>
              <strong>{accountInfo.erpConnectionStatus}</strong>
            </div>
          </div>

          <div className="profile-info-field">
            <span className="profile-field-icon" aria-hidden="true">
              <ClockIcon size={16} />
            </span>
            <div>
              <small>LAST LOGIN DATE AND TIME</small>
              <strong>{accountInfo.lastLoginAt}</strong>
            </div>
          </div>
        </div>
      </article>

      <section className="erp-redirect-card" aria-labelledby="erp-update-heading">
        <div>
          <h2 id="erp-update-heading">Need to Update Your Information?</h2>
          <p>
            Your profile information is managed through the StreamLine Tech ERP
            system. To update your personal details, contact information,
            qualifications or teaching experience, please visit the ERP portal.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleGoToErp}
        >
          Go to ERP Portal
        </button>
      </section>
    </>
  );
}
