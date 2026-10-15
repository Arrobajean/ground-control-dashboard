/** One telemetry sample from a satellite. Pure data: no framework types here. */
export interface TelemetryFrame {
  satelliteId: string;
  /** ISO 8601 timestamp of the measurement, set by the spacecraft or simulator. */
  timestamp: string;
  busVoltageV: number;
  temperatureC: number;
  pointingErrorDeg: number;
}

export type Parameter = Exclude<keyof TelemetryFrame, "satelliteId" | "timestamp">;
