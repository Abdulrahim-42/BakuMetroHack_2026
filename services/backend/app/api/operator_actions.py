# services/backend/app/api/operator_actions.py
from fastapi import APIRouter, HTTPException

from app.engine.operator_action_engine import apply_operator_action
from app.schemas.operator_action import ApplyOperatorActionRequest

router = APIRouter(prefix="/actions", tags=["operator-actions"])


@router.post("/apply")
def apply_action(payload: ApplyOperatorActionRequest):
    try:
        return apply_operator_action(payload)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
