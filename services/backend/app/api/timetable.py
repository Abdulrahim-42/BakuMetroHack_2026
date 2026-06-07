# services/backend/app/api/timetable.py
from fastapi import APIRouter, Query

from app.core.data_repository import repository
from app.core.station_normalizer import canonical_station_id

router = APIRouter(prefix="/timetable", tags=["timetable"])


@router.get("/directions")
def list_timetable_directions():
    df = repository.timetable_structured.copy()
    df["station_id"] = df["station"].apply(canonical_station_id)

    rows = (
        df[["line", "direction", "station", "station_id", "source_file"]]
        .drop_duplicates()
        .sort_values(["line", "direction", "station_id"])
        .to_dict(orient="records")
    )

    return {"directions": rows}


@router.get("/next")
def get_next_arrivals(
    station_id: str,
    time: str,
):
    df = repository.timetable_structured.copy()
    df["station_id"] = df["station"].apply(canonical_station_id)

    df = df[df["station_id"] == station_id]

    if df.empty:
        return {
            "station_id": station_id,
            "next_arrivals": [],
        }

    arrivals = df[df["arrival_time"] >= time]
    arrivals = arrivals.sort_values("arrival_time").head(5)

    return {
        "station_id": station_id,
        "time": time,
        "next_arrivals": arrivals[
            ["line", "direction", "station", "arrival_time"]
        ].to_dict(orient="records"),
    }


@router.get("")
def get_timetable(
    line: str | None = Query(default=None),
    direction: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=500),
):
    df = repository.timetable_structured.copy()
    df["station_id"] = df["station"].apply(canonical_station_id)

    if line is not None:
        df = df[df["line"] == line]

    if direction is not None:
        df = df[df["direction"] == direction]

    df = df.sort_values(["line", "direction", "arrival_time"]).head(limit)

    return {
        "count": len(df),
        "items": df.to_dict(orient="records"),
    }
