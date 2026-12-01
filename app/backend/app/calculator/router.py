"""API router: one endpoint per operation, plus history and health.

The router is thin by design — it parses the request body, hands the
operands to the :class:`CalculatorService`, and serializes the result.
All arithmetic, tape recording and error semantics live in the service
and the ``arithmetic`` module.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from .schemas import (
    BinaryOperationRequest,
    CalculationResponse,
    ClearResponse,
    HealthResponse,
    HistoryEntryResponse,
    HistoryResponse,
    UnaryOperationRequest,
)
from .service import CalculationResult, CalculatorService, format_decimal

__all__ = ["get_service", "router"]

router = APIRouter(prefix="/api", tags=["calculator"])


def get_service(request: Request) -> CalculatorService:
    """The service instance built by the app factory (``app.state``)."""
    return request.app.state.service


def _response(result: CalculationResult) -> CalculationResponse:
    return CalculationResponse(
        id=result.id,
        result=format_decimal(result.result),
        expression=result.expression,
    )


@router.post("/add", response_model=CalculationResponse)
def add(
    body: BinaryOperationRequest, service: CalculatorService = Depends(get_service)
) -> CalculationResponse:
    """Add ``a`` and ``b``."""
    return _response(service.calculate("add", body.a, body.b))


@router.post("/subtract", response_model=CalculationResponse)
def subtract(
    body: BinaryOperationRequest, service: CalculatorService = Depends(get_service)
) -> CalculationResponse:
    """Subtract ``b`` from ``a``."""
    return _response(service.calculate("subtract", body.a, body.b))


@router.post("/multiply", response_model=CalculationResponse)
def multiply(
    body: BinaryOperationRequest, service: CalculatorService = Depends(get_service)
) -> CalculationResponse:
    """Multiply ``a`` by ``b``."""
    return _response(service.calculate("multiply", body.a, body.b))


@router.post("/divide", response_model=CalculationResponse)
def divide(
    body: BinaryOperationRequest, service: CalculatorService = Depends(get_service)
) -> CalculationResponse:
    """Divide ``a`` by ``b``."""
    return _response(service.calculate("divide", body.a, body.b))


@router.post("/power", response_model=CalculationResponse)
def power(
    body: BinaryOperationRequest, service: CalculatorService = Depends(get_service)
) -> CalculationResponse:
    """Raise ``a`` to the power ``b``."""
    return _response(service.calculate("power", body.a, body.b))


@router.post("/sqrt", response_model=CalculationResponse)
def sqrt(
    body: UnaryOperationRequest, service: CalculatorService = Depends(get_service)
) -> CalculationResponse:
    """Square root of ``a``."""
    return _response(service.calculate("sqrt", body.a))


@router.post("/percentage", response_model=CalculationResponse)
def percentage(
    body: BinaryOperationRequest, service: CalculatorService = Depends(get_service)
) -> CalculationResponse:
    """``a`` percent of ``b``."""
    return _response(service.calculate("percentage", body.a, body.b))


@router.get("/history", response_model=HistoryResponse)
def get_history(
    service: CalculatorService = Depends(get_service),
) -> HistoryResponse:
    """The paper tape: entries newest first, at most 100."""
    entries = service.list_history()
    return HistoryResponse(
        entries=[HistoryEntryResponse(**entry) for entry in entries],
        count=len(entries),
    )


@router.delete("/history", response_model=ClearResponse)
def clear_history(
    service: CalculatorService = Depends(get_service),
) -> ClearResponse:
    """Clear the tape; returns how many entries were removed."""
    return ClearResponse(cleared=service.clear_history())


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    """Liveness check."""
    return HealthResponse(status="ok")
