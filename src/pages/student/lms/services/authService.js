import { DEMO_STUDENTS } from '../data/mockData';
import {
  STORAGE_KEYS,
  loadFromStorage,
  saveToStorage,
  removeFromStorage,
} from '../utils/storage';
import { IS_DEMO_MODE, apiGet, apiPost, apiPut, demoDelay } from './apiClient';

function getStoredStudents() {
  const stored = loadFromStorage(STORAGE_KEYS.STUDENTS, null);
  if (!stored) {
    saveToStorage(STORAGE_KEYS.STUDENTS, DEMO_STUDENTS);
    return DEMO_STUDENTS;
  }
  return stored;
}

function sanitizeUser(student) {
  if (!student) return null;
  const { password: _removed, ...safe } = student;
  return safe;
}

export const authService = {
  async login({ email, password, rememberMe = true }) {
    if (!IS_DEMO_MODE) {
      return apiPost('/auth/login', { email, password, rememberMe });
    }
    await demoDelay(350);
    const students = getStoredStudents();
    const match = students.find(
      (s) => s.email.toLowerCase() === email.trim().toLowerCase() && s.password === password
    );
    if (!match) {
      throw new Error('Invalid email address or password. Try student@streamlinetech.edu / Student@123');
    }
    const session = {
      token: `demo-jwt-${match.id}-${Date.now()}`,
      role: match.role,
      rememberMe,
      user: sanitizeUser(match),
      loggedInAt: new Date().toISOString(),
    };
    saveToStorage(STORAGE_KEYS.AUTH_SESSION, session);
    return session;
  },

  async register({ name, email, mobile, branch, batch, password }) {
    if (!IS_DEMO_MODE) {
      return apiPost('/auth/register', { name, email, mobile, branch, batch, password });
    }
    await demoDelay(350);
    const students = getStoredStudents();
    if (students.some((s) => s.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new Error('An account with this email address already exists.');
    }
    const newStudent = {
      id: `stu-${Date.now()}`,
      studentId: `AITM-2026-CS${Math.floor(100 + Math.random() * 899)}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role: 'STUDENT',
      mobile: mobile.trim(),
      branch: branch || 'Computer Science & Engineering — North Campus',
      batch: batch || 'Batch 2026-A (Full Stack Track)',
      semester: 'Semester I',
      enrollmentYear: '2026',
      avatar:
        'https://images.unsplash.com/photo-1599566150163-29194dcaad36?auto=format&fit=crop&w=240&q=80',
      address: 'Campus Hostel Block B, Knowledge Park',
      guardianContact: '',
      notificationPreferences: {
        emailAlerts: true,
        examReminders: true,
        assignmentDeadlines: true,
        doubtReplies: true,
        vivaUpdates: true,
      },
      enrolledCourseIds: ['crs-java', 'crs-python', 'crs-web', 'crs-dbms', 'crs-dsa'],
      enrollmentHistory: DEMO_STUDENTS[0].enrollmentHistory,
    };
    const updated = [...students, newStudent];
    saveToStorage(STORAGE_KEYS.STUDENTS, updated);
    const session = {
      token: `demo-jwt-${newStudent.id}-${Date.now()}`,
      role: newStudent.role,
      rememberMe: true,
      user: sanitizeUser(newStudent),
      loggedInAt: new Date().toISOString(),
    };
    saveToStorage(STORAGE_KEYS.AUTH_SESSION, session);
    return session;
  },

  async requestPasswordReset(email) {
    if (!IS_DEMO_MODE) {
      return apiPost('/auth/forgot-password', { email });
    }
    await demoDelay(350);
    const students = getStoredStudents();
    const exists = students.some((s) => s.email.toLowerCase() === email.trim().toLowerCase());
    if (!exists) {
      throw new Error('No student account found with that email address.');
    }
    return {
      message: 'Verification code sent to your institutional email.',
      demoResetToken: 'RESET-849201',
    };
  },

  async resetPassword({ email, resetToken, newPassword }) {
    if (!IS_DEMO_MODE) {
      return apiPost('/auth/reset-password', { email, resetToken, newPassword });
    }
    await demoDelay(350);
    if (!resetToken || resetToken.trim().length < 4) {
      throw new Error('Invalid or expired verification code.');
    }
    const students = getStoredStudents();
    const idx = students.findIndex(
      (s) => s.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (idx === -1) {
      throw new Error('Account not found.');
    }
    students[idx] = { ...students[idx], password: newPassword };
    saveToStorage(STORAGE_KEYS.STUDENTS, students);
    return { message: 'Password has been reset successfully.' };
  },

  async changePassword({ userId, currentPassword, newPassword }) {
    if (!IS_DEMO_MODE) {
      return apiPut('/students/me/password', { currentPassword, newPassword });
    }
    await demoDelay(300);
    const students = getStoredStudents();
    const idx = students.findIndex((s) => s.id === userId);
    if (idx === -1) throw new Error('Student profile not found.');
    if (students[idx].password !== currentPassword) {
      throw new Error('Current password is incorrect.');
    }
    students[idx] = { ...students[idx], password: newPassword };
    saveToStorage(STORAGE_KEYS.STUDENTS, students);
    return { message: 'Password updated successfully.' };
  },

  async updateProfile(userId, updates) {
    if (!IS_DEMO_MODE) {
      return apiPut('/students/me', updates);
    }
    await demoDelay(300);
    const students = getStoredStudents();
    const idx = students.findIndex((s) => s.id === userId);
    if (idx === -1) throw new Error('Student profile not found.');

    // Sensitive institutional fields remain read-only (studentId, branch, batch, role, email)
    const allowedFields = {
      name: updates.name ?? students[idx].name,
      mobile: updates.mobile ?? students[idx].mobile,
      address: updates.address ?? students[idx].address,
      guardianContact: updates.guardianContact ?? students[idx].guardianContact,
      avatar: updates.avatar ?? students[idx].avatar,
      notificationPreferences:
        updates.notificationPreferences ?? students[idx].notificationPreferences,
    };

    students[idx] = { ...students[idx], ...allowedFields };
    saveToStorage(STORAGE_KEYS.STUDENTS, students);

    const session = loadFromStorage(STORAGE_KEYS.AUTH_SESSION, null);
    if (session && session.user?.id === userId) {
      const updatedUser = sanitizeUser(students[idx]);
      saveToStorage(STORAGE_KEYS.AUTH_SESSION, { ...session, user: updatedUser });
      return updatedUser;
    }
    return sanitizeUser(students[idx]);
  },

  async getCurrentSession() {
    if (!IS_DEMO_MODE) {
      return apiGet('/auth/me');
    }
    return loadFromStorage(STORAGE_KEYS.AUTH_SESSION, null);
  },

  logout() {
    removeFromStorage(STORAGE_KEYS.AUTH_SESSION);
  },
};
