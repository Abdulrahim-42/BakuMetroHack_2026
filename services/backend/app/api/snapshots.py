# services/backend/app/api/snapshots.py
from fastapi import APIRouter, HTTPException, Query

import pandas as pd

from app.core.data_repository import repository
from app.engine.snapshot_engine import build_station_snapshot, build_baseline_snapshot
from app.engine.tpb import compute_tpb
from app.engine.dui import compute_dui

router = APIRouter(prefix="/snapshots", tags=["snapshots"])


@router.get("/station/{station_id}")
def get_station_snapshot(
    station_id: str,
    timestamp: str = Query(..., example="2026-02-16T08:00:00"),
):
    try:
        return build_station_snapshot(station_id=station_id, timestamp=timestamp)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/network")
def get_network_snapshot(
    timestamp: str = Query(..., example="2026-02-16T08:00:00"),
    baseline: bool = Query(False, description="Return statistical baseline (daily profile) instead of actual data"),
    now_ts: str | None = Query(None, description="Current real timestamp for anomaly correction in future predictions"),
):
    snapshots = []

    for station_id in repository.list_stations():
        try:
            if baseline:
                snap = build_baseline_snapshot(station_id=station_id, timestamp=timestamp)
            else:
                snap = build_station_snapshot(station_id=station_id, timestamp=timestamp, now_ts=now_ts)
            snapshots.append(snap)
        except ValueError:
            continue

    snapshot_entries = sum(s.entries for s in snapshots)
    network_tpb = compute_tpb(timestamp, snapshot_entries_fallback=snapshot_entries)
    network_dui = compute_dui(timestamp)

    return {
        "timestamp": timestamp,
        "stations": snapshots,
        "network_tpb": network_tpb,
        "network_dui": network_dui,
    }
