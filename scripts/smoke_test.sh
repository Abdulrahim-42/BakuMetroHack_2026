#!/usr/bin/env bash
# Smoke test — checks all backend endpoints return 2xx.
# Usage: ./scripts/smoke_test.sh [BASE_URL]
# Default BASE_URL: http://localhost:8000

BASE="${1:-http://localhost:8000}"
TS="2026-02-16T08:00:00"
PASS=0
FAIL=0

check() {
    local label="$1"
    local method="$2"
    local url="$3"
    local data="$4"

    if [ "$method" = "POST" ]; then
        status=$(curl -s -o /dev/null -w "%{http_code}" -X POST \
            -H "Content-Type: application/json" \
            -d "$data" "$url")
    else
        status=$(curl -s -o /dev/null -w "%{http_code}" "$url")
    fi

    if [[ "$status" =~ ^2 ]]; then
        echo "  OK  [$status] $label"
        PASS=$((PASS + 1))
    else
        echo " FAIL [$status] $label"
        FAIL=$((FAIL + 1))
    fi
}

echo "MetroBAKU smoke test → $BASE"
echo "----------------------------------------"

# Health
check "GET /health"                             GET "$BASE/health"

# Metadata
check "GET /stations"                           GET "$BASE/stations"
check "GET /event-types"                        GET "$BASE/event-types"
check "GET /operator-actions"                   GET "$BASE/operator-actions"

# Snapshots
check "GET /snapshots/station/28_may"           GET "$BASE/snapshots/station/28_may?timestamp=$TS"
check "GET /snapshots/network"                  GET "$BASE/snapshots/network?timestamp=$TS"

# Events
check "GET /events/station/28_may"              GET "$BASE/events/station/28_may?timestamp=$TS"
check "GET /events/network"                     GET "$BASE/events/network?timestamp=$TS"

# Lines
check "GET /lines"                              GET "$BASE/lines"
check "GET /lines/green/snapshot"               GET "$BASE/lines/green/snapshot?timestamp=$TS"

# Trains
check "GET /trains/wagon-density"               GET "$BASE/trains/wagon-density?timestamp=$TS"

# Timetable
check "GET /timetable/directions"               GET "$BASE/timetable/directions"
check "GET /timetable/next"                     GET "$BASE/timetable/next?station_id=nerimanov&time=08:00"

# Scenarios
check "POST /scenarios/sim (entries)"           POST "$BASE/scenarios/sim" \
    '{"timestamp":"'"$TS"'","modifiers":{"station_entries":{"28_may":1.5}}}'

check "POST /scenarios/sim (capacity)"          POST "$BASE/scenarios/sim" \
    '{"timestamp":"'"$TS"'","modifiers":{"capacity_multiplier":{"28_may":0.8}}}'

check "POST /scenarios/sim (closed)"            POST "$BASE/scenarios/sim" \
    '{"timestamp":"'"$TS"'","modifiers":{"station_closed":["28_may"]}}'

# Operator actions
check "POST /actions/apply"                     POST "$BASE/actions/apply" \
    '{"action_id":"redirect_passengers","timestamp":"'"$TS"'","station_id":"28_may","value":0.25}'

# AI recommendations
check "POST /recommendations/ai"                POST "$BASE/recommendations/ai" \
    '{"event_type":"platform_overload_risk","station_id":"28_may","severity":"warning","description":"High load","recommended_action_ids":["redirect_passengers"]}'

echo "----------------------------------------"
echo "Passed: $PASS  Failed: $FAIL"

[ "$FAIL" -eq 0 ] && exit 0 || exit 1
