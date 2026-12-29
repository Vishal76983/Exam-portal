/**
 * StreamLine Tech Admin Panel - ERP Directory & Admin Settings Data Layer
 *
 * Keeps Teacher-scoped state clean inside TeacherERPService while providing
 * Admin with full cross-course, cross-teacher, and cross-batch ERP records,
 * activity audit logs, announcements, and examination rules configuration.
 */

import { syncExaminationLifecycle } from './erpPortalService.js';

export const ADMIN_STORAGE_KEY = 'streamline_admin_portal_state_v1';

  /**
   * Sample ERP faculty directory (synchronized with ERP_COURSE_CATALOG).
   */
  const ERP_TEACHERS = [
    {
      erpId: 'TCH-2026-0412',
      name: 'Dr. Ananya Sharma',
      designation: 'Associate Professor',
      department: 'School of Computing & Data Technologies',
      email: 'ananya.sharma@streamlinetech.edu',
      phone: '+91 98204 51729',
      joiningDate: '2021-08-12',
      qualification: 'Ph.D. in Computer Science (IIT Bombay)'
    },
    {
      erpId: 'TCH-2026-0218',
      name: 'Prof. Meenakshi Iyer',
      designation: 'Assistant Professor',
      department: 'Enterprise Software Engineering',
      email: 'meenakshi.iyer@streamlinetech.edu',
      phone: '+91 98451 62018',
      joiningDate: '2020-07-15',
      qualification: 'M.Tech in Software Engineering (NIT Trichy)'
    },
    {
      erpId: 'TCH-2026-0309',
      name: 'Prof. Vikram Deshmukh',
      designation: 'Associate Professor',
      department: 'AI, Machine Learning & Cloud Systems',
      email: 'vikram.deshmukh@streamlinetech.edu',
      phone: '+91 97652 33890',
      joiningDate: '2019-06-10',
      qualification: 'M.Tech in Distributed Computing (IISc Bengaluru)'
    },
    {
      erpId: 'TCH-2026-0514',
      name: 'Dr. Rajesh Nair',
      designation: 'Professor',
      department: 'Cyber Security, QA & Database Systems',
      email: 'rajesh.nair@streamlinetech.edu',
      phone: '+91 98950 44120',
      joiningDate: '2018-01-20',
      qualification: 'Ph.D. in Information Security (IIT Madras)'
    },
    {
      erpId: 'TCH-2026-0602',
      name: 'Ms. Kavya Kulkarni',
      designation: 'Senior Lecturer',
      department: 'Human-Computer Interaction & Design',
      email: 'kavya.kulkarni@streamlinetech.edu',
      phone: '+91 99201 77412',
      joiningDate: '2022-09-01',
      qualification: 'M.Des in Interaction Design (IDC IIT Bombay)'
    }
  ];

  /**
   * Demo ERP student records for courses assigned to other faculty
   * (kept separate from Teacher state.students to preserve Teacher isolation;
   * includes students above and below 80% attendance eligibility).
   */
  const EXTRA_ERP_STUDENTS = [
    // Batch JAVA-01 (Java Programming)
    { id: 'STU2026501', name: 'Harshita Verma', courseId: 'CRS-105', batch: 'JAVA-01', email: 'harshita.v@student.streamlinetech.edu', attendance: 93, subjects: ['SUB-JAVA101', 'SUB-JAVA102'] },
    { id: 'STU2026502', name: 'Kunal Deshpande', courseId: 'CRS-105', batch: 'JAVA-01', email: 'kunal.d@student.streamlinetech.edu', attendance: 88, subjects: ['SUB-JAVA101', 'SUB-JAVA102'] },
    { id: 'STU2026503', name: 'Rhea Fernandes', courseId: 'CRS-105', batch: 'JAVA-01', email: 'rhea.f@student.streamlinetech.edu', attendance: 95, subjects: ['SUB-JAVA101', 'SUB-JAVA102'] },
    { id: 'STU2026504', name: 'Siddhesh Pawar', courseId: 'CRS-105', batch: 'JAVA-01', email: 'siddhesh.p@student.streamlinetech.edu', attendance: 89, subjects: ['SUB-JAVA101', 'SUB-JAVA102'] },
    { id: 'STU2026505', name: 'Payal Kulkarni', courseId: 'CRS-105', batch: 'JAVA-01', email: 'payal.k@student.streamlinetech.edu', attendance: 77, subjects: ['SUB-JAVA101', 'SUB-JAVA102'] },

    // Batch AIML-01 (Artificial Intelligence & Machine Learning)
    { id: 'STU2026601', name: 'Varun Chawla', courseId: 'CRS-106', batch: 'AIML-01', email: 'varun.c@student.streamlinetech.edu', attendance: 91, subjects: ['SUB-AIML101', 'SUB-AIML102'] },
    { id: 'STU2026602', name: 'Aishwarya Iyer', courseId: 'CRS-106', batch: 'AIML-01', email: 'aishwarya.i@student.streamlinetech.edu', attendance: 96, subjects: ['SUB-AIML101', 'SUB-AIML102'] },
    { id: 'STU2026603', name: 'Sameer Qureshi', courseId: 'CRS-106', batch: 'AIML-01', email: 'sameer.q@student.streamlinetech.edu', attendance: 84, subjects: ['SUB-AIML101', 'SUB-AIML102'] },
    { id: 'STU2026604', name: 'Nandini Rao', courseId: 'CRS-106', batch: 'AIML-01', email: 'nandini.r@student.streamlinetech.edu', attendance: 73, subjects: ['SUB-AIML101', 'SUB-AIML102'] },

    // Batch SEC-01 (Cyber Security)
    { id: 'STU2026701', name: 'Nikhil Menon', courseId: 'CRS-107', batch: 'SEC-01', email: 'nikhil.m@student.streamlinetech.edu', attendance: 90, subjects: ['SUB-CS101', 'SUB-CS102'] },
    { id: 'STU2026702', name: 'Tanya Bhat', courseId: 'CRS-107', batch: 'SEC-01', email: 'tanya.b@student.streamlinetech.edu', attendance: 87, subjects: ['SUB-CS101', 'SUB-CS102'] },
    { id: 'STU2026703', name: 'Deepak Nair', courseId: 'CRS-107', batch: 'SEC-01', email: 'deepak.n@student.streamlinetech.edu', attendance: 72, subjects: ['SUB-CS101', 'SUB-CS102'] },
    { id: 'STU2026704', name: 'Shruti Kulkarni', courseId: 'CRS-107', batch: 'SEC-01', email: 'shruti.k@student.streamlinetech.edu', attendance: 93, subjects: ['SUB-CS101', 'SUB-CS102'] },

    // Batch CLD-02 (Cloud Computing)
    { id: 'STU2026801', name: 'Gaurav Sinha', courseId: 'CRS-108', batch: 'CLD-02', email: 'gaurav.s@student.streamlinetech.edu', attendance: 92, subjects: ['SUB-CL401', 'SUB-CL402'] },
    { id: 'STU2026802', name: 'Mitali Joshi', courseId: 'CRS-108', batch: 'CLD-02', email: 'mitali.j@student.streamlinetech.edu', attendance: 89, subjects: ['SUB-CL401', 'SUB-CL402'] },
    { id: 'STU2026803', name: 'Tejas Shinde', courseId: 'CRS-108', batch: 'CLD-02', email: 'tejas.s@student.streamlinetech.edu', attendance: 94, subjects: ['SUB-CL401', 'SUB-CL402'] },
    { id: 'STU2026804', name: 'Aakanksha Dubey', courseId: 'CRS-108', batch: 'CLD-02', email: 'aakanksha.d@student.streamlinetech.edu', attendance: 78, subjects: ['SUB-CL401', 'SUB-CL402'] },

    // Batch MOB-01 (Mobile App Development)
    { id: 'STU2026951', name: 'Rehan Shaikh', courseId: 'CRS-109', batch: 'MOB-01', email: 'rehan.s@student.streamlinetech.edu', attendance: 91, subjects: ['SUB-MB301', 'SUB-MB302'] },
    { id: 'STU2026952', name: 'Jhanvi Parekh', courseId: 'CRS-109', batch: 'MOB-01', email: 'jhanvi.p@student.streamlinetech.edu', attendance: 85, subjects: ['SUB-MB301', 'SUB-MB302'] },
    { id: 'STU2026953', name: 'Vivek Shetty', courseId: 'CRS-109', batch: 'MOB-01', email: 'vivek.s@student.streamlinetech.edu', attendance: 74, subjects: ['SUB-MB301', 'SUB-MB302'] },

    // Batch UX-01 (UI/UX Design)
    { id: 'STU2026961', name: 'Radhika Bose', courseId: 'CRS-110', batch: 'UX-01', email: 'radhika.b@student.streamlinetech.edu', attendance: 92, subjects: ['SUB-UX101', 'SUB-UX102'] },
    { id: 'STU2026962', name: 'Arnav Chauhan', courseId: 'CRS-110', batch: 'UX-01', email: 'arnav.c@student.streamlinetech.edu', attendance: 75, subjects: ['SUB-UX101', 'SUB-UX102'] },
    { id: 'STU2026963', name: 'Simran Kaur', courseId: 'CRS-110', batch: 'UX-01', email: 'simran.k@student.streamlinetech.edu', attendance: 89, subjects: ['SUB-UX101', 'SUB-UX102'] },

    // Batch QA-02 (Software Testing)
    { id: 'STU2026971', name: 'Pratiksha More', courseId: 'CRS-111', batch: 'QA-02', email: 'pratiksha.m@student.streamlinetech.edu', attendance: 88, subjects: ['SUB-QA201', 'SUB-QA202'] },
    { id: 'STU2026972', name: 'Farhan Siddiqui', courseId: 'CRS-111', batch: 'QA-02', email: 'farhan.s@student.streamlinetech.edu', attendance: 79, subjects: ['SUB-QA201', 'SUB-QA202'] },

    // Batch DBM-01 (Database Management)
    { id: 'STU2026901', name: 'Saurabh Tiwari', courseId: 'CRS-112', batch: 'DBM-01', email: 'saurabh.t@student.streamlinetech.edu', attendance: 94, subjects: ['SUB-DB101', 'SUB-DB102'] },
    { id: 'STU2026902', name: 'Pallavi Kulkarni', courseId: 'CRS-112', batch: 'DBM-01', email: 'pallavi.k@student.streamlinetech.edu', attendance: 86, subjects: ['SUB-DB101', 'SUB-DB102'] },
    { id: 'STU2026903', name: 'Uday Kiran', courseId: 'CRS-112', batch: 'DBM-01', email: 'uday.k@student.streamlinetech.edu', attendance: 76, subjects: ['SUB-DB101', 'SUB-DB102'] }
  ];

  const SAMPLE_ADMIN_PROFILE = {
    erpId: 'ADM-2026-001',
    name: 'Dr. Arvind Kulkarni',
    photoDataUrl: '',
    designation: 'Examination Administrator',
    role: 'Admin',
    department: 'Examination Cell',
    institutionName: 'StreamLine Tech Institute of Technology',
    email: 'exam.controller@streamlinetech.edu',
    phone: '+91 22 4890 3100',
    academicSession: '2026–27',
    accountStatus: 'Active',
    erpConnectionStatus: 'Connected & Synchronized',
    lastLoginAt: '10 Dec 2026, 09:05 AM (ERP SSO)'
  };

  function getAdminProfile(adminState) {
    const erpRuntimeProfile =
      typeof window !== 'undefined' &&
      window.STREAMLINE_ERP_CONFIG &&
      window.STREAMLINE_ERP_CONFIG.adminProfile
        ? window.STREAMLINE_ERP_CONFIG.adminProfile
        : null;
    return {
      ...SAMPLE_ADMIN_PROFILE,
      ...(adminState?.adminProfile || {}),
      ...(erpRuntimeProfile || {})
    };
  }

  const INITIAL_ADMIN_DATA = {
    adminProfile: { ...SAMPLE_ADMIN_PROFILE },

    activityLogs: [
      {
        id: 'ACT-1',
        actor: 'Dr. Ananya Sharma',
        action: 'Submitted examination "Web Development – Responsive UI Practical" for Admin approval.',
        timestamp: '10 Dec 2026, 11:20 AM'
      },
      {
        id: 'ACT-2',
        actor: 'Dr. Ananya Sharma',
        action: 'Submitted results for "Web Development – JavaScript Examination (WD-02)" for verification.',
        timestamp: '09 Dec 2026, 04:15 PM'
      },
      {
        id: 'ACT-3',
        actor: 'Admin Examination Cell',
        action: 'Approved and scheduled "Data Science – Live Unit Assessment (DS-01)".',
        timestamp: '09 Dec 2026, 08:45 AM'
      },
      {
        id: 'ACT-4',
        actor: 'Admin Examination Cell',
        action: 'Published results for "Python Programming – Programming Assessment (PY-01)".',
        timestamp: '16 Nov 2026, 04:00 PM'
      }
    ],

    announcements: [
      {
        id: 'ANN-1',
        audience: 'Teachers',
        category: 'Admin Announcement',
        title: 'Mid-Semester Result Verification Deadline',
        message: 'All faculty must submit Mid-Semester evaluation marks for Admin review before 15 December 2026.',
        sentAt: '09 Dec 2026, 10:00 AM',
        read: false
      },
      {
        id: 'ANN-2',
        audience: 'Students',
        category: 'Upcoming Examination',
        title: 'Live & Upcoming Examination Windows Open',
        message: 'Approved examinations for Session 2026–27 are active on your Student Portal during scheduled hours.',
        sentAt: '09 Dec 2026, 09:00 AM',
        read: true
      }
    ]
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadAdminState() {
    try {
      const saved = localStorage.getItem(ADMIN_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore storage access errors
    }
    return clone(INITIAL_ADMIN_DATA);
  }

  function saveAdminState(adminState, syncRemote = true) {
    try {
      localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(adminState));
      if (syncRemote && typeof window !== 'undefined' && typeof fetch === 'function') {
        fetch('/api/erp/admin/state', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(adminState)
        }).catch(() => {});
      }
    } catch {
      // Ignore storage quota/restriction errors
    }
  }

  async function syncAdminStateFromBackend() {
    try {
      const res = await fetch('/api/erp/admin/state', {
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) return null;
      const remote = await res.json();
      if (!remote || typeof remote !== 'object') return null;
      saveAdminState(remote, false);
      return remote;
    } catch {
      return null;
    }
  }

  function getAllStudents(erpState) {
    const base = Array.isArray(erpState?.students) ? erpState.students : [];
    const ids = new Set(base.map((s) => s.id));
    const merged = [...base];
    EXTRA_ERP_STUDENTS.forEach((stu) => {
      if (!ids.has(stu.id)) merged.push(stu);
    });
    return merged;
  }

  function getAllTeachers(erpState) {
    const teacher = erpState?.teacher;
    return ERP_TEACHERS.map((fac) => {
      if (teacher && fac.erpId === teacher.erpId) {
        return {
          ...fac,
          name: teacher.name,
          designation: teacher.designation,
          department: teacher.department,
          email: teacher.email,
          phone: teacher.phone,
          joiningDate: teacher.joiningDate
        };
      }
      return fac;
    });
  }

  function formatNowTimestamp() {
    return new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  }

  function logActivity(adminState, actor, action) {
    if (!Array.isArray(adminState.activityLogs)) adminState.activityLogs = [];
    adminState.activityLogs.unshift({
      id: `ACT-${Date.now().toString(36).toUpperCase()}`,
      actor,
      action,
      timestamp: formatNowTimestamp()
    });
  }

  function syncAllAttendance(erpState) {
    syncExaminationLifecycle(erpState);
    const now = new Date();
    const allStudents = getAllStudents(erpState);

    (erpState.erpExaminations || []).forEach((exam) => {
      if (exam.approvalStatus !== 'Approved') return;
      if (!erpState.examAttendance[exam.id]) erpState.examAttendance[exam.id] = {};
      const attMap = erpState.examAttendance[exam.id];
      const endDt = new Date(`${exam.date}T${exam.endTime || '23:59'}:00`);
      const isEnded = !Number.isNaN(endDt.getTime()) && now > endDt;

      allStudents
        .filter((s) => s.courseId === exam.courseId && s.batch === exam.batch)
        .forEach((stu) => {
          if (!attMap[stu.id]) {
            attMap[stu.id] = {
              status: isEnded ? 'Absent' : 'Not Started',
              startTime: '',
              submissionTime: '',
              answerNotes: ''
            };
          } else if (
            isEnded &&
            attMap[stu.id].status === 'Not Started' &&
            !(Array.isArray(exam.retestStudents) && exam.retestStudents.includes(stu.id))
          ) {
            attMap[stu.id].status = 'Absent';
          }
        });
    });
    return erpState;
  }

export const AdminERPService = {
  ADMIN_STORAGE_KEY,
  ERP_TEACHERS,
  EXTRA_ERP_STUDENTS,
  loadAdminState,
  saveAdminState,
  getAllStudents,
  getAllTeachers,
  formatNowTimestamp,
  logActivity,
  syncAllAttendance,
  getAdminProfile
};
export {
  ERP_TEACHERS,
  EXTRA_ERP_STUDENTS,
  loadAdminState,
  saveAdminState,
  syncAdminStateFromBackend,
  getAllStudents,
  getAllTeachers,
  formatNowTimestamp,
  logActivity,
  syncAllAttendance,
  getAdminProfile
};
export default AdminERPService;
