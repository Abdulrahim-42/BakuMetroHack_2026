# /Users/bh/edu/MetroBAKU/services/preprocessing/scripts/build_compact_layer.py

from pathlib import Path

import pandas as pd

import re
import pdfplumber

RAW = Path("data/raw")
OUT = Path("data/compact")

OUT.mkdir(exist_ok=True, parents=True)


def normalize_station_name(x):
    value = (
        str(x)
        .strip()
        .lower()
        .replace("ə", "e")
        .replace("ı", "i")
        .replace("ö", "o")
        .replace("ü", "u")
        .replace("ç", "c")
        .replace("ş", "s")
        .replace("ğ", "g")
        .replace("İ", "i")
        .replace("I", "i")
    )

    value = re.sub(r"[^a-z0-9]+", "_", value)
    value = re.sub(r"_+", "_", value)
    value = value.strip("_")

    return value


def build_station_flow_15min():
    df = pd.read_csv(RAW / "total_data_15min.csv", low_memory=False)

    df["timestamp"] = pd.to_datetime(df["time_bin"], errors="coerce")
    df["station_id"] = df["station"].apply(normalize_station_name)

    df = df.rename(columns={"passenger_count": "entries"})

    df["entries"] = pd.to_numeric(df["entries"], errors="coerce").fillna(0).astype("int32")
    df["exits"] = None

    df = df.dropna(subset=["timestamp", "station_id"])
    df = df[["timestamp", "station_id", "entries", "exits"]]
    df = df.sort_values(["timestamp", "station_id"])

    df.to_parquet(OUT / "station_flow_15min.parquet", index=False)
    print("station_flow_15min built")


def build_realtime_entry_proxy():
    qr = pd.read_csv(RAW / "QR 16.02.2026.csv", low_memory=False)
    nfc = pd.read_csv(RAW / "NFC 16.02.2026.csv", low_memory=False)
    sc = pd.read_csv(RAW / "SC 16.02.2026.csv", low_memory=False)

    qr["timestamp"] = pd.to_datetime(qr["Used Time"], errors="coerce").dt.floor("15min")
    nfc["timestamp"] = pd.to_datetime(nfc["Used Time"], errors="coerce").dt.floor("15min")
    sc["timestamp"] = pd.to_datetime(sc["Operation Timestamp"], errors="coerce").dt.floor("15min")

    qr["station_id"] = qr["Station"].apply(normalize_station_name)
    nfc["station_id"] = nfc["Station Name"].apply(normalize_station_name)
    sc["station_id"] = sc["Station"].apply(normalize_station_name)

    qr = qr.dropna(subset=["timestamp", "station_id"])
    nfc = nfc.dropna(subset=["timestamp", "station_id"])
    sc = sc.dropna(subset=["timestamp", "station_id"])

    qr = qr.groupby(["timestamp", "station_id"]).size().rename("entries_qr")
    nfc = nfc.groupby(["timestamp", "station_id"]).size().rename("entries_nfc")
    sc = sc.groupby(["timestamp", "station_id"]).size().rename("entries_sc")

    df = pd.concat([qr, nfc, sc], axis=1).fillna(0).reset_index()

    df["entries_qr"] = df["entries_qr"].astype("int32")
    df["entries_nfc"] = df["entries_nfc"].astype("int32")
    df["entries_sc"] = df["entries_sc"].astype("int32")

    df = df.sort_values(["timestamp", "station_id"])

    df.to_parquet(OUT / "realtime_entry_proxy.parquet", index=False)
    print("realtime_entry_proxy built")


AZERBAIJAN_HOLIDAYS = {
    (1, 1), (1, 2),   # New Year
    (3, 8),           # Women's Day
    (3, 20), (3, 21), (3, 22), (3, 23), (3, 24),  # Novruz
    (5, 9),           # Victory Day
    (5, 28),          # Republic Day
    (6, 15),          # National Salvation Day
    (10, 18),         # Independence Day
    (11, 8),          # Victory Day (Karabakh)
    (11, 12),         # Constitution Day
    (12, 31),         # World Azerbaijanis Solidarity Day
}

