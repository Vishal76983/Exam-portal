/**
 * Admin Examination Cell Controller
 * Coordinates role-gated Admin modules, dual-store (ERP + Admin) persistence,
 * cross-tab storage synchronization, and examination/result approval workflows.
 */
import { useCallback, useEffect, useState } from 'react';
import useToast from '../../hooks/useToast.js';
import {
  ADMIN_STORAGE_KEY,
  AdminERPService,
  loadAdminState,
  saveAdminState,
  syncAdminStateFromBackend
} from '../../services/adminErpService.js';
import {
  STORAGE_KEY,
  loadState,
  saveState,
  syncStateFromBackend
} from '../../services/erpPortalService.js';
import { getInitials } from '../../utils/formatters.js';
import { normalizeAdminNotifications } from '../../utils/notificationHelpers.js';
import PortalShell from '../../components/layout/PortalShell.jsx';
import { ConfirmDialog, Modal } from '../../components/common/Modal.jsx';
import ToastContainer from '../../components/common/ToastContainer.jsx';
import {
  BellIcon,
  BookOpenIcon,
  ClockIcon,
  FileTextIcon,
  LayersIcon,
  LayoutDashboardIcon,
  SquareCheckIcon,
  UserRoundIcon,
  UserSquareIcon,
  UsersIcon
} from '../../components/common/Icons.jsx';
import AdminDashboard from './AdminDashboard.jsx';
import AdminProfile from './AdminProfile.jsx';
import AdminStudents from './AdminStudents.jsx';
import AdminTeachers from './AdminTeachers.jsx';
import AdminCourses from './AdminCourses.jsx';
import AdminBatches from './AdminBatches.jsx';
import AdminExaminations from './AdminExaminations.jsx';
import AdminMonitoring from './AdminMonitoring.jsx';
import AdminResults from './AdminResults.jsx';
import AdminNotifications from './AdminNotifications.jsx';

const MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboardIcon },
  { id: 'profile', label: 'My Profile', icon: UserSquareIcon },
  { id: 'students', label: 'Student Management', icon: UsersIcon },
  { id: 'teachers', label: 'Teacher Management', icon: UserRoundIcon },
  { id: 'courses', label: 'Course & Subject Management', icon: BookOpenIcon },
  { id: 'batches', label: 'Batch Management', icon: LayersIcon },
  { id: 'examinations', label: 'Examination Management', icon: FileTextIcon },
  { id: 'monitoring', label: 'Examination Monitoring', icon: ClockIcon },
  { id: 'results', label: 'Results & Grades', icon: SquareCheckIcon },
  { id: 'notifications', label: 'Notifications', icon: BellIcon }
];

