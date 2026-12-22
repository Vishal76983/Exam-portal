import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { LogOutIcon } from '../common/Icons.jsx';
import NotificationDropdown from '../notifications/NotificationDropdown.jsx';

export default function PortalShell({
  portalLabel,
  menuItems,
  activeSection,
  onSelectSection,
  onLogout,
  pageTitle,
  profile,
  onProfileClick,
  notifications = [],
  unreadCount = 0,
  onSelectNotification,
  onMarkAllRead,
  onViewAllNotifications,
  showNotifications = true,
  headerExtra = null,
  overlays = null,
  children
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);
  const mainRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (notifOpen && notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [notifOpen]);

  const handleSelect = (id) => {
    setMobileOpen(false);
    setNotifOpen(false);
    onSelectSection(id);
    mainRef.current?.focus({ preventScroll: true });
  };

  return (
    <div className="portal-shell">
      <div className="portal-layout">
        {mobileOpen && (
          <div
            className="sidebar-backdrop"
            onClick={() => setMobileOpen(false)}
          />
        )}

        <aside
          className={`sidebar ${mobileOpen ? 'is-open' : ''}`}
          aria-label={`${portalLabel} Navigation`}
        >
          <div className="sidebar-brand">
            <div className="brand-name" aria-label="StreamLine Tech">
              <span className="brand-primary">StreamLine</span>
              <span className="brand-accent">Tech</span>
            </div>
            <button
              type="button"
              className="sidebar-close-btn"
              aria-label="Close navigation menu"
              onClick={() => setMobileOpen(false)}
            >
              &times;
            </button>
          </div>

          <nav className="sidebar-nav" aria-label="Main Menu">
            <ul className="sidebar-menu">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = item.id === activeSection;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`nav-item ${isActive ? 'is-active' : ''}`}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => handleSelect(item.id)}
                    >
                      <span className="nav-item-content">
                        {Icon && <Icon />}
                        <span className="nav-label">{item.label}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="sidebar-footer">
            <button
              type="button"
              className="nav-item nav-item-logout"
              onClick={() => {
                setMobileOpen(false);
                onLogout();
              }}
            >
              <span className="nav-item-content">
                <LogOutIcon />
                <span className="nav-label">Logout</span>
              </span>
            </button>
          </div>
        </aside>

        <div className="workspace">
          <header className="topbar">
            <div className="topbar-left">
              <button
                type="button"
                className="mobile-menu-btn"
                aria-label="Open navigation menu"
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen(true)}
              >
                &#9776;
              </button>
              <div>
                <p className="topbar-breadcrumb">
                  StreamLine Tech ERP &bull; {portalLabel}
                </p>
                <h1 className="topbar-title">{pageTitle}</h1>
              </div>
            </div>

            <div className="topbar-right">
              {headerExtra}
              <span className="session-pill">Academic Session 2026&ndash;27</span>

              {showNotifications && (
                <div className="notification-wrapper" ref={notifRef}>
                  <button
                    type="button"
                    className="topbar-icon-btn"
                    aria-label="Open notifications"
                    aria-expanded={notifOpen}
                    onClick={(e) => {
                      e.stopPropagation();
                      setNotifOpen((prev) => !prev);
                    }}
                  >
                    <Bell size={20} strokeWidth={2} />
                    {unreadCount > 0 && (
                      <span className="notif-badge">{unreadCount}</span>
                    )}
                  </button>

                  {notifOpen && (
                    <NotificationDropdown
                      notifications={notifications}
                      unreadCount={unreadCount}
                      onSelectNotification={(item) => {
                        setNotifOpen(false);
                        onSelectNotification?.(item);
                      }}
                      onMarkAllRead={onMarkAllRead}
                      onViewAll={
                        onViewAllNotifications
                          ? () => {
                            setNotifOpen(false);
                            onViewAllNotifications();
                          }
                          : undefined
                      }
                    />
                  )}
                </div>
              )}

              <button
                type="button"
                className="topbar-profile"
                onClick={onProfileClick}
                title={profile?.title || ''}
                style={onProfileClick ? undefined : { cursor: 'default' }}
              >
                <span className="avatar-circle">
                  {profile?.photoDataUrl ? (
                    <img src={profile.photoDataUrl} alt={profile.name} />
                  ) : (
                    profile?.initials
                  )}
                </span>
                <span className="topbar-profile-meta">
                  <strong>{profile?.name}</strong>
                  <small>{profile?.subtitle}</small>
                </span>
              </button>
            </div>
          </header>

          <main ref={mainRef} className="main-content" tabIndex={-1}>
            {children}
          </main>

          <footer className="portal-footer">
            <div className="portal-footer-inner">
              <p>
                &copy; 2026{' '}
                <span className="portal-footer-brand">Streamline Tech Erp</span>
              </p>
              <p>Pune Main &bull; Mumbai &bull; Bangalore</p>
            </div>
          </footer>
        </div>
      </div>
      {overlays}
    </div>
  );
}
