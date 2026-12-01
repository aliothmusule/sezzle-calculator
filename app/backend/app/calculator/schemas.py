"""Pydantic request/response models for the calculator API.

Operands arrive as strings (``"0.1"``) to preserve exactness — results are
also returned as strings. JSON numbers are accepted too (Pydantic converts
them to ``Decimal``), but the frontend always sends strings, per the API
contract in ``docs/PLAN.md`` §7.
"""

from __future__ import annotations

from decimal import Decimal

from pydantic import BaseModel

__all__ = [
    "BinaryOperationRequest",
    "UnaryOperationRequest",
    "CalculationResponse",
    "HistoryEntryResponse",
    "HistoryResponse",
    "ClearResponse",
    "HealthResponse",
    "ErrorResponse",
]


class BinaryOperationRequest(BaseModel):
    """Request body for the two-operand operations."""

    a: Decimal
    b: Decimal


class UnaryOperationRequest(BaseModel):
    """Request body for the one-operand operations (``sqrt``)."""

    a: Decimal


class CalculationResponse(BaseModel):
    """Response for a calculation: the result as a Decimal string."""

    id: str
    result: str
    expression: str


class HistoryEntryResponse(BaseModel):
    """One entry of the paper tape."""

    id: str
    timestamp: str
    operation: str
    a: str
    b: str | None
    result: str
    expression: str


class HistoryResponse(BaseModel):
    """The tape: entries newest first, plus the count."""

    entries: list[HistoryEntryResponse]
    count: int


class ClearResponse(BaseModel):
    """Response for ``DELETE /api/history``: how many entries were removed."""

    cleared: int


class HealthResponse(BaseModel):
    """Response for ``GET /api/health``."""

    status: str


class ErrorResponse(BaseModel):
    """The one error shape used everywhere: ``{"error": "..."}``."""

    error: str
