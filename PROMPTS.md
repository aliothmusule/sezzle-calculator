# PROMPTS.md — AI prompts used to build this project

Sezzle's take-home assessment asks to "share any prompts that you used in your work".
This file is a complete, honest log of every AI prompt used during the build, kept
from the first prompt — nothing was reconstructed at the end.

## Prompt 1 — 2026-11-30 (the build brief)

From: the developer (Merak), acting on Alioth's instructions.
Alioth had chosen the backend stack (Python with FastAPI) after being offered the
choice between Go and FastAPI, and had confirmed the challenge is the one from
Sofia Piñeros' email of 30 November 2026.

> "Build the Sezzle take-home full-stack calculator. Alioth chose the backend:
> Python with FastAPI (Sezzle preferred Go but the email says it is not mandatory;
> justify the FastAPI choice in the README — same API contract, same tests, chosen
> for code quality in the time available). Frontend: React with TypeScript (Vite).
>
> Work directory: [the repo directory] — build the whole repo there. Read the plan
> first: [the take-home plan file] — it has the full requirements checklist from
> Sofia Piñeros' email (Gmail is rate-limited right now, so the plan file is your
> source of truth for the requirements).
>
> Requirements (do not invent extra ones):
> - Operations: add, subtract, multiply, divide, plus optional power, sqrt,
>   percentage.
> - Backend (FastAPI): REST API with ONE ENDPOINT PER OPERATION (the email asks
>   for endpoints per operation), e.g. POST /api/add, /api/subtract, /api/multiply,
>   /api/divide, /api/power, /api/sqrt, /api/percentage, plus GET /api/health
>   returning {"status": "ok"}. JSON in/out. Validate inputs; division by zero
>   and invalid input return 400 with {"error": "..."}. Clean, idiomatic Python.
> - Frontend (React + TypeScript): intuitive calculator UI, input validation,
>   error handling (show backend errors nicely), basic responsive layout. It must
>   call the real backend API (no fake local math as the source of truth — the
>   backend computes).
> - Unit tests on BOTH layers plus a coverage report for each (pytest + pytest-cov
>   for backend; Vitest or Jest with coverage for frontend). Tests must cover the
>   edge cases: division by zero, invalid/non-numeric input, sqrt of negative,
>   and all operations.
> - README.md: setup (how to run backend and frontend), API usage with example
>   requests/responses, and design decisions (including why FastAPI instead of Go).
> - PROMPTS.md: a complete, honest log of every AI prompt used during this build,
>   starting with this brief itself (quote/summarize each prompt and what it
>   produced). The assessment explicitly asks for the prompts used, so keep this
>   log from the first prompt — do not reconstruct it at the end.
> - Optional: a Dockerfile / docker-compose to run frontend + backend together —
>   include it only if it works cleanly; do not let it jeopardize the core
>   deliverables.
> - Do NOT send anything to Sezzle. Do NOT create or push anything to GitHub
>   (repo access is not verified yet — Alioth is still selecting repositories).
>   Build locally only.
>
> Verify before reporting back: run the backend test suite with coverage and
> record the coverage percentage; run the frontend test suite with coverage and
> record it; start the backend and curl every endpoint (including the error
> cases) to confirm real responses; build the frontend production bundle and
> confirm it compiles. Fix failures yourself; if a tool is missing (node/npm/
> python), install what you need or say exactly what is missing."

What it produced: this entire repository — FastAPI backend with one endpoint per
operation, React + TypeScript (Vite) frontend, unit tests with coverage on both
layers, README.md, this file, and Docker files.

## Prompt 2 — 2026-11-30 (planning phase — this document's build was stopped)

From: the developer (Merak), acting on Alioth's new instruction to plan
first. The frontend dependency install from the Prompt 1 build was aborted
mid-run when this instruction arrived.

