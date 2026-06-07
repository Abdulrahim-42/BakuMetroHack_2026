from pathlib import Path

from pydantic import BaseModel


def _first_existing(candidates: list[Path], fallback: Path) -> Path:
    for candidate in candidates:
        if candidate.exists():
            return candidate
    return fallback


BACKEND_DIR = Path(__file__).resolve().parents[2]
REPO_DIR = BACKEND_DIR.parent.parent
CWD = Path.cwd()


class Settings(BaseModel):
    compact_data_dir: Path = _first_existing(
        [
            CWD / "data" / "compact",
            BACKEND_DIR / "data" / "compact",
            REPO_DIR / "data" / "compact",
        ],
        Path("data/compact"),
    )
    config_dir: Path = _first_existing(
        [
            CWD / "app" / "config",
            BACKEND_DIR / "app" / "config",
        ],
        Path("app/config"),
    )


settings = Settings()
