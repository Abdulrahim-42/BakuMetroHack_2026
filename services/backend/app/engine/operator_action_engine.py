# services/backend/app/engine/operator_action_engine.py
from app.core.config_loader import load_yaml
from app.core.settings import settings
from app.engine.snapshot_engine import build_station_snapshot
from app.schemas.operator_action import ApplyOperatorActionRequest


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


def _cascade_to_neighbors(station_id: str, displaced: int, timestamp: str) -> list[dict]:
    if displaced <= 0:
        return []
    neighbor_map = _build_neighbor_map()
    neighbors = neighbor_map.get(station_id, [])
    if not neighbors:
        return []
    share = displaced / len(neighbors)
    result = []
    for n in neighbors:
        snap = build_station_snapshot(station_id=n, timestamp=timestamp).model_dump()
        orig_entries = snap["entries"]
        snap["entries"] = int(snap["entries"] + share)
        cap = snap["platform_capacity"]
        snap["platform_load"] = round(min(snap["entries"] / cap, 1.5), 4) if cap > 0 else 0.0
        snap["queue_estimate"] = max(0, snap["entries"] - snap["transfer_capacity"])
        snap["over_capacity"] = snap["platform_load"] >= 0.85 or snap["queue_estimate"] > 0
        snap["original_entries"] = orig_entries
        snap["cascade_from"] = station_id
        result.append(snap)
    return result


def apply_operator_action(payload: ApplyOperatorActionRequest) -> dict:
    if payload.action_id == "redirect_passengers":
        return _redirect_passengers(payload)

    if payload.action_id == "increase_train_frequency":
        return _increase_train_frequency(payload)

    if payload.action_id == "send_staff_to_platform":
        return _send_staff_to_platform(payload)

    if payload.action_id == "open_extra_passage":
        return _open_extra_passage(payload)

    if payload.action_id == "send_staff_to_transfer":
        return _send_staff_to_transfer(payload)

    return {
        "action_id": payload.action_id,
        "timestamp": payload.timestamp,
        "station_id": payload.station_id,
        "line_id": payload.line_id,
        "status": "unsupported_action",
        "result": {
            "message": f"Unsupported action_id: {payload.action_id}",
        },
    }


def _require_station_id(payload: ApplyOperatorActionRequest) -> str:
    if not payload.station_id:
        raise ValueError("station_id is required for this action")
    return payload.station_id


def _redirect_passengers(payload: ApplyOperatorActionRequest) -> dict:
    station_id = _require_station_id(payload)
    snapshot = build_station_snapshot(station_id=station_id, timestamp=payload.timestamp).model_dump()

    if payload.override_entries is not None:
        snapshot["entries"] = payload.override_entries

    reduction = payload.value if payload.value is not None else 0.15
    reduction = min(max(reduction, 0.0), 0.8)

    snapshot["entries"] = int(round(snapshot["entries"] * (1 - reduction)))
    snapshot["platform_load"] = (
        round(min(snapshot["entries"] / snapshot["platform_capacity"], 1.5), 4)
        if snapshot["platform_capacity"] > 0
        else 0.0
    )
    snapshot["queue_estimate"] = max(0, snapshot["entries"] - snapshot["transfer_capacity"])
    snapshot["over_capacity"] = snapshot["platform_load"] >= 0.85 or snapshot["queue_estimate"] > 0

    # 60% of displaced passengers spill to neighboring stations
    original_entries = payload.override_entries if payload.override_entries is not None else \
        build_station_snapshot(station_id=station_id, timestamp=payload.timestamp).entries
    displaced = int((original_entries - snapshot["entries"]) * 0.6)
    neighbor_snapshots = _cascade_to_neighbors(station_id, displaced, payload.timestamp)

    return {
        "action_id": payload.action_id,
        "timestamp": payload.timestamp,
        "station_id": station_id,
        "line_id": payload.line_id,
        "status": "simulated",
        "result": {
            "effect": "entries_reduced",
            "reduction_ratio": reduction,
            "snapshot": snapshot,
            "neighbor_snapshots": neighbor_snapshots,
        },
    }


