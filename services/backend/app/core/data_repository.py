# services/backend/app/core/data_repository.py
from pathlib import Path

import pandas as pd

from app.core.settings import settings
from app.core.station_normalizer import canonical_station_id


class CompactDataRepository:
    def __init__(self, data_dir: Path):
        self.data_dir = data_dir
        self._station_flow_15min: pd.DataFrame | None = None
        self._station_daily_profile: pd.DataFrame | None = None
        self._realtime_entry_proxy: pd.DataFrame | None = None
        self._station_capacity_model: pd.DataFrame | None = None
        self._wagon_density_profile: pd.DataFrame | None = None
        self._timetable_structured: pd.DataFrame | None = None
        self._train_specs: pd.DataFrame | None = None

    def _read_parquet(self, filename: str) -> pd.DataFrame:
        path = self.data_dir / filename
        if not path.exists():
            raise FileNotFoundError(f"Compact dataset not found: {path}")
        return pd.read_parquet(path)

    def _canonicalize_station_ids(self, df: pd.DataFrame) -> pd.DataFrame:
        if "station_id" not in df.columns:
            return df

        aliases = {
            station_id: canonical_station_id(station_id)
            for station_id in df["station_id"].dropna().astype(str).unique()
        }
        df["station_id"] = df["station_id"].astype(str).map(aliases).fillna(df["station_id"])
        return df

    @property
    def station_flow_15min(self) -> pd.DataFrame:
        if self._station_flow_15min is None:
            self._station_flow_15min = self._read_parquet("station_flow_15min.parquet")
            self._station_flow_15min = self._canonicalize_station_ids(
                self._station_flow_15min,
            )
            self._station_flow_15min["timestamp"] = pd.to_datetime(
                self._station_flow_15min["timestamp"],
                errors="coerce",
            )
        return self._station_flow_15min

    @property
    def station_daily_profile(self) -> pd.DataFrame:
        if self._station_daily_profile is None:
            self._station_daily_profile = self._read_parquet("station_daily_profile.parquet")
            self._station_daily_profile = self._canonicalize_station_ids(
                self._station_daily_profile,
            )
        return self._station_daily_profile

    @property
    def realtime_entry_proxy(self) -> pd.DataFrame:
        if self._realtime_entry_proxy is None:
            self._realtime_entry_proxy = self._read_parquet("realtime_entry_proxy.parquet")
            self._realtime_entry_proxy = self._canonicalize_station_ids(
                self._realtime_entry_proxy,
            )
            self._realtime_entry_proxy["timestamp"] = pd.to_datetime(
                self._realtime_entry_proxy["timestamp"],
                errors="coerce",
            )
        return self._realtime_entry_proxy

    @property
    def station_capacity_model(self) -> pd.DataFrame:
        if self._station_capacity_model is None:
            self._station_capacity_model = self._read_parquet("station_capacity_model.parquet")
        return self._station_capacity_model

    @property
    def wagon_density_profile(self) -> pd.DataFrame:
        if self._wagon_density_profile is None:
            self._wagon_density_profile = self._read_parquet("wagon_density_profile.parquet")
            self._wagon_density_profile["timestamp"] = pd.to_datetime(
                self._wagon_density_profile["timestamp"],
                errors="coerce",
            )
        return self._wagon_density_profile

    @property
    def timetable_structured(self) -> pd.DataFrame:
        if self._timetable_structured is None:
            self._timetable_structured = self._read_parquet("timetable_structured.parquet")
        return self._timetable_structured

    @property
    def train_specs(self) -> pd.DataFrame:
        if self._train_specs is None:
            try:
                self._train_specs = self._read_parquet("train_specs.parquet")
            except FileNotFoundError:
                self._train_specs = pd.DataFrame()
        return self._train_specs

    def list_stations(self) -> list[str]:
        stations = self.station_capacity_model["station_id"].dropna().unique().tolist()
        return sorted(stations)


repository = CompactDataRepository(settings.compact_data_dir)