> "STOP building application code for now. New instruction from Alioth:
> planning and analysis FIRST. Switch to a planning phase and produce the
> planning document only. […] Write the plan to docs/PLAN.md […]. You may
> initialize a local git repo on a dev branch and create the empty folder
> skeleton, but write NO application code in this phase. The plan must cover,
> with real research (use web search for best practices, and cite what you
> consulted): (1) best practices research — calculator apps (including
> decimal precision — Decimal vs float), React + TypeScript frontend
> structure, FastAPI backend structure, REST API design, testing + coverage,
> Docker packaging, building with AI assistance (prompt logging, review
> checkpoints); (2) product definition — basic scientific calculator, but
> basic; (3) two-display UX, accountant-style, with the history persisted
> on the backend (file-backed store); (4) storage decision — JSON/JSONL vs
> Parquet, recommend ONE; (5) architecture and file structure — exact repo
> layout, every file, function map, memory discipline (cap the history,
> e.g. last 100 entries); (6) Docker-ready app folder with install/run
> tutorial; (7) design for the calculator UI; (8) git workflow — dev branch,
> merge to main only via PR when something works, atomic commits; (9) build
> sequence after the plan is approved. […] Alioth will review the plan
> before any building starts."

What it produced: `docs/PLAN.md` (the researched build plan), the empty
repo skeleton under `app/` + `docs/`, the local git repo on the `dev`
branch, and the archival of the aborted first build attempt under
`_archive/draft-build-2026-11-30/`. No application code was written in
this phase.

## Prompt 3 — 2026-12-01 (build brief: plan approved as written, first pass without Docker)

From: the developer (Merak), acting on Alioth's approval of the plan (30 Nov
2026) as written, with one change: build the first pass WITHOUT Docker.
Alioth also asked for the research in APA 7th edition format and for the work
to be mapped to the software development life cycle (Planeación → Análisis →
Diseño → Desarrollo → Pruebas → Mantenimiento).

