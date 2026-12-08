from pathlib import Path
from typing import List, Union
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


SERVER_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    OLLAMA_URL: str = "http://127.0.0.1:11434"
    OLLAMA_MODEL: str = "qwen3:1.7b"
    PROJECT_NAME: str = "Hệ thống Quản lý Workshop Nội Bộ"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = Field(min_length=32, repr=False)
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=60, gt=0)
    DATABASE_URL: str = f"sqlite:///{(SERVER_DIR / 'tttn_mis_04.db').as_posix()}"
    CORS_ORIGINS: Union[List[str], str] = ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"]

    @field_validator("SECRET_KEY")
    @classmethod
    def reject_previous_demo_secret(cls, value: str) -> str:
        if value == "tttn-mis-04-super-secret-jwt-key-change-in-production":
            raise ValueError("Hãy đặt SECRET_KEY riêng cho môi trường này.")
        return value

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> Union[List[str], str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",")]
        elif isinstance(v, (list, str)):
            return v
        raise ValueError(v)

    model_config = SettingsConfigDict(
        env_file=SERVER_DIR / ".env",
        case_sensitive=True,
        extra="allow",
        hide_input_in_errors=True,
    )


settings = Settings()
