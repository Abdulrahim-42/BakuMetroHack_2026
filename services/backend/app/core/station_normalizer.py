# services/backend/app/core/station_normalizer.py
import re

from app.core.config_loader import load_yaml
from app.core.settings import settings


def normalize_station_name(value: object) -> str:
    normalized = (
        str(value)
        .strip()
        .lower()
        .replace("ə", "e")
        .replace("ı", "i")
        .replace("ö", "o")
        .replace("ü", "u")
        .replace("ç", "c")
        .replace("ş", "s")
        .replace("ğ", "g")
        .replace("İ", "i")
        .replace("I", "i")
    )

    normalized = re.sub(r"[^a-z0-9]+", "_", normalized)
    normalized = re.sub(r"_+", "_", normalized)
    normalized = normalized.strip("_")

    return normalized


def canonical_station_id(value: object) -> str:
    normalized = normalize_station_name(value)
    config = load_yaml(settings.config_dir / "station_aliases.yaml")
    aliases = config.get("aliases", {})

    return aliases.get(normalized, normalized)
