/**
 * Seeded Shared Demo Data for Live Sessions, Recorded Lectures & Viva Examinations
 *
 * Hydrated idempotently inside `hydrateTeacherScope(state)` so both fresh sessions
 * and existing `localStorage` users receive realistic, connected Teacher <-> Student <-> Admin
 * session and viva records without overwriting user-created data.
 *
 * Note: Every demo recorded lecture points to the locally bundled CC0 MP4 file
 * `/samples/videos/streamline_demo_lecture.mp4` so video playback works 100% offline.
 */

import {
  SAMPLE_DEMO_VIDEO_URL,
  buildJitsiRoomUrl
} from '../utils/sessionHelpers.js';

export const DEMO_LIVE_SESSIONS = [
  {
    id: 'LEC-LIVE-101',
    sessionType: 'live',
    title: 'Java Programming – Introduction to Spring Boot',
    topic: 'Java Programming – Introduction to Spring Boot',
    courseId: 'CRS-103',
    subjectId: 'SUB-FSD101',
    batch: 'FSD-01',
    assignedTeacherId: 'TCH-2026-0412',
    assignedTeacherName: 'Dr. Ananya Sharma',
    description:
      'Live architectural walkthrough covering Spring Boot auto-configuration, IoC container, dependency injection, and building your first REST controller.',
    date: '2026-12-26',
    startTime: '11:00',
    endTime: '12:00',
    time: '11:00 AM – 12:00 PM',
    durationMinutes: 60,
    mode: 'Online',
    meetingPlatform: 'Jitsi Meet',
    meetingLink: buildJitsiRoomUrl('Live', 'JAVA101', 'SPR101'),
    location: buildJitsiRoomUrl('Live', 'JAVA101', 'SPR101'),
    instructions:
      'Join 5 minutes early with your IDE open. Keep microphone muted unless asking a question. Screen sharing will be used for live Spring Boot demos.',
    status: 'Scheduled',
    attendance: {},
    recordingId: null,
    recordingStatus: 'None'
  },
  {
    id: 'LEC-LIVE-102',
    sessionType: 'live',
    title: 'Data Science – Pandas and Data Visualization',
    topic: 'Data Science – Pandas and Data Visualization',
    courseId: 'CRS-101',
    subjectId: 'SUB-DS102',
    batch: 'DS-01',
    assignedTeacherId: 'TCH-2026-0412',
    assignedTeacherName: 'Dr. Ananya Sharma',
    description:
      'Hands-on live coding session covering DataFrame cleaning, GroupBy aggregations, pivot tables, and visual storytelling with Matplotlib.',
    date: '2026-12-24',
    startTime: '14:00',
    endTime: '15:15',
    time: '02:00 PM – 03:15 PM',
    durationMinutes: 75,
    mode: 'Online',
    meetingPlatform: 'Jitsi Meet',
    meetingLink: buildJitsiRoomUrl('Live', 'DS102', 'PDV102'),
    location: buildJitsiRoomUrl('Live', 'DS102', 'PDV102'),
    instructions:
      'Ensure Python 3.10+ and Pandas/Matplotlib are installed before joining. Dataset notebook link will be shared inside the live chat.',
    status: 'Scheduled',
    attendance: {},
    recordingId: null,
    recordingStatus: 'None'
  },
  {
    id: 'LEC-LIVE-103',
    sessionType: 'live',
    title: 'Web Development – Responsive UI Design',
    topic: 'Web Development – Responsive UI Design',
    courseId: 'CRS-102',
    subjectId: 'SUB-WD101',
    batch: 'WD-02',
    assignedTeacherId: 'TCH-2026-0412',
    assignedTeacherName: 'Dr. Ananya Sharma',
    description:
      'Completed live workshop covering CSS Grid, Flexbox, fluid typography, mobile-first breakpoints, and accessible contrast standards.',
    date: '2026-12-18',
    startTime: '10:00',
    endTime: '11:00',
    time: '10:00 AM – 11:00 AM',
    durationMinutes: 60,
    mode: 'Online',
    meetingPlatform: 'Jitsi Meet',
    meetingLink: buildJitsiRoomUrl('Live', 'WD101', 'RUI103'),
    location: buildJitsiRoomUrl('Live', 'WD101', 'RUI103'),
    instructions:
      'Follow along with the responsive dashboard template in VS Code. Recording is uploaded and published in Video Lectures.',
    status: 'Completed',
    attendance: {
      STU2026101: 'Present',
      STU2026102: 'Present',
      STU2026103: 'Present',
      STU2026104: 'Late',
      STU2026105: 'Absent',
      STU2026106: 'Present',
      STU2026107: 'Present',
      STU2026108: 'Present'
    },
    recordingId: 'RLC-103',
    recordingStatus: 'Published'
  }
];

