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
      'certificate generated',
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

export function openCertificatePdf(cert) {
  const win = window.open('', '_blank', 'width=1020,height=740');
  if (!win) {
    return false;
  }

  const studentName = escapeHtml(cert.studentName);
  const studentId = escapeHtml(cert.studentId);
  const courseName = escapeHtml(cert.courseName);
  const subjectName = escapeHtml(cert.subjectName);
  const certificateType = escapeHtml(cert.certificateType);
  const issueDate = escapeHtml(formatDate(cert.issueDate));
  const certificateId = escapeHtml(cert.certificateId);
  const session = escapeHtml(cert.academicSession || '2026–27');
  const signatory = escapeHtml(cert.authorizedSignatory || 'Dr. Arvind Kulkarni');
  const institutionName = escapeHtml(
    cert.institutionName || 'StreamLine Tech Institute of Technology'
  );
  const description = escapeHtml(
    cert.description ||
      `In recognition of commendable academic performance and successful completion of requirements in ${cert.subjectName || cert.courseName}.`
  );

  win.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${certificateType} - ${studentName}</title>
  <style>
    @page { size: A4 landscape; margin: 14mm; }
    body {
      margin: 0;
      padding: 24px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f3f6fb;
      color: #142b4a;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      box-sizing: border-box;
    }
    .cert-sheet {
      width: 100%;
      max-width: 920px;
      background: #ffffff;
      border: 8px solid #142b4a;
      box-shadow: inset 0 0 0 2px #8ec5f5;
      padding: 42px 48px;
      box-sizing: border-box;
      position: relative;
      text-align: center;
    }
    .brand { font-size: 16px; font-weight: 800; letter-spacing: 0.04em; color: #142b4a; }
    .brand span { color: #3478c8; }
    .institution { font-size: 14px; color: #475569; margin: 4px 0 22px; font-weight: 600; }
    .cert-kicker {
      display: inline-block;
      padding: 4px 14px;
      border-radius: 999px;
      background: #e9f3fd;
      color: #3478c8;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      margin-bottom: 12px;
    }
    .cert-title { font-size: 30px; font-weight: 800; color: #142b4a; margin: 0 0 18px; }
    .presented { font-size: 14px; color: #64748b; margin: 0 0 8px; }
    .student-name {
      font-size: 32px;
      font-weight: 800;
      color: #3478c8;
      margin: 0 0 6px;
      border-bottom: 2px solid #dce4f0;
      display: inline-block;
      padding: 0 24px 6px;
    }
    .student-id { font-size: 13px; color: #475569; font-weight: 600; margin: 4px 0 18px; }
    .desc { font-size: 15px; line-height: 1.6; max-width: 680px; margin: 0 auto 20px; color: #334155; }
    .course-box {
      display: inline-flex;
      gap: 24px;
      padding: 12px 22px;
      border-radius: 10px;
      background: #f7fafe;
      border: 1px solid #dce4f0;
      font-size: 13px;
      margin-bottom: 32px;
    }
    .cert-footer {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 20px;
      margin-top: 20px;
      padding-top: 20px;
      border-top: 1px solid #dce4f0;
      text-align: left;
      font-size: 12px;
      color: #475569;
    }
    .seal {
      width: 96px;
      height: 96px;
      border-radius: 50%;
      border: 3px double #3478c8;
      background: #e9f3fd;
      color: #142b4a;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      text-align: center;
    }
    .sig-block { text-align: right; min-width: 210px; }
    .sig-line { border-top: 1.5px solid #142b4a; padding-top: 6px; font-weight: 700; color: #142b4a; font-size: 13px; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .cert-sheet { box-shadow: none; max-width: none; }
    }
  </style>
</head>
<body>
  <div class="cert-sheet">
    <div class="brand">StreamLine <span>Tech</span></div>
    <div class="institution">${institutionName}</div>
    <div class="cert-kicker">Official Academic Certificate &bull; Session ${session}</div>
    <h1 class="cert-title">${certificateType}</h1>
    <p class="presented">This certificate is proudly presented to</p>
    <div class="student-name">${studentName}</div>
    <div class="student-id">Student ID: ${studentId}</div>
    <p class="desc">${description}</p>
    <div class="course-box">
      <div><strong>Course:</strong> ${courseName}</div>
      <div><strong>Subject:</strong> ${subjectName}</div>
    </div>
    <div class="cert-footer">
      <div>
        <div><strong>Certificate ID:</strong> ${certificateId}</div>
        <div><strong>Date of Issue:</strong> ${issueDate}</div>
      </div>
      <div class="seal">Official<br/>Exam Cell<br/>Seal</div>
      <div class="sig-block">
        <div class="sig-line">${signatory}</div>
        <div>Controller of Examinations &bull; Authorized Signatory</div>
      </div>
    </div>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`);
  win.document.close();
  return true;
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
