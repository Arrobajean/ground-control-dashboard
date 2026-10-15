import type { Alarm } from "../lib/telemetry-types";

const PARAMETER_LABELS: Record<Alarm["parameter"], string> = {
  busVoltageV: "Bus voltage",
  temperatureC: "Temperature",
  pointingErrorDeg: "Pointing error",
};

/** Presentational: newest alarms first. */
export function AlarmList({ alarms }: { alarms: Alarm[] }) {
  if (alarms.length === 0) {
    return <p className="empty">No active alarms.</p>;
  }

  return (
    <ul className="alarms" aria-label="Active alarms">
      {alarms.map((alarm) => (
        <li key={`${alarm.satelliteId}-${alarm.timestamp}-${alarm.parameter}`} className={`alarm alarm--${alarm.severity.toLowerCase()}`}>
          <span className="alarm__severity">{alarm.severity}</span>
          <span>
            {alarm.satelliteId} · {PARAMETER_LABELS[alarm.parameter]} {alarm.value}
          </span>
          <time dateTime={alarm.timestamp}>{new Date(alarm.timestamp).toLocaleTimeString()}</time>
        </li>
      ))}
    </ul>
  );
}
