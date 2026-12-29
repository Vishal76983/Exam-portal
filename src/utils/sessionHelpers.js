/**
 * Shared Live Session, Recorded Lecture & Viva Helpers
 *
 * Provides deterministic Jitsi Meet room generation, duration formatting,
 * meeting URL validation, and consistent enrollment matching across Teacher,
 * Student, and Admin panels.
 */

export const MEETING_PLATFORMS = [
  'Jitsi Meet',
  'Google Meet',
  'Microsoft Teams',
  'Zoom',
  'Custom Link'
];

export const SAMPLE_DEMO_VIDEO_URL = '/samples/videos/streamline_demo_lecture.mp4';

/**
 * Generates a unique, clean Jitsi Meet room URL for a live session or viva.
 * Uses only URL-safe alphanumeric/hyphen characters.
 */
export function buildJitsiRoomUrl(kind = 'Live', code = 'SLT', uniqueId = '') {
  const cleanKind = String(kind || 'Live').replace(/[^a-zA-Z0-9]/g, '');
  const cleanCode = String(code || 'SLT').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const suffix = String(uniqueId || Date.now().toString(36))
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  return `https://meet.jit.si/StreamLineTech-${cleanKind}-${cleanCode}-${suffix}`;
}

export function isJitsiMeetingUrl(url) {
  try {
    const parsed = new URL(String(url || '').trim());
    return parsed.hostname === 'meet.jit.si' || parsed.hostname.endsWith('.jit.si');
  } catch {
    return false;
  }
}

export function validateMeetingUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return 'Please provide a valid meeting link or generate a Jitsi room.';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return 'Meeting link must start with https:// or http://';
    }
    return '';
  } catch {
    return 'Please enter a valid meeting URL starting with https://';
  }
}

export function computeSessionDurationMinutes(startTime, endTime) {
  if (!startTime || !endTime) return 60;
  const [sh, sm] = String(startTime).split(':').map(Number);
  const [eh, em] = String(endTime).split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 60;
  const diff = eh * 60 + em - (sh * 60 + sm);
  return diff > 0 ? diff : 60;
}

export function formatSecondsToDurationLabel(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function parseDurationToSeconds(labelOrMinutes) {
  if (typeof labelOrMinutes === 'number' && Number.isFinite(labelOrMinutes)) {
    return Math.max(0, Math.round(labelOrMinutes));
  }
  const str = String(labelOrMinutes || '').trim();
  if (!str) return 60;
  if (/^\d+:\d{2}(:\d{2})?$/.test(str)) {
    const parts = str.split(':').map(Number);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return parts[0] * 60 + parts[1];
  }
  const num = Number(str);
  return Number.isFinite(num) && num > 0 ? Math.round(num * 60) : 60;
}

export function extractJitsiRoomName(url) {
  try {
    const parsed = new URL(String(url || '').trim());
    return parsed.pathname.replace(/^\/+/, '') || 'StreamLineTech-Room';
  } catch {
    return 'StreamLineTech-Room';
  }
}

export function isStudentMatchedToSession(session, erpStudent) {
  if (!session || !erpStudent) return true;
  if (
    session.mode === 'individual' &&
    Array.isArray(session.studentSlots) &&
    session.studentSlots.length > 0
  ) {
    return session.studentSlots.some(
      (slot) => String(slot.studentId || '').toUpperCase() === erpStudent.id.toUpperCase()
    );
  }
  const sameCourse = !session.courseId || session.courseId === erpStudent.courseId;
  const sameBatch =
    !session.batch ||
    String(session.batch).toUpperCase() === String(erpStudent.batch || '').toUpperCase();
  return sameCourse && sameBatch;
}

export function normalizeInstructionsList(instructions) {
  if (Array.isArray(instructions)) {
    return instructions.map((s) => String(s || '').trim()).filter(Boolean);
  }
  return String(instructions || '')
    .split('\n')
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
}
