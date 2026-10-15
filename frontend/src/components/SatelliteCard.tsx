import type { Parameter, Severity, TelemetryFrame } from "../lib/telemetry-types";
import { Sparkline } from "./Sparkline";

interface SatelliteCardProps {
  frame: TelemetryFrame;
  temperatureHistory: number[];
  severities: Partial<Record<Parameter, Severity>>;
}

function Reading({ label, value, unit, severity }: { label: string; value: string; unit: string; severity?: Severity }) {
  return (
    <div className={`reading${severity ? ` reading--${severity.toLowerCase()}` : ""}`}>
      <span className="reading__label">{label}</span>
      <span className="reading__value">
        {value} <small>{unit}</small>
      </span>
      {severity && <span className="reading__badge">{severity}</span>}
    </div>
  );
}

/** Presentational: shows one satellite's latest values. All data comes in through props. */
export function SatelliteCard({ frame, temperatureHistory, severities }: SatelliteCardProps) {
  return (
    <article className="card">
      <h2>{frame.satelliteId}</h2>
      <time dateTime={frame.timestamp}>{new Date(frame.timestamp).toLocaleTimeString()}</time>
      <Reading label="Bus voltage" value={frame.busVoltageV.toFixed(2)} unit="V" severity={severities.busVoltageV} />
      <Reading label="Temperature" value={frame.temperatureC.toFixed(1)} unit="°C" severity={severities.temperatureC} />
      <Reading
        label="Pointing error"
        value={frame.pointingErrorDeg.toFixed(3)}
        unit="°"
        severity={severities.pointingErrorDeg}
      />
      <Sparkline values={temperatureHistory} label="Temperature" unit="°C" />
    </article>
  );
}
