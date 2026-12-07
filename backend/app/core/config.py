from pathlib import Path

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    database_url: str = "sqlite:///./college_assistant.db"
    secret_key: str = "development-only-change-me"
    access_token_expire_minutes: int = 60
    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-20b"
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    retrieval_limit: int = 5
    similarity_threshold: float = 0.30
    max_upload_size_mb: int = 20
    upload_dir: str = "./uploads"
    frontend_origin: str = "http://localhost:5173"
    bootstrap_admin_email: str = Field(
        default="admin@college.edu",
        validation_alias=AliasChoices("ADMIN_EMAIL", "BOOTSTRAP_ADMIN_EMAIL"),
    )
    bootstrap_admin_password: str = Field(
        default="ChangeMe123!",
        validation_alias=AliasChoices("ADMIN_PASSWORD", "BOOTSTRAP_ADMIN_PASSWORD"),
    )

    model_config = SettingsConfigDict(env_file=PROJECT_ROOT / ".env", extra="ignore", case_sensitive=False)


settings = Settings()
