import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Award } from 'lucide-react';
import { formatDate } from '../../utils/formatters';

export default function CertificatePreview({ certificate }) {
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    if (!certificate) return;
    const payload = JSON.stringify({
      certificateId: certificate.certificateId,
      studentId: certificate.studentId,
      studentName: certificate.studentName,
      courseName: certificate.courseName,
      issueDate: certificate.issueDate,
    });
    QRCode.toDataURL(payload, {
      width: 120,
      margin: 1,
      color: { dark: '#142B4A', light: '#FFFFFF' },
    })
      .then(setQrUrl)
      .catch(() => setQrUrl(''));
  }, [certificate]);

  if (!certificate) return null;

  const institution =
    import.meta.env.VITE_INSTITUTION_NAME || 'Apex Institute of Technology & Management';

  return (
    <div className="rounded-2xl border-4 border-navy bg-[#F9FBFF] p-4 sm:p-6 shadow-inner">
      <div className="certificate-paper border-2 border-brand/50 rounded-xl bg-white overflow-hidden">
        {/* Top Ribbon */}
        <div className="bg-navy text-white px-6 py-5 text-center">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-brand/30 border border-ice mb-2">
            <Award className="w-5 h-5 text-ice" />
          </div>
          <h3 className="font-heading text-base sm:text-lg font-bold tracking-wide uppercase">
            {institution}
          </h3>
          <p className="text-[11px] text-ice tracking-widest uppercase mt-0.5">
            Official Academic Credential • Multi-Branch ERP
          </p>
        </div>

        {/* Body */}
        <div className="px-6 py-8 text-center space-y-4">
          <p className="text-xs font-bold tracking-[0.2em] uppercase text-brand">
            Certificate of Completion
          </p>
          <p className="text-sm text-slate-500">This is to proudly certify that</p>
          <p className="font-heading text-2xl sm:text-3xl font-extrabold text-navy border-b-2 border-ice inline-block pb-1 px-6">
            {certificate.studentName}
          </p>
          <p className="text-xs text-slate-500">
            Student ID: <strong className="text-navy">{certificate.studentId}</strong> •{' '}
            {certificate.branch} • {certificate.batch}
          </p>

          <p className="text-sm text-slate-600 max-w-xl mx-auto pt-1">
            has successfully completed all coursework, examinations, and practical evaluations for the program
          </p>

          <p className="font-heading text-lg sm:text-xl font-bold text-brand">
            {certificate.courseName}
          </p>

          <p className="text-xs text-slate-500">
            Grade Achieved: <strong className="text-navy">{certificate.grade}</strong> •
            Completion Date: <strong className="text-navy">{formatDate(certificate.completionDate)}</strong> •
            Issued: <strong className="text-navy">{formatDate(certificate.issueDate)}</strong>
          </p>

          {/* Footer with QR & Signature */}
          <div className="pt-6 mt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex flex-col items-center">
              {qrUrl && (
                <img
                  src={qrUrl}
                  alt={`QR Code for ${certificate.certificateId}`}
                  className="w-20 h-20 rounded-lg border border-slate-200 p-1 bg-white"
                />
              )}
              <span className="text-[10px] text-slate-400 mt-1">Scan to Verify</span>
            </div>

            <div className="text-center">
              <p className="text-xs font-bold text-navy font-mono">
                {certificate.certificateId}
              </p>
              <p className="text-[11px] text-slate-400">Verified ERP Credential ID</p>
            </div>

            <div className="text-center">
              <p className="font-serif italic text-lg text-navy border-b border-navy px-4 pb-0.5">
                {certificate.authorizedBy}
              </p>
              <p className="text-[11px] font-semibold text-slate-600 mt-1">
                {certificate.authorizedTitle}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
