"""Application factory.

``create_app`` builds the FastAPI application: settings → logging →
history store → calculation service → app with CORS, the request-id
middleware, the 400 error handlers and the calculator router. The
service is attached to ``app.state`` so the router can reach it
through the ``get_service`` dependency.

Run the dev server with::

    uvicorn app.main:app --reload --port 8000

The module-level ``app`` is the instance uvicorn serves. Tests build
their own app with ``create_app(Settings(data_dir=<tmp dir>))`` so they
never touch the real history tape.
"""

from __future__ import annotations

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .calculator.router import router as calculator_router
from .calculator.service import CalculatorService
from .calculator.store import HistoryStore
from .config import Settings, settings as default_settings
from .errors import register_error_handlers
from .logging import RequestIdMiddleware, configure_logging

__all__ = ["app", "create_app"]

logger = logging.getLogger(__name__)


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build the FastAPI application for the given settings."""
    settings = settings or default_settings
    configure_logging(settings.log_level)
    store = HistoryStore(
        settings.history_path, max_entries=settings.history_max_entries
    )
    service = CalculatorService(store)

    app = FastAPI(
        title="Sezzle Calculator",
        description="Take-home calculator: exact Decimal arithmetic with a "
        "paper-tape history.",
        version="0.1.0",
    )
    app.state.service = service
    app.state.settings = settings
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    # Added last so it is the outermost middleware: it sees every
    # request first and logs it after the response is sent.
    app.add_middleware(RequestIdMiddleware)
    register_error_handlers(app)
    app.include_router(calculator_router)
    logger.info(
        "Sezzle Calculator v%s started — data_dir=%s "
        "history_max_entries=%d log_level=%s",
        app.version,
        settings.data_dir,
        settings.history_max_entries,
        settings.log_level,
    )
    return app


app = create_app()
