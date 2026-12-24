import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from typing import Any

from fastapi import Depends, HTTPException, Request

JWT_SECRET = os.environ.get(
    "JWT_SECRET", "streamlinetech-erp-local-dev-secret-2026"
)


def hash_password(password: str) -> str:
    """Hash a password with scrypt compatible with standard hex salt storage."""
    salt = secrets.token_hex(16)
    derived = hashlib.scrypt(
        str(password).encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=16384,
        r=8,
        p=1,
        dklen=64,
    ).hex()
    return f"{salt}:{derived}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a plaintext password against a stored salt:hex scrypt digest."""
    if not stored_hash or ":" not in stored_hash:
        return False
    salt, original_hex = stored_hash.split(":", 1)
    try:
        derived = hashlib.scrypt(
            str(password).encode("utf-8"),
            salt=salt.encode("utf-8"),
            n=16384,
            r=8,
            p=1,
            dklen=64,
        )
        original = bytes.fromhex(original_hex)
    except ValueError:
        return False
    if len(derived) != len(original):
        return False
    return hmac.compare_digest(derived, original)


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(segment: str) -> bytes:
    padding = "=" * ((4 - len(segment) % 4) % 4)
    return base64.urlsafe_b64decode(segment + padding)


def sign_token(
    payload: dict[str, Any], expires_in_seconds: int = 60 * 60 * 24 * 7
) -> str:
    """Create a signed HS256 JWT token."""
    now = int(time.time())
    header = _b64url_encode(
        json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode(
            "utf-8"
        )
    )
    body = _b64url_encode(
        json.dumps(
            {**payload, "iat": now, "exp": now + expires_in_seconds},
            separators=(",", ":"),
        ).encode("utf-8")
    )
    sig = _b64url_encode(
        hmac.new(
            JWT_SECRET.encode("utf-8"),
            f"{header}.{body}".encode("ascii"),
            hashlib.sha256,
        ).digest()
    )
    return f"{header}.{body}.{sig}"


def verify_token(token: str | None) -> dict[str, Any] | None:
    """Verify an HS256 JWT token and return its claims dict or None."""
    if not token or not isinstance(token, str):
        return None
    parts = token.split(".")
    if len(parts) != 3:
        return None
    header, body, signature = parts
    expected_sig = _b64url_encode(
        hmac.new(
            JWT_SECRET.encode("utf-8"),
            f"{header}.{body}".encode("ascii"),
            hashlib.sha256,
        ).digest()
    )
    if not hmac.compare_digest(signature, expected_sig):
        return None
    try:
        parsed = json.loads(_b64url_decode(body).decode("utf-8"))
        if parsed.get("exp") and int(time.time()) > int(parsed["exp"]):
            return None
        return parsed
    except Exception:
        return None


def require_auth(request: Request) -> dict[str, Any]:
    """FastAPI dependency enforcing Bearer token authentication."""
    auth_header = request.headers.get("authorization") or ""
    token = auth_header[7:].strip() if auth_header.startswith("Bearer ") else ""
    decoded = verify_token(token)
    if not decoded:
        raise HTTPException(
            status_code=401,
            detail="Authentication required. Please sign in again.",
        )
    return decoded