def build_station_daily_profile():
    flow = pd.read_parquet(OUT / "station_flow_15min.parquet")
    flow["timestamp"] = pd.to_datetime(flow["timestamp"], errors="coerce")
    flow["minute_of_day"] = flow["timestamp"].dt.hour * 60 + flow["timestamp"].dt.minute
    dow = flow["timestamp"].dt.dayofweek  # 0=Mon … 6=Sun
    flow["day_type"] = dow.map(lambda d: "saturday" if d == 5 else ("sunday" if d == 6 else "weekday"))

    # exclude public holidays from weekday profile — they have anomalous traffic patterns
    is_holiday = flow["timestamp"].apply(
        lambda t: (t.month, t.day) in AZERBAIJAN_HOLIDAYS
    )
    flow = flow[~is_holiday]

    profiles = []
    for day_type in ("weekday", "saturday", "sunday"):
        subset = flow[flow["day_type"] == day_type]
        shape = (
            subset.groupby(["station_id", "minute_of_day"], as_index=False)["entries"]
            .mean()
            .rename(columns={"entries": "avg_entries"})
        )
        shape["day_type"] = day_type
        shape["avg_exits"] = None
        profiles.append(shape)

    result = pd.concat(profiles, ignore_index=True)
    result["minute_of_day"] = result["minute_of_day"].astype("int16")
    result["avg_entries"] = result["avg_entries"].fillna(0).astype("float32")
    result = result[["station_id", "day_type", "minute_of_day", "avg_entries", "avg_exits"]]
    result = result.sort_values(["station_id", "day_type", "minute_of_day"])

    result.to_parquet(OUT / "station_daily_profile.parquet", index=False)
    print(f"station_daily_profile built — {len(result)} rows (weekday/saturday/sunday)")


def _parse_density_file(path, day_type):
    xls = pd.ExcelFile(path)
    frames = []
    for sheet_name in xls.sheet_names:
        df = pd.read_excel(path, sheet_name=sheet_name)
        if "date" not in df.columns:
            continue
        wagon_cols = [c for c in df.columns if c not in ("date", "Qatar tərkibi")]
        long_df = df.melt(id_vars=["date"], value_vars=wagon_cols,
                          var_name="wagon_id", value_name="load")
        long_df["timestamp"] = pd.to_datetime(long_df["date"], errors="coerce")
        long_df["train_id"] = str(sheet_name)
        long_df["day_type"] = day_type
        long_df["load"] = pd.to_numeric(long_df["load"], errors="coerce") / 100
        long_df = long_df.dropna(subset=["timestamp", "wagon_id", "load"])
        frames.append(long_df[["timestamp", "day_type", "train_id", "wagon_id", "load"]])
    return frames


def build_wagon_density_profile():
    sources = [
        (RAW / "Passenger_density_16.02.2026.xlsx", "weekday"),
        (RAW / "Density_shenbe gunu.xlsx",           "saturday"),
        (RAW / "Density_bazar gunu.xlsx",             "sunday"),
    ]
    frames = []
    for path, day_type in sources:
        if path.exists():
            frames.extend(_parse_density_file(path, day_type))
        else:
            print(f"  skipped (not found): {path.name}")

    result = pd.concat(frames, ignore_index=True)
    result["load"] = result["load"].astype("float32")
    result = result.sort_values(["day_type", "timestamp", "train_id", "wagon_id"])

    result.to_parquet(OUT / "wagon_density_profile.parquet", index=False)
    counts = result.groupby("day_type").size().to_dict()
    print(f"wagon_density_profile built — {counts}")


def build_train_specs():
    path = RAW / "Qatarlar haqqında ümumi məlumat.xlsx"
    if not path.exists():
        print("train_specs skipped: file not found")
        return

    df = pd.read_excel(path)
    df = df.dropna(subset=["Model", "Tipi"])

    df = df.rename(columns={
        "Model":                               "model",
        "Tipi":                                "wagon_type",
        "Vaqon":                               "wagon_role",
        "Eni":                                 "width_mm",
        "Uzunluğu":                            "length_mm",
        "Hündürlüyü":                          "height_mm",
        "Oturacaq sayı":                       "seats_per_wagon",
        "Ümumi oturacaq sayı":                 "total_seats_in_set",
        "Maksimal tutum (10 nəfər 1m2 ilə)":   "max_capacity",
    })

    keep = ["model", "wagon_type", "wagon_role", "width_mm", "length_mm",
            "height_mm", "seats_per_wagon", "max_capacity"]
    df = df[keep].copy()
    df["max_capacity"] = pd.to_numeric(df["max_capacity"], errors="coerce").fillna(0).astype("int32")
    df["seats_per_wagon"] = pd.to_numeric(df["seats_per_wagon"], errors="coerce").fillna(0).astype("int32")

    df.to_parquet(OUT / "train_specs.parquet", index=False)
    print(f"train_specs built — {len(df)} wagon types")


