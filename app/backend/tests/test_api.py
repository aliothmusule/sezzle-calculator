"""API tests for every endpoint, happy path and error cases.

All errors share the one shape ``{"error": "..."}`` with status 400
(plan §7) — FastAPI's default 422 is deliberately not used.
"""

from decimal import Decimal

import pytest
from fastapi.testclient import TestClient

from app.calculator.service import CalculatorService


def test_health(client: TestClient):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_add_exact_decimal(client: TestClient):
    response = client.post("/api/add", json={"a": "0.1", "b": "0.2"})
    assert response.status_code == 200
    body = response.json()
    assert body["result"] == "0.3"
    assert body["expression"] == "0.1 + 0.2"
    assert body["id"]


def test_subtract(client: TestClient):
    response = client.post("/api/subtract", json={"a": "5", "b": "3"})
    assert response.status_code == 200
    assert response.json()["result"] == "2"
    assert response.json()["expression"] == "5 − 3"


def test_multiply(client: TestClient):
    response = client.post("/api/multiply", json={"a": "0.1", "b": "0.2"})
    assert response.status_code == 200
    assert response.json()["result"] == "0.02"
    assert response.json()["expression"] == "0.1 × 0.2"


def test_divide(client: TestClient):
    response = client.post("/api/divide", json={"a": "10", "b": "4"})
    assert response.status_code == 200
    assert response.json()["result"] == "2.5"
    assert response.json()["expression"] == "10 ÷ 4"


def test_power(client: TestClient):
    response = client.post("/api/power", json={"a": "2", "b": "10"})
    assert response.status_code == 200
    assert response.json()["result"] == "1024"
    assert response.json()["expression"] == "2 ^ 10"


def test_sqrt(client: TestClient):
    response = client.post("/api/sqrt", json={"a": "9"})
    assert response.status_code == 200
    assert response.json()["result"] == "3"
    assert response.json()["expression"] == "√9"


def test_percentage(client: TestClient):
    response = client.post("/api/percentage", json={"a": "15", "b": "200"})
    assert response.status_code == 200
    assert response.json()["result"] == "30"
    assert response.json()["expression"] == "15% of 200"


def test_json_number_operands_are_accepted(client: TestClient):
    response = client.post("/api/add", json={"a": 0.1, "b": 0.2})
    assert response.status_code == 200
    assert response.json()["result"] == "0.3"


def test_divide_by_zero_is_400(client: TestClient):
    response = client.post("/api/divide", json={"a": "1", "b": "0"})
    assert response.status_code == 400
    assert response.json() == {"error": "Division by zero is not allowed"}


def test_sqrt_of_negative_is_400(client: TestClient):
    response = client.post("/api/sqrt", json={"a": "-9"})
    assert response.status_code == 400
    assert response.json() == {
        "error": "Cannot calculate the square root of a negative number"
    }


def test_non_numeric_operand_is_400(client: TestClient):
    response = client.post("/api/add", json={"a": "not a number", "b": 1})
    assert response.status_code == 400
    assert response.json() == {"error": "Invalid input: expected numeric values"}


def test_missing_field_is_400(client: TestClient):
    response = client.post("/api/add", json={"a": "1"})
    assert response.status_code == 400
    assert response.json() == {"error": "Invalid input: expected numeric values"}


def test_malformed_json_is_400(client: TestClient):
    response = client.post(
        "/api/add",
        content="{not json",
        headers={"Content-Type": "application/json"},
    )
    assert response.status_code == 400
    assert response.json() == {"error": "Invalid input: expected numeric values"}


def test_unknown_operation_path_is_404(client: TestClient):
    response = client.post("/api/modulo", json={"a": "5", "b": "2"})
    assert response.status_code == 404


def test_service_rejects_unknown_operation(service: CalculatorService):
    with pytest.raises(ValueError, match="Unknown operation"):
        service.calculate("modulo", Decimal("5"), Decimal("2"))


def test_service_rejects_binary_operation_without_second_operand(
    service: CalculatorService,
):
    with pytest.raises(ValueError, match="Invalid input"):
        service.calculate("add", Decimal("1"))


def test_result_has_no_trailing_zeros(client: TestClient):
    # (15 / 100) * 200 is Decimal("30.00") internally; the API shows "30".
    response = client.post("/api/percentage", json={"a": "15", "b": "200"})
    assert response.json()["result"] == "30"
    response = client.post("/api/add", json={"a": "0.10", "b": "0.20"})
    assert response.json()["result"] == "0.3"
    response = client.post("/api/multiply", json={"a": "2.500", "b": "2"})
    assert response.json()["result"] == "5"
    response = client.post("/api/add", json={"a": "0.00", "b": "0.00"})
    assert response.json()["result"] == "0"


def test_history_flow_through_api(client: TestClient):
    assert client.get("/api/history").json() == {"entries": [], "count": 0}

    client.post("/api/add", json={"a": "1", "b": "2"})
    client.post("/api/multiply", json={"a": "3", "b": "4"})

    history = client.get("/api/history").json()
    assert history["count"] == 2
    # Newest first.
    assert history["entries"][0]["operation"] == "multiply"
    assert history["entries"][0]["result"] == "12"
    assert history["entries"][0]["expression"] == "3 × 4"
    assert history["entries"][1]["operation"] == "add"
    assert history["entries"][1]["result"] == "3"

    cleared = client.delete("/api/history")
    assert cleared.status_code == 200
    assert cleared.json() == {"cleared": 2}
    assert client.get("/api/history").json() == {"entries": [], "count": 0}
