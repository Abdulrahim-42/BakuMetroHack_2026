# services/backend/app/engine/scenario_engine.py

from app.core.config_loader import load_yaml
from app.core.data_repository import repository
from app.core.settings import settings
from app.engine.event_detector import detect_events_from_snapshot
from app.engine.snapshot_engine import build_station_snapshot


def _build_neighbor_map() -> dict[str, list[str]]:
    lines_cfg = load_yaml(settings.config_dir / "metro_lines.yaml")
    neighbors: dict[str, set[str]] = {}
    for line_data in lines_cfg.get("lines", {}).values():
        stations = line_data.get("stations", [])
        for i, sid in enumerate(stations):
            if sid not in neighbors:
                neighbors[sid] = set()
            if i > 0:
                neighbors[sid].add(stations[i - 1])
            if i < len(stations) - 1:
                neighbors[sid].add(stations[i + 1])
    return {k: list(v) for k, v in neighbors.items()}


def _recompute_load(data: dict) -> None:
    cap = data["platform_capacity"]
    data["platform_load"] = (
        round(min(data["entries"] / cap, 1.5), 4) if cap > 0 else 0.0
    )
    data["queue_estimate"] = max(0, data["entries"] - data["transfer_capacity"])
    data["over_capacity"] = data["platform_load"] >= 0.85 or data["queue_estimate"] > 0


def simulate_network(timestamp: str, modifiers: dict) -> dict:
    station_entries_mod = modifiers.get("station_entries", {})
    capacity_mod = modifiers.get("capacity_multiplier", {})
    closed_stations = set(modifiers.get("station_closed", []))

    all_station_ids = list(repository.list_stations())
    snapshots: dict[str, dict] = {
        sid: build_station_snapshot(station_id=sid, timestamp=timestamp).model_dump()
        for sid in all_station_ids
    }

    # cascade: redistribute displaced entries from closed stations to open neighbors
    if closed_stations:
        neighbor_map = _build_neighbor_map()
        for closed_id in closed_stations:
            if closed_id not in snapshots:
                continue
            displaced = snapshots[closed_id]["entries"]
            if displaced <= 0:
                continue
            open_neighbors = [
                n for n in neighbor_map.get(closed_id, [])
                if n not in closed_stations and n in snapshots
            ]
            if not open_neighbors:
                continue
            share = displaced / len(open_neighbors)
            for n in open_neighbors:
                snapshots[n]["entries"] = int(snapshots[n]["entries"] + share)
                if "cascade_overflow" not in snapshots[n].get("_cascade_flags", []):
                    snapshots[n].setdefault("_cascade_flags", []).append("cascade_overflow")

    results = []
    for station_id in all_station_ids:
        data = snapshots[station_id]
        flags = data.pop("_cascade_flags", [])

        if station_id in closed_stations:
            data["entries"] = 0
            data["platform_load"] = 0.0
            data["queue_estimate"] = 0
            data["over_capacity"] = False
            data["station_closed"] = True
            flags.append("station_closed")
        else:
            data["station_closed"] = False

            if station_id in capacity_mod:
                factor = capacity_mod[station_id]
                data["platform_capacity"] = max(1, int(data["platform_capacity"] * factor))
                data["transfer_capacity"] = max(1, int(data["transfer_capacity"] * factor))
                flags.append("capacity_multiplier")

            if station_id in station_entries_mod:
                data["entries"] = int(data["entries"] * station_entries_mod[station_id])
                flags.append("station_entries")

            if flags:
                _recompute_load(data)

        data["scenario_flags"] = flags
        results.append(data)

    scenario_events = [
        e.model_dump()
        for station_data in results
        for e in detect_events_from_snapshot(station_data)
    ]

    return {
        "timestamp": timestamp,
        "stations": results,
        "scenario_events": scenario_events,
    }
