# services/backend/app/api/scenarios.py

from fastapi import APIRouter

from app.schemas.scenario import ScenarioSimRequest
from app.engine.scenario_engine import simulate_network

router = APIRouter(prefix="/scenarios", tags=["scenarios"])


@router.post("/sim")
def simulate(req: ScenarioSimRequest):
    return simulate_network(
        timestamp=req.timestamp,
        modifiers=req.modifiers.model_dump(),
    )
