import json
import os
import random
import time
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel

from server.auth import require_auth
from server.db import (
    calculate_grade,
    format_duration_seconds,
    get_conn,
    get_seed_data,
    serialize_student,
)

router = APIRouter(dependencies=[Depends(require_auth)])

WATCH_COMPLETION_THRESHOLD = (
    float(os.environ.get("VITE_VIDEO_COMPLETION_THRESHOLD", "85")) / 100.0
)


class LectureProgressPayload(BaseModel):
    currentTime: float = 0
    duration: float = 0


class LectureNotePayload(BaseModel):
    text: str = ""
    timestampSeconds: float = 0


class ExamSubmitPayload(BaseModel):
    answers: dict[str, Any] = {}
    terminated: bool = False
    terminationReason: str | None = None
    proctoringLog: list[dict[str, Any]] = []


class DoubtCreatePayload(BaseModel):
    title: str = ""
    courseId: str = ""
    subjectName: str = ""
    topicName: str = ""
    description: str = ""
    attachmentName: str | None = None


class DoubtReplyPayload(BaseModel):
    body: str = ""


class NotificationUpdatePayload(BaseModel):
    read: bool = True


def _get_student_id(conn, auth: dict[str, Any]) -> str:
    seed = get_seed_data()
    default_id = seed["DEMO_STUDENTS"][0]["id"]
    candidate = auth.get("studentId") or auth.get("sub") or default_id
    row = conn.execute(
        "SELECT id FROM students WHERE id = ? OR UPPER(student_id) = UPPER(?)",
        (candidate, candidate),
    ).fetchone()
    return row["id"] if row else default_id


def _get_student_record(conn, auth: dict[str, Any]) -> dict[str, Any]:
    seed = get_seed_data()
    sid = _get_student_id(conn, auth)
    row = conn.execute("SELECT * FROM students WHERE id = ?", (sid,)).fetchone()
    return serialize_student(row) or seed["DEMO_STUDENTS"][0]


def _get_progress_map(conn, student_id: str) -> dict[str, dict[str, Any]]:
    rows = conn.execute(
        "SELECT * FROM lecture_progress WHERE student_id = ?", (student_id,)
    ).fetchall()
    return {
        r["lecture_id"]: {
            "lastPosition": r["last_position"],
            "duration": r["duration"],
            "completed": bool(r["completed"]),
            "updatedAt": r["updated_at"],
        }
        for r in rows
    }


def _compute_course_stats(
    lectures: list[dict[str, Any]], course_id: str, progress_map: dict[str, dict[str, Any]]
) -> dict[str, Any]:
    course_lectures = [l for l in lectures if l["courseId"] == course_id]
    total = len(course_lectures)
    completed = sum(
        1 for l in course_lectures if progress_map.get(l["id"], {}).get("completed")
    )
    pending = max(0, total - completed)
    percentage = round((completed / total) * 100) if total > 0 else 0
    return {
        "totalLectures": total,
        "completedLectures": completed,
        "pendingLectures": pending,
        "percentage": percentage,
    }


def _hydrate_exam_row(row, attempt_row) -> dict[str, Any]:
    attempts_used = (
        row["base_attempts_used"] + 1 if attempt_row else row["base_attempts_used"]
    )
    status = attempt_row["status"] if attempt_row else row["base_status"]
    out: dict[str, Any] = {
        "id": row["id"],
        "title": row["title"],
        "testFormat": row["test_format"],
        "courseId": row["course_id"],
        "date": row["date"],
        "timeWindow": row["time_window"],
        "durationMinutes": row["duration_minutes"],
        "maximumMarks": row["maximum_marks"],
        "allowedAttempts": row["allowed_attempts"],
        "attemptsUsed": attempts_used,
        "status": status,
        "publishResultImmediately": bool(row["publish_result_immediately"]),
        "submittedAt": (
            attempt_row["submitted_at"] if attempt_row else row["submitted_at"]
        ),
        "instructions": json.loads(row["instructions_json"] or "[]"),
        "questions": json.loads(row["questions_json"] or "[]"),
    }
    if row["passing_marks"] is not None:
        out["passingMarks"] = row["passing_marks"]
    if attempt_row and attempt_row["termination_reason"]:
        out["terminationReason"] = attempt_row["termination_reason"]
    if attempt_row and attempt_row["proctoring_log_json"]:
        out["proctoringLog"] = json.loads(attempt_row["proctoring_log_json"])
    return out


