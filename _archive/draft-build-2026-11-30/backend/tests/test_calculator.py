"""Unit tests for the pure arithmetic functions in app.calculator."""

import math

import pytest

from app import calculator


def test_add():
    assert calculator.add(2, 3) == 5
    assert calculator.add(-1, 1) == 0
    assert calculator.add(0.1, 0.2) == pytest.approx(0.3)


def test_subtract():
    assert calculator.subtract(5, 3) == 2
    assert calculator.subtract(3, 5) == -2
    assert calculator.subtract(0, 0) == 0


def test_multiply():
    assert calculator.multiply(2, 3) == 6
    assert calculator.multiply(-2, 3) == -6
    assert calculator.multiply(0, 100) == 0


def test_divide():
    assert calculator.divide(6, 3) == 2
    assert calculator.divide(1, 4) == 0.25
    assert calculator.divide(-6, 2) == -3


def test_divide_by_zero_raises():
    with pytest.raises(ValueError, match="Division by zero"):
        calculator.divide(1, 0)
    with pytest.raises(ValueError, match="Division by zero"):
        calculator.divide(0, 0)


def test_power():
    assert calculator.power(2, 10) == 1024
    assert calculator.power(5, 0) == 1
    assert calculator.power(9, 0.5) == pytest.approx(3)


def test_sqrt():
    assert calculator.sqrt(16) == 4
    assert calculator.sqrt(0) == 0
    assert calculator.sqrt(2) == pytest.approx(math.sqrt(2))


def test_sqrt_of_negative_raises():
    with pytest.raises(ValueError, match="square root of a negative"):
        calculator.sqrt(-1)
    with pytest.raises(ValueError, match="square root of a negative"):
        calculator.sqrt(-100)


def test_percentage():
    assert calculator.percentage(200, 15) == 30
    assert calculator.percentage(50, 100) == 50
    assert calculator.percentage(80, 0) == 0
