import pandas as pd

TRAIN_CAPACITY = 1650  # official: 5 wagons × 330 pax/wagon


def trains_in_service(hour: int) -> int:
    """Estimate active train sets by hour of day (Baku Metro operating schedule)."""
    if hour < 6:
        return 0       # metro closed
    if hour < 7:
        return 12      # early service (reduced)
    if 7 <= hour < 9:
        return 33      # morning peak
    if 17 <= hour < 20:
        return 33      # evening peak
    if hour < 22:
        return 23      # regular daytime / evening
    return 15          # winding down (22:00–midnight)


def _get_total_entries(ts: pd.Timestamp) -> tuple[int, str]:
    """
    Get total network entries at timestamp. Queries raw tables to avoid
    the station-ID mismatch between realtime_entry_proxy and capacity_model.
    Falls back: realtime → historical_flow → snapshot_sum (caller-supplied).
    """
    from app.core.data_repository import repository

    rt = repository.realtime_entry_proxy
    rt_ts = rt[rt["timestamp"] == ts]
    if not rt_ts.empty:
        total = int((rt_ts["entries_qr"] + rt_ts["entries_nfc"] + rt_ts["entries_sc"]).sum())
        return total, "realtime"

    flow = repository.station_flow_15min
    flow_ts = flow[flow["timestamp"] == ts]
    if not flow_ts.empty:
        return int(flow_ts["entries"].sum()), "historical"

    return 0, "baseline"


def compute_tpb(timestamp: str, snapshot_entries_fallback: int = 0) -> dict | None:
    """
    Compute Train-Passenger Balance for the network.

    passengers_in_system ≈ total_entries_15min × 2  (30-min window, avg trip ~20-30 min)

    TPB norms:
      < 0.5   → excess trains (underutilized)
      0.5–0.8 → balanced
      > 0.8   → insufficient trains (passengers waiting)
    """
    ts = pd.to_datetime(timestamp).floor("15min")
    hour = ts.hour

    trains = trains_in_service(hour)
    if trains == 0:
        return None

    total_entries, source = _get_total_entries(ts)
    if total_entries == 0:
        total_entries = snapshot_entries_fallback

    passengers_in_system = total_entries * 2
    tpb = round(passengers_in_system / (trains * TRAIN_CAPACITY), 3)

    if tpb < 0.5:
        status = "excess_trains"
    elif tpb <= 0.8:
        status = "balanced"
    else:
        status = "insufficient_trains"

    return {
        "tpb": tpb,
        "status": status,
        "trains_in_service": trains,
        "passengers_in_system": passengers_in_system,
        "data_source": source,
        "train_capacity": TRAIN_CAPACITY,
    }
