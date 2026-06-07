# services/backend/app/schemas/operator_action.py
from pydantic import BaseModel, Field


class ApplyOperatorActionRequest(BaseModel):
    action_id: str
    timestamp: str
    station_id: str | None = None
    line_id: str | None = None
    value: float | None = Field(default=None)
    override_entries: int | None = Field(default=None)  # compound actions: use projected entries


class ApplyOperatorActionResponse(BaseModel):
    action_id: str
    timestamp: str
    station_id: str | None
    line_id: str | None
    status: str
    result: dict