export default function AdminPanel({ onNavigatePath }) {
  const [state, setState] = useState(() => {
    const s = loadState();
    AdminERPService.syncAllAttendance(s);
    saveState(s);
    return s;
  });
  const [adminState, setAdminState] = useState(() => loadAdminState());
  const [activeSection, setActiveSection] = useState('dashboard');
  const [navOptions, setNavOptions] = useState({});
  const [modalConfig, setModalConfig] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const { toasts, showToast } = useToast();

  const mutateBoth = useCallback((updater) => {
    setState((prevErp) => {
      const nextErp = JSON.parse(JSON.stringify(prevErp));
      setAdminState((prevAdm) => {
        const nextAdm = JSON.parse(JSON.stringify(prevAdm));
        updater(nextErp, nextAdm);
        AdminERPService.syncAllAttendance(nextErp);
        saveState(nextErp);
        saveAdminState(nextAdm);
        return nextAdm;
      });
      return nextErp;
    });
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([syncStateFromBackend(), syncAdminStateFromBackend()]).then(
      ([remoteErp, remoteAdm]) => {
        if (!active) return;
        if (remoteErp) {
          AdminERPService.syncAllAttendance(remoteErp);
          setState(remoteErp);
        }
        if (remoteAdm) {
          setAdminState(remoteAdm);
        }
      }
    );
    const onStorage = (e) => {
      if (!e.key || e.key === STORAGE_KEY || e.key === ADMIN_STORAGE_KEY) {
        const s = loadState();
        AdminERPService.syncAllAttendance(s);
        setState(s);
        setAdminState(loadAdminState());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      active = false;
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const handleLogout = () => {
    setConfirmState({
      title: 'Logout of Admin Panel',
      message:
        'Are you sure you want to end your Admin Examination Cell session and return to the login portal?',
      confirmLabel: 'Logout',
      confirmVariant: 'btn-danger',
      onConfirm: () => {
        try {
          sessionStorage.removeItem('streamline_auth_session');
        } catch {
          // Ignore storage error
        }
        showToast('info', 'Logged out safely. Redirecting to login portal...');
        setTimeout(() => {
          if (onNavigatePath) onNavigatePath('/');
          else window.location.assign('/');
        }, 400);
      }
    });
  };

  const profile = AdminERPService.getAdminProfile(adminState);
  const notifications = normalizeAdminNotifications(
    state.adminNotifications || [],
    adminState.announcements || []
  );
  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleSelectNotification = (item) => {
    mutateBoth((erpDraft, admDraft) => {
      if (item.source === 'system') {
        const target = (erpDraft.adminNotifications || []).find(
          (n) => n.id === item.rawId
        );
        if (target) {
          target.read = true;
          target.unread = false;
        }
      } else {
        const target = (admDraft.announcements || []).find(
          (a) => a.id === item.rawId
        );
        if (target) {
          target.read = true;
        }
      }
    });
    if (item.targetSection && MENU_ITEMS.some((m) => m.id === item.targetSection)) {
      navigateTo(item.targetSection);
    }
  };

  const handleMarkAllRead = () => {
    mutateBoth((erpDraft, admDraft) => {
      (erpDraft.adminNotifications || []).forEach((n) => {
        n.read = true;
        n.unread = false;
      });
      (admDraft.announcements || []).forEach((a) => {
        a.read = true;
      });
    });
  };

  const activeMeta =
    MENU_ITEMS.find((m) => m.id === activeSection) || MENU_ITEMS[0];

  const navigateTo = (sectionId, options = {}) => {
    setNavOptions(options);
    setActiveSection(sectionId);
  };

  const commonProps = {
    state,
    adminState,
    mutateBoth,
    navigateTo,
    openModal: (cfg) => setModalConfig(cfg),
    closeModal: () => setModalConfig(null),
    confirmAction: (cfg) => setConfirmState(cfg),
    showToast,
    handleLogout
  };

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return <AdminDashboard {...commonProps} />;
      case 'profile':
        return <AdminProfile {...commonProps} />;
      case 'students':
        return <AdminStudents {...commonProps} />;
      case 'teachers':
        return <AdminTeachers {...commonProps} />;
      case 'courses':
        return <AdminCourses {...commonProps} />;
      case 'batches':
        return <AdminBatches {...commonProps} />;
      case 'examinations':
        return (
          <AdminExaminations
            key={navOptions.examTab || 'default'}
            {...commonProps}
            initialTab={navOptions.examTab || 'pending'}
          />
        );
      case 'monitoring':
        return (
          <AdminMonitoring
            key={navOptions.monitoringExamId || 'all'}
            {...commonProps}
            initialExamId={navOptions.monitoringExamId || 'all'}
          />
        );
      case 'results':
        return <AdminResults {...commonProps} />;
      case 'notifications':
        return <AdminNotifications {...commonProps} />;
      default:
        return <AdminDashboard {...commonProps} />;
    }
  };

  const overlays = (
    <>
      <ToastContainer toasts={toasts} />
      <Modal
        isOpen={Boolean(modalConfig)}
        title={modalConfig?.title || ''}
        wide={Boolean(modalConfig?.wide)}
        onClose={() => setModalConfig(null)}
      >
        {modalConfig?.render
          ? modalConfig.render(() => setModalConfig(null))
          : null}
      </Modal>
      <ConfirmDialog
        confirmState={confirmState}
        onClose={() => setConfirmState(null)}
      />
    </>
  );

  return (
    <PortalShell
      portalLabel="Admin Panel"
      menuItems={MENU_ITEMS}
      activeSection={activeSection}
      onSelectSection={(id) => navigateTo(id)}
      onLogout={handleLogout}
      pageTitle={activeMeta.title}
      profile={{
        name: profile.name || 'Dr. Arvind Kulkarni',
        subtitle: `Admin • ${profile.erpId || 'ADM-2026-001'}`,
        initials: getInitials(profile.name || 'Admin'),
        photoDataUrl: profile.photoDataUrl,
        title: 'Open My Profile'
      }}
      onProfileClick={() => navigateTo('profile')}
      notifications={notifications}
      unreadCount={unreadCount}
      onSelectNotification={handleSelectNotification}
      onMarkAllRead={handleMarkAllRead}
      onViewAllNotifications={() => navigateTo('notifications')}
      overlays={overlays}
    >
      {renderSection()}
    </PortalShell>
  );
}
