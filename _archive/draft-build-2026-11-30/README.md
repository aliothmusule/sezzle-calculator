# Archived draft — first build attempt, 30 Nov 2026

This folder preserves the code from the first build attempt, which was
**stopped mid-flight** when Alioth ordered a planning-first approach
("planning and analysis FIRST").

What it contains:

- `backend/` — a float-based FastAPI backend (one endpoint per operation).
  Its test suite passed: 22 tests, 100% coverage (`pytest --cov`).
- `frontend/` — a React + TypeScript (Vite) frontend draft. Code was written
  but dependencies were never installed — the install was aborted when the
  stop instruction arrived, so it was never tested or built.

This code is **reference only**. It is not part of the planned structure
(see `docs/PLAN.md` §16). The build phase rebuilds under `app/` following
the plan — notably with `Decimal` arithmetic instead of `float`, and with
the backend-persisted history/tape feature, which this draft lacked.
Do not build from here; do not submit this.
