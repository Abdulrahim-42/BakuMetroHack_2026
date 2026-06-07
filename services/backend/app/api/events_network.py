# services/backend/app/api/events_network.py
from fastapi import APIRouter, Query

from app.core.data_repository import repository
from app.engine.event_detector import detect_station_events

router = APIRouter(prefix="/events", tags=["events"])


@router.get("/network")
def get_network_events(
    timestamp: str = Query(..., example="2026-02-16T08:00:00"),
):
    results = []

    for station_id in repository.list_stations():
        events = detect_station_events(
            station_id=station_id,
            timestamp=timestamp,
        )

        if events:
            results.append(
                {
                    "station_id": station_id,
                    "events": events,
                }
            )

    return {
        "timestamp": timestamp,
        "stations": results,
    }
