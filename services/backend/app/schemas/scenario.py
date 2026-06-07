# services/backend/app/schemas/scenario.py

from pydantic import BaseModel
from typing import Dict, List


class ScenarioModifiers(BaseModel):
    station_entries: Dict[str, float] = {}
    capacity_multiplier: Dict[str, float] = {}
    station_closed: List[str] = []


class ScenarioSimRequest(BaseModel):
    timestamp: str
    modifiers: ScenarioModifiers
