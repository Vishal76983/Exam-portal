import { useState } from 'react';
import { AdminERPService } from '../../services/adminErpService.js';
import { TeacherERPService } from '../../services/erpPortalService.js';
import { formatNowTimestamp } from '../../utils/formatters.js';

export default function AdminNotifications({
  state,
  adminState,
  mutateBoth,
  showToast
}) {
  const [audience, setAudience] = useState('Teachers');
  const [category, setCategory] = useState('Admin Announcement');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [filter, setFilter] = useState('all');

  const announcements = adminState.announcements || [];
  const systemAlerts = state.adminNotifications || [];

  const combined = [
    ...announcements.map((a) => ({ ...a, source: 'announcement' })),
    ...systemAlerts.map((n) => ({
      id: n.id,
      audience: 'Admin Cell',
      category: n.category || 'Examination Alert',
      title: n.category || 'Faculty Submission Alert',
      message: n.message,
      sentAt: n.time,
      read: !n.unread,
      source: 'system'
    }))
  ];

  const filtered = combined.filter((item) => {
    if (filter === 'unread') return !item.read;
    if (filter === 'teachers') {
      return (
        item.audience === 'Teachers' ||
        item.audience === 'Teachers & Students'
      );
    }
    if (filter === 'students') {
      return (
        item.audience === 'Students' ||
        item.audience === 'Teachers & Students'
      );
    }
    return true;
  });

  const handleSend = (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      showToast('error', 'Title and message are required.');
      return;
    }
    const now = formatNowTimestamp();
    mutateBoth((erpDraft, admDraft) => {
      admDraft.announcements = admDraft.announcements || [];
      admDraft.announcements.unshift({
        id: TeacherERPService.generateId('ANN'),
        audience,
        category,
        title: title.trim(),
        message: message.trim(),
        sentAt: now,
        read: false
      });

      if (audience === 'Teachers' || audience === 'Teachers & Students') {
        erpDraft.notifications = erpDraft.notifications || [];
        erpDraft.notifications.unshift({
          id: TeacherERPService.generateId('NTF'),
          title: category,
          category,
          message: `${title.trim()}: ${message.trim()}`,
          time: now,
          read: false,
          unread: true
        });
      }

      AdminERPService.logActivity(
        admDraft,
        admDraft.adminProfile.name,
        `Sent "${title.trim()}" notification to ${audience}.`
      );
    });
    setTitle('');
    setMessage('');
    showToast('success', `Notification sent to ${audience}.`);
  };

  return (
    <div className="dash-row-grid">
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Send Announcement</h2>
            <p className="section-subtitle">
              Broadcast examination updates to faculty members and students.
            </p>
          </div>
        </div>

        <form onSubmit={handleSend}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="ann-audience">
                Target Audience *
              </label>
              <select
                id="ann-audience"
                className="form-select"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
              >
                <option value="Teachers">Teachers</option>
                <option value="Students">Students</option>
                <option value="Teachers & Students">
                  Teachers &amp; Students
                </option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="ann-category">
                Notification Type *
              </label>
              <select
                id="ann-category"
                className="form-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Admin Announcement">Admin Announcement</option>
                <option value="Upcoming Examination">Upcoming Examination</option>
                <option value="Exam Schedule Update">Exam Schedule Update</option>
                <option value="Result Publication">Result Publication</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="ann-title">
              Announcement Title *
            </label>
            <input
              id="ann-title"
              type="text"
              className="form-input"
              required
              placeholder="e.g., Session 2026–27 Practical Schedule Guidelines"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="ann-message">
              Message *
            </label>
            <textarea
              id="ann-message"
              className="form-textarea"
              rows={4}
              required
              placeholder="Write clear instructions or examination notice..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary">
              Send Notification
            </button>
          </div>
        </form>
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Notification History</h2>
            <p className="section-subtitle">
              Sent announcements and faculty examination alerts.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              mutateBoth((erpDraft, admDraft) => {
                (admDraft.announcements || []).forEach((a) => {
                  a.read = true;
                });
                (erpDraft.adminNotifications || []).forEach((n) => {
                  n.unread = false;
                  n.read = true;
                });
              });
              showToast('success', 'All notifications marked as read.');
            }}
          >
            Mark All Read
          </button>
        </div>

        <div className="tab-bar" style={{ marginBottom: '14px' }}>
          {[
            { id: 'all', label: 'All' },
            { id: 'unread', label: 'Unread' },
            { id: 'teachers', label: 'Teachers' },
            { id: 'students', label: 'Students' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`tab-btn ${filter === t.id ? 'is-active' : ''}`}
              onClick={() => setFilter(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="dash-list-stack">
          {filtered.length ? (
            filtered.map((item) => (
              <div
                key={`${item.source}-${item.id}`}
                className="dash-list-item"
                style={
                  !item.read
                    ? { background: 'var(--ice-blue-soft)' }
                    : undefined
                }
              >
                <div className="dash-list-main">
                  <div className="dash-list-title">
                    {item.title}{' '}
                    <span
                      className={`badge ${!item.read ? 'badge-blue' : 'badge-slate'}`}
                    >
                      {!item.read ? 'Unread' : 'Read'}
                    </span>
                  </div>
                  <div className="dash-list-meta" style={{ marginTop: '2px' }}>
                    To: <strong>{item.audience}</strong> &bull; {item.category}{' '}
                    &bull; {item.sentAt}
                  </div>
                  <div
                    style={{
                      fontSize: '13px',
                      color: 'var(--text-body)',
                      marginTop: '6px'
                    }}
                  >
                    {item.message}
                  </div>
                </div>
                <div className="dash-list-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      mutateBoth((erpDraft, admDraft) => {
                        if (item.source === 'announcement') {
                          const target = (admDraft.announcements || []).find(
                            (a) => a.id === item.id
                          );
                          if (target) target.read = !target.read;
                        } else {
                          const target = (
                            erpDraft.adminNotifications || []
                          ).find((n) => n.id === item.id);
                          if (target) {
                            target.unread = !target.unread;
                            target.read = !target.unread;
                          }
                        }
                      });
                    }}
                  >
                    {item.read ? 'Mark Unread' : 'Mark Read'}
                  </button>
                </div>
              </div>
            ))
          ) : (
            <p className="empty-note">
              No notifications or announcements found for this filter.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
