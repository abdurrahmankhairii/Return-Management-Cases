from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "postgresql+psycopg2://postgres:postgres@db:5432/return_management"
    ai_mode: str = "auto"
    ai_provider: str = "gemini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    assets_dir: str = "/app/sample-assets"
    uploads_dir: str = "/app/uploads"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def effective_ai_mode(self) -> str:
        mode = self.ai_mode.strip().lower()
        if mode == "mock":
            return "fallback"
        has_gemini = bool(self.gemini_api_key.strip())
        has_openai = bool(self.openai_api_key.strip())
        if mode == "live":
            if self.ai_provider.lower() == "openai" and has_openai:
                return "live"
            if has_gemini or has_openai:
                return "live"
            return "fallback"
        if self.ai_provider.lower() == "openai" and has_openai:
            return "live"
        if has_gemini or has_openai:
            return "live"
        return "fallback"

    @property
    def active_model_label(self) -> str:
        if self.effective_ai_mode == "fallback":
            return "Company X Return Policy Engine"
        if self.ai_provider.lower() == "openai" and self.openai_api_key.strip():
            return self.openai_model
        return self.gemini_model

    def ensure_directories(self) -> None:
        Path(self.assets_dir).mkdir(parents=True, exist_ok=True)
        Path(self.uploads_dir).mkdir(parents=True, exist_ok=True)


settings = Settings()
