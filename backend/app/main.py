from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.api import admin, auth, chat, documents
from app.core.config import settings
from app.core.security import hash_password, verify_password
from app.database.session import SessionLocal
from app.models import Category, User

DEFAULT_CATEGORIES = [
    "Admissions",
    "Courses and Academics",
    "Fees and Payments",
    "Examinations",
    "Scholarships",
    "Placements",
    "College Rules",
    "Facilities",
    "Student Services",
    "Hostel Information",
]

def initialize_application() -> None:
    if len(settings.secret_key) < 32 or "replace-this" in settings.secret_key:
        raise RuntimeError("Set SECRET_KEY to a unique random value of at least 32 characters")
    if (
        len(settings.bootstrap_admin_password) < 12
        or settings.bootstrap_admin_password == "ChangeMe123!"
        or "replace-with" in settings.bootstrap_admin_password
    ):
        raise RuntimeError("Set ADMIN_PASSWORD to a unique password of at least 12 characters")
    Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()


@asynccontextmanager
async def lifespan(application):
    initialize_application()
    yield


app = FastAPI(title="College AI Assistant API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth.router, prefix="/api")
app.include_router(documents.router, prefix="/api")
app.include_router(chat.router, prefix="/api")
app.include_router(admin.router, prefix="/api")


def seed_initial_data(db: Session) -> None:
    admin = db.query(User).filter(User.email == settings.bootstrap_admin_email.lower()).first()
    if admin is None:
        db.add(
            User(
                email=settings.bootstrap_admin_email.lower(),
                full_name="College Administrator",
                hashed_password=hash_password(settings.bootstrap_admin_password),
                role="admin",
            )
        )
    elif not verify_password(settings.bootstrap_admin_password, admin.hashed_password):
        admin.hashed_password = hash_password(settings.bootstrap_admin_password)
    existing = {category.name.lower() for category in db.query(Category).all()}
    for name in DEFAULT_CATEGORIES:
        if name.lower() not in existing:
            db.add(Category(name=name))
    db.commit()


@app.get("/api/health")
def health():
    return {"status": "ok"}
