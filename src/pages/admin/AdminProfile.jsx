import { AdminERPService } from '../../services/adminErpService.js';
import { TeacherERPService } from '../../services/erpPortalService.js';
import { getInitials } from '../../utils/formatters.js';
import {
  BuildingIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  LayersIcon,
  MailIcon,
  PhoneIcon,
  ShieldCheckIcon,
  UserRoundIcon,
  UserSquareIcon
} from '../../components/common/Icons.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';

function ProfileFieldCard({ icon: Icon, label, value, children }) {
  return (
    <div className="profile-info-field">
      <span className="profile-field-icon" aria-hidden="true">
        <Icon size={16} />
      </span>
      <div>
        <small>{label}</small>
        {children || <strong>{value || '—'}</strong>}
      </div>
    </div>
  );
}

export default function AdminProfile({ adminState, openModal }) {
  const profile = AdminERPService.getAdminProfile(adminState);
  const erpAccountUrl =
    TeacherERPService.getErpAccountUrl() || TeacherERPService.getErpPortalUrl();

  const personalFields = [
    { icon: UserRoundIcon, label: 'Full Name', value: profile.name },
    { icon: UserSquareIcon, label: 'Admin ID', value: profile.erpId },
    { icon: MailIcon, label: 'Email Address', value: profile.email },
    { icon: PhoneIcon, label: 'Contact Number', value: profile.phone },
    {
      icon: CheckCircleIcon,
      label: 'Profile Photo',
      value: profile.photoDataUrl ? 'Synced from ERP' : 'Initials Avatar (ERP Managed)'
    }
  ];

  const professionalFields = [
    { icon: UserRoundIcon, label: 'Designation', value: profile.designation },
    { icon: ShieldCheckIcon, label: 'Role', value: profile.role },
    { icon: LayersIcon, label: 'Department', value: profile.department },
    { icon: BuildingIcon, label: 'Institution Name', value: profile.institutionName },
    { icon: CalendarIcon, label: 'Academic Session', value: profile.academicSession }
  ];

  const handleManageAccount = () => {
    if (erpAccountUrl) {
      window.location.assign(erpAccountUrl);
      return;
    }

    openModal({
      title: 'StreamLine Tech ERP Account Management',
      render: (close) => (
        <>
          <p style={{ margin: '0 0 12px', lineHeight: 1.6 }}>
            Admin profile details, contact information, and password changes are
            managed exclusively through your institution&apos;s main StreamLine
            Tech ERP portal.
          </p>
          <p
            style={{
              margin: '0 0 18px',
              fontSize: '0.86rem',
              color: 'var(--text-muted)',
              lineHeight: 1.55
            }}
          >
            No external ERP URL is configured in this local demonstration
            environment. Set{' '}
            <code>window.STREAMLINE_ERP_CONFIG.erpAccountUrl</code> (or{' '}
            <code>erpPortalUrl</code>) to connect your live ERP portal.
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
      {/* 1. Profile Overview Card */}
      <article className="panel-card">
        <div className="profile-banner">
          <div className="profile-identity">
            <div className="profile-avatar-lg">
              {profile.photoDataUrl ? (
                <img src={profile.photoDataUrl} alt={profile.name} />
              ) : (
                getInitials(profile.name)
              )}
            </div>
            <div>
              <h2 style={{ margin: '0 0 4px', color: 'var(--navy-bg)' }}>
                {profile.name}
              </h2>
              <p
                style={{
                  margin: '0 0 8px',
                  color: 'var(--text-body)',
                  fontSize: '0.92rem',
                  fontWeight: 500
                }}
              >
                {profile.designation} &bull; {profile.department}
              </p>
              <div className="btn-group">
                <span className="badge badge-blue">
                  Admin ID: {profile.erpId}
                </span>
                <span className="badge badge-slate">Role: {profile.role}</span>
                <span className="badge badge-slate">
                  Academic Session {profile.academicSession}
                </span>
                <StatusBadge status={profile.accountStatus || 'Active'} />
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* 2. Personal Information Card */}
      <article className="panel-card">
        <div className="panel-header">
          <h2 className="panel-title">Personal Information</h2>
          <span className="badge badge-slate">Read-Only</span>
        </div>
        <div className="profile-info-grid">
          {personalFields.map((field) => (
            <ProfileFieldCard
              key={field.label}
              icon={field.icon}
              label={field.label}
              value={field.value}
            />
          ))}
        </div>
      </article>

      {/* 3. Professional Information Card */}
      <article className="panel-card">
        <div className="panel-header">
          <h2 className="panel-title">Professional Information</h2>
          <span className="badge badge-slate">ERP Synchronized</span>
        </div>
        <div className="profile-info-grid">
          {professionalFields.map((field) => (
            <ProfileFieldCard
              key={field.label}
              icon={field.icon}
              label={field.label}
              value={field.value}
            />
          ))}
        </div>
      </article>

      {/* 4. Account Information Card */}
      <article className="panel-card">
        <div className="panel-header">
          <h2 className="panel-title">Account Information</h2>
          <span className="badge badge-blue">ERP SSO</span>
        </div>
        <div className="profile-info-grid">
          <ProfileFieldCard icon={CheckCircleIcon} label="Account Status">
            <div style={{ marginTop: '2px' }}>
              <StatusBadge status={profile.accountStatus || 'Active'} />
            </div>
          </ProfileFieldCard>
          <ProfileFieldCard
            icon={ShieldCheckIcon}
            label="ERP Connection Status"
            value={profile.erpConnectionStatus}
          />
          <ProfileFieldCard
            icon={ClockIcon}
            label="Last Login Date and Time"
            value={profile.lastLoginAt}
          />
        </div>
      </article>

      {/* 5. Manage Account in ERP */}
      <section
        className="erp-redirect-card"
        aria-labelledby="admin-erp-account-heading"
      >
        <div>
          <h2 id="admin-erp-account-heading">Need to Update Your Account?</h2>
          <p>
            Your Admin profile information, contact details, and password are
            managed centrally through the StreamLine Tech ERP system. Visit the
            ERP portal to make updates.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleManageAccount}
        >
          Manage Account in ERP
        </button>
      </section>
    </>
  );
}
