# services/backend/app/schemas/event.py
from pydantic import BaseModel


class DetectedEvent(BaseModel):
    event_id: str
    event_type: str
    severity: str
    confidence: float
    impact_score: float
    station_id: str
    timestamp: str
    title: str
    description: str
    recommended_action_ids: list[str]
