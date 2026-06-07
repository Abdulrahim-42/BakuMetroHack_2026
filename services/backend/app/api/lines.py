# services/backend/app/api/lines.py
from fastapi import APIRouter, HTTPException, Query

from app.core.config_loader import load_yaml
from app.core.settings import settings
from app.engine.snapshot_engine import build_station_snapshot

router = APIRouter(prefix="/lines", tags=["lines"])


@router.get("")
def list_lines():
    return load_yaml(settings.config_dir / "metro_lines.yaml")


@router.get("/{line_id}/snapshot")
def get_line_snapshot(
    line_id: str,
    timestamp: str = Query(..., example="2026-02-16T08:00:00"),
):
    config = load_yaml(settings.config_dir / "metro_lines.yaml")
    lines = config.get("lines", {})

    if line_id not in lines:
        raise HTTPException(status_code=404, detail=f"Unknown line_id: {line_id}")

    line = lines[line_id]
    stations = []

    for station_id in line["stations"]:
        stations.append(
            build_station_snapshot(
                station_id=station_id,
                timestamp=timestamp,
            )
        )

    return {
        "line_id": line_id,
        "title": line["title"],
        "timestamp": timestamp,
        "stations": stations,
    }
