"""File-backed history store (JSONL, append-only, capped at 100 entries).

The history tape is one JSON object per line in a ``.jsonl`` file — the
file is the source of truth, so entries survive a backend restart; an
in-memory ``deque(maxlen=100)`` is rebuilt from it at startup and serves
reads.

Behaviour (per ``docs/PLAN.md`` §8):

- **Append:** open the file in append mode, write one line, ``flush()``.
  Appends never rewrite history.
- **Cap:** after appending, if the file holds more than ``max_entries``
  lines, it is rewritten with the last ``max_entries`` lines (temp file +
  atomic rename). Cost is trivial at this size and keeps file and memory
  bounded.
- **Load:** at startup the file is read streaming; corrupt lines are
  skipped and logged, never fatal.
- **Concurrency:** one :class:`threading.Lock` guards append/list/clear.
  The dev server runs a single uvicorn worker. Documented limitation:
  this is not a multi-worker store (out of scope for the assessment).
- **Clear:** truncates the file and the deque; returns the count removed.
"""

from __future__ import annotations

import json
import logging
import os
import threading
from collections import deque
from pathlib import Path
from typing import TypedDict

__all__ = ["HistoryEntry", "HistoryStore"]

logger = logging.getLogger(__name__)


class HistoryEntry(TypedDict):
    """One calculation on the tape. All numeric values are strings."""

    id: str
    timestamp: str
    operation: str
    a: str
    b: str | None
    result: str
    expression: str


class HistoryStore:
    """A bounded, file-backed list of :class:`HistoryEntry` dicts."""

    def __init__(self, path: str | Path, max_entries: int = 100) -> None:
        self.path = Path(path)
        self.max_entries = max_entries
        self._lock = threading.Lock()
        self._entries: deque[HistoryEntry] = deque(maxlen=max_entries)
        self._file_lines = 0
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._load()

    def _load(self) -> None:
        """Rebuild the deque from the file; corrupt lines are skipped."""
        if not self.path.exists():
            return
        with self.path.open("r", encoding="utf-8") as f:
            for line in f:
                self._file_lines += 1
                line = line.strip()
                if not line:
                    continue
                try:
                    entry = json.loads(line)
                except json.JSONDecodeError:
                    logger.warning(
                        "skipping corrupt history line %d in %s",
                        self._file_lines,
                        self.path,
                    )
                    continue
                if not isinstance(entry, dict):
                    logger.warning(
                        "skipping non-object history line %d in %s",
                        self._file_lines,
                        self.path,
                    )
                    continue
                self._entries.append(entry)

    def append(self, entry: HistoryEntry) -> HistoryEntry:
        """Append one entry to the file and the deque; enforce the cap."""
        with self._lock:
            with self.path.open("a", encoding="utf-8") as f:
                f.write(json.dumps(entry) + "\n")
                f.flush()
            self._entries.append(entry)
            self._file_lines += 1
            logger.debug(
                "history append id=%s entries=%d",
                entry["id"],
                len(self._entries),
            )
            if self._file_lines > self.max_entries:
                self._rewrite()
            return entry

    def _rewrite(self) -> None:
        """Rewrite the file with the last ``max_entries`` entries."""
        tmp = self.path.with_suffix(".tmp")
        with tmp.open("w", encoding="utf-8") as f:
            for entry in self._entries:
                f.write(json.dumps(entry) + "\n")
        os.replace(tmp, self.path)
        self._file_lines = len(self._entries)
        logger.info(
            "history compacted to %d entries (max_entries=%d)",
            self._file_lines,
            self.max_entries,
        )

    def list(self) -> list[HistoryEntry]:
        """All entries, newest first."""
        with self._lock:
            return list(reversed(self._entries))

    def clear(self) -> int:
        """Truncate the file and the deque; return the count removed."""
        with self._lock:
            count = len(self._entries)
            self._entries.clear()
            self.path.open("w", encoding="utf-8").close()
            self._file_lines = 0
            logger.info("history cleared count=%d", count)
            return count

    def __len__(self) -> int:
        return len(self._entries)