def _serialize_result_row(row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "examId": row["exam_id"],
        "examName": row["exam_name"],
        "courseId": row["course_id"],
        "courseName": row["course_name"],
        "examDate": row["exam_date"],
        "publishedDate": row["published_date"],
        "isPublished": bool(row["is_published"]),
        "marksObtained": row["marks_obtained"],
        "maximumMarks": row["maximum_marks"],
        "percentage": row["percentage"],
        "grade": row["grade"],
        "status": row["status"],
        "feedback": row["feedback"],
        "sections": json.loads(row["sections_json"] or "[]"),
        "questionBreakdown": json.loads(row["question_breakdown_json"] or "[]"),
    }


def _serialize_doubt_row(row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "referenceNo": row["reference_no"],
        "title": row["title"],
        "courseId": row["course_id"],
        "subjectName": row["subject_name"],
        "topicName": row["topic_name"],
        "description": row["description"],
        "attachmentName": row["attachment_name"],
        "status": row["status"],
        "createdAt": row["created_at"],
        "messages": json.loads(row["messages_json"] or "[]"),
    }


def _serialize_notification_row(row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "category": row["category"],
        "title": row["title"],
        "message": row["message"],
        "createdAt": row["created_at"],
        "read": bool(row["is_read"]),
        "link": row["link"],
    }


# --- COURSES ---
@router.get("/courses/enrolled")
def get_enrolled_courses(auth: dict[str, Any] = Depends(require_auth)):
    seed = get_seed_data()
    courses = seed.get("COURSES", [])
    instructors = {i["id"]: i for i in seed.get("INSTRUCTORS", [])}
    lectures = seed.get("LECTURES", [])

    with get_conn() as conn:
        student = _get_student_record(conn, auth)
        enrolled_ids = set(
            student.get("enrolledCourseIds") or [c["id"] for c in courses]
        )
        progress_map = _get_progress_map(conn, student["id"])

    result = []
    for course in courses:
        if course["id"] not in enrolled_ids:
            continue
        stats = _compute_course_stats(lectures, course["id"], progress_map)
        result.append(
            {
                **course,
                "instructor": instructors.get(course.get("instructorId")),
                **stats,
                "computedStatus": (
                    "Completed" if stats["percentage"] == 100 else course["status"]
                ),
            }
        )
    return result


@router.get("/courses/{course_id}")
def get_course_by_id(course_id: str, auth: dict[str, Any] = Depends(require_auth)):
    seed = get_seed_data()
    courses = seed.get("COURSES", [])
    instructors = {i["id"]: i for i in seed.get("INSTRUCTORS", [])}
    lectures = seed.get("LECTURES", [])

    with get_conn() as conn:
        student = _get_student_record(conn, auth)
        enrolled_ids = set(
            student.get("enrolledCourseIds") or [c["id"] for c in courses]
        )
        if course_id not in enrolled_ids:
            raise HTTPException(
                status_code=403, detail="You are not enrolled in this course."
            )
        course = next((c for c in courses if c["id"] == course_id), None)
        if not course:
            raise HTTPException(status_code=404, detail="Course not found.")
        progress_map = _get_progress_map(conn, student["id"])

    stats = _compute_course_stats(lectures, course["id"], progress_map)
    return {
        **course,
        "instructor": instructors.get(course.get("instructorId")),
        **stats,
        "computedStatus": (
            "Completed" if stats["percentage"] == 100 else course["status"]
        ),
    }


