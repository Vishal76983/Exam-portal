/**
 * Teacher Panel Controller
 * Scopes courses, subjects, batches, students, and examinations strictly to the
 * logged-in faculty member (`state.teacher.erpId`) and syncs changes with Admin/Student tabs.
 */
import { useCallback, useEffect, useState } from 'react';
import { MessageCircleQuestion } from 'lucide-react';
import useToast from '../../hooks/useToast.js';
import { clearAuthSession } from '../../services/erpAuthService.js';
import { DOUBTS_STORAGE_KEY } from '../../services/doubtSyncService.js';
import {
  STORAGE_KEY,
  TeacherERPService,
  loadState,
  saveState,
  syncStateFromBackend,
  syncExaminationLifecycle
} from '../../services/erpPortalService.js';
import { getInitials } from '../../utils/formatters.js';
import { normalizeTeacherNotifications } from '../../utils/notificationHelpers.js';
import PortalShell from '../../components/layout/PortalShell.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { ConfirmDialog, Modal } from '../../components/common/Modal.jsx';
import ToastContainer from '../../components/common/ToastContainer.jsx';
import {
  BookOpenIcon,
  FileBarChartIcon,
  FileTextIcon,
  FolderOpenIcon,
  LayoutDashboardIcon,
  PresentationIcon,
  SquareCheckIcon,
  UserSquareIcon,
  VideoIcon
} from '../../components/common/Icons.jsx';
import TeacherDashboard from './TeacherDashboard.jsx';
import TeacherProfile from './TeacherProfile.jsx';
import TeacherCourses from './TeacherCourses.jsx';
import TeacherLectures from './TeacherLectures.jsx';
import TeacherVivas from './TeacherVivas.jsx';
import TeacherMaterials from './TeacherMaterials.jsx';
import TeacherDoubts from './TeacherDoubts.jsx';
import TeacherExaminations from './TeacherExaminations.jsx';
import TeacherResults from './TeacherResults.jsx';
import TeacherReports from './TeacherReports.jsx';

const MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboardIcon },
  { id: 'profile', label: 'My Profile', icon: UserSquareIcon },
  { id: 'courses', label: 'My Courses & Subjects', icon: BookOpenIcon },
  { id: 'lectures', label: 'Lecture Management', icon: PresentationIcon },
  { id: 'materials', label: 'Study Materials', icon: FolderOpenIcon },
  { id: 'doubts', label: 'Doubt Resolution', icon: MessageCircleQuestion },
  { id: 'examinations', label: 'Examination Management', icon: FileTextIcon },
  { id: 'vivas', label: 'Viva Management', icon: VideoIcon },
  { id: 'results', label: 'Results & Grades', icon: SquareCheckIcon },
  { id: 'reports', label: 'Reports', icon: FileBarChartIcon }
];