> "Build the Sezzle take-home calculator. Alioth approved the plan as written,
> with ONE change: do this first pass WITHOUT Docker (no Dockerfiles, no
> docker-compose now; add a short note in the README that Docker packaging is
> a follow-up step to run on Alioth's machine). Everything else follows the
> approved plan. […] PHASE 0 — update the plan document first (before writing
> app code): (1) APA 7 for the research: reformat the Appendix into a proper
> APA 7 reference list — alphabetical by author/organization, hanging-indent
> style in Markdown, each entry as Author/Organization. (Year). Title. Site
> Name. URL. Use the organization/site as author when no personal author is
> known and (n.d.) when no date is known. Do NOT invent authors or dates. Add
> matching in-text citations in §4 Research notes. Keep every URL the plan
> already lists. (2) SDLC phases: add a section mapping the whole effort to
> the software development life cycle in the correct order — Planeación →
> Análisis → Diseño → Desarrollo → Pruebas → Mantenimiento. Commit this plan
> update as its own atomic commit on dev with a clear message. PHASE 1 —
> build, exactly per the approved plan: [backend FastAPI with Decimal
> arithmetic, one endpoint per operation, JSONL history capped at 100;
> frontend React + TypeScript with the two-display accountant UX; unit tests
> + coverage on both layers; README; PROMPTS.md; UI screenshots in
> docs/screenshots/]. NO Docker in this pass. Do NOT push to GitHub. Do NOT
> send anything to Sezzle. Git discipline: all work on the dev branch;
> atomic commits — one file/concern per commit, well-written Conventional
> Commit messages; merge to main only via pull request after tests pass — but
> do NOT create the PR yet. […] Verify before reporting back: [backend and
> frontend test suites with coverage, curl every endpoint including error
> cases, build the frontend production bundle, tape persists across a backend
> restart]."

What it produced: the complete build, on the `dev` branch. Phase 0 — the
plan update above (APA 7 references + §17 SDLC mapping, committed
separately). Phase 1 — the full application: FastAPI backend (Decimal
arithmetic, one endpoint per operation, JSONL history capped at 100,
41 tests at 100% coverage) and React + TypeScript frontend (two-display
accountant UX, 68 tests at 100% line coverage), both verified live (every
endpoint curled, error cases included; tape persistence across a backend
restart confirmed; production build compiles). This README (root
`README.md`) with the setup/API/decisions write-up, including the note
that Docker packaging is a deferred follow-up step.

One part of the brief could not be completed in this VM: the UI
screenshots for `docs/screenshots/`. The VM's Chromium build blocks
navigation to local pages (its Local Network Access check rejects
loopback and cannot be disabled from the command line), no other
headless browser is available there, and installing one (Playwright)
requires an approval that was not granted in time. The screenshots
(desktop 1280×860, mobile 390×844) must be taken on a machine with a
working browser before submission; the README's Screenshots section
says so. No other part of the brief was left incomplete.

## Prompt 4 — 2026-12-01 (feedback round: copyable total, browser cache, logging, neumorphic keys)

From: the developer (Merak), acting on Alioth's feedback after he
reviewed the built calculator and its design preview. Alioth's
messages, in his words:

> "Debe poder copiarse el total y que se permita guardar en cache
> las entradas o así pero con buen diseño sale?"
> "Cache del navegador"
> "y en fastapi espero consideraras el logger y todo eso,
> observabilodad y rastrabiliad en terminal"
> "Hay un diseño que me gustaría en los botones que es como si fuera
> 3d pero no se nota mucho finaliza en phic o algo asi"

Interpreted as four items, in this order: (1) the tape's running
total becomes clickable — it copies the EXACT total (unformatted) and
shows a short "Copiado" feedback state, with a discoverable copy
affordance; (2) the tape is cached in the browser (localStorage) so it
renders immediately and survives the backend being unreachable;
(3) FastAPI logging for observability and traceability in the
terminal — request ids, one line per request, calculation and
store-event lines; (4) the keypad keys restyled with SUBTLE
neumorphism ("3D pero no se nota mucho").

> "Implement Alioth's feedback round on the Sezzle take-home
> calculator (repo already built, all on the dev branch). […] Implement
> these 4 items, in this order, with atomic Conventional Commits on
> dev (one file/concern per commit, clear messages), keeping tests
> green and coverage at backend 100% / frontend 100% lines:
> (1) Copyable tape total (frontend): the tape's running total
> becomes clickable — clicking it copies the EXACT total value
> (unformatted, e.g. '1234.56') to the clipboard and shows a short
> 'Copiado' feedback state (about 2s, then back to the total).
> Clipboard API with a fallback for browsers without it. Add a small
> copy affordance so it is discoverable. Vitest tests for the copy
> handler/feedback state. (2) Browser cache for tape entries
> (frontend): persist the tape in the browser with localStorage under
> key 'sezzle-calculator:history:v1'. On load, render the cached
> entries immediately; then refresh from GET /api/history and overwrite
> the cache with the fresh entries. If the backend is unreachable,
> keep showing the cached tape (with the existing
> history-unavailable notice). Cap cached entries at 100, newest
> first. Handle corrupt cached JSON gracefully. New module (e.g.
> src/utils/historyCache.ts) with Vitest tests. Document the behavior
> in the README. (3) FastAPI logging — observability and traceability
> in the terminal (backend; this was NOT in the first pass, there is
> currently no application logging): add app/logging.py with stdlib
> logging configured for readable terminal output (timestamp, level,
> logger name, request-id, message), log level via settings
> (CALCULATOR_LOG_LEVEL, default INFO). Add a request-ID middleware:
> accept an incoming X-Request-ID header or generate a uuid4, store
> it in a contextvar + request.state, return it in the response
> header, and include it in every log line. Log one line per request
> at INFO (method, path, status, duration in ms, request-id). Log
> each calculation at INFO (operation, operands, result) and
> history-store events (append, compaction to 100, clear) at
> INFO/DEBUG. Log a startup line (version, data dir, history max
> entries). Add pytest tests: middleware sets and propagates the
> request id + response header; request log line is emitted; a
> calculation emits its log line. Verify with a live uvicorn run and
> paste the exact terminal lines observed into your report. Document
> the log format with example lines in the README. (4) Neumorphic keys
> (frontend CSS): restyle the keypad keys with SUBTLE neumorphism —
> the soft 3D look Alioth described ('3D pero no se nota mucho'):
> keys sit on the paper background (#f4f1ea family) with soft dual
> shadows (light from top-left, darker from bottom-right), slightly
> larger radius, pressed state uses inset shadows. Keep the existing
> palette, layout, two-display design and tape unchanged; the indigo
> equals key stays indigo but gets the same soft shadow treatment. No
> layout changes, no new dependencies. Also: update README.md (new
> sections: copyable total, browser cache, logging with example
> terminal lines, neumorphic design note) and append Prompt 4 to
> PROMPTS.md describing this feedback round and what it produced.
> Verify before reporting back: full backend pytest with coverage,
> full frontend vitest with coverage, frontend production build
> (npm run build), and a live curl smoke test (one add + one
> divide-by-zero error) with the backend running under uvicorn so the
> terminal log lines are real. Stop all servers you start. Do NOT push
> to GitHub, do NOT create the repo, do NOT send anything to Sezzle."

What it produced: all four items, on the `dev` branch, atomic commits.
(1) Copyable total — new `sumDecimalsExact` (exact, unformatted sum),
a `copyText` helper (Clipboard API + `execCommand` fallback), and the
tape total as a button with a copy icon that shows `Copiado` for 2 s.
(2) Browser cache — new `src/utils/historyCache.ts`
(`sezzle-calculator:history:v1`, 100-entry cap, corrupt JSON ignored);
the hook hydrates from the cache on mount, refreshes from the API, and
keeps the cached tape when the backend is down; the Tape now shows the
cached entries below the unavailable notice instead of hiding them.
(3) Logging — new `app/logging.py` (pure-ASGI request-id middleware +
terminal formatter), `CALCULATOR_LOG_LEVEL` setting, per-request /
per-calculation / store-event / startup lines; 6 new pytest tests.
(4) Neumorphic keys — paper-background keys with soft dual shadows,
12 px radius, inset pressed state; indigo `=` keeps its colour with
the same treatment. Final state: backend 47 tests at 100% coverage,
frontend 95 tests at 100% lines, production build compiles, live
smoke test re-run with real terminal log lines (see README §Logging).
Nothing pushed to GitHub (repo creation via the connector failed
earlier with a 403 — the repo must be created by Alioth first) and
nothing sent to Sezzle.

## Prompt 5 — 2026-12-01 (responsive audit + screenshots at three sizes)

From: the developer (Merak), acting on Alioth's message after he
reviewed the updated design preview:

> "Ok debe ser responsivo para todo tipo de pantallas por favor. Y
> Sácale capturas a cada versión de pantalla y lo metes en la
> documentación"

Interpreted as two items: (1) a responsive audit and minimal fixes —
verify the layout at 390×844 (mobile), 768×1024 (tablet) and 1280×860
(desktop), no horizontal overflow anywhere, the big display value
scaling down on narrow screens, keys staying tappable, the tape
stacking below the calculator under 900 px, the copyable total and
Clear tape buttons usable on mobile; (2) one screenshot per size into
`docs/screenshots/` (`mobile-390.png`, `tablet-768.png`,
`desktop-1280.png`), tape seeded with a few entries first, plus a
Responsive section in the README naming the sizes/breakpoints and
embedding the screenshots.

What it produced: the responsive fixes, on the `dev` branch, one
atomic commit. The display value now uses
`clamp(1.4rem, 7vw, 2.4rem)`; the header and tape footer wrap instead
of squeezing; app/card/display padding tightens under 480 px and the
title shrinks to 1.35 rem; keys stay 48 px tall at every width; the
tape stacking under 900 px was already in place and is unchanged.
Palette, two-display design and neumorphic keys unchanged. Final
state: backend 47 tests at 100% coverage, frontend 95 tests at 100%
lines, production build compiles.

The screenshots could NOT be captured in this VM, and none were
faked: the VM's Chromium blocks loopback navigation, no other browser
binary is installed (checked `/usr/bin`, `/usr/local/bin`, snap,
flatpak, apt), and installing Playwright's Chromium
(`npx playwright install chromium`) failed — its user-approval card
timed out unanswered and the download itself failed too, so it was
not retried (retrying needs the user's go-ahead). The README
Responsive section documents the three sizes and the blocker, and the
screenshots are still to be taken on a machine with a working browser
before submission. Nothing pushed to GitHub and nothing sent to
Sezzle.

## Prompt 6 — 2026-12-01 (screenshots via a static HTML + CSS render)

From: the developer (Merak), acting on Alioth's idea after the
screenshot install kept failing:

> "para lo de las capturas pues pega el html y .css aunque sea solo el
> estilo y estructura no?"

The ask: render the UI statically — paste the HTML and CSS, even if it
is only style and structure — and screenshot that at the three sizes.

What it produced: the screenshots, captured on the `dev` branch. A
static preview (`docs/screenshots/preview.html`) was generated from
the real `App.css` (responsive rules and neumorphic key shadows
included) and the exact component markup — header with "Backend
online" pill, dark display showing `0.1 + 0.2 = 0.3`, the full
keypad, and a tape seeded with `0.1 + 0.2 = 0.3`, `15% of 200 = 30`,
`2 ^ 10 = 1,024` (running total `1,054.3`) — no backend, no
JavaScript. Captured with playwright-core (from the bun cache)
driving the VM's Chromium over a `file://` URL at 390×844, 768×1024
and 1280×860 into `docs/screenshots/mobile-390.png`,
`tablet-768.png` and `desktop-1280.png`; all three were viewed and
verified. Launching the VM's Chromium needed its Hatch WebGL domain
policy switches (`--hatch-webgl-allowed-domains-file` +
`--hatch-webgl-allowed-domains-sha256`, file format: first line
`hatch-webgl-allowed-domains-v1`, then strictly sorted registrable
domains, one per line, ending with a newline). The Playwright
Chromium install was not retried — the static route worked. The three
PNGs are embedded in the README's Responsive section and the
screenshots notes in README and `docs/PLAN.md` were updated to say
how they were produced. Frontend production build re-run and
compiles. Nothing pushed to GitHub and nothing sent to Sezzle.

## Prompt 7 — 2026-12-01 (README rework: badges, SemVer, SDLC, APA 7, GIF attempt)

From: the developer (Merak), acting on Alioth's message:

> "por cierto para lo de sesszle debes meter las capturas en el readme y
> crear un buen readme, recuerda las versioens con Semver... partes de
> planeación analiss diseño desarrollo pruebas y mantenimiento lo metes
> sale... apa 7 al final y así... tambien puede meter las imagnes que
> colocan leugo para poner que lenguajes son y todo eso va? busca las
> imagnees que colocan para poner ocmo iconos o así en el readme de
> github va? gifs o así, las vistas de la calculadora y eso sale?
> aunque bueno el frontend con el mismo fastapi y sus plantillas se pud
> ohaber realizado no crees?"

The ask: make the README a strong, complete GitHub README — screenshots
in it, SemVer versions, the SDLC phases (planeación, análisis, diseño,
desarrollo, pruebas, mantenimiento), APA 7 references at the end, the
badge/icon images GitHub READMEs use for languages, a GIF / the
calculator views if possible — and answer whether the frontend could
have been built with FastAPI itself and its (Jinja2) templates instead
of React.

What it produced: the README rework, on the `dev` branch. Badges at the
top (shields.io, with logos: version 0.1.0, 142 tests passing, 100%
coverage, Python 3.12, FastAPI 0.165, React 19, TypeScript 7.0, Vite 8,
Vitest 5, pytest 9 — no license badge, no license has been chosen);
a "Vistas" gallery near the top with the three screenshots; a Version
section declaring 0.1.0 under SemVer (backend already declared
`version="0.1.0"` in `app/backend/app/main.py`; the frontend
`package.json`/`package-lock.json` were aligned from `0.0.0` to
`0.1.0`); a new `CHANGELOG.md` in Keep a Changelog style with the
0.1.0 entry; an SDLC section mapping the six phases to the actual work
(full map in `docs/PLAN.md` §17); a "Why React + FastAPI, and not
FastAPI + Jinja2 templates" decision note (Jinja2 + vanilla JS could
have built a working calculator in a single service, but the take-home
explicitly prefers React with TypeScript and the task describes the
backend as a microservice — and the interactive state fits components
and hooks better than hand-rolled vanilla JS); and the 26 APA 7
references from `docs/PLAN.md` (same order) at the end of the README.
All previously verified content (setup, API, decisions, verification)
was kept and extended, not deleted.

The demo GIF was attempted and NOT produced: the live app (backend
:8000 + frontend preview :4173, then dev server :5173 on 127.0.0.1)
was driven over CDP with playwright-core and the VM's Chromium (same
WebGL policy switches as Prompt 6), but navigation to both
`localhost` and `127.0.0.1` is blocked by the Chromium build's Local
Network Access check (`net::ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS`),
so the real interaction (typing `0.1 + 0.2 =`, exact `0.3` on the
tape) could not be recorded in this VM. No GIF was faked. The README's
Screenshots section records this and how a GIF/live screenshots can be
taken on a machine with a working browser. Backend 47 tests 100%
coverage and frontend 95 tests 100% lines re-verified; production
build recompiles. Nothing pushed to GitHub and nothing sent to Sezzle.

## Prompt 8 — 2026-12-01 (demo GIF: scripted UI walkthrough)

From: the developer (Merak), acting on Alioth's message after he
reviewed the PR and asked whether the calculator was ready to send:

> "ok pues dale, lo del gif dale. igual docker está de mas o como lo ves?"

The ask (this prompt covers the GIF half): go ahead with the demo
GIF. Build a scripted UI walkthrough from the real `App.css` and the
exact component markup — the signature case `0.1 + 0.2 = 0.3`, then
`7 × 8 = 56` — showing key presses, the running total updating and
entries landing on the paper tape; capture frames with the same
`file://` + playwright-core + VM Chromium route as the screenshots
and stitch them into a GIF (~480–640 px wide, ~8–12 fps, ~6–10 s,
under 5 MB, ideally under 2 MB); wire it into the README and
CHANGELOG; log it as Prompt 8. Local files only — no push, no merge.

What it produced: `docs/screenshots/demo.gif` (600×375, 10 fps, 69
frames, 6.9 s, 85 KB) and its replay source
`docs/screenshots/demo.html` — the preview's real CSS and markup
plus a small JavaScript replay that performs the two calculations
frame by frame through `window.__show(i)`, following the same state
rules as `useCalculator` (fresh entry after `=`, pending operator,
a loading frame while `=` awaits the backend) and computing with
exact BigInt decimals, mirroring the backend's Decimal arithmetic.
Captured with playwright-core (from the bun cache) driving the VM's
Chromium over a `file://` URL at 960×600 with the Hatch WebGL policy
switches; stitched with ffmpeg (palette generation, Bayer dithering).
Three frames extracted from the finished GIF and viewed to verify the
display, pressed keys and tape render correctly. The README's Vistas
gallery embeds the GIF and its Screenshots section now says plainly
that it is a scripted walkthrough rendered from the app's real styles
and markup, not a live recording of the running app; the CHANGELOG
0.1.0 entry lists it. Nothing pushed to GitHub, nothing merged,
nothing sent to Sezzle.
