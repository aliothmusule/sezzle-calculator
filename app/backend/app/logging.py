"""Terminal logging: request ids, one line per request, one per event.

The first pass of this service had no application logging at all (the
store only warned on corrupt lines). This module adds the observability
a running service needs, with the stdlib ``logging`` module only:

- **Request id.** :class:`RequestIdMiddleware` accepts an incoming
  ``X-Request-ID`` header or generates a ``uuid4`` hex id, stores it
  in a :class:`contextvars.ContextVar` (so every log line emitted while
  handling that request carries it) and in ``request.state``, and
  returns it in the response ``X-Request-ID`` header.
- **Format.** ``2026-12-01 03:00:12 INFO app.logging [a1b2c3…] GET
  /api/add 200 3.1ms`` — timestamp, level, logger name, request id,
  message. The request id is injected by a handler-level filter, so
  it is present on every record the terminal handler emits — and,
  because the handler runs before the root logger's handlers, on
  records captured by test harnesses too.
- **Level.** :func:`configure_logging` sets the level of the ``app``
  logger tree from ``Settings.log_level`` (``CALCULATOR_LOG_LEVEL``,
  default ``INFO``). It is idempotent: repeated ``create_app`` calls
  (tests build an app per test) do not stack duplicate handlers.

Non-HTTP scopes (lifespan, websockets) pass through untouched.
"""

from __future__ import annotations

import contextvars
import logging
import time
import uuid

from starlette.types import ASGIApp, Message, Receive, Scope, Send

__all__ = [
    "REQUEST_ID_HEADER",
    "RequestIdMiddleware",
    "configure_logging",
    "get_request_id",
    "request_id_var",
]

#: Header carrying the request id, in and out.
REQUEST_ID_HEADER = "X-Request-ID"

#: Current request id, or ``None`` outside a request (startup, tests).
request_id_var: contextvars.ContextVar[str | None] = contextvars.ContextVar(
    "sezzle_request_id", default=None
)

#: Marker so :func:`configure_logging` adds its handler only once.
_HANDLER_MARKER = "_sezzle_logging_handler"


def get_request_id() -> str:
    """The current request id, or ``"-"`` outside a request."""
    return request_id_var.get() or "-"


class _RequestIdFilter(logging.Filter):
    """Stamp every ``app.*`` record with the current request id."""

    def filter(self, record: logging.LogRecord) -> bool:
        record.request_id = get_request_id()
        return True


def configure_logging(level: str = "INFO") -> None:
    """Configure the ``app`` logger tree for readable terminal output.

    Sets the level (from settings) and attaches a single stream
    handler with the request-id format. Safe to call repeatedly: the
    level is re-applied every time, the handler only once. The filter
    lives on the handler (not the logger): logger filters do not run
    for records propagating up from child loggers, while a handler
    filter stamps the record before formatting — and before the root
    logger's handlers (e.g. test capture) see it.
    """
    logger = logging.getLogger("app")
    logger.setLevel(level.upper())
    if not any(
        getattr(handler, _HANDLER_MARKER, False) for handler in logger.handlers
    ):
        handler = logging.StreamHandler()
        setattr(handler, _HANDLER_MARKER, True)
        handler.addFilter(_RequestIdFilter())
        handler.setFormatter(
            logging.Formatter(
                "%(asctime)s %(levelname)-7s %(name)-24s "
                "[%(request_id)s] %(message)s",
                datefmt="%Y-%m-%d %H:%M:%S",
            )
        )
        logger.addHandler(handler)


class RequestIdMiddleware:
    """Assign/propagate the request id and log one line per request.

    Pure ASGI middleware (no ``BaseHTTPMiddleware``): the contextvar
    is set in the same task that runs the endpoint, so service and
    store log lines emitted during the request carry the same id.
    """

    def __init__(self, app: ASGIApp) -> None:
        self.app = app
        self.logger = logging.getLogger("app.logging")

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        headers = dict(scope.get("headers", []))
        incoming = headers.get(b"x-request-id", b"").decode("latin-1").strip()
        request_id = incoming or uuid.uuid4().hex
        token = request_id_var.set(request_id)
        scope.setdefault("state", {})["request_id"] = request_id

        status_holder: dict[str, int] = {}

        async def send_with_id(message: Message) -> None:
            if message["type"] == "http.response.start":
                status_holder["status"] = message["status"]
                headers_out = [
                    (key, value)
                    for key, value in message.get("headers", [])
                    if key.lower() != b"x-request-id"
                ]
                headers_out.append(
                    (b"x-request-id", request_id.encode("latin-1"))
                )
                message = {**message, "headers": headers_out}
            await send(message)

        started = time.perf_counter()
        try:
            await self.app(scope, receive, send_with_id)
        finally:
            duration_ms = (time.perf_counter() - started) * 1000
            self.logger.info(
                "%s %s %s %.1fms",
                scope.get("method"),
                scope.get("path"),
                status_holder.get("status", "-"),
                duration_ms,
            )
            request_id_var.reset(token)
