import {
  AwardIcon,
  BellIcon,
  CalendarIcon,
  ClipboardListIcon,
  GraduationCapIcon,
  LayersIcon
} from '../common/Icons.jsx';

const TYPE_CONFIG = {
  assignment: {
    Icon: ClipboardListIcon,
    toneClass: 'is-assignment'
  },
  schedule: {
    Icon: CalendarIcon,
    toneClass: 'is-schedule'
  },
  batch: {
    Icon: LayersIcon,
    toneClass: 'is-batch'
  },
  result: {
    Icon: GraduationCapIcon,
    toneClass: 'is-result'
  },
  certificate: {
    Icon: AwardIcon,
    toneClass: 'is-certificate'
  },
  announcement: {
    Icon: BellIcon,
    toneClass: 'is-announcement'
  }
};

export default function NotificationDropdown({
  notifications = [],
  unreadCount = 0,
  onSelectNotification,
  onMarkAllRead,
  onViewAll
}) {
  return (
    <div
      className="notif-popover"
      role="region"
      aria-label="Notifications"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Fixed Header */}
      <div className="notif-dropdown-header">
        <div className="notif-dropdown-title-row">
          <h3 className="notif-dropdown-heading">Notifications</h3>
          <span
            className={`notif-count-pill ${unreadCount === 0 ? 'is-zero' : ''}`}
          >
            {unreadCount} unread
          </span>
        </div>
        <button
          type="button"
          className="notif-mark-all-btn"
          disabled={unreadCount === 0}
          onClick={onMarkAllRead}
        >
          Mark all as read
        </button>
      </div>

      {/* Scrollable Card List */}
      <div className="notif-dropdown-list">
        {notifications.length ? (
          notifications.map((item) => {
            const cfg = TYPE_CONFIG[item.type] || TYPE_CONFIG.announcement;
            const Icon = cfg.Icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`notif-card ${item.unread ? 'is-unread' : 'is-read'}`}
                onClick={() => onSelectNotification?.(item)}
              >
                <span
                  className={`notif-card-icon ${cfg.toneClass}`}
                  aria-hidden="true"
                >
                  <Icon size={16} />
                </span>
                <span className="notif-card-body">
                  <span className="notif-card-top">
                    <span className="notif-card-title">{item.title}</span>
                    {item.unread && (
                      <span
                        className="notif-unread-dot"
                        aria-label="Unread notification"
                      />
                    )}
                  </span>
                  {item.message && (
                    <span className="notif-card-desc">{item.message}</span>
                  )}
                  <span className="notif-card-time">{item.time}</span>
                </span>
              </button>
            );
          })
        ) : (
          <div className="notif-empty-state">
            <span className="notif-empty-icon" aria-hidden="true">
              <BellIcon size={20} />
            </span>
            <p className="notif-empty-title">No notifications yet</p>
            <p className="notif-empty-sub">
              You&apos;re all caught up with your examination updates.
            </p>
          </div>
        )}
      </div>

      {/* Fixed Footer */}
      {onViewAll && (
        <div className="notif-dropdown-footer">
          <button
            type="button"
            className="notif-view-all-btn"
            onClick={onViewAll}
          >
            View All Notifications
          </button>
        </div>
      )}
    </div>
  );
}