export const DEMO_RECORDED_LECTURES = [
  {
    id: 'RLC-101',
    title: 'Java – JVM Architecture and OOP Principles',
    courseId: 'CRS-103',
    subjectId: 'SUB-FSD101',
    batch: 'FSD-01',
    assignedTeacherId: 'TCH-2026-0412',
    assignedTeacherName: 'Dr. Ananya Sharma',
    chapter: 'Chapter 1: JVM Internals & OOP Principles',
    unit: 'Unit 1',
    description:
      'Walkthrough of JVM classloaders, runtime data areas (stack vs heap), garbage collection basics, and SOLID OOP design patterns.',
    videoSource: 'sample',
    videoUrl: SAMPLE_DEMO_VIDEO_URL,
    mediaKey: null,
    fileName: 'streamline_demo_lecture.mp4',
    mimeType: 'video/mp4',
    thumbnailUrl: '',
    durationSeconds: 30,
    durationLabel: '00:30',
    uploadedAt: '2026-12-12',
    status: 'Published',
    isLiveRecording: false,
    linkedLiveSessionId: null
  },
  {
    id: 'RLC-102',
    title: 'Python – Data Analysis with Pandas',
    courseId: 'CRS-101',
    subjectId: 'SUB-DS102',
    batch: 'DS-01',
    assignedTeacherId: 'TCH-2026-0412',
    assignedTeacherName: 'Dr. Ananya Sharma',
    chapter: 'Chapter 2: Vectorized Computation & DataFrames',
    unit: 'Unit 2',
    description:
      'Learn vectorized DataFrame transforms, missing-value imputation, GroupBy pipelines, and cohort analysis in Python.',
    videoSource: 'sample',
    videoUrl: SAMPLE_DEMO_VIDEO_URL,
    mediaKey: null,
    fileName: 'streamline_demo_lecture.mp4',
    mimeType: 'video/mp4',
    thumbnailUrl: '',
    durationSeconds: 30,
    durationLabel: '00:30',
    uploadedAt: '2026-12-15',
    status: 'Published',
    isLiveRecording: false,
    linkedLiveSessionId: null
  },
  {
    id: 'RLC-103',
    title: 'Web Development – HTML and CSS Fundamentals',
    courseId: 'CRS-102',
    subjectId: 'SUB-WD101',
    batch: 'WD-02',
    assignedTeacherId: 'TCH-2026-0412',
    assignedTeacherName: 'Dr. Ananya Sharma',
    chapter: 'Chapter 1: Responsive Layouts & Semantic HTML5',
    unit: 'Unit 1',
    description:
      'Recorded live workshop covering semantic HTML5 markup, CSS Grid/Flexbox responsive patterns, and accessibility basics.',
    videoSource: 'sample',
    videoUrl: SAMPLE_DEMO_VIDEO_URL,
    mediaKey: null,
    fileName: 'streamline_demo_lecture.mp4',
    mimeType: 'video/mp4',
    thumbnailUrl: '',
    durationSeconds: 30,
    durationLabel: '00:30',
    uploadedAt: '2026-12-18',
    status: 'Published',
    isLiveRecording: true,
    linkedLiveSessionId: 'LEC-LIVE-103'
  }
];

