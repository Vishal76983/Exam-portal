/**
 * StreamLine Tech Teacher Portal - Sample ERP Data & Service Layer
 *
 * Maintains the institutional ERP course and examination catalogs across
 * multiple teachers and scopes the Teacher Panel strictly to courses,
 * subjects, batches, students, and examinations assigned to the logged-in teacher.
 */

import { hydrateDemoExamQuestions } from './demoExamQuestions.js';
import { hydrateDemoSessionsAndVivas } from './demoSessionData.js';
import { isAssignmentRecord } from '../utils/examEvaluation.js';

  // Prototype local storage key (bumped cleanly when demo seed expands; replaced by live ERP API in production)
  export const STORAGE_KEY = 'streamline_teacher_portal_state_v6';
  const TODAY = '2026-12-09';
  const LOGGED_IN_TEACHER_ID = 'TCH-2026-0412';

  /**
   * Full institutional ERP course catalog (12 courses across multiple faculty).
   * Only courses matching `teacher.erpId` are exposed to the logged-in teacher.
   */
  const ERP_COURSE_CATALOG = [
    {
      courseId: 'CRS-101',
      code: 'DS',
      name: 'Data Science',
      description: 'Statistical modeling, exploratory data analysis, data wrangling, and visualization pipelines using Python.',
      duration: '6 Months',
      assignedTeacherId: 'TCH-2026-0412',
      assignedTeacherName: 'Dr. Ananya Sharma',
      batch: 'DS-01',
      academicSession: '2026–27',
      enrolledStudentsCount: 32,
      status: 'Active',
      subjects: [
        { id: 'SUB-DS101', code: 'DS101', name: 'Data Analysis', credits: 4 },
        { id: 'SUB-DS102', code: 'DS102', name: 'Python for Data Science', credits: 3 }
      ]
    },
    {
      courseId: 'CRS-102',
      code: 'WD',
      name: 'Web Development',
      description: 'Semantic HTML5, modern CSS3 responsive layouts, client-side JavaScript, and browser accessibility standards.',
      duration: '4 Months',
      assignedTeacherId: 'TCH-2026-0412',
      assignedTeacherName: 'Dr. Ananya Sharma',
      batch: 'WD-02',
      academicSession: '2026–27',
      enrolledStudentsCount: 30,
      status: 'Active',
      subjects: [
        { id: 'SUB-WD101', code: 'WD101', name: 'HTML & CSS', credits: 4 },
        { id: 'SUB-WD102', code: 'WD102', name: 'JavaScript & DOM Integration', credits: 3 }
      ]
    },
    {
      courseId: 'CRS-103',
      code: 'FSD',
      name: 'Full Stack Development',
      description: 'End-to-end web application architecture covering frontend SPAs, RESTful APIs, authentication, and deployment.',
      duration: '6 Months',
      assignedTeacherId: 'TCH-2026-0412',
      assignedTeacherName: 'Dr. Ananya Sharma',
      batch: 'FSD-01',
      academicSession: '2026–27',
      enrolledStudentsCount: 30,
      status: 'Active',
      subjects: [
        { id: 'SUB-FSD101', code: 'FSD101', name: 'Full Stack Architecture & APIs', credits: 4 },
        { id: 'SUB-FSD102', code: 'FSD102', name: 'Backend Services & Deployment', credits: 4 }
      ]
    },
    {
      courseId: 'CRS-104',
      code: 'PY',
      name: 'Python Programming',
      description: 'Core Python syntax, data structures, object-oriented design, file automation, and unit testing.',
      duration: '3 Months',
      assignedTeacherId: 'TCH-2026-0412',
      assignedTeacherName: 'Dr. Ananya Sharma',
      batch: 'PY-01',
      academicSession: '2026–27',
      enrolledStudentsCount: 28,
      status: 'Active',
      subjects: [
        { id: 'SUB-PY101', code: 'PY101', name: 'Core Python & Data Structures', credits: 4 },
        { id: 'SUB-PY102', code: 'PY102', name: 'Object-Oriented Python & Automation', credits: 3 }
      ]
    },
    {
      courseId: 'CRS-105',
      code: 'JAVA',
      name: 'Java Programming',
      description: 'Enterprise Java fundamentals, collections framework, multithreading, JDBC, and Spring Boot foundations.',
      duration: '4 Months',
      assignedTeacherId: 'TCH-2026-0218',
      assignedTeacherName: 'Prof. Meenakshi Iyer',
      batch: 'JAVA-01',
      academicSession: '2026–27',
      enrolledStudentsCount: 42,
      status: 'Active',
      subjects: [
        { id: 'SUB-JAVA101', code: 'JAVA101', name: 'Core Java & OOP Principles', credits: 4 },
        { id: 'SUB-JAVA102', code: 'JAVA102', name: 'Collections, Streams & JDBC', credits: 4 }
      ]
    },
    {
      courseId: 'CRS-106',
      code: 'AIML',
      name: 'Artificial Intelligence & Machine Learning',
      description: 'Supervised and unsupervised learning, feature engineering, neural networks, and model evaluation workflows.',
      duration: '6 Months',
      assignedTeacherId: 'TCH-2026-0309',
      assignedTeacherName: 'Prof. Vikram Deshmukh',
      batch: 'AIML-01',
      academicSession: '2026–27',
      enrolledStudentsCount: 35,
      status: 'Active',
      subjects: [
        { id: 'SUB-AIML101', code: 'AIML101', name: 'Supervised & Unsupervised Learning', credits: 4 },
        { id: 'SUB-AIML102', code: 'AIML102', name: 'Neural Networks & Model Evaluation', credits: 4 }
      ]
    },
    {
      courseId: 'CRS-107',
      code: 'CYBER',
      name: 'Cyber Security',
      description: 'Network defense, OWASP application security, cryptography essentials, and vulnerability assessment.',
      duration: '5 Months',
      assignedTeacherId: 'TCH-2026-0514',
      assignedTeacherName: 'Dr. Rajesh Nair',
      batch: 'SEC-01',
      academicSession: '2026–27',
      enrolledStudentsCount: 34,
      status: 'Active',
      subjects: [
        { id: 'SUB-CS101', code: 'CS101', name: 'Network Security & Cryptography', credits: 4 },
        { id: 'SUB-CS102', code: 'CS102', name: 'Web Application Penetration Testing', credits: 4 }
      ]
    },
    {
      courseId: 'CRS-108',
      code: 'CLOUD',
      name: 'Cloud Computing',
      description: 'Cloud infrastructure architecture, containerization, serverless compute, IAM policies, and CI/CD pipelines.',
      duration: '5 Months',
      assignedTeacherId: 'TCH-2026-0309',
      assignedTeacherName: 'Prof. Vikram Deshmukh',
      batch: 'CLD-02',
      academicSession: '2026–27',
      enrolledStudentsCount: 36,
      status: 'Active',
      subjects: [
        { id: 'SUB-CL401', code: 'CL401', name: 'Cloud Architecture & Virtualization', credits: 4 },
        { id: 'SUB-CL402', code: 'CL402', name: 'Containers & DevOps Automation', credits: 3 }
      ]
    },
    {
      courseId: 'CRS-109',
      code: 'MOBILE',
      name: 'Mobile App Development',
      description: 'Cross-platform mobile UI architecture, device APIs, offline storage, and app store deployment.',
      duration: '5 Months',
      assignedTeacherId: 'TCH-2026-0218',
      assignedTeacherName: 'Prof. Meenakshi Iyer',
      batch: 'MOB-01',
      academicSession: '2026–27',
      enrolledStudentsCount: 29,
      status: 'Active',
      subjects: [
        { id: 'SUB-MB301', code: 'MB301', name: 'Cross-Platform UI & Navigation', credits: 4 },
        { id: 'SUB-MB302', code: 'MB302', name: 'Mobile Storage & API Integration', credits: 3 }
      ]
    },
    {
      courseId: 'CRS-110',
      code: 'UIUX',
      name: 'UI/UX Design',
      description: 'User research, wireframing, design systems, interactive prototyping, and usability testing.',
      duration: '3 Months',
      assignedTeacherId: 'TCH-2026-0602',
      assignedTeacherName: 'Ms. Kavya Kulkarni',
      batch: 'UX-01',
      academicSession: '2026–27',
      enrolledStudentsCount: 31,
      status: 'Active',
      subjects: [
        { id: 'SUB-UX101', code: 'UX101', name: 'User Research & Information Architecture', credits: 3 },
        { id: 'SUB-UX102', code: 'UX102', name: 'Design Systems & Prototyping', credits: 3 }
      ]
    },
    {
      courseId: 'CRS-111',
      code: 'QA',
      name: 'Software Testing',
      description: 'Manual test planning, boundary analysis, automated regression suites, and API quality assurance.',
      duration: '3 Months',
      assignedTeacherId: 'TCH-2026-0514',
      assignedTeacherName: 'Dr. Rajesh Nair',
      batch: 'QA-02',
      academicSession: '2026–27',
      enrolledStudentsCount: 27,
      status: 'Upcoming',
      subjects: [
        { id: 'SUB-QA201', code: 'QA201', name: 'Test Strategy & Defect Lifecycle', credits: 3 },
        { id: 'SUB-QA202', code: 'QA202', name: 'Automated UI & API Testing', credits: 4 }
      ]
    },
    {
      courseId: 'CRS-112',
      code: 'DBM',
      name: 'Database Management',
      description: 'Relational data modeling, SQL query optimization, indexing, ACID transactions, and NoSQL fundamentals.',
      duration: '4 Months',
      assignedTeacherId: 'TCH-2026-0514',
      assignedTeacherName: 'Dr. Rajesh Nair',
      batch: 'DBM-01',
      academicSession: '2026–27',
      enrolledStudentsCount: 33,
      status: 'Active',
      subjects: [
        { id: 'SUB-DB101', code: 'DB101', name: 'Relational Modeling & SQL Optimization', credits: 4 },
        { id: 'SUB-DB102', code: 'DB102', name: 'Transactions, Indexing & NoSQL', credits: 3 }
      ]
    }
  ];

  /**
   * Institutional ERP Examinations Catalog across courses & faculty.
   * Filtered per logged-in teacher by `assignedTeacherId`.
   */
  const ERP_EXAMINATIONS_CATALOG = [
    {
      id: 'EXM-401',
      name: 'Data Science – Mid-Semester Examination',
      courseId: 'CRS-101',
      subjectId: 'SUB-DS101',
      subjectCode: 'DS101',
      batch: 'DS-01',
      assignedTeacherId: 'TCH-2026-0412',
      assignedTeacherName: 'Dr. Ananya Sharma',
      academicSession: '2026–27',
      date: '2026-12-08',
      startTime: '10:00',
      endTime: '12:00',
      time: '10:00 AM – 12:00 PM',
      totalMarks: 50,
      passingMarks: 20,
      instructions: 'Closed-book examination. Standard z-score and t-distribution tables will be provided.',
      questionPaperName: 'DS101_MidSem_2026_QP.pdf',
      approvalStatus: 'Approved',
      status: 'Completed',
      adminRemarks: 'Approved for Batch DS-01 schedule.',
      retestStudents: [],
      resultStatus: 'Draft',
      approvalHistory: [
        { timestamp: '08 Dec 2026, 04:30 PM', actor: 'Dr. Ananya Sharma', action: 'Draft marks entry started (6 of 6 submitted students entered).' }
      ]
    },
    {
      id: 'EXM-402',
      name: 'Data Science – Practical Assessment',
      courseId: 'CRS-101',
      subjectId: 'SUB-DS102',
      subjectCode: 'DS102',
      batch: 'DS-01',
      assignedTeacherId: 'TCH-2026-0412',
      assignedTeacherName: 'Dr. Ananya Sharma',
      academicSession: '2026–27',
      date: '2026-12-05',
      startTime: '14:00',
      endTime: '16:00',
      time: '02:00 PM – 04:00 PM',
      totalMarks: 50,
      passingMarks: 20,
      instructions: 'Practical Python data wrangling & visualization assessment.',
      questionPaperName: 'DS102_Practical_2026_QP.pdf',
      approvalStatus: 'Approved',
      status: 'Completed',
      adminRemarks: 'Approved.',
      retestStudents: [],
      resultStatus: 'Returned for Correction',
      approvalHistory: [
        { timestamp: '05 Dec 2026, 06:10 PM', actor: 'Dr. Ananya Sharma', action: 'Results submitted to Admin for approval.' },
        { timestamp: '06 Dec 2026, 11:15 AM', actor: 'Admin Examination Cell', action: 'Returned for Correction: Please re-verify rubric evaluation for STU2026005.' }
      ]
    },
    {
      id: 'EXM-411',
      name: 'Data Science – Live Unit Assessment',
      courseId: 'CRS-101',
      subjectId: 'SUB-DS101',
      subjectCode: 'DS101',
      batch: 'DS-01',
      assignedTeacherId: 'TCH-2026-0412',
      assignedTeacherName: 'Dr. Ananya Sharma',
      academicSession: '2026–27',
      date: TODAY,
      startTime: '00:00',
      endTime: '23:59',
      time: '09:00 AM – 11:59 PM',
      totalMarks: 30,
      passingMarks: 12,
      instructions: 'Online unit assessment covering exploratory statistics and probability distributions. Submit before window closes.',
      questionPaperName: 'DS101_LiveUnit_QP.pdf',
      approvalStatus: 'Approved',
      status: 'Scheduled',
      adminRemarks: 'Approved for live online window.',
      retestStudents: [],
      resultStatus: 'Draft',
      approvalHistory: []
    },
    {
      id: 'EXM-412',
      name: 'Data Science – End-Semester Preparatory Test',
      courseId: 'CRS-101',
      subjectId: 'SUB-DS102',
      subjectCode: 'DS102',
      batch: 'DS-01',
      assignedTeacherId: 'TCH-2026-0412',
      assignedTeacherName: 'Dr. Ananya Sharma',
      academicSession: '2026–27',
      date: '2026-12-15',
      startTime: '10:00',
      endTime: '12:00',
      time: '10:00 AM – 12:00 PM',
      totalMarks: 50,
      passingMarks: 20,
      instructions: 'Comprehensive preparation test covering Pandas, NumPy, and matplotlib.',
      questionPaperName: 'DS102_PrepTest_QP.pdf',
      approvalStatus: 'Approved',
      status: 'Scheduled',
      adminRemarks: 'Approved and scheduled on student dashboard.',
      retestStudents: [],
      resultStatus: 'Draft',
      approvalHistory: []
    },
    {
      id: 'EXM-413',
      name: 'Web Development – Responsive UI Practical',
      courseId: 'CRS-102',
      subjectId: 'SUB-WD101',
      subjectCode: 'WD101',
      batch: 'WD-02',
      assignedTeacherId: 'TCH-2026-0412',
      assignedTeacherName: 'Dr. Ananya Sharma',
      academicSession: '2026–27',
      date: '2026-12-18',
      startTime: '11:00',
      endTime: '13:00',
      time: '11:00 AM – 01:00 PM',
      totalMarks: 50,
      passingMarks: 20,
      instructions: 'Build responsive CSS Grid and Flexbox layouts with WCAG AA contrast compliance.',
      questionPaperName: 'WD101_UI_Practical_QP.pdf',
      approvalStatus: 'Pending Admin Approval',
      status: 'Pending Admin Approval',
      adminRemarks: '',
      retestStudents: [],
      resultStatus: 'Draft',
      approvalHistory: []
    },
    {
      id: 'EXM-414',
      name: 'Python Programming – OOP Lab Test',
      courseId: 'CRS-104',
      subjectId: 'SUB-PY102',
      subjectCode: 'PY102',
      batch: 'PY-01',
      assignedTeacherId: 'TCH-2026-0412',
      assignedTeacherName: 'Dr. Ananya Sharma',
      academicSession: '2026–27',
      date: '2026-12-20',
      startTime: '14:00',
      endTime: '16:00',
      time: '02:00 PM – 04:00 PM',
      totalMarks: 40,
      passingMarks: 16,
      instructions: 'Implement class hierarchies, custom exceptions, and file automation.',
      questionPaperName: '',
      approvalStatus: 'Rejected',
      status: 'Rejected',
      adminRemarks: 'Please attach the official question paper PDF and specify allowed Python libraries before resubmitting.',
      retestStudents: [],
      resultStatus: 'Draft',
      approvalHistory: []
    },
    {
      id: 'EXM-403',
      name: 'Web Development – HTML & CSS Assessment',
      courseId: 'CRS-102',
      subjectId: 'SUB-WD101',
      subjectCode: 'WD101',
      batch: 'WD-02',
      assignedTeacherId: 'TCH-2026-0412',
      assignedTeacherName: 'Dr. Ananya Sharma',
      academicSession: '2026–27',
      date: '2026-11-24',
      startTime: '10:00',
      endTime: '11:30',
      time: '10:00 AM – 11:30 AM',
      totalMarks: 40,
      passingMarks: 16,
      instructions: 'Covers semantic HTML5, CSS Grid, and responsive layout accessibility.',
      questionPaperName: 'WD101_Assessment_QP.pdf',
      approvalStatus: 'Approved',
      status: 'Completed',
      adminRemarks: 'Approved.',
      retestStudents: [],
      resultStatus: 'Draft',
      approvalHistory: [
        { timestamp: '25 Nov 2026, 03:20 PM', actor: 'Dr. Ananya Sharma', action: 'Saved partial draft marks for Batch WD-02.' }
      ]
    },
    {
      id: 'EXM-404',
      name: 'Web Development – JavaScript Examination',
      courseId: 'CRS-102',
      subjectId: 'SUB-WD102',
      subjectCode: 'WD102',
      batch: 'WD-02',
      assignedTeacherId: 'TCH-2026-0412',
      assignedTeacherName: 'Dr. Ananya Sharma',
      academicSession: '2026–27',
      date: '2026-12-02',
      startTime: '14:00',
      endTime: '15:30',
      time: '02:00 PM – 03:30 PM',
      totalMarks: 50,
      passingMarks: 20,
      instructions: 'Covers DOM manipulation, event delegation, and Fetch API error handling.',
      questionPaperName: 'WD102_JS_Exam_QP.pdf',
      approvalStatus: 'Approved',
      status: 'Completed',
      adminRemarks: 'Approved.',
      retestStudents: [],
      resultStatus: 'Submitted for Approval',
      approvalHistory: [
        { timestamp: '02 Dec 2026, 05:00 PM', actor: 'Dr. Ananya Sharma', action: 'All submitted student marks entered and saved as Draft.' },
        { timestamp: '03 Dec 2026, 10:15 AM', actor: 'Dr. Ananya Sharma', action: 'Submitted results to Admin for verification and approval.' }
      ]
    },
    {
      id: 'EXM-405',
      name: 'Full Stack Development – Project Assessment',
      courseId: 'CRS-103',
      subjectId: 'SUB-FSD101',
      subjectCode: 'FSD101',
      batch: 'FSD-01',
      assignedTeacherId: 'TCH-2026-0412',
      assignedTeacherName: 'Dr. Ananya Sharma',
      academicSession: '2026–27',
      date: '2026-11-20',
      startTime: '10:00',
      endTime: '13:00',
      time: '10:00 AM – 01:00 PM',
      totalMarks: 100,
      passingMarks: 40,
      instructions: 'End-to-end capstone evaluation covering UI, API integration, and test coverage.',
      questionPaperName: 'FSD101_Project_Rubric.pdf',
      approvalStatus: 'Approved',
      status: 'Completed',
      adminRemarks: 'Approved.',
      retestStudents: [],
      resultStatus: 'Approved',
      approvalHistory: [
        { timestamp: '21 Nov 2026, 04:00 PM', actor: 'Dr. Ananya Sharma', action: 'Submitted results to Admin for approval.' },
        { timestamp: '22 Nov 2026, 12:30 PM', actor: 'Admin Examination Cell', action: 'Verified and approved results. Pending publication.' }
      ]
    },
    {
      id: 'EXM-406',
      name: 'Python Programming – Programming Assessment',
      courseId: 'CRS-104',
      subjectId: 'SUB-PY101',
      subjectCode: 'PY101',
      batch: 'PY-01',
      assignedTeacherId: 'TCH-2026-0412',
      assignedTeacherName: 'Dr. Ananya Sharma',
      academicSession: '2026–27',
      date: '2026-11-14',
      startTime: '11:00',
      endTime: '12:30',
      time: '11:00 AM – 12:30 PM',
      totalMarks: 50,
      passingMarks: 20,
      instructions: 'Covers Python data structures, recursion, and file I/O.',
      questionPaperName: 'PY101_Assessment_QP.pdf',
      approvalStatus: 'Approved',
      status: 'Completed',
      adminRemarks: 'Approved.',
      retestStudents: [],
      resultStatus: 'Published',
      approvalHistory: [
        { timestamp: '15 Nov 2026, 02:10 PM', actor: 'Dr. Ananya Sharma', action: 'Submitted results to Admin for approval.' },
        { timestamp: '16 Nov 2026, 09:45 AM', actor: 'Admin Examination Cell', action: 'Verified and approved results.' },
        { timestamp: '16 Nov 2026, 04:00 PM', actor: 'Admin Examination Cell', action: 'Published results to Student Portal.' }
      ]
    },
    {
      id: 'EXM-407',
      name: 'Java Programming – Practical Examination',
      courseId: 'CRS-105',
      subjectId: 'SUB-JAVA101',
      subjectCode: 'JAVA101',
      batch: 'JAVA-01',
      assignedTeacherId: 'TCH-2026-0218',
      assignedTeacherName: 'Prof. Meenakshi Iyer',
      academicSession: '2026–27',
      date: '2026-12-16',
      startTime: '10:00',
      endTime: '12:00',
      time: '10:00 AM – 12:00 PM',
      totalMarks: 50,
      passingMarks: 20,
      instructions: 'Java OOP & Collections practical test.',
      questionPaperName: 'JAVA101_Practical_QP.pdf',
      approvalStatus: 'Pending Admin Approval',
      status: 'Pending Admin Approval',
      adminRemarks: '',
      retestStudents: [],
      resultStatus: 'Draft',
      approvalHistory: []
    },
    {
      id: 'EXM-408',
      name: 'Artificial Intelligence & Machine Learning – Unit Test',
      courseId: 'CRS-106',
      subjectId: 'SUB-AIML101',
      subjectCode: 'AIML101',
      batch: 'AIML-01',
      assignedTeacherId: 'TCH-2026-0309',
      assignedTeacherName: 'Prof. Vikram Deshmukh',
      academicSession: '2026–27',
      date: '2026-12-17',
      startTime: '14:00',
      endTime: '15:30',
      time: '02:00 PM – 03:30 PM',
      totalMarks: 50,
      passingMarks: 20,
      instructions: 'Supervised learning & model evaluation unit test.',
      questionPaperName: 'AIML101_UnitTest_QP.pdf',
      approvalStatus: 'Pending Admin Approval',
      status: 'Pending Admin Approval',
      adminRemarks: '',
      retestStudents: [],
      resultStatus: 'Draft',
      approvalHistory: []
    },
    {
      id: 'EXM-409',
      name: 'Cyber Security – Internal Assessment',
      courseId: 'CRS-107',
      subjectId: 'SUB-CS101',
      subjectCode: 'CS101',
      batch: 'SEC-01',
      assignedTeacherId: 'TCH-2026-0514',
      assignedTeacherName: 'Dr. Rajesh Nair',
      academicSession: '2026–27',
      date: '2026-12-18',
      startTime: '10:00',
      endTime: '11:30',
      time: '10:00 AM – 11:30 AM',
      totalMarks: 40,
      passingMarks: 16,
      instructions: 'Network defense and cryptography concepts.',
      questionPaperName: 'CS101_IA_QP.pdf',
      approvalStatus: 'Approved',
      status: 'Scheduled',
      adminRemarks: 'Approved.',
      retestStudents: [],
      resultStatus: 'Draft',
      approvalHistory: []
    },
    {
      id: 'EXM-410',
      name: 'Database Management – SQL Practical Examination',
      courseId: 'CRS-112',
      subjectId: 'SUB-DB101',
      subjectCode: 'DB101',
      batch: 'DBM-01',
      assignedTeacherId: 'TCH-2026-0514',
      assignedTeacherName: 'Dr. Rajesh Nair',
      academicSession: '2026–27',
      date: '2026-12-20',
      startTime: '14:00',
      endTime: '16:00',
      time: '02:00 PM – 04:00 PM',
      totalMarks: 50,
      passingMarks: 20,
      instructions: 'SQL query optimization and transaction isolation practical.',
      questionPaperName: 'DB101_SQL_Practical_QP.pdf',
      approvalStatus: 'Approved',
      status: 'Scheduled',
      adminRemarks: 'Approved.',
      retestStudents: [],
      resultStatus: 'Draft',
      approvalHistory: []
    }
  ];

  function buildAssignedSubjects(courses, teacherErpId) {
    const subjects = [];
    courses
      .filter((course) => course.assignedTeacherId === teacherErpId)
      .forEach((course) => {
        course.subjects.forEach((sub) => {
          subjects.push({
            id: sub.id,
            code: sub.code,
            name: sub.name,
            courseId: course.courseId,
            courseName: course.name,
            batch: course.batch,
            credits: sub.credits,
            session: course.academicSession
          });
        });
      });
    return subjects;
  }

  function getAssignedCourses(allCourses, teacherErpId) {
    return allCourses.filter((course) => course.assignedTeacherId === teacherErpId);
  }

  function getAssignedExaminations(allExams, teacherErpId) {
    return allExams.filter((exam) => exam.assignedTeacherId === teacherErpId);
  }

  const INITIAL_DATA = {
    todayDate: TODAY,
    teacher: {
      erpId: LOGGED_IN_TEACHER_ID,
      name: 'Dr. Ananya Sharma',
      designation: 'Associate Professor',
      department: 'School of Computing & Data Technologies',
      email: 'ananya.sharma@streamlinetech.edu',
      secondaryEmail: 'ananya.sharma.faculty@streamlinetech.edu',
      phone: '+91 98204 51729',
      joiningDate: '2021-08-12',
      academicSession: '2026–27',
      photoDataUrl: '',
      officeRoom: 'Block B, Room 304',
      qualifications: [
        {
          id: 'qual-1',
          degree: 'Ph.D. in Computer Science',
          institution: 'IIT Bombay',
          year: '2020',
          specialization: 'Data Systems & Analytics'
        },
        {
          id: 'qual-2',
          degree: 'M.Tech in Software Systems',
          institution: 'NIT Surathkal',
          year: '2016',
          specialization: 'Full Stack & Web Engineering'
        }
      ],
      experience: [
        {
          id: 'exp-1',
          institution: 'StreamLine Institute of Technology',
          role: 'Associate Professor',
          duration: '2021 – Present',
          focus: 'Data Science, Web Development, Python Programming, Full Stack Development'
        },
        {
          id: 'exp-2',
          institution: 'Western Engineering College',
          role: 'Assistant Professor',
          duration: '2016 – 2021',
          focus: 'Python Programming & Web Technologies'
        }
      ]
    },

    dashboard: {
      summary: {
        assignedCourses: 4,
        totalStudents: 120,
        todaysLectures: 3
      },
      todaysSchedule: [
        { subject: 'Data Analysis', course: 'Data Science', batch: 'DS-01', time: '10:00 AM', status: 'Upcoming' },
        { subject: 'HTML & CSS', course: 'Web Development', batch: 'WD-02', time: '12:00 PM', status: 'Completed' },
        { subject: 'Python', course: 'Data Science', batch: 'DS-01', time: '02:00 PM', status: 'Upcoming' }
      ],
      pendingTasks: [
        { id: 'PT-2', label: '2 examination results waiting for submission.', status: 'Due Soon', indicator: 'amber', section: 'results' },
        { id: 'PT-3', label: '3 upcoming lectures.', status: 'Today', indicator: 'blue', section: 'lectures' }
      ]
    },

    erpCourses: ERP_COURSE_CATALOG,
    courses: getAssignedCourses(ERP_COURSE_CATALOG, LOGGED_IN_TEACHER_ID),
    subjects: buildAssignedSubjects(ERP_COURSE_CATALOG, LOGGED_IN_TEACHER_ID),

    timetable: [
      { day: 'Monday', time: '10:00 AM – 11:00 AM', subjectCode: 'DS101', subjectName: 'Data Analysis', batch: 'DS-01', room: 'Room B-204' },
      { day: 'Monday', time: '12:00 PM – 01:00 PM', subjectCode: 'WD101', subjectName: 'HTML & CSS', batch: 'WD-02', room: 'Lab 3' },
      { day: 'Tuesday', time: '02:00 PM – 03:00 PM', subjectCode: 'DS102', subjectName: 'Python for Data Science', batch: 'DS-01', room: 'Room B-204' },
      { day: 'Wednesday', time: '10:30 AM – 11:30 AM', subjectCode: 'PY101', subjectName: 'Core Python & Data Structures', batch: 'PY-01', room: 'Lab 1' },
      { day: 'Thursday', time: '03:00 PM – 04:00 PM', subjectCode: 'FSD101', subjectName: 'Full Stack Architecture & APIs', batch: 'FSD-01', room: 'Seminar Hall 1' },
      { day: 'Friday', time: '01:30 PM – 02:30 PM', subjectCode: 'WD102', subjectName: 'JavaScript & DOM Integration', batch: 'WD-02', room: 'Room C-102' }
    ],

    // Demo student roster (40 students across assigned batches, including above & below 80% eligibility)
    students: [
      // Batch DS-01 (Data Science - 10 students)
      { id: 'STU2026001', name: 'Aarav Sharma', courseId: 'CRS-101', batch: 'DS-01', email: 'aarav.sharma@student.streamlinetech.edu', attendance: 92, subjects: ['SUB-DS101', 'SUB-DS102'] },
      { id: 'STU2026002', name: 'Priya Nair', courseId: 'CRS-101', batch: 'DS-01', email: 'priya.nair@student.streamlinetech.edu', attendance: 96, subjects: ['SUB-DS101', 'SUB-DS102'] },
      { id: 'STU2026003', name: 'Rohan Kulkarni', courseId: 'CRS-101', batch: 'DS-01', email: 'rohan.k@student.streamlinetech.edu', attendance: 84, subjects: ['SUB-DS101', 'SUB-DS102'] },
      { id: 'STU2026004', name: 'Sneha Verma', courseId: 'CRS-101', batch: 'DS-01', email: 'sneha.verma@student.streamlinetech.edu', attendance: 89, subjects: ['SUB-DS101', 'SUB-DS102'] },
      { id: 'STU2026005', name: 'Kabir Joshi', courseId: 'CRS-101', batch: 'DS-01', email: 'kabir.joshi@student.streamlinetech.edu', attendance: 74, subjects: ['SUB-DS101', 'SUB-DS102'] },
      { id: 'STU2026006', name: 'Nidhi Deshpande', courseId: 'CRS-101', batch: 'DS-01', email: 'nidhi.d@student.streamlinetech.edu', attendance: 91, subjects: ['SUB-DS101', 'SUB-DS102'] },
      { id: 'STU2026007', name: 'Vikramaditya Sen', courseId: 'CRS-101', batch: 'DS-01', email: 'vikram.sen@student.streamlinetech.edu', attendance: 86, subjects: ['SUB-DS101', 'SUB-DS102'] },
      { id: 'STU2026008', name: 'Ritika Agarwal', courseId: 'CRS-101', batch: 'DS-01', email: 'ritika.a@student.streamlinetech.edu', attendance: 94, subjects: ['SUB-DS101', 'SUB-DS102'] },
      { id: 'STU2026009', name: 'Sahil Bhardwaj', courseId: 'CRS-101', batch: 'DS-01', email: 'sahil.b@student.streamlinetech.edu', attendance: 71, subjects: ['SUB-DS101', 'SUB-DS102'] },
      { id: 'STU2026010', name: 'Ananya Ghosh', courseId: 'CRS-101', batch: 'DS-01', email: 'ananya.g@student.streamlinetech.edu', attendance: 88, subjects: ['SUB-DS101', 'SUB-DS102'] },

      // Batch WD-02 (Web Development - 10 students)
      { id: 'STU2026101', name: 'Ishita Patel', courseId: 'CRS-102', batch: 'WD-02', email: 'ishita.patel@student.streamlinetech.edu', attendance: 94, subjects: ['SUB-WD101', 'SUB-WD102'] },
      { id: 'STU2026102', name: 'Devansh Rao', courseId: 'CRS-102', batch: 'WD-02', email: 'devansh.rao@student.streamlinetech.edu', attendance: 88, subjects: ['SUB-WD101', 'SUB-WD102'] },
      { id: 'STU2026103', name: 'Neha Deshmukh', courseId: 'CRS-102', batch: 'WD-02', email: 'neha.d@student.streamlinetech.edu', attendance: 91, subjects: ['SUB-WD101', 'SUB-WD102'] },
      { id: 'STU2026104', name: 'Siddharth Iyer', courseId: 'CRS-102', batch: 'WD-02', email: 'siddharth.iyer@student.streamlinetech.edu', attendance: 82, subjects: ['SUB-WD101', 'SUB-WD102'] },
      { id: 'STU2026105', name: 'Karan Bedi', courseId: 'CRS-102', batch: 'WD-02', email: 'karan.bedi@student.streamlinetech.edu', attendance: 79, subjects: ['SUB-WD101', 'SUB-WD102'] },
      { id: 'STU2026106', name: 'Pooja Chauhan', courseId: 'CRS-102', batch: 'WD-02', email: 'pooja.c@student.streamlinetech.edu', attendance: 90, subjects: ['SUB-WD101', 'SUB-WD102'] },
      { id: 'STU2026107', name: 'Manav Tiwari', courseId: 'CRS-102', batch: 'WD-02', email: 'manav.tiwari@student.streamlinetech.edu', attendance: 85, subjects: ['SUB-WD101', 'SUB-WD102'] },
      { id: 'STU2026108', name: 'Shreya Chatterjee', courseId: 'CRS-102', batch: 'WD-02', email: 'shreya.c@student.streamlinetech.edu', attendance: 93, subjects: ['SUB-WD101', 'SUB-WD102'] },
      { id: 'STU2026109', name: 'Mohit Chawla', courseId: 'CRS-102', batch: 'WD-02', email: 'mohit.c@student.streamlinetech.edu', attendance: 75, subjects: ['SUB-WD101', 'SUB-WD102'] },
      { id: 'STU2026110', name: 'Lavanya Hegde', courseId: 'CRS-102', batch: 'WD-02', email: 'lavanya.h@student.streamlinetech.edu', attendance: 97, subjects: ['SUB-WD101', 'SUB-WD102'] },

      // Batch PY-01 (Python Programming - 10 students)
      { id: 'STU2026201', name: 'Tanvi Kapoor', courseId: 'CRS-104', batch: 'PY-01', email: 'tanvi.kapoor@student.streamlinetech.edu', attendance: 95, subjects: ['SUB-PY101', 'SUB-PY102'] },
      { id: 'STU2026202', name: 'Arjun Malhotra', courseId: 'CRS-104', batch: 'PY-01', email: 'arjun.m@student.streamlinetech.edu', attendance: 87, subjects: ['SUB-PY101', 'SUB-PY102'] },
      { id: 'STU2026203', name: 'Meera Krishnan', courseId: 'CRS-104', batch: 'PY-01', email: 'meera.k@student.streamlinetech.edu', attendance: 93, subjects: ['SUB-PY101', 'SUB-PY102'] },
      { id: 'STU2026204', name: 'Yash Bansal', courseId: 'CRS-104', batch: 'PY-01', email: 'yash.bansal@student.streamlinetech.edu', attendance: 85, subjects: ['SUB-PY101', 'SUB-PY102'] },
      { id: 'STU2026205', name: 'Aditi Saxena', courseId: 'CRS-104', batch: 'PY-01', email: 'aditi.s@student.streamlinetech.edu', attendance: 89, subjects: ['SUB-PY101', 'SUB-PY102'] },
      { id: 'STU2026206', name: 'Nikhil Bhatia', courseId: 'CRS-104', batch: 'PY-01', email: 'nikhil.b@student.streamlinetech.edu', attendance: 76, subjects: ['SUB-PY101', 'SUB-PY102'] },
      { id: 'STU2026207', name: 'Sanya Mirza', courseId: 'CRS-104', batch: 'PY-01', email: 'sanya.m@student.streamlinetech.edu', attendance: 92, subjects: ['SUB-PY101', 'SUB-PY102'] },
      { id: 'STU2026208', name: 'Harshit Pandey', courseId: 'CRS-104', batch: 'PY-01', email: 'harshit.p@student.streamlinetech.edu', attendance: 88, subjects: ['SUB-PY101', 'SUB-PY102'] },
      { id: 'STU2026209', name: 'Bhavna Sood', courseId: 'CRS-104', batch: 'PY-01', email: 'bhavna.s@student.streamlinetech.edu', attendance: 69, subjects: ['SUB-PY101', 'SUB-PY102'] },
      { id: 'STU2026210', name: 'Chirag Mehta', courseId: 'CRS-104', batch: 'PY-01', email: 'chirag.m@student.streamlinetech.edu', attendance: 90, subjects: ['SUB-PY101', 'SUB-PY102'] },

      // Batch FSD-01 (Full Stack Development - 10 students)
      { id: 'STU2026301', name: 'Anjali Menon', courseId: 'CRS-103', batch: 'FSD-01', email: 'anjali.menon@student.streamlinetech.edu', attendance: 97, subjects: ['SUB-FSD101', 'SUB-FSD102'] },
      { id: 'STU2026302', name: 'Raghavendra Singh', courseId: 'CRS-103', batch: 'FSD-01', email: 'raghav.singh@student.streamlinetech.edu', attendance: 90, subjects: ['SUB-FSD101', 'SUB-FSD102'] },
      { id: 'STU2026303', name: 'Zoya Khan', courseId: 'CRS-103', batch: 'FSD-01', email: 'zoya.khan@student.streamlinetech.edu', attendance: 86, subjects: ['SUB-FSD101', 'SUB-FSD102'] },
      { id: 'STU2026304', name: 'Pranav Gokhale', courseId: 'CRS-103', batch: 'FSD-01', email: 'pranav.g@student.streamlinetech.edu', attendance: 78, subjects: ['SUB-FSD101', 'SUB-FSD102'] },
      { id: 'STU2026305', name: 'Divya Subramanian', courseId: 'CRS-103', batch: 'FSD-01', email: 'divya.s@student.streamlinetech.edu', attendance: 95, subjects: ['SUB-FSD101', 'SUB-FSD102'] },
      { id: 'STU2026306', name: 'Omkar Sawant', courseId: 'CRS-103', batch: 'FSD-01', email: 'omkar.sawant@student.streamlinetech.edu', attendance: 83, subjects: ['SUB-FSD101', 'SUB-FSD102'] },
      { id: 'STU2026307', name: 'Kriti Sengupta', courseId: 'CRS-103', batch: 'FSD-01', email: 'kriti.s@student.streamlinetech.edu', attendance: 91, subjects: ['SUB-FSD101', 'SUB-FSD102'] },
      { id: 'STU2026308', name: 'Aryan Dwivedi', courseId: 'CRS-103', batch: 'FSD-01', email: 'aryan.d@student.streamlinetech.edu', attendance: 84, subjects: ['SUB-FSD101', 'SUB-FSD102'] },
      { id: 'STU2026309', name: 'Tushar Salunkhe', courseId: 'CRS-103', batch: 'FSD-01', email: 'tushar.s@student.streamlinetech.edu', attendance: 73, subjects: ['SUB-FSD101', 'SUB-FSD102'] },
      { id: 'STU2026310', name: 'Roshni Nambiar', courseId: 'CRS-103', batch: 'FSD-01', email: 'roshni.n@student.streamlinetech.edu', attendance: 94, subjects: ['SUB-FSD101', 'SUB-FSD102'] }
    ],

    lectures: [
      {
        id: 'LEC-101',
        courseId: 'CRS-101',
        subjectId: 'SUB-DS101',
        batch: 'DS-01',
        date: TODAY,
        time: '10:00 AM',
        mode: 'Classroom',
        location: 'Room B-204',
        topic: 'Exploratory Data Analysis & Hypothesis Testing',
        status: 'Scheduled'
      },
      {
        id: 'LEC-102',
        courseId: 'CRS-102',
        subjectId: 'SUB-WD101',
        batch: 'WD-02',
        date: TODAY,
        time: '12:00 PM',
        mode: 'Classroom',
        location: 'Lab 3',
        topic: 'Responsive Grid Layouts & Semantic HTML5',
        status: 'Completed'
      },
      {
        id: 'LEC-103',
        courseId: 'CRS-101',
        subjectId: 'SUB-DS102',
        batch: 'DS-01',
        date: TODAY,
        time: '02:00 PM',
        mode: 'Online',
        location: 'https://meet.streamlinetech.edu/ds01-python',
        topic: 'Python DataFrames & Vectorized Transformations',
        status: 'Scheduled'
      },
      {
        id: 'LEC-104',
        courseId: 'CRS-103',
        subjectId: 'SUB-FSD101',
        batch: 'FSD-01',
        date: '2026-12-10',
        time: '10:30 AM – 11:30 AM',
        mode: 'Classroom',
        location: 'Seminar Hall 1',
        topic: 'REST API Design & Session Security',
        status: 'Scheduled'
      },
      {
        id: 'LEC-105',
        courseId: 'CRS-104',
        subjectId: 'SUB-PY101',
        batch: 'PY-01',
        date: '2026-12-06',
        time: '10:30 AM – 11:30 AM',
        mode: 'Classroom',
        location: 'Lab 1',
        topic: 'Comprehensions, Generators & Decorators',
        status: 'Completed'
      }
    ],

    materials: [
      {
        id: 'MAT-201',
        courseId: 'CRS-101',
        subjectId: 'SUB-DS101',
        lectureId: 'LEC-101',
        title: 'Unit 4: Hypothesis Testing & Parametric Distributions',
        description: 'Lecture slides covering p-values, t-tests, chi-square tests, and sampling errors.',
        materialType: 'PDF',
        fileName: 'DS101_Unit4_HypothesisTesting.pdf',
        fileUrl: '/samples/DBMS_BCNF_Solved_Examples.pdf',
        fileType: 'PDF',
        fileSize: '2.4 MB',
        batches: ['DS-01'],
        status: 'Published',
        uploadedAt: '2026-12-01'
      },
      {
        id: 'MAT-202',
        courseId: 'CRS-103',
        subjectId: 'SUB-FSD101',
        lectureId: 'LEC-104',
        title: 'Full Stack REST & State Architecture Deck',
        description: 'Comparison slides for client-server workflows, caching, and API validation.',
        materialType: 'PPT',
        fileName: 'FSD101_Architecture_Deck.pptx',
        fileUrl: '/samples/Spring_Boot_REST_Slides.pptx',
        fileType: 'PPT',
        fileSize: '4.1 MB',
        batches: ['FSD-01'],
        status: 'Published',
        uploadedAt: '2026-12-03'
      },
      {
        id: 'MAT-203',
        courseId: 'CRS-102',
        subjectId: 'SUB-WD101',
        lectureId: 'LEC-102',
        title: 'Responsive CSS Grid & Accessibility Workbook',
        description: 'Step-by-step lab guide for semantic HTML5 forms and responsive layouts.',
        materialType: 'DOC/DOCX',
        fileName: 'WD101_Responsive_Workbook.docx',
        fileUrl: '/samples/React_Router_Lab_Manual.doc',
        fileType: 'DOC',
        fileSize: '860 KB',
        batches: ['WD-02'],
        status: 'Published',
        uploadedAt: '2026-12-05'
      },
      {
        id: 'MAT-204',
        courseId: 'CRS-101',
        subjectId: 'SUB-DS102',
        lectureId: 'LEC-103',
        title: 'Pandas Data Wrangling & Vectorization Guide',
        description: 'Hands-on notes covering DataFrames, indexing, GroupBy aggregations, and missing values.',
        materialType: 'Notes',
        fileName: 'Pandas_Data_Wrangling_Guide.docx',
        fileUrl: '/samples/Pandas_Data_Wrangling_Guide.docx',
        fileType: 'DOC',
        fileSize: '1.1 MB',
        batches: ['DS-01'],
        status: 'Published',
        uploadedAt: '2026-12-09'
      },
      {
        id: 'MAT-205',
        courseId: 'CRS-104',
        subjectId: 'SUB-PY101',
        lectureId: 'LEC-105',
        title: 'Python Decorators & Generators Workbook',
        description: 'Reference workbook with annotated examples of comprehensions, yield, and decorators.',
        materialType: 'Reference Material',
        fileName: 'Python_Decorators_Workbook.pdf',
        fileUrl: '/samples/Python_Decorators_Workbook.pdf',
        fileType: 'PDF',
        fileSize: '1.8 MB',
        batches: ['PY-01'],
        status: 'Published',
        uploadedAt: '2026-12-06'
      },
      {
        id: 'MAT-206',
        courseId: 'CRS-101',
        subjectId: 'SUB-DS102',
        lectureId: 'LEC-LIVE-102',
        title: 'Live Session Visualization Cheat Sheet (Draft)',
        description: 'Unpublished draft reference sheet prepared for the upcoming Pandas & Visualization live class.',
        materialType: 'Reference Material',
        fileName: 'Async_JS_Event_Loop.pdf',
        fileUrl: '/samples/Async_JS_Event_Loop.pdf',
        fileType: 'PDF',
        fileSize: '640 KB',
        batches: ['DS-01'],
        status: 'Draft',
        uploadedAt: '2026-12-22'
      }
    ],

    // Kept empty in Teacher Panel (Assignment Management removed from Teacher Panel);
    // retained structurally only so exam/assignment separation guards stay intact.
    assignments: [],

    erpExaminations: ERP_EXAMINATIONS_CATALOG,
    examinations: getAssignedExaminations(ERP_EXAMINATIONS_CATALOG, LOGGED_IN_TEACHER_ID),

    examAttendance: {
      'EXM-401': {
        STU2026001: { status: 'Submitted', startTime: '10:02 AM', submissionTime: '11:46 AM', answerNotes: 'Submitted all 5 sections.' },
        STU2026002: { status: 'Submitted', startTime: '10:01 AM', submissionTime: '11:52 AM', answerNotes: 'Submitted all 5 sections.' },
        STU2026003: { status: 'Submitted', startTime: '10:04 AM', submissionTime: '11:41 AM', answerNotes: 'Submitted.' },
        STU2026004: { status: 'Submitted', startTime: '10:03 AM', submissionTime: '11:55 AM', answerNotes: 'Submitted.' },
        STU2026005: { status: 'Submitted', startTime: '10:08 AM', submissionTime: '11:30 AM', answerNotes: 'Submitted.' },
        STU2026006: { status: 'Submitted', startTime: '10:00 AM', submissionTime: '11:49 AM', answerNotes: 'Submitted.' },
        STU2026007: { status: 'Absent', startTime: '', submissionTime: '', answerNotes: '' },
        STU2026008: { status: 'Absent', startTime: '', submissionTime: '', answerNotes: '' }
      },
      'EXM-402': {
        STU2026001: { status: 'Submitted', startTime: '02:01 PM', submissionTime: '03:48 PM', answerNotes: 'Notebook uploaded.' },
        STU2026002: { status: 'Submitted', startTime: '02:00 PM', submissionTime: '03:54 PM', answerNotes: 'Notebook uploaded.' },
        STU2026003: { status: 'Submitted', startTime: '02:05 PM', submissionTime: '03:40 PM', answerNotes: 'Notebook uploaded.' },
        STU2026004: { status: 'Submitted', startTime: '02:03 PM', submissionTime: '03:51 PM', answerNotes: 'Notebook uploaded.' },
        STU2026005: { status: 'Submitted', startTime: '02:10 PM', submissionTime: '03:57 PM', answerNotes: 'Notebook uploaded.' },
        STU2026006: { status: 'Submitted', startTime: '02:02 PM', submissionTime: '03:45 PM', answerNotes: 'Notebook uploaded.' },
        STU2026007: { status: 'Submitted', startTime: '02:04 PM', submissionTime: '03:52 PM', answerNotes: 'Notebook uploaded.' },
        STU2026008: { status: 'Absent', startTime: '', submissionTime: '', answerNotes: '' }
      },
      'EXM-411': {
        STU2026001: { status: 'Not Started', startTime: '', submissionTime: '', answerNotes: '' },
        STU2026002: { status: 'Submitted', startTime: '09:12 AM', submissionTime: '10:04 AM', answerNotes: 'Completed online unit test.' },
        STU2026003: { status: 'In Progress', startTime: '09:35 AM', submissionTime: '', answerNotes: '' },
        STU2026004: { status: 'Submitted', startTime: '09:15 AM', submissionTime: '10:18 AM', answerNotes: 'Completed online unit test.' },
        STU2026005: { status: 'Not Started', startTime: '', submissionTime: '', answerNotes: '' },
        STU2026006: { status: 'In Progress', startTime: '10:05 AM', submissionTime: '', answerNotes: '' },
        STU2026007: { status: 'Not Started', startTime: '', submissionTime: '', answerNotes: '' },
        STU2026008: { status: 'Not Started', startTime: '', submissionTime: '', answerNotes: '' }
      },
      'EXM-403': {
        STU2026101: { status: 'Submitted', startTime: '10:01 AM', submissionTime: '11:22 AM', answerNotes: 'Submitted.' },
        STU2026102: { status: 'Submitted', startTime: '10:02 AM', submissionTime: '11:18 AM', answerNotes: 'Submitted.' },
        STU2026103: { status: 'Submitted', startTime: '10:04 AM', submissionTime: '11:25 AM', answerNotes: 'Submitted.' },
        STU2026104: { status: 'Submitted', startTime: '10:06 AM', submissionTime: '11:15 AM', answerNotes: 'Submitted.' },
        STU2026105: { status: 'Submitted', startTime: '10:03 AM', submissionTime: '11:20 AM', answerNotes: 'Submitted.' },
        STU2026106: { status: 'Submitted', startTime: '10:00 AM', submissionTime: '11:26 AM', answerNotes: 'Submitted.' },
        STU2026107: { status: 'Absent', startTime: '', submissionTime: '', answerNotes: '' },
        STU2026108: { status: 'Submitted', startTime: '10:05 AM', submissionTime: '11:28 AM', answerNotes: 'Submitted.' }
      },
      'EXM-404': {
        STU2026101: { status: 'Submitted', startTime: '02:01 PM', submissionTime: '03:20 PM', answerNotes: 'Submitted.' },
        STU2026102: { status: 'Submitted', startTime: '02:00 PM', submissionTime: '03:25 PM', answerNotes: 'Submitted.' },
        STU2026103: { status: 'Submitted', startTime: '02:02 PM', submissionTime: '03:18 PM', answerNotes: 'Submitted.' },
        STU2026104: { status: 'Submitted', startTime: '02:05 PM', submissionTime: '03:22 PM', answerNotes: 'Submitted.' },
        STU2026105: { status: 'Submitted', startTime: '02:04 PM', submissionTime: '03:15 PM', answerNotes: 'Submitted.' },
        STU2026106: { status: 'Submitted', startTime: '02:01 PM', submissionTime: '03:28 PM', answerNotes: 'Submitted.' },
        STU2026107: { status: 'Submitted', startTime: '02:03 PM', submissionTime: '03:24 PM', answerNotes: 'Submitted.' },
        STU2026108: { status: 'Submitted', startTime: '02:00 PM', submissionTime: '03:29 PM', answerNotes: 'Submitted.' }
      },
      'EXM-405': {
        STU2026301: { status: 'Submitted', startTime: '10:00 AM', submissionTime: '12:50 PM', answerNotes: 'Submitted.' },
        STU2026302: { status: 'Submitted', startTime: '10:02 AM', submissionTime: '12:45 PM', answerNotes: 'Submitted.' },
        STU2026303: { status: 'Submitted', startTime: '10:01 AM', submissionTime: '12:52 PM', answerNotes: 'Submitted.' },
        STU2026304: { status: 'Submitted', startTime: '10:05 AM', submissionTime: '12:40 PM', answerNotes: 'Submitted.' },
        STU2026305: { status: 'Submitted', startTime: '10:00 AM', submissionTime: '12:55 PM', answerNotes: 'Submitted.' },
        STU2026306: { status: 'Submitted', startTime: '10:04 AM', submissionTime: '12:48 PM', answerNotes: 'Submitted.' },
        STU2026307: { status: 'Submitted', startTime: '10:03 AM', submissionTime: '12:54 PM', answerNotes: 'Submitted.' },
        STU2026308: { status: 'Absent', startTime: '', submissionTime: '', answerNotes: '' }
      },
      'EXM-406': {
        STU2026201: { status: 'Submitted', startTime: '11:01 AM', submissionTime: '12:20 PM', answerNotes: 'Submitted.' },
        STU2026202: { status: 'Submitted', startTime: '11:02 AM', submissionTime: '12:22 PM', answerNotes: 'Submitted.' },
        STU2026203: { status: 'Submitted', startTime: '11:00 AM', submissionTime: '12:25 PM', answerNotes: 'Submitted.' },
        STU2026204: { status: 'Submitted', startTime: '11:03 AM', submissionTime: '12:18 PM', answerNotes: 'Submitted.' },
        STU2026205: { status: 'Submitted', startTime: '11:04 AM', submissionTime: '12:24 PM', answerNotes: 'Submitted.' },
        STU2026206: { status: 'Submitted', startTime: '11:05 AM', submissionTime: '12:15 PM', answerNotes: 'Submitted.' },
        STU2026207: { status: 'Submitted', startTime: '11:01 AM', submissionTime: '12:26 PM', answerNotes: 'Submitted.' },
        STU2026208: { status: 'Absent', startTime: '', submissionTime: '', answerNotes: '' }
      }
    },

    adminNotifications: [
      {
        id: 'ANOTIF-1',
        title: 'New Examination Approval Request (WD101)',
        message: 'Dr. Ananya Sharma submitted Web Development – Responsive UI Practical for approval.',
        time: '1 hour ago',
        read: false
      },
      {
        id: 'ANOTIF-2',
        title: 'Result Verification Pending (WD102)',
        message: 'Dr. Ananya Sharma submitted marks for Web Development – JavaScript Examination.',
        time: 'Yesterday',
        read: false
      }
    ],

    examResults: {
      'EXM-401': [
        { studentId: 'STU2026001', marks: 46, remarks: 'Excellent exploratory analysis and hypothesis framing.' },
        { studentId: 'STU2026002', marks: 43, remarks: 'Strong statistical calculations.' },
        { studentId: 'STU2026003', marks: 36, remarks: 'Good conceptual clarity.' },
        { studentId: 'STU2026004', marks: 31, remarks: 'Consistent; review confidence intervals.' },
        { studentId: 'STU2026005', marks: 17, remarks: 'Below passing threshold; recommended for tutorial.' },
        { studentId: 'STU2026006', marks: 40, remarks: 'Well-structured answers.' }
      ],
      'EXM-402': [
        { studentId: 'STU2026001', marks: 45, remarks: 'Clean NumPy/Pandas implementation.' },
        { studentId: 'STU2026002', marks: 47, remarks: 'Outstanding visualization pipeline.' },
        { studentId: 'STU2026003', marks: 34, remarks: 'Good practical execution.' },
        { studentId: 'STU2026004', marks: 38, remarks: 'Well-documented notebook.' },
        { studentId: 'STU2026005', marks: 18, remarks: 'Verify edge-case handling in practical rubric.' },
        { studentId: 'STU2026006', marks: 41, remarks: 'Solid data cleaning script.' },
        { studentId: 'STU2026007', marks: 29, remarks: 'Satisfactory output.' }
      ],
      'EXM-403': [
        { studentId: 'STU2026101', marks: 37, remarks: 'Clean semantic markup and responsive layout.' },
        { studentId: 'STU2026102', marks: 32, remarks: 'Good CSS Grid structure.' },
        { studentId: 'STU2026103', marks: 35, remarks: 'Consistent performance.' },
        { studentId: 'STU2026104', marks: 14, remarks: 'Needs extra practice on responsive breakpoints.' },
        { studentId: 'STU2026105', marks: 25, remarks: 'Good attempt; improve form accessibility.' }
      ],
      'EXM-404': [
        { studentId: 'STU2026101', marks: 46, remarks: 'Strong async/await and error handling.' },
        { studentId: 'STU2026102', marks: 41, remarks: 'Clean DOM event architecture.' },
        { studentId: 'STU2026103', marks: 38, remarks: 'Good validation coverage.' },
        { studentId: 'STU2026104', marks: 24, remarks: 'Passed; revise promise chaining.' },
        { studentId: 'STU2026105', marks: 18, remarks: 'Needs remedial practice in JS closures.' },
        { studentId: 'STU2026106', marks: 44, remarks: 'Well-organized modular script.' },
        { studentId: 'STU2026107', marks: 35, remarks: 'Good test accuracy.' },
        { studentId: 'STU2026108', marks: 47, remarks: 'Top performer in batch.' }
      ],
      'EXM-405': [
        { studentId: 'STU2026301', marks: 92, remarks: 'Production-grade full stack capstone.' },
        { studentId: 'STU2026302', marks: 81, remarks: 'Solid API security and schema design.' },
        { studentId: 'STU2026303', marks: 74, remarks: 'Good frontend-backend integration.' },
        { studentId: 'STU2026304', marks: 35, remarks: 'Incomplete backend validation module.' },
        { studentId: 'STU2026305', marks: 88, remarks: 'Strong automated test coverage.' },
        { studentId: 'STU2026306', marks: 66, remarks: 'Meets all functional criteria.' },
        { studentId: 'STU2026307', marks: 79, remarks: 'Clean architecture and documentation.' }
      ],
      'EXM-406': [
        { studentId: 'STU2026201', marks: 46, remarks: 'Outstanding problem solving.' },
        { studentId: 'STU2026202', marks: 39, remarks: 'Good grasp of data structures.' },
        { studentId: 'STU2026203', marks: 48, remarks: 'Top performer in batch.' },
        { studentId: 'STU2026204', marks: 41, remarks: 'Very clean code structure.' },
        { studentId: 'STU2026205', marks: 34, remarks: 'Good accuracy.' },
        { studentId: 'STU2026206', marks: 16, remarks: 'Failed; revise recursion and file I/O.' },
        { studentId: 'STU2026207', marks: 43, remarks: 'Strong modular functions.' }
      ]
    },

    // Demo certificate recommendations across all courses, faculty, batches, and statuses
    certificates: [
      {
        id: 'CERT-501',
        studentId: 'STU2026203',
        courseId: 'CRS-104',
        subjectId: 'SUB-PY101',
        teacherId: 'TCH-2026-0412',
        teacherName: 'Dr. Ananya Sharma',
        certificateType: 'Academic Merit Certificate',
        remarks: 'Scored 96% in Unit Evaluation I with 93% attendance in Python Programming.',
        requestedAt: '2026-11-25',
        status: 'Issued',
        certificateNumber: 'SLT-2026-PY-019',
        issuedAt: '2026-11-28',
        issuedBy: 'Dr. Arvind Kulkarni',
        authorizedSignatory: 'Dr. Arvind Kulkarni',
        institutionName: 'StreamLine Tech Institute of Technology',
        academicSession: '2026–27'
      },
      {
        id: 'CERT-502',
        studentId: 'STU2026002',
        courseId: 'CRS-101',
        subjectId: 'SUB-DS101',
        teacherId: 'TCH-2026-0412',
        teacherName: 'Dr. Ananya Sharma',
        certificateType: 'Subject Excellence Certificate',
        remarks: 'Consistent top score across Data Science EDA assignments and 96% attendance.',
        requestedAt: '2026-12-05',
        status: 'Pending Admin Approval',
        certificateNumber: ''
      },
      {
        id: 'CERT-503',
        studentId: 'STU2026101',
        courseId: 'CRS-102',
        subjectId: 'SUB-WD101',
        teacherId: 'TCH-2026-0412',
        teacherName: 'Dr. Ananya Sharma',
        certificateType: 'Course Completion Certificate',
        remarks: 'Completed all responsive web design labs and practical evaluations with 94% attendance.',
        requestedAt: '2026-12-06',
        status: 'Approved',
        certificateNumber: '',
        adminRemarks: 'Verified by Examination Cell; ready for certificate generation.'
      },
      {
        id: 'CERT-504',
        studentId: 'STU2026005',
        courseId: 'CRS-101',
        subjectId: 'SUB-DS101',
        teacherId: 'TCH-2026-0412',
        teacherName: 'Dr. Ananya Sharma',
        certificateType: 'Academic Merit Certificate',
        remarks: 'Recommended based on lab participation.',
        requestedAt: '2026-12-03',
        status: 'Rejected',
        certificateNumber: '',
        adminRemarks: 'Attendance (74%) and mid-semester score fall below the 80% merit requirement.'
      },
      {
        id: 'CERT-505',
        studentId: 'STU2026001',
        courseId: 'CRS-101',
        subjectId: 'SUB-DS102',
        teacherId: 'TCH-2026-0412',
        teacherName: 'Dr. Ananya Sharma',
        certificateType: 'Practical Project Distinction',
        remarks: 'Delivered exemplary Python cohort pipeline and achieved 90% in DS102 practicals.',
        requestedAt: '2026-11-30',
        status: 'Issued',
        certificateNumber: 'SLT-2026-DS-011',
        issuedAt: '2026-12-02',
        issuedBy: 'Dr. Arvind Kulkarni',
        authorizedSignatory: 'Dr. Arvind Kulkarni',
        institutionName: 'StreamLine Tech Institute of Technology',
        academicSession: '2026–27'
      },
      {
        id: 'CERT-506',
        studentId: 'STU2026301',
        courseId: 'CRS-103',
        subjectId: 'SUB-FSD101',
        teacherId: 'TCH-2026-0412',
        teacherName: 'Dr. Ananya Sharma',
        certificateType: 'Academic Merit Certificate',
        remarks: 'Highest capstone API architecture grade (95%) with 97% session attendance.',
        requestedAt: '2026-12-01',
        status: 'Issued',
        certificateNumber: 'SLT-2026-FSD-004',
        issuedAt: '2026-12-04',
        issuedBy: 'Dr. Arvind Kulkarni',
        authorizedSignatory: 'Dr. Arvind Kulkarni',
        institutionName: 'StreamLine Tech Institute of Technology',
        academicSession: '2026–27'
      },
      {
        id: 'CERT-507',
        studentId: 'STU2026008',
        courseId: 'CRS-101',
        subjectId: 'SUB-DS101',
        teacherId: 'TCH-2026-0412',
        teacherName: 'Dr. Ananya Sharma',
        certificateType: 'Subject Excellence Certificate',
        remarks: 'Ranked top 3 in DS101 mid-semester hypothesis modeling assessment.',
        requestedAt: '2026-12-07',
        status: 'Certificate Generated',
        certificateNumber: 'SLT-2026-DS101-0507',
        adminRemarks: 'Draft PDF generated; pending final issuance check.'
      },
      {
        id: 'CERT-508',
        studentId: 'STU2026201',
        courseId: 'CRS-104',
        subjectId: 'SUB-PY102',
        teacherId: 'TCH-2026-0412',
        teacherName: 'Dr. Ananya Sharma',
        certificateType: 'Subject Excellence Certificate',
        remarks: 'Built automated unit-testing suite and scored 95% attendance in PY-01.',
        requestedAt: '2026-12-07',
        status: 'Certificate Generated',
        certificateNumber: 'SLT-2026-PY102-0508',
        adminRemarks: 'Certificate PDF prepared for Admin release.'
      },
      {
        id: 'CERT-509',
        studentId: 'STU2026108',
        courseId: 'CRS-102',
        subjectId: 'SUB-WD102',
        teacherId: 'TCH-2026-0412',
        teacherName: 'Dr. Ananya Sharma',
        certificateType: 'Practical Project Distinction',
        remarks: 'Outstanding accessible JavaScript DOM project and 93% attendance.',
        requestedAt: '2026-12-08',
        status: 'Pending Admin Approval',
        certificateNumber: ''
      },
      {
        id: 'CERT-510',
        studentId: 'STU2026305',
        courseId: 'CRS-103',
        subjectId: 'SUB-FSD102',
        teacherId: 'TCH-2026-0412',
        teacherName: 'Dr. Ananya Sharma',
        certificateType: 'Course Completion Certificate',
        remarks: 'Completed full backend deployment lab series with 95% attendance.',
        requestedAt: '2026-12-08',
        status: 'Approved',
        certificateNumber: '',
        adminRemarks: 'Approved for Course Completion Certificate generation.'
      },
      {
        id: 'CERT-511',
        studentId: 'STU2026206',
        courseId: 'CRS-104',
        subjectId: 'SUB-PY101',
        teacherId: 'TCH-2026-0412',
        teacherName: 'Dr. Ananya Sharma',
        certificateType: 'Course Completion Certificate',
        remarks: 'Submitted practical workbook late; attendance at 76%.',
        requestedAt: '2026-12-04',
        status: 'Rejected',
        certificateNumber: '',
        adminRemarks: 'Attendance below 80% minimum eligibility requirement.'
      },
      {
        id: 'CERT-512',
        studentId: 'STU2026501',
        courseId: 'CRS-105',
        subjectId: 'SUB-JAVA101',
        teacherId: 'TCH-2026-0218',
        teacherName: 'Prof. Meenakshi Iyer',
        certificateType: 'Academic Merit Certificate',
        remarks: 'Top rank in Core Java OOP practicals with 93% attendance in JAVA-01.',
        requestedAt: '2026-11-29',
        status: 'Issued',
        certificateNumber: 'SLT-2026-JAVA-008',
        issuedAt: '2026-12-03',
        issuedBy: 'Dr. Arvind Kulkarni',
        authorizedSignatory: 'Dr. Arvind Kulkarni',
        institutionName: 'StreamLine Tech Institute of Technology',
        academicSession: '2026–27'
      },
      {
        id: 'CERT-513',
        studentId: 'STU2026503',
        courseId: 'CRS-105',
        subjectId: 'SUB-JAVA102',
        teacherId: 'TCH-2026-0218',
        teacherName: 'Prof. Meenakshi Iyer',
        certificateType: 'Subject Excellence Certificate',
        remarks: 'Demonstrated mastery in Java Streams and JDBC database connectivity (95% attendance).',
        requestedAt: '2026-12-06',
        status: 'Pending Admin Approval',
        certificateNumber: ''
      },
      {
        id: 'CERT-514',
        studentId: 'STU2026504',
        courseId: 'CRS-105',
        subjectId: 'SUB-JAVA101',
        teacherId: 'TCH-2026-0218',
        teacherName: 'Prof. Meenakshi Iyer',
        certificateType: 'Course Completion Certificate',
        remarks: 'Completed all enterprise OOP design assessments with 89% attendance.',
        requestedAt: '2026-12-07',
        status: 'Approved',
        certificateNumber: '',
        adminRemarks: 'Eligible and approved for certificate generation.'
      },
      {
        id: 'CERT-515',
        studentId: 'STU2026602',
        courseId: 'CRS-106',
        subjectId: 'SUB-AIML101',
        teacherId: 'TCH-2026-0309',
        teacherName: 'Prof. Vikram Deshmukh',
        certificateType: 'Academic Merit Certificate',
        remarks: 'Achieved 96% attendance and highest F1-score in supervised ML benchmark.',
        requestedAt: '2026-12-05',
        status: 'Certificate Generated',
        certificateNumber: 'SLT-2026-AIML101-0515',
        adminRemarks: 'Generated certificate preview awaiting final sign-off.'
      },
      {
        id: 'CERT-516',
        studentId: 'STU2026601',
        courseId: 'CRS-106',
        subjectId: 'SUB-AIML102',
        teacherId: 'TCH-2026-0309',
        teacherName: 'Prof. Vikram Deshmukh',
        certificateType: 'Practical Project Distinction',
        remarks: 'Delivered end-to-end neural network evaluation pipeline with 91% attendance.',
        requestedAt: '2026-12-08',
        status: 'Pending Admin Approval',
        certificateNumber: ''
      },
      {
        id: 'CERT-517',
        studentId: 'STU2026701',
        courseId: 'CRS-107',
        subjectId: 'SUB-CS101',
        teacherId: 'TCH-2026-0514',
        teacherName: 'Dr. Rajesh Nair',
        certificateType: 'Subject Excellence Certificate',
        remarks: 'Ranked 1st in Cryptography & Network Security lab audit (90% attendance).',
        requestedAt: '2026-12-07',
        status: 'Pending Admin Approval',
        certificateNumber: ''
      },
      {
        id: 'CERT-518',
        studentId: 'STU2026703',
        courseId: 'CRS-107',
        subjectId: 'SUB-CS102',
        teacherId: 'TCH-2026-0514',
        teacherName: 'Dr. Rajesh Nair',
        certificateType: 'Course Completion Certificate',
        remarks: 'Submitted OWASP assessment report.',
        requestedAt: '2026-12-02',
        status: 'Rejected',
        certificateNumber: '',
        adminRemarks: 'Attendance recorded at 72%; minimum 80% required for certification.'
      },
      {
        id: 'CERT-519',
        studentId: 'STU2026801',
        courseId: 'CRS-108',
        subjectId: 'SUB-CL401',
        teacherId: 'TCH-2026-0309',
        teacherName: 'Prof. Vikram Deshmukh',
        certificateType: 'Course Completion Certificate',
        remarks: 'Successfully deployed multi-container cloud cluster with 92% attendance.',
        requestedAt: '2026-11-27',
        status: 'Issued',
        certificateNumber: 'SLT-2026-CLD-014',
        issuedAt: '2026-12-01',
        issuedBy: 'Dr. Arvind Kulkarni',
        authorizedSignatory: 'Dr. Arvind Kulkarni',
        institutionName: 'StreamLine Tech Institute of Technology',
        academicSession: '2026–27'
      },
      {
        id: 'CERT-520',
        studentId: 'STU2026803',
        courseId: 'CRS-108',
        subjectId: 'SUB-CL402',
        teacherId: 'TCH-2026-0309',
        teacherName: 'Prof. Vikram Deshmukh',
        certificateType: 'Subject Excellence Certificate',
        remarks: 'Built automated CI/CD Kubernetes workflow with 94% attendance.',
        requestedAt: '2026-12-06',
        status: 'Approved',
        certificateNumber: '',
        adminRemarks: 'Verified by Admin; ready to generate PDF.'
      },
      {
        id: 'CERT-521',
        studentId: 'STU2026951',
        courseId: 'CRS-109',
        subjectId: 'SUB-MB301',
        teacherId: 'TCH-2026-0218',
        teacherName: 'Prof. Meenakshi Iyer',
        certificateType: 'Practical Project Distinction',
        remarks: 'Built responsive offline-first mobile application (91% attendance).',
        requestedAt: '2026-12-09',
        status: 'Pending Admin Approval',
        certificateNumber: ''
      },
      {
        id: 'CERT-522',
        studentId: 'STU2026962',
        courseId: 'CRS-110',
        subjectId: 'SUB-UX101',
        teacherId: 'TCH-2026-0602',
        teacherName: 'Ms. Kavya Kulkarni',
        certificateType: 'Academic Merit Certificate',
        remarks: 'Recommended after mid-term wireframe critique.',
        requestedAt: '2026-12-01',
        status: 'Rejected',
        certificateNumber: '',
        adminRemarks: 'Student attendance (75%) does not satisfy certification threshold.'
      },
      {
        id: 'CERT-523',
        studentId: 'STU2026901',
        courseId: 'CRS-112',
        subjectId: 'SUB-DB101',
        teacherId: 'TCH-2026-0514',
        teacherName: 'Dr. Rajesh Nair',
        certificateType: 'Subject Excellence Certificate',
        remarks: 'Zero-defect SQL indexing & ACID transaction benchmark (94% attendance).',
        requestedAt: '2026-11-26',
        status: 'Issued',
        certificateNumber: 'SLT-2026-DB-022',
        issuedAt: '2026-11-30',
        issuedBy: 'Dr. Arvind Kulkarni',
        authorizedSignatory: 'Dr. Arvind Kulkarni',
        institutionName: 'StreamLine Tech Institute of Technology',
        academicSession: '2026–27'
      },
      {
        id: 'CERT-524',
        studentId: 'STU2026110',
        courseId: 'CRS-102',
        subjectId: 'SUB-WD102',
        teacherId: 'TCH-2026-0412',
        teacherName: 'Dr. Ananya Sharma',
        certificateType: 'Subject Excellence Certificate',
        remarks: 'Achieved 97% attendance and highest DOM scripting lab average in WD-02.',
        requestedAt: '2026-12-09',
        status: 'Pending Admin Approval',
        certificateNumber: ''
      }
    ],

    notifications: [
      {
        id: 'NOTIF-2',
        category: 'Examination Update',
        title: 'Admin updated examination schedule.',
        message: 'Mid-Semester Theory Examination hall allocation confirmed for Batch DS-01.',
        time: '3 hours ago',
        read: false
      },
      {
        id: 'NOTIF-3',
        category: 'Admin Announcement',
        title: 'New batch assigned.',
        message: 'Batch FSD-01 (Full Stack Development) has been synced to your faculty timetable.',
        time: 'Yesterday',
        read: true
      }
    ]
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getExamWindow(exam) {
    const startStr = `${exam.date}T${exam.startTime || '09:00'}:00`;
    const endStr = `${exam.date}T${exam.endTime || '23:59'}:00`;
    const start = new Date(startStr);
    const end = new Date(endStr);
    return { start, end };
  }

  function formatCountdown(ms) {
    const totalMinutes = Math.max(1, Math.floor(ms / 60000));
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const mins = totalMinutes % 60;
    const parts = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0 || days > 0) parts.push(`${hours}h`);
    parts.push(`${mins}m`);
    return parts.join(' ');
  }

  function getExamPhase(exam, studentId) {
    if (!exam || exam.approvalStatus !== 'Approved') {
      return { phase: 'Unavailable', countdown: '', canAttempt: false };
    }
    const now = new Date();
    const { start, end } = getExamWindow(exam);
    const retestAuthorized =
      Array.isArray(exam.retestStudents) && exam.retestStudents.includes(studentId);

    if (now < start) {
      return {
        phase: 'Upcoming',
        countdown: formatCountdown(start - now),
        canAttempt: false
      };
    }
    if (now <= end) {
      return {
        phase: 'Live',
        countdown: '',
        canAttempt: true
      };
    }
    return {
      phase: retestAuthorized ? 'Retest Authorized' : 'Ended',
      countdown: '',
      canAttempt: retestAuthorized
    };
  }

  /**
   * Enforces strict structural separation between Examination Management (`moduleType: 'exam'`)
   * and Assignment Management (`moduleType: 'assignment'`).
   *
   * - Never overwrites an assignment-classified record to an examination.
   * - Moves any misclassified assignment record found in `erpExaminations` into `assignments`
   *   (deduplicated by ID) and removes any stray entries from `examResults` / `examAttendance`.
   * - Stamps canonical `moduleType`, `assessmentType`, `entityType`, `sourceModule`,
   *   and `isAssignment` fields on both collections.
   */
  function enforceModuleSeparation(state) {
    if (!state || typeof state !== 'object') return state;
    if (!Array.isArray(state.assignments)) state.assignments = [];
    if (!Array.isArray(state.erpExaminations)) state.erpExaminations = [];

    const existingAssignmentIds = new Set(
      state.assignments
        .map((a) => String(a?.id || '').trim().toUpperCase())
        .filter(Boolean)
    );

    const quarantinedIds = new Set();
    const cleanExams = [];
    state.erpExaminations.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const id = String(item.id || '').trim().toUpperCase();
      if (isAssignmentRecord(item, existingAssignmentIds)) {
        if (id) {
          quarantinedIds.add(id);
          if (!existingAssignmentIds.has(id)) {
            existingAssignmentIds.add(id);
            state.assignments.push({
              ...item,
              moduleType: 'assignment',
              assessmentType: 'assignment',
              entityType: 'assignment',
              sourceModule: 'assignment_management',
              isAssignment: true
            });
          }
        }
        return;
      }
      item.moduleType = 'exam';
      item.assessmentType = 'online_exam';
      item.entityType = 'examination';
      item.sourceModule = 'examination_management';
      item.isAssignment = false;
      if (!item.mode && Array.isArray(item.questions) && item.questions.length > 0) {
        item.mode = 'Online';
      }
      cleanExams.push(item);
    });
    state.erpExaminations = cleanExams;

    state.assignments.forEach((asg) => {
      if (!asg || typeof asg !== 'object') return;
      asg.moduleType = 'assignment';
      asg.assessmentType = 'assignment';
      asg.entityType = 'assignment';
      asg.sourceModule = 'assignment_management';
      asg.isAssignment = true;
    });

    // Ensure assignment IDs can never pollute examResults or examAttendance
    const blockedKeys = new Set([...existingAssignmentIds, ...quarantinedIds]);
    if (state.examResults && typeof state.examResults === 'object') {
      Object.keys(state.examResults).forEach((key) => {
        const norm = String(key || '').trim().toUpperCase();
        if (norm.startsWith('ASG-') || blockedKeys.has(norm)) {
          delete state.examResults[key];
        }
      });
    }
    if (state.examAttendance && typeof state.examAttendance === 'object') {
      Object.keys(state.examAttendance).forEach((key) => {
        const norm = String(key || '').trim().toUpperCase();
        if (norm.startsWith('ASG-') || blockedKeys.has(norm)) {
          delete state.examAttendance[key];
        }
      });
    }

    return state;
  }

  function syncExaminationLifecycle(state) {
    enforceModuleSeparation(state);
    if (!state.examAttendance) state.examAttendance = {};
    if (!Array.isArray(state.adminNotifications)) state.adminNotifications = [];
    const now = new Date();

    (state.erpExaminations || []).forEach((exam) => {
      if (exam.moduleType !== 'exam' || exam.approvalStatus !== 'Approved') return;

      const batchStudents = (state.students || []).filter(
        (s) => s.courseId === exam.courseId && s.batch === exam.batch
      );
      if (!state.examAttendance[exam.id]) state.examAttendance[exam.id] = {};
      const attMap = state.examAttendance[exam.id];

      const { end } = getExamWindow(exam);
      const isEnded = !Number.isNaN(end.getTime()) && now > end;
      if (isEnded && exam.status === 'Scheduled') {
        exam.status = 'Completed';
      }

      batchStudents.forEach((stu) => {
        if (!attMap[stu.id]) {
          attMap[stu.id] = {
            status: 'Not Started',
            startTime: '',
            submissionTime: '',
            answerNotes: ''
          };
        }
        const retestAuthorized =
          Array.isArray(exam.retestStudents) && exam.retestStudents.includes(stu.id);
        if (isEnded && !retestAuthorized && attMap[stu.id].status === 'Not Started') {
          attMap[stu.id].status = 'Absent';
        }
      });
    });
    return state;
  }

  function hydrateDemoOnlineSubmissions(state) {
    // Seed realistic online responses for EXM-411 submitted demo students ONLY when
    // no `answers` map exists yet, so live objective auto-grading and manual descriptive
    // evaluation (with reference/model answers) work immediately without overwriting real submissions.
    const att411 = state.examAttendance?.['EXM-411'];
    if (!att411) return;

    const demoAnswersByStudent = {
      STU2026002: {
        answers: {
          'exm411-q1': 'Median',
          'exm411-q2': 'Right-skewed (positively skewed)',
          'exm411-q3': ['Customer city', 'Order status (Pending/Shipped)', 'Payment method'],
          'exm411-q4': 'True',
          'exm411-q5': 'deviation',
          'exm411-q6': 'Random sampling ensures every individual in the population has an equal chance of being chosen. This prevents over-representing one convenient subgroup and keeps the sample mean closer to the true population metric.'
        }
      },
      STU2026004: {
        answers: {
          'exm411-q1': 'Mean',
          'exm411-q2': 'Right-skewed (positively skewed)',
          'exm411-q3': ['Customer city', 'Order status (Pending/Shipped)'],
          'exm411-q4': 'True',
          'exm411-q5': '',
          'exm411-q6': 'When we pick randomly, bias goes down because we are not selecting only easy-to-reach respondents, so findings generalize more reliably.'
        }
      }
    };

    Object.entries(demoAnswersByStudent).forEach(([stuId, payload]) => {
      const rec = att411[stuId];
      if (rec && rec.status === 'Submitted' && !rec.answers) {
        rec.answers = payload.answers;
      }
    });
  }

  function hydrateTeacherScope(state) {
    hydrateDemoExamQuestions(state);
    hydrateDemoOnlineSubmissions(state);
    hydrateDemoSessionsAndVivas(state);
    enforceModuleSeparation(state);
    // Strip stale cached assignment & certificate tasks/notifications from Teacher Panel state
    if (Array.isArray(state.dashboard?.pendingTasks)) {
      state.dashboard.pendingTasks = state.dashboard.pendingTasks.filter(
        (task) => task?.section !== 'assignments' && task?.section !== 'certificates'
      );
    }
    if (state.dashboard?.summary && 'pendingAssignments' in state.dashboard.summary) {
      delete state.dashboard.summary.pendingAssignments;
    }
    if (Array.isArray(state.notifications)) {
      state.notifications = state.notifications.filter((n) => {
        if (n?.targetSection === 'doubts') return true;
        if (n?.targetSection === 'assignments' || n?.targetSection === 'certificates') {
          return false;
        }
        return !/assignment|certificate/i.test(`${n?.title || ''} ${n?.message || ''}`);
      });
    }
    const teacherId = state.teacher?.erpId || LOGGED_IN_TEACHER_ID;
    if (Array.isArray(state.erpCourses)) {
      state.courses = getAssignedCourses(state.erpCourses, teacherId);
      state.subjects = buildAssignedSubjects(state.erpCourses, teacherId);
    }
    syncExaminationLifecycle(state);
    if (Array.isArray(state.erpExaminations)) {
      state.examinations = getAssignedExaminations(state.erpExaminations, teacherId);
    }
    return state;
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return hydrateTeacherScope(JSON.parse(saved));
      }
    } catch {
      // Ignore storage access errors
    }
    return hydrateTeacherScope(clone(INITIAL_DATA));
  }

  function saveState(state) {
    try {
      enforceModuleSeparation(state);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota/restriction errors
    }
  }

  function resetDemoState() {
    const fresh = hydrateTeacherScope(clone(INITIAL_DATA));
    saveState(fresh);
    return fresh;
  }

  const SAMPLE_TEACHER_ACCOUNT_INFO = {
    accountStatus: 'Active',
    erpConnectionStatus: 'Connected & Synchronized',
    lastLoginAt: '09 Dec 2026, 09:12 AM (ERP SSO)',
    dataSource: 'sample'
  };

  function formatSsoTimestamp(rawTimestamp) {
    const val = String(rawTimestamp || '').trim();
    if (!val) return SAMPLE_TEACHER_ACCOUNT_INFO.lastLoginAt;
    return val.includes('(ERP SSO)') ? val : `${val} (ERP SSO)`;
  }

  function getTeacherAccountInfo(state) {
    const runtimeAccount =
      typeof window !== 'undefined' &&
      window.STREAMLINE_ERP_CONFIG &&
      window.STREAMLINE_ERP_CONFIG.teacherAccount
        ? window.STREAMLINE_ERP_CONFIG.teacherAccount
        : null;
    const liveData = runtimeAccount || state?.erpTeacherAccount || null;
    if (liveData) {
      return {
        accountStatus: liveData.accountStatus || 'Active',
        erpConnectionStatus:
          liveData.erpConnectionStatus || 'Connected & Synchronized',
        lastLoginAt: formatSsoTimestamp(liveData.lastLoginAt),
        dataSource: 'erp'
      };
    }
    return { ...SAMPLE_TEACHER_ACCOUNT_INFO };
  }

  async function fetchTeacherAccountInfo(state) {
    const fallback = getTeacherAccountInfo(state);
    if (fallback.dataSource === 'erp') return fallback;

    const endpoint =
      (typeof window !== 'undefined' &&
        window.STREAMLINE_ERP_CONFIG &&
        window.STREAMLINE_ERP_CONFIG.teacherProfileEndpoint) ||
      TeacherERPService.endpoints.profile;

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
        signal: controller.signal
      });
      clearTimeout(timer);

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || !contentType.includes('application/json')) {
        return fallback;
      }
      const data = await response.json();
      if (!data || typeof data !== 'object') return fallback;

      return {
        accountStatus:
          data.accountStatus || data.status || fallback.accountStatus,
        erpConnectionStatus:
          data.erpConnectionStatus || fallback.erpConnectionStatus,
        lastLoginAt: formatSsoTimestamp(
          data.lastLoginAt || data.lastLogin || fallback.lastLoginAt
        ),
        dataSource: 'erp'
      };
    } catch {
      return fallback;
    }
  }

  const TeacherERPService = {
    endpoints: {
      dashboard: '/api/erp/teacher/dashboard',
      courses: '/api/erp/teacher/courses',
      profile: '/api/erp/teacher/profile',
      lectures: '/api/erp/teacher/lectures',
      materials: '/api/erp/teacher/materials',
      examinations: '/api/erp/teacher/examinations',
      submitResults: '/api/erp/teacher/results/submit',
      logout: '/api/erp/auth/logout'
    },
    getErpPortalUrl() {
      return (
        (typeof window !== 'undefined' &&
          window.STREAMLINE_ERP_CONFIG &&
          window.STREAMLINE_ERP_CONFIG.erpPortalUrl) ||
        ''
      );
    },
    getErpAccountUrl() {
      return (
        (typeof window !== 'undefined' &&
          window.STREAMLINE_ERP_CONFIG &&
          (window.STREAMLINE_ERP_CONFIG.erpAccountUrl ||
            window.STREAMLINE_ERP_CONFIG.erpPortalUrl)) ||
        ''
      );
    },
    getAssignedCourses,
    buildAssignedSubjects,
    getAssignedExaminations,
    getExamPhase,
    enforceModuleSeparation,
    syncExaminationLifecycle,
    loadState,
    saveState,
    resetDemoState,
    getTeacherAccountInfo,
    fetchTeacherAccountInfo,
    generateId(prefix) {
      return `${prefix}-${Date.now().toString(36).toUpperCase()}`;
    }
  };

export {
  TeacherERPService,
  getAssignedCourses,
  buildAssignedSubjects,
  getAssignedExaminations,
  getExamPhase,
  enforceModuleSeparation,
  syncExaminationLifecycle,
  loadState,
  saveState,
  resetDemoState,
  getTeacherAccountInfo,
  fetchTeacherAccountInfo
};
export default TeacherERPService;
