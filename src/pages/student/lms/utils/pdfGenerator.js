import { jsPDF } from 'jspdf';
import { formatDate } from './formatters';

const INSTITUTION_NAME =
  import.meta.env.VITE_INSTITUTION_NAME || 'StreamLine Tech';

export function generateResultReportPdf(result, student) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const width = doc.internal.pageSize.getWidth();
  let y = 48;

  // Header Banner
  doc.setFillColor(20, 43, 74);
  doc.rect(0, 0, width, 94, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(INSTITUTION_NAME, 40, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(142, 197, 245);
  doc.text('OFFICIAL EXAMINATION RESULT STATEMENT', 40, 62);

  y = 124;

  // Student & Exam Meta Box
  doc.setFillColor(243, 246, 251);
  doc.roundedRect(40, y, width - 80, 96, 8, 8, 'F');
  doc.setTextColor(20, 43, 74);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Student: ${student?.name || 'Student'} (${student?.studentId || '—'})`, 56, y + 24);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Branch: ${student?.branch || '—'}   |   Batch: ${student?.batch || '—'}`, 56, y + 44);
  doc.text(`Examination: ${result.examName}`, 56, y + 64);
  doc.text(
    `Course: ${result.courseName}   |   Exam Date: ${formatDate(result.examDate)}`,
    56,
    y + 82
  );

  y += 120;

  // Summary Metrics
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(40, y, width - 80, 62, 8, 8, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Marks: ${result.marksObtained} / ${result.maximumMarks}`, 56, y + 26);
  doc.text(`Percentage: ${result.percentage}%`, 220, y + 26);
  doc.text(`Grade: ${result.grade}`, 360, y + 26);
  doc.setTextColor(result.status === 'Pass' ? 22 : 220, result.status === 'Pass' ? 163 : 38, result.status === 'Pass' ? 74 : 38);
  doc.text(`Status: ${result.status.toUpperCase()}`, 455, y + 26);
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Published On: ${formatDate(result.publishedDate)}`, 56, y + 48);

  y += 88;

  // Section-wise Marks
  if (result.sections?.length) {
    doc.setTextColor(20, 43, 74);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Section-wise Performance', 40, y);
    y += 14;

    doc.setFillColor(20, 43, 74);
    doc.rect(40, y, width - 80, 24, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9.5);
    doc.text('Section / Subject Area', 52, y + 16);
    doc.text('Marks Obtained', 350, y + 16);
    doc.text('Maximum Marks', 460, y + 16);
    y += 24;

    result.sections.forEach((sec, idx) => {
      doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
      doc.rect(40, y, width - 80, 24, 'F');
      doc.setTextColor(20, 43, 74);
      doc.setFont('helvetica', 'normal');
      doc.text(sec.name, 52, y + 16);
      doc.text(String(sec.obtained), 370, y + 16);
      doc.text(String(sec.max), 480, y + 16);
      y += 24;
    });

    y += 24;
  }

  // Teacher Feedback
  if (result.feedback) {
    doc.setTextColor(20, 43, 74);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Examiner / Instructor Feedback', 40, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    const wrapped = doc.splitTextToSize(result.feedback, width - 80);
    doc.text(wrapped, 40, y);
    y += wrapped.length * 14 + 20;
  }

  // Footer
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'Generated via Streamline Tech Student LMS Portal  •  This is a system-generated academic statement.',
    width / 2,
    doc.internal.pageSize.getHeight() - 32,
    { align: 'center' }
  );

  doc.save(`Result_${result.examName.replace(/\s+/g, '_')}.pdf`);
}
