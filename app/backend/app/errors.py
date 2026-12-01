"""Error handlers: every client error is HTTP 400 with ``{"error": ...}``.

FastAPI's default 422 is deliberately not used, so the frontend has
exactly one error case to handle (plan §7):

- Validation errors (missing fields, wrong types, malformed JSON) →
  ``400 {"error": "Invalid input: expected numeric values"}``.
- Domain errors (division by zero, square root of a negative number, …) →
  ``400 {"error": "<the operation's message>"}``.

``RequestValidationError`` is registered before ``ValueError`` because it
is a ``ValueError`` subclass (via Pydantic's ``ValidationError``); Starlette
resolves the most specific handler first, so validation errors keep their
generic message while domain errors keep theirs.
"""

from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

__all__ = ["INVALID_INPUT_MESSAGE", "register_error_handlers"]

INVALID_INPUT_MESSAGE = "Invalid input: expected numeric values"


async def _validation_error_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    return JSONResponse(status_code=400, content={"error": INVALID_INPUT_MESSAGE})


async def _value_error_handler(request: Request, exc: ValueError) -> JSONResponse:
    return JSONResponse(status_code=400, content={"error": str(exc)})


def register_error_handlers(app: FastAPI) -> None:
    """Register the 400 handlers on ``app``."""
    app.add_exception_handler(RequestValidationError, _validation_error_handler)
    app.add_exception_handler(ValueError, _value_error_handler)
