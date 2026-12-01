"""Pure decimal arithmetic for the calculator.

Every function here is a pure function of :class:`decimal.Decimal`
inputs: no I/O, no state. Results are exact base-10 numbers — ``add(Decimal(
"0.1"), Decimal("0.2"))`` is exactly ``Decimal("0.3")``, never
``0.30000000000000004``.

Mathematically undefined inputs raise :class:`DomainError` (a ``ValueError``),
with the exact messages the API contract in ``docs/PLAN.md`` §7 promises.
The API layer maps it to HTTP 400.

Rules (from the plan's research notes, §4.1):

- ``Decimal`` values are constructed from strings, never from floats.
- The default context precision is 28 significant digits.
- ``power`` with a non-integer exponent is computed in that 28-digit
  context precision; it is not exact, but it is the defined Decimal
  behaviour. Only genuinely undefined cases raise.
"""

from __future__ import annotations

from decimal import Decimal, InvalidOperation

__all__ = [
    "DomainError",
    "add",
    "subtract",
    "multiply",
    "divide",
    "power",
    "sqrt",
    "percentage",
]


class DomainError(ValueError):
    """A mathematically undefined or out-of-domain operation."""


def add(a: Decimal, b: Decimal) -> Decimal:
    """a + b."""
    return a + b


def subtract(a: Decimal, b: Decimal) -> Decimal:
    """a - b."""
    return a - b


def multiply(a: Decimal, b: Decimal) -> Decimal:
    """a * b."""
    return a * b


def divide(a: Decimal, b: Decimal) -> Decimal:
    """a / b.

    Raises:
        DomainError: if ``b`` is zero.
    """
    if b == 0:
        raise DomainError("Division by zero is not allowed")
    return a / b


def power(a: Decimal, b: Decimal) -> Decimal:
    """a ** b.

    Non-integer exponents are computed in the default 28-digit Decimal
    context precision (``2 ** 0.5`` ≈ ``1.414213562373095048801688724``).

    Raises:
        DomainError: for undefined cases — ``0 ** 0``, ``0`` raised to a
            negative power (division by zero), or a negative base raised
            to a fractional power.
    """
    if a == 0 and b < 0:
        raise DomainError("Division by zero is not allowed")
    try:
        return a ** b
    except InvalidOperation:
        raise DomainError("Invalid operation for the given operands") from None


def sqrt(a: Decimal) -> Decimal:
    """The square root of ``a``.

    Raises:
        DomainError: if ``a`` is negative.
    """
    if a < 0:
        raise DomainError("Cannot calculate the square root of a negative number")
    return a.sqrt()


def percentage(a: Decimal, b: Decimal) -> Decimal:
    """``a`` percent of ``b``: ``(a / 100) * b``."""
    return (a / Decimal(100)) * b
