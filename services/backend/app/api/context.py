# api/context.py
# Returns active external factors: weather + events for a given timestamp

from fastapi import APIRouter, Query
from app.engine.external_factors import get_weather_description, get_active_events

router = APIRouter(prefix="/context", tags=["context"])


@router.get("/factors")
def get_context_factors(timestamp: str = Query(..., example="2026-02-16T17:30:00")):
    """Returns weather and active events affecting demand at the given timestamp."""
    return {
        "timestamp": timestamp,
        "weather": get_weather_description(),
        "events": get_active_events(timestamp),
    }
