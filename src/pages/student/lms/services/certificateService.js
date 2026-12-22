import { CERTIFICATES, CERTIFICATE_ELIGIBILITY, COURSES } from '../data/mockData';
import { STORAGE_KEYS, loadFromStorage, saveToStorage } from '../utils/storage';
import { IS_DEMO_MODE, apiGet, demoDelay } from './apiClient';

function getStoredCertificates() {
  const stored = loadFromStorage(STORAGE_KEYS.CERTIFICATES, null);
  if (!stored) {
    saveToStorage(STORAGE_KEYS.CERTIFICATES, CERTIFICATES);
    return CERTIFICATES;
  }
  return stored;
}

export const certificateService = {
  async getCertificates() {
    if (!IS_DEMO_MODE) {
      return apiGet('/certificates');
    }
    await demoDelay(240);
    return getStoredCertificates();
  },

  async getEligibilityOverview() {
    if (!IS_DEMO_MODE) {
      return apiGet('/certificates/eligibility');
    }
    await demoDelay(200);
    const certs = getStoredCertificates();
    return COURSES.map((course) => {
      const cert = certs.find((c) => c.courseId === course.id);
      const backendRule = CERTIFICATE_ELIGIBILITY[course.id] || {
        eligible: false,
        reason: 'Pending academic verification.',
      };
      return {
        courseId: course.id,
        courseCode: course.code,
        courseName: course.title,
        eligible: Boolean(backendRule.eligible),
        reason: backendRule.reason,
        certificate: cert || null,
      };
    });
  },

  async verifyCertificate(certificateId) {
    if (!IS_DEMO_MODE) {
      return apiGet(`/certificates/verify/${encodeURIComponent(certificateId)}`);
    }
    await demoDelay(260);
    const cleanId = certificateId.trim().toUpperCase();
    const certs = getStoredCertificates();
    const found = certs.find((c) => c.certificateId.toUpperCase() === cleanId);
    if (!found) {
      return { valid: false, certificate: null };
    }
    return { valid: true, certificate: found };
  },
};
