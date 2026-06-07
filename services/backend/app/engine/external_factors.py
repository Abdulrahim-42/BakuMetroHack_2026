# engine/external_factors.py
# Computes weather and event multipliers for demand prediction

import urllib.request
import json
import logging
from datetime import datetime, timedelta
from functools import lru_cache

from app.core.config_loader import load_yaml
from app.core.settings import settings

logger = logging.getLogger(__name__)

BAKU_LAT = 40.4093
BAKU_LON = 49.8671

# ── Weather ───────────────────────────────────────────────────────────────────

@lru_cache(maxsize=4)  # cache by hour bucket to avoid hammering API
def _fetch_weather_cached(hour_bucket: str) -> dict:
    """Fetch current Baku weather from Open-Meteo (free, no key required)."""
    url = (
        f"https://api.open-meteo.com/v1/forecast"
        f"?latitude={BAKU_LAT}&longitude={BAKU_LON}"
        f"&current=precipitation,temperature_2m,weathercode"
        f"&forecast_days=1"
    )
    try:
        with urllib.request.urlopen(url, timeout=3) as r:
            return json.loads(r.read())
    except Exception as e:
        logger.warning(f"Weather API unavailable: {e}")
        return {}


def get_weather_factor(timestamp: str) -> float:
    """
    Returns a multiplier on baseline entries based on weather.
    Rain → people prefer metro → factor > 1.0
    """
    try:
        dt = datetime.fromisoformat(timestamp)
        hour_bucket = dt.strftime("%Y-%m-%dT%H")
        data = _fetch_weather_cached(hour_bucket)
        if not data:
            return 1.0

        current = data.get("current", {})
        precipitation = float(current.get("precipitation", 0))
        temp = float(current.get("temperature_2m", 20))

        factor = 1.0

        # Rain effect: each mm adds ~5%, capped at +25%
        if precipitation > 0:
            factor += min(precipitation * 0.05, 0.25)

        # Heat effect: above 35°C → +8%
        if temp > 35:
            factor += 0.08

        # Cold effect: below 0°C → +5%
        if temp < 0:
            factor += 0.05

        return round(factor, 3)

    except Exception as e:
        logger.warning(f"Weather factor error: {e}")
        return 1.0


def get_weather_description() -> dict:
    """Returns current weather info for UI display."""
    try:
        hour_bucket = datetime.now().strftime("%Y-%m-%dT%H")
        data = _fetch_weather_cached(hour_bucket)
        if not data:
            return {"available": False}
        current = data.get("current", {})
        return {
            "available": True,
            "precipitation_mm": current.get("precipitation", 0),
            "temperature_c": current.get("temperature_2m"),
            "factor": get_weather_factor(datetime.now().isoformat()),
        }
    except Exception:
        return {"available": False}


# ── Events ────────────────────────────────────────────────────────────────────

_events_cfg = None

def _get_events():
    global _events_cfg
    if _events_cfg is None:
        _events_cfg = load_yaml(settings.config_dir / "events_calendar.yaml")
    return _events_cfg.get("events", [])


def get_event_factor(station_id: str, timestamp: str) -> tuple[float, str | None]:
    """
    Returns (factor, event_name) if an event affects this station at this time.
    Returns (1.0, None) if no event.
    """
    try:
        dt = datetime.fromisoformat(timestamp)
        date_str = dt.strftime("%Y-%m-%d")
        hour = dt.hour + dt.minute / 60.0

        for event in _get_events():
            if station_id not in event.get("affected_stations", []):
                continue

            # Check date match
            event_dates = event.get("dates", [])
            if event_dates and date_str not in event_dates:
                continue
            # Recurring events (football etc.) — always active if time matches
            if not event_dates and not event.get("recurrence"):
                continue

            # Check time window
            event_hour_str = event.get("time", "19:00")
            eh, em = map(int, event_hour_str.split(":"))
            event_start = eh + em / 60.0 - event.get("window_hours_before", 1.0)
            event_end = eh + em / 60.0 + event.get("duration_hours", 2.0) + event.get("window_hours_after", 1.0)

            if event_start <= hour <= event_end:
                return float(event.get("factor", 1.0)), event.get("name")

        return 1.0, None

    except Exception as e:
        logger.warning(f"Event factor error: {e}")
        return 1.0, None


def get_active_events(timestamp: str) -> list[dict]:
    """Returns all active events at the given timestamp across all stations."""
    try:
        dt = datetime.fromisoformat(timestamp)
        date_str = dt.strftime("%Y-%m-%d")
        hour = dt.hour + dt.minute / 60.0
        active = []

        for event in _get_events():
            event_dates = event.get("dates") or []
            if event_dates and date_str not in event_dates:
                continue
            event_time_str = event.get("time", "19:00")
            eh, em = map(int, event_time_str.split(":"))
            event_start = eh + em / 60.0 - event.get("window_hours_before", 1.0)
            duration = event.get("duration_hours", 2.0)
            event_end = eh + em / 60.0 + duration + event.get("window_hours_after", 1.0)
            if event_start <= hour <= event_end:
                end_h = eh + em / 60.0 + duration
                active.append({
                    "name": event["name"],
                    "type": event.get("type"),
                    "factor": event.get("factor", 1.0),
                    "affected_stations": event.get("affected_stations", []),
                    "event_time": event_time_str,
                    "end_time": f"{int(end_h):02d}:{int((end_h % 1) * 60):02d}",
                    "duration_hours": duration,
                    "recurrence": event.get("recurrence"),
                })

        return active
    except Exception:
        return []
