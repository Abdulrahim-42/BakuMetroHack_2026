# services/backend/app/api/recommendations.py
from fastapi import APIRouter
from pydantic import BaseModel

from app.core.config_loader import load_yaml
from app.core.settings import settings

router = APIRouter(prefix="/recommendations", tags=["recommendations"])


class RecommendationRequest(BaseModel):
    event_type: str
    station_id: str
    severity: str
    description: str
    recommended_action_ids: list[str]


@router.post("/ai")
def get_ai_recommendation(payload: RecommendationRequest):
    actions_cfg = load_yaml(settings.config_dir / "operator_actions.yaml")
    actions = actions_cfg.get("operator_actions", {})

    suggested_actions = [
        {
            "action_id": action_id,
            **actions.get(action_id, {}),
        }
        for action_id in payload.recommended_action_ids
    ]

    return {
        "station_id": payload.station_id,
        "event_type": payload.event_type,
        "severity": payload.severity,
        "recommendation": (
            "AI placeholder: prioritize passenger redistribution, monitor platform load, "
            "and apply recommended operator actions according to severity."
        ),
        "suggested_actions": suggested_actions,
        "confidence": 0.72,
    }