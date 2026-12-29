import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from server.db import init_db
from server.routes.erp import router as erp_router
from server.routes.lms import router as lms_router
from server.routes.student_auth import router as student_auth_router


def _load_dotenv(env_path: Path) -> None:
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        os.environ.setdefault(key.strip(), val.strip().strip('"').strip("'"))


_load_dotenv(Path(__file__).resolve().parent.parent / ".env")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="StreamLine Tech Exam Portal API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(_request: Request, exc: StarletteHTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"success": False, "message": str(exc.detail), "detail": exc.detail},
    )


@app.get("/api/health")
def health_check():
    return {
        "ok": True,
        "service": "StreamLine Tech Exam Portal API (Python / FastAPI)",
        "database": "sqlite3",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


app.include_router(erp_router, prefix="/api/erp", tags=["ERP"])
app.include_router(student_auth_router, prefix="/api", tags=["Student Auth"])
app.include_router(lms_router, prefix="/api", tags=["Student LMS"])


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", "8080"))
    uvicorn.run("server.main:app", host="0.0.0.0", port=port, reload=True)
