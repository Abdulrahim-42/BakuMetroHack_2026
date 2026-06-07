# services/backend/app/engine/severity_engine.py

from typing import Literal
from app.core.config_loader import load_yaml
from app.core.settings import settings


Severity = Literal["info", "warning", "critical"]


_config = load_yaml(settings.config_dir / "severity.yaml")


def _classify(value: float, thresholds: dict) -> tuple[Severity, float, float]:
    critical = thresholds["critical"]
    warning = thresholds["warning"]
    info = thresholds["info"]

    if value >= critical:
        return "critical", 0.9, min(value / critical, 1.5)

    if value >= warning:
        return "warning", 0.75, value / critical

    if value >= info:
        return "info", 0.5, value / critical

    return "info", 0.25, value / critical


def calculate_platform_severity(platform_load: float):
    thresholds = _config["platform_load"]
    return _classify(platform_load, thresholds)


def calculate_queue_severity(queue_estimate: int):
    thresholds = _config["queue_estimate"]
    return _classify(queue_estimate, thresholds)