def build_station_capacity_model():
    path = RAW / "Infrastructure info.xlsx"

    stations = pd.read_excel(path, sheet_name="TQX - Stansiyalar")
    escalators = pd.read_excel(path, sheet_name="EX (Esk+Trav+Lift) (2)")
    turnstiles = pd.read_excel(path, sheet_name="İRX turniket")

    stations["station_id"] = stations["Stansiya"].apply(normalize_station_name)

    turnstiles["station_id"] = turnstiles["Yerləşdiyi yer"].apply(normalize_station_name)
    escalators["station_id"] = escalators["Yerləşdiyi yer"].apply(normalize_station_name)

    turnstile_counts = (
        turnstiles.groupby("station_id", as_index=False)["Sayı"]
        .sum()
        .rename(columns={"Sayı": "turnstiles"})
    )

    escalator_counts = (
        escalators[
            escalators["Kateqoriya"]
            .astype(str)
            .str.lower()
            .str.contains("eskalator", na=False)
        ]
        .groupby("station_id", as_index=False)["Sayı"]
        .sum()
        .rename(columns={"Sayı": "escalators"})
    )

    result = stations.merge(turnstile_counts, on="station_id", how="left")
    result = result.merge(escalator_counts, on="station_id", how="left")

    result["turnstiles"] = result["turnstiles"].fillna(0).astype("int16")
    result["escalators"] = result["escalators"].fillna(0).astype("int16")

    def estimate_platform_capacity(row):
        depth_type = str(row.get("Dərin/Dayaz", "")).lower()
        exits = pd.to_numeric(row.get("Çıxış sayı"), errors="coerce")

        if pd.isna(exits):
            exits = 1

        if "dərin" in depth_type:
            base = 2500
        elif "dayaz" in depth_type:
            base = 1800
        else:
            base = 1200

        return int(base * max(1, exits))

    result["platform_capacity"] = result.apply(estimate_platform_capacity, axis=1).astype("int32")

    result["transfer_capacity"] = (
        result[["turnstiles", "escalators"]]
        .apply(
            lambda row: int(
                min(
                    max(row["turnstiles"], 1) * 35 * 15,
                    max(row["escalators"], 1) * 90 * 15,
                )
            ),
            axis=1,
        )
        .astype("int32")
    )

    result = result.rename(columns={"Stansiya": "station"})

    # Official train capacity: avg of all wagon max_capacity values from train_specs
    train_specs_path = OUT / "train_specs.parquet"
    if train_specs_path.exists():
        specs = pd.read_parquet(train_specs_path)
        avg_wagon_capacity = int(specs["max_capacity"].mean())
        wagons_per_train = 5
        train_capacity = avg_wagon_capacity * wagons_per_train
    else:
        train_capacity = 1625  # fallback: 5 wagons × 325 avg

    result["train_capacity"] = train_capacity

    result = result[
        [
            "station",
            "station_id",
            "turnstiles",
            "escalators",
            "platform_capacity",
            "transfer_capacity",
            "train_capacity",
        ]
    ]

    result = result.dropna(subset=["station_id"])
    result = result.sort_values("station_id")

    result.to_parquet(OUT / "station_capacity_model.parquet", index=False)
    print(f"station_capacity_model built — train_capacity={train_capacity} pax/train")


def build_timetable_structured():
    timetable_dir = RAW / "timetables"
    rows = []

    if not timetable_dir.exists():
        print("timetable_structured skipped: data/raw/timetables not found")
        return

    pdf_files = sorted(timetable_dir.glob("*.pdf"))

    for pdf_path in pdf_files:
        name = pdf_path.stem

        if " - " in name:
            from_station, to_station = name.split(" - ", 1)
            direction = f"{normalize_station_name(from_station)}_to_{normalize_station_name(to_station)}"
            station = to_station
        else:
            direction = normalize_station_name(name)
            station = name

        if "bakmil" in normalize_station_name(name) or "neriman" in normalize_station_name(name):
            line = "branch"
        elif "xetai" in normalize_station_name(name) or "cefer" in normalize_station_name(name):
            line = "light_green"
        elif "xocesen" in normalize_station_name(name):
            line = "purple"
        else:
            line = "unknown"

        text_parts = []

        with pdfplumber.open(pdf_path) as pdf:
            for page in pdf.pages:
                text = page.extract_text() or ""
                text_parts.append(text)

        text = "\n".join(text_parts)

        times = re.findall(r"\b(?:[01]\d|2[0-3]|00):[0-5]\d\b", text)

        for arrival_time in times:
            rows.append(
                {
                    "line": line,
                    "direction": direction,
                    "station": station,
                    "arrival_time": arrival_time,
                    "source_file": pdf_path.name,
                }
            )

    df = pd.DataFrame(rows)

    if df.empty:
        print("timetable_structured skipped: no timetable rows extracted")
        return

    df = df.drop_duplicates()
    df = df.sort_values(["line", "direction", "arrival_time"])

    df.to_parquet(OUT / "timetable_structured.parquet", index=False)

    print("timetable_structured built")

def main():
    build_station_flow_15min()
    build_realtime_entry_proxy()
    build_station_daily_profile()
    build_train_specs()
    build_wagon_density_profile()
    build_station_capacity_model()
    build_timetable_structured()

if __name__ == "__main__":
    main()