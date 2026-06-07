# services/backend/app/api/events.py
from fastapi import APIRouter, Query

from app.engine.event_detector import detect_station_events

router = APIRouter(prefix="/events", tags=["events"])


@router.get("/station/{station_id}")
def get_station_events(
    station_id: str,
    timestamp: str = Query(..., example="2026-02-16T08:00:00"),
):
    events = detect_station_events(station_id=station_id, timestamp=timestamp)
    return {"events": events}