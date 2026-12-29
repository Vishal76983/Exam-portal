/**
 * StreamLine Tech Examination Portal - Shared Formatting, Grading & Export Utilities
 */

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + (dateStr.length === 10 ? 'T00:00:00' : ''));
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function formatTime12h(hhmm) {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return hhmm || '—';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${String(h12).padStart(2, '0')}:${mStr} ${suffix}`;
}

export function formatTimeRange(startTime, endTime, fallback) {
  if (startTime && endTime) {
    return `${formatTime12h(startTime)} – ${formatTime12h(endTime)}`;
  }
  return fallback || '—';
}

export function formatNowTimestamp() {
  return new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

export function formatCurrentTime12h() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

export function getInitials(name) {
  return (
    String(name || 'T')
      .replace(/^(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)\s+/i, '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => (part[0] ? part[0].toUpperCase() : ''))
      .join('') || 'T'
  );
}

export function calculateGrade(marks, totalMarks, passingMarks) {
  const score = Number(marks);
  const total = Number(totalMarks) || 100;
  const pass = Number(passingMarks) || Math.ceil(total * 0.4);
  if (marks === '' || marks === null || marks === undefined || Number.isNaN(score)) {
    return { percent: 0, grade: '—', result: 'Pending', passed: false };
  }
  const percent = Math.round((score / total) * 100);
  if (score < pass || percent < 40) {
    const passed = score >= pass && percent >= 40;
    return { percent, grade: 'F', result: passed ? 'Pass' : 'Fail', passed };
  }
  let grade = 'D';
  if (percent >= 90) grade = 'A+';
  else if (percent >= 80) grade = 'A';
  else if (percent >= 70) grade = 'B+';
  else if (percent >= 60) grade = 'B';
  else if (percent >= 50) grade = 'C';
  return { percent, grade, result: 'Pass', passed: true };
}

export function getBadgeVariant(status) {
  const normalized = String(status || '').toLowerCase();
  if (
    [
      'completed',
      'evaluated',
      'approved',
      'approved & issued',
      'issued',
      'published',
      'published by admin',
      'pass',
      'eligible',
      'active',
      'submitted',
      'present'
    ].includes(normalized)
  ) {
    return 'badge-green';
  }
  if (
    [
      'scheduled',
      'ongoing',
      'upcoming',
      'approved by admin',
      'recommended',
      'submitted for approval',
      'in progress',
      'live',
      'retest authorized',
      'uploaded'
    ].includes(normalized)
  ) {
    return 'badge-blue';
  }
  if (
    [
      'pending',
      'pending evaluation',
      'pending admin approval',
      'pending admin verification',
      'submitted for admin approval',
      'more info requested',
      'draft',
      'awaiting',
      'processing',
      'late'
    ].includes(normalized)
  ) {
    return 'badge-amber';
  }
  if (
    [
      'cancelled',
      'fail',
      'returned',
      'returned for correction',
      'rejected',
      'absent',
      'not eligible',
      'overdue'
    ].includes(normalized)
  ) {
    return 'badge-red';
  }
  return 'badge-slate';
}

export function downloadTextFile(filename, content, mimeType = 'text/plain;charset=utf-8;') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadCsvFile(filename, headers, rows) {
  const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    headers.map(csvEscape).join(','),
    ...rows.map((r) => r.map(csvEscape).join(','))
  ];
  downloadTextFile(filename, lines.join('\r\n'), 'text/csv;charset=utf-8;');
}

export function openPrintDocument(title, bodyHtml) {
  const win = window.open('', '_blank', 'width=920,height=720');
  if (!win) {
    return false;
  }
  win.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #142b4a; margin: 28px; }
    h1 { font-size: 20px; margin: 0 0 6px 0; }
    p.meta { font-size: 13px; color: #64748b; margin: 0 0 18px 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th, td { border: 1px solid #dce4f0; padding: 8px 10px; text-align: left; }
    th { background: #ebf4fd; color: #142b4a; }
    tr:nth-child(even) { background: #f8fafd; }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p class="meta">StreamLine Tech Examination Portal &bull; Academic Session 2026–27 &bull; Printed ${escapeHtml(formatNowTimestamp())}</p>
  ${bodyHtml}
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`);
  win.document.close();
  return true;
}
