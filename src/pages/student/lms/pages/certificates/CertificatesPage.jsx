import { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  Eye,
  Lock,
  SearchCheck,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { certificateService } from '../../services/certificateService';
import { generateCertificatePdf } from '../../utils/pdfGenerator';
import CertificatePreview from '../../components/certificates/CertificatePreview';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { CardGridSkeleton } from '../../components/common/SkeletonLoader';
import { formatDate } from '../../utils/formatters';

export default function CertificatesPage() {
  const [certificates, setCertificates] = useState([]);
  const [eligibility, setEligibility] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [previewCert, setPreviewCert] = useState(null);

  const [verifyInput, setVerifyInput] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [certs, elig] = await Promise.all([
        certificateService.getCertificates(),
        certificateService.getEligibilityOverview(),
      ]);
      setCertificates(certs);
      setEligibility(elig);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDownload = async (cert) => {
    try {
      await generateCertificatePdf(cert);
      toast.success(`Certificate ${cert.certificateId} downloaded!`);
    } catch {
      toast.error('Failed to generate certificate PDF.');
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!verifyInput.trim()) return;
    setVerifyLoading(true);
    try {
      const res = await certificateService.verifyCertificate(verifyInput);
      setVerifyResult(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setVerifyLoading(false);
    }
  };

  if (loading) return <CardGridSkeleton count={4} />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      <Breadcrumbs />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">My Certificates</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Official completion credentials issued upon verified academic eligibility
          </p>
        </div>
      </div>

      {/* Earned Certificates */}
      {certificates.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No certificates issued yet"
          description="Complete all course lectures, assignments, and final examinations to unlock verified certificates."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {certificates.map((cert) => (
            <div key={cert.id} className="lms-card-hover p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-ice-soft text-brand flex items-center justify-center shrink-0">
                      <Award className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="font-bold text-base text-navy">{cert.courseName}</h2>
                      <p className="text-xs font-mono text-slate-500">
                        ID: {cert.certificateId}
                      </p>
                    </div>
                  </div>
                  <Badge variant="green">{cert.status}</Badge>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-surface-bg text-xs">
                  <div>
                    <span className="text-slate-400 block">Student</span>
                    <span className="font-semibold text-navy">{cert.studentName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Completed On</span>
                    <span className="font-semibold text-navy">
                      {formatDate(cert.completionDate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Issued On</span>
                    <span className="font-semibold text-navy">
                      {formatDate(cert.issueDate)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPreviewCert(cert)}
                  className="btn-secondary py-2 text-xs"
                >
                  <Eye className="w-4 h-4" />
                  Preview Certificate
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload(cert)}
                  className="btn-primary py-2 text-xs"
                >
                  <Download className="w-4 h-4" />
                  Download PDF
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Backend-Controlled Eligibility & Verification Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Course Certificate Eligibility Status */}
        <section className="lms-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-brand" />
            <div>
              <h2 className="text-base font-bold text-navy">
                Course Certificate Eligibility
              </h2>
              <p className="text-xs text-slate-500">
                Certificates are issued automatically by the Examination Cell upon verification
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {eligibility.map((item) => (
              <div
                key={item.courseId}
                className="p-3.5 rounded-xl bg-surface-bg border border-slate-200/70 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-navy truncate">
                    {item.courseCode} — {item.courseName}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{item.reason}</p>
                </div>
                {item.eligible ? (
                  <Badge variant="green">
                    <CheckCircle2 className="w-3 h-3" />
                    Eligible
                  </Badge>
                ) : (
                  <Badge variant="slate">
                    <Lock className="w-3 h-3" />
                    Locked
                  </Badge>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Certificate Verification Tool */}
        <section className="lms-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <SearchCheck className="w-5 h-5 text-brand" />
            <div>
              <h2 className="text-base font-bold text-navy">Verify Certificate</h2>
              <p className="text-xs text-slate-500">
                Enter a Certificate ID (e.g., CERT-AITM-2026-8841) to validate authenticity
              </p>
            </div>
          </div>

          <form onSubmit={handleVerify} className="flex gap-2">
            <input
              type="text"
              value={verifyInput}
              onChange={(e) => setVerifyInput(e.target.value)}
              placeholder="CERT-AITM-2026-8841"
              className="input-field font-mono flex-1"
            />
            <button
              type="submit"
              disabled={verifyLoading || !verifyInput.trim()}
              className="btn-primary shrink-0"
            >
              {verifyLoading ? 'Verifying...' : 'Verify'}
            </button>
          </form>

          {verifyResult && (
            <div
              className={`p-4 rounded-xl border text-xs ${
                verifyResult.valid
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {verifyResult.valid ? (
                <div className="space-y-1">
                  <p className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Valid ERP Credential Verified
                  </p>
                  <p>
                    Recipient: <strong>{verifyResult.certificate.studentName}</strong> (
                    {verifyResult.certificate.studentId})
                  </p>
                  <p>
                    Course: <strong>{verifyResult.certificate.courseName}</strong>
                  </p>
                  <p>
                    Issued On: {formatDate(verifyResult.certificate.issueDate)} • Grade:{' '}
                    {verifyResult.certificate.grade}
                  </p>
                </div>
              ) : (
                <p className="font-semibold flex items-center gap-1.5">
                  <XCircle className="w-4 h-4" />
                  No matching issued certificate found for that ID.
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Certificate Preview Modal */}
      <Modal
        isOpen={Boolean(previewCert)}
        onClose={() => setPreviewCert(null)}
        title="Official Certificate Preview"
        subtitle={previewCert?.certificateId}
        size="xl"
        footer={
          previewCert && (
            <>
              <button
                type="button"
                onClick={() => setPreviewCert(null)}
                className="btn-secondary"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleDownload(previewCert)}
                className="btn-primary"
              >
                <Download className="w-4 h-4" />
                Download PDF
              </button>
            </>
          )
        }
      >
        <CertificatePreview certificate={previewCert} />
      </Modal>
    </div>
  );
}
