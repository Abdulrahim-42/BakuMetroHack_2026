# services/backend/app/api/metadata.py
from fastapi import APIRouter

from app.core.config_loader import load_yaml
from app.core.data_repository import repository
from app.core.settings import settings

router = APIRouter(tags=["metadata"])


@router.get("/stations")
def list_stations():
    return {"stations": repository.list_stations()}


@router.get("/operator-actions")
def list_operator_actions():
    return load_yaml(settings.config_dir / "operator_actions.yaml")


@router.get("/event-types")
def list_event_types():
    return load_yaml(settings.config_dir / "event_types.yaml")