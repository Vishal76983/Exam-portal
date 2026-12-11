# StreamLine Tech Examination Portal

A role-based examination management portal built with **React 19** and **Vite 6**, designed to integrate cleanly with an institutional **StreamLine Tech ERP** system across **Admin**, **Teacher**, and **Student** workflows.

---

## Technologies Used

- **React** (`^19.0.0`) & **React DOM** (`^19.0.0`)
- **Vite** (`^6.0.0`) + `@vitejs/plugin-react`
- **HTML5 & CSS3** (custom responsive design system using Navy `#142B4A`, Primary Blue `#3478C8`, Ice Blue `#8EC5F5`, Light Grey-Blue `#F3F6FB`, and White `#FFFFFF`)
- **LocalStorage & Storage Event Sync** (frontend prototype persistence across role tabs until connected to backend ERP REST endpoints)

---

## Project Folder Structure

```text
├── index.html                        # Vite application entry HTML
├── package.json                      # Dependencies & npm scripts
├── vite.config.js                    # Vite config & legacy HTML route rewrite plugin
├── README.md                         # Project documentation
└── src/
    ├── components/
    │   ├── common/                   # Reusable UI primitives
    │   │   ├── Icons.jsx             # Consistent 16x16 Lucide-style SVG icons
    │   │   ├── Modal.jsx             # Accessible Modal & ConfirmDialog
    │   │   ├── StatusBadge.jsx       # Semantic status pills
    │   │   └── ToastContainer.jsx    # Toast alert stack
    │   ├── layout/
    │   │   └── PortalShell.jsx       # Shared responsive sidebar, topbar & shell
    │   └── notifications/
    │       └── NotificationDropdown.jsx
    ├── hooks/
    │   └── useToast.js               # Shared toast state & auto-dismiss hook
    ├── pages/
    │   ├── admin/                    # Admin Examination Cell panel modules
    │   │   ├── AdminBatches.jsx
    │   │   ├── AdminCourses.jsx
    │   │   ├── AdminDashboard.jsx
    │   │   ├── AdminExamModals.jsx
    │   │   ├── AdminExaminations.jsx
    │   │   ├── AdminMonitoring.jsx
    │   │   ├── AdminNotifications.jsx
    │   │   ├── AdminPanel.jsx
    │   │   ├── AdminProfile.jsx
    │   │   ├── AdminResults.jsx
    │   │   ├── AdminStudents.jsx
    │   │   └── AdminTeachers.jsx
    │   ├── auth/                     # ERP student login screen & modal
    │   │   ├── ForgotPasswordModal.jsx
    │   │   └── StudentLoginPage.jsx
    │   ├── student/                  # Student Examination & Results portal
    │   │   └── StudentPanel.jsx
    │   └── teacher/                  # Teacher Academic & Examination panel
    │       ├── TeacherAssignments.jsx
    │       ├── TeacherCertificates.jsx
    │       ├── TeacherCourses.jsx
    │       ├── TeacherDashboard.jsx
    │       ├── TeacherExaminations.jsx
    │       ├── TeacherLectures.jsx
    │       ├── TeacherMaterials.jsx
    │       ├── TeacherPanel.jsx
    │       ├── TeacherProfile.jsx
    │       ├── TeacherReports.jsx
    │       └── TeacherResults.jsx
    ├── routes/
    │   └── AppRouter.jsx             # Role pathname router & fallback protection
    ├── services/                     # ERP auth & prototype state layers
    │   ├── adminErpService.js
    │   ├── erpAuthService.js
    │   └── erpPortalService.js
    ├── styles/
    │   ├── StudentLoginPage.css      # Split-screen login page styles
    │   └── portal.css                # Shared scoped styles (.portal-shell)
    ├── utils/                        # Pure formatting, grading & classification helpers
    │   ├── adminHelpers.js
    │   ├── formatters.js
    │   └── notificationHelpers.js
    ├── App.jsx
    └── main.jsx
```

---

## Installation & Running

### Prerequisites
- **Node.js** (v18+ recommended) and **npm**

### Install Dependencies
```bash
npm install
```

