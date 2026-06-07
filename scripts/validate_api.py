#!/usr/bin/env python3
"""
API validation script — calls every endpoint and asserts expected values.
Usage: python3 scripts/validate_api.py [BASE_URL]
"""

import sys
import json
import urllib.request
import urllib.error

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000"
TS = "2026-02-16T08:00:00"

passed = []
failed = []


def get(path):
    with urllib.request.urlopen(BASE + path, timeout=10) as r:
        return r.status, json.loads(r.read())


def post(path, body):
    data = json.dumps(body).encode()
    req = urllib.request.Request(
        BASE + path, data=data, headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=10) as r:
        return r.status, json.loads(r.read())


def check(label, fn, *assertions):
    try:
        status, body = fn()
        errors = [desc for desc, ok in assertions if not ok(body)]
        if errors:
            failed.append((label, f"HTTP {status} but assertions failed: {'; '.join(errors)}"))
        else:
            passed.append(label)
    except urllib.error.HTTPError as e:
        failed.append((label, f"HTTP {e.code}"))
    except Exception as e:
        failed.append((label, str(e)))


# ── Health ────────────────────────────────────────────────────────────────────
check(
    "GET /health",
    lambda: get("/health"),
    ("status == ok", lambda b: b.get("status") == "ok"),
)

# ── Metadata ──────────────────────────────────────────────────────────────────
# /stations → {"stations": ["28_may", ...]}
check(
    "GET /stations → 27 stations",
    lambda: get("/stations"),
    ("has stations key",  lambda b: isinstance(b.get("stations"), list)),
    ("count == 27",       lambda b: len(b.get("stations", [])) == 27),
    ("contains 28_may",   lambda b: "28_may" in b.get("stations", [])),
)

# /event-types → {"event_types": {"platform_overload_risk": {...}, ...}}
check(
    "GET /event-types",
    lambda: get("/event-types"),
    ("has event_types key",              lambda b: isinstance(b.get("event_types"), dict)),
    ("contains platform_overload_risk",  lambda b: "platform_overload_risk" in b.get("event_types", {})),
    ("contains transfer_congestion_risk",lambda b: "transfer_congestion_risk" in b.get("event_types", {})),
)

# /operator-actions → {"operator_actions": {"redirect_passengers": {...}, ...}}
check(
    "GET /operator-actions",
    lambda: get("/operator-actions"),
    ("has operator_actions key",     lambda b: isinstance(b.get("operator_actions"), dict)),
    ("contains redirect_passengers", lambda b: "redirect_passengers" in b.get("operator_actions", {})),
)

# ── Snapshots ─────────────────────────────────────────────────────────────────
# /snapshots/station/{id} → flat dict
check(
    "GET /snapshots/station/28_may → realtime data",
    lambda: get(f"/snapshots/station/28_may?timestamp={TS}"),
    ("station_id == 28_may",                lambda b: b.get("station_id") == "28_may"),
    ("entries == 832",                      lambda b: b.get("entries") == 832),
    ("data_source == realtime_entry_proxy", lambda b: b.get("data_source") == "realtime_entry_proxy"),
    ("platform_load 0..1.5",                lambda b: 0 <= b.get("platform_load", -1) <= 1.5),
)

check(
    "GET /snapshots/station/28_may → fallback to daily_profile",
    lambda: get("/snapshots/station/28_may?timestamp=2030-01-01T08:00:00"),
    ("data_source == station_daily_profile", lambda b: b.get("data_source") == "station_daily_profile"),
)

# /snapshots/network → {"timestamp": "...", "stations": [...]}
check(
    "GET /snapshots/network",
    lambda: get(f"/snapshots/network?timestamp={TS}"),
    ("has stations list",        lambda b: isinstance(b.get("stations"), list)),
    ("non-empty",                lambda b: len(b.get("stations", [])) > 0),
    ("has station_id in each",   lambda b: all("station_id" in s for s in b.get("stations", []))),
)

# ── Events ────────────────────────────────────────────────────────────────────
# /events/station/{id} → {"events": [...]}
check(
    "GET /events/station/28_may",
    lambda: get(f"/events/station/28_may?timestamp={TS}"),
    ("has events list",          lambda b: isinstance(b.get("events"), list)),
    ("each has event_type",      lambda b: all("event_type" in e for e in b.get("events", []))),
)

# /events/network → {"timestamp": "...", "stations": [{"station_id": ..., "events": [...]}, ...]}
check(
    "GET /events/network → known stations flagged",
    lambda: get(f"/events/network?timestamp={TS}"),
    ("has stations list",   lambda b: isinstance(b.get("stations"), list)),
    ("non-empty",           lambda b: len(b.get("stations", [])) > 0),
    ("28_may present",      lambda b: any(s.get("station_id") == "28_may" for s in b.get("stations", []))),
    ("each has events key", lambda b: all("events" in s for s in b.get("stations", []))),
)

# ── Lines ─────────────────────────────────────────────────────────────────────
# /lines → {"lines": {"red_green_shared": {...}, ...}}
check(
    "GET /lines → 6 lines",
    lambda: get("/lines"),
    ("has lines key",         lambda b: isinstance(b.get("lines"), dict)),
    ("count == 6",            lambda b: len(b.get("lines", {})) == 6),
    ("contains green",        lambda b: "green" in b.get("lines", {})),
)