# --- LECTURES (Recorded, Live, & Timestamped Notes) ---
@router.get("/lectures")
def get_lectures(
    courseId: str | None = Query(default=None),
    auth: dict[str, Any] = Depends(require_auth),
):
    seed = get_seed_data()
    all_lectures = seed.get("LECTURES", [])
    items = (
        [l for l in all_lectures if l["courseId"] == courseId]
        if courseId
        else all_lectures
    )

    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)
        progress_map = _get_progress_map(conn, student_id)
        fav_rows = conn.execute(
            "SELECT lecture_id FROM lecture_favorites WHERE student_id = ?",
            (student_id,),
        ).fetchall()
        fav_set = {r["lecture_id"] for r in fav_rows}

    hydrated = []
    for lec in items:
        prog = progress_map.get(
            lec["id"],
            {
                "lastPosition": 0,
                "duration": lec["durationSeconds"],
                "completed": False,
            },
        )
        duration = prog.get("duration") or lec["durationSeconds"]
        duration_label = (
            format_duration_seconds(prog["duration"])
            if prog.get("duration") and prog["duration"] > 0
            else lec["durationLabel"]
        )
        hydrated.append(
            {
                **lec,
                "durationSeconds": duration,
                "durationLabel": duration_label,
                "lastPosition": prog.get("lastPosition") or 0,
                "completed": bool(prog.get("completed")),
                "isFavorite": lec["id"] in fav_set,
            }
        )
    return hydrated


@router.get("/lectures/live")
def get_live_lectures(courseId: str | None = Query(default=None)):
    live_lectures = get_seed_data().get("LIVE_LECTURES", [])
    if courseId:
        return [l for l in live_lectures if l["courseId"] == courseId]
    return live_lectures


@router.put("/lectures/{lecture_id}/progress")
def save_lecture_progress(
    lecture_id: str,
    payload: LectureProgressPayload,
    auth: dict[str, Any] = Depends(require_auth),
):
    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)
        prev = conn.execute(
            "SELECT * FROM lecture_progress WHERE student_id = ? AND lecture_id = ?",
            (student_id, lecture_id),
        ).fetchone()
        safe_duration = payload.duration or (prev["duration"] if prev else 0) or 1
        ratio = payload.currentTime / safe_duration
        is_completed = bool(prev["completed"]) if prev else False
        is_completed = is_completed or ratio >= WATCH_COMPLETION_THRESHOLD
        last_pos = int(payload.currentTime or 0)
        int_dur = int(safe_duration)
        updated_at = datetime.now(timezone.utc).isoformat()

        conn.execute(
            """
            INSERT INTO lecture_progress (student_id, lecture_id, last_position, duration, completed, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(student_id, lecture_id) DO UPDATE SET
              last_position = excluded.last_position,
              duration = excluded.duration,
              completed = excluded.completed,
              updated_at = excluded.updated_at
            """,
            (
                student_id,
                lecture_id,
                last_pos,
                int_dur,
                1 if is_completed else 0,
                updated_at,
            ),
        )
        conn.commit()

    return {
        "lastPosition": last_pos,
        "duration": int_dur,
        "completed": is_completed,
        "updatedAt": updated_at,
    }


@router.post("/lectures/{lecture_id}/favorite")
def toggle_lecture_favorite(
    lecture_id: str, auth: dict[str, Any] = Depends(require_auth)
):
    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)
        exists = conn.execute(
            "SELECT 1 FROM lecture_favorites WHERE student_id = ? AND lecture_id = ?",
            (student_id, lecture_id),
        ).fetchone()
        if exists:
            conn.execute(
                "DELETE FROM lecture_favorites WHERE student_id = ? AND lecture_id = ?",
                (student_id, lecture_id),
            )
            conn.commit()
            return {"lectureId": lecture_id, "isFavorite": False}
        conn.execute(
            "INSERT INTO lecture_favorites (student_id, lecture_id) VALUES (?, ?)",
            (student_id, lecture_id),
        )
        conn.commit()
        return {"lectureId": lecture_id, "isFavorite": True}


def _fetch_lecture_notes(conn, student_id: str, lecture_id: str) -> list[dict[str, Any]]:
    rows = conn.execute(
        """
        SELECT id, text, timestamp_seconds AS timestampSeconds, created_at AS createdAt
        FROM lecture_notes
        WHERE student_id = ? AND lecture_id = ?
        ORDER BY created_at DESC
        """,
        (student_id, lecture_id),
    ).fetchall()
    return [dict(r) for r in rows]


@router.get("/lectures/{lecture_id}/notes")
def get_lecture_notes(lecture_id: str, auth: dict[str, Any] = Depends(require_auth)):
    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)
        return _fetch_lecture_notes(conn, student_id, lecture_id)


