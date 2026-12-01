# Changelog

All notable changes to the Sezzle Calculator are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html):
`MAJOR.MINOR.PATCH` — MAJOR for incompatible API changes, MINOR for
backwards-compatible new functionality, PATCH for backwards-compatible
bug fixes. Versions below `1.0.0` are initial development: anything may
change at any time, and the API is not yet considered stable.

## [0.1.0] — 2026-12-01

First working version: the full take-home build, tested end to end.

### Added

- Exact decimal arithmetic: operands and results travel as JSON strings
  and are computed with Python's `decimal` module, so `0.1 + 0.2 = 0.3`
  exactly — no binary-float error.
- One REST endpoint per operation (`POST /api/add`, `/subtract`,
  `/multiply`, `/divide`, `/power`, `/sqrt`, `/percentage`), plus
  `GET /api/history`, `DELETE /api/history` and `GET /api/health`.
- Paper-tape history persisted to a JSONL file, capped at 100 entries,
  surviving backend restarts.
- React + TypeScript frontend (Vite): two-display, accountant-style UI —
  main display with running total, paper-tape history panel, status
  pill.
- Copyable running total: the tape total is a button that copies the
  exact (unformatted) total, with `Copiado` feedback for 2 seconds.
- Browser cache for the tape (`localStorage`, key
  `sezzle-calculator:history:v1`, capped at 100): the tape renders
  immediately on load and stays visible when the backend is unreachable.
- Request-id logging on the backend: one INFO line per request (method,
  path, status, duration), one per calculation, store events, and a
  startup line; `X-Request-ID` accepted or generated per request.
- Neumorphic keypad keys: soft dual shadows, inset on press; indigo `=`
  key keeps its colour.
- Responsive layout at 390×844 (mobile), 768×1024 (tablet) and
  1280×860 (desktop); display value scales with `clamp()`, keys stay
  48 px tall at every width.
- Screenshots of the three sizes in `docs/screenshots/`, embedded in
  the README.
- Demo GIF (`docs/screenshots/demo.gif`, also embedded in the README)
  walking through `0.1 + 0.2 = 0.3` and `7 × 8 = 56`, rendered from
  the app's real styles and markup — a scripted walkthrough, not a
  live recording (see the README's Screenshots section).
- Documentation: build plan (`docs/PLAN.md`) with the SDLC phase map
  and APA 7 references, this changelog, and `PROMPTS.md` — the log of
  every AI prompt used, kept from the first prompt.

### Fixed

- Long display values no longer wrap mid-number on narrow screens
  (the display font now scales with `clamp(1.4rem, 7vw, 2.4rem)`).
- Header status pill and tape footer no longer squeeze the title or the
  total on small screens (both wrap to their own line).

## [Unreleased]

- Docker packaging (one service per container, one
  `docker-compose.yml`, frontend served by nginx) — deferred; to be
  built and verified on the author's machine, per `docs/PLAN.md` §11.
- Live-app screenshot retake (the screenshots and demo GIF in
  `docs/screenshots/` come from a static render of the finished UI;
  a live recording can replace them).
