# Ground Control Dashboard

A live telemetry dashboard for a satellite control center, built to show how I structure a small
full-stack system: a Node.js + TypeScript backend with hexagonal architecture, a React operator
console, and a Python 3 telemetry simulator.

> **Simulated data only.** The simulator generates synthetic telemetry, and the alarm limits are
> illustrative. This is a portfolio project, not flight software.

## What it does

- Accepts telemetry frames over HTTP (`POST /telemetry`), validates them and stores the last 500 per satellite.
- Evaluates alarm limits (bus voltage, temperature, pointing error) and raises `WARNING` or `CRITICAL` alarms.
- Pushes every frame and alarm to connected operator screens over WebSocket (`/stream`).
- Shows each satellite's latest values, a temperature trend and the active alarms, and reconnects automatically when the link drops.

## Architecture

```
            Python 3 simulator                       React operator console
           (simulator/simulator.py)                 (frontend/, Vite + React)
                     │  POST /telemetry                         ▲  WebSocket /stream
                     ▼                                          │
 ┌──────────────────────────── backend (Node.js 22 + TypeScript) ────────────────────────────┐
 │  adapters/http-server.ts ──► application/ingest-telemetry.ts ──► domain/alarms.ts          │
 │  (Fastify, zod validation)    (use case)                       (pure alarm rules)         │
 │                                   │                                                        │
 │                     ports: TelemetryStore, TelemetryBroadcaster                            │
 │                                   │                                                        │
 │          adapters/memory-store.ts      adapters/ws-broadcaster.ts                          │
 └────────────────────────────────────────────────────────────────────────────────────────────┘
```

The backend follows a hexagonal (ports and adapters) layout:

| Layer | Folder | Depends on |
|---|---|---|
| Domain: frame types and alarm rules, no I/O | `backend/src/domain` | nothing |
| Application: use cases and the ports they need | `backend/src/application` | domain |
| Adapters: HTTP, WebSocket, in-memory storage | `backend/src/adapters` | application, domain |
| Composition root | `backend/src/main.ts` | everything, wires the adapters |

The alarm logic is a set of pure functions, so it is tested without a server. The use case is tested
with in-memory fakes of its ports. Only the integration tests start Fastify and a WebSocket.

The React side keeps the same separation: `lib/` holds a pure reducer for the stream state,
`hooks/` owns the socket and reconnection, and `components/` only render props.

## Running it

Ports: backend `4000`, frontend dev server `5173`.

**Locally (three terminals):**

```bash
# 1. Backend
cd backend && npm install && npm run dev

# 2. Operator console
cd frontend && npm install && npm run dev      # open http://localhost:5173

# 3. Simulator (stdlib only, no installs)
python simulator/simulator.py --satellites SAT-1,SAT-2 --fault-every 30
```

**With Docker:** `docker compose up --build`, then open http://localhost:8080.

## Tests

| Suite | Command | What it covers | Count |
|---|---|---|---|
| Backend unit | `cd backend && npm test` | alarm thresholds and boundaries, use case with fake ports | 8 |
| Backend integration | `cd backend && npm test` | HTTP ingestion and validation, history query, WebSocket fan-out | 4 |
| Frontend unit | `cd frontend && npm test` | pure stream reducer, alarm list rendering | 8 |
| Simulator | `cd simulator && python -m unittest` | frame contract, determinism, eclipse and fault behaviour | 5 |
| End-to-end | `cd frontend && npm run e2e` | a frame posted to the backend appears live in the browser, with its alarm; invalid input gets HTTP 400 | 2 |

The E2E suite starts both dev servers itself through Playwright's `webServer` option.

CI (`.github/workflows/ci.yml`) runs every suite on each push and pull request, and builds the Docker images.

## Design decisions

- **Hexagonal backend.** Alarm rules and use cases do not know about Fastify, WebSocket or storage.
  Replacing the in-memory store with PostgreSQL means writing one new adapter, not touching the rules.
- **Validation at the edge.** `zod` checks each incoming frame in the HTTP adapter, so the use case only
  receives well-typed data.
- **Pure frontend state.** The stream reducer is a plain function. It is tested without a browser and
  reused unchanged by the hook.
- **Strict alarm boundaries.** A value exactly at a limit is nominal; only values beyond it raise an alarm.
  The unit tests pin this behaviour.
- **Alarms belong to a frame.** The UI colours a reading only with alarms that carry the same timestamp,
  so an old alarm never recolours a new value.

## Limitations and next steps

- Storage is in memory: history is lost on restart. Next step: a PostgreSQL adapter for the `TelemetryStore` port.
- No authentication or roles. Any client can post telemetry.
- Alarm limits are hard-coded for the demo. A real system would load them from a limit database per spacecraft.
- No orbit view yet. Next step: positions from public TLE data (CelesTrak) with `satellite.js`.
- Docker images and the CI pipeline were written but have not been run from this repository yet.

## Repository layout

```
backend/     Node.js + TypeScript service (domain, application, adapters, tests)
frontend/    React operator console (lib, hooks, components, unit and E2E tests)
simulator/   Python 3 telemetry generator and its unit tests
.github/     CI workflow
docker-compose.yml
```
