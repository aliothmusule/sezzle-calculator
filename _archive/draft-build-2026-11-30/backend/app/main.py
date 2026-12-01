"""Sezzle take-home calculator API (FastAPI).

One endpoint per operation, as requested in the assessment:

    POST /api/add        {"a": 2, "b": 3}   -> {"result": 5}
    POST /api/subtract   {"a": 5, "b": 3}   -> {"result": 2}
    POST /api/multiply   {"a": 2, "b": 3}   -> {"result": 6}
    POST /api/divide     {"a": 6, "b": 3}   -> {"result": 2}
    POST /api/power      {"a": 2, "b": 10}  -> {"result": 1024}
    POST /api/sqrt       {"a": 16}          -> {"result": 4}
    POST /api/percentage {"a": 200, "b": 15} -> {"result": 30}   (15% of 200)
    GET  /api/health                        -> {"status": "ok"}

Errors are always JSON with an ``error`` key:

    POST /api/divide {"a": 1, "b": 0} -> 400 {"error": "Division by zero is not allowed"}
    POST /api/add    {"a": "x", "b": 1} -> 400 {"error": "Invalid input: expected numeric values"}
"""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from . import calculator

app = FastAPI(
    title="Sezzle Calculator API",
    description="REST calculator: one endpoint per operation, JSON in/out.",
    version="1.0.0",
)

# The React dev server runs on :5173 (Vite) and the Docker frontend on :3000.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class TwoOperands(BaseModel):
    """Request body for binary operations."""

    a: float
    b: float


class OneOperand(BaseModel):
    """Request body for unary operations (sqrt)."""

    a: float


@app.exception_handler(RequestValidationError)
async def validation_error_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    """Non-numeric or missing fields -> 400 with a plain error message."""
    return JSONResponse(
        status_code=400,
        content={"error": "Invalid input: expected numeric values"},
    )


@app.exception_handler(ValueError)
async def value_error_handler(request: Request, exc: ValueError) -> JSONResponse:
    """Domain errors (division by zero, sqrt of a negative) -> 400."""
    return JSONResponse(status_code=400, content={"error": str(exc)})


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/api/add")
def add(payload: TwoOperands) -> dict:
    return {"result": calculator.add(payload.a, payload.b)}


@app.post("/api/subtract")
def subtract(payload: TwoOperands) -> dict:
    return {"result": calculator.subtract(payload.a, payload.b)}


@app.post("/api/multiply")
def multiply(payload: TwoOperands) -> dict:
    return {"result": calculator.multiply(payload.a, payload.b)}


@app.post("/api/divide")
def divide(payload: TwoOperands) -> dict:
    return {"result": calculator.divide(payload.a, payload.b)}


@app.post("/api/power")
def power(payload: TwoOperands) -> dict:
    return {"result": calculator.power(payload.a, payload.b)}


@app.post("/api/sqrt")
def sqrt(payload: OneOperand) -> dict:
    return {"result": calculator.sqrt(payload.a)}


@app.post("/api/percentage")
def percentage(payload: TwoOperands) -> dict:
    return {"result": calculator.percentage(payload.a, payload.b)}
