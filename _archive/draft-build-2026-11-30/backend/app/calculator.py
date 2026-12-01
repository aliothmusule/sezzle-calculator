"""Pure arithmetic operations for the calculator API.

Each function raises ``ValueError`` with a human-readable message for invalid
input; the API layer (``app.main``) maps those to HTTP 400 responses with
``{"error": ...}``. Keeping the math free of HTTP concerns makes it trivially
unit-testable.
"""

import math


def add(a: float, b: float) -> float:
    """Return a + b."""
    return a + b


def subtract(a: float, b: float) -> float:
    """Return a - b."""
    return a - b


def multiply(a: float, b: float) -> float:
    """Return a * b."""
    return a * b


def divide(a: float, b: float) -> float:
    """Return a / b. Raises ValueError on division by zero."""
    if b == 0:
        raise ValueError("Division by zero is not allowed")
    return a / b


def power(a: float, b: float) -> float:
    """Return a raised to the power of b."""
    return a**b


def sqrt(a: float) -> float:
    """Return the square root of a. Raises ValueError for negative input."""
    if a < 0:
        raise ValueError("Cannot calculate the square root of a negative number")
    return math.sqrt(a)


def percentage(a: float, b: float) -> float:
    """Return b percent of a.

    Example: percentage(200, 15) == 30, i.e. 15% of 200.
    """
    return a * b / 100