export const DEMO_VIVA_SESSIONS = [
  {
    id: 'VIVA-101',
    title: 'Java Spring Boot & SQL Server Architecture Viva',
    courseId: 'CRS-103',
    subjectId: 'SUB-FSD101',
    batch: 'FSD-01',
    assignedTeacherId: 'TCH-2026-0412',
    examinerName: 'Dr. Ananya Sharma',
    examinerRole: 'Associate Professor & Lead Examiner',
    date: '2026-12-27',
    startTime: '11:00',
    durationMinutes: 20,
    description:
      'Individual oral architecture defense assessing backend API layering, dependency injection, and relational schema design.',
    topics: 'Bean Lifecycle, JPA N+1 query problem, REST status codes, SQL Server indexing',
    instructions: [
      'Join the virtual viva room at least 10 minutes before your allotted slot.',
      'Keep your College ID Card and project IDE workspace ready for live screen sharing.',
      'Ensure working microphone, camera, and stable broadband connection.',
      'Topics covered: Bean Lifecycle, JPA N+1 query problem, and REST status codes.'
    ],
    meetingPlatform: 'Jitsi Meet',
    meetingLink: buildJitsiRoomUrl('Viva', 'JAVA301', 'CS042'),
    mode: 'batch',
    maximumMarks: 25,
    passingMarks: 10,
    status: 'Scheduled',
    resultStatus: 'Draft',
    adminRemarks: '',
    studentSlots: [
      { studentId: 'STU2026301', slotTime: '11:00', attendance: 'Scheduled', marks: null, maxMarks: 25, feedback: '' },
      { studentId: 'STU2026302', slotTime: '11:20', attendance: 'Scheduled', marks: null, maxMarks: 25, feedback: '' },
      { studentId: 'STU2026303', slotTime: '11:40', attendance: 'Scheduled', marks: null, maxMarks: 25, feedback: '' },
      { studentId: 'STU2026001', slotTime: '12:00', attendance: 'Scheduled', marks: null, maxMarks: 25, feedback: '' }
    ],
    approvalHistory: [
      {
        timestamp: '20 Dec 2026, 10:00 AM',
        actor: 'Dr. Ananya Sharma',
        action: 'Viva session scheduled and Jitsi Meet room configured.'
      }
    ]
  },
  {
    id: 'VIVA-102',
    title: 'Python Data Pipelines & Vectorization Viva',
    courseId: 'CRS-101',
    subjectId: 'SUB-DS102',
    batch: 'DS-01',
    assignedTeacherId: 'TCH-2026-0412',
    examinerName: 'Dr. Ananya Sharma',
    examinerRole: 'Associate Professor — Data Science',
    date: '2026-11-28',
    startTime: '15:30',
    durationMinutes: 15,
    description:
      'Oral defense on cohort analysis pipelines, Pandas memory optimization, and NumPy vectorized operations.',
    topics: 'Pandas memory footprint, NumPy broadcasting, generators, Python GIL',
    instructions: [
      'Defend cohort analysis methodology and discuss generator memory efficiency.'
    ],
    meetingPlatform: 'Jitsi Meet',
    meetingLink: buildJitsiRoomUrl('Viva', 'DS102', 'PYV102'),
    mode: 'batch',
    maximumMarks: 25,
    passingMarks: 10,
    status: 'Completed',
    resultStatus: 'Published',
    adminRemarks: 'Verified and published to Student Portal.',
    studentSlots: [
      {
        studentId: 'STU2026001',
        slotTime: '15:30',
        attendance: 'Present',
        marks: 23,
        maxMarks: 25,
        feedback: 'Confident explanation of Pandas memory footprint and NumPy broadcasting rules. Clear answers on GIL implications.'
      },
      {
        studentId: 'STU2026002',
        slotTime: '15:45',
        attendance: 'Present',
        marks: 24,
        maxMarks: 25,
        feedback: 'Exemplary pipeline walkthrough and vectorization benchmarks.'
      },
      {
        studentId: 'STU2026003',
        slotTime: '16:00',
        attendance: 'Present',
        marks: 19,
        maxMarks: 25,
        feedback: 'Solid understanding; revise lazy iterator memory trade-offs.'
      }
    ],
    approvalHistory: [
      {
        timestamp: '28 Nov 2026, 05:10 PM',
        actor: 'Dr. Ananya Sharma',
        action: 'Viva marks submitted to Admin for approval.'
      },
      {
        timestamp: '29 Nov 2026, 11:00 AM',
        actor: 'Admin Examination Cell',
        action: 'Approved and published viva scores to Student Portal.'
      }
    ]
  },
  {
    id: 'VIVA-103',
    title: 'Algorithms & Complexity Defense Viva',
    courseId: 'CRS-104',
    subjectId: 'SUB-PY101',
    batch: 'PY-01',
    assignedTeacherId: 'TCH-2026-0412',
    examinerName: 'Dr. Ananya Sharma',
    examinerRole: 'Associate Professor — Core Computing',
    date: '2026-12-06',
    startTime: '14:00',
    durationMinutes: 20,
    description:
      'Oral defense covering asymptotic complexity analysis, priority queues, shortest paths, and balanced tree rotations.',
    topics: 'Dijkstra shortest path, AVL rotations, Big-O proofs, recursion trees',
    instructions: [
      'Whiteboard walkthrough of Dijkstra and AVL rotations.'
    ],
    meetingPlatform: 'Jitsi Meet',
    meetingLink: buildJitsiRoomUrl('Viva', 'PY101', 'ALG103'),
    mode: 'batch',
    maximumMarks: 25,
    passingMarks: 10,
    status: 'Completed',
    resultStatus: 'Published',
    adminRemarks: 'Approved and published.',
    studentSlots: [
      {
        studentId: 'STU2026201',
        slotTime: '14:00',
        attendance: 'Present',
        marks: 22,
        maxMarks: 25,
        feedback: 'Articulate complexity derivation and clean dry-run of priority queue relaxation.'
      },
      {
        studentId: 'STU2026202',
        slotTime: '14:20',
        attendance: 'Present',
        marks: 20,
        maxMarks: 25,
        feedback: 'Accurate runtime analysis; strengthen AVL double-rotation trace.'
      },
      {
        studentId: 'STU2026001',
        slotTime: '14:40',
        attendance: 'Present',
        marks: 22,
        maxMarks: 25,
        feedback: 'Articulate complexity derivation and clean dry-run of priority queue relaxation.'
      }
    ],
    approvalHistory: [
      {
        timestamp: '06 Dec 2026, 04:30 PM',
        actor: 'Dr. Ananya Sharma',
        action: 'Viva marks submitted to Admin for approval.'
      },
      {
        timestamp: '07 Dec 2026, 10:15 AM',
        actor: 'Admin Examination Cell',
        action: 'Approved and published viva scores to Student Portal.'
      }
    ]
  }
];

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Idempotently hydrates demo live sessions, recorded lectures, and viva sessions
 * into the shared ERP state without overwriting any existing user-created records.
 */
