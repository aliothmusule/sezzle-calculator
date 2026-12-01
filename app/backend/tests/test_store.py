"""Unit tests for the JSONL history store.

Covers append/list ordering, the 100-entry cap (file and memory),
clear, corrupt-line tolerance and the missing-file case.
"""

from pathlib import Path

from app.calculator.store import HistoryEntry, HistoryStore


def _entry(i: int) -> HistoryEntry:
    return {
        "id": f"id-{i:03d}",
        "timestamp": "2026-12-04T10:15:00Z",
        "operation": "add",
        "a": str(i),
        "b": "1",
        "result": str(i + 1),
        "expression": f"{i} + 1",
    }


def test_append_then_list_newest_first(tmp_store: HistoryStore):
    tmp_store.append(_entry(1))
    tmp_store.append(_entry(2))
    entries = tmp_store.list()
    assert [e["id"] for e in entries] == ["id-002", "id-001"]
    assert len(tmp_store) == 2


def test_missing_file_gives_empty_store(tmp_path: Path):
    store = HistoryStore(tmp_path / "does-not-exist.jsonl")
    assert store.list() == []
    assert len(store) == 0


def test_cap_at_100_drops_oldest(tmp_path: Path):
    path = tmp_path / "history.jsonl"
    store = HistoryStore(path, max_entries=100)
    for i in range(101):
        store.append(_entry(i))
    entries = store.list()
    assert len(entries) == 100
    # The oldest entry (id-000) was dropped; the newest is first.
    assert entries[0]["id"] == "id-100"
    assert entries[-1]["id"] == "id-001"
    assert "id-000" not in {e["id"] for e in entries}
    # The file itself is capped too.
    assert sum(1 for _ in path.open(encoding="utf-8")) == 100


def test_clear_returns_count_and_empties(tmp_store: HistoryStore):
    tmp_store.append(_entry(1))
    tmp_store.append(_entry(2))
    assert tmp_store.clear() == 2
    assert tmp_store.list() == []
    assert len(tmp_store) == 0
    assert tmp_store.clear() == 0


def test_corrupt_line_is_skipped_not_fatal(tmp_path: Path):
    path = tmp_path / "history.jsonl"
    path.write_text(
        '{"id": "good-1", "operation": "add"}\n'
        "this is not json\n"
        '{"id": "good-2", "operation": "add"}\n'
        "[1, 2, 3]\n",
        encoding="utf-8",
    )
    store = HistoryStore(path)
    assert [e["id"] for e in store.list()] == ["good-2", "good-1"]


def test_blank_lines_are_ignored(tmp_path: Path):
    path = tmp_path / "history.jsonl"
    path.write_text("\n\n" + '{"id": "only", "operation": "add"}\n\n', encoding="utf-8")
    store = HistoryStore(path)
    assert [e["id"] for e in store.list()] == ["only"]
