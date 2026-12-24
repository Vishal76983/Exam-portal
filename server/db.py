import json
import sqlite3
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from typing import Any

from server.auth import hash_password

SERVER_DIR = Path(__file__).resolve().parent
DATA_DIR = SERVER_DIR / "data"
DB_PATH = DATA_DIR / "streamline.db"
SEED_PATH = SERVER_DIR / "seed.json"


@lru_cache(maxsize=1)
def get_seed_data() -> dict[str, Any]:
    """Load canonical seed data exported from frontend domain definitions."""
    with SEED_PATH.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def get_conn() -> sqlite3.Connection:
    """Open a thread-safe SQLite connection with row dictionary access."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db() -> None:
    """Initialize SQLite schema and populate default seed records if missing."""
    conn = get_conn()
    try:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS students (
              id TEXT PRIMARY KEY,
              student_id TEXT UNIQUE NOT NULL,
              name TEXT NOT NULL,
              email TEXT UNIQUE NOT NULL,
              password_hash TEXT NOT NULL,
              role TEXT NOT NULL DEFAULT 'STUDENT',
              mobile TEXT DEFAULT '',
              branch TEXT NOT NULL,
              batch TEXT NOT NULL,
              semester TEXT DEFAULT 'Semester I',
              enrollment_year TEXT DEFAULT '2026',
              avatar TEXT DEFAULT '',
              address TEXT DEFAULT '',
              guardian_contact TEXT DEFAULT '',
              notification_preferences_json TEXT NOT NULL,
              enrolled_course_ids_json TEXT NOT NULL,
              enrollment_history_json TEXT NOT NULL,
              created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS erp_accounts (
              user_id TEXT PRIMARY KEY,
              role TEXT NOT NULL,
              name TEXT NOT NULL,
              email TEXT DEFAULT '',
              password_hash TEXT NOT NULL,
              student_profile_id TEXT DEFAULT NULL
            );

            CREATE TABLE IF NOT EXISTS password_resets (
              email TEXT PRIMARY KEY,
              token TEXT NOT NULL,
              expires_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS lecture_progress (
              student_id TEXT NOT NULL,
              lecture_id TEXT NOT NULL,
              last_position INTEGER NOT NULL DEFAULT 0,
              duration INTEGER NOT NULL DEFAULT 0,
              completed INTEGER NOT NULL DEFAULT 0,
              updated_at TEXT NOT NULL,
              PRIMARY KEY (student_id, lecture_id)
            );

            CREATE TABLE IF NOT EXISTS lecture_favorites (
              student_id TEXT NOT NULL,
              lecture_id TEXT NOT NULL,
              PRIMARY KEY (student_id, lecture_id)
            );

            CREATE TABLE IF NOT EXISTS lecture_notes (
              id TEXT PRIMARY KEY,
              student_id TEXT NOT NULL,
              lecture_id TEXT NOT NULL,
              text TEXT NOT NULL,
              timestamp_seconds INTEGER NOT NULL DEFAULT 0,
              created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS exams (
              id TEXT PRIMARY KEY,
              title TEXT NOT NULL,
              test_format TEXT NOT NULL DEFAULT 'Descriptive & Objective',
              course_id TEXT NOT NULL,
              date TEXT NOT NULL,
              time_window TEXT NOT NULL,
              duration_minutes INTEGER NOT NULL,
              maximum_marks INTEGER NOT NULL,
              passing_marks INTEGER DEFAULT NULL,
              allowed_attempts INTEGER NOT NULL DEFAULT 1,
              publish_result_immediately INTEGER NOT NULL DEFAULT 0,
              base_status TEXT NOT NULL,
              base_attempts_used INTEGER NOT NULL DEFAULT 0,
              submitted_at TEXT DEFAULT NULL,
              instructions_json TEXT NOT NULL,
              questions_json TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS exam_drafts (
              student_id TEXT NOT NULL,
              exam_id TEXT NOT NULL,
              draft_json TEXT NOT NULL,
              updated_at TEXT NOT NULL,
              PRIMARY KEY (student_id, exam_id)
            );

            CREATE TABLE IF NOT EXISTS exam_attempts (
              id TEXT PRIMARY KEY,
              student_id TEXT NOT NULL,
              exam_id TEXT NOT NULL,
              status TEXT NOT NULL,
              submitted_at TEXT NOT NULL,
              termination_reason TEXT DEFAULT NULL,
              proctoring_log_json TEXT NOT NULL,
              answers_json TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS results (
              id TEXT PRIMARY KEY,
              student_id TEXT NOT NULL,
              exam_id TEXT NOT NULL,
              exam_name TEXT NOT NULL,
              course_id TEXT NOT NULL,
              course_name TEXT NOT NULL,
              exam_date TEXT NOT NULL,
              published_date TEXT DEFAULT NULL,
              is_published INTEGER NOT NULL DEFAULT 0,
              marks_obtained REAL NOT NULL,
              maximum_marks REAL NOT NULL,
              percentage INTEGER NOT NULL,
              grade TEXT NOT NULL,
              status TEXT NOT NULL,
              feedback TEXT DEFAULT '',
              sections_json TEXT NOT NULL,
              question_breakdown_json TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS doubts (
              id TEXT PRIMARY KEY,
              student_id TEXT NOT NULL,
              reference_no TEXT NOT NULL,
              title TEXT NOT NULL,
              course_id TEXT NOT NULL,
              subject_name TEXT NOT NULL,
              topic_name TEXT NOT NULL,
              description TEXT NOT NULL,
              attachment_name TEXT DEFAULT NULL,
              status TEXT NOT NULL,
              created_at TEXT NOT NULL,
              messages_json TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS notifications (
              id TEXT PRIMARY KEY,
              student_id TEXT NOT NULL,
              category TEXT NOT NULL,
              title TEXT NOT NULL,
              message TEXT NOT NULL,
              created_at TEXT NOT NULL,
              is_read INTEGER NOT NULL DEFAULT 0,
              link TEXT DEFAULT '/notifications'
            );

            CREATE TABLE IF NOT EXISTS vivas (
              id TEXT PRIMARY KEY,
              data_json TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS erp_store (
              store_key TEXT PRIMARY KEY,
              data_json TEXT NOT NULL,
              updated_at TEXT NOT NULL
            );
            """
        )
        _seed_database(conn)
        conn.commit()
    finally:
        conn.close()


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _seed_database(conn: sqlite3.Connection) -> None:
    seed = get_seed_data()
    demo_students = seed.get("DEMO_STUDENTS", [])
    default_student = demo_students[0]

    if conn.execute("SELECT COUNT(*) FROM students").fetchone()[0] == 0:
        for s in demo_students:
            conn.execute(
                """
                INSERT INTO students (
                  id, student_id, name, email, password_hash, role, mobile, branch, batch,
                  semester, enrollment_year, avatar, address, guardian_contact,
                  notification_preferences_json, enrolled_course_ids_json, enrollment_history_json, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    s["id"],
                    s["studentId"],
                    s["name"],
                    s["email"].lower(),
                    hash_password(s.get("password") or "Student@123"),
                    s.get("role", "STUDENT"),
                    s.get("mobile", ""),
                    s["branch"],
                    s["batch"],
                    s.get("semester", "Semester I"),
                    s.get("enrollmentYear", "2026"),
                    s.get("avatar", ""),
                    s.get("address", ""),
                    s.get("guardianContact", ""),
                    json.dumps(s.get("notificationPreferences", {})),
                    json.dumps(s.get("enrolledCourseIds", [])),
                    json.dumps(s.get("enrollmentHistory", [])),
                    _now_iso(),
                ),
            )

    if conn.execute("SELECT COUNT(*) FROM lecture_progress").fetchone()[0] == 0:
        for lec_id, prog in seed.get("INITIAL_LECTURE_PROGRESS", {}).items():
            conn.execute(
                """
                INSERT INTO lecture_progress (student_id, lecture_id, last_position, duration, completed, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    default_student["id"],
                    lec_id,
                    prog.get("lastPosition", 0),
                    prog.get("duration", 0),
                    1 if prog.get("completed") else 0,
                    prog.get("updatedAt") or _now_iso(),
                ),
            )

    if conn.execute("SELECT COUNT(*) FROM lecture_favorites").fetchone()[0] == 0:
        for lec_id in seed.get("INITIAL_FAVORITE_LECTURES", []):
            conn.execute(
                "INSERT INTO lecture_favorites (student_id, lecture_id) VALUES (?, ?)",
                (default_student["id"], lec_id),
            )

    for ex in seed.get("EXAMS", []):
        conn.execute(
            """
            INSERT OR IGNORE INTO exams (
              id, title, test_format, course_id, date, time_window, duration_minutes,
              maximum_marks, passing_marks, allowed_attempts, publish_result_immediately,
              base_status, base_attempts_used, submitted_at, instructions_json, questions_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                ex["id"],
                ex["title"],
                ex.get("testFormat") or "Descriptive & Objective",
                ex["courseId"],
                ex["date"],
                ex["timeWindow"],
                ex["durationMinutes"],
                ex["maximumMarks"],
                ex.get("passingMarks"),
                ex.get("allowedAttempts", 1),
                1 if ex.get("publishResultImmediately") else 0,
                ex["status"],
                ex.get("attemptsUsed", 0),
                ex.get("submittedAt"),
                json.dumps(ex.get("instructions", [])),
                json.dumps(ex.get("questions", [])),
            ),
        )

    if conn.execute("SELECT COUNT(*) FROM results").fetchone()[0] == 0:
        for r in seed.get("RESULTS", []):
            conn.execute(
                """
                INSERT INTO results (
                  id, student_id, exam_id, exam_name, course_id, course_name, exam_date,
                  published_date, is_published, marks_obtained, maximum_marks, percentage,
                  grade, status, feedback, sections_json, question_breakdown_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    r["id"],
                    default_student["id"],
                    r["examId"],
                    r["examName"],
                    r["courseId"],
                    r["courseName"],
                    r["examDate"],
                    r.get("publishedDate"),
                    1 if r.get("isPublished") else 0,
                    r["marksObtained"],
                    r["maximumMarks"],
                    r["percentage"],
                    r["grade"],
                    r["status"],
                    r.get("feedback", ""),
                    json.dumps(r.get("sections", [])),
                    json.dumps(r.get("questionBreakdown", [])),
                ),
            )

    if conn.execute("SELECT COUNT(*) FROM doubts").fetchone()[0] == 0:
        for d in seed.get("DOUBTS", []):
            conn.execute(
                """
                INSERT INTO doubts (
                  id, student_id, reference_no, title, course_id, subject_name, topic_name,
                  description, attachment_name, status, created_at, messages_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    d["id"],
                    default_student["id"],
                    d["referenceNo"],
                    d["title"],
                    d["courseId"],
                    d["subjectName"],
                    d["topicName"],
                    d["description"],
                    d.get("attachmentName"),
                    d["status"],
                    d["createdAt"],
                    json.dumps(d.get("messages", [])),
                ),
            )

    if conn.execute("SELECT COUNT(*) FROM notifications").fetchone()[0] == 0:
        for n in seed.get("NOTIFICATIONS", []):
            conn.execute(
                """
                INSERT INTO notifications (id, student_id, category, title, message, created_at, is_read, link)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    n["id"],
                    default_student["id"],
                    n["category"],
                    n["title"],
                    n["message"],
                    n["createdAt"],
                    1 if n.get("read") else 0,
                    n.get("link", "/notifications"),
                ),
            )

    if conn.execute("SELECT COUNT(*) FROM vivas").fetchone()[0] == 0:
        for v in seed.get("VIVAS", []):
            conn.execute(
                "INSERT INTO vivas (id, data_json) VALUES (?, ?)",
                (v["id"], json.dumps(v)),
            )

    conn.execute(
        "INSERT OR IGNORE INTO erp_store (store_key, data_json, updated_at) VALUES (?, ?, ?)",
        ("teacher_portal_state", json.dumps(seed.get("erpState", {})), _now_iso()),
    )
    conn.execute(
        "INSERT OR IGNORE INTO erp_store (store_key, data_json, updated_at) VALUES (?, ?, ?)",
        ("admin_portal_state", json.dumps(seed.get("adminState", {})), _now_iso()),
    )

    admin_profile = seed.get("adminProfile", {})
    if admin_profile.get("erpId"):
        conn.execute(
            """
            INSERT OR IGNORE INTO erp_accounts (user_id, role, name, email, password_hash, student_profile_id)
            VALUES (?, 'admin', ?, ?, ?, NULL)
            """,
            (
                admin_profile["erpId"],
                admin_profile["name"],
                admin_profile.get("email", ""),
                hash_password("Admin@123"),
            ),
        )

    for teacher in seed.get("erpTeachers", []):
        conn.execute(
            """
            INSERT OR IGNORE INTO erp_accounts (user_id, role, name, email, password_hash, student_profile_id)
            VALUES (?, 'teacher', ?, ?, ?, NULL)
            """,
            (
                teacher["erpId"],
                teacher["name"],
                teacher.get("email", ""),
                hash_password("Teacher@123"),
            ),
        )

    conn.execute(
        """
        INSERT OR IGNORE INTO erp_accounts (user_id, role, name, email, password_hash, student_profile_id)
        VALUES (?, 'student', ?, ?, ?, ?)
        """,
        (
            default_student["studentId"],
            default_student["name"],
            default_student["email"],
            hash_password(default_student.get("password") or "Student@123"),
            default_student["id"],
        ),
    )

    for stu in seed.get("erpStudents", []):
        conn.execute(
            """
            INSERT OR IGNORE INTO erp_accounts (user_id, role, name, email, password_hash, student_profile_id)
            VALUES (?, 'student', ?, ?, ?, ?)
            """,
            (
                stu["id"],
                stu["name"],
                stu.get("email", ""),
                hash_password("Student@123"),
                default_student["id"],
            ),
        )


