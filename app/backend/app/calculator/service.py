"""Calculation service: validate → compute → record on the tape.

The router only talks to this service; the service owns the arithmetic
(``arithmetic.py``) and the history store (``store.py``). It builds the
human-readable ``expression`` for each operation and the tape entry that
is persisted as one JSONL line. Every successful calculation is logged
at INFO (operation, operands, result); the request id comes from the
logging contextvar, so the line ties to its request log line.
"""

from __future__ import annotations

import logging
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal

from . import arithmetic
from .arithmetic import DomainError
from .store import HistoryEntry, HistoryStore

__all__ = ["CalculationResult", "CalculatorService", "OPERATIONS", "format_decimal"]

logger = logging.getLogger(__name__)


def format_decimal(value: Decimal) -> str:
    """Render a Decimal as a plain string without trailing zeros.

    ``Decimal`` preserves scale, so ``(15 / 100) * 200`` is ``Decimal(
    "30.00")`` — correct, but a calculator should show ``"30"``. This
    renders ``30.00`` → ``"30"`` and ``0.30`` → ``"0.3"`` while keeping
    exact values intact (``1 / 3`` stays 28 digits). Scientific notation
    never leaks out: ``1E+3`` renders as ``"1000"``.
    """
    if value == 0:
        return "0"
    return format(value.normalize(), "f")

#: Operation name → arithmetic function. ``sqrt`` takes one operand.
OPERATIONS = {
    "add": arithmetic.add,
    "subtract": arithmetic.subtract,
    "multiply": arithmetic.multiply,
    "divide": arithmetic.divide,
    "power": arithmetic.power,
    "sqrt": arithmetic.sqrt,
    "percentage": arithmetic.percentage,
}

#: How each operation's expression is rendered on the tape.
_EXPRESSION_TEMPLATES = {
    "add": "{a} + {b}",
    "subtract": "{a} − {b}",
    "multiply": "{a} × {b}",
    "divide": "{a} ÷ {b}",
    "power": "{a} ^ {b}",
    "sqrt": "√{a}",
    "percentage": "{a}% of {b}",
}


@dataclass(frozen=True)
class CalculationResult:
    """The outcome of one calculation, before it is serialized."""

    id: str
    result: Decimal
    expression: str


class CalculatorService:
    """Coordinates arithmetic and the history tape."""

    def __init__(self, store: HistoryStore) -> None:
        self._store = store

    def calculate(
        self, operation: str, a: Decimal, b: Decimal | None = None
    ) -> CalculationResult:
        """Compute ``operation`` on ``a`` (and ``b``) and record it.

        Raises:
            ValueError: for an unknown operation, a missing second
                operand, or a mathematically undefined operation
                (:class:`DomainError`, a ``ValueError``).
        """
        if operation not in OPERATIONS:
            raise ValueError(f"Unknown operation: {operation}")
        if operation == "sqrt":
            result = arithmetic.sqrt(a)
            expression = _EXPRESSION_TEMPLATES["sqrt"].format(a=a)
        else:
            if b is None:
                raise DomainError("Invalid input: expected numeric values")
            result = OPERATIONS[operation](a, b)
            expression = _EXPRESSION_TEMPLATES[operation].format(a=a, b=b)

        entry: HistoryEntry = {
            "id": uuid.uuid4().hex,
            "timestamp": datetime.now(timezone.utc)
            .isoformat()
            .replace("+00:00", "Z"),
            "operation": operation,
            "a": str(a),
            "b": None if b is None else str(b),
            "result": format_decimal(result),
            "expression": expression,
        }
        self._store.append(entry)
        if operation == "sqrt":
            logger.info(
                "calculate operation=sqrt a=%s result=%s",
                a,
                format_decimal(result),
            )
        else:
            logger.info(
                "calculate operation=%s a=%s b=%s result=%s",
                operation,
                a,
                b,
                format_decimal(result),
            )
        return CalculationResult(id=entry["id"], result=result, expression=expression)

    def list_history(self) -> list[HistoryEntry]:
        """All tape entries, newest first."""
        return self._store.list()

    def clear_history(self) -> int:
        """Clear the tape; return the count removed."""
        return self._store.clear()
