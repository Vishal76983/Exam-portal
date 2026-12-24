import json
import secrets
import time
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from server.auth import hash_password, require_auth, sign_token, verify_password
from server.db import get_conn, get_seed_data, serialize_student

router = APIRouter()


class LoginPayload(BaseModel):
    email: str = ""
    password: str = ""
    rememberMe: bool = True


class RegisterPayload(BaseModel):
    name: str = ""
    email: str = ""
    mobile: str = ""
    branch: str = ""
    batch: str = ""
    password: str = ""


class ForgotPasswordPayload(BaseModel):
    email: str = ""


class ResetPasswordPayload(BaseModel):
    email: str = ""
    resetToken: str = ""
    newPassword: str = ""


class UpdatePasswordPayload(BaseModel):
    currentPassword: str = ""
    newPassword: str = ""


def _resolve_student_row(conn, identifier: str):
    return conn.execute(
        "SELECT * FROM students WHERE id = ? OR UPPER(student_id) = UPPER(?)",
        (identifier, identifier),
    ).fetchone()


@router.post("/auth/login")
def login_student(payload: LoginPayload):
    identifier = payload.email.strip()
    if not identifier or not payload.password:
        raise HTTPException(
            status_code=400, detail="Email/Student ID and password are required."
        )

    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM students WHERE LOWER(email) = LOWER(?) OR UPPER(student_id) = UPPER(?)",
            (identifier, identifier),
        ).fetchone()
        if not row or not verify_password(payload.password, row["password_hash"]):
            raise HTTPException(
                status_code=401,
                detail="Invalid student credentials. Try student@streamlinetech.edu / Student@123.",
            )
        user = serialize_student(row)

    token = sign_token(
        {
            "sub": user["id"],
            "studentId": user["id"],
            "studentCode": user["studentId"],
            "role": "STUDENT",
            "erpRole": "student",
        }
    )
    return {
        "token": token,
        "role": user["role"],
        "rememberMe": bool(payload.rememberMe),
        "user": user,
    }


@router.post("/auth/register", status_code=201)
def register_student(payload: RegisterPayload):
    clean_name = payload.name.strip()
    clean_email = payload.email.strip().lower()
    if not clean_name or not clean_email or not payload.password:
        raise HTTPException(
            status_code=400, detail="Name, email, and password are required."
        )
    if len(payload.password) < 6:
        raise HTTPException(
            status_code=400, detail="Password must be at least 6 characters."
        )

    seed = get_seed_data()
    demo_students = seed.get("DEMO_STUDENTS", [])
    enrollment_history = (
        demo_students[0].get("enrollmentHistory", []) if demo_students else []
    )

    with get_conn() as conn:
        existing = conn.execute(
            "SELECT id FROM students WHERE LOWER(email) = LOWER(?)", (clean_email,)
        ).fetchone()
        if existing:
            raise HTTPException(
                status_code=409,
                detail="An account with this email already exists.",
            )

        total_count = conn.execute("SELECT COUNT(*) FROM students").fetchone()[0]
        student_code = f"AITM-2026-CS{43 + total_count:03d}"
        uid = f"stu-{int(time.time() * 1000)}"
        pwd_hash = hash_password(payload.password)
        prefs = {
            "emailAlerts": True,
            "examReminders": True,
            "doubtReplies": True,
            "vivaUpdates": True,
        }
        enrolled_courses = [
            "crs-java",
            "crs-python",
            "crs-web",
            "crs-dbms",
            "crs-dsa",
        ]
        resolved_branch = (
            payload.branch or "Computer Science & Engineering — North Campus"
        )
        resolved_batch = payload.batch or "Batch 2026-A (Full Stack Track)"
        avatar = "https://images.unsplash.com/photo-1599566150163-29194dcaad36?auto=format&fit=crop&w=240&q=80"

        conn.execute(
            """
            INSERT INTO students (
              id, student_id, name, email, password_hash, role, mobile, branch, batch,
              semester, enrollment_year, avatar, address, guardian_contact,
              notification_preferences_json, enrolled_course_ids_json, enrollment_history_json, created_at
            ) VALUES (?, ?, ?, ?, ?, 'STUDENT', ?, ?, ?, 'Semester I', '2026', ?, 'Campus Hostel Block B, Knowledge Park', '', ?, ?, ?, ?)
            """,
            (
                uid,
                student_code,
                clean_name,
                clean_email,
                pwd_hash,
                payload.mobile.strip(),
                resolved_branch,
                resolved_batch,
                avatar,
                json.dumps(prefs),
                json.dumps(enrolled_courses),
                json.dumps(enrollment_history),
                datetime.now(timezone.utc).isoformat(),
            ),
        )

        conn.execute(
            """
            INSERT OR IGNORE INTO erp_accounts (user_id, role, name, email, password_hash, student_profile_id)
            VALUES (?, 'student', ?, ?, ?, ?)
            """,
            (student_code, clean_name, clean_email, pwd_hash, uid),
        )
        conn.commit()

        row = conn.execute("SELECT * FROM students WHERE id = ?", (uid,)).fetchone()
        user = serialize_student(row)

    token = sign_token(
        {
            "sub": user["id"],
            "studentId": user["id"],
            "studentCode": user["studentId"],
            "role": "STUDENT",
            "erpRole": "student",
        }
    )
    return {"token": token, "role": user["role"], "rememberMe": True, "user": user}


