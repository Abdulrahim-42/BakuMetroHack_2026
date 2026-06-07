# services/backend/app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.health import router as health_router
from app.api.metadata import router as metadata_router
from app.api.snapshots import router as snapshots_router
from app.api.events import router as events_router
from app.api.events_network import router as events_network_router
from app.api.recommendations import router as recommendations_router
from app.api.scenarios import router as scenarios_router
from app.api.lines import router as lines_router
from app.api.trains import router as trains_router
from app.api.timetable import router as timetable_router
from app.api.operator_actions import router as operator_actions_router
from app.api.context import router as context_router


app = FastAPI(
    title="MetroBAKU Digital Twin API",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(metadata_router)
app.include_router(snapshots_router)
app.include_router(events_router)
app.include_router(events_network_router)
app.include_router(recommendations_router)
app.include_router(scenarios_router)
app.include_router(lines_router)
app.include_router(trains_router)
app.include_router(timetable_router)
app.include_router(operator_actions_router)
app.include_router(context_router)
