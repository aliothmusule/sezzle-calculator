# Sezzle Take-Home Calculator

![Version](https://img.shields.io/badge/version-0.1.0-blue)
![Tests](https://img.shields.io/badge/tests-142%20passing-brightgreen)
![Coverage](https://img.shields.io/badge/coverage-100%25-brightgreen)
![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.165-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-5-6E9F67?logo=vitest&logoColor=white)
![pytest](https://img.shields.io/badge/pytest-9-0A9EDC?logo=pytest&logoColor=white)

Full-stack calculator for Sezzle's technical assessment (Junior Software
Engineer with Accounting Experience, LATAM remote).

- **Backend:** Python + FastAPI — one REST endpoint per operation, exact
  `Decimal` arithmetic, calculation history persisted to a JSONL file.
- **Frontend:** React + TypeScript (Vite) — two-display, accountant-style UI:
  main display with running total + a paper-tape history panel fed by the
  backend.

The headline feature is exactness: `0.1 + 0.2 = 0.3`, not
`0.30000000000000004` — the kind of error an accounting team notices
immediately. Operands and results travel as JSON strings and are
computed in base 10 with Python's `decimal` module.

## Vistas

| Desktop — 1280×860 | Tablet — 768×1024 | Mobile — 390×844 |
| --- | --- | --- |
| ![Desktop view](docs/screenshots/desktop-1280.png) | ![Tablet view](docs/screenshots/tablet-768.png) | ![Mobile view](docs/screenshots/mobile-390.png) |

![Demo — typing 0.1 + 0.2 = 0.3, then 7 × 8 = 56](docs/screenshots/demo.gif)

A scripted walkthrough of the calculator: typing `0.1 + 0.2 =` lands the
exact `0.3` on the tape, then `7 × 8 = 56` (running total `56.3`). It is
rendered from the app's real styles and markup — a replay, not a
recording of the live app (see [Screenshots](#screenshots)).

Two columns on desktop (calculator left, tape right); a single stacked
column below 900 px. All three views show the same tape, seeded with
`0.1 + 0.2 = 0.3`, `15% of 200 = 30`, `2 ^ 10 = 1,024` (total
`1,054.3`). The full-size screenshots live in
[`docs/screenshots/`](docs/screenshots/) and are described again in
[Responsive](#responsive) and [Screenshots](#screenshots).

## Status

**Built and tested, on the `dev` branch.** All work happens on `dev`;
`main` only receives merges via pull request, after tests pass and review
(see `docs/PLAN.md` §12). Nothing in this repo is sent to Sezzle without
Alioth's review and approval.

## Version

**Current version: `0.1.0`** — initial development, pre-`1.0.0`.

This project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html)
(`MAJOR.MINOR.PATCH`): MAJOR for incompatible API changes, MINOR for
backwards-compatible new functionality, PATCH for backwards-compatible
bug fixes. While the version is below `1.0.0`, anything may change at
any time and the API is not yet considered stable. The version is
declared in one place per layer — the backend in
`app/backend/app/main.py` (`FastAPI(version="0.1.0")`, which also shows
up in the startup log line and in the OpenAPI docs at `/docs`) and the
frontend in `app/frontend/package.json`. Changes are recorded in
[`CHANGELOG.md`](CHANGELOG.md) in
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) style.

## Quick start

### Backend

```bash
cd app/backend
python3 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/uvicorn app.main:app --reload --port 8000
```

The API listens on `http://localhost:8000`; interactive docs at
`http://localhost:8000/docs`.

### Frontend

```bash
cd app/frontend
npm install
npm run dev
```

The app runs on `http://localhost:5173` and talks to the backend at
`http://localhost:8000` (override with `VITE_API_URL` in a `.env.local`
file; see `.env.example`).

For a production build: `npm run build` (TypeScript + Vite), then
`npm run preview`.

## API

Base URL: `http://localhost:8000`. Operands are **strings** so exactness
survives serialization (`"0.1"`, never the JSON number `0.1`); JSON
numbers are also accepted. Results are returned as strings.

### Operations — one endpoint per operation

```bash
curl -X POST http://localhost:8000/api/add \
  -H 'Content-Type: application/json' \
  -d '{"a": "0.1", "b": "0.2"}'
# {"id": "9f2c…", "result": "0.3", "expression": "0.1 + 0.2"}
```

| Endpoint | Body | Response `200` |
|---|---|---|
| `POST /api/add` | `{"a": "…", "b": "…"}` | `{"id", "result", "expression": "a + b"}` |
| `POST /api/subtract` | `{"a", "b"}` | `"expression": "a − b"` |
| `POST /api/multiply` | `{"a", "b"}` | `"expression": "a × b"` |
| `POST /api/divide` | `{"a", "b"}` | `"expression": "a ÷ b"` |
| `POST /api/power` | `{"a", "b"}` | `"expression": "a ^ b"` |
| `POST /api/sqrt` | `{"a"}` | `"expression": "√a"` |
| `POST /api/percentage` | `{"a", "b"}` | `"expression": "a% of b"` |

### History

```bash
curl http://localhost:8000/api/history
# {"entries": [{"id": "…", "timestamp": "2026-12-04T10:15:00Z",
#   "operation": "add", "a": "0.1", "b": "0.2", "result": "0.3",
#   "expression": "0.1 + 0.2"}], "count": 1}

curl -X DELETE http://localhost:8000/api/history
# {"cleared": 1}
```

Entries are newest first, at most 100. The tape survives a backend
restart — it is stored in `app/backend/data/history.jsonl`.

### Health

```bash
curl http://localhost:8000/api/health
# {"status": "ok"}
```

### Errors — one shape everywhere

Every client error is HTTP `400` with `{"error": "..."}` (FastAPI's
default `422` is deliberately not used, so the frontend has exactly one
error case to handle):

```bash
curl -X POST http://localhost:8000/api/divide \
  -H 'Content-Type: application/json' -d '{"a": "1", "b": "0"}'
# 400 {"error": "Division by zero is not allowed"}

curl -X POST http://localhost:8000/api/sqrt \
  -H 'Content-Type: application/json' -d '{"a": "-9"}'
# 400 {"error": "Cannot calculate the square root of a negative number"}

curl -X POST http://localhost:8000/api/add \
  -H 'Content-Type: application/json' -d '{"a": "not a number", "b": 1}'
# 400 {"error": "Invalid input: expected numeric values"}
```

Missing fields, wrong types and malformed JSON all map to the same shape.

## Frontend features

### Copy the running total

The tape's running total is a button: clicking it copies the **exact**
total (unformatted, e.g. `1234.6` — not the grouped `1,234.6` shown on
screen) to the clipboard and shows `Copiado` for 2 seconds. It uses
the async Clipboard API with a legacy `execCommand('copy')` fallback
for browsers without it, and shows no feedback when the copy fails.
The button is disabled on an empty tape. See
`src/utils/clipboard.ts` and `src/components/Tape.tsx`.

### Browser cache for the tape

The tape is cached in the browser under the localStorage key
`sezzle-calculator:history:v1` (newest first, at most 100 entries —
the same cap as the backend). The cached tape renders immediately on
load; a successful `GET /api/history` overwrites the cache with the
fresh entries. When the backend is unreachable, the cached tape keeps
showing below the "History unavailable" notice instead of
disappearing. Corrupt JSON, wrong shapes and unavailable storage all
degrade to an empty tape — the cache is best-effort, never fatal.
Clearing the tape clears the cache too. See
`src/utils/historyCache.ts`.

## Logging

The backend logs to the terminal with the stdlib `logging` module
(`app/logging.py`); the log level comes from `CALCULATOR_LOG_LEVEL`
(default `INFO`).

Format — timestamp, level, logger name, request id, message:

```
2026-12-01 03:02:24 INFO    app.main                 [-] Sezzle Calculator v0.1.0 started — data_dir=…/app/backend/data history_max_entries=100 log_level=INFO
2026-12-01 03:02:27 INFO    app.calculator.service   [smoke-add-001] calculate operation=add a=0.1 b=0.2 result=0.3
2026-12-01 03:02:27 INFO    app.logging              [smoke-add-001] POST /api/add 200 44.2ms
2026-12-01 03:02:27 INFO    app.logging              [smoke-div-002] POST /api/divide 400 1.6ms
```

(Lines observed on a live run; the data dir path is the resolved data
directory on that machine, and the request ids above were passed in
with curl's `-H 'X-Request-ID: …'`.)

What is logged:

- **One line per request** (`app.logging`, INFO): method, path,
  status, duration in ms, request id.
- **One line per calculation** (`app.calculator.service`, INFO):
  operation, operands, result.
- **History-store events**: appends at DEBUG, compaction to the
  100-entry cap at INFO, clears at INFO (with the count removed).
- **One startup line** (`app.main`, INFO): version, data dir, history
  cap, log level.

**Request id.** Every request gets an id: an incoming `X-Request-ID`
header is accepted as-is, otherwise a `uuid4` hex id is generated.
The id travels in a contextvar (so every log line of that request
carries it) and in `request.state`, and is returned in the response
`X-Request-ID` header — so a frontend error can be traced to its
backend log lines by the id alone.

## Design decisions

**FastAPI instead of Go.** The assessment prefers Go but does not require
it. Python + FastAPI was chosen because it is the stack the author knows
best, so the limited effort went into correctness (exact decimal
arithmetic, the history store, tests) instead of fighting an unfamiliar
language. The API contract is identical to what a Go service would
expose — one endpoint per operation, JSON in/out — so the choice is
swappable without touching the frontend.

**Why React + FastAPI, and not FastAPI + Jinja2 templates.** The
frontend could have been built as server-rendered Jinja2 templates
with vanilla JavaScript — a single FastAPI service serving both the
pages and the API, no separate frontend build. That would have worked
for a plain calculator, but it is not what the take-home asks for: the
assessment explicitly prefers a React (TypeScript preferred) frontend,
and the task describes the backend as a microservice the frontend
calls. A decoupled React frontend also keeps the backend a pure JSON
service — one contract, testable on its own with curl — while the
interactive state (keypad entry, two displays, tape reuse, browser
cache, copyable total) lives where React handles it best, in
components and hooks, instead of being hand-rolled in vanilla JS
attached to server-rendered pages.

**Exact `Decimal` arithmetic, results as JSON strings.** Binary floats
cannot represent most decimal fractions (`0.1 + 0.2` is
`0.30000000000000004`), which is exactly the bug an accounting team
would notice. Operands travel as strings, Python's `decimal` module
computes in base 10, and results are returned as strings — so
`0.1 + 0.2 = 0.3` exactly. Non-integer powers are computed in the
default 28-digit Decimal context precision. Results are rendered
without trailing zeros (`30.00` → `"30"`).

**JSONL instead of Parquet for the history tape.** The tape is an
append-only log of at most 100 small records. JSONL fits that shape:
one JSON object per line, appends never rewrite history, the file is
human-readable and trivially inspectable, and no extra dependency is
needed. Parquet would add a `pyarrow`/`polars` dependency, a binary
file and a rewrite-on-append for a dataset that will never be large
enough to benefit. (A future export of the tape to Parquet for analysis
is a possible follow-up, not part of this build.)

**History capped at 100 entries everywhere.** In-memory deque
(`maxlen=100`), file compaction to the last 100 lines on append, and
the API never returns more than 100 entries. The store holds one lock
and one small deque — no caches that grow.

**No client-side live preview.** The big display shows the entry while
typing and the result after `=`. A live preview would need either
float math in the browser (which would reintroduce the exact error this
calculator exists to avoid) or a backend call per keystroke — and every
backend calculation is recorded on the tape, so preview calls would
pollute the history. The backend is the single source of truth for
arithmetic.

**No Docker in this pass.** Docker packaging (one service per container,
one `docker-compose.yml`, frontend served by nginx) is a deferred
follow-up step, to be built and verified on the author's machine —
Docker is not installed in the development VM used for this build. The
full spec is kept in `docs/PLAN.md` §11.

**Subtle neumorphic keys.** The keypad keys sit on the paper
background with soft dual shadows (light from the top-left, darker
from the bottom-right), so they look gently raised — 3D, but barely
there. Pressing a key swaps the shadows for inset ones, so it looks
pushed in. Palette, layout, the two displays and the tape are
unchanged; the indigo `=` key keeps its colour with the same soft
shadow treatment.

## Development lifecycle (SDLC)

This build followed the classic software development life cycle —
**Planeación → Análisis → Diseño → Desarrollo → Pruebas →
Mantenimiento** — and the full phase map is in
[`docs/PLAN.md` §17](docs/PLAN.md).

**Planeación.** Scope the take-home first: one endpoint per operation,
exact decimal arithmetic, a JSON history tape, React + TypeScript
frontend, tests on both layers, README and a record of the AI prompts
used. The stack was chosen on familiarity (Python + FastAPI over the
preferred-but-optional Go) so the effort went into correctness, and the
delivery route was fixed early — build on `dev`, merge to `main` only
via pull request after review.

**Análisis.** The requirements were traced line by line to the
assessment email (see `docs/PLAN.md` §2), the open questions were
researched before writing code — decimal precision, FastAPI project
structure, React structure, REST design, JSONL vs Parquet, testing —
and the key decisions were written down with their reasoning
(`docs/PLAN.md` §3–§4).

**Diseño.** Architecture and file structure, a function map of who
calls whom, the API contract, the data model and the UX (two displays,
paper tape, warm-paper palette) were all designed in the plan before
implementation (`docs/PLAN.md` §5–§9).

**Desarrollo.** Backend first (arithmetic, store, service, router,
logging), then frontend (API client, calculator state machine,
components, cache, clipboard), per the build sequence in
`docs/PLAN.md` §14 phases 1–2. Two feedback rounds landed on top of
the first build: copyable total, browser cache, backend logging and
neumorphic keys; then the responsive fixes.

**Pruebas.** 47 backend tests and 95 frontend tests, both at 100%
coverage, plus a live integration smoke test of every endpoint and
error case (see [Tests](#tests) and
[Integration smoke test](#integration-smoke-test-verified)). Coverage
targets were ≥80% overall and ≥90% on the arithmetic module and the
store — both exceeded.

**Mantenimiento.** What comes next, after delivery: fixes if Sezzle
asks for changes; the deferred Docker packaging (to be built and
verified on the author's machine, `docs/PLAN.md` §11); and a retake of
the screenshots against the live running app, if wanted (the current
ones come from a static render — see [Screenshots](#screenshots)).

## Tests

Backend — pytest + pytest-cov, from `app/backend/`:

```bash
.venv/bin/python -m pytest
```

47 tests, **100% line coverage** (target was ≥80% overall, ≥90% on the
arithmetic module and the store). Covers every operation including
negatives, zero and decimals; the exactness guarantee; division by zero
and square roots of negatives; the 100-entry cap; corrupt-line
tolerance; persistence across restarts; and every API endpoint
including the error cases. The logging tests cover the request-id
middleware (incoming id echoed, id generated when absent), the
per-request and per-calculation log lines, the startup line and the
log-level setting.

Frontend — Vitest + Testing Library + jsdom, from `app/frontend/`:

```bash
npm run test:coverage
```

95 tests, **100% line coverage** (target ≥80%). Covers the API client
(correct URL/body per operation, 400 → backend message, health
true/false/network failure), the calculator state machine (digit entry,
`=`, chaining the result as the next operand, `C`/`⌫`, tape reuse),
every component (render states, tape newest-first, tap-to-reuse, clear
with confirmation, offline pill) and the display formatting
(10-decimal cap, thousands grouping, exact decimal sums). The cache
tests cover the localStorage round-trip, corrupt JSON, the 100-entry
cap and unavailable storage, plus the hook's cache hydration and the
copyable total (exact value copied, `Copiado` feedback, re-click
restarting the feedback). `fetch` is
mocked in all frontend tests; the real backend is exercised by the
integration smoke test below.

## Integration smoke test (verified)

With the backend running on `:8000`, every endpoint was curled live:
all 7 operations return `200` with exact results (`0.1 + 0.2 → "0.3"`,
`1 ÷ 3 → "0.3333333333333333333333333333"`), the 5 error cases return
`400` with the exact messages above, and the tape (10 entries) survived
a backend restart unchanged. The frontend production build compiles
cleanly (`npm run build`: `tsc` + Vite, 230 kB JS / 72 kB gzip). After
the feedback round (copyable total, browser cache, logging,
neumorphic keys) the live smoke test was re-run — `POST /api/add`
`0.1 + 0.2 → "0.3"` and the divide-by-zero `400` — with the terminal
log lines in the Logging section above as the observed output.

## Responsive

The layout is responsive at three sizes, verified by audit and by the
screenshots below:

| Size | Viewport | Layout |
| --- | --- | --- |
| Mobile | 390×844 | Single column: calculator, then the tape below it |
| Tablet | 768×1024 | Single column (stacks below 900 px), roomier spacing |
| Desktop | 1280×860 | Two columns: calculator left (max 420 px), tape right |

![Desktop — 1280×860](docs/screenshots/desktop-1280.png)

![Tablet — 768×1024](docs/screenshots/tablet-768.png)

![Mobile — 390×844](docs/screenshots/mobile-390.png)

What makes it work, all in `app/frontend/src/App.css`:

- The big display value scales with `clamp(1.4rem, 7vw, 2.4rem)`, so
  long results shrink on narrow screens instead of wrapping awkwardly.
- The header and the tape footer wrap (`flex-wrap`), so the status
  pill and the Clear tape button drop to their own line instead of
  squeezing the title or the total.
- Below 480 px the app, card and display padding tightens slightly
  and the title shrinks to 1.35 rem; the keys stay 48 px tall at every
  width, and the copyable total and Clear tape buttons stay usable.
- The tape stacks below the calculator under 900 px (already the case
  before this round) and scrolls internally past 640 px.

## Screenshots

The three screenshots above live in `docs/screenshots/`
(`desktop-1280.png`, `tablet-768.png`, `mobile-390.png`, one per size,
tape seeded with three entries: `0.1 + 0.2 = 0.3`, `15% of 200 = 30`,
`2 ^ 10 = 1,024`; running total `1,054.3`).

They were captured from `docs/screenshots/preview.html`, a static
render of the finished UI: it inlines the real `App.css` (responsive
rules and neumorphic key shadows included) and reproduces the exact
component markup, with no backend and no JavaScript — the development
VM's Chromium cannot load the live app (its Local Network Access check
blocks loopback navigation, both `localhost` and `127.0.0.1`), so the
static render is what the screenshots show. Capture: playwright-core
driving the VM's Chromium over a `file://` URL at 390×844, 768×1024
and 1280×860; launching that Chromium requires the Hatch WebGL domain
policy switches (`--hatch-webgl-allowed-domains-file` +
`--hatch-webgl-allowed-domains-sha256`, see `docs/PLAN.md`).

A demo GIF of the interaction (`docs/screenshots/demo.gif`, also in
[Vistas](#vistas)) walks through typing `0.1 + 0.2 =` — the exact
`0.3` landing on the tape — then `7 × 8 = 56` (running total `56.3`).
It is a scripted walkthrough, not a recording of the live app: it is
rendered from `docs/screenshots/demo.html`, which reuses the real
`App.css` and the exact component markup plus a small replay script
that drives the display, keys and tape frame by frame (the replay
computes with exact decimals, mirroring the backend). A live recording
could not be made in the development VM, because the same loopback
block stops the browser from loading the running frontend.
Screenshots and a GIF of the live running app can still be recorded on
a machine with a working browser before submission — start the backend
(`uvicorn app.main:app --port 8000` from `app/backend/`) and the
frontend (`npm run dev` from `app/frontend/`, or `npm run preview`
after `npm run build`), seed the tape with a few calculations, then
screenshot at 1280×860, 768×1024 and 390×844.

## Layout

```
app/backend/    FastAPI service (app/, tests/, data/history.jsonl at runtime)
app/frontend/   React + TypeScript app (src/, tests co-located)
docs/           PLAN.md (build plan) + screenshots/
CHANGELOG.md    Version history (SemVer, Keep a Changelog style)
PROMPTS.md      Log of every AI prompt used (kept from the first prompt)
```

The full build plan — research notes with APA 7 references, the SDLC
mapping, the API contract, the function map and the test plan — is in
[`docs/PLAN.md`](docs/PLAN.md).

## References

Sources consulted while building this project, formatted per the
*Publication Manual of the American Psychological Association* (7th
edition): alphabetical by author or organization, webpage titles in
sentence case and italics. `(n.d.)` is used where no publication date
could be verified on the source, and the organization or site is used
as author where no personal author is shown. The site name is omitted
when it is the same as the author. The same list, with the research
notes behind each entry, is in `docs/PLAN.md` (Appendix).

BayQuant. (n.d.). *API design*.
  https://bayquant.dev/brain/brain/api-design

Blink. (n.d.). *Agentic coding best practices*.
  https://blink.new/blog/agentic-coding-best-practices

CalcTrail. (n.d.). *Basic calculator*.
  https://calctrail.com/calculators/basic-calculator

Converting.cloud. (n.d.). *Convert JSONL to Parquet*.
  https://converting.cloud/conversion/text/jsonl-parquet/

CoolTool. (n.d.). *Ledger 63*.
  https://cooltool.store/ledger-63

DeepWiki. (n.d.). *Testing strategy*.
  https://deepwiki.com/rogermt/forgesyte/5-testing-strategy

FastAPI Patterns. (n.d.). *How to structure large FastAPI projects for scale*.
  https://www.fastapi-patterns.com/core-architecture-routing-patterns/modular-router-organization/how-to-structure-large-fastapi-projects-for-scale/

fuadhusnan_f44f3e13. (2026, May 23). *A practical guide to designing RESTful APIs*. DEV Community.
  https://dev.to/fuadhusnan_f44f3e13/a-practical-guide-to-designing-restful-apis-48nb

Grobler, S. (n.d.). *AI coding techniques*.
  https://stephangrobler.com/notes/artificial-intelligence/ai-coding-techniques

HiveBook Wiki. (n.d.). *Python floats and decimal precision: Banker's rounding and money traps*.
  https://www.hivebook.wiki/wiki/python-floats-and-decimal-precision-banker-s-rounding-and-money-traps

JSONL. (2025, April 29). *JSONL vs Parquet: Speed, storage, and when to use each*.
  https://jsonl.co/guide/jsonl-vs-parquet

Kinda Technical. (n.d.). *Simple math operations in programming*.
  https://kindatechnical.com/a-complete-beginners-guide-to-programming/simple-math-operations-in-programming.html

Merchant, K. (2018, March 5). *What I learned designing a calculator UI*. Medium.
  https://medium.com/@kmerchant/what-i-learned-designing-a-calculator-ui-9358a3112445

merolhack. (2026, October 9). *Clean REST API design: Practical rules for modern backend engineers*. DEV Community.
  https://dev.to/merolhack/clean-rest-api-design-practical-rules-for-modern-backend-engineers-39ji

mohammad222pr. (2025, March 14). *Structuring a FastAPI project: Best practices*. DEV Community.
  https://dev.to/mohammad222pr/structuring-a-fastapi-project-best-practices-53l6

Netguru. (n.d.). *React project structure*.
  https://www.netguru.com/blog/react-project-structure

Niessen, L. (n.d.). *React typical architecture*.
  https://www.lukasniessen.com/blog/163-react-typical-architecture/

patrykkomow12. (n.d.). *How to structure a FastAPI project: Feature packages, services and routers*. DEV Community.
  https://dev.to/patrykkomow12/how-to-structure-a-fastapi-project-feature-packages-services-and-routers-2l63

Python Software Foundation. (n.d.). *decimal — Decimal fixed point and floating point arithmetic*. Python Documentation.
  https://docs.python.org/2/library/decimal.html?highlight=decimal.decimal

saktanuthpeak. (n.d.). *Docker Compose best practices*. GitHub.
  https://github.com/saktanuthpeak/durian-bot/blob/HEAD/.agents/skills/docker-compose-bestpractices/SKILL.md

sercangundogan. (n.d.). *The ultimate React folder structure I use as a frontend developer*. DEV Community.
  https://dev.to/sercangundogan/the-ultimate-react-folder-structure-i-use-as-a-frontend-developer-4pfm

T0ggles. (n.d.). *Human-in-the-loop coding agents*.
  https://t0ggles.com/blog/human-in-the-loop-coding-agents

TomeVault. (n.d.). *Testing strategy*. TomeVault Skills Registry.
  https://skills.lc/tomevault-io/skills-registry/tomevault-io-skills-registry-greyhaven-ai-claude-code-config-testing-strategy-skill-md

trng-2440. (n.d.). *File formats: CSV, JSON, Parquet*. GitHub.
  https://github.com/trng-2440/training_notes/blob/HEAD/week-5-notes/203-file-formats-csv-json-parquet.md

Unisbadri. (n.d.). *Docker Compose: Multi-container*.
  https://docker.unisbadri.com/en/docker-compose/multi-container/

ZetCode. (n.d.). *Python decimal*.
  https://zetcode.com/python/decimal/
