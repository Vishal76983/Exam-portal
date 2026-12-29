/**
 * Student Marksheet Module (Teacher Panel -> Results & Grades)
 *
 * Aggregates officially PUBLISHED online examination results for an individual
 * student across all subjects in the teacher's assigned courses & batches.
 * Pending, absent, draft, and unpublished results are strictly excluded from
 * both the marksheet table and overall performance calculations.
 */
import { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  Award,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Percent,
  Printer,
  RotateCcw,
  Search,
  User,
  XCircle
} from 'lucide-react';
import {
  calculateGrade,
  escapeHtml,
  formatDate,
  formatNowTimestamp,
  openPrintDocument
} from '../../utils/formatters.js';
import { isOnlineExaminationRecord } from '../../utils/examEvaluation.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';

export function buildStudentMarksheetData(state, student, subjectFilter = 'ALL', sessionFilter = 'ALL') {
  if (!student || !state) {
    return {
      rows: [],
      summary: {
        totalExams: 0,
        obtainedMarks: 0,
        totalMarks: 0,
        percentage: 0,
        averageGrade: '—',
        passed: 0,
        failed: 0
      }
    };
  }

  const assignmentIdSet = new Set(
    (state.assignments || []).map((a) => String(a.id || '').trim().toUpperCase())
  );
  const allCourses = state.erpCourses || state.courses || [];
  const allSubjects = state.subjects || [];
  const seenExamIds = new Set();

  const rows = [];
  (state.erpExaminations || state.examinations || []).forEach((ex) => {
    if (!ex || seenExamIds.has(ex.id)) return;
    if (!isOnlineExaminationRecord(ex, assignmentIdSet)) return;
    // STRICT: Only officially published results appear on Student Marksheet
    if (ex.resultStatus !== 'Published') return;
    if (sessionFilter !== 'ALL' && ex.academicSession !== sessionFilter) return;
    if (subjectFilter !== 'ALL' && ex.subjectId !== subjectFilter) return;

    const resultsList = state.examResults?.[ex.id] || [];
    const rec = resultsList.find((r) => r.studentId === student.id);
    if (!rec || rec.marks === null || rec.marks === undefined || rec.marks === '') return;

    const attStatus = state.examAttendance?.[ex.id]?.[student.id]?.status;
    if (attStatus === 'Absent' || attStatus === 'Not Started' || attStatus === 'In Progress') {
      return;
    }

    const numMarks = Number(rec.marks);
    const totalMarks = Number(ex.totalMarks) || 0;
    if (Number.isNaN(numMarks) || totalMarks <= 0) return;

    const calc = calculateGrade(numMarks, totalMarks, ex.passingMarks);
    const crs = allCourses.find((c) => c.courseId === ex.courseId);
    const subFromCrs = (crs?.subjects || []).find((s) => s.id === ex.subjectId);
    const sub = subFromCrs || allSubjects.find((s) => s.id === ex.subjectId);

    seenExamIds.add(ex.id);
    rows.push({
      examId: ex.id,
      examName: ex.name,
      subjectId: ex.subjectId,
      subjectName: sub?.name || ex.subjectCode || 'Subject',
      subjectCode: sub?.code || ex.subjectCode || '',
      courseName: crs?.name || ex.courseId,
      academicSession: ex.academicSession || state.teacher?.academicSession || '2026–27',
      date: ex.date,
      obtained: numMarks,
      total: totalMarks,
      passing: Number(ex.passingMarks) || Math.ceil(totalMarks * 0.4),
      percentage: calc.percent,
      grade: calc.grade,
      result: calc.result
    });
  });

  rows.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));

  const totalExams = rows.length;
  const obtainedMarks = rows.reduce((sum, r) => sum + r.obtained, 0);
  const totalMarks = rows.reduce((sum, r) => sum + r.total, 0);
  const totalPassing = rows.reduce((sum, r) => sum + r.passing, 0);
  const percentage = totalMarks > 0 ? Math.round((obtainedMarks / totalMarks) * 100) : 0;
  const averageGrade =
    totalMarks > 0
      ? calculateGrade(obtainedMarks, totalMarks, totalPassing).grade
      : '—';
  const passed = rows.filter((r) => r.result === 'Pass').length;
  const failed = rows.filter((r) => r.result === 'Fail').length;

  return {
    rows,
    summary: {
      totalExams,
      obtainedMarks,
      totalMarks,
      percentage,
      averageGrade,
      passed,
      failed
    }
  };
}

