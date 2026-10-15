import { ConnectionBadge } from "./components/ConnectionBadge";
import { AlarmList } from "./components/AlarmList";
import { SatelliteCard } from "./components/SatelliteCard";
import { useTelemetryStream } from "./hooks/useTelemetryStream";
import { satelliteIds, severitiesForFrame } from "./lib/telemetry-state";

const STREAM_URL = import.meta.env.VITE_WS_URL ?? "ws://localhost:4000/stream";

export function App() {
  const { state, status } = useTelemetryStream(STREAM_URL);
  const ids = satelliteIds(state);

  return (
    <main className="layout">
      <header className="layout__header">
        <h1>Ground control</h1>
        <ConnectionBadge status={status} />
      </header>

      {ids.length === 0 ? (
        <p className="empty">Waiting for telemetry…</p>
      ) : (
        <section className="grid" aria-label="Satellites">
          {ids.map((id) => {
            const satellite = state.satellites[id];
            return (
              <SatelliteCard
                key={id}
                frame={satellite.latest}
                temperatureHistory={satellite.temperatureHistory}
                severities={severitiesForFrame(state.alarms, satellite.latest)}
              />
            );
          })}
        </section>
      )}

      <section aria-labelledby="alarms-title">
        <h2 id="alarms-title">Alarms</h2>
        <AlarmList alarms={state.alarms} />
      </section>
    </main>
  );
}