@router.post("/auth/forgot-password")
def forgot_password(payload: ForgotPasswordPayload):
    clean_email = payload.email.strip().lower()
    if not clean_email:
        raise HTTPException(status_code=400, detail="Email is required.")

    with get_conn() as conn:
        row = conn.execute(
            "SELECT id FROM students WHERE LOWER(email) = LOWER(?)", (clean_email,)
        ).fetchone()
        if not row:
            raise HTTPException(
                status_code=404,
                detail="No student account found with that email address.",
            )
        reset_token = secrets.token_hex(3).upper()
        expires_at = int(time.time() * 1000) + 15 * 60 * 1000
        conn.execute(
            "INSERT OR REPLACE INTO password_resets (email, token, expires_at) VALUES (?, ?, ?)",
            (clean_email, reset_token, expires_at),
        )
        conn.commit()

    return {
        "message": "Password reset token generated for local environment.",
        "resetToken": reset_token,
    }


@router.post("/auth/reset-password")
def reset_password(payload: ResetPasswordPayload):
    clean_email = payload.email.strip().lower()
    if not clean_email or not payload.resetToken or not payload.newPassword:
        raise HTTPException(
            status_code=400,
            detail="Email, reset token, and new password are required.",
        )
    if len(payload.newPassword) < 6:
        raise HTTPException(
            status_code=400, detail="New password must be at least 6 characters."
        )

    with get_conn() as conn:
        token_row = conn.execute(
            "SELECT * FROM password_resets WHERE LOWER(email) = LOWER(?)",
            (clean_email,),
        ).fetchone()
        if (
            not token_row
            or token_row["token"].upper() != payload.resetToken.strip().upper()
            or int(time.time() * 1000) > int(token_row["expires_at"])
        ):
            raise HTTPException(
                status_code=400, detail="Invalid or expired reset verification token."
            )

        new_hash = hash_password(payload.newPassword)
        conn.execute(
            "UPDATE students SET password_hash = ? WHERE LOWER(email) = LOWER(?)",
            (new_hash, clean_email),
        )
        conn.execute(
            "UPDATE erp_accounts SET password_hash = ? WHERE LOWER(email) = LOWER(?)",
            (new_hash, clean_email),
        )
        conn.execute(
            "DELETE FROM password_resets WHERE LOWER(email) = LOWER(?)",
            (clean_email,),
        )
        conn.commit()

    return {"message": "Password updated successfully."}


@router.get("/auth/me")
def get_me(auth: dict[str, Any] = Depends(require_auth)):
    with get_conn() as conn:
        row = _resolve_student_row(
            conn, auth.get("studentId") or auth.get("sub") or "stu-101"
        )
        if not row:
            raise HTTPException(status_code=404, detail="Student session not found.")
        return serialize_student(row)


@router.put("/students/me")
def update_me(updates: dict[str, Any], auth: dict[str, Any] = Depends(require_auth)):
    with get_conn() as conn:
        row = _resolve_student_row(
            conn, auth.get("studentId") or auth.get("sub") or "stu-101"
        )
        if not row:
            raise HTTPException(status_code=404, detail="Student profile not found.")

        existing_prefs = json.loads(row["notification_preferences_json"] or "{}")
        conn.execute(
            """
            UPDATE students
            SET name = ?, mobile = ?, address = ?, guardian_contact = ?, avatar = ?, notification_preferences_json = ?
            WHERE id = ?
            """,
            (
                updates.get("name", row["name"]),
                updates.get("mobile", row["mobile"]),
                updates.get("address", row["address"]),
                updates.get("guardianContact", row["guardian_contact"]),
                updates.get("avatar", row["avatar"]),
                json.dumps(updates.get("notificationPreferences", existing_prefs)),
                row["id"],
            ),
        )
        conn.commit()
        updated = conn.execute(
            "SELECT * FROM students WHERE id = ?", (row["id"],)
        ).fetchone()
        return serialize_student(updated)


@router.put("/students/me/password")
def change_password(
    payload: UpdatePasswordPayload, auth: dict[str, Any] = Depends(require_auth)
):
    if not payload.currentPassword or not payload.newPassword:
        raise HTTPException(
            status_code=400,
            detail="Current password and new password are required.",
        )
    if len(payload.newPassword) < 6:
        raise HTTPException(
            status_code=400, detail="New password must be at least 6 characters."
        )

    with get_conn() as conn:
        row = _resolve_student_row(
            conn, auth.get("studentId") or auth.get("sub") or "stu-101"
        )
        if not row:
            raise HTTPException(status_code=404, detail="Student profile not found.")
        if not verify_password(payload.currentPassword, row["password_hash"]):
            raise HTTPException(
                status_code=400, detail="Current password is incorrect."
            )

        next_hash = hash_password(payload.newPassword)
        conn.execute(
            "UPDATE students SET password_hash = ? WHERE id = ?",
            (next_hash, row["id"]),
        )
        conn.execute(
            "UPDATE erp_accounts SET password_hash = ? WHERE student_profile_id = ?",
            (next_hash, row["id"]),
        )
        conn.commit()

    return {"success": True, "message": "Password updated successfully."}