export function hydrateDemoSessionsAndVivas(state) {
  if (!state || typeof state !== 'object') return state;

  if (!Array.isArray(state.lectures)) state.lectures = [];
  const existingLectureIds = new Set(state.lectures.map((l) => l.id));
  DEMO_LIVE_SESSIONS.forEach((sess) => {
    if (!existingLectureIds.has(sess.id)) {
      state.lectures.push(clone(sess));
      existingLectureIds.add(sess.id);
    }
  });
  // Ensure every lecture record carries sessionType & normalized live metadata
  state.lectures.forEach((lec) => {
    if (!lec || typeof lec !== 'object') return;
    if (!lec.sessionType) {
      lec.sessionType =
        lec.mode === 'Online' || /^https?:\/\//i.test(lec.location || lec.meetingLink || '')
          ? 'live'
          : 'classroom';
    }
    if (!lec.title && lec.topic) lec.title = lec.topic;
    if (!lec.topic && lec.title) lec.topic = lec.title;
    if (!lec.meetingLink && /^https?:\/\//i.test(lec.location || '')) {
      lec.meetingLink = lec.location;
    }
    if (!lec.meetingPlatform && lec.sessionType === 'live') {
      lec.meetingPlatform = 'Jitsi Meet';
    }
    if (!lec.attendance || typeof lec.attendance !== 'object') {
      lec.attendance = {};
    }
  });

  if (!Array.isArray(state.recordedLectures)) state.recordedLectures = [];
  const existingRecIds = new Set(state.recordedLectures.map((r) => r.id));
  DEMO_RECORDED_LECTURES.forEach((rec) => {
    if (!existingRecIds.has(rec.id)) {
      state.recordedLectures.push(clone(rec));
      existingRecIds.add(rec.id);
    }
  });

  if (!Array.isArray(state.vivaSessions)) state.vivaSessions = [];
  const existingVivaIds = new Set(state.vivaSessions.map((v) => v.id));
  DEMO_VIVA_SESSIONS.forEach((viva) => {
    if (!existingVivaIds.has(viva.id)) {
      state.vivaSessions.push(clone(viva));
      existingVivaIds.add(viva.id);
    }
  });

  // Normalize & seed lecture-linked study materials idempotently (no duplicate lectures)
  const MATERIAL_DEFAULTS = {
    'MAT-201': {
      courseId: 'CRS-101',
      lectureId: 'LEC-101',
      materialType: 'PDF',
      fileUrl: '/samples/DBMS_BCNF_Solved_Examples.pdf',
      status: 'Published'
    },
    'MAT-202': {
      courseId: 'CRS-103',
      lectureId: 'LEC-104',
      materialType: 'PPT',
      fileUrl: '/samples/Spring_Boot_REST_Slides.pptx',
      status: 'Published'
    },
    'MAT-203': {
      courseId: 'CRS-102',
      lectureId: 'LEC-102',
      materialType: 'DOC/DOCX',
      fileUrl: '/samples/React_Router_Lab_Manual.doc',
      status: 'Published'
    }
  };

  const EXTRA_MATERIALS = [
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
  ];

  if (!Array.isArray(state.materials)) state.materials = [];
  const existingMatIds = new Set(state.materials.map((m) => m.id));
  EXTRA_MATERIALS.forEach((mat) => {
    if (!existingMatIds.has(mat.id)) {
      state.materials.push(clone(mat));
      existingMatIds.add(mat.id);
    }
  });

  state.materials.forEach((mat) => {
    if (!mat || typeof mat !== 'object') return;
    const def = MATERIAL_DEFAULTS[mat.id];
    if (def) {
      if (!mat.courseId) mat.courseId = def.courseId;
      if (mat.lectureId === undefined) mat.lectureId = def.lectureId;
      if (!mat.materialType) mat.materialType = def.materialType;
      if (!mat.fileUrl && !mat.mediaKey) mat.fileUrl = def.fileUrl;
      if (!mat.status) mat.status = def.status;
    }
    if (!mat.courseId && mat.subjectId) {
      const course = (state.erpCourses || []).find((c) =>
        (c.subjects || []).some((s) => s.id === mat.subjectId)
      );
      if (course) mat.courseId = course.courseId;
    }
    // Never fabricate a fake lecture for general subject materials (lectureId: null)
    if (mat.lectureId === undefined) {
      mat.lectureId = null;
    }
    mat.materialScope = mat.lectureId ? 'lecture' : 'subject';
    if (!mat.materialType) {
      mat.materialType = mat.fileType === 'PPT' ? 'PPT' : mat.fileType === 'DOC' ? 'DOC/DOCX' : 'PDF';
    }
    if (!mat.status) mat.status = 'Published';
    if (!Array.isArray(mat.batches)) mat.batches = [];
  });

  return state;
}