### Start Development Server
```bash
npm run dev
```
Open in your browser:
- **Student Login:** `http://localhost:5173/`
- **Admin Panel:** `http://localhost:5173/admin` (or `/admin.html`)
- **Teacher Panel:** `http://localhost:5173/teacher` (or `/teacher.html`)
- **Student Portal:** `http://localhost:5173/student` (or `/student.html`)

### Build for Production
```bash
npm run build
```
Outputs bundled static assets into `dist/`.

---

## Main Modules & User Roles

### 1. Authentication (`/`)
- ERP credential login (`Student ID` + `Password`), input validation, Show/Hide password toggle, `Remember Me`, and institutional ERP password reset guidance (`ForgotPasswordModal`).
- No standalone portal registration is provided; authentication relies on the institutional ERP directory.

### 2. Admin Panel (`/admin`)
- **Dashboard:** Portal summary metrics, Upcoming Examination Schedule, Pending Approvals queue, Recently Completed Examinations, and Recent Activities.
- **My Profile:** Strictly read-only Admin profile overview, personal/professional/account cards, and configurable `Manage Account in ERP` redirect.
- **Student & Teacher Management:** Read-only ERP directory inspection with course/batch filters, faculty assignments, and student examination history.
- **Course & Subject Management / Batch Management:** ERP-synchronized courses, subjects, assigned faculty, and batch rosters.
- **Examination Management:** Review teacher-submitted exams (`Approve`, `Reject`, `Request Changes` with remarks, `Preview Question Paper`, `Reschedule`, `Cancel`, and `Authorize Retest`).
- **Examination Monitoring:** Real-time batch-wise attendance statuses (`Not Started`, `In Progress`, `Submitted`, `Absent`, `Evaluated`) with automatic absent marking restricted to closed exam windows and CSV export.
- **Results & Grades:** Review faculty marks, return for correction/reject with remarks, approve results, and publish verified results to the Student Portal.
- **Notifications:** Broadcast announcements to Teachers, Students, or both, with read/unread history tracking.

### 3. Teacher Panel (`/teacher`)
- **Dashboard:** Welcome header, 4 key metrics, Today's Lecture Schedule, Pending Tasks, Assigned Courses, and Recent Notifications.
- **My Profile:** Read-only faculty details, qualifications, teaching experience, assigned courses/subjects, Account Information (`ERP SSO`), and ERP portal redirect.
- **My Courses & Subjects:** Strictly scoped to courses, subjects, batches, and students assigned to the logged-in teacher.
- **Lecture Management, Study Materials & Assignment Management:** Lecture scheduling, PDF/PPT/DOC resource uploads, assignment creation, and submission grading.
- **Examination Management:** Create/edit exams, upload question papers, submit to Admin for approval, and inspect Examination Attendance (with CSV & Print PDF export).
- **Results & Grades:** Enter marks for submitted students, auto-calculate grades, save drafts, export reports, and submit results to Admin (teachers cannot publish final results).
- **Certificate Management & Reports:** Recommend eligible students for Admin-issued certificates and generate CSV/PDF academic reports.

### 4. Student Portal (`/student`)
- **My Examinations:** Displays only Admin-approved examinations for the student's enrolled course and batch, showing live countdowns, scheduled windows, attempt submission modal, and attendance statuses.
- **Published Results:** Displays marks, percentage, grade, and remarks only after Admin publishes the examination results.

---

## ERP Integration & Configuration

Sample frontend data in `src/services/erpPortalService.js` and `src/services/adminErpService.js` is kept cleanly isolated from live ERP API inputs:

- **Login & Auth (`src/services/erpAuthService.js`):**
  - Environment variables: `VITE_ERP_AUTH_ENDPOINT` (default `/api/erp/student/login`), `VITE_ERP_DASHBOARD_URL` (default `/student/dashboard`)
  - Runtime override: `window.STREAMLINE_ERP_CONFIG` (`authEndpoint`, `dashboardUrl`, `requestTimeoutMs`)
- **Portal ERP Redirects & Live Profile Overrides (`window.STREAMLINE_ERP_CONFIG`):**
  - `erpPortalUrl` / `erpAccountUrl` — External StreamLine Tech ERP portal URL for read-only profile and password updates.
  - `adminProfile` — Runtime Admin ERP profile override.
  - `teacherAccount` / `teacherProfileEndpoint` — Live Teacher Account / SSO status feed.
