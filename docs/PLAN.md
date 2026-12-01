# Sezzle Take-Home Calculator — Build Plan

| | |
|---|---|
| **Status** | **APPROVED by Alioth, 30 Nov 2026** — as written, with one change: the first pass is built **without Docker** (no Dockerfiles, no `docker-compose.yml` now; Docker packaging is a deferred follow-up step to run on Alioth's machine). |
| **Date** | 2026-11-30 |
| **Assessment** | Sezzle — Junior Software Engineer with Accounting Experience (LATAM, remote). Take-home received 30 Nov 2026 from Sofia Piñeros Saravia. |
| **Deadline** | "Within the next 5 business days" from Mon 30 Nov 2026 → calculated **Mon 7 Dec 2026** (not confirmed on Greenhouse). **Safe target: finish and submit Fri 4 Dec 2026.** |
| **Delivery** | GitHub repo link submitted on the Greenhouse test page: https://app3.greenhouse.io/tests/c99fd7b0477dffbf1bbcc93cf4d800b6 |
| **Stack (decided)** | Backend **Python + FastAPI** (chosen by Alioth; Go was Sezzle's preference, not a requirement — see §3, D5). Frontend **React + TypeScript (Vite)**. |

## 0. How to use this plan

1. Alioth reads this plan and approves it, or asks for changes. The open
   questions are listed in §15 — those are the decisions only he can make.
2. After approval, the build follows §14 in order. Each phase ends with its
   exit criteria (tests + coverage) before the next phase starts.
3. **Nothing is sent to Sezzle without Alioth's review and approval** — not
   the repo link, not a draft, nothing.
4. This plan is the spec. If the build needs to deviate from it, the deviation
   is written into this file first, then implemented.

## 1. Product definition

A **basic scientific calculator, but basic** — an accountant-style calculator
with a paper tape, not a full scientific calculator.

### In scope — operations

| Operation | Endpoint | Notes |
|---|---|---|
| Add | `POST /api/add` | `a + b` |
| Subtract | `POST /api/subtract` | `a − b` |
| Multiply | `POST /api/multiply` | `a × b` |
| Divide | `POST /api/divide` | `a ÷ b`; division by zero → 400 |
| Power | `POST /api/power` | `a` to the power of `b` |
| Square root | `POST /api/sqrt` | `√a`; negative input → 400 |
| Percentage | `POST /api/percentage` | `b`% of `a` (e.g. 15% of 200 = 30) |

### In scope — experience

- **Two-display, accountant-style UX** (§9): Display 1 = current entry /
  operation + result (running sum); Display 2 = tape/history panel fed by the
  backend, persisted, with tap-to-reuse.
- Keypad entry (digits, `.`, operators, `=`, `C`, `⌫`) **plus** keyboard
  support (digits, operators, `Enter` for `=`, `Escape` for `C`, `Backspace`).
- Input validation in the UI, backend errors shown nicely, basic responsive
  layout (two columns on desktop, stacked on mobile).
- Calculation history persisted on the backend (file-backed), exposed via
  `GET /api/history`, readable by the frontend's second display.

### Non-goals (explicitly out)

- No trigonometric, logarithmic, or other scientific functions.
- No user accounts, authentication, or multi-user state.
- No database. History lives in one append-only file (§8).
- No deployment beyond local Docker Compose. No CI/CD.
- No expression parser with parentheses or operator precedence — the UI is a
  classic two-operand calculator: enter `a`, pick an operation, enter `b`,
  press `=` (chained: the result becomes the next `a`).

## 2. Requirements traceability (from Sofia Piñeros' email, 30 Nov 2026)

| Assessment requirement | Where this plan covers it |
|---|---|
| Frontend React, TypeScript preferred | §5 frontend tree, React + TypeScript + Vite |
| Backend microservice, Go preferred (not mandatory) | FastAPI — §3 D5 (justification for the README) |
| Basic ops + optional power/sqrt/percentage | §1 operations table |
| Frontend: intuitive UI, input validation, error handling, basic responsive | §9 |
| Backend REST: endpoints per operation, validation, edge cases (÷0, invalid input), JSON | §7 API contract |
| Clean, idiomatic code in both layers | §4 research, §5 structure, §13 review checkpoints |
| Unit tests in both layers + coverage report | §10 |
| README: setup, API usage, design decisions | §14 phase 6 (README contents specified in §7, §9, §11) |
| Optional: Dockerfile to run frontend + backend together | §11 — **deferred to a follow-up pass** (first pass has no Docker) |
| Share the prompts used | `PROMPTS.md` at repo root, kept from the first prompt (§13) |
| 2–4 h effort, 5 business days | §14 sequence; safe target Fri 4 Dec |

## 3. Key decisions

| # | Decision | Choice | Why (short) | Rejected alternative |
|---|---|---|---|---|
| D1 | Arithmetic precision | `decimal.Decimal`, stdlib only, operands as strings | Exact base-10 results: `0.1 + 0.2 = 0.3` exactly. Matters for an accounting-flavored role. | `float` — binary rounding (`0.1 + 0.2 = 0.30000000000000004`) is exactly the bug an accounting team would notice. |
| D2 | History storage | **JSONL** — one JSON object per line, `app/backend/data/history.jsonl` | Append-only log: append a line, never rewrite. Human-readable, zero dependencies, trivially inspectable. Right-sized for ≤100 entries. | **Parquet** — columnar, compressed, needs `pyarrow`/`polars`, binary (not human-readable), immutable files (every append rewrites). Built for analytics over millions of rows; wasted overhead here. See §4.5 for the full comparison. |
| D3 | API shape | One endpoint per operation (as the assessment asks) + RESTful history resource (`GET`/`DELETE /api/history`) | Follows the assessment literally for operations; history is a genuine resource, so it follows REST conventions. | Single `POST /api/calculate` with an `operation` field — cleaner REST, but contradicts the assessment's "endpoints per operation". |
| D4 | UX | Two displays: main display + backend-fed tape | Accountant-style; the tape is the differentiator and proves the backend persistence works. | Single display + browser-only history — fails the requirement that history live on the backend. |
| D5 | Backend language | Python + FastAPI (Alioth's choice) | His strongest stack; best code quality in the 2–4 h budget. Go is "perferred" [sic] in the email — preferred, not mandatory. The README will state this explicitly, with the note that the API contract and tests are identical either way. | Go — matches the preference but adds a learning curve inside a timed assessment, with no recorded Go experience. |
| D6 | Frontend structure | Flat, type-based `src/` (components / hooks / services / utils) | Right-sized for a small app; research consensus is to start flat and split by feature only when the app grows. | Feature-based `src/features/*` — premature boundaries for ~8 files. |
| D7 | Backend structure | Thin routers + plain-function service + store; one `calculator` package | Keeps routes free of logic (testable without HTTP) and the store isolated behind one class. | Single `main.py` with everything — fine for a demo, unreadable as a portfolio piece. |
| D8 | Coverage bar | ≥80% lines on both layers; ≥90% on `arithmetic.py` + `store.py` | 80% is the commonly enforced minimum; the money-math and the persistence layer deserve more. | Chasing 100% everywhere — low value on UI glue code; the bar is set where it matters. |

## 4. Research notes (best practices consulted)

Sources are listed in the References (Appendix) in APA 7th edition format;
in-text citations below point to them. The points below are what each source
changed in this plan.

### 4.1 Decimal precision — the `0.1 + 0.2` problem

Binary `float` cannot represent most decimal fractions exactly:
`0.1 + 0.2` is `0.30000000000000004`, and `0.1 + 0.2 == 0.3` is `False`.
Python's `decimal` module does exact base-10 arithmetic and "is preferred in
accounting applications which have strict equality invariants" (Python
Software Foundation, n.d.).
Rules adopted from the research:

- Construct `Decimal` **from strings, never from floats** (`Decimal(0.1)`
  inherits the binary error; `Decimal('0.1')` is exact).
- Default context precision is 28 significant digits — more than enough.
- Rounding mode: display values are quantized to 10 decimal places with
  `ROUND_HALF_UP` (the "round half up" people expect, not the banker's
  `ROUND_HALF_EVEN` that Python's `round()` and Decimal's default use).
- Results travel as **JSON strings** (`"result": "0.3"`), never JSON numbers,
  so exactness survives serialization. Pydantic `Decimal` fields accept both
  strings and JSON numbers; the frontend sends strings. (Python Software
  Foundation, n.d.; ZetCode, n.d.; Kinda Technical, n.d.; HiveBook Wiki,
  n.d.)

### 4.2 FastAPI structure

FastAPI is deliberately unopinionated about layout. The consensus across the
sources: separate routing from logic, keep routes thin, put business logic in
plain functions/services, and group by feature when the app grows. For a
single-feature service the pragmatic shape is: `main.py` (app factory:
middleware, routers, error handlers), one package per feature with
`router.py` / `service.py` / `schemas.py`, and a `core`/`config` module for
settings. Over-layering (repository + unit-of-work + abstract bases) is
explicitly discouraged for a service this size. This plan follows that shape
(§5) without the enterprise ceremony. (patrykkomow12, n.d.; FastAPI Patterns,
n.d.; mohammad222pr, 2025)

### 4.3 React + TypeScript structure

React has no official folder structure; Vite imposes none. The guidance is
size-based: a flat `src/` tree (`components/`, `hooks/`, `services/`,
`utils/`) fits a small app (the rule of thumb cited is up to ~30–50
components); split by feature only when cross-feature imports or merge
conflicts appear. Other rules adopted: the `services/` (here `api.ts`) folder
is the **only** place that talks to the network; co-locate each component's
test next to it; `VITE_`-prefixed env vars for the API base URL, with
`.env.example` committed and `.env.local` ignored. (Netguru, n.d.; Niessen,
n.d.; sercangundogan, n.d.)

### 4.4 REST API design

- Resources are nouns, plural, lowercase (`/api/history`); the HTTP method
  carries the verb. **Deliberate deviation:** the operation endpoints are
  verbs (`/api/add`) because the assessment explicitly asks for "endpoints
  per operation" — the README will say so, so a reviewer sees it as a
  conscious choice, not ignorance.
- Status codes carry the outcome: `200` success, `400` for invalid input
  (malformed or semantically invalid), never `200` with an error buried in
  the body.
- One consistent error shape everywhere: `{"error": "..."}`.
- Collections are returned as an object with metadata, not a bare array:
  `GET /api/history` → `{"entries": [...], "count": n}`.
  (fuadhusnan_f44f3e13, 2026; merolhack, 2026; BayQuant, n.d.)

### 4.5 Storage: JSONL vs Parquet (decision D2, full reasoning)

| Dimension | JSONL | Parquet |
|---|---|---|
| Append | **Append one line, zero rewrite** — the native shape of a log | Immutable files; every append rewrites the file (or needs partitioning) |
| Readability | Human-readable; `cat`, `grep`, `jq`, any text editor | Binary; needs a library to inspect |
| Dependencies | None (stdlib) | `pyarrow` or `polars` |
| Schema | Schema-free (we validate with Pydantic on read) | Strict embedded schema |
| Compression / query speed | None / full scan | Excellent — but only matters at scale |
| Fit for ≤100 short records | **Exact fit** | "Format overhead is wasted on tiny datasets" |

Parquet wins on analytics over millions of rows (column pruning, compression).
This tape is at most 100 short records, appended one at a time, read whole.
JSONL is the right tool. Alioth's Parquet/Polars experience is real and stays
on his CV — it is simply not the right format for this log. A future
migration path (export the tape to Parquet for analysis) is a non-goal, noted
here only so the choice reads as deliberate. (JSONL, 2025; trng-2440, n.d.;
Converting.cloud, n.d.)

### 4.6 Docker packaging

> **Deferred in the first pass (Alioth, 30 Nov 2026).** No Dockerfiles and
> no `docker-compose.yml` are created now. This section is the spec for the
> follow-up pass, to be verified on Alioth's machine (Docker is not installed
> in this development VM).

- One service per container (frontend, backend), one `docker-compose.yml`
  orchestrating both; `docker compose up` is the whole run story.
- Multi-stage frontend build (Node builds the static bundle, nginx serves
  it) so the runtime image stays small.
- Services resolve each other by service name on Compose's default network;
  only the ports the user needs are published.
- `depends_on` with a `service_healthy` condition on the backend healthcheck
  (`GET /api/health`), not a bare `depends_on` (startup order ≠ readiness).
- Persistent state in an explicitly managed named volume (the history file).
- No `version:` key (Compose v2), `docker compose` (not `docker-compose`).
  (Unisbadri, n.d.; saktanuthpeak, n.d.)

### 4.7 Testing + coverage

- Pyramid: unit tests for pure logic (arithmetic, store, formatting), API
  tests for endpoints via FastAPI's `TestClient`, component tests with
  Vitest + Testing Library (mocked `fetch`).
- Coverage is a guideline, not a goal: tests must validate logic, error
  handling and edge cases, not inflate a number. Enforced floor: 80% lines
  per layer (§10). (TomeVault, n.d.; DeepWiki, n.d.)
- `pytest --cov=app` + `vitest run --coverage` (v8 provider); HTML reports
  saved under each layer's `coverage/` or `htmlcov/` and summarized in the
  README.

### 4.8 Building with AI assistance

Spec-first (this document is the spec), explicit review checkpoints, plan
mode before execution for multi-file changes, test as you go (not at the end),
and a chronological prompt log treated like version control for the
human–AI interaction ("Keep a chronological prompt log to replay collaboration
and diagnose failures caused by unclear instructions"). Checkpoints for this
build are in §13. (Blink, n.d.; T0ggles, n.d.; Grobler, n.d.)

### 4.9 Calculator UX (two-display, tape)

Adding-machine / ledger calculators show the full expression on the top line
and a live result preview underneath, and print every completed calculation
to a scrollable paper tape grouped by day, with tap-to-reuse (tap a past
expression to recall it, tap a result to insert it). Tape implementations cap
the visible tape (e.g. "the tape keeps the last 100 lines") and keep a
running total. This plan adopts exactly that pattern, with the tape fed by
the backend instead of device storage. (Merchant, 2018; CoolTool, n.d.;
CalcTrail, n.d.)

## 5. Architecture and file structure

```
sezzle-calculator/
├── .gitignore
├── README.md                  # Setup, API usage, design decisions, Docker tutorial
├── PROMPTS.md                 # AI prompt log (kept from the first prompt)
├── docker-compose.yml         # backend + frontend together — DEFERRED (follow-up pass; not created now)
├── app/
│   ├── backend/
│   │   ├── app/
│   │   │   ├── __init__.py
│   │   │   ├── main.py        # app factory: FastAPI(), CORS, exception handlers, routers
│   │   │   ├── config.py      # settings (pydantic-settings): data dir, history cap, CORS
│   │   │   ├── errors.py      # 400 mapping for validation + domain errors
│   │   │   └── calculator/
│   │   │       ├── __init__.py
│   │   │       ├── arithmetic.py   # pure Decimal functions (no HTTP, no I/O)
│   │   │       ├── schemas.py      # Pydantic request/response models
│   │   │       ├── service.py      # calculate(): validate → compute → record in history
│   │   │       ├── store.py        # HistoryStore: JSONL file + bounded deque
│   │   │       └── router.py       # endpoints: ops, /history, /health
│   │   ├── tests/
│   │   │   ├── conftest.py         # fixtures: TestClient, temp data dir
│   │   │   ├── test_arithmetic.py
│   │   │   ├── test_store.py
│   │   │   ├── test_api.py
│   │   │   └── test_history.py     # persistence across restarts, cap behaviour
│   │   ├── data/
│   │   │   └── .gitkeep            # history.jsonl lives here at runtime (gitignored)
│   │   ├── requirements.txt
│   │   ├── requirements-dev.txt
│   │   ├── pytest.ini
│   │   └── Dockerfile               # DEFERRED (follow-up pass; not created now)
│   └── frontend/
│       ├── index.html
│       ├── package.json
│       ├── vite.config.ts
│       ├── vitest.config.ts
│       ├── tsconfig.json
│       ├── tsconfig.node.json
│       ├── .env.example            # VITE_API_URL=http://localhost:8000
│       ├── Dockerfile              # multi-stage: node build → nginx serve — DEFERRED (follow-up pass)
│       ├── nginx.conf              # DEFERRED (follow-up pass)
│       └── src/
│           ├── main.tsx
│           ├── App.tsx             # two-column layout, backend status
│           ├── App.css             # design tokens + layout
│           ├── api.ts              # ONLY file that calls fetch
│           ├── types.ts            # Operation, HistoryEntry, ApiError
│           ├── components/
│           │   ├── Display.tsx     # Display 1 (+ tests)
│           │   ├── Keypad.tsx      # digit/operator keys (+ tests)
│           │   ├── Tape.tsx        # Display 2: history list (+ tests)
│           │   └── StatusPill.tsx  # backend online/offline (+ tests)
│           ├── hooks/
│           │   └── useCalculator.ts  # entry state machine (+ tests)
│           ├── utils/
│           │   └── format.ts       # display formatting of Decimal strings (+ tests)
│           └── test/
│               └── setup.ts
└── docs/
    ├── PLAN.md                     # this file
    └── screenshots/                # UI screenshots (build phase; .gitkeep now)
```

Notes:

- `app/` holds all application code; `docs/` holds documentation only.
- Backend tests live in `app/backend/tests/`; frontend tests are co-located
  next to their source files (`*.test.tsx`), per §4.3.
- The `data/` directory is created by the app at runtime if missing;
  `history.jsonl` itself is gitignored (runtime data, not source).

## 6. Function map

### Backend — who calls whom

```
main.create_app()
  └─ includes calculator.router
  └─ registers exception handlers (errors.py)

router.POST /api/{add,subtract,multiply,divide,power,sqrt,percentage}
  └─ service.calculate(operation, a: Decimal, b: Decimal | None)
       ├─ arithmetic.add/subtract/multiply/divide/power/sqrt/percentage(a, b)
       │    └─ raises ValueError("Division by zero…") / ValueError("…negative…")
       ├─ store.append(entry)            # on success only
       └─ returns CalculationResult(id, result: Decimal, expression: str)

router.GET /api/history
  └─ store.list() -> list[HistoryEntry]  # newest first, max 100

router.DELETE /api/history
  └─ store.clear() -> int                # entries removed

router.GET /api/health
  └─ (no dependencies) -> {"status": "ok"}
```

### Backend — functions

| Function | File | Signature / contract |
|---|---|---|
| `add/subtract/multiply/divide/power/sqrt/percentage` | `arithmetic.py` | `(Decimal, Decimal) -> Decimal` (`sqrt` takes one). Pure, no I/O. `divide` raises `ValueError` on zero divisor; `sqrt` raises `ValueError` on negative. `power` with non-integer exponent uses the Decimal context (28-digit precision). |
| `calculate` | `service.py` | `(operation: str, a: Decimal, b: Decimal \| None) -> CalculationResult`. Dispatches to `arithmetic`, builds the `expression` string (`"0.1 + 0.2"`), records the entry via `store.append`, returns result + id + expression. |
| `HistoryStore.__init__` | `store.py` | `(path: Path, max_entries: int = 100)`. Loads the last `max_entries` lines from the JSONL file into a `deque(maxlen=100)`. Missing file → empty store. Corrupt line → skipped and logged, never fatal. |
| `HistoryStore.append` | `store.py` | `(entry: HistoryEntry) -> HistoryEntry`. Appends one JSON line (file opened in append mode), appends to the deque, and if the file now holds more than `max_entries` lines, rewrites it with the last 100 (atomic: temp file + rename). Holds a `threading.Lock`. |
| `HistoryStore.list` | `store.py` | `() -> list[HistoryEntry]`, newest first. |
| `HistoryStore.clear` | `store.py` | `() -> int`. Truncates the file and the deque; returns entries removed. |
| `create_app` | `main.py` | `() -> FastAPI`. Wires CORS, exception handlers, router. Reads settings from `config.py`. |
| Route handlers | `router.py` | One thin function per endpoint: parse body (Pydantic), call `service.calculate` / `store`, return JSON. No arithmetic here. |

### Frontend — who calls whom

```
App
 ├─ useCalculator()          # owns entry/operation/result/error state
 │    ├─ api.calculate(op, a, b)      # POST /api/<op>
 │    ├─ api.getHistory()             # GET /api/history → refresh tape
 │    └─ api.clearHistory()           # DELETE /api/history
 ├─ <Display/>               # expression + live result + running total
 ├─ <Keypad/>                # emits digit/operator/= /C /⌫ events to the hook
 ├─ <Tape/>                  # renders entries; click result → reuse as entry
 └─ <StatusPill/>            # api.checkHealth() on mount
```

### Frontend — functions

| Function | File | Contract |
|---|---|---|
| `calculate` | `api.ts` | `(op, a: string, b?: string) -> Promise<string>` (result as Decimal string). Throws `Error` with the backend's `error` message on 400. |
| `getHistory` | `api.ts` | `() -> Promise<HistoryEntry[]>` |
| `clearHistory` | `api.ts` | `() -> Promise<number>` (entries cleared) |
| `checkHealth` | `api.ts` | `() -> Promise<boolean>` (false on any failure) |
| `useCalculator` | `hooks/useCalculator.ts` | State machine: `entry`, `operation`, `result`, `error`, `loading`, `history`. Actions: `inputDigit`, `inputOperator`, `equals`, `clear`, `backspace`, `reuseResult`, `clearHistory`. Calls `api.*`, refreshes history after every successful calculation. |
| `formatDecimal` | `utils/format.ts` | `(value: string) -> string`. Display quantization: max 10 decimal places, `ROUND_HALF_UP`, trailing zeros stripped, thousands grouping for the integer part. Display-only; stored values stay exact. |
| `Display` / `Keypad` / `Tape` / `StatusPill` | `components/*` | Presentational; all logic lives in the hook or `api.ts`. `Tape` receives entries + `onReuse` + `onClear` as props. |

### Memory discipline (hard rule)

- History is **capped at 100 entries everywhere**: `deque(maxlen=100)` in
  memory, file compaction to the last 100 lines on append (§8), and the API
  never returns more than 100 entries.
- No unbounded lists anywhere: the frontend keeps only the last fetched
  history page (≤100 entries) in state; the tape renders at most 100 rows.
- The store holds one lock and one small deque — no caches that grow, no
  per-request allocations retained after the request ends.

## 7. API contract

Base URL (local dev): `http://localhost:8000`. Interactive docs:
`http://localhost:8000/docs` (FastAPI's automatic OpenAPI UI).

### Operations — one endpoint per operation

Request (operands as **strings** to preserve exactness; JSON numbers also
accepted):

```http
POST /api/add
Content-Type: application/json

{"a": "0.1", "b": "0.2"}
```

Response `200`:

```json
{"id": "9f2c…", "result": "0.3", "expression": "0.1 + 0.2"}
```

| Endpoint | Body | Response `200` |
|---|---|---|
| `POST /api/add` | `{"a": "…", "b": "…"}` | `{"id", "result", "expression": "a + b"}` |
| `POST /api/subtract` | `{"a", "b"}` | `"expression": "a − b"` |
| `POST /api/multiply` | `{"a", "b"}` | `"expression": "a × b"` |
| `POST /api/divide` | `{"a", "b"}` | `"expression": "a ÷ b"` |
| `POST /api/power` | `{"a", "b"}` | `"expression": "a ^ b"` |
| `POST /api/sqrt` | `{"a"}` | `"expression": "√a"` |
| `POST /api/percentage` | `{"a", "b"}` | `"expression": "b% of a"` |

### History

```http
GET /api/history
```

```json
{"entries": [{"id": "…", "timestamp": "2026-12-04T10:15:00Z", "operation": "add", "a": "0.1", "b": "0.2", "result": "0.3", "expression": "0.1 + 0.2"}], "count": 1}
```

Entries are newest first, at most 100. `DELETE /api/history` → `200
{"cleared": 1}`.

### Health

`GET /api/health` → `200 {"status": "ok"}`.

### Errors — one shape everywhere

```http
POST /api/divide
{"a": "1", "b": "0"}
→ 400 {"error": "Division by zero is not allowed"}

POST /api/sqrt
{"a": "-9"}
→ 400 {"error": "Cannot calculate the square root of a negative number"}

POST /api/add
{"a": "not a number", "b": 1}
→ 400 {"error": "Invalid input: expected numeric values"}
```

Missing fields, wrong types and malformed JSON all map to `400` with the
same `{"error": ...}` shape (Pydantic validation errors are converted by the
handler in `errors.py`; FastAPI's default `422` is deliberately not used, so
the frontend has exactly one error case to handle).

## 8. Data model and storage

### History entry (one JSON object per line in the JSONL file)

```json
{"id": "uuid4", "timestamp": "2026-12-04T10:15:00Z", "operation": "add", "a": "0.1", "b": "0.2", "result": "0.3", "expression": "0.1 + 0.2"}
```

- `id`: `uuid4` hex, generated by the backend.
- `timestamp`: UTC, ISO 8601.
- `operation`: one of `add | subtract | multiply | divide | power | sqrt | percentage`.
- `a`, `b`, `result`: **strings** (Decimal-safe; `b` is `null` for `sqrt`).
- `expression`: human-readable, built by the service (`"0.1 + 0.2"`).

### Store behaviour

- **Append:** open the file in append mode, write one line, `flush()`.
  Appends never rewrite history.
- **Cap:** after appending, if the file holds more than 100 lines, rewrite it
  with the last 100 lines (temp file + atomic rename). Cost is trivial at
  this size and keeps both file and memory bounded (§6).
- **Load:** at startup, read the file streaming, keep the last 100 lines in
  a `deque(maxlen=100)`. A corrupt line is skipped and logged, never fatal.
- **Concurrency:** one `threading.Lock` around append/list/clear; the dev
  server runs a single uvicorn worker. Documented limitation: this is not a
  multi-worker store (out of scope for the assessment).
- **Clear:** truncate the file and the deque; returns the count removed.
- **Restart persistence:** entries survive a backend restart because the
  file is the source of truth; the deque is rebuilt from it on startup. A
  test (`test_history.py`) proves this by restarting the store against the
  same temp file.

## 9. UX and design

### The two displays

**Display 1 — main (left column, ~420 px):** the working calculator.

- Top line: the expression as typed, e.g. `12 + 7` (muted, monospace).
- Big line underneath: the live result preview as you type, and the final
  result after `=` (large, tabular numerals).
- **Running sum:** after `=`, the result becomes the starting value of the
  next operation — the display keeps the running total visible, e.g. after
  `12 + 7 = 19`, pressing `+ 3 =` shows `19 + 3 = 22`. This is the
  accountant behaviour: the total is always the current value.
- Keypad: classic layout — `7 8 9 ÷`, `4 5 6 ×`, `1 2 3 −`, `0 . = +`,
  plus a second row for `xʸ`, `√`, `%`, `C`, `⌫`. Operators on the right,
  `=` as the large accent key.
- Errors appear in-line under the display (red, with the backend's message),
  and the entry is preserved so the user can fix it instead of starting over.

**Display 2 — tape (right column, flexible width):** the paper tape.

- Scrollable list, newest at the top, each line: `expression = result` +
  timestamp. Monospace, receipt-paper styling (see Design below).
- **Tap to reuse:** clicking a result inserts it as the current entry;
  clicking an expression recalls it for editing. (Pattern from ledger-style
  calculator apps.)
- Footer: running total of the tape + a `Clear tape` button (asks for
  confirmation, calls `DELETE /api/history`).
- Empty state: "No calculations yet — your tape will appear here."
- Offline state: if the history fetch fails, the tape shows "History
  unavailable — is the backend running?" and the status pill turns red.

### Layout and states

- Desktop (≥900 px): two columns — calculator left, tape right.
- Mobile (<900 px): single column, calculator first, tape below.
- States to handle and test: loading (`Calculating…` on the `=` key),
  backend offline (status pill + tape notice + a clear message on
  calculate), validation error (empty/non-numeric input, client-side),
  backend error (400 message shown verbatim).

### Design (chosen direction)

**"Modern ledger"** — a clean, paper-and-ink calculator, not a toy and not a
dark hacker theme:

- **Palette:** warm paper background `#f4f1ea`; calculator card white
  `#ffffff` with a soft shadow; display panel dark ink `#111827` with
  near-white digits and a muted green-grey expression line (`#9ca3af`);
  tape paper `#fffdf5` with faint ruled lines; accent indigo `#4f46e5` for
  `=` and primary actions; operator keys soft grey `#e5e7eb`; danger/clear
  in muted red `#b91c1c`.
- **Typography:** system UI font for labels and buttons; `ui-monospace`,
  `"SF Mono"`, `Menlo`, monospace for all numbers (tabular figures so digits
  never jump as values change).
- **Shape:** 12 px card radius, 8 px key radius, generous padding; keys at
  least 48 px tall (touch-friendly).
- **Tape styling:** monospace lines, dashed separators between entries, the
  running total in bold at the foot — like a printed receipt.
- Screenshots of the finished UI go in `docs/screenshots/` during the build
  phase (desktop 1280×860, tablet 768×1024, mobile 390×844 — one per
  size, tape seeded first), and are linked from the README. Status:
  captured 1 Dec 2026 from `docs/screenshots/preview.html`, a static
  render that inlines the real `App.css` and reproduces the exact
  component markup (no backend, no JavaScript) — the dev VM's Chromium
  cannot load the live app (its Local Network Access check blocks
  loopback navigation), so the static render is what the screenshots
  show. Capture: playwright-core (from the bun cache) driving the VM's
  Chromium over a `file://` URL; launching that Chromium requires the
  Hatch WebGL domain policy switches — a policy file whose first line
  is `hatch-webgl-allowed-domains-v1` followed by strictly sorted
  registrable domains, one per line, ending with a newline, passed as
  `--hatch-webgl-allowed-domains-file` plus its lowercase-hex SHA-256
  as `--hatch-webgl-allowed-domains-sha256` (validate with
  `--hatch-validate-webgl-allowed-domains --version`). A live-app
  retake on a machine with a working browser is still possible before
  submission (see the README's Screenshots section).

## 10. Testing plan

### Backend — pytest + pytest-cov (target ≥80% lines; ≥90% on `arithmetic.py` + `store.py`)

| File | Cases |
|---|---|
| `test_arithmetic.py` | Each op incl. negatives, zero, decimals; **exactness: `0.1 + 0.2 == 0.3`**, `1/3` precision (28 digits); divide by zero → `ValueError`; sqrt of negative → `ValueError`; power edge cases (`x^0 = 1`, fractional exponent); percentage (`200, 15 → 30`). |
| `test_store.py` | Append then list; cap at 100 (append 101 → 100 remain, oldest dropped); clear returns count; corrupt line skipped; missing file → empty store. |
| `test_api.py` | Every endpoint happy path; divide-by-zero → 400; sqrt negative → 400; non-numeric → 400; missing field → 400; malformed JSON → 400; health → 200. |
| `test_history.py` | Persistence across restarts: write entries, create a new store on the same file, entries are all there. History appears in `GET /api/history` after a calculation `POST`. |

Commands: `python -m pytest --cov=app --cov-report=term-missing --cov-report=html`
from `app/backend/`. Reports in `app/backend/htmlcov/`.

### Frontend — Vitest + Testing Library + jsdom, `@vitest/coverage-v8` (target ≥80% lines)

| File | Cases |
|---|---|
| `api.test.ts` | Correct URL/body per operation (strings, not numbers); 400 → throws backend message; `getHistory` parses entries; `checkHealth` true/false/network failure. |
| `useCalculator.test.ts` | Digit entry builds the expression; `=` calls the API and stores the result; result chains as next `a`; `C`/`⌫` behaviour; `reuseResult` sets the entry. |
| `Display/Keypad/Tape/StatusPill.test.tsx` | Render states; tape renders entries newest-first; clicking a result calls `onReuse`; clear button calls `onClear` (with confirm); offline pill text. |
| `format.test.ts` | `0.3000000000` → `0.3`; large numbers grouped; 10-decimal cap. |

Commands: `npm run test:coverage` from `app/frontend/`. Report in
`app/frontend/coverage/`. `fetch` is mocked in all frontend tests — the real
backend is exercised only by the integration smoke test (§14).

## 11. Docker plan

> **DEFERRED — first pass has no Docker (Alioth, 30 Nov 2026).** This
> section is kept as the spec for the follow-up pass on Alioth's machine.
> Nothing in this section is built now.

```
app/backend/Dockerfile     # python:3.12-slim; pip install -r requirements.txt;
                           # uvicorn app.main:app --host 0.0.0.0 --port 8000
app/frontend/Dockerfile    # stage 1 node:20-alpine: npm ci && npm run build
                           # stage 2 nginx:alpine: copy dist + nginx.conf
docker-compose.yml         # services: backend (8000), frontend (3000)
                           # backend healthcheck: GET /api/health
                           # frontend depends_on backend (service_healthy)
                           # named volume sezzle-history -> /app/data
```

- **Env note:** `VITE_API_URL` is baked into the frontend bundle at build
  time. In Compose it is passed as a build arg set to
  `http://localhost:8000` (the browser calls the backend from the host, so
  `localhost` is correct for local use). The README tutorial will explain
  this explicitly — it is the single most common gotcha in this setup.
- **History volume:** the JSONL file lives in a named volume so the tape
  survives `docker compose down` / container rebuilds.
- **Verification (build phase):** `docker compose up --build`, then
  `curl localhost:8000/api/health`, open `localhost:3000`, run one
  calculation, confirm it lands on the tape, `docker compose down`.
- **Known limitation:** Docker is **not installed in this development VM**
  (verified 30 Nov 2026: `docker: command not found`). Docker verification
  must run on a machine with Docker (Alioth's machine) — it is a build-phase
  step, not something assumed done here.

## 12. Git workflow

- **Branches:** `main` is the protected line — nothing is committed to it
  directly. All work happens on `dev`; feature branches (`feature/<name>`)
  may branch off `dev` for larger pieces. Merge `dev` → `main` only via a
  pull request, after tests pass and Alioth reviews.
- **Commits:** atomic — one file or one concern per commit, imperative
  mood, Conventional Commits: `feat(backend): add Decimal arithmetic module`,
  `test(frontend): cover divide-by-zero error display`,
  `docs: add Docker run tutorial`. No "wip" or mega-commits.
- **Current state:** repo initialized locally on `dev` with this plan and
  the empty skeleton (see §16). **No push to GitHub yet** — pushing and
  opening PRs happen only after Alioth confirms the repository selection
  (GitHub App installation is in progress separately).
- **.gitignore:** `.venv/`, `__pycache__/`, `node_modules/`, `dist/`,
  `htmlcov/`, `coverage/`, `.coverage`, `.env`, `.env.local`,
  `app/backend/data/*.jsonl`, `*.log`.

## 13. AI-assisted build rules

- **Spec-first:** this plan is the spec. The agent builds to it, not to a
  vibe. If the spec is ambiguous, the agent asks instead of guessing.
- **Prompt log:** `PROMPTS.md` at the repo root, kept from the first prompt.
  Every prompt used during the build is appended there (quoted or faithfully
  summarized) with what it produced. No reconstruction at the end.
- **Review checkpoints (human-in-the-loop):**
  1. This plan — Alioth approves before any code.
  2. Backend + tests + coverage — review before starting the frontend.
  3. Frontend + tests + coverage — review before screenshots.
  4. Screenshots + local verification — review before submission. (Docker
     verification is a deferred follow-up pass, not a checkpoint of this build.)
  5. Final review of the repo + README — Alioth approves, then the link is
     submitted on Greenhouse.
- **Verify, don't trust:** after every phase, run the tests, run the smoke
  test, and read the failing output before fixing. Tests run as you go, not
  at the end.
- **One concern at a time:** small, reviewable steps; atomic commits (§12).

## 14. Build sequence (after plan approval)

| Phase | Work | Exit criteria |
|---|---|---|
| 1 | Backend: `arithmetic.py` (Decimal) + `store.py` (JSONL) + `service.py` + `router.py` + `main.py`; `pytest` suite | All backend tests pass; coverage ≥80% (≥90% arithmetic/store); `curl` smoke test of every endpoint incl. error cases |
| 2 | Frontend: `api.ts`, `useCalculator`, `Display`, `Keypad`, `Tape`, `StatusPill`, styles; Vitest suite | All frontend tests pass; coverage ≥80%; `npm run build` compiles clean |
| 3 | Integration smoke: run both layers, exercise every operation in the UI, check the tape persists across a backend restart | Manual checklist in the README's verification section, all boxes ticked |
| 4 | **Deferred — Docker packaging** (Dockerfiles + `docker-compose.yml`, §11) | Follow-up pass on Alioth's machine; not part of this build |
| 5 | Docs + screenshots: README (setup, API examples, decisions; Docker tutorial replaced by a short deferral note), screenshots into `docs/screenshots/` | README complete; screenshots captured at desktop + tablet + mobile from the static preview (real CSS/markup) |
| 6 | Final review: repo-wide read-through, coverage reports regenerated, PROMPTS.md complete | Alioth reviews and approves; then (only then) push to GitHub + submit the Greenhouse link |

**Nothing is sent to Sezzle without Alioth's review and approval.**

## 15. Risks and open questions for Alioth

**Resolved 30 Nov 2026:** Alioth approved this plan as written. Q1–Q3 and Q5
are confirmed as proposed; Q4 was answered with the no-Docker first pass (see
below). The questions are kept here for the record.

1. **Storage choice (D2):** JSONL is recommended over Parquet for the tape.
   Confirm you agree — or say if you want Parquet anyway (it is doable, just
   heavier: `pyarrow`/`polars` dependency, binary file, rewrite-on-append). —
   **Resolved:** JSONL confirmed.
2. **Decimal-string API (D1/§7):** results travel as JSON strings
   (`"0.3"`) for exactness. Confirm this is acceptable, or say if you prefer
   plain JSON numbers (simpler for a reviewer, but reintroduces float
   rounding on the frontend). — **Resolved:** results as JSON strings confirmed.
3. **Design direction (§9):** "modern ledger" — warm paper, dark display,
   indigo accent. Approve, or name a different direction (e.g. all-light,
   Sezzle-purple accent, dark mode). — **Resolved:** "modern ledger" confirmed.
4. **Docker verification (§11):** Docker is not installed in this VM, so
   that step needs your machine (or another Docker host). Confirm where it
   will run. — **Resolved:** first pass without Docker; Docker packaging and
   verification are a follow-up pass on Alioth's machine.
5. **Scope check:** basic ops + power/sqrt/percentage, no trig/log — confirm
   nothing else should be added. — **Resolved:** scope confirmed as proposed.

## 16. Status of prior work (for the record)

An initial build attempt ran on 30 Nov 2026 before this planning phase was
ordered. It produced a float-based FastAPI backend (22 tests, 100% coverage)
and a React frontend draft (code written, dependencies never installed — the
install was aborted when the stop instruction arrived). That work was stopped
mid-flight by Alioth's instruction to plan first. The draft is preserved for
reference only at `_archive/draft-build-2026-11-30/` and is **not** part of
the planned structure; the build phase rebuilds under `app/` following this
plan (reusing ideas and test patterns from the draft where they still fit,
notably the Decimal change and the history feature, which the draft lacked).

## 17. Ciclo de vida del desarrollo de software (SDLC)

Alioth's recollection was close: the classic software development life cycle
is **Planeación → Análisis → Diseño → Desarrollo → Pruebas → Mantenimiento**
— planning comes before analysis, and design and testing sit between
development and maintenance. This section maps the whole effort to those
phases.

| SDLC phase | What it covers in this project | Plan sections | Status |
|---|---|---|---|
| **Planeación** | Scope, stack decision, deadlines, delivery route | §0, §1, §2, §15 | Done — this plan, approved 30 Nov 2026 |
| **Análisis** | Requirements traceability, research, key decisions | §2, §3, §4 | Done — this plan |
| **Diseño** | Architecture, file structure, function map, API contract, data model, UX and design | §5, §6, §7, §8, §9 | Done — decisions in this plan |
| **Desarrollo** | Backend + frontend, built per §14 phases 1–2 | §14 phases 1–2 | This build |
| **Pruebas** | Unit tests + coverage (§10), integration smoke test (§14 phase 3) | §10, §14 phase 3 | This build |
| **Mantenimiento** | Fixes after delivery if Sezzle asks for changes; Docker packaging as a deferred follow-up | §11 (deferred), §14 phase 4 | After delivery |

## Appendix — References (APA 7th edition): sources consulted (2026-11-30)

References are formatted per the *Publication Manual of the American
Psychological Association* (7th edition): alphabetical by author or
organization, hanging indent (first line flush, continuation lines indented),
webpage titles in sentence case and italics. `(n.d.)` is used where no
publication date could be verified on the source, and the organization or
site is used as author where no personal author is shown. The site name is
omitted when it is the same as the author. Every URL below is one the plan
already listed; no source was added or removed.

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