@router.post("/lectures/{lecture_id}/notes", status_code=201)
def create_lecture_note(
    lecture_id: str,
    payload: LectureNotePayload,
    auth: dict[str, Any] = Depends(require_auth),
):
    clean_text = payload.text.strip()
    if not clean_text:
        raise HTTPException(status_code=400, detail="Note text is required.")

    note_id = f"note-{int(time.time() * 1000)}"
    ts_sec = max(0, int(payload.timestampSeconds or 0))
    created_at = datetime.now(timezone.utc).isoformat()

    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)
        conn.execute(
            """
            INSERT INTO lecture_notes (id, student_id, lecture_id, text, timestamp_seconds, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (note_id, student_id, lecture_id, clean_text, ts_sec, created_at),
        )
        conn.commit()
        return _fetch_lecture_notes(conn, student_id, lecture_id)


@router.delete("/lectures/{lecture_id}/notes/{note_id}")
def delete_lecture_note(
    lecture_id: str, note_id: str, auth: dict[str, Any] = Depends(require_auth)
):
    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)
        conn.execute(
            "DELETE FROM lecture_notes WHERE id = ? AND student_id = ? AND lecture_id = ?",
            (note_id, student_id, lecture_id),
        )
        conn.commit()
        return _fetch_lecture_notes(conn, student_id, lecture_id)


# --- STUDY MATERIALS ---
@router.get("/materials")
def get_materials(
    courseId: str | None = Query(default=None),
    fileType: str | None = Query(default=None),
    search: str | None = Query(default=None),
):
    items = list(get_seed_data().get("STUDY_MATERIALS", []))
    if courseId and courseId != "all":
        items = [m for m in items if m["courseId"] == courseId]
    if fileType and fileType != "all":
        ft_upper = fileType.upper()
        items = [m for m in items if m["fileType"].upper() == ft_upper]
    if search:
        q = search.lower()
        items = [
            m
            for m in items
            if q in m["title"].lower() or q in m["fileName"].lower()
        ]
    items.sort(key=lambda m: m.get("uploadedAt", ""), reverse=True)
    return items


# --- EXAMS & SUBMISSIONS ---
@router.get("/exams")
def get_exams(auth: dict[str, Any] = Depends(require_auth)):
    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)
        exam_rows = conn.execute("SELECT * FROM exams").fetchall()
        attempt_rows = conn.execute(
            "SELECT * FROM exam_attempts WHERE student_id = ?", (student_id,)
        ).fetchall()
        attempt_map = {a["exam_id"]: a for a in attempt_rows}
        return [_hydrate_exam_row(r, attempt_map.get(r["id"])) for r in exam_rows]


@router.get("/exams/{exam_id}")
def get_exam_by_id(exam_id: str, auth: dict[str, Any] = Depends(require_auth)):
    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)
        row = conn.execute("SELECT * FROM exams WHERE id = ?", (exam_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Examination not found.")
        attempt_row = conn.execute(
            "SELECT * FROM exam_attempts WHERE student_id = ? AND exam_id = ?",
            (student_id, exam_id),
        ).fetchone()
        return _hydrate_exam_row(row, attempt_row)


@router.get("/exams/{exam_id}/draft")
def get_exam_draft(exam_id: str, auth: dict[str, Any] = Depends(require_auth)):
    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)
        row = conn.execute(
            "SELECT draft_json FROM exam_drafts WHERE student_id = ? AND exam_id = ?",
            (student_id, exam_id),
        ).fetchone()
        return json.loads(row["draft_json"]) if row else None


@router.put("/exams/{exam_id}/draft")
def save_exam_draft(
    exam_id: str, payload: dict[str, Any], auth: dict[str, Any] = Depends(require_auth)
):
    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)
        conn.execute(
            """
            INSERT INTO exam_drafts (student_id, exam_id, draft_json, updated_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(student_id, exam_id) DO UPDATE SET
              draft_json = excluded.draft_json,
              updated_at = excluded.updated_at
            """,
            (
                student_id,
                exam_id,
                json.dumps(payload),
                datetime.now(timezone.utc).isoformat(),
            ),
        )
        conn.commit()
    return payload


@router.post("/exams/{exam_id}/submit")
def submit_exam(
    exam_id: str,
    payload: ExamSubmitPayload,
    auth: dict[str, Any] = Depends(require_auth),
):
    courses = get_seed_data().get("COURSES", [])
    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)
        row = conn.execute("SELECT * FROM exams WHERE id = ?", (exam_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Examination not found.")

        prev_attempt = conn.execute(
            "SELECT * FROM exam_attempts WHERE student_id = ? AND exam_id = ?",
            (student_id, exam_id),
        ).fetchone()
        attempts_used = (
            row["base_attempts_used"] + 1 if prev_attempt else row["base_attempts_used"]
        )
        if attempts_used >= row["allowed_attempts"]:
            raise HTTPException(
                status_code=409,
                detail="Maximum allowed attempts reached. Duplicate submissions are blocked.",
            )

        questions = json.loads(row["questions_json"] or "[]")
        obtained = 0
        question_breakdown = []
        section_totals: dict[str, dict[str, Any]] = {}

        for idx, q in enumerate(questions):
            ans = payload.answers.get(q["id"])
            score = 0
            q_type = q.get("type")

            if q_type in ("mcq", "true_false"):
                if ans and ans == q.get("correctAnswer"):
                    score = q["marks"]
            elif q_type == "fill_blank":
                if (
                    ans
                    and isinstance(ans, str)
                    and ans.strip().lower() == str(q.get("correctAnswer", "")).strip().lower()
                ):
                    score = q["marks"]
            elif q_type == "msq":
                selected = sorted(ans) if isinstance(ans, list) else []
                expected = (
                    sorted(q.get("correctAnswer"))
                    if isinstance(q.get("correctAnswer"), list)
                    else []
                )
                if selected == expected:
                    score = q["marks"]
            elif q_type == "descriptive":
                if ans and len(str(ans).strip()) >= 25:
                    score = round(q["marks"] * 0.8)

            obtained += score
            sec_name = q.get("section") or "General"
            if sec_name not in section_totals:
                section_totals[sec_name] = {"name": sec_name, "obtained": 0, "max": 0}
            section_totals[sec_name]["obtained"] += score
            section_totals[sec_name]["max"] += q["marks"]

            question_breakdown.append(
                {
                    "qNo": f"Q{idx + 1}",
                    "topic": sec_name,
                    "obtained": score,
                    "max": q["marks"],
                }
            )

        max_marks = row["maximum_marks"]
        percentage = round((obtained / max_marks) * 100) if max_marks > 0 else 0
        grade = calculate_grade(percentage)
        pass_status = "Pass" if percentage >= 40 else "Fail"
        submitted_at = datetime.now(timezone.utc).isoformat()
        attempt_status = "Terminated" if payload.terminated else "Completed"
        attempt_id = f"att-{int(time.time() * 1000)}"

        conn.execute(
            """
            INSERT INTO exam_attempts (id, student_id, exam_id, status, submitted_at, termination_reason, proctoring_log_json, answers_json)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                attempt_id,
                student_id,
                exam_id,
                attempt_status,
                submitted_at,
                payload.terminationReason,
                json.dumps(payload.proctoringLog or []),
                json.dumps(payload.answers or {}),
            ),
        )
        conn.execute(
            "DELETE FROM exam_drafts WHERE student_id = ? AND exam_id = ?",
            (student_id, exam_id),
        )

        course = next((c for c in courses if c["id"] == row["course_id"]), None)
        is_published = (not payload.terminated) and bool(row["publish_result_immediately"])
        today_str = submitted_at.split("T")[0]
        result_id = f"res-{int(time.time() * 1000)}"
        if payload.terminated:
            feedback = f"Examination terminated by proctoring ({payload.terminationReason or 'rule violation'})."
        elif row["publish_result_immediately"]:
            feedback = "Auto-graded examination completed. Review section-wise performance below."
        else:
            feedback = "Submitted for faculty review. Official results will be published after grading."

        conn.execute(
            """
            INSERT INTO results (
              id, student_id, exam_id, exam_name, course_id, course_name, exam_date,
              published_date, is_published, marks_obtained, maximum_marks, percentage,
              grade, status, feedback, sections_json, question_breakdown_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                result_id,
                student_id,
                row["id"],
                row["title"],
                row["course_id"],
                course["title"] if course else "Course Examination",
                today_str,
                today_str if is_published else None,
                1 if is_published else 0,
                obtained,
                max_marks,
                percentage,
                grade,
                pass_status,
                feedback,
                json.dumps(list(section_totals.values())),
                json.dumps(question_breakdown),
            ),
        )
        conn.commit()

        attempt_row = conn.execute(
            "SELECT * FROM exam_attempts WHERE id = ?", (attempt_id,)
        ).fetchone()
        result_row = conn.execute(
            "SELECT * FROM results WHERE id = ?", (result_id,)
        ).fetchone()

        return {
            "exam": _hydrate_exam_row(row, attempt_row),
            "result": _serialize_result_row(result_row),
        }


# --- RESULTS ---
@router.get("/results/published")
def get_published_results(auth: dict[str, Any] = Depends(require_auth)):
    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)
        rows = conn.execute(
            "SELECT * FROM results WHERE student_id = ? AND is_published = 1",
            (student_id,),
        ).fetchall()
        return [_serialize_result_row(r) for r in rows]


@router.get("/results/{result_id}")
def get_result_by_id(result_id: str, auth: dict[str, Any] = Depends(require_auth)):
    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)
        row = conn.execute(
            "SELECT * FROM results WHERE id = ? AND student_id = ? AND is_published = 1",
            (result_id, student_id),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Published result not found.")
        return _serialize_result_row(row)


# --- VIVAS ---
@router.get("/vivas")
def get_vivas():
    with get_conn() as conn:
        rows = conn.execute("SELECT data_json FROM vivas").fetchall()
        return [json.loads(r["data_json"]) for r in rows]


# --- DOUBTS ---
@router.get("/doubts")
def get_doubts(auth: dict[str, Any] = Depends(require_auth)):
    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)
        rows = conn.execute(
            "SELECT * FROM doubts WHERE student_id = ? ORDER BY created_at DESC",
            (student_id,),
        ).fetchall()
        return [_serialize_doubt_row(r) for r in rows]


@router.post("/doubts", status_code=201)
def create_doubt(
    payload: DoubtCreatePayload, auth: dict[str, Any] = Depends(require_auth)
):
    clean_title = payload.title.strip()
    clean_desc = payload.description.strip()
    if not clean_title or not clean_desc:
        raise HTTPException(
            status_code=400, detail="Title and description are required."
        )

    now = datetime.now(timezone.utc).isoformat()
    doubt_id = f"dbt-{int(time.time() * 1000)}"
    ref_no = f"DBT-2026-{random.randint(100, 999)}"

    with get_conn() as conn:
        student = _get_student_record(conn, auth)
        messages = [
            {
                "id": f"m-{int(time.time() * 1000)}",
                "senderRole": "STUDENT",
                "senderName": student["name"],
                "timestamp": now,
                "body": clean_desc,
            }
        ]
        conn.execute(
            """
            INSERT INTO doubts (
              id, student_id, reference_no, title, course_id, subject_name, topic_name,
              description, attachment_name, status, created_at, messages_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?)
            """,
            (
                doubt_id,
                student["id"],
                ref_no,
                clean_title,
                payload.courseId,
                payload.subjectName,
                payload.topicName,
                clean_desc,
                payload.attachmentName,
                now,
                json.dumps(messages),
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM doubts WHERE id = ?", (doubt_id,)).fetchone()
        return _serialize_doubt_row(row)


@router.post("/doubts/{doubt_id}/reply")
def reply_doubt(
    doubt_id: str,
    payload: DoubtReplyPayload,
    auth: dict[str, Any] = Depends(require_auth),
):
    clean_body = payload.body.strip()
    if not clean_body:
        raise HTTPException(status_code=400, detail="Reply body is required.")

    with get_conn() as conn:
        student = _get_student_record(conn, auth)
        row = conn.execute(
            "SELECT * FROM doubts WHERE id = ? AND student_id = ?",
            (doubt_id, student["id"]),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Doubt ticket not found.")

        messages = json.loads(row["messages_json"] or "[]")
        messages.append(
            {
                "id": f"m-{int(time.time() * 1000)}",
                "senderRole": "STUDENT",
                "senderName": student["name"],
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "body": clean_body,
            }
        )
        next_status = "In Progress" if row["status"] == "Closed" else row["status"]
        conn.execute(
            "UPDATE doubts SET status = ?, messages_json = ? WHERE id = ?",
            (next_status, json.dumps(messages), doubt_id),
        )
        conn.commit()
        updated = conn.execute(
            "SELECT * FROM doubts WHERE id = ?", (doubt_id,)
        ).fetchone()
        return _serialize_doubt_row(updated)


# --- NOTIFICATIONS ---
@router.get("/notifications")
def get_notifications(auth: dict[str, Any] = Depends(require_auth)):
    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)
        rows = conn.execute(
            "SELECT * FROM notifications WHERE student_id = ? ORDER BY created_at DESC",
            (student_id,),
        ).fetchall()
        return [_serialize_notification_row(r) for r in rows]


@router.put("/notifications/mark-all-read")
def mark_all_notifications_read(auth: dict[str, Any] = Depends(require_auth)):
    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)
        conn.execute(
            "UPDATE notifications SET is_read = 1 WHERE student_id = ?",
            (student_id,),
        )
        conn.commit()
        rows = conn.execute(
            "SELECT * FROM notifications WHERE student_id = ? ORDER BY created_at DESC",
            (student_id,),
        ).fetchall()
        return [_serialize_notification_row(r) for r in rows]


@router.put("/notifications/{notif_id}")
def toggle_notification_read(
    notif_id: str,
    payload: NotificationUpdatePayload,
    auth: dict[str, Any] = Depends(require_auth),
):
    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)
        conn.execute(
            "UPDATE notifications SET is_read = ? WHERE id = ? AND student_id = ?",
            (1 if payload.read else 0, notif_id, student_id),
        )
        conn.commit()
        rows = conn.execute(
            "SELECT * FROM notifications WHERE student_id = ? ORDER BY created_at DESC",
            (student_id,),
        ).fetchall()
        return [_serialize_notification_row(r) for r in rows]


# --- DEMO RESET ---
@router.post("/demo/reset")
def reset_student_demo_data(auth: dict[str, Any] = Depends(require_auth)):
    seed = get_seed_data()
    now_iso = datetime.now(timezone.utc).isoformat()

    with get_conn() as conn:
        student_id = _get_student_id(conn, auth)

        # Reset exams (attempts & drafts), lecture state, results, doubts, and notifications
        conn.execute("DELETE FROM exam_attempts WHERE student_id = ?", (student_id,))
        conn.execute("DELETE FROM exam_drafts WHERE student_id = ?", (student_id,))
        conn.execute("DELETE FROM lecture_progress WHERE student_id = ?", (student_id,))
        conn.execute("DELETE FROM lecture_favorites WHERE student_id = ?", (student_id,))
        conn.execute("DELETE FROM lecture_notes WHERE student_id = ?", (student_id,))
        conn.execute("DELETE FROM results WHERE student_id = ?", (student_id,))
        conn.execute("DELETE FROM doubts WHERE student_id = ?", (student_id,))
        conn.execute("DELETE FROM notifications WHERE student_id = ?", (student_id,))

        for lec_id, prog in seed.get("INITIAL_LECTURE_PROGRESS", {}).items():
            conn.execute(
                """
                INSERT INTO lecture_progress (student_id, lecture_id, last_position, duration, completed, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    student_id,
                    lec_id,
                    prog.get("lastPosition", 0),
                    prog.get("duration", 0),
                    1 if prog.get("completed") else 0,
                    prog.get("updatedAt") or now_iso,
                ),
            )

        for lec_id in seed.get("INITIAL_FAVORITE_LECTURES", []):
            conn.execute(
                "INSERT INTO lecture_favorites (student_id, lecture_id) VALUES (?, ?)",
                (student_id, lec_id),
            )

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
                    f"{student_id}-{r['id']}",
                    student_id,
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

        for d in seed.get("DOUBTS", []):
            conn.execute(
                """
                INSERT INTO doubts (
                  id, student_id, reference_no, title, course_id, subject_name, topic_name,
                  description, attachment_name, status, created_at, messages_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    f"{student_id}-{d['id']}",
                    student_id,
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

        for n in seed.get("NOTIFICATIONS", []):
            conn.execute(
                """
                INSERT INTO notifications (id, student_id, category, title, message, created_at, is_read, link)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    f"{student_id}-{n['id']}",
                    student_id,
                    n["category"],
                    n["title"],
                    n["message"],
                    n["createdAt"],
                    1 if n.get("read") else 0,
                    n.get("link", "/notifications"),
                ),
            )

        conn.commit()

    return {"success": True, "message": "Demo workspace reset to initial state."}
