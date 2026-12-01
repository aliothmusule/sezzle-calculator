"""API tests for app.main — every endpoint, plus the error cases.

Uses FastAPI's TestClient, so no server needs to be running.
"""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_add():
    response = client.post("/api/add", json={"a": 2, "b": 3})
    assert response.status_code == 200
    assert response.json() == {"result": 5}


def test_subtract():
    response = client.post("/api/subtract", json={"a": 5, "b": 3})
    assert response.status_code == 200
    assert response.json() == {"result": 2}


def test_multiply():
    response = client.post("/api/multiply", json={"a": 2, "b": 3})
    assert response.status_code == 200
    assert response.json() == {"result": 6}


def test_divide():
    response = client.post("/api/divide", json={"a": 6, "b": 3})
    assert response.status_code == 200
    assert response.json() == {"result": 2}


def test_power():
    response = client.post("/api/power", json={"a": 2, "b": 10})
    assert response.status_code == 200
    assert response.json() == {"result": 1024}


def test_sqrt():
    response = client.post("/api/sqrt", json={"a": 16})
    assert response.status_code == 200
    assert response.json() == {"result": 4}


def test_percentage():
    response = client.post("/api/percentage", json={"a": 200, "b": 15})
    assert response.status_code == 200
    assert response.json() == {"result": 30}


def test_divide_by_zero_returns_400():
    response = client.post("/api/divide", json={"a": 1, "b": 0})
    assert response.status_code == 400
    assert response.json() == {"error": "Division by zero is not allowed"}


def test_sqrt_of_negative_returns_400():
    response = client.post("/api/sqrt", json={"a": -9})
    assert response.status_code == 400
    assert response.json() == {
        "error": "Cannot calculate the square root of a negative number"
    }


def test_non_numeric_input_returns_400():
    response = client.post("/api/add", json={"a": "not a number", "b": 1})
    assert response.status_code == 400
    assert "error" in response.json()


def test_missing_field_returns_400():
    response = client.post("/api/add", json={"a": 1})
    assert response.status_code == 400
    assert "error" in response.json()


def test_missing_body_returns_400():
    response = client.post("/api/add", json={})
    assert response.status_code == 400
    assert "error" in response.json()