function downloadMarksheetPdf({ student, courseName, session, rows, summary }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;
  let y = 44;

  // Navy Brand Header
  doc.setFillColor(20, 43, 74); // #142B4A
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('StreamLine Tech', margin, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(142, 197, 245); // #8EC5F5
  doc.text('OFFICIAL STUDENT EXAMINATION MARKSHEET', margin, 56);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.text(`Session: ${session}`, pageWidth - margin, 38, { align: 'right' });
  doc.text(`Generated: ${formatNowTimestamp()}`, pageWidth - margin, 54, { align: 'right' });

  y = 112;

  // Student Details Box
  doc.setFillColor(243, 246, 251);
  doc.setDrawColor(209, 220, 232);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 68, 6, 6, 'FD');

  doc.setTextColor(20, 43, 74);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Student Name:', margin + 14, y + 22);
  doc.text('Student ID:', margin + 14, y + 40);
  doc.text('Course:', margin + 270, y + 22);
  doc.text('Batch / Session:', margin + 270, y + 40);

  doc.setFont('helvetica', 'normal');
  doc.text(String(student.name || ''), margin + 92, y + 22);
  doc.text(String(student.id || ''), margin + 92, y + 40);
  doc.text(String(courseName || ''), margin + 356, y + 22);
  doc.text(`${student.batch || ''}  •  ${session}`, margin + 356, y + 40);

  y += 90;

  // Summary Strip
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(20, 43, 74);
  doc.text(
    `Published Exams: ${summary.totalExams}   |   Marks: ${summary.obtainedMarks} / ${summary.totalMarks}   |   Overall: ${summary.percentage}%   |   Avg Grade: ${summary.averageGrade}   |   Passed: ${summary.passed}   |   Failed: ${summary.failed}`,
    margin,
    y
  );

  y += 20;

  // Table Header
  const cols = [
    { label: 'Examination', x: margin + 6, w: 155 },
    { label: 'Subject', x: margin + 165, w: 100 },
    { label: 'Date', x: margin + 268, w: 66 },
    { label: 'Obt.', x: margin + 336, w: 38 },
    { label: 'Total', x: margin + 376, w: 38 },
    { label: '%', x: margin + 416, w: 34 },
    { label: 'Grade', x: margin + 452, w: 36 },
    { label: 'Result', x: margin + 488, w: 36 }
  ];

  doc.setFillColor(234, 242, 250);
  doc.rect(margin, y, pageWidth - margin * 2, 24, 'F');
  doc.setFontSize(8.5);
  doc.setTextColor(20, 43, 74);
  cols.forEach((c) => doc.text(c.label, c.x, y + 15));
  y += 24;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  rows.forEach((r, idx) => {
    if (y > 760) {
      doc.addPage();
      y = 44;
    }
    if (idx % 2 === 1) {
      doc.setFillColor(243, 246, 251);
      doc.rect(margin, y, pageWidth - margin * 2, 24, 'F');
    }
    doc.setTextColor(20, 43, 74);
    doc.text(String(r.examName).slice(0, 32), cols[0].x, y + 15);
    doc.text(String(r.subjectName).slice(0, 20), cols[1].x, y + 15);
    doc.text(formatDate(r.date), cols[2].x, y + 15);
    doc.text(String(r.obtained), cols[3].x, y + 15);
    doc.text(String(r.total), cols[4].x, y + 15);
    doc.text(`${r.percentage}%`, cols[5].x, y + 15);
    doc.text(String(r.grade), cols[6].x, y + 15);
    doc.text(String(r.result), cols[7].x, y + 15);
    y += 24;
  });

  // Footer
  y += 26;
  doc.setDrawColor(209, 220, 232);
  doc.line(margin, y, pageWidth - margin, y);
  doc.setFontSize(8);
  doc.setTextColor(91, 107, 130);
  doc.text(
    'This marksheet includes officially published examination results only. Pending, absent, and unpublished evaluations are excluded.',
    margin,
    y + 16
  );

  doc.save(`${student.id}_Marksheet.pdf`);
}

