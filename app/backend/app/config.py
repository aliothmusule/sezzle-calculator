"""Application settings (pydantic-settings).

Every setting can be overridden with an environment variable prefixed
``CALCULATOR_`` — e.g. ``CALCULATOR_DATA_DIR``. Defaults keep the history
tape under ``app/backend/data/history.jsonl`` and allow the Vite dev
server (``http://localhost:5173``) through CORS.
"""

from __future__ import annotations

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

__all__ = ["Settings", "settings"]


class Settings(BaseSettings):
    """Settings for the calculator backend."""

    model_config = SettingsConfigDict(env_prefix="CALCULATOR_")

    data_dir: Path = Path(__file__).resolve().parent.parent / "data"
    history_file: str = "history.jsonl"
    history_max_entries: int = 100
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    # Terminal log level for the ``app`` logger tree (e.g. "DEBUG").
    log_level: str = "INFO"

    @property
    def history_path(self) -> Path:
        """Full path of the JSONL history tape."""
        return self.data_dir / self.history_file


settings = Settings()