# /lines/{id}/snapshot → {"line_id": ..., "stations": [...]}
check(
    "GET /lines/green/snapshot",
    lambda: get(f"/lines/green/snapshot?timestamp={TS}"),
    ("line_id == green",     lambda b: b.get("line_id") == "green"),
    ("has stations list",    lambda b: isinstance(b.get("stations"), list) and len(b["stations"]) > 0),
)

# ── Trains ────────────────────────────────────────────────────────────────────
# /trains/wagon-density → {"trains": [...]}
check(
    "GET /trains/wagon-density",
    lambda: get(f"/trains/wagon-density?timestamp={TS}"),
    ("has trains list",    lambda b: isinstance(b.get("trains"), list)),
    ("non-empty",          lambda b: len(b.get("trains", [])) > 0),
    ("has train_id",       lambda b: "train_id" in b.get("trains", [{}])[0]),
    ("has avg_load",       lambda b: "avg_load" in b.get("trains", [{}])[0]),
)

# ── Timetable ─────────────────────────────────────────────────────────────────
# /timetable/directions → {"directions": [...]}
check(
    "GET /timetable/directions",
    lambda: get("/timetable/directions"),
    ("has directions list", lambda b: isinstance(b.get("directions"), list)),
    ("non-empty",           lambda b: len(b.get("directions", [])) > 0),
)

# /timetable/next → {"station_id": ..., "next_arrivals": [...]}
check(
    "GET /timetable/next",
    lambda: get("/timetable/next?station_id=nerimanov&time=08:00"),
    ("has next_arrivals",    lambda b: isinstance(b.get("next_arrivals"), list)),
    ("has arrival_time",     lambda b: all("arrival_time" in a for a in b.get("next_arrivals", []))),
)

# ── Scenarios ─────────────────────────────────────────────────────────────────
# /scenarios/sim → {"timestamp": ..., "stations": [...], "scenario_events": [...]}
check(
    "POST /scenarios/sim → station_entries 1.5x on 28_may",
    lambda: post("/scenarios/sim", {"timestamp": TS, "modifiers": {"station_entries": {"28_may": 1.5}}}),
    ("has stations",           lambda b: isinstance(b.get("stations"), list)),
    ("has scenario_events",    lambda b: "scenario_events" in b),
    ("28_may entries == 1248", lambda b: next(
        (s["entries"] for s in b["stations"] if s["station_id"] == "28_may"), None) == 1248),
    ("28_may flag set",        lambda b: next(
        (s for s in b["stations"] if s["station_id"] == "28_may"), {}).get("scenario_flags") == ["station_entries"]),
)

check(
    "POST /scenarios/sim → capacity_multiplier 0.8 on 28_may",
    lambda: post("/scenarios/sim", {"timestamp": TS, "modifiers": {"capacity_multiplier": {"28_may": 0.8}}}),
    ("has stations",       lambda b: isinstance(b.get("stations"), list)),
    ("28_may flag set",    lambda b: "capacity_multiplier" in next(
        (s for s in b["stations"] if s["station_id"] == "28_may"), {}).get("scenario_flags", [])),
)

check(
    "POST /scenarios/sim → station_closed 28_may",
    lambda: post("/scenarios/sim", {"timestamp": TS, "modifiers": {"station_closed": ["28_may"]}}),
    ("28_may entries == 0",   lambda b: next(
        (s["entries"] for s in b["stations"] if s["station_id"] == "28_may"), -1) == 0),
    ("28_may station_closed", lambda b: next(
        (s for s in b["stations"] if s["station_id"] == "28_may"), {}).get("station_closed") is True),
    ("no events for 28_may",  lambda b: not any(
        e.get("station_id") == "28_may" for e in b.get("scenario_events", []))),
)

# ── Operator actions ──────────────────────────────────────────────────────────
# /actions/apply → {"action_id": ..., "result": {"snapshot": {"entries": 624, ...}}}
check(
    "POST /actions/apply → redirect_passengers 28_may entries 832 → 624",
    lambda: post("/actions/apply", {
        "action_id": "redirect_passengers",
        "timestamp": TS,
        "station_id": "28_may",
        "value": 0.25,
    }),
    ("station_id == 28_may",  lambda b: b.get("station_id") == "28_may"),
    ("entries == 624",        lambda b: b.get("result", {}).get("snapshot", {}).get("entries") == 624),
    ("has platform_load",     lambda b: "platform_load" in b.get("result", {}).get("snapshot", {})),
)

# ── AI recommendations ────────────────────────────────────────────────────────
check(
    "POST /recommendations/ai",
    lambda: post("/recommendations/ai", {
        "event_type": "platform_overload_risk",
        "station_id": "28_may",
        "severity": "warning",
        "description": "High load",
        "recommended_action_ids": ["redirect_passengers"],
    }),
    ("has recommendation",    lambda b: "recommendation" in b),
    ("has suggested_actions", lambda b: isinstance(b.get("suggested_actions"), list)),
    ("has confidence",        lambda b: isinstance(b.get("confidence"), float)),
)

# ── Summary ───────────────────────────────────────────────────────────────────
total = len(passed) + len(failed)
print(f"\nMetroBAKU API validation → {BASE}\n{'─' * 48}")
for label in passed:
    print(f"  ✓  {label}")
for label, reason in failed:
    print(f"  ✗  {label}")
    print(f"       → {reason}")
print(f"{'─' * 48}")
print(f"Result: {len(passed)}/{total} passed", end="")
if failed:
    print(f"  ({len(failed)} failed)\n")
    sys.exit(1)
else:
    print("  — all good\n")
    sys.exit(0)
