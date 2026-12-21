import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Mail, MailOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNotifications } from '../../context/NotificationContext';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import { formatDateTime } from '../../utils/formatters';

const CATEGORIES = [
  'All',
  'Lecture',
  'Material',
  'Assignment',
  'Exam',
  'Result',
  'Viva',
  'Certificate',
  'Doubt',
  'Feedback',
];

export default function NotificationsPage() {
  const { notifications, unreadCount, toggleRead, markAllAsRead } = useNotifications();
  const navigate = useNavigate();

  const [readFilter, setReadFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      const matchesRead =
        readFilter === 'All' ||
        (readFilter === 'Unread' && !n.read) ||
        (readFilter === 'Read' && n.read);
      const matchesCat =
        categoryFilter === 'All' || n.category === categoryFilter;
      return matchesRead && matchesCat;
    });
  }, [notifications, readFilter, categoryFilter]);

  const pageSize = 8;
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-6">
      <Breadcrumbs />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">Notification Center</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            You have <strong className="text-brand">{unreadCount}</strong> unread academic updates
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={async () => {
              await markAllAsRead();
              toast.success('All notifications marked as read.');
            }}
            className="btn-primary self-start sm:self-auto"
          >
            <CheckCheck className="w-4 h-4" />
            Mark All as Read
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="lms-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex gap-2">
          {['All', 'Unread', 'Read'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setReadFilter(tab);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                readFilter === tab
                  ? 'bg-brand text-white'
                  : 'bg-surface-bg text-navy hover:bg-ice-soft/60'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-slate-500">Category:</span>
          <select
            aria-label="Filter notifications by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="input-field w-44 py-1.5 text-xs"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications match your filter"
          description="Try switching between All, Unread, and Read filters."
        />
      ) : (
        <div className="lms-card divide-y divide-slate-100 overflow-hidden">
          {paginated.map((item) => (
            <div
              key={item.id}
              className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                item.read ? 'bg-white' : 'bg-ice-soft/35'
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    item.read
                      ? 'bg-slate-100 text-slate-500'
                      : 'bg-brand text-white'
                  }`}
                >
                  {item.read ? (
                    <MailOpen className="w-4 h-4" />
                  ) : (
                    <Mail className="w-4 h-4" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <Badge variant={item.read ? 'slate' : 'blue'}>
                      {item.category}
                    </Badge>
                    <span className="text-[11px] text-slate-400">
                      {formatDateTime(item.createdAt)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!item.read) await toggleRead(item.id, true);
                      if (item.link) navigate(item.link);
                    }}
                    className="text-left"
                  >
                    <p className="text-sm font-bold text-navy hover:text-brand">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">{item.message}</p>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => toggleRead(item.id, !item.read)}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  {item.read ? 'Mark Unread' : 'Mark Read'}
                </button>
                {item.link && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!item.read) await toggleRead(item.id, true);
                      navigate(item.link);
                    }}
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    Open
                  </button>
                )}
              </div>
            </div>
          ))}

          <div className="p-4">
            <Pagination
              currentPage={page}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}
    </div>
  );
}