def serialize_student(row: sqlite3.Row | None) -> dict[str, Any] | None:
    """Convert a SQLite student row into the JSON shape expected by the LMS frontend."""
    if row is None:
        return None
    return {
        "id": row["id"],
        "studentId": row["student_id"],
        "name": row["name"],
        "email": row["email"],
        "role": row["role"] or "STUDENT",
        "mobile": row["mobile"] or "",
        "branch": row["branch"],
        "batch": row["batch"],
        "semester": row["semester"],
        "enrollmentYear": row["enrollment_year"],
        "avatar": row["avatar"] or "",
        "address": row["address"] or "",
        "guardianContact": row["guardian_contact"] or "",
        "notificationPreferences": json.loads(
            row["notification_preferences_json"] or "{}"
        ),
        "enrolledCourseIds": json.loads(row["enrolled_course_ids_json"] or "[]"),
        "enrollmentHistory": json.loads(row["enrollment_history_json"] or "[]"),
    }


def format_duration_seconds(total_seconds: int | float) -> str:
    """Format duration seconds cleanly as MM:SS or H:MM:SS."""
    secs = max(0, int(total_seconds or 0))
    hours = secs // 3600
    mins = (secs % 3600) // 60
    rem = secs % 60
    if hours > 0:
        return f"{hours}:{mins:02d}:{rem:02d}"
    return f"{mins:02d}:{rem:02d}"


def calculate_grade(percentage: float) -> str:
    """Compute letter grade from percentage score."""
    if percentage >= 90:
        return "A+"
    if percentage >= 80:
        return "A"
    if percentage >= 70:
        return "B+"
    if percentage >= 60:
        return "B"
    if percentage >= 50:
        return "C"
    if percentage >= 40:
        return "D"
    return "F"
