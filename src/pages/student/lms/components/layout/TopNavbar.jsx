import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  KeyRound,
  LogOut,
  Menu,
  Moon,
  RotateCcw,
  Search,
  User,
  BookOpen,
  PlayCircle,
  FileText,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import { COURSES, LECTURES, STUDY_MATERIALS, EXAMS } from '../../data/mockData';
import { getRelativeTime } from '../../utils/formatters';
import { IS_DEMO_MODE, apiPost } from '../../services/apiClient';
import { STORAGE_KEYS, loadFromStorage, resetAllDemoData, saveToStorage } from '../../utils/storage';
import ConfirmDialog from '../common/ConfirmDialog';

export default function TopNavbar({ onOpenMobileMenu }) {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, toggleRead, markAllAsRead } = useNotifications();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutConfirm, setLogoutConfirm] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);

  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const results = [];

    COURSES.filter(
      (c) => c.title.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
    )
      .slice(0, 3)
      .forEach((c) =>
        results.push({
          id: c.id,
          type: 'Course',
          title: c.title,
          sub: c.code,
          to: `/courses/${c.id}`,
          icon: BookOpen,
        })
      );

    LECTURES.filter((l) => l.title.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((l) =>
        results.push({
          id: l.id,
          type: 'Lecture',
          title: l.title,
          sub: l.durationLabel,
          to: `/lectures?course=${l.courseId}&lecture=${l.id}`,
          icon: PlayCircle,
        })
      );

    EXAMS.filter((e) => e.title.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((e) =>
        results.push({
          id: e.id,
          type: e.testFormat === 'Descriptive' ? 'Descriptive Test' : 'Exam',
          title: e.title,
          sub: e.status,
          to: `/exams${e.testFormat === 'Descriptive' ? '?format=descriptive' : ''}`,
          icon: FileText,
        })
      );

    STUDY_MATERIALS.filter((m) => m.title.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((m) =>
        results.push({
          id: m.id,
          type: m.fileType,
          title: m.title,
          sub: m.fileName,
          to: `/materials?search=${encodeURIComponent(m.title)}`,
          icon: FileText,
        })
      );

    return results;
  }, [query]);

  const handleLogout = () => {
    logout();
    setLogoutConfirm(false);
    toast.success('Signed out.');
    navigate('/dashboard');
  };

  const handleResetDemo = async () => {
    try {
      if (!IS_DEMO_MODE) {
        await apiPost('/demo/reset');
      }
      const existingAuth = loadFromStorage(STORAGE_KEYS.AUTH_SESSION, null);
      resetAllDemoData();
      if (existingAuth) {
        saveToStorage(STORAGE_KEYS.AUTH_SESSION, existingAuth);
      }
      setResetConfirm(false);
      toast.success('Demo data reset to initial state.');
      window.location.reload();
    } catch (err) {
      toast.error(err.message || 'Unable to reset demo data.');
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Left: Mobile Menu, Portal Breadcrumb & Global Search */}
        <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-xl text-navy hover:bg-ice-soft transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <p className="hidden md:block text-xs font-normal text-slate-500 uppercase tracking-[0.04em] whitespace-nowrap shrink-0">
            StreamLine Tech ERP &bull; Student Panel
          </p>

          <div ref={searchRef} className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              placeholder="Search courses, lectures, notes, exams..."
              aria-label="Global search"
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-surface-bg border border-slate-200/80 text-sm text-navy placeholder:text-slate-400 focus:bg-white focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 transition-all"
            />

            {searchOpen && query.trim().length >= 2 && (
              <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden z-50">
                {searchResults.length === 0 ? (
                  <div className="p-4 text-sm text-slate-500 text-center">
                    No matching courses, lectures, or materials found.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                    {searchResults.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={`${item.type}-${item.id}`}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            setQuery('');
                            navigate(item.to);
                          }}
                          className="w-full px-4 py-3 flex items-center gap-3 hover:bg-ice-soft/50 text-left transition-colors"
                        >
                          <div className="w-8 h-8 rounded-lg bg-ice-soft text-brand flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-navy truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                              {item.type} • {item.sub}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Notifications & Profile Menu */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Notification Panel Trigger */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              aria-label="Open notifications"
              className="relative p-2.5 rounded-xl bg-surface-bg hover:bg-ice-soft text-navy transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-navy">Notifications</h3>
                    <p className="text-xs text-slate-500">
                      {unreadCount} unread updates
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        await markAllAsRead();
                        toast.success('All notifications marked as read');
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {notifications.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      className={`p-3.5 flex items-start gap-3 transition-colors ${item.read ? 'bg-white' : 'bg-ice-soft/35'
                        }`}
                    >
                      <span
                        className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${item.read ? 'bg-slate-300' : 'bg-brand'
                          }`}
                      />
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!item.read) await toggleRead(item.id, true);
                            setNotifOpen(false);
                            if (item.link) navigate(item.link);
                          }}
                          className="text-left w-full"
                        >
                          <p className="text-xs font-semibold text-navy line-clamp-1">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                            {item.message}
                          </p>
                        </button>
                        <div className="flex items-center justify-between mt-1.5">
                          <span className="text-[11px] text-slate-400">
                            {getRelativeTime(item.createdAt)}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleRead(item.id, !item.read)}
                            className="text-[11px] font-medium text-brand hover:underline"
                          >
                            {item.read ? 'Mark unread' : 'Mark read'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <Link
                  to="/notifications"
                  onClick={() => setNotifOpen(false)}
                  className="block py-2.5 text-center text-xs font-semibold text-brand bg-surface-bg hover:bg-ice-soft/60 border-t border-slate-100 transition-colors"
                >
                  View All Notifications
                </Link>
              </div>
            )}
          </div>

          {/* Student Profile Menu */}
          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2.5 p-1.5 pr-2.5 rounded-xl hover:bg-surface-bg border border-transparent hover:border-slate-200 transition-all"
            >
              <img
                src={user?.avatar}
                alt={user?.name}
                className="w-8 h-8 rounded-lg object-cover border border-ice"
              />
              <div className="hidden md:block text-left leading-tight">
                <p className="text-xs font-bold text-navy">{user?.name}</p>
                <p className="text-[11px] text-slate-500">{user?.studentId}</p>
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400 hidden sm:block" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden z-50 py-1.5">
                <div className="px-4 py-2.5 border-b border-slate-100">
                  <p className="text-sm font-bold text-navy truncate">{user?.name}</p>
                  <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                </div>
                <Link
                  to="/profile"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-navy hover:bg-ice-soft/50 transition-colors"
                >
                  <User className="w-4 h-4 text-brand" />
                  My Profile & Settings
                </Link>
                <Link
                  to="/profile?changePassword=1"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-navy hover:bg-ice-soft/50 transition-colors"
                >
                  <KeyRound className="w-4 h-4 text-brand" />
                  Change Password
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    toggleTheme();
                    toast.success(isDark ? 'Switched to Default Mode' : 'Switched to Dark Mode');
                  }}
                  className="w-full flex items-center justify-between gap-2.5 px-4 py-2.5 text-sm text-navy hover:bg-ice-soft/50 transition-colors text-left"
                >
                  <span className="flex items-center gap-2.5">
                    <Moon className="w-4 h-4 text-brand" />
                    Dark Mode
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-ice-soft text-brand">
                    {isDark ? 'ON' : 'OFF'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    setResetConfirm(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-600 hover:bg-ice-soft/50 transition-colors text-left"
                >
                  <RotateCcw className="w-4 h-4 text-slate-500" />
                  Reset Demo Data
                </button>
                <div className="border-t border-slate-100 mt-1 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setLogoutConfirm(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <ConfirmDialog
        isOpen={logoutConfirm}
        onClose={() => setLogoutConfirm(false)}
        onConfirm={handleLogout}
        title="Sign Out of Streamline Tech"
        message="Are you sure you want to end your current session? Your saved lecture and exam progress remains preserved."
        confirmText="Sign Out"
        variant="danger"
      />

      <ConfirmDialog
        isOpen={resetConfirm}
        onClose={() => setResetConfirm(false)}
        onConfirm={handleResetDemo}
        title="Reset Demo Workspace"
        message="This restores all courses, lecture progress, exams, results, notifications, and doubts back to default sample records."
        confirmText="Reset Data"
        variant="danger"
      />
    </>
  );
}
