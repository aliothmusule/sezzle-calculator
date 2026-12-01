"""History persistence tests: the tape survives a backend restart.

The JSONL file is the source of truth — a new store (or a new app)
built on the same file must see every entry that was written before.
"""

from pathlib import Path

from fastapi.testclient import TestClient

from app.calculator.service import CalculatorService
from app.calculator.store import HistoryStore
from app.config import Settings
from app.main import create_app

from decimal import Decimal


def test_store_persists_across_restart(tmp_path: Path):
    path = tmp_path / "history.jsonl"
    store = HistoryStore(path)
    service = CalculatorService(store)
    service.calculate("add", Decimal("0.1"), Decimal("0.2"))
    service.calculate("multiply", Decimal("3"), Decimal("4"))

    # A brand-new store on the same file — as after a backend restart.
    restarted = HistoryStore(path)
    entries = restarted.list()
    assert len(entries) == 2
    assert entries[0]["operation"] == "multiply"
    assert entries[0]["result"] == "12"
    assert entries[1]["operation"] == "add"
    assert entries[1]["result"] == "0.3"


def test_history_appears_in_api_after_calculation(tmp_path: Path):
    app = create_app(Settings(data_dir=tmp_path))
    with TestClient(app) as client:
        client.post("/api/add", json={"a": "2", "b": "3"})
        history = client.get("/api/history").json()
        assert history["count"] == 1
        entry = history["entries"][0]
        assert entry["operation"] == "add"
        assert entry["a"] == "2"
        assert entry["b"] == "3"
        assert entry["result"] == "5"
        assert entry["expression"] == "2 + 3"
        assert entry["id"]
        assert entry["timestamp"].endswith("Z")

    # Restart the app on the same data dir: the entry is still there.
    restarted_app = create_app(Settings(data_dir=tmp_path))
    with TestClient(restarted_app) as client:
        history = client.get("/api/history").json()
        assert history["count"] == 1
        assert history["entries"][0]["result"] == "5"
