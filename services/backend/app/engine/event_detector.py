# services/backend/app/engine/event_detector.py

from uuid import uuid4

from app.core.config_loader import load_yaml
from app.core.settings import settings
from app.engine.severity_engine import (
    calculate_platform_severity,
    calculate_queue_severity,
)
from app.engine.snapshot_engine import build_station_snapshot
from app.schemas.event import DetectedEvent


event_types_cfg = load_yaml(settings.config_dir / "event_types.yaml")
thresholds_cfg = load_yaml(settings.config_dir / "event_thresholds.yaml")


def detect_events_from_snapshot(snapshot_data: dict) -> list[DetectedEvent]:
    """Detect events from a pre-computed snapshot dict (used by scenario engine)."""
    if snapshot_data.get("station_closed"):
        return []

    station_id = snapshot_data["station_id"]
    timestamp = snapshot_data["timestamp"]
    platform_load = snapshot_data["platform_load"]
    queue_estimate = snapshot_data["queue_estimate"]

    events: list[DetectedEvent] = []

    min_load = thresholds_cfg["platform_overload_risk"]["min_load"]
    if platform_load >= min_load:
        platform_cfg = event_types_cfg["event_types"]["platform_overload_risk"]
        severity, confidence, impact = calculate_platform_severity(platform_load)
        events.append(
            DetectedEvent(
                event_id=str(uuid4()),
                event_type="platform_overload_risk",
                severity=severity,
                confidence=confidence,
                impact_score=round(impact, 4),
                station_id=station_id,
                timestamp=timestamp,
                title=platform_cfg["title"],
                description=f"Platforma yükü {platform_load:.0%}.",
                recommended_action_ids=platform_cfg["recommended_action_ids"],
            )
        )

    min_queue = thresholds_cfg["transfer_congestion_risk"]["min_queue"]
    if queue_estimate >= min_queue:
        transfer_cfg = event_types_cfg["event_types"]["transfer_congestion_risk"]
        severity, confidence, impact = calculate_queue_severity(queue_estimate)
        events.append(
            DetectedEvent(
                event_id=str(uuid4()),
                event_type="transfer_congestion_risk",
                severity=severity,
                confidence=confidence,
                impact_score=round(impact, 4),
                station_id=station_id,
                timestamp=timestamp,
                title=transfer_cfg["title"],
                description=f"Təxmini növbə {queue_estimate} nəfərdir.",
                recommended_action_ids=transfer_cfg["recommended_action_ids"],
            )
        )

    return events


def detect_station_events(station_id: str, timestamp: str) -> list[DetectedEvent]:
    snapshot = build_station_snapshot(station_id=station_id, timestamp=timestamp)
    return detect_events_from_snapshot(snapshot.model_dump())
