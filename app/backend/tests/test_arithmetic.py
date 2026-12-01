"""Unit tests for the pure Decimal arithmetic module.

Covers every operation (including negatives, zero and decimals), the
exactness guarantee (``0.1 + 0.2 == 0.3``), 28-digit precision, and the
domain errors for division by zero, square roots of negatives and
undefined powers.
"""

from decimal import Decimal

import pytest

from app.calculator.arithmetic import (
    DomainError,
    add,
    divide,
    multiply,
    percentage,
    power,
    sqrt,
    subtract,
)

D = Decimal


def test_add_decimals_is_exact():
    # The whole point of Decimal: no binary float error.
    assert add(D("0.1"), D("0.2")) == D("0.3")
    assert str(add(D("0.1"), D("0.2"))) == "0.3"


def test_add_negatives_and_zero():
    assert add(D("-5"), D("3")) == D("-2")
    assert add(D("0"), D("0")) == D("0")
    assert add(D("1.5"), D("-1.5")) == D("0")


def test_subtract():
    assert subtract(D("5"), D("3")) == D("2")
    assert subtract(D("0.3"), D("0.1")) == D("0.2")
    assert subtract(D("-1"), D("1")) == D("-2")
    assert subtract(D("7"), D("7")) == D("0")


def test_multiply():
    assert multiply(D("3"), D("4")) == D("12")
    assert multiply(D("0.1"), D("0.2")) == D("0.02")
    assert multiply(D("-2"), D("3")) == D("-6")
    assert multiply(D("123"), D("0")) == D("0")


def test_divide():
    assert divide(D("10"), D("4")) == D("2.5")
    assert divide(D("-9"), D("3")) == D("-3")
    assert divide(D("0"), D("5")) == D("0")


def test_divide_one_third_has_28_digit_precision():
    result = divide(D("1"), D("3"))
    assert str(result) == "0.3333333333333333333333333333"
    assert len(str(result).split(".")[1]) == 28


def test_divide_by_zero_raises_value_error():
    with pytest.raises(ValueError, match="Division by zero is not allowed"):
        divide(D("1"), D("0"))
    with pytest.raises(ValueError, match="Division by zero is not allowed"):
        divide(D("0"), D("0"))


def test_power_integer_exponent():
    assert power(D("2"), D("10")) == D("1024")
    assert power(D("5"), D("0")) == D("1")
    assert power(D("2"), D("-2")) == D("0.25")
    assert power(D("-2"), D("3")) == D("-8")


def test_power_fractional_exponent_uses_context_precision():
    result = power(D("2"), D("0.5"))
    assert str(result) == "1.414213562373095048801688724"


def test_power_undefined_cases_raise_value_error():
    with pytest.raises(ValueError):
        power(D("0"), D("0"))
    with pytest.raises(ValueError, match="Division by zero"):
        power(D("0"), D("-1"))
    with pytest.raises(ValueError):
        power(D("-2"), D("0.5"))


def test_sqrt():
    assert sqrt(D("9")) == D("3")
    assert sqrt(D("0")) == D("0")
    assert str(sqrt(D("2"))) == "1.414213562373095048801688724"


def test_sqrt_of_negative_raises_value_error():
    with pytest.raises(
        ValueError, match="Cannot calculate the square root of a negative number"
    ):
        sqrt(D("-9"))


def test_percentage():
    # 15% of 200 is 30 — and (a/100)*b == (b/100)*a.
    assert percentage(D("15"), D("200")) == D("30")
    assert percentage(D("200"), D("15")) == D("30")
    assert percentage(D("50"), D("80")) == D("40")
    assert percentage(D("0"), D("100")) == D("0")


def test_domain_errors_are_value_errors():
    # The API layer maps ValueError to HTTP 400; DomainError must stay a
    # ValueError subclass so that mapping keeps working.
    assert issubclass(DomainError, ValueError)
