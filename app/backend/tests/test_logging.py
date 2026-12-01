"""Tests for request-id logging (app/logging.py).

Covers the middleware (id propagation + response header), the
per-request log line, the per-calculation log line, the startup line
and the log-level setting. Log lines are asserted through ``caplog``;
the ``app`` logger carries a filter that stamps every record with the
current request id, so the captured records have ``request_id`` too.
"""

import logging
import re

from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app

HEX_32 = re.compile(r"^[0-9a-f]{32}$")


def test_request_id_propagated_from_header(client: TestClient):
    response = client.get("/api/health", headers={"X-Request-ID": "req-abc-123"})
    assert response.status_code == 200
    assert response.headers["x-request-id"] == "req-abc-123"


def test_request_id_generated_when_absent(client: TestClient):
    response = client.get("/api/health")
    assert response.status_code == 200
    generated = response.headers["x-request-id"]
    assert HEX_32.match(generated), generated


def test_request_log_line_emitted(client: TestClient, caplog):
    with caplog.at_level(logging.INFO, logger="app"):
        response = client.get(
            "/api/health", headers={"X-Request-ID": "req-log-1"}
        )
    assert response.status_code == 200
    request_logs = [
        record
        for record in caplog.records
        if record.name == "app.logging"
    ]
    assert len(request_logs) == 1
    record = request_logs[0]
    assert "GET /api/health 200" in record.message
    assert "ms" in record.message
    assert record.request_id == "req-log-1"


def test_calculation_log_line_emitted(client: TestClient, caplog):
    with caplog.at_level(logging.INFO, logger="app"):
        response = client.post(
            "/api/add",
            json={"a": "0.1", "b": "0.2"},
            headers={"X-Request-ID": "req-log-2"},
        )
    assert response.status_code == 200
    calc_logs = [
        record
        for record in caplog.records
        if record.name == "app.calculator.service"
    ]
    assert len(calc_logs) == 1
    assert (
        "calculate operation=add a=0.1 b=0.2 result=0.3"
        in calc_logs[0].message
    )
    assert calc_logs[0].request_id == "req-log-2"
    # The request line for the same request carries the same id.
    request_logs = [
        record
        for record in caplog.records
        if record.name == "app.logging"
    ]
    assert len(request_logs) == 1
    assert request_logs[0].request_id == "req-log-2"


def test_startup_log_line(tmp_path, caplog):
    with caplog.at_level(logging.INFO, logger="app"):
        create_app(Settings(data_dir=tmp_path))
    startup_logs = [
        record for record in caplog.records if record.name == "app.main"
    ]
    assert len(startup_logs) == 1
    message = startup_logs[0].message
    assert "Sezzle Calculator v0.1.0 started" in message
    assert "history_max_entries=100" in message
    assert "log_level=INFO" in message
    assert str(tmp_path) in message
    assert startup_logs[0].request_id == "-"


def test_log_level_from_settings(tmp_path):
    app_logger = logging.getLogger("app")
    try:
        create_app(Settings(data_dir=tmp_path, log_level="WARNING"))
        assert app_logger.level == logging.WARNING
    finally:
        app_logger.setLevel(logging.INFO)
