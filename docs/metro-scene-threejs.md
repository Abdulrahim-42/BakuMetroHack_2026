# MetroScene Three.js Notes

## Stage 1: Data-Driven Lines

- `MetroScene` now accepts the backend `lines` payload and builds renderable `sceneLines`.
- Hardcoded `LINES` remains only as fallback, so current station coordinates and camera framing stay stable.
- Route colors and vertical offsets are still local style decisions because backend line payload is topology-only.

Next risk to watch:

- Station positions are still hardcoded in `MetroScene.jsx`; a later stage should move layout data into one source.

## Stage 2: Data Truth And Click Inspector

- Station flow IDs are canonicalized in the backend before snapshot lookup.
- Train count is treated as an observed wagon-density sample, not total live fleet count.
- `MetroScene` derives wagon sample time from the active scene time-of-day and shows both timestamps.
- Clicking a station or train opens an HTML inspector; train model is shown only when the dataset provides it.

Next risk to watch:

- Train route assignment is still a visual estimate because wagon-density data has train IDs and wagon loads, but no exact route/model field.

## Stage 3: Live Clock And Dark Scene

- `App` owns the live clock and passes the same value to `Header` and `MetroScene`.
- Station API requests stay on the 15-minute data bin; the scene clock is display-only and updates every second.
- The 3D scene environment is pinned to dark mode instead of switching to a day palette from the current hour.

## Stage 4: Timetable Train Slots

- `/trains/scene` now groups trains by timetable line/direction and returns deterministic active slots.
- `progress_ratio`, `trip_minutes`, route stations, direction, and arrival metadata come from timetable-derived logic.
- `MetroScene` renders fallback topology slots immediately, then replaces them with backend slots when loaded.
- Train icons are flat rotating meshes, not camera-facing billboards, so route direction is visible.

## Stage 5: Route Coverage And Spacing

- `/trains/scene` now combines exact timetable directions with approximate bidirectional line-config slots.
- Approximate slots are marked with `route_source`, so the UI can separate real timetable truth from visual coverage.
- All configured scene stations are covered by at least one active route path.
- `MetroScene` increases map spacing and ground scale so dense station clusters are easier to read.

Next risk to watch:

- Exact live train model, fleet count, and telemetry location are still not available in the provided datasets.
