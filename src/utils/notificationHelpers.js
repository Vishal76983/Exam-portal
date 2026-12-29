/**
 * Pure notification classification & normalization helpers (kept separate from UI).
 */

function classifyNotification(item, role = 'teacher') {
  const titleCat = `${item?.category || ''} ${item?.title || ''}`.toLowerCase();
  const fullText = `${titleCat} ${item?.message || ''}`.toLowerCase();

  if (role === 'teacher' && fullText.includes('doubt')) {
    return {
      type: 'announcement',
      targetSection: 'doubts'
    };
  }
  if (role === 'admin' && fullText.includes('assignment') || (role === 'admin' && fullText.includes('submission'))) {
    return {
      type: 'assignment',
      targetSection: 'notifications'
    };
  }
  if (role === 'admin' && fullText.includes('certificate')) {
    return {
      type: 'certificate',
      targetSection: 'certificates'
    };
  }
  if (fullText.includes('result') || fullText.includes('grade')) {
    return {
      type: 'result',
      targetSection: 'results'
    };
  }
  if (titleCat.includes('batch')) {
    return {
      type: 'batch',
      targetSection: role === 'teacher' ? 'courses' : 'batches'
    };
  }
  if (
    fullText.includes('exam') ||
    fullText.includes('schedule') ||
    fullText.includes('approval')
  ) {
    return {
      type: 'schedule',
      targetSection: 'examinations'
    };
  }
  if (fullText.includes('batch')) {
    return {
      type: 'batch',
      targetSection: role === 'teacher' ? 'courses' : 'batches'
    };
  }

  return {
    type: 'announcement',
    targetSection: role === 'admin' ? 'notifications' : null
  };
}

export function normalizeTeacherNotifications(list = []) {
  return list.map((n) => {
    const meta = classifyNotification(n, 'teacher');
    const isUnread = n.unread !== undefined ? Boolean(n.unread) : !n.read;
    return {
      id: n.id,
      rawId: n.id,
      source: 'teacher',
      title: n.title || n.category || 'Notification',
      message: n.message || '',
      time: n.time || '',
      unread: isUnread,
      type: meta.type,
      targetSection: n.targetSection || meta.targetSection,
      doubtId: n.doubtId || null
    };
  });
}

export function normalizeAdminNotifications(adminNotifs = [], announcements = []) {
  const sys = adminNotifs.map((n) => {
    const meta = classifyNotification(n, 'admin');
    const isUnread = n.unread !== undefined ? Boolean(n.unread) : !n.read;
    return {
      id: `sys-${n.id}`,
      rawId: n.id,
      source: 'system',
      title: n.title || n.category || 'Examination Alert',
      message: n.message || '',
      time: n.time || '',
      unread: isUnread,
      type: meta.type,
      targetSection: n.targetSection || meta.targetSection,
      doubtId: n.doubtId || null
    };
  });

  const ann = announcements.map((a) => {
    const meta = classifyNotification(a, 'admin');
    return {
      id: `ann-${a.id}`,
      rawId: a.id,
      source: 'announcement',
      title: a.title || a.category || 'Announcement',
      message: `${a.audience ? `${a.audience}: ` : ''}${a.message || ''}`,
      time: a.sentAt || '',
      unread: !a.read,
      type: meta.type,
      targetSection: a.targetSection || 'notifications'
    };
  });

  return [...sys, ...ann];
}
