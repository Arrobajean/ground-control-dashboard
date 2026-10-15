// Mirrors the backend contract (backend/src/domain and application/ports.ts).
// Kept as plain types so the frontend does not import backend code.

export interface TelemetryFrame {
  satelliteId: string;
  timestamp: string;
  busVoltageV: number;
  temperatureC: number;
  pointingErrorDeg: number;
}

export type Parameter = "busVoltageV" | "temperatureC" | "pointingErrorDeg";
export type Severity = "WARNING" | "CRITICAL";

export interface Alarm {
  satelliteId: string;
  timestamp: string;
  parameter: Parameter;
  severity: Severity;
  value: number;
}

export type StreamMessage = { type: "frame"; frame: TelemetryFrame } | { type: "alarm"; alarm: Alarm };