export default function TeacherPanel({ onNavigatePath }) {
  const [state, setState] = useState(() => loadState());
  const [activeSection, setActiveSection] = useState('dashboard');
  const [courseFilter, setCourseFilter] = useState(null);
  const [activeDoubtId, setActiveDoubtId] = useState(null);
  const [modalConfig, setModalConfig] = useState(null);
  const [allNotifsOpen, setAllNotifsOpen] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const { toasts, showToast } = useToast();

  const mutateState = useCallback((updater) => {
    setState((prev) => {
      const cloned = JSON.parse(JSON.stringify(prev));
      updater(cloned);
      syncExaminationLifecycle(cloned);
      // Re-hydrate teacher-scoped lists after ERP catalog updates
      const teacherId = cloned.teacher?.erpId;
      cloned.courses = TeacherERPService.getAssignedCourses(
        cloned.erpCourses,
        teacherId
      );
      cloned.subjects = TeacherERPService.buildAssignedSubjects(
        cloned.erpCourses,
        teacherId
      );
      cloned.examinations = TeacherERPService.getAssignedExaminations(
        cloned.erpExaminations,
        teacherId
      );
      saveState(cloned);
      return cloned;
    });
  }, []);

  useEffect(() => {
    let active = true;
    syncStateFromBackend().then((remote) => {
      if (active && remote) setState(remote);
    });
    const onStorage = (e) => {
      if (!e.key || e.key === STORAGE_KEY || e.key === DOUBTS_STORAGE_KEY) {
        setState(loadState());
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
      title: 'Logout from Teacher Panel',
      message:
        'Are you sure you want to end your current StreamLine Tech ERP session?',
      confirmLabel: 'Logout',
      confirmVariant: 'btn-danger',
      onConfirm: () => {
        clearAuthSession();
        showToast('info', 'Signing out from Teacher Panel...');
        setTimeout(() => {
          if (onNavigatePath) onNavigatePath('/');
          else window.location.assign('/');
        }, 400);
      }
    });
  };

  const activeMeta =
    MENU_ITEMS.find((m) => m.id === activeSection) || MENU_ITEMS[0];

  const notifications = normalizeTeacherNotifications(state.notifications || []);
  const unreadCount = notifications.filter((n) => n.unread).length;

  const markNotificationRead = (rawId) => {
    mutateState((draft) => {
      const target = (draft.notifications || []).find((n) => n.id === rawId);
      if (target) {
        target.read = true;
        target.unread = false;
      }
    });
  };

  const handleSelectNotification = (item) => {
    markNotificationRead(item.rawId);
    if (item.targetSection && MENU_ITEMS.some((m) => m.id === item.targetSection)) {
      if (item.targetSection !== 'courses') setCourseFilter(null);
      if (item.targetSection === 'doubts' && item.doubtId) {
        setActiveDoubtId(item.doubtId);
      }
      setActiveSection(item.targetSection);
    }
  };

  const handleMarkAllRead = () => {
    mutateState((draft) => {
      (draft.notifications || []).forEach((n) => {
        n.read = true;
        n.unread = false;
      });
    });
  };

  const handleViewAllNotifications = () => {
    setAllNotifsOpen(true);
  };

  const commonProps = {
    state,
    mutateState,
    navigateTo: (sectionId) => {
      if (sectionId !== 'courses') setCourseFilter(null);
      setActiveSection(sectionId);
    },
    openModal: (cfg) => setModalConfig(cfg),
    closeModal: () => setModalConfig(null),
    confirmAction: (cfg) => setConfirmState(cfg),
    showToast,
    handleLogout
  };

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return (
          <TeacherDashboard
            {...commonProps}
            onSelectCourse={(courseId) => {
              setCourseFilter({ courseId, subjectId: 'ALL', search: '' });
              setActiveSection('courses');
            }}
          />
        );
      case 'profile':
        return <TeacherProfile {...commonProps} />;
      case 'courses':
        return (
          <TeacherCourses
            key={courseFilter?.courseId || 'all'}
            {...commonProps}
            initialFilter={courseFilter}
          />
        );
      case 'lectures':
        return <TeacherLectures {...commonProps} />;
      case 'materials':
        return <TeacherMaterials {...commonProps} />;
      case 'doubts':
        return (
          <TeacherDoubts
            {...commonProps}
            initialDoubtId={activeDoubtId}
            onClearInitialDoubt={() => setActiveDoubtId(null)}
          />
        );
      case 'examinations':
        return <TeacherExaminations {...commonProps} />;
      case 'vivas':
        return <TeacherVivas {...commonProps} />;
      case 'results':
        return <TeacherResults {...commonProps} />;
      case 'reports':
        return <TeacherReports {...commonProps} />;
      default:
        return <TeacherDashboard {...commonProps} />;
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
        {modalConfig?.render ? modalConfig.render(() => setModalConfig(null)) : null}
      </Modal>
      <Modal
        isOpen={allNotifsOpen}
        title="All Notifications"
        wide
        onClose={() => setAllNotifsOpen(false)}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px'
          }}
        >
          <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
            {unreadCount} unread notification{unreadCount === 1 ? '' : 's'}
          </span>
          <button
            type="button"
            className="btn btn-edit btn-sm"
            disabled={unreadCount === 0}
            onClick={handleMarkAllRead}
          >
            Mark all as read
          </button>
        </div>
        <div className="dash-list">
          {notifications.length ? (
            notifications.map((n) => (
              <div
                key={n.id}
                className="dash-list-item"
                style={
                  n.unread
                    ? { background: '#eef6ff', borderColor: 'var(--ice-blue)' }
                    : undefined
                }
              >
                <div>
                  <p className="dash-list-title">
                    {n.title}{' '}
                    <StatusBadge status={n.unread ? 'Pending' : 'Completed'} />
                  </p>
                  <p className="dash-list-meta">
                    {n.message} &bull; {n.time}
                  </p>
                </div>
                <div className="btn-group">
                  {n.targetSection && (
                    <button
                      type="button"
                      className="btn btn-view btn-sm"
                      onClick={() => {
                        setAllNotifsOpen(false);
                        handleSelectNotification(n);
                      }}
                    >
                      Open
                    </button>
                  )}
                  {n.unread && (
                    <button
                      type="button"
                      className="btn btn-edit btn-sm"
                      onClick={() => markNotificationRead(n.rawId)}
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <p className="empty-state">No notifications available.</p>
          )}
        </div>
        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-cancel"
            onClick={() => setAllNotifsOpen(false)}
          >
            Close
          </button>
        </div>
      </Modal>
      <ConfirmDialog
        confirmState={confirmState}
        onClose={() => setConfirmState(null)}
      />
    </>
  );

  return (
    <PortalShell
      portalLabel="Teacher Panel"
      menuItems={MENU_ITEMS}
      activeSection={activeSection}
      onSelectSection={(id) => {
        if (id !== 'courses') setCourseFilter(null);
        setActiveSection(id);
      }}
      onLogout={handleLogout}
      pageTitle={activeMeta.title}
      profile={{
        name: state.teacher.name,
        subtitle: `Faculty • ${state.teacher.erpId}`,
        initials: getInitials(state.teacher.name),
        photoDataUrl: state.teacher.photoDataUrl,
        title: 'Open My Profile'
      }}
      onProfileClick={() => setActiveSection('profile')}
      notifications={notifications}
      unreadCount={unreadCount}
      onSelectNotification={handleSelectNotification}
      onMarkAllRead={handleMarkAllRead}
      onViewAllNotifications={handleViewAllNotifications}
      overlays={overlays}
    >
      {renderSection()}
    </PortalShell>
  );
}
