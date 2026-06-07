# services/backend/app/api/health.py
from fastapi import APIRouter

router = APIRouter(tags=["health"])


@router.get("/health")
def healthcheck():
    return {"status": "ok"}