import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  PlayCircle,
  FileText,
  ClipboardList,
  MonitorCheck,
  BarChart3,
  Video,
  Award,
  Bell,
  MessageCircleQuestion,
  UserCircle,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  LogOut,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import ConfirmDialog from '../common/ConfirmDialog';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/courses', label: 'My Courses', icon: BookOpen },
  { to: '/lectures', label: 'Video Lectures', icon: PlayCircle },
  { to: '/materials', label: 'Study Materials', icon: FileText },
  { to: '/assignments', label: 'Assignments', icon: ClipboardList },
  { to: '/exams', label: 'Online Exams', icon: MonitorCheck },
  { to: '/results', label: 'Results & Analytics', icon: BarChart3 },
  { to: '/viva', label: 'Viva Exams', icon: Video },
  { to: '/certificates', label: 'Certificates', icon: Award },
  { to: '/notifications', label: 'Notifications', icon: Bell, showBadge: true },
  { to: '/doubts', label: 'Doubt Portal', icon: MessageCircleQuestion },
  { to: '/profile', label: 'Profile & Settings', icon: UserCircle },
];

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const { unreadCount } = useNotifications();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [logoutConfirm, setLogoutConfirm] = useState(false);

  const handleConfirmLogout = () => {
    logout();
    setLogoutConfirm(false);
    toast.success('Signed out.');
    navigate('/dashboard');
  };

  const navContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-navy text-white select-none">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
        <div className="flex items-center overflow-hidden">
          {!collapsed || isMobile ? (
            <div
              className="font-heading font-bold text-[1.3rem] tracking-[-0.02em] inline-flex items-baseline gap-[5px] whitespace-nowrap"
              aria-label="StreamLine Tech"
            >
              <span className="text-white">StreamLine</span>
              <span className="text-ice">Tech</span>
            </div>
          ) : (
            <div
              className="w-9 h-9 rounded-xl bg-brand flex items-center justify-center shrink-0 shadow-sm"
              title="StreamLine Tech"
            >
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
          )}
        </div>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-lg text-ice hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex p-1.5 rounded-lg text-ice/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => isMobile && onCloseMobile()}
              title={collapsed && !isMobile ? item.label : undefined}
              className={({ isActive }) =>
                `group flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${isActive
                  ? 'bg-brand text-white shadow-sm'
                  : 'text-slate-200 hover:bg-ice/15 hover:text-ice'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-5 h-5 shrink-0 transition-colors ${isActive ? 'text-white' : 'text-ice/90 group-hover:text-ice'
                        }`}
                    />
                    {(!collapsed || isMobile) && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </div>
                  {item.showBadge && unreadCount > 0 && (
                    <span
                      className={`px-2 py-0.5 text-[11px] font-bold rounded-full shrink-0 ${isActive
                        ? 'bg-white text-brand'
                        : 'bg-ice text-navy'
                        }`}
                    >
                      {unreadCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Sidebar Footer Logout */}
      <div className="p-3 border-t border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => {
            if (isMobile) onCloseMobile();
            setLogoutConfirm(true);
          }}
          title={collapsed && !isMobile ? 'Logout' : undefined}
          className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#fecaca] hover:bg-red-600/20 hover:text-white transition-colors ${
            collapsed && !isMobile ? 'justify-center px-2' : ''
          }`}
        >
          <LogOut className="w-[18px] h-[18px] shrink-0 opacity-90" />
          {(!collapsed || isMobile) && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 border-r border-navy-900/20 ${collapsed ? 'w-[76px]' : 'w-64'
          }`}
      >
        <div className="sticky top-0 h-screen">{navContent(false)}</div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {navContent(true)}
          </aside>
        </div>
      )}

      <ConfirmDialog
        isOpen={logoutConfirm}
        onClose={() => setLogoutConfirm(false)}
        onConfirm={handleConfirmLogout}
        title="Sign Out of Streamline Tech"
        message="Are you sure you want to end your current session? Your saved lecture and exam progress remains preserved."
        confirmText="Sign Out"
        variant="danger"
      />
    </>
  );
}
