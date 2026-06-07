from pathlib import Path

import pandas as pd


DATA = Path("data/compact")


def inspect_file(path: Path):
    print("\n" + "=" * 60)
    print(f"FILE: {path.name}")
    print("=" * 60)

    df = pd.read_parquet(path)

    print(f"rows: {len(df):,}")
    print(f"columns: {list(df.columns)}")

    if "timestamp" in df.columns:
        print(f"timestamp range: {df['timestamp'].min()} → {df['timestamp'].max()}")

    if "arrival_time" in df.columns:
        print(f"arrival_time sample: {sorted(df['arrival_time'].unique())[:10]}")

    if "station_id" in df.columns:
        print(f"stations: {df['station_id'].nunique()}")

    print("\nsample:")
    print(df.head(5))


def main():
    if not DATA.exists():
        print("data/compact not found")
        return

    files = sorted(DATA.glob("*.parquet"))

    if not files:
        print("no parquet files found")
        return

    for file in files:
        inspect_file(file)


if __name__ == "__main__":
    main()