function MarksheetDetailView({ student, courseName, session, rows, summary }) {
  return (
    <div className="sm-sheet">
      <div className="sm-sheet-header">
        <div>
          <span className="sm-sheet-eyebrow">StreamLine Tech Examination Cell</span>
          <h3 className="sm-sheet-title">Official Student Marksheet</h3>
        </div>
        <span className="sm-session-pill">Session {session}</span>
      </div>

      <div className="sm-info-grid">
        <div className="sm-info-item">
          <span className="sm-info-label">Student Name</span>
          <strong className="sm-info-val">{student.name}</strong>
        </div>
        <div className="sm-info-item">
          <span className="sm-info-label">Student ID</span>
          <strong className="sm-info-val">{student.id}</strong>
        </div>
        <div className="sm-info-item">
          <span className="sm-info-label">Course</span>
          <strong className="sm-info-val">{courseName}</strong>
        </div>
        <div className="sm-info-item">
          <span className="sm-info-label">Batch</span>
          <strong className="sm-info-val">{student.batch}</strong>
        </div>
        <div className="sm-info-item">
          <span className="sm-info-label">Academic Session</span>
          <strong className="sm-info-val">{session}</strong>
        </div>
      </div>

      {rows.length > 0 ? (
        <div className="sm-table-wrap">
          <table className="sm-table">
            <thead>
              <tr>
                <th>Examination</th>
                <th>Subject</th>
                <th>Exam Date</th>
                <th className="is-num">Obtained Marks</th>
                <th className="is-num">Total Marks</th>
                <th className="is-num">Percentage</th>
                <th>Grade</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.examId}>
                  <td>
                    <strong>{r.examName}</strong>
                  </td>
                  <td>{r.subjectName}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{formatDate(r.date)}</td>
                  <td className="is-num">
                    <strong>{r.obtained}</strong>
                  </td>
                  <td className="is-num">{r.total}</td>
                  <td className="is-num">{r.percentage}%</td>
                  <td>
                    <span className="sm-grade-pill">{r.grade}</span>
                  </td>
                  <td>
                    <StatusBadge status={r.result} />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3}>
                  <strong>Overall Total ({summary.totalExams} Published Exams)</strong>
                </td>
                <td className="is-num">
                  <strong>{summary.obtainedMarks}</strong>
                </td>
                <td className="is-num">
                  <strong>{summary.totalMarks}</strong>
                </td>
                <td className="is-num">
                  <strong>{summary.percentage}%</strong>
                </td>
                <td>
                  <span className="sm-grade-pill">{summary.averageGrade}</span>
                </td>
                <td>
                  <StatusBadge status={summary.failed > 0 ? 'Fail' : 'Pass'} />
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      ) : (
        <div className="sm-empty">
          <FileText size={32} />
          <h4>No Published Results Available</h4>
          <p>
            {student.name} ({student.id}) does not have any officially published
            examination results matching the active filters yet.
          </p>
        </div>
      )}
    </div>
  );
}

