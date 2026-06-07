# services/backend/app/core/stations_registry.py

from app.core.config_loader import load_yaml
from app.core.settings import settings


def get_all_station_ids() -> list[str]:
    data = load_yaml(settings.config_dir / "stations.yaml")
    return data["stations"]