def _increase_train_frequency(payload: ApplyOperatorActionRequest) -> dict:
    station_id = _require_station_id(payload)
    snapshot = build_station_snapshot(station_id=station_id, timestamp=payload.timestamp).model_dump()

    if payload.override_entries is not None:
        snapshot["entries"] = payload.override_entries

    # more trains per 15 min → more passengers cleared from platform
    # headway_ratio: how much more frequently trains run (0.15 = 15% more trains)
    headway_ratio = payload.value if payload.value is not None else 0.15
    headway_ratio = min(max(headway_ratio, 0.0), 0.5)

    # additional passengers absorbed = entries × headway_ratio
    cleared = int(snapshot["entries"] * headway_ratio)
    snapshot["entries"] = max(0, snapshot["entries"] - cleared)
    snapshot["platform_load"] = (
        round(min(snapshot["entries"] / snapshot["platform_capacity"], 1.5), 4)
        if snapshot["platform_capacity"] > 0 else 0.0
    )
    snapshot["queue_estimate"] = max(0, snapshot["entries"] - snapshot["transfer_capacity"])
    snapshot["over_capacity"] = snapshot["platform_load"] >= 0.85 or snapshot["queue_estimate"] > 0

    return {
        "action_id": payload.action_id,
        "timestamp": payload.timestamp,
        "station_id": station_id,
        "line_id": payload.line_id,
        "status": "simulated",
        "result": {
            "effect": "platform_load_reduced",
            "headway_reduction_ratio": headway_ratio,
            "passengers_cleared": cleared,
            "snapshot": snapshot,
        },
    }


def _send_staff_to_platform(payload: ApplyOperatorActionRequest) -> dict:
    station_id = _require_station_id(payload)
    snapshot = build_station_snapshot(station_id=station_id, timestamp=payload.timestamp).model_dump()

    if payload.override_entries is not None:
        snapshot["entries"] = payload.override_entries

    # each staff member improves flow efficiency by ~2%, capped at 20%
    staff_count = int(payload.value) if payload.value is not None else 5
    staff_count = min(max(staff_count, 1), 20)
    improvement = min(staff_count * 0.02, 0.20)

    snapshot["entries"] = int(snapshot["entries"] * (1 - improvement))
    snapshot["platform_load"] = (
        round(min(snapshot["entries"] / snapshot["platform_capacity"], 1.5), 4)
        if snapshot["platform_capacity"] > 0 else 0.0
    )
    snapshot["queue_estimate"] = max(0, snapshot["entries"] - snapshot["transfer_capacity"])
    snapshot["over_capacity"] = snapshot["platform_load"] >= 0.85 or snapshot["queue_estimate"] > 0

    return {
        "action_id": payload.action_id,
        "timestamp": payload.timestamp,
        "station_id": station_id,
        "line_id": payload.line_id,
        "status": "simulated",
        "result": {
            "effect": "platform_flow_improved",
            "staff_deployed": staff_count,
            "efficiency_gain": round(improvement, 2),
            "snapshot": snapshot,
        },
    }


def _open_extra_passage(payload: ApplyOperatorActionRequest) -> dict:
    station_id = _require_station_id(payload)
    snapshot = build_station_snapshot(station_id=station_id, timestamp=payload.timestamp).model_dump()

    if payload.override_entries is not None:
        snapshot["entries"] = payload.override_entries

    capacity_boost = payload.value if payload.value is not None else 0.2
    capacity_boost = min(max(capacity_boost, 0.0), 1.0)

    snapshot["transfer_capacity"] = int(round(snapshot["transfer_capacity"] * (1 + capacity_boost)))
    snapshot["queue_estimate"] = max(0, snapshot["entries"] - snapshot["transfer_capacity"])
    snapshot["over_capacity"] = snapshot["platform_load"] >= 0.85 or snapshot["queue_estimate"] > 0

    return {
        "action_id": payload.action_id,
        "timestamp": payload.timestamp,
        "station_id": station_id,
        "line_id": payload.line_id,
        "status": "simulated",
        "result": {
            "effect": "transfer_capacity_increased",
            "capacity_boost_ratio": capacity_boost,
            "snapshot": snapshot,
        },
    }


def _send_staff_to_transfer(payload: ApplyOperatorActionRequest) -> dict:
    station_id = _require_station_id(payload)
    snapshot = build_station_snapshot(station_id=station_id, timestamp=payload.timestamp).model_dump()

    if payload.override_entries is not None:
        snapshot["entries"] = payload.override_entries

    # each staff member increases transfer throughput by ~3%, capped at 30%
    staff_count = int(payload.value) if payload.value is not None else 5
    staff_count = min(max(staff_count, 1), 20)
    throughput_boost = min(staff_count * 0.03, 0.30)

    snapshot["transfer_capacity"] = int(snapshot["transfer_capacity"] * (1 + throughput_boost))
    snapshot["queue_estimate"] = max(0, snapshot["entries"] - snapshot["transfer_capacity"])
    snapshot["over_capacity"] = snapshot["platform_load"] >= 0.85 or snapshot["queue_estimate"] > 0

    return {
        "action_id": payload.action_id,
        "timestamp": payload.timestamp,
        "station_id": station_id,
        "line_id": payload.line_id,
        "status": "simulated",
        "result": {
            "effect": "transfer_throughput_increased",
            "staff_deployed": staff_count,
            "throughput_boost": round(throughput_boost, 2),
            "snapshot": snapshot,
        },
    }