export default function StudentMarksheet({ state, openModal, showToast }) {
  const courses = state.courses || [];
  const subjects = state.subjects || [];
  const assignedCourseIds = useMemo(
    () => new Set(courses.map((c) => c.courseId)),
    [courses]
  );

  // Scope strictly to students in this teacher's assigned courses
  const teacherStudents = useMemo(
    () => (state.students || []).filter((s) => assignedCourseIds.has(s.courseId)),
    [state.students, assignedCourseIds]
  );

  const batches = useMemo(
    () => [...new Set(teacherStudents.map((s) => s.batch).filter(Boolean))],
    [teacherStudents]
  );

  const sessions = useMemo(() => {
    const set = new Set();
    if (state.teacher?.academicSession) set.add(state.teacher.academicSession);
    (state.erpExaminations || []).forEach((e) => {
      if (e.academicSession) set.add(e.academicSession);
    });
    return [...set];
  }, [state.teacher?.academicSession, state.erpExaminations]);

  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [batchFilter, setBatchFilter] = useState('ALL');
  const [sessionFilter, setSessionFilter] = useState('ALL');

  // Default to the first student who has published results so the marksheet looks rich immediately
  const defaultStudentId = useMemo(() => {
    const withPub = teacherStudents.find(
      (stu) => buildStudentMarksheetData(state, stu).rows.length > 0
    );
    return withPub?.id || teacherStudents[0]?.id || '';
  }, [teacherStudents, state]);

  const [selectedStudentId, setSelectedStudentId] = useState(defaultStudentId);

  const availableSubjects = useMemo(
    () =>
      courseFilter === 'ALL'
        ? subjects
        : subjects.filter((s) => s.courseId === courseFilter),
    [subjects, courseFilter]
  );

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teacherStudents.filter((stu) => {
      if (courseFilter !== 'ALL' && stu.courseId !== courseFilter) return false;
      if (batchFilter !== 'ALL' && stu.batch !== batchFilter) return false;
      if (
        subjectFilter !== 'ALL' &&
        !(stu.subjects || []).includes(subjectFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        stu.id.toLowerCase().includes(q) || stu.name.toLowerCase().includes(q)
      );
    });
  }, [teacherStudents, search, courseFilter, batchFilter, subjectFilter]);

  const activeStudent =
    filteredStudents.find((s) => s.id === selectedStudentId) ||
    filteredStudents[0] ||
    null;

  const activeCourse = activeStudent
    ? courses.find((c) => c.courseId === activeStudent.courseId)
    : null;
  const activeSession =
    sessionFilter !== 'ALL'
      ? sessionFilter
      : activeCourse?.academicSession ||
        state.teacher?.academicSession ||
        '2026–27';

  const { rows, summary } = useMemo(
    () =>
      buildStudentMarksheetData(
        state,
        activeStudent,
        subjectFilter,
        sessionFilter
      ),
    [state, activeStudent, subjectFilter, sessionFilter]
  );

  const hasFilters =
    Boolean(search.trim()) ||
    courseFilter !== 'ALL' ||
    subjectFilter !== 'ALL' ||
    batchFilter !== 'ALL' ||
    sessionFilter !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setCourseFilter('ALL');
    setSubjectFilter('ALL');
    setBatchFilter('ALL');
    setSessionFilter('ALL');
  };

  const handlePrint = () => {
    if (!activeStudent) return;
    const html = `
      <div style="margin-bottom:14px;">
        <p><strong>Student Name:</strong> ${escapeHtml(activeStudent.name)} &nbsp;|&nbsp; <strong>Student ID:</strong> ${escapeHtml(activeStudent.id)}</p>
        <p><strong>Course:</strong> ${escapeHtml(activeCourse?.name || activeStudent.courseId)} &nbsp;|&nbsp; <strong>Batch:</strong> ${escapeHtml(activeStudent.batch)} &nbsp;|&nbsp; <strong>Session:</strong> ${escapeHtml(activeSession)}</p>
        <p><strong>Total Exams:</strong> ${summary.totalExams} &nbsp;|&nbsp; <strong>Total Marks:</strong> ${summary.obtainedMarks} / ${summary.totalMarks} &nbsp;|&nbsp; <strong>Overall:</strong> ${summary.percentage}% &nbsp;|&nbsp; <strong>Grade:</strong> ${escapeHtml(summary.averageGrade)} &nbsp;|&nbsp; <strong>Passed:</strong> ${summary.passed} &nbsp;|&nbsp; <strong>Failed:</strong> ${summary.failed}</p>
      </div>
      <table>
        <thead>
          <tr>
            <th>Examination</th><th>Subject</th><th>Exam Date</th>
            <th>Obtained Marks</th><th>Total Marks</th><th>Percentage</th>
            <th>Grade</th><th>Result</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (r) => `<tr>
                <td>${escapeHtml(r.examName)}</td>
                <td>${escapeHtml(r.subjectName)}</td>
                <td>${escapeHtml(formatDate(r.date))}</td>
                <td>${r.obtained}</td>
                <td>${r.total}</td>
                <td>${r.percentage}%</td>
                <td>${escapeHtml(r.grade)}</td>
                <td>${escapeHtml(r.result)}</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
      <p style="margin-top:12px;font-size:11px;color:#5b6b82;">Calculated strictly from officially published examination results.</p>
    `;
    openPrintDocument(`Student Marksheet — ${activeStudent.name} (${activeStudent.id})`, html);
  };

  const handleDownloadPdf = () => {
    if (!activeStudent || rows.length === 0) {
      showToast('error', 'No published results available to export as PDF.');
      return;
    }
    downloadMarksheetPdf({
      student: activeStudent,
      courseName: activeCourse?.name || activeStudent.courseId,
      session: activeSession,
      rows,
      summary
    });
    showToast('success', `Downloaded ${activeStudent.id}_Marksheet.pdf`);
  };

  const handleViewModal = () => {
    if (!activeStudent) return;
    openModal({
      title: `Marksheet — ${activeStudent.name} (${activeStudent.id})`,
      wide: true,
      render: (close) => (
        <div className="sm-modal-wrap">
          <MarksheetDetailView
            student={activeStudent}
            courseName={activeCourse?.name || activeStudent.courseId}
            session={activeSession}
            rows={rows}
            summary={summary}
          />
          <div className="modal-footer">
            <button type="button" className="btn btn-cancel" onClick={close}>
              Close
            </button>
            <button
              type="button"
              className="btn btn-view"
              onClick={handlePrint}
              disabled={rows.length === 0}
            >
              <Printer size={14} /> Print
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleDownloadPdf}
              disabled={rows.length === 0}
            >
              <Download size={14} /> Download PDF
            </button>
          </div>
        </div>
      )
    });
  };

  return (
    <div className="sm-page">
      {/* Selection & Filter Card */}
      <article className="panel-card sm-filter-card">
        <div className="sm-filter-head">
          <div>
            <h2 className="panel-title">Student Marksheet</h2>
            <p className="sm-subtitle">
              Select a student to view their complete academic performance across all officially published examinations.
            </p>
          </div>
          {activeStudent && (
            <div className="sm-actions">
              <button
                type="button"
                className="btn btn-view btn-sm"
                onClick={handleViewModal}
              >
                <Eye size={14} /> View Marksheet
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={rows.length === 0}
                onClick={handleDownloadPdf}
              >
                <Download size={14} /> Download PDF
              </button>
              <button
                type="button"
                className="btn btn-view btn-sm"
                disabled={rows.length === 0}
                onClick={handlePrint}
              >
                <Printer size={14} /> Print
              </button>
            </div>
          )}
        </div>

        <div className="sm-filter-grid">
          <div className="sm-search-box">
            <Search size={15} className="sm-search-icon" />
            <input
              type="search"
              className="form-input sm-search-input"
              placeholder="Search Student ID or Name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="form-select"
            aria-label="Filter by course"
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setSubjectFilter('ALL');
            }}
          >
            <option value="ALL">All Courses</option>
            {courses.map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            className="form-select"
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
          >
            <option value="ALL">All Subjects</option>
            {availableSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} – {s.name}
              </option>
            ))}
          </select>

          <select
            className="form-select"
            aria-label="Filter by batch"
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
          >
            <option value="ALL">All Batches</option>
            {batches.map((b) => (
              <option key={b} value={b}>
                Batch {b}
              </option>
            ))}
          </select>

          <select
            className="form-select"
            aria-label="Filter by academic session"
            value={sessionFilter}
            onChange={(e) => setSessionFilter(e.target.value)}
          >
            <option value="ALL">All Sessions</option>
            {sessions.map((ses) => (
              <option key={ses} value={ses}>
                {ses}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              className="btn btn-view btn-sm"
              onClick={resetFilters}
            >
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>

        <div className="sm-student-picker">
          <label className="sm-picker-label" htmlFor="sm-student-select">
            <User size={14} /> Select Student ({filteredStudents.length})
          </label>
          <select
            id="sm-student-select"
            className="form-select"
            value={activeStudent?.id || ''}
            onChange={(e) => setSelectedStudentId(e.target.value)}
          >
            {filteredStudents.length ? (
              filteredStudents.map((stu) => (
                <option key={stu.id} value={stu.id}>
                  {stu.id} — {stu.name}
                </option>
              ))
            ) : (
              <option value="">No students match current filters</option>
            )}
          </select>
        </div>
      </article>

      {activeStudent ? (
        <>
          {/* 6 Overall Performance Summary Cards (Published Results Only) */}
          <section className="sm-kpi-grid" aria-label="Overall performance summary">
            <div className="sm-kpi-card">
              <div>
                <p className="sm-kpi-label">Total Examinations</p>
                <p className="sm-kpi-val">{summary.totalExams}</p>
              </div>
              <span className="sm-kpi-icon">
                <FileText size={17} />
              </span>
            </div>

            <div className="sm-kpi-card">
              <div>
                <p className="sm-kpi-label">Total Marks Obtained</p>
                <p className="sm-kpi-val">
                  {summary.totalExams > 0
                    ? `${summary.obtainedMarks} / ${summary.totalMarks}`
                    : '—'}
                </p>
              </div>
              <span className="sm-kpi-icon">
                <Award size={17} />
              </span>
            </div>

            <div className="sm-kpi-card">
              <div>
                <p className="sm-kpi-label">Overall Percentage</p>
                <p className="sm-kpi-val">
                  {summary.totalExams > 0 ? `${summary.percentage}%` : '—'}
                </p>
              </div>
              <span className="sm-kpi-icon">
                <Percent size={17} />
              </span>
            </div>

            <div className="sm-kpi-card">
              <div>
                <p className="sm-kpi-label">Average Grade</p>
                <p className="sm-kpi-val">{summary.averageGrade}</p>
              </div>
              <span className="sm-kpi-icon">
                <Award size={17} />
              </span>
            </div>

            <div className="sm-kpi-card">
              <div>
                <p className="sm-kpi-label">Examinations Passed</p>
                <p className="sm-kpi-val">{summary.passed}</p>
              </div>
              <span className="sm-kpi-icon is-green">
                <CheckCircle2 size={17} />
              </span>
            </div>

            <div className="sm-kpi-card">
              <div>
                <p className="sm-kpi-label">Examinations Failed</p>
                <p className="sm-kpi-val">{summary.failed}</p>
              </div>
              <span className="sm-kpi-icon is-red">
                <XCircle size={17} />
              </span>
            </div>
          </section>

          <article className="panel-card sm-sheet-card">
            <MarksheetDetailView
              student={activeStudent}
              courseName={activeCourse?.name || activeStudent.courseId}
              session={activeSession}
              rows={rows}
              summary={summary}
            />
            <p className="sm-footnote">
              Summary figures and grades are calculated automatically from officially published examination results only. Pending evaluations, absent examinations, and unpublished results are excluded.
            </p>
          </article>
        </>
      ) : (
        <div className="panel-card sm-empty">
          <User size={32} />
          <h4>No Matching Students</h4>
          <p>Adjust your search or filters to select a student from your assigned batches.</p>
        </div>
      )}
    </div>
  );
}
