# services/backend/app/schemas/snapshot.py
from pydantic import BaseModel


class StationSnapshot(BaseModel):
    station_id: str
    timestamp: str
    entries: int
    data_source: str
    turnstiles: int
    escalators: int
    platform_capacity: int
    transfer_capacity: int
    platform_load: float
    queue_estimate: int
    over_capacity: bool
    train_capacity: int = 1625
