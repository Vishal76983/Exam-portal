import json
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from server.auth import sign_token, verify_password
from server.db import get_conn

router = APIRouter()

ROLE_REDIRECTS = {
    "student": "/student",
    "teacher": "/teacher",
    "admin": "/admin",
}


class ErpLoginPayload(BaseModel):
    role: str = ""
    userId: str = ""
    password: str = ""
    rememberMe: bool = False


def _read_erp_store(conn, key: str) -> dict[str, Any]:
    row = conn.execute(
        "SELECT data_json FROM erp_store WHERE store_key = ?", (key,)
    ).fetchone()
    return json.loads(row["data_json"]) if row else {}


def _write_erp_store(conn, key: str, value: dict[str, Any]) -> None:
    conn.execute(
        """
        INSERT INTO erp_store (store_key, data_json, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(store_key) DO UPDATE SET
          data_json = excluded.data_json,
          updated_at = excluded.updated_at
        """,
        (key, json.dumps(value), datetime.now(timezone.utc).isoformat()),
    )
    conn.commit()


@router.post("/auth/login")
def erp_login(payload: ErpLoginPayload):
    clean_role = payload.role.strip().lower()
    clean_user_id = payload.userId.strip()

    if clean_role not in ROLE_REDIRECTS:
        raise HTTPException(
            status_code=400,
            detail="Please select a valid portal role before signing in.",
        )
    if not clean_user_id or not payload.password.strip():
        raise HTTPException(
            status_code=400,
            detail="Please enter both your ID and password.",
        )

    with get_conn() as conn:
        account = conn.execute(
            """
            SELECT * FROM erp_accounts
            WHERE UPPER(user_id) = UPPER(?) OR (email != '' AND LOWER(email) = LOWER(?))
            """,
            (clean_user_id, clean_user_id),
        ).fetchone()

    if not account:
        raise HTTPException(
            status_code=401,
            detail=(
                "Invalid ERP ID or password. Seeded IDs: "
                "AITM-2026-CS042 (Student@123), TCH-2026-0412 (Teacher@123), ADM-2026-001 (Admin@123)."
            ),
        )

    if account["role"].lower() != clean_role:
        label_map = {"student": "Student", "teacher": "Teacher", "admin": "Admin"}
        assigned_label = label_map.get(account["role"], account["role"])
        raise HTTPException(
            status_code=403,
            detail=(
                f"Role mismatch: Your ERP account belongs to the {assigned_label} role. "
                f'Please select "{assigned_label}" and try again.'
            ),
        )

    if not verify_password(payload.password, account["password_hash"]):
        raise HTTPException(
            status_code=401,
            detail="Invalid ERP password. Please check your credentials and try again.",
        )

    token = sign_token(
        {
            "sub": account["student_profile_id"] or account["user_id"],
            "studentId": account["student_profile_id"] or None,
            "erpUserId": account["user_id"],
            "role": "STUDENT" if clean_role == "student" else clean_role.upper(),
            "erpRole": clean_role,
            "rememberMe": bool(payload.rememberMe),
        }
    )

    out: dict[str, Any] = {
        "success": True,
        "role": clean_role,
        "userId": account["user_id"],
        "name": account["name"],
        "token": token,
        "redirectUrl": ROLE_REDIRECTS[clean_role],
    }
    if account["student_profile_id"]:
        out["studentProfileId"] = account["student_profile_id"]
    return out


@router.post("/auth/logout")
def erp_logout():
    return {"success": True}


@router.get("/state")
def get_erp_state():
    with get_conn() as conn:
        return _read_erp_store(conn, "teacher_portal_state")


@router.put("/state")
def put_erp_state(payload: dict[str, Any]):
    with get_conn() as conn:
        _write_erp_store(conn, "teacher_portal_state", payload)
    return {"success": True}


@router.get("/admin/state")
def get_admin_state():
    with get_conn() as conn:
        return _read_erp_store(conn, "admin_portal_state")


@router.put("/admin/state")
def put_admin_state(payload: dict[str, Any]):
    with get_conn() as conn:
        _write_erp_store(conn, "admin_portal_state", payload)
    return {"success": True}


@router.get("/teacher/dashboard")
def teacher_dashboard():
    with get_conn() as conn:
        return _read_erp_store(conn, "teacher_portal_state").get("dashboard", {})


@router.get("/teacher/profile")
def teacher_profile():
    with get_conn() as conn:
        teacher = _read_erp_store(conn, "teacher_portal_state").get("teacher", {})
    return {
        **teacher,
        "accountStatus": "Active",
        "erpConnectionStatus": "Connected & Synchronized",
        "lastLoginAt": datetime.now().strftime("%d %b %Y, %I:%M %p"),
    }


@router.get("/teacher/courses")
def teacher_courses():
    with get_conn() as conn:
        return _read_erp_store(conn, "teacher_portal_state").get("courses", [])


@router.get("/teacher/lectures")
def teacher_lectures():
    with get_conn() as conn:
        return _read_erp_store(conn, "teacher_portal_state").get("lectures", [])


@router.post("/teacher/lectures", status_code=201)
def create_teacher_lecture(lecture: dict[str, Any]):
    if not lecture.get("topic"):
        raise HTTPException(
            status_code=400, detail="Lecture payload with topic is required."
        )
    with get_conn() as conn:
        state = _read_erp_store(conn, "teacher_portal_state")
        state["lectures"] = [lecture, *(state.get("lectures") or [])]
        _write_erp_store(conn, "teacher_portal_state", state)
    return lecture


@router.get("/teacher/materials")
def teacher_materials():
    with get_conn() as conn:
        return _read_erp_store(conn, "teacher_portal_state").get("materials", [])


@router.post("/teacher/materials", status_code=201)
def create_teacher_material(material: dict[str, Any]):
    if not material.get("title"):
        raise HTTPException(
            status_code=400, detail="Material payload with title is required."
        )
    with get_conn() as conn:
        state = _read_erp_store(conn, "teacher_portal_state")
        state["materials"] = [material, *(state.get("materials") or [])]
        _write_erp_store(conn, "teacher_portal_state", state)
    return material


@router.get("/teacher/examinations")
def teacher_examinations():
    with get_conn() as conn:
        return _read_erp_store(conn, "teacher_portal_state").get("examinations", [])


@router.post("/teacher/examinations", status_code=201)
def create_teacher_exam(exam: dict[str, Any]):
    if not exam.get("name"):
        raise HTTPException(
            status_code=400, detail="Examination payload with name is required."
        )
    with get_conn() as conn:
        state = _read_erp_store(conn, "teacher_portal_state")
        state["erpExaminations"] = [exam, *(state.get("erpExaminations") or [])]
        state["examinations"] = [exam, *(state.get("examinations") or [])]
        _write_erp_store(conn, "teacher_portal_state", state)
    return exam


@router.post("/teacher/results/submit")
def submit_teacher_results(payload: dict[str, Any]):
    exam_id = payload.get("examId")
    entries = payload.get("entries")
    if not exam_id or not isinstance(entries, list):
        raise HTTPException(
            status_code=400, detail="examId and entries array are required."
        )
    with get_conn() as conn:
        state = _read_erp_store(conn, "teacher_portal_state")
        exam_results = state.get("examResults") or {}
        exam_results[exam_id] = entries
        state["examResults"] = exam_results
        _write_erp_store(conn, "teacher_portal_state", state)
    return {"success": True, "examId": exam_id, "count": len(entries)}
