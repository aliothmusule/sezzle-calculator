"""Shared pytest fixtures for the calculator backend tests.

The backend directory is added to ``sys.path`` so ``import app.…`` works
no matter which directory pytest is run from. Every fixture that touches
the history tape uses a fresh temporary directory, so tests never read or
write the real ``app/backend/data/history.jsonl``.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.calculator.service import CalculatorService  # noqa: E402
from app.calculator.store import HistoryStore  # noqa: E402
from app.config import Settings  # noqa: E402
from app.main import create_app  # noqa: E402


@pytest.fixture
def tmp_store(tmp_path: Path) -> HistoryStore:
    """A history store backed by a temporary JSONL file."""
    return HistoryStore(tmp_path / "history.jsonl")


@pytest.fixture
def service(tmp_store: HistoryStore) -> CalculatorService:
    """A calculator service wired to the temporary store."""
    return CalculatorService(tmp_store)


@pytest.fixture
def client(tmp_path: Path) -> TestClient:
    """A TestClient for an app whose tape lives in a temporary directory."""
    app = create_app(Settings(data_dir=tmp_path))
    with TestClient(app) as test_client:
        yield test_